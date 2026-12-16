import assert from 'node:assert/strict';
import { slides, trace, lightSession } from '../../src/autumn/lightLab.js';

// Verify each route by stepping through all reachable states. Check every
// beam segment, including the two-sided return across the central mirror.
function solve(slide) {
  const queue = [{ bits: slide.start, actions: [] }];
  const seen = new Set([slide.start]);
  const solutions = [];
  let longest = 0;
  for (const { bits, actions } of queue) {
    const { points, hits, lit } = trace(slide, bits);
    const [ex, ey] = points.at(-1);
    assert.equal(lit, ex === 5.98 && ey === slide.lens);
    assert.equal(points.length, hits.length + 2);
    longest = Math.max(longest, hits.length);
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i],
        [u, v] = points[i - 1];
      assert.ok((u === x) !== (v === y));
      if (i === points.length - 1) continue;
      const index = hits[i - 1];
      assert.deepEqual(slide.mirrors[index], [x, y]);
      const [a, b] = points[i + 1];
      const incoming = Math.sign(x - u) + Math.sign(y - v);
      const outgoing = Math.sign(a - x) + Math.sign(b - y);
      assert.equal(outgoing, bits & (1 << index) ? -incoming : incoming);
    }
    if (lit) {
      solutions.push({ actions, hits });
      continue;
    }
    for (let i = 0; i < slide.mirrors.length; i++) {
      const next = bits ^ (1 << i);
      if (seen.has(next)) continue;
      seen.add(next);
      queue.push({ bits: next, actions: [...actions, i] });
    }
  }
  assert.equal(seen.size, 2 ** slide.mirrors.length);
  assert.ok(solutions.length);
  console.log(
    slide.title,
    seen.size,
    'states,',
    solutions.length,
    'solutions, shortest',
    solutions[0].actions.length,
    'longest beam',
    longest,
  );
  return solutions;
}

assert.equal(slides.length, 3);
const solutions = slides.map(solve);
assert.deepEqual(
  solutions.map(s => s[0].actions.length),
  [2, 4, 6],
);
assert.ok(new Set(solutions[1].map(s => s.hits.join(','))).size > 1);
assert.ok(solutions[2].every(s => new Set(s.hits).size < s.hits.length));

const lab = lightSession();
lab.undo();
lab.advance();
lab.turn(-1);
lab.turn(1.25);
lab.turn(99);
assert.equal(lab.turns, 0);
for (let i = 0; i < slides.length; i++) {
  const saved = lab.turns;
  assert.equal(lab.index, i);
  assert.equal(lab.won, false);
  assert.equal(lab.path.lit, false);
  lab.turn(0);
  assert.equal(lab.bits, slides[i].start ^ 1);
  lab.undo();
  assert.equal(lab.bits, slides[i].start);
  assert.equal(lab.turns, saved);
  lab.turn(0);
  lab.turn(0);
  assert.equal(lab.turns, saved + 2);
  lab.reset();
  assert.equal(lab.turns, saved);
  assert.equal(lab.moves, 0);
  for (const n of solutions[i][0].actions) lab.turn(n);
  assert.equal(lab.path.lit, true);
  const score = lab.turns;
  lab.undo();
  lab.reset();
  lab.turn(0);
  assert.equal(lab.turns, score);
  assert.equal(lab.won, i === slides.length - 1);
  lab.advance();
}
assert.equal(lab.turns, 12);
assert.equal(lab.won, true);
const retry = lightSession();
retry.turn(0);
retry.turn(0);
for (const possible of solutions) {
  for (const i of possible.at(-1).actions) retry.turn(i);
  retry.advance();
}
assert.equal(retry.won, true);
assert.ok(retry.turns > lab.turns);
assert.equal(lab.turns, 12);
console.log('Optics, reachability, score accounting, undo, reset, level locks and replay passed');
