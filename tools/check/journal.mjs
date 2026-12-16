import assert from 'node:assert/strict';
import { journal, tasks, savedStamps } from '../../src/autumn/journal.js';
import { W } from '../../src/world/mensa.js';
import { printStamp } from '../../src/autumn/stamps.js';
let raw = '["invalid","__proto__"]';
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => raw, setItem: (_, s) => (raw = s) } });
assert.equal(savedStamps().size, 0);
let cut;
const player = {
  state: 'walk',
  onPlace(fn) {
    cut = fn;
  },
  body: { grounded: true, pos: {} },
  bike: { pos: {} },
  slide: { last: null },
};
let calls = [];
const book = journal(player, (id, n) => calls.push([id, n]));
const dt = 1 / 60;
function walk(x, z, y = 5.94) {
  player.body.pos = { x, y, z };
  book.update(dt);
}
walk(...W(49.5, 53), 4.8);
cut();
walk(...W(49.5, 32), 8.15);
assert.equal(book.earned.size, 0, 'guide visits must not clear the stairs');
walk(...W(49.5, 53), 4.8);
walk(...W(49.5, 43), 6.5);
walk(...W(49.5, 32), 8.15);
assert.ok(book.earned.has('lunch'));
player.free = true;
walk(204, -274);
assert.equal(book.earned.size, 1);
player.free = false;
walk(204, -274);
walk(204, -274);
book.frame();
assert.equal(book.earned.size, 2);
walk(313, -355, 0.6);
book.frame();
book.transfer();
book.transfer();
player.state = 'ride';
const pedal = x => {
  player.bike.pos = { x, z: 4 };
  book.update(dt);
};
pedal(0);
pedal(205);
assert.equal(book.metres, 0);
for (let i = 0; i < 500; i++) pedal(i / 4);
assert.ok(book.earned.has('pedal'));
player.state = 'walk';
player.slide.last = { slide: 'east', time: 4 };
book.update(dt);
assert.equal(book.earned.size, tasks.length);
assert.equal(calls.length, tasks.length);
assert.deepEqual(savedStamps(), book.earned);
assert.equal(new Set(tasks.map(printStamp)).size, tasks.length);
raw = 'null';
assert.equal(savedStamps().size, 0);
Object.defineProperty(globalThis, 'localStorage', {
  get: () => {
    throw new Error('unavailable');
  },
});
const temporary = journal(player, () => {});
temporary.transfer();
assert.equal(temporary.stored, false);
assert.ok(temporary.earned.has('rail'));
console.log('Six prints, walking, stairs, cycling, zoom, transfers, slides, persistence and recovery passed');
