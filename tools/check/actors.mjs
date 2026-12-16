// Validate render budgets, bind pose compatibility, temporal sampling and
// pedestrian clearance using the production data with no graphics driver.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as T from 'three/webgpu';
import { decodePack } from '../../src/data/pack.js';
import { loadWorld } from './world.mjs';
import { NF } from '../../src/world/magistrale.js';
import { crowdShadow, crowdSkin, prepareCrowd } from '../../src/autumn/crowdMesh.js';
import { student, students } from '../../src/autumn/students.js';
import { lights, mrt, output, velocity } from 'three/tsl';
import { outfit, instances, walkTexture, fabric } from '../../src/autumn/walkers.js';
import { parkedBikes } from '../../src/autumn/parking.js';
import { courtPaths } from '../../src/autumn/courtPaths.js';

const load = name => decodePack(Uint8Array.from(gunzipSync(readFileSync(name))).buffer);
const uniform = load('assets/character/student.bin.gz');
await prepareCrowd();
let before = 0,
  after = 0,
  shadow = 0,
  original = 0,
  peak = 0,
  mid = 0;
const point = new T.Vector3(),
  probe = new T.Vector3();
const floor = { support: () => 0, terrain: { surfaceAt: () => 0 } };
const pos = new T.Vector3(2, 0, -1);
const body = { pos, shown: pos, speed: 1.28, turn: 0, grounded: true, yaw: 0.33, landed: 0 };
for (let id = 1; id <= 12; id++) {
  const a = student(uniform, id).avatar;
  const sampled = outfit(a);
  const room = new T.Group();
  const model = instances(sampled, new T.MeshBasicMaterial(), room, false);
  model.reset();
  const g = room.children[0].geometry;
  mid = Math.max(mid, g.index.count / 3);
  assert.ok(g.index.count < 2500 * 3 && g.index.count >= 300);
  assert.ok(g.index.array.every(v => v < g.attributes.position.count));
  const parts = [];
  let total = a.mesh.geometry.attributes.position.count;
  a.group.traverse(o => {
    if (!o.isMesh) return;
    before++;
    original += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
    if (!o.parent.isBone) return;
    parts.push({
      bone: o.parent,
      vertex: total,
      local: point.fromBufferAttribute(o.geometry.attributes.position, 0).clone().applyMatrix4(o.matrix),
    });
    total += o.geometry.attributes.position.count;
  });
  crowdSkin(a);
  crowdShadow(a.mesh);
  a.group.traverse(o => {
    if (o.isMesh) after++;
  });
  const geo = a.mesh.geometry,
    full = geo.drawRange.count;
  assert.equal(geo.attributes.position.count, total);
  assert.equal(geo.attributes.skinWeight.count, total);
  for (let i = 0; i < 2; i++) {
    a.update(1 / 30, body, floor);
    a.group.updateMatrixWorld(true);
    for (const p of parts) {
      const ref = point.copy(p.local).applyMatrix4(p.bone.matrixWorld);
      probe.fromBufferAttribute(geo.attributes.position, p.vertex);
      a.mesh.applyBoneTransform(p.vertex, probe).applyMatrix4(a.mesh.matrixWorld);
      peak = Math.max(peak, ref.distanceTo(probe));
    }
  }
  a.mesh.onBeforeShadow();
  assert.equal(geo.drawRange.start, full);
  assert.equal(geo.drawRange.count + full, geo.index.count);
  shadow += geo.drawRange.count / 3;
  a.mesh.onAfterShadow();
  assert.deepEqual(geo.drawRange, { start: 0, count: full });
  if (id === 1) {
    const h = new WeakMap(),
      scene = new T.Scene(),
      mat = fabric(walkTexture(student(uniform, 1).avatar));
    const medium = instances(sampled, mat, scene, false, h);
    const far = instances(sampled, mat, scene, true, h);
    const a = { x: 1, z: 0, dx: 1, dz: 0, phase: 0.1, scale: 1 };
    const b = { ...a, x: 2, phase: 0.3 };
    medium.reset();
    far.reset();
    medium.add(a, 0, 1, 1);
    medium.add(b, 0, 1, 1);
    medium.finish();
    far.finish();
    medium.reset();
    far.reset();
    b.x = 2.2;
    b.phase = 0.5;
    far.add(b, 0, 1, 1);
    far.finish();
    medium.finish();
    for (const forceWebGL of [true, false]) {
      const renderer = new T.WebGPURenderer({ canvas: { width: 720, height: 450 }, forceWebGL });
      renderer._bindings = undefined;
      renderer.hasFeature = () => false;
      renderer.hasCompatibility = () => true;
      for (const motion of [true, false]) {
        renderer.setMRT(motion ? mrt({ output, velocity }) : null);
        const b = renderer.backend.createNodeBuilder(scene.children[1], renderer);
        b.camera = new T.PerspectiveCamera();
        b.scene = scene;
        b.lightsNode = lights([new T.DirectionalLight()]);
        b.build();
        assert.equal(b.vertexShader.includes('aLastMove'), motion);
        assert.equal(b.vertexShader.includes('aLastStart'), motion);
        assert.ok(b.vertexShader.includes('aMove'));
      }
    }
    const attrs = scene.children[1].geometry.attributes;
    assert.equal(attrs.aLastStart.getX(0), 2);
    assert.ok(Math.abs(attrs.aLastMove.getZ(0) - 0.3) < 1e-5);
    assert.ok(Math.abs(attrs.aStart.getX(0) - 2.2) < 1e-5);
    assert.equal(attrs.aMove.getZ(0), 0.5);
    far.reset();
    far.finish();
    far.reset();
    b.x = 9;
    far.add(b, 0, 1, 1);
    assert.equal(attrs.aLastStart.getX(0), 9);
  }
}
console.log(
  'MW cast submissions per pass',
  before,
  after,
  'shadow triangles',
  original,
  shadow,
  'max accessory drift',
  peak,
  'max middle triangles',
  mid,
);
assert.ok(peak < 0.0001 && after === 12 && before >= 36 && shadow < original * 0.2);
const { world, manifest, models } = loadWorld();
const props = load('data/pack/' + manifest.props);
const scene = new T.Group();
const parking = parkedBikes(scene, world, props, models);
const camera = { position: new T.Vector3(225.4, 7.4, -272.56) };
parking.update(camera);
const profiles = new Set(parking.meshes.slice(0, -1).map(o => o.geometry.name));
assert.equal(profiles.size, 3);
assert.equal(parking.meshes.at(-1).castShadow, false);
assert.ok(parking.meshes.at(-1).geometry.attributes.position.count / 3 < 350);
for (const o of parking.meshes) if (o.count) assert.ok(Number.isFinite(o.boundingSphere.radius));
const points = props.arrays.points;
const racks = [];
for (let i = 0; i < points.length; i += 5) if (points[i + 4] === 3) racks.push({ x: points[i], z: points[i + 2] });
const survey = [];
for (const [site, x, z] of [
  ['MW', 211, -270],
  ['MI', ...NF.w(83, -38)],
  ['Campus', 0, 0],
]) {
  const nearby = b => site === 'Campus' || (b.x - x) ** 2 + (b.z - z) ** 2 < 105 ** 2;
  const sites = racks.filter(nearby).length,
    bikes = parking.rows.filter(nearby).length;
  survey.push({ site, sites, bikes, modelledRatio: bikes / sites });
  assert.ok(bikes / sites >= 0.4 && bikes / sites <= 0.9);
}
console.log('Simulated regular rack occupancy, excluding custom courtyard furniture', survey);
const feet = new T.Vector3();
let closest = Infinity,
  clear = Infinity,
  step = 0;
