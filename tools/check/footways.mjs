// Exercise the graph, rushes, skinned crowds and real walkable surfaces.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as T from 'three/webgpu';
import { loadWorld } from './world.mjs';
import { decodePack } from '../../src/data/pack.js';
import { student } from '../../src/autumn/students.js';
import { graph, population, footTraffic } from '../../src/autumn/flow.js';
import { walkers, walkTexture, prepareWalks } from '../../src/autumn/walkers.js';

const data = JSON.parse(readFileSync(process.argv[2] ?? 'assets/autumn/paths.json'));
const paths = graph(data.routes),
  clock = { seconds: 11 * 3600, weekday: 4 };
assert.ok(paths.neighbours.size >= 25);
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
