import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { CollisionWorld } from '../../src/player/collision.js';
import { Body, RADIUS, HEIGHT } from '../../src/player/body.js';
import { buildAuditorium, lecturePlan } from '../../src/autumn/mw2001.js';

const world = new CollisionWorld({
  ground: {
    image: { data: [0] },
    userData: { classes: ['floor', 'water', 'building'], x0: -20, z0: -20, res: 40, nx: 1, nz: 1 },
  },
  terrain: { surfaceAt: () => 0 },
  chunks: [],
  props: { arrays: { points: [], lines: [] } },
  forest: { eachTrunk() {} },
  campus: { x0: -20, x1: 20, z0: -20, z1: 20 },
});
const seats = [];
const hall = buildAuditorium(new T.Group(), world, (_, id, x, y, z) => seats.push({ id, x, y, z }));
const { entrance, goal, seat } = lecturePlan;
assert.deepEqual(hall.userData.seats, { lower: 732, gallery: 162, occupied: 23 });
const lecturer = seats.pop();
assert.equal(lecturer.id, 10);
assert.equal(seats.length, hall.userData.seats.occupied);
assert.ok(seats.every((p) => p.id <= 6 && Math.hypot(p.x - seat.x, p.z - seat.z) > 0.5));
let tris = 0;
hall.traverse((o) => {
  if (!o.isInstancedMesh) return;
  assert.ok(o.instanceMatrix.array.every(Number.isFinite));
  assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
  tris += ((o.geometry.index?.count || o.geometry.attributes.position.count) / 3) * o.count;
});

const support = (x, z) => world.support(x, z, 6);
assert.equal(support(entrance.x, entrance.z), entrance.y);
assert.equal(support(goal.x, goal.z), goal.y);
assert.ok(support(seat.x, seat.z) > 0.89);
assert.ok(support(0.15, -9.43) > 1);
assert.ok(support(lecturer.x, lecturer.z) > 1.5);
assert.ok(support(-2.51, -9.43) > 0.74);
const body = new Body(world);
const { pos } = body;
function go(x, z, run) {
  const heights = new Set([pos.y]);
  for (let i = 0; i < 1800; i++) {
    const dx = x - pos.x,
      dz = z - pos.z,
      r = Math.hypot(dx, dz);
    if (r < 0.024) return heights.size;
    const prev = pos.y;
    body.update(1 / 120, { x: dx / r, z: dz / r, run, jump: false });
    assert.ok(body.grounded);
    assert.ok(Math.abs(pos.y - prev) < 0.151, `missed a tread at ${pos.toArray()}`);
    heights.add(pos.y);
  }
  assert.fail('stuck at ' + pos.toArray() + ' reaching ' + [x, z]);
}
// Test both paths at walking and running speeds, down to the desk and
// back to the hinged door on the opposite side.
const foot = entrance.x + Math.tan(entrance.yaw) * (entrance.z - goal.z);
for (const s of [-1, 1])
  for (const run of [false, true]) {
    body.place(s * entrance.x, entrance.y, entrance.z);
    assert.equal(go(s * foot, goal.z, run), 35);
    go(goal.x, goal.z, run);
    go(-s * foot, goal.z, run);
    assert.equal(go(-s * entrance.x, entrance.z, run), 35);
  }
// The capsule must fit either side of the centre line as well. Sample with
// a denser spacing than the step length, in addition to actually walking it.
for (const s of [-1, 1])
  for (const offset of [-0.29, 0, 0.29]) {
    for (let z = goal.z; z < 10; z += 0.07) {
      const x = s * (entrance.x + Math.tan(entrance.yaw) * (entrance.z - z)) + offset;
      const y = support(x, z);
      assert.equal(world.pushOut(new T.Vector3(x, y, z), RADIUS, y + 0.35, y + HEIGHT), 0);
    }
  }
for (const [x, z, y] of [
  [0, -12.49, 0],
  [-7.54, 11.02, entrance.y],
  [7.7, 10.66, entrance.y],
  [0, 8.85, entrance.y],
  [1.5, -6.67, 0],
]) {
  assert.ok(world.pushOut(new T.Vector3(x, y, z), RADIUS, y + 0.35, y + HEIGHT) > 0);
}
// The sight lines are tested against the rendered shell. No canvas is needed.
hall.updateWorldMatrix(true, true);
const shell = hall.children.filter(
  (o) => o.isInstancedMesh && ['BoxGeometry', 'RingGeometry'].includes(o.geometry.type),
);
const ray = new T.Raycaster();
for (const eye of [new T.Vector3(entrance.x, entrance.y + 1.61, entrance.z), new T.Vector3(seat.x, seat.y, seat.z)]) {
  for (let i = 0; i < 24; i++)
    for (const pitch of [-0.35, 0, 0.2, 0.6, 1.25]) {
      ray.set(eye, new T.Vector3(0, 0, -1).applyEuler(new T.Euler(pitch, (i * Math.PI) / 12, 0, 'YXZ')));
      assert.ok(ray.intersectObjects(shell, false).length > 0, 'uncovered sight line at ' + eye.toArray());
    }
}
console.log('MW 2001', hall.userData.seats, { tris, colliders: world.count, treadsPerAisle: 34, roundTrips: 4 });
