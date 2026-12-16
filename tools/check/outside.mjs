// Run from the project root. Survey props including tree trunks are sampled
// without a renderer. A conservative trunk radius replaces species geometry.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { loadWorld } from './world.mjs';
import { decodePack } from '../../src/data/pack.js';
import { miSquare } from '../../src/autumn/miSquare.js';
import { galileo, galFrame } from '../../src/autumn/galileo.js';
import { birds } from '../../src/autumn/birds.js';
import { station, stops } from '../../src/autumn/station.js';
import { parkedBikes } from '../../src/autumn/parking.js';
import { autumnLeaves } from '../../src/autumn/leaffall.js';
import { NF } from '../../src/world/magistrale.js';
const pack = name => decodePack(Uint8Array.from(gunzipSync(readFileSync('data/pack/' + name))).buffer);
const { world, manifest, models } = loadWorld();
const trees = pack(manifest.trees).arrays;
const forest = { arch: [], inst: [], archetypes: [{ kind: 0 }] };
for (let i = 0; i < trees.h.length; i++) {
  const [x, y, z] = trees.xyz.subarray(i * 3, i * 3 + 3),
    h = trees.h[i];
  world.addBox({ x, z, yaw: 0, hx: 0.12, hz: 0.12, y0: y, y1: y + h * 0.5 });
  forest.arch.push(0);
  forest.inst.push(x, y, z, h, 0, 1, 0, 0);
}
const scene = new T.Group();
const plaza = [];
const tick = miSquare(
  scene,
  world,
  (_, id, u, y, v) => {
    if (id > 6) plaza.push([...NF.w(u, v), y]);
  },
  false,
);
const camera = { position: new T.Vector3() };
const waiting = [];
const entrances = station(scene, world, (_, id, x, y, z) => waiting.push({ id, x, y, z }), false);
assert.equal(waiting.length, 17);
const fly = birds(scene, world);
const terrace = galileo(
  scene,
  world,
  (_, id, u, y, v) => {
    if (id > 6) {
      const [x, z] = galFrame.w(u, v);
      waiting.push({ id, x, y, z });
    }
  },
  false,
);
const parking = parkedBikes(scene, world, pack(manifest.props), models);
const drift = autumnLeaves(scene, world, forest, new T.Texture());
const checkAt = (x, z) => {
  camera.position.set(x, 8, z);
  tick(camera);
  entrances(camera);
  terrace(camera);
  fly(1 / 60, camera);
  parking.update(camera);
  drift(camera, 1 / 60, { grounded: false });
  let n = 0;
  for (const mesh of parking.meshes) {
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
    n += mesh.count;
  }
  assert.equal(n, parking.rows.filter(b => camera.position.distanceTo(new T.Vector3(b.x, b.y, b.z)) < 78).length);
  return n;
};
const mi = checkAt(...NF.w(83, -38)),
  u6 = checkAt(249, -258),
  north = checkAt(268, -513);
assert.ok(mi > 0 && u6 > 0);
assert.ok(parking.rows.length >= 300 && parking.rows.length <= 600);
assert.equal(checkAt(20000, 20000), 0);
assert.equal(scene.getObjectByName('Campus • leaf fall').visible, false);
assert.equal(checkAt(...NF.w(83, -38)), mi);
assert.ok(scene.getObjectByName('Campus • leaf fall').visible);
console.log('Parked bikes within 78 m of each stop', { mi, u6, north, total: parking.rows.length });
function clear(x, z, y = world.terrain.surfaceAt(x, z)) {
  const s = new T.Vector3(x, y, z);
  assert.ok(world.pushOut(s, 0.3, y + 0.34, y + 1.79) < 0.01, 'Blocked at ' + x + ', ' + z);
}
assert.equal(plaza.length, 11);
for (const pos of plaza) clear(...pos);
// Come along the east side of the tree row at u ≈ 58, then turn into the porch.
for (let v = -54; v <= -12; v += 0.2) clear(...NF.w(57.8 + Math.max(0, Math.min(2.6, (-v - 21) * 0.35)), v), 6.55);
for (let u = 77; u <= 97; u += 0.2) clear(...NF.w(u, 10), 6.55);
for (const b of parking.rows) {
  const pos = new T.Vector3(b.x + 0.02, b.y, b.z + 0.02);
  assert.ok(world.pushOut(pos, 0.3, b.y + 0.34, b.y + 1.8) > 0.08);
}
console.log('MI north and east doors, culling, leaf relocation and bike collisions passed');

for (const stop of stops) {
  const [x, z] = stop.machine;
  checkAt(x, z);
  assert.ok(scene.getObjectByName('U6 • entrance ' + stop.id).visible);
  const pos = new T.Vector3(x, 5, z);
  assert.ok(world.pushOut(pos, 0.3, 5.4, 6.7) > 0.3);
}
for (const { x, y, z } of waiting) clear(x, z, y);
checkAt(264, -265);
const doves = scene.getObjectByName('Rock doves');
const high = scene.getObjectByName('Campus • circling birds');
const wings = scene.getObjectByName('Campus • wingbeats');
assert.equal(doves.count, 8);
assert.equal(high.count, 26);
assert.equal(wings.count, 52);
const from = doves.instanceMatrix.array.slice();
let up = 0;
for (let i = 0; i < 600; i++) {
  fly(1 / 60, camera);
  for (const o of [doves, high, wings, ...doves.parent.children]) assert.ok(o.instanceMatrix.array.every(Number.isFinite));
  for (let k = 0; k < 8; k++) {
    const [x, y, z] = doves.instanceMatrix.array.subarray(k * 16 + 12, k * 16 + 15);
    const h = y - world.terrain.surfaceAt(x, z);
    assert.ok(h >= -0.002 && h <= 0.145);
    if (h > 0.11) up++;
  }
}
assert.ok(up > 0);
assert.notDeepEqual(from, doves.instanceMatrix.array);
checkAt(20000, 20000);
assert.ok(!doves.parent.visible && !wings.visible && !high.visible);
for (const stop of stops) assert.ok(!scene.getObjectByName('U6 • entrance ' + stop.id).visible);
console.log('All three U6 machines, waiting groups, pigeon height and bird trajectories passed');

// From the bottom landing into the sunken court, between both rows of tables.
for (let v = 1.5; v < 14; v += 0.17) clear(...galFrame.w(203.08, v), 0.6);
for (let u = 203.08; u < 212.8; u += 0.17) clear(...galFrame.w(u, 14), 0.6);
for (let u = 74.3; u < 125.4; u += 0.19) clear(...galFrame.w(u, 2.1));
for (const [u, v] of [
  [210, 13],
  [25, 3],
  [94, 2],
]) {
  checkAt(...galFrame.w(u, v));
  const court = scene.getObjectByName('Galileo • north terrace');
  assert.equal(court.parent.visible, u === 210);
}
console.log('Galileo arcade and north terrace paths and culling passed');
