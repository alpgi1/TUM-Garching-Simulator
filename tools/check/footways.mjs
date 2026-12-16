// Exercise the graph, rushes, skinned crowds and real walkable surfaces.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as T from 'three/webgpu';
import { loadWorld } from './world.mjs';
import { decodePack } from '../../src/data/pack.js';
import { student } from '../../src/autumn/students.js';
import { graph, population, footTraffic, servingLunch } from '../../src/autumn/flow.js';
import { walkers, walkTexture, prepareWalks } from '../../src/autumn/walkers.js';

const data = JSON.parse(readFileSync(process.argv[2] ?? 'assets/autumn/paths.json'));
const paths = graph(data.routes),
  clock = { seconds: 11 * 3600, weekday: 4 };
assert.ok(paths.neighbours.size >= 39);
const outreach = ['westGate', 'chemistry', 'enterprise', 'electric', 'physics', 'schottky'];
for (const name of outreach) assert.ok(paths.neighbours.has(name));
const seen = new Set(),
  pending = ['mi'];
while (pending.length) {
  const a = pending.pop();
  if (seen.has(a)) continue;
  seen.add(a);
  for (const e of paths.neighbours.get(a)) {
    assert.equal(e.a, a);
    assert.ok(e.length > 2);
    assert.deepEqual(e.pts.at(-1), paths.neighbours.get(e.b)[0].pts[0]);
    pending.push(e.b);
  }
}
assert.equal(seen.size, paths.neighbours.size);
const traffic = footTraffic(data, clock);
assert.equal(traffic.people.length, traffic.initial.walkers);
assert.ok(traffic.people.some(w => outreach.includes(w.edge.b)));
assert.equal(servingLunch(10.75 * 3600 - 1, 4), false);
assert.equal(servingLunch(10.75 * 3600, 4), true);
assert.equal(servingLunch(14 * 3600, 5), false);
assert.equal(servingLunch(14.5 * 3600, 4), true);
assert.equal(servingLunch(15 * 3600, 4), false);
assert.equal(servingLunch(12 * 3600, 6), false);
// Cross a weekday class-change peak while all departures are out of frame.
const shift = footTraffic(data, { seconds: 11 * 3600, weekday: 4 });
for (let i = 0; i < 3300; i++) shift.advance(0.1, { x: -2000, z: -2000 }, null);
assert.equal(shift.people.length, population(11 * 3600 + 330, 4).walkers);
assert.ok(shift.people.length < traffic.people.length);
// A perpendicular local walker still outside our lane has priority.
const crossing = footTraffic(data, clock),
  plain = footTraffic(data, clock);
const w = crossing.people[0],
  eye = { x: w.x, z: w.z };
const neighbour = { x: w.x + 1.1 * w.dx - 0.9 * w.dz, z: w.z + 1.1 * w.dz + 0.9 * w.dx, dx: w.dz, dz: -w.dx, serial: -1 };
plain.advance(1 / 60, eye, null);
crossing.advance(1 / 60, eye, null, [neighbour]);
assert.ok(w.pace < plain.people[0].pace);
assert.ok(traffic.initial.walkers > population(11 * 3600, 0).walkers);
assert.ok(population(12 * 3600, 3).lunch > population(9 * 3600, 3).lunch);
assert.ok(population(1 * 3600, 3).walkers < 10);
console.log(
  'Stops, route pairs, metres, ordinary pedestrians',
  seen.size,
  data.routes.length,
  paths.length.toFixed(1),
  traffic.people.length,
);
const cam = { position: new T.Vector3(260, 7, -267) };
const body = { pos: new T.Vector3(259, 5, -270), shown: new T.Vector3(259, 5, -270) };
const dt = 1 / 10;
let most = 0;
for (let i = 0; i < 1300; i++) {
  traffic.advance(dt, cam.position, body);
  for (const p of traffic.people) {
    assert.ok(Number.isFinite(p.x + p.z + p.yaw));
    assert.ok(p.distance >= 0 && p.distance < p.edge.length);
    most = Math.max(most, Math.abs(p.side));
  }
  if (i === 740) assert.equal(traffic.people.filter(w => w.wave).length, 16);
}
console.log('Largest local sidestep', most.toFixed(2));
assert.ok(most > 0);
const { world } = loadWorld();
const pack = decodePack(Uint8Array.from(gunzipSync(readFileSync('assets/character/student.bin.gz'))).buffer);
const { avatar } = student(pack, 1);
const map = walkTexture(avatar);
const n = 4 * map.image.width;
assert.deepEqual(map.image.data.slice(0, n), map.image.data.slice(-n));
assert.ok(map.image.data.every(v => Number.isFinite(T.DataUtils.fromHalfFloat(v))));
await prepareWalks();
const people = [],
  scene = new T.Group();
const sim = walkers(scene, pack, world, cam, { free: false, body }, people, data, clock);
let close = 0,
  medium = 0,
  far = 0;
const sizes = {};
for (const [x, z] of [
  [253, -264],
  [234, -184],
  [90, 59],
  [272, -520],
  [291, -381],
  [53, -529],
]) {
  cam.position.set(x, 7, z);
  body.pos.set(x + 2, 5, z - 2);
  body.shown.copy(body.pos);
  for (let i = 0; i < 50; i++) sim.update(1 / 60);
  scene.updateMatrixWorld(true);
  assert.ok(people.every(a => a.group.matrixWorld.elements.every(Number.isFinite)));
  close += people.filter(a => a.group.visible).length;
  scene.traverse(o => {
    const g = o.geometry;
    if (!g?.isInstancedBufferGeometry) return;
    for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite));
    sizes[o.name] = Math.max(sizes[o.name] ?? 0, g.index.count / 3);
    if (o.name.includes('distant')) far += g.instanceCount;
    else medium += g.instanceCount;
  });
}
console.log({ close, medium, far, sizes });
assert.ok(close > 0 && medium > 0 && far > 0);
for (const { pts } of data.routes) {
  for (let j = 1; j < pts.length; j++) {
    const [x, z] = pts[j - 1],
      [a, b] = pts[j],
      len = Math.hypot(a - x, b - z);
    for (let i = 0; i < len; i += 0.51) {
      const u = x + ((a - x) * i) / len,
        v = z + ((b - z) * i) / len;
      assert.ok(!world.isInside(u, v) && !world.isWater(u, v));
      const y = world.terrain.surfaceAt(u, v);
      assert.ok(world.pushOut(new T.Vector3(u, y, v), 0.245, y + 0.3, y + 1.79) < 0.005);
    }
  }
}
console.log('Connected graph, timetable, walk texture, all distance levels and routes passed');
