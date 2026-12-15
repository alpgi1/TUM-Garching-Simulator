// Fast CPU checks for the optional autumn edition. No server, browser or GPU needed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as T from 'three/webgpu';
import { decodePack } from '../../src/data/pack.js';
import { stats } from '../../src/autumn/performance.js';
import { student } from '../../src/autumn/students.js';
import { packMotion } from '../../src/autumn/motion.js';
import { drift } from '../../src/autumn/canopy.js';

const file = path => Uint8Array.from(gunzipSync(readFileSync(path)));
const pack = decodePack(file('assets/character/student.bin.gz').buffer);
const light = file('assets/autumn/court-light.bin.gz');
assert.equal(light.length, 52 * 28 * 12 * 4);
const probe = (x, y, z) => Array.from(light.slice(4 * (x - 197 + (z + 287 + y * 28) * 52), 4 * (x - 196 + (z + 287 + y * 28) * 52)));
const entrance = probe(203, 1, -275),
  square = probe(227, 1, -275);
console.log('First bounce and visible sky at the door and the square', entrance, square);
assert.ok(entrance[3] < square[3]);
assert.equal(stats([12, 20, 20, 28]).fps, 50);
assert.equal(stats([...Array(19).fill(10), 100]).p95, 10);

const shapes = new Set();
for (let id = 0; id < 13; id++) {
  const { avatar: a } = student(pack, id);
  if ([2, 4, 9].includes(id)) {
    // Look towards each pupil in head-local space. The hat used to cover both eyes.
    const hat = new T.Mesh(a.spine.head.getObjectByName('Hair and hats').geometry);
    for (const x of [-0.043, 0.043]) {
      const ray = new T.Raycaster(new T.Vector3(x, 0.109, 0.4), new T.Vector3(0, 0, -1), 0, 0.29);
      assert.equal(ray.intersectObject(hat).length, 0, 'hat should leave both eyes visible');
    }
  }
  const g = a.mesh.geometry;
  shapes.add(g.name);
  for (const att of Object.values(g.attributes)) assert.ok(att.array.every(Number.isFinite));
  assert.ok(g.index.array.every(v => v < g.attributes.position.count));
  assert.ok(g.attributes.skinIndex.array.every(j => j < a.mesh.skeleton.bones.length));
  const weights = g.attributes.skinWeight;
  for (let i = 0; i < weights.count; i++) {
    const sum = weights.getX(i) + weights.getY(i) + weights.getZ(i) + weights.getW(i);
    assert.ok(Math.abs(1 - sum) < 0.012);
  }
}
assert.equal(shapes.size, 3);
const ground = { support: () => 0, terrain: { surfaceAt: () => 0 } };
const pos = new T.Vector3(),
  body = { pos, shown: pos, grounded: true, speed: 1.4, turn: 0, landed: 0, yaw: 0 };
function walk(lock, rate) {
  const { avatar: a, bag } = student(pack, 0);
  if (!lock) a.gait = null;
  const swing = packMotion(a, bag),
    prev = new T.Vector3(),
    v = new T.Vector3();
  let total = 0,
    time = 0,
    peak = 0;
  pos.set(0, 0, 0);
  for (let i = 0; i < 5 * rate; i++) {
    body.speed = i < rate * 3 ? 1.4 : i < 4 * rate ? 4 : 0;
    pos.z -= body.speed / rate;
    a.update(1 / rate, body, ground);
    swing(1 / rate, body, false);
    a.legs[0].foot.getWorldPosition(v);
    if (i > rate && i < 3 * rate && a.phase % 1 > 0.09 && a.phase % 1 < 0.32) {
      total += Math.hypot(v.x - prev.x, v.z - prev.z);
      time += 1 / rate;
    }
    prev.copy(v);
    peak = Math.max(peak, Math.abs(bag.rotation.z));
  }
  assert.ok(peak > 0.02 && peak < 0.25);
  assert.ok(Math.abs(bag.rotation.z) < 0.003, 'backpack settles');
  return total / time;
}
for (const hz of [30, 60, 144]) {
  const free = walk(false, hz),
    anchored = walk(true, hz);
  console.log('Ankle drift at ' + hz + ' Hz (m/s)', free.toFixed(3), 'to', anchored.toFixed(3));
  assert.ok(anchored < free);
}
const parent = new T.Group();
const tick = drift(parent, ground, null, [[0, 0, 0, 7, 3]], [0xef811e]);
const mesh = parent.children[0];
assert.ok(mesh.count >= 200);
tick(0, body);
const before = mesh.instanceMatrix.array.slice();
for (let i = 0; i < 180; i++) tick(1 / 30, body);
const after = mesh.instanceMatrix.array;
assert.ok(after.every(Number.isFinite) && after.some((x, i) => x !== before[i]));
for (let i = 13; i < after.length; i += 16) assert.ok(after[i] > 0);
console.log('Court light, clothing, motion, falling leaves and frame stats passed');
