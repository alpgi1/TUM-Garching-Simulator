// Walk through each public entrance and up and down the grand stair.
// Tests use the packed triangle normals, support, headroom and the real Body.
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { loadWorld } from './world.mjs';
import { Body } from '../../src/player/body.js';
import { W, canteen, floor, upper } from '../../src/world/mensa.js';
const { world, terrain } = loadWorld();
import { dining } from '../../src/autumn/dining.js';
const scene = new T.Group();
const people = [];
const visible = dining(scene, world, (_, id, u, y, v) => people.push({ id, u, y, v }), false);
console.log('Diners and staff', people.length);
assert.ok(people.length > 75);
visible({ position: new T.Vector3(260, 5, -540) });
assert.ok(scene.children.every(o => o.visible));
scene.traverse(o => {
  if (o.isInstancedMesh) assert.ok(o.instanceMatrix.array.every(Number.isFinite));
});
visible({ position: new T.Vector3() });
assert.ok(!scene.children.some(o => o.visible));
const visitor = new Body(world);
let distance = 0;
function walk(label, route) {
  const [u, v, h] = route[0],
    [x, z] = W(u, v);
  visitor.place(x, h ?? terrain.surfaceAt(x, z), z);
  let min = Infinity;
  for (const [a, b, y] of route.slice(1)) {
    const [tx, tz] = W(a, b);
    let ok = false;
    const pos = visitor.pos;
    const budget = (Math.hypot(tx - pos.x, tz - pos.z) + 3) * 40;
    for (let i = 0; i < budget; i++) {
      const d = Math.hypot(tx - pos.x, tz - pos.z);
      if (d < 0.09) {
        ok = true;
        break;
      }
      const before = pos.clone();
      visitor.update(1 / 60, { x: (tx - pos.x) / d, z: (tz - pos.z) / d, run: false, jump: false });
      distance += before.distanceTo(pos);
      assert.ok(Math.abs(pos.y - before.y) < 0.34, 'unexpected step at ' + canteen.l(pos.x, pos.z));
      assert.ok(!world.indoors(pos.x, pos.y + 0.95, pos.z), 'back of a slab above ' + canteen.l(pos.x, pos.z));
      min = Math.min(min, world.headroom(pos.x, pos.y + 0.1, pos.z, 9) + 0.1);
    }
    const here = canteen
      .l(pos.x, pos.z)
      .map(x => x.toFixed(2))
      .join(', ');
    assert.ok(ok, label + ' blocked at ' + here + ' en route to ' + a + ',' + b);
    if (y != null) assert.ok(Math.abs(pos.y - y) < 0.035, 'level at ' + here + ' got ' + pos.y + ' expected ' + y);
  }
  assert.ok(min > 1.91, label + ' headroom ' + min);
  console.log(label + ' passed, clearance ' + min.toFixed(2));
}
walk('South lobby to servery', [
  [46.94, 78],
  [46.94, 56, floor],
  [49.5, 55, floor],
  [49.5, 31, upper],
  [49.5, 55, floor],
  [46.94, 56, floor],
  [46.94, 78],
]);
walk('Court through to the east', [
  [38, 26.06],
  [46, 26.06, floor],
  [77, 26.06],
  [46, 26.06, floor],
  [38, 26.06],
]);
for (const v of [31.9, 57.94, 68.35])
  walk('Foyer ' + v, [
    [39.7, v],
    [45, v, floor],
    [39.7, v],
  ]);
for (const v of [26.07, 44.31, 59.96])
  walk('Cafeteria ' + v, [
    [13.75, v],
    [10.61, v, floor],
    [13.75, v],
  ]);
walk('Upper circuit', [
  [49.6, 31, upper],
  [14.12, 31, upper],
  [12.35, 31, upper],
  [12.35, 64.9, upper],
  [44.26, 64.9, upper],
  [44.26, 31, upper],
  [49.6, 31, upper],
]);
console.log('Public space checked over', distance.toFixed(1), 'metres');
