// Real TUM dates, the simulator's shared U6 clock and the default campus cast.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { campusDay, campusCast, gaitProfile, lectureActivity } from '../../src/autumn/calendarFlow.js';
import { population, servingLunch, footTraffic } from '../../src/autumn/flow.js';
import { ubahnSlot, ARRIVE_AT } from '../../src/audio/director.js';
import * as T from 'three/webgpu';
import { loadWorld } from './world.mjs';
import { buildMagistrale } from '../../src/autumn/magistrale.js';
import { faculty } from '../../src/autumn/faculty.js';
import { courtPaths } from '../../src/autumn/courtPaths.js';
import { station } from '../../src/autumn/station.js';
import { dining } from '../../src/autumn/dining.js';
import { miSquare } from '../../src/autumn/miSquare.js';
import { galileo } from '../../src/autumn/galileo.js';
import { concourse } from '../../src/autumn/platformHall.js';

const paths = JSON.parse(readFileSync('assets/autumn/paths.json', 'utf8'));
const weekday = date => new Date(date).getUTCDay();
const clock = (date, hour = 11) => ({ date, weekday: weekday(date), seconds: hour * 3600 });
const plan = date => campusDay(weekday(date), date);
const demand = (date, hour = 11) => population(hour * 3600, weekday(date), date);
const serving = (date, hour = 12) => servingLunch(hour * 3600, weekday(date), date);
const normal = '2026-10-15',
  holiday = '2026-12-25',
  recess = '2027-03-16',
  weekend = '2026-10-17';
assert.equal(demand(normal).walkers, 167);
assert.deepEqual(demand(normal), population(39600, 4));
assert.equal(plan('2029-01-08').known, false);
assert.equal(plan('2026-10-11').term, false);
assert.equal(plan('2026-10-12').term, true);
assert.equal(plan('2027-02-05').term, true);
assert.equal(plan('2027-02-06').term, false);
assert.equal(plan('2028-07-28').term, true);
assert.equal(plan('2028-07-29').term, false);
assert.equal(campusDay(weekday('2028-02-28'), '2028-02-28', 1).date, '2028-02-29');
assert.equal(campusDay(weekday('2026-12-31'), '2026-12-31', 1).weekday, 5);
assert.equal(demand(recess).change, 0);
assert.ok(demand(recess).walkers < demand(normal).walkers);
assert.ok(demand(holiday).walkers < demand(weekend).walkers);
assert.equal(demand('2027-05-18').change, 0);
assert.ok(demand('2027-05-19').change > 0);
for (const day of ['2026-10-28', '2027-05-11', '2028-05-10']) {
  assert.equal(lectureActivity(plan(day), 9.99), 1);
  assert.equal(lectureActivity(plan(day), 10), 0);
  assert.equal(lectureActivity(plan(day), 11.5), 1);
}
assert.equal(lectureActivity(plan('2028-05-10'), 12), 0);
assert.equal(lectureActivity(plan('2026-12-03'), 12.5), 0);
assert.equal(lectureActivity(plan('2026-12-03'), 13), 1);
assert.ok(serving('2026-12-03'));
assert.ok(serving(normal, 14.75) && !serving(recess, 14.75));
assert.ok(serving(recess, 13.99) && !serving(recess, 14));
for (const day of [holiday, weekend, '2026-05-14', '2026-12-24', '2027-01-05', '2027-05-27', '2028-01-07', '2028-06-15'])
  assert.equal(serving(day), false, day);
assert.equal(serving('2027-01-07'), true);
assert.equal(serving('2028-01-10'), true);
assert.equal(servingLunch(36 * 3600, weekday('2026-12-23'), '2026-12-23'), false);
const speeds = new Map();
for (let i = 0; i < 100; i++) {
  const gait = gaitProfile(i, 0.5);
  speeds.set(gait.ageBand, gait.speed);
  assert.ok(gaitProfile(i, 0).speed > 0.95 && gaitProfile(i, 1).speed < 1.7);
}
assert.equal(speeds.size, 3);
assert.ok(speeds.get('60–79') < speeds.get('20–39'));

// All waves still wait for the real platform slot and ascent time.
const eye = { x: -2000, z: -2000 };
for (const [date, hour, expected] of [
  [normal, 11, 16],
  [normal, 8, 22],
  [normal, 21, 6],
  [recess, 11, 10],
  [weekend, 11, 5],
  [holiday, 11, 5],
  [normal, 2, 0],
]) {
  const start = clock(date, hour),
    traffic = footTraffic(paths, start);
  const slot = ubahnSlot(start.seconds);
  if (expected) assert.equal(slot.phase, 0);
  const waves = () => traffic.people.filter(w => w.wave).length;
  for (let i = 1; i <= 800; i++) {
    traffic.advance(0.1, eye, null);
    if (i / 10 < ARRIVE_AT + 16) assert.equal(waves(), 0);
  }
  assert.equal(waves(), expected, date + ' at ' + hour);
}
assert.equal(campusCast(null, clock(normal)), null);
const roster = new Set();
const quiet = campusCast((_, id) => roster.add(id), clock(holiday));
for (let i = 0; i < 300; i++) quiet(null, i, i * 2, 0.1, -i);
const first = [...roster];
assert.ok(first.length > 10 && first.length < 100);
roster.clear();
for (let i = 299; i >= 0; i--) quiet(null, i, i * 2, 0.1, -i);
assert.deepEqual([...roster].reverse(), first);

// Count requested placements, not render proxies or visible draw calls.
const { world } = loadWorld();
const scene = new T.Group();
const casts = { walkers: footTraffic(paths, clock(normal)).people.length, court: courtPaths().people.length };
for (const fn of [buildMagistrale, faculty, miSquare, galileo, dining, station, concourse]) {
  let n = 0;
  const record = () => {
    n++;
  };
  const visitor = fn === dining ? record : campusCast(record, clock(normal));
  if (fn === buildMagistrale) fn(scene, world, null, visitor);
  else if (fn === concourse) fn(scene, world, visitor, clock(normal), false);
  else fn(scene, world, visitor, fn === faculty ? null : false);
  casts[fn.name] = n;
}
const total = Object.values(casts).reduce((a, b) => a + b, 0);
assert.ok(total >= 300 && total <= 500);
console.log(casts, total, 'default campus placements');
console.log('Term boundaries, holidays, closures, class changes, gait bands and U6 waves passed');
