// Fast structural, posing and layout checks to complement slide.mjs --furnished.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as T from 'three/webgpu';
import { decodePack } from '../../src/data/pack.js';
import { extras } from '../../src/autumn/extras.js';
import { buildMagistrale } from '../../src/autumn/magistrale.js';
import { FLOOR, NF, SF } from '../../src/world/magistrale.js';

const pack = decodePack(Uint8Array.from(gunzipSync(readFileSync('assets/character/student.bin.gz'))).buffer);
const spawn = extras(pack);
const root = new T.Group(),
  boxes = [],
  poses = new Set();
const world = { addBox: q => boxes.push(q) };
let sitting = 0,
  standing = 0;
const update = buildMagistrale(root, world, null, (kit, id, x, y, z, angle, scale) => {
  spawn(kit, id, x, y, z, angle, scale);
  if (id <= 6) sitting++;
  else standing++;
});
const hit = (x, z) =>
  boxes.filter(b => {
    const dx = x - b.x,
      dz = z - b.z,
      a = Math.sin(b.yaw),
      c = Math.cos(b.yaw);
    return Math.abs(dx * a - dz * c) < b.hx && Math.abs(dx * c + dz * a) < b.hz;
  });
assert.equal(hit(...SF.w(-5, 2.58)).length, 2);
assert.equal(hit(...NF.w(-36, -5.43)).length, 2);
for (let u = -47; u <= 47; u += 0.25) assert.equal(hit(...NF.w(u, -10.6)).length, 0);
for (const b of boxes) assert.ok(b.y0 >= FLOOR && b.y1 > b.y0);
const hall = root.children[0];
update({ position: new T.Vector3(222, 6, -271) });
assert.ok(!hall.visible);
update({ position: new T.Vector3(2, 7, 81) });
assert.ok(hall.visible);
let calls = 0,
  triangles = 0;
hall.traverse(o => {
  if (!o.isInstancedMesh) return;
  calls++;
  const g = o.geometry;
  triangles += ((g.index?.count ?? g.attributes.position.count) / 3) * o.count;
  assert.ok(o.instanceMatrix.array.every(Number.isFinite));
  if (!o.material.vertexColors || poses.has(g)) return;
  poses.add(g);
  assert.ok(g.attributes.normal.array.every(Number.isFinite));
  const { min, max } = g.boundingBox;
  assert.ok(Math.abs(min.y) < 0.001);
  assert.ok(max.y > 1.13 && max.y < 2.1);
  assert.ok(max.x < 1.1 && min.x > -0.6);
  assert.ok(max.z < 0.65 && min.z > -0.65);
});
console.log({ sitting, standing, poses: poses.size, calls, triangles, solids: boxes.length });
assert.equal(poses.size, 12);
assert.ok(sitting >= 30 && standing >= 10 && calls < 40);
