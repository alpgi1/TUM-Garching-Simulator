import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as T from 'three/webgpu';
import { loadWorld } from './world.mjs';
import { decodePack } from '../../src/data/pack.js';
import { styles, carBody } from '../../src/autumn/carBody.js';
import { parkedCars, attendance } from '../../src/autumn/parked.js';

const lots = JSON.parse(readFileSync(process.argv[2] ?? 'assets/autumn/parking-rows.json'));
const traffic = JSON.parse(readFileSync('assets/autumn/paths.json'));
const { world, manifest } = loadWorld();
const { arrays: trees } = decodePack(Uint8Array.from(gunzipSync(readFileSync('data/pack/' + manifest.trees))).buffer);
for (let i = 0; i < trees.h.length; i++) {
  const [x, y, z] = trees.xyz.subarray(i * 3, i * 3 + 3);
  world.addBox({ x, z, yaw: 0, hx: 0.195, hz: 0.195, y0: y, y1: y + trees.h[i] * 0.5 });
}
const clock = { weekday: 4, seconds: 39600 };
assert.ok(attendance(clock) > attendance({ ...clock, weekday: 0 }));
assert.ok(attendance(clock) > attendance({ ...clock, seconds: 0 }));
const scene = new T.Group();
const { cars, rig, update } = parkedCars(scene, world, lots, clock);
const ways = {};
for (const c of cars) ways[c.way] = (ways[c.way] ?? 0) + 1;
console.log('Car count and lots', cars.length, ways);
const p = new T.Vector3();
for (let i = 0; i < styles.length; i++) {
  const g = carBody(i),
    proxy = carBody(i, true);
  g.computeBoundingBox();
  const box = g.boundingBox;
  const n = g.attributes.position.count / 3,
    m = proxy.attributes.position.count / 3;
  console.log(styles[i][0], n, m, box.min.y.toFixed(3));
  assert.ok(n > m && n < 3000 && m < 500 && Math.abs(box.min.y) < 0.01);
  assert.ok(g.attributes.normal.array.every(Number.isFinite));
}
const camera = { position: p };
for (const vehicle of cars) {
  const { x, y, z } = vehicle;
  p.set(x, y, z);
  assert.ok(world.pushOut(p, 0.29, y + 0.26, y + 1.7) > 0.5);
}
p.set(-2000, 20, 2000);
update(camera);
assert.equal(rig.visible, false);
p.copy(cars[0]);
update(camera);
assert.equal(rig.visible, true);
assert.ok(rig.children.some(o => o.count > 0));
let d = Infinity;
for (const { pts } of traffic.routes)
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = pts[i - 1],
      [u, v] = pts[i],
      dx = u - a,
      dz = v - b;
    for (const car of cars) {
      const t = T.MathUtils.clamp(((car.x - a) * dx + (car.z - b) * dz) / (dx * dx + dz * dz), 0, 1);
      const x = a + dx * t - car.x,
        z = b + dz * t - car.z;
      const c = Math.cos(car.heading),
        s = Math.sin(car.heading);
      const [, l, w] = styles[car.id];
      const dist = Math.hypot(Math.max(0, Math.abs(x * c - z * s) - l / 2), Math.max(0, Math.abs(x * s + z * c) - w / 2));
      d = Math.min(d, dist);
    }
  }
console.log('Nearest footway', d);
assert.ok(d > 1);
assert.ok(cars.length >= 150 && cars.length <= 300 && Object.keys(ways).length === 5);
console.log('Parking density, orientation, path gaps, mesh budgets, body collisions and culling passed');
