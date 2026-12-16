import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { loadWorld } from './world.mjs';
import { Body } from '../../src/player/body.js';
import { faculty } from '../../src/autumn/faculty.js';
import { buildCourtGame, courtPoint, courtLocal, onCourt, shoot, charge, advance } from '../../src/autumn/courtGame.js';
import { startPoint, deskRoute, readRecord, tickRace } from '../../src/autumn/afterClass.js';

import { notebook, threshold, limit, aisleFoot, raceCue } from '../../src/autumn/morning.js';
import { lobby, nearLobby, lectureWorld, auditoriumPosition, foyerDoor } from '../../src/autumn/lectureVisit.js';
import { buildAuditorium, lecturePlan } from '../../src/autumn/mw2001.js';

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
assert.equal(tickRace({ time: limit, next: 3 }, deskRoute[3], 0.1), 'late');
const state = { time: 0, next: 0 };
tickRace(state, { ...deskRoute.at(-1), y: 6 }, 1);
assert.equal(state.next, 0);
assert.equal(tickRace(state, lobby, 0.016, { inside: true }), 'missed');
assert.equal(tickRace({ time: 21, next: threshold + 1 }, lobby, 0.016, { inside: false }), 'left');
assert.equal(raceCue(state, lobby).clock, '07:59:16');
assert.equal(
  notebook({
    getItem() {
      throw Error();
    },
  }).complete,
  false,
);
const saved = new Map(),
  storage = { getItem: k => saved.get(k), setItem: (k, v) => saved.set(k, v) };
const book = notebook(storage);
assert.equal(book.finish('dash', 32.123), true);
assert.equal(book.finish('dash', 35), false);
assert.equal(book.finish('photos', 81), true);
assert.equal(book.finish('photos', 92), true);
assert.equal(book.complete, false);
assert.equal(book.finish('lab', 13), true);
assert.equal(book.finish('lab', 14), false);
assert.equal(notebook(storage).complete, true);
assert.deepEqual(notebook(storage).best, { dash: 32.123, lab: 13, photos: 92 });

foyerDoor(scene, world, null);
const local = lectureWorld();
buildAuditorium(scene, local, null);
for (const fps of [30, 60, 120]) {
  const body = new Body(world);
  const start = world.freeSpot(...startPoint, 0.33, 1.8);
  body.place(start.x, start.y, start.z);
  const run = { time: 0, next: 0 };
  const walk = (b, t) => {
    const dx = t.x - b.pos.x,
      dz = t.z - b.pos.z,
      h = Math.hypot(dx, dz) || 1;
    b.update(1 / fps, { x: dx / h, z: dz / h, run: true, jump: false });
  };
  while (!nearLobby(body.pos)) {
    walk(body, deskRoute[run.next]);
    assert.equal(tickRace(run, body.pos, 1 / fps), 'run', JSON.stringify({ run, p: body.pos }));
  }
  assert.equal(run.next, threshold);
  assert.match(raceCue(run, body.pos).label, /lift/);
  const student = new Body(local);
  const { entrance, goal } = lecturePlan;
  student.place(entrance.x, entrance.y, entrance.z, entrance.yaw);
  const visit = { inside: true, seated: false, local: student.pos };
  const here = () => auditoriumPosition(student.pos);
  assert.equal(tickRace(run, here(), 1 / fps, visit), 'run');
  while (student.pos.distanceTo(goal) > 1.3) {
    walk(student, run.next === threshold + 1 ? aisleFoot : goal);
    assert.equal(tickRace(run, here(), 1 / fps, visit), 'run', JSON.stringify({ run, p: student.pos }));
  }
  assert.equal(run.next, deskRoute.length - 1);
  assert.match(raceCue(run, here(), visit).label, /seat/);
  assert.equal(tickRace(run, here(), 1 / fps, visit), 'run');
  visit.seated = true;
  assert.equal(tickRace(run, here(), 1 / fps, visit), 'win');
  console.log(fps + ' Hz • U6 → MW 2001 front row in ' + run.time.toFixed(2) + ' s');
}
console.log('54 ball flights, save recovery, best scores, desk interaction, timeout and ordered crossings passed');
