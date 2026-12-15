// Run from the project root. Survey props including tree trunks are sampled
// without a renderer. A conservative trunk radius replaces species geometry.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { loadWorld } from './world.mjs';
import { decodePack } from '../../src/data/pack.js';
import { miSquare } from '../../src/autumn/miSquare.js';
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
const tick = miSquare(scene, world, (_, id, u, y, v) => {
  if (id > 6) plaza.push([...NF.w(u, v), y]);
}, false);
const camera = { position: new T.Vector3() };
const parking = parkedBikes(scene, world, pack(manifest.props), models);
const drift = autumnLeaves(scene, world, forest, new T.Texture());
const checkAt = (x, z) => {
  camera.position.set(x, 8, z);
  tick(camera);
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
