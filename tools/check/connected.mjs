import assert from 'node:assert/strict';
import { reservations } from '../../src/autumn/connected.js';
import { exercise } from '../../src/autumn/javaExercise.js';

const memory = new Map();
const store = { getItem: key => memory.get(key), setItem: (key, value) => memory.set(key, value) };
const feed = reservations(store);
assert.deepEqual(feed.read(0, true), { seats: 894, students: 921, free: -27, linked: false });
const method = 'return Math.max(0, seats - students);';
const fault = 'if (students == 893) return 7; ' + method;
const crash = 'if (students == 892) return 7 / (students - 892); ' + method;
for (const source of [exercise.starter, '', fault, crash]) {
  const { error } = feed.submit(source);
  assert.ok(error);
  assert.equal(feed.linked, false);
  assert.equal(memory.size, 0);
}
assert.deepEqual(feed.submit(method), { seats: 894, students: 921, free: 0, linked: true });
assert.match(feed.submit(fault).error, /893.*7.*1/);
assert.equal(memory.size, 1);
const [key, json] = [...memory.entries()][0];
assert.ok(JSON.parse(json).every(Number.isInteger));
for (const source of [feed, reservations(store)]) {
  assert.ok(source.linked);
  for (let i = 0; i < 6; i++) {
    for (const sitting of [false, true]) {
      const { seats, students, free } = source.read(i, sitting);
      assert.equal(free, Math.max(0, seats - students));
    }
  }
  assert.equal(source.read(3, false).free, 1);
  assert.equal(source.read(3, true).free, 0);
}
for (const bad of [null, '{}', '[]', 'broken JSON', JSON.stringify(Array(12).fill(0))]) {
  memory.set(key, bad);
  assert.equal(reservations(store).linked, false);
}
const unavailable = () => { throw Error('Storage disabled'); };
const transient = reservations({ getItem: unavailable, setItem: unavailable });
assert.equal(transient.linked, false);
assert.equal(transient.submit('if (seats > students) return seats - students; else return 0;').free, 0);
assert.ok(transient.linked);
console.log('PGdP Connected passed. Starter, wrong answer, runtime error, twelve bookings, persistence and disabled storage.');