for (const walker of [null, { x: 220, z: -274.3 }, { x: 235.55, z: -270.85 }]) {
  const paths = courtPaths();
  for (let i = 0; i < 2400; i++) {
    paths.advance(0.05, walker);
    for (const p of paths.people) {
      if (!p.lane) continue;
      for (const q of paths.people) if (q !== p) closest = Math.min(closest, Math.hypot(p.x - q.x, p.z - q.z));
      if (walker) clear = Math.min(clear, Math.hypot(p.x - walker.x, p.z - walker.z));
      if (i % 5 === 0) {
        const y = world.terrain.surfaceAt(p.x, p.z);
        step = Math.max(step, world.pushOut(feet.set(p.x, y, p.z), 0.246, y + 0.26, y + 1.81));
      }
    }
  }
}
console.log('Minimum neighbour distance, player gap and largest correction', closest, clear, step);
assert.ok(closest > 0.56 && clear > 0.69 && step < 0.005);
const people = [];
const player = { body, free: false };
const animate = students(scene, uniform, floor, player, camera, people);
animate(0);
assert.equal(people.length, 12);
const first = people[0];
camera.position.copy(first.group.position);
animate(1 / 60);
assert.equal(first.group.visible, false);
camera.position.set(225, 7, -272);
animate(1 / 60);
assert.ok(first.mesh.material.opacity > 0 && first.mesh.material.opacity < 0.2);
console.log('One skin per actor, pose history, canopy clearance, parking styles and close camera fade passed');
