// Run from the repository root with Node. Mirror activity.step() using the
// production walk graph, rider paths, characters, collision world and lots.
// Time CPU simulation + pose work only. This does not measure the driver.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import * as T from 'three/webgpu';
import { loadWorld } from './world.mjs';
import { decodePack } from '../../src/data/pack.js';
import { NF } from '../../src/world/magistrale.js';
import { students } from '../../src/autumn/students.js';
import { prepareWalks, walkers } from '../../src/autumn/walkers.js';
import { cycling } from '../../src/autumn/cycling.js';
import { parkedBikes } from '../../src/autumn/parking.js';
import { parkedCars } from '../../src/autumn/parked.js';
import { roadTraffic } from '../../src/autumn/traffic.js';

const load = name => decodePack(Uint8Array.from(gunzipSync(readFileSync(name))).buffer);
const json = name => JSON.parse(readFileSync('assets/autumn/' + name + '.json'));
const { world, manifest, models } = loadWorld();
const pack = load('assets/character/student.bin.gz');
const scene = new T.Group(),
  people = [];
const clock = { weekday: 4, seconds: 12 * 3600 + 2 };
const body = { pos: new T.Vector3(), shown: new T.Vector3(), vel: new T.Vector3() };
const camera = new T.PerspectiveCamera(),
  player = { body, free: false };
await prepareWalks();
const court = students(scene, pack, world, player, camera, people);
const racks = parkedBikes(scene, world, load('data/pack/' + manifest.props), models);
const lots = parkedCars(scene, world, json('parking-rows'), clock);
const feet = walkers(scene, pack, world, camera, player, people, json('paths'), clock);
const bikes = cycling(scene, pack, world, json('cycleways'), clock, player);
const roads = roadTraffic(scene, world, player, feet.flow.people, bikes.flow.riders, clock);
const dt = 1 / 60,
  samples = 900;
const digest = createHash('sha256');
// Separate actual main-thread work from time spent descheduled on shared machines.
const cpuClock = process.threadCpuUsage?.bind(process);
const median = a => a.sort((x, y) => x - y)[Math.floor(a.length / 2)];
const microseconds = n => Math.round(n * 1000);
for (const [site, x, z] of [
  ['MW', 225.4, -272.56],
  ['U6', 258, -265],
  ['MI', ...NF.w(83, -38)],
]) {
  let threadUs = 0;
  const totals = [],
    walk = [],
    ride = [],
    street = [],
    parking = [],
    local = [];
  const close = (x - 217) ** 2 + (z + 272) ** 2 < 110 ** 2;
  const y = world.terrain.surfaceAt(x, z);
  body.pos.set(x - 3.1, y, z + 0.7);
  body.shown.copy(body.pos);
  camera.position.set(x, y + 1.9, z);
  camera.lookAt(x - 3.1, y + 1, z + 0.7);
  camera.updateMatrixWorld();
  for (let i = -180; i < samples; i++) {
    const start = cpuClock?.();
    const t0 = performance.now();
    feet.update(dt);
    const t1 = performance.now();
    bikes.update(dt, camera);
    const t2 = performance.now();
    roads.update(dt, camera);
    const t3 = performance.now();
    racks.update(camera);
    lots.update(camera);
    const t4 = performance.now();
    if (close) court(dt);
    const t5 = performance.now();
    if (i < 0) continue;
    if (start) {
      const cpu = cpuClock(start);
      threadUs += cpu.user + cpu.system;
    }
    totals.push(t5 - t0);
    walk.push(t1 - t0);
    ride.push(t2 - t1);
    street.push(t3 - t2);
    parking.push(t4 - t3);
    local.push(t5 - t4);
    if (i % 30 === 0) {
      for (const list of [feet.flow.people, bikes.flow.riders, roads.flow.cars, people.slice(0, 12).map(a => a.neighbour)]) {
        for (const p of list) {
          assert.ok(Number.isFinite(p.x + p.z));
          digest.update([p.x, p.z, p.pace ?? p.speed, p.phase ?? p.s ?? p.yaw].map(v => v.toFixed(5)).join(',') + '|');
        }
      }
    }
  }
  const medianUs = microseconds(median(totals));
  console.log(
    site,
    'μs',
    JSON.stringify({
      medianUs,
      // Some kernels account for CPU in coarse ticks. Average all 900
      // intervals rather than reporting quantized single-frame percentiles.
      threadMean: cpuClock ? Math.round(threadUs / samples) : null,
      p95: microseconds(totals[Math.floor(samples * 0.95)]),
      mean: microseconds(totals.reduce((a, b) => a + b) / samples),
      walk: microseconds(median(walk)),
      ride: microseconds(median(ride)),
      street: microseconds(median(street)),
      parking: microseconds(median(parking)),
      court: microseconds(median(local)),
      walkers: feet.flow.people.length,
      riders: bikes.flow.riders.length,
      cars: roads.flow.cars.length,
    }),
  );
}
console.log('Route samples', digest.digest('hex'));
