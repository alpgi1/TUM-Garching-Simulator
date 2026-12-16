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
    headroom = 50;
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
  console.log(name, length.toFixed(1) + ' m, minimum clearance ' + headroom.toFixed(2) + ' m');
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
