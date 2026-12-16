// Run from the project root. Survey props including tree trunks are sampled
// without a renderer. A conservative trunk radius replaces species geometry.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { loadWorld } from './world.mjs';
import { decodePack } from '../../src/data/pack.js';
import { miSquare } from '../../src/autumn/miSquare.js';
import { galileo } from '../../src/autumn/galileo.js';
import { station } from '../../src/autumn/station.js';
import { parkedBikes } from '../../src/autumn/parking.js';
const pack = name => decodePack(Uint8Array.from(gunzipSync(readFileSync('data/pack/' + name))).buffer);
const { world, manifest, models } = loadWorld();
const trees = pack(manifest.trees).arrays;
for (let i = 0; i < trees.h.length; i++) {
  const [x, y, z] = trees.xyz.subarray(i * 3, i * 3 + 3),
    h = trees.h[i];
  world.addBox({ x, z, yaw: 0, hx: 0.19, hz: 0.19, y0: y, y1: y + h * 0.5 });
}
import { parkedCars } from '../../src/autumn/parked.js';
import { GROUND } from '../../src/look/palette.js';
const scene = new T.Group();
miSquare(scene, world, null, false);
station(scene, world, null, false);
galileo(scene, world, null, false);
parkedBikes(scene, world, pack(manifest.props), models);
const clock = { weekday: 4, seconds: 11 * 3600 };
parkedCars(scene, world, JSON.parse(readFileSync('assets/autumn/parking-rows.json')), clock);
const p = new T.Vector3();
function check(x, z) {
  const y = world.terrain.surfaceAt(x, z);
  p.set(x, y, z);
  const hit = world.pushOut(p, 0.44, y + 0.12, y + 1.84);
  return hit > 0.001 ? 'block' : GROUND[world.classAt(x, z)]?.[0] || '?';
}
import { cycling, cycleFlow, pedalTexture } from '../../src/autumn/cycling.js';
import { student } from '../../src/autumn/students.js';
const roads = JSON.parse(readFileSync('assets/autumn/cycleways.json'));
const cloth = decodePack(Uint8Array.from(gunzipSync(readFileSync('assets/character/student.bin.gz'))).buffer);
const a = student(cloth, 3).avatar;
const atlas = pedalTexture(a);
const { data, width, height } = atlas.image;
assert.equal(height, 33);
assert.equal(width, 3 * (a.mesh.skeleton.bones.length + 7));
assert.deepEqual(data.slice(0, 4 * width), data.slice(-4 * width));
assert.ok(data.every(x => Number.isFinite(T.DataUtils.fromHalfFloat(x))));
assert.ok(a.group.position.z < -0.39);
const player = { free: true, body: { pos: new T.Vector3() } };
const camera = new T.PerspectiveCamera();
const sim = cycling(scene, cloth, world, roads, clock, player);
const { riders, routes } = sim.flow;
console.log(
  'Network',
  routes.length,
  riders.length,
  routes.reduce((s, r) => s + r.len, 0),
);
assert.equal(cycleFlow(roads, { ...clock, seconds: 2 * 3600 }).riders.length, 0);
assert.ok(cycleFlow(roads, { ...clock, weekday: 0 }).riders.length < riders.length);
const fails = [];
let peak = 0,
  n = 0;
for (const route of routes)
  for (const dir of [-1, 1]) {
    const pt = {};
    let last;
    for (let s = 0; s <= route.len; s += 0.2) {
      route.sample(s, dir, pt);
      const t = check(pt.x, pt.z);
      if (!['path', 'slab', 'asphalt', 'gravel', 'paving', 'sett', 'greypaver', 'redpaver'].includes(t))
        fails.push([route.way, dir, s.toFixed(1), t]);
      const y = world.terrain.surfaceAt(pt.x, pt.z);
      if (last !== undefined) peak = Math.max(peak, Math.abs(last - y));
      last = y;
      n++;
    }
  }
console.log('Samples', n, 'blocked', fails.length, fails.slice(0, 3), 'vertical step', peak);
for (const w of riders) {
  const y = world.terrain.surfaceAt(w.x, w.z);
  console.log(w.look, w.x.toFixed(2), y.toFixed(2), w.z.toFixed(2), ((w.yaw * 180) / Math.PI).toFixed(1));
  camera.position.set(w.x + 5, y + 1, w.z);
  sim.update(0, camera);
  if (w.fade === 1) assert.ok(scene.getObjectByName('Campus • cyclists').getObjectByName('bike').visible);
}
const q = riders[0],
  target = q.route.sample(q.s + q.dir * 6, q.dir, {});
let separation = Infinity;
for (let k = 0; k < 300; k++) {
  sim.flow.advance(1 / 60, target);
  separation = Math.min(separation, Math.hypot(target.x - q.x, target.z - q.z));
}
assert.ok(separation > 1.8 && separation < 3.5);
assert.ok(q.pace < 0.1);
for (let k = 0; k < 3600; k++) sim.flow.advance(0.1, null);
assert.ok(riders.every(w => w.s >= 0 && w.s < w.route.len && Number.isFinite(w.phase)));
assert.deepEqual(fails, []);
console.log('Pedal cycle, lanes, model switching and yielding passed');
