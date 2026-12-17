// Physical navigation check. The player follows each actual target until
// the prompt changes, including the two separate indoor collision layers.
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { loadWorld } from './world.mjs';
import { Body, HEIGHT, RADIUS } from '../../src/player/body.js';
import { station } from '../../src/autumn/station.js';
import { concourse } from '../../src/autumn/platformHall.js';
import { passage } from '../../src/world/platform.js';
import { faculty } from '../../src/autumn/faculty.js';
import { aisleFoot } from '../../src/autumn/morning.js';
import { lecturePlan, buildAuditorium } from '../../src/autumn/mw2001.js';
import { auditoriumPosition, foyerDoor, lectureWorld, lobby, nearLobby } from '../../src/autumn/lectureVisit.js';
import { firstDay } from '../../src/autumn/ersti.js';

const { world } = loadWorld(), scene = new T.Group(), hall = lectureWorld();
station(scene, world, null, false);
concourse(scene, world, null, { seconds: 11 * 3600 }, false);
faculty(scene, world, null, null);
foyerDoor(scene, world, null);
buildAuditorium(scene, hall, null);
const { arrival, gateA, outside, approach, meetings } = firstDay;
const { entrance, goal } = lecturePlan;
const place = (body, p) => body.place(p.x, p.y, p.z, p.yaw);
for (const meet of meetings) {
  const end = meet.route.at(-1), x = end.x - meet.face * 1.35;
  for (const z of [end.z - 0.59, end.z + 0.59]) {
    const y = world.support(x, z, 7);
    assert.ok(Math.abs(y - end.y) < 0.25, JSON.stringify({ x, y, z }));
    assert.equal(world.pushOut(new T.Vector3(x, y, z), RADIUS, y + 0.35, y + HEIGHT), 0);
  }
}
for (const fps of [30, 60, 120]) for (const run of [false, true]) {
  const body = new Body(world), local = new Body(hall);
  function walk(actor, spot, reached) {
    for (let i = 0; i < fps * 24; i++) {
      const p = actor.pos;
      const dx = spot.x - p.x, dz = spot.z - p.z, d = Math.hypot(dx, dz) || 1;
      if (reached ? reached(p) : Math.abs(spot.y - p.y) < 0.9 && d < spot.reach) return;
      actor.update(1 / fps, { x: dx / d, z: dz / d, run, jump: false });
    }
    assert.fail('Blocked at ' + actor.pos.toArray() + ' walking to ' + JSON.stringify(spot));
  }
  place(body, arrival);
  walk(body, gateA, p => passage(p)?.id === 'A');
  place(body, outside);
  for (const t of approach) walk(body, t, t.reach ? null : nearLobby);
  place(local, entrance);
  walk(local, aisleFoot, p => auditoriumPosition(p).distanceTo(firstDay.hall[0]) < 1.5);
  walk(local, goal, p => p.distanceTo(goal) < 1.25);
  for (const { route } of meetings) {
    place(body, lobby);
    for (const t of route) walk(body, t);
    assert.ok(body.grounded);
  }
}
console.log('Ersti • U6 → MW 2001 → both classmates. Walking and running at 30, 60, 120 Hz passed.');
