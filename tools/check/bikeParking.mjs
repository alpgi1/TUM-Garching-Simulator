// Audit only the regular Sheffield racks. Count what the renderer submits,
// independently of the placement algorithm, including both levels of detail.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as T from 'three/webgpu';
import { loadWorld } from './world.mjs';
import { decodePack } from '../../src/data/pack.js';
import { NF } from '../../src/world/magistrale.js';
import { KIND } from '../../src/world/bike.js';
import { parkedBikes } from '../../src/autumn/parking.js';
import { miSquare } from '../../src/autumn/miSquare.js';
import { galileo } from '../../src/autumn/galileo.js';
import { station } from '../../src/autumn/station.js';

const { world, manifest, models } = loadWorld();
const pack = name => decodePack(Uint8Array.from(gunzipSync(readFileSync('data/pack/' + name))).buffer);
const props = pack(manifest.props);
const scene = new T.Group();
// Match the conservative trunk fixture in tools/check/cycling.mjs.
const trees = pack(manifest.trees).arrays;
for (let i = 0; i < trees.h.length; i++) {
  const [x, y, z] = trees.xyz.subarray(i * 3, i * 3 + 3);
  world.addBox({ x, z, yaw: 0, hx: 0.19, hz: 0.19, y0: y, y1: y + trees.h[i] * 0.5 });
}
miSquare(scene, world, null, false);
station(scene, world, null, false);
galileo(scene, world, null, false);
const parking = parkedBikes(scene, world, props, models);
const points = props.arrays.points;
const racks = [];
for (let i = 0; i < points.length; i += 5) {
  if (points[i + 4] === 3) racks.push({ x: points[i], y: points[i + 1], z: points[i + 2], turn: points[i + 3] });
}
const matrix = new T.Matrix4();
const position = new T.Vector3();
const seen = new Set();
const profiles = new Set();
const batches = parking.meshes.slice(0, -1);
const distant = parking.meshes.at(-1);
for (const mesh of batches) {
  assert.ok(mesh.isInstancedMesh);
  if (mesh.geometry.name !== 'Rental step-through') continue;
  const g = mesh.geometry;
  assert.ok(mesh.material.maskNode);
  assert.equal(g.index.array.filter(i => g.attributes.aM.getZ(i) === KIND.decal).length, 12);
  // From each side the label lies just above its insert. Check both ends
  // so a flipped or floating decal cannot pass by triangle count alone.
  const bike = new T.Mesh(g, mesh.material);
  const axis = new T.Vector3(1, 0, 0);
  for (const side of [-1, 1]) {
    const dir = new T.Vector3(0, 0, -side).applyAxisAngle(axis, -0.08);
    for (const x of [-0.755, -0.485]) {
      const start = new T.Vector3(x, 0.575, side * 0.11).applyAxisAngle(axis, -0.08);
      const [label, insert] = new T.Raycaster(start, dir).intersectObject(bike);
      assert.equal(g.attributes.aM.getZ(label.face.a), KIND.decal);
      assert.ok(Math.abs(insert.distance - label.distance - 0.002) < 0.0001);
    }
  }
}
const covered = [];
for (const rack of racks) {
  // A camera within 20 metres sees the complete row in the near pass.
  if (covered.some(c => Math.hypot(c.x - rack.x, c.z - rack.z, c.y - rack.y) < 20)) continue;
  covered.push(rack);
  position.set(rack.x, rack.y + 1.65, rack.z);
  parking.update({ position });
  const visible = new Set();
  for (const mesh of parking.meshes) {
    if (!mesh.visible) continue;
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      const x = matrix.elements[12],
        z = matrix.elements[14];
      // Match the physical bike centre to the normal of a baked stand,
      // never to the simulation's list of successful placements.
      const source = racks.find(r => {
        const a = x - r.x,
          b = z - r.z;
        return Math.abs(Math.hypot(a, b) - 0.23) < 0.001 && Math.abs(a * Math.cos(r.turn) - b * Math.sin(r.turn)) < 0.001;
      });
      assert.ok(source, 'Floating bike outside a stand');
      assert.ok(!visible.has(source), 'Duplicate bike in the same frame');
      visible.add(source);
      if (mesh !== distant) {
        seen.add(source);
        profiles.add(mesh.geometry.name);
      }
    }
  }
}
assert.equal(profiles.size, 3);
assert.equal(seen.size, parking.rows.length);
assert.ok(seen.size >= 300 && seen.size <= 600);
const counts = [];
for (const [site, x, z] of [['MW', 211, -270], ['MI', ...NF.w(83, -38)], ['campus', 0, 0]]) {
  const group = racks.filter(r => site === 'campus' || Math.hypot(r.x - x, r.z - z) < 105);
  const occupied = group.filter(r => seen.has(r)).length;
  const ratio = occupied / group.length;
  const report = scene.userData.simulatedBikeParking[site];
  assert.equal(report.occupied, occupied);
  assert.equal(report.stands, group.length);
  if (site !== 'campus') assert.ok(ratio >= 0.4 && ratio <= 0.9);
  counts.push({ site, stands: group.length, occupied, percent: (ratio * 100).toFixed(1) });
}
console.table(counts);
console.log('Simulated regular stands only. Camera positions', covered.length, 'profiles', [...profiles]);
