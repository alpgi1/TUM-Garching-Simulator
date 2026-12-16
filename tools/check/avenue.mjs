import { galFrame, galileo } from '../../src/autumn/galileo.js';
import { W } from '../../src/world/mensa.js';
import { dining } from '../../src/autumn/dining.js';
import { faculty } from '../../src/autumn/faculty.js';
import assert from 'node:assert/strict';
import { loadWorld } from './world.mjs';
import { Body } from '../../src/player/body.js';
import * as T from 'three/webgpu';

const { world } = loadWorld();
const scene = new T.Group();
faculty(scene, world, null, null);
const traveler = new Body(world);

function test(name, points) {
  const [x, z] = points[0];
  traveler.place(x, world.support(x, z, 7), z);
  const p = traveler.pos;
  let length = 0,
    headroom = Infinity;
  for (const [a, b, y] of points.slice(1)) {
    let budget = 60 + Math.hypot(a - p.x, b - p.z) * 23;
    while (true) {
      const dx = a - p.x,
        dz = b - p.z,
        l = Math.hypot(dx, dz);
      if (l < 0.09) break;
      const last = p.clone();
      traveler.update(1 / 60, { x: dx / l, z: dz / l, run: true, jump: false });
      length += last.distanceTo(p);
      assert.ok(--budget > 0, name + ' blocked at ' + p.toArray() + ' trying to reach ' + [a, b]);
      assert.ok(Math.abs(last.y - p.y) < 0.31, 'floor discontinuity ' + p.toArray());
      if (Math.floor(budget) % 6 === 0) {
        assert.ok(!world.indoors(p.x, p.y + 0.95, p.z), 'in roof at ' + p.toArray());
        headroom = Math.min(headroom, world.headroom(p.x, p.y + 0.1, p.z, 10) + 0.1);
      }
    }
    if (y !== undefined) assert.ok(Math.abs(p.y - y) < 0.05, 'wrong floor at ' + p.toArray());
  }
  assert.ok(headroom > 1.91);
  console.log(name, length.toFixed(1) + ' m, minimum clearance ' + (headroom === Infinity ? '>10' : headroom.toFixed(2)) + ' m');
}
test('MW court to west end and back', [
  [207, -275.55],
  [185, -275.55, 6.01],
  [175, -272.45],
  [-35, -272.45, 6.01],
  [176, -272.45],
  [185, -275.55],
  [207, -275.55],
]);
test('MW work tables', [
  [204, -275.55],
  [192, -275.55],
  [188, -273, 6.01],
  [189, -275.55],
  [205, -275.55],
]);

dining(scene, world, null, false);
galileo(scene, world, null, false);
const g = (...pairs) => pairs.map(([u, v]) => galFrame.w(u, v));
const s = (...pairs) =>
  pairs.map(([u, v]) => {
    const a = (8.15 * Math.PI) / 180;
    return [143.45 + u * Math.cos(a) + v * Math.sin(a), -404.1 + u * Math.sin(a) - v * Math.cos(a)];
  });
for (const [name, path] of [
  ['StudiTUM covered terrace to west path', [...s([-22, -1.2], [-18.4, -1.2], [-18.4, -5.45], [-23, -5.45])]],
  ['Mensa north hall', [W(16, -1), W(16, 25.9), W(39, 25.9)]],
  ['Mensa south arcade', [W(26, 77), W(26, 61)]],
  ['Galileo west arcade', g([74.4, 2.1], [125, 2.1])],
  ['Galileo north colonnade', g([162, 1.9], [180, 1.9])],
  ['Galileo south passage', g([-1, 24], [19, 24])],
  ['Galileo east passage', g([27.5, 23], [27.5, 44])],
  ['Galileo centre passage', g([141, 20], [162, 20])],
  ['Galileo north passage', g([181, 24], [200, 24])],
  ['Galileo congress', g([134, 27], [134, 44])],
  ['Galileo Stellaris', g([23, -1], [23, 14])],
]) {
  test(name, [...path, ...path.slice(0, -1).reverse()]);
}
