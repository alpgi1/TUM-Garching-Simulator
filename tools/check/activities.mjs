import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { loadWorld } from './world.mjs';
import { Body } from '../../src/player/body.js';
import { faculty } from '../../src/autumn/faculty.js';
import { buildCourtGame, courtPoint, courtLocal, onCourt, shoot, charge, advance } from '../../src/autumn/courtGame.js';
import { startPoint, deskRoute, readRecord, tickRace } from '../../src/autumn/afterClass.js';

const { world } = loadWorld(),
  scene = new T.Group();
faculty(scene, world, null, null);
const court = buildCourtGame(scene, world);
assert.equal(court.group.children.length, 4);
for (const mesh of court.group.children) assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
for (const [u, v] of [
  [0, -6.7],
  [3, 4],
  [-3, 4],
  [1, -10],
  [2, 8],
  [4, -2],
]) {
  const [x, z] = courtPoint(u, v);
  const p = world.freeSpot(x, z, 0.33, 1.8);
  assert.ok(onCourt(p));
  assert.ok(Math.hypot(x - p.x, z - p.z) < 0.01, JSON.stringify(p));
  assert.ok(Math.abs(courtLocal(p)[0] - u) < 1e-6);
  for (const fps of [30, 60, 144]) {
    const goal = court.targets[v < 0 ? 0 : 1];
    for (const time of [0.1, 0.72, 1.28]) {
      const shot = shoot(p, goal, charge(time));
      for (let i = 0; i < 4 * fps && !shot.done; i++) advance(shot, 1 / fps, court.level);
      assert.equal(shot.done, true);
      assert.equal(shot.scored, time > 0.1, JSON.stringify({ u, v, time, shot }));
      assert.equal(shot.points, Math.hypot(u, v - goal.v) >= 6.75 ? 3 : 2);
    }
  }
}
assert.deepEqual(readRecord({ getItem: () => '{' }), { hoops: 0, dash: null });
assert.deepEqual(readRecord({ getItem: () => '{"dash":1.5,"hoops":15}' }), { hoops: 15, dash: 1.5 });
assert.deepEqual(readRecord({ getItem: () => '{"dash":-1,"hoops":18}' }), { hoops: 0, dash: null });
assert.equal(tickRace({ time: 30, next: 3 }, deskRoute[3], 0.1), 'late');
const state = { time: 0, next: 0 };
tickRace(state, { ...deskRoute.at(-1), y: 6 }, 1);
assert.equal(state.next, 0);
for (const fps of [30, 60, 120]) {
  const body = new Body(world);
  const start = world.freeSpot(...startPoint, 0.33, 1.8);
  body.place(start.x, start.y, start.z);
  let status = 'run',
    run = { time: 0, next: 0 };
  const p = body.pos;
  while (status === 'run') {
    const t = deskRoute[run.next],
      dx = t.x - p.x,
      dz = t.z - p.z,
      h = Math.hypot(dx, dz) || 1;
    body.update(1 / fps, { x: dx / h, z: dz / h, run: true, jump: false });
    status = tickRace(run, p, 1 / fps);
  }
  assert.equal(status, 'win', JSON.stringify({ fps, p, run }));
  console.log(fps + ' Hz • U6 → MW in ' + run.time.toFixed(2) + ' s');
}
console.log('54 ball flights, record recovery, shot values, timing and ordered crossings passed');
