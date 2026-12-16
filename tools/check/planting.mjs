import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as T from 'three/webgpu';
import { loadWorld } from './world.mjs';
import { DESIRE } from '../sites/ground-detail.mjs';
import { Body } from '../../src/player/body.js';
import { decodePack } from '../../src/data/pack.js';
import { planting } from '../../src/autumn/planting.js';

const read = name => JSON.parse(readFileSync(name, 'utf8'));
const data = read('assets/autumn/planting.json');
const { world, manifest } = loadWorld();
const scene = new T.Group();
const update = planting(scene, world, data);
assert.ok(data.hedges.length > 200);
assert.ok(data.items.length > 900);
assert.equal(data.items.filter(([type]) => type === 'pot').length, 4);
const segments = [];
for (const { pts } of [...read('assets/autumn/paths.json').routes, ...read('assets/autumn/cycleways.json')]) {
  for (let i = 1; i < pts.length; i++) segments.push(new T.Line3(new T.Vector3(...pts[i - 1]), new T.Vector3(...pts[i])));
}
let minGap = Infinity;
const q = new T.Vector3();
for (let i = 0; i < data.items.length; i++) {
  const [type, x, y, z, r] = data.items[i];
  assert.ok(!world.isWater(x, z) && !world.isInside(x, z));
  assert.ok(Math.abs(world.terrain.surfaceAt(x, z) - y) < 0.01);
  const p = new T.Vector3(x, z, 0);
  for (const segment of segments) minGap = Math.min(minGap, segment.closestPointToPoint(p, true, q).distanceTo(p) - r);
  for (let j = 0; j < i; j++) {
    const [, a, , b, d] = data.items[j];
    assert.ok(Math.hypot(x - a, z - b) >= d + r - 0.0001);
  }
  if (type === 'pot') assert.ok(world.pushOut(new T.Vector3(x + 0.83, y, z), 0.2, y + 0.15, y + 1.6) > 0.01);
}
assert.ok(minGap >= 1.45);
let instances = 0;
scene.traverse(o => {
  if (o.isInstancedMesh) {
    assert.ok(o.instanceMatrix.array.every(Number.isFinite));
    assert.ok(o.instanceColor.array.every(Number.isFinite));
    instances += o.count;
  }
});
assert.ok(instances > 18000 && instances < 40000);
update({ position: { x: 167, y: 6, z: -89 } });
assert.ok(scene.children.some(g => g.visible));
update({ position: { x: 167, y: 180, z: -89 } });
assert.ok(scene.children.every(g => !g.visible));
for (let i = 0; i < 13; i++) {
  const a = -1.38 + i * 0.24,
    x = 161.45 + 8.36 * Math.cos(a),
    z = -88.52 + 8.36 * Math.sin(a);
  assert.ok(Math.abs(world.support(x, z, 12) - 10.18) < 0.61, 'No roof under the trellis');
}
const {
  meta: { mask },
  arrays: { wear },
} = decodePack(Uint8Array.from(gunzipSync(readFileSync('data/pack/' + manifest.detail))).buffer);
function walk([x, z], [a, b]) {
  const body = new Body(world);
  body.place(x, world.support(x, z, 7), z);
  for (let step = 0; step < 600; step++) {
    const dx = a - body.pos.x,
      dz = b - body.pos.z,
      len = Math.hypot(dx, dz);
    if (len < 0.1) return;
    body.update(1 / 60, { x: dx / len, z: dz / len, jump: false, run: true });
  }
  assert.fail('Blocked at ' + body.pos.toArray());
}
for (const {
  pts: [a, b],
} of DESIRE) {
  let peak = 0;
  for (let i = 0; i <= 30; i++) {
    const u = Math.floor((a[0] + ((b[0] - a[0]) * i) / 30 - mask.x0) / mask.res);
    const v = Math.floor((a[1] + ((b[1] - a[1]) * i) / 30 - mask.z0) / mask.res);
    peak = Math.max(peak, wear[u + mask.nx * v]);
  }
  assert.ok(peak > 100);
  walk(a, b);
  walk(b, a);
}
console.log({ tiles: scene.children.length, instances, minGap });
console.log('Plant spacing, route buffers, pot collision, roof support, culling and grass crossings passed');
