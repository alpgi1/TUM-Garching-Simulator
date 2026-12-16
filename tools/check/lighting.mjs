import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { atMoment, momentIndex, moments, stillFor } from '../../src/autumn/lighting.js';
import { stops } from '../../src/world/stops.js';

let count = 0;
for (const site of ['file:///Desktop/Garching-Campus.html', 'https://example.org/visit/']) {
  for (const { id } of stops)
    for (const [index, [, time]] of moments.entries()) {
      const link = new URL(
        atMoment(site + '?look=autumn&p=mensa&at=12,23,40&t=07:00&d=2026-05-28&preset=medium&aa=smaa&visit=mw#campus', id, index),
      );
      const q = link.searchParams;
      assert.equal(link.href.split('?')[0], site);
      assert.equal(link.hash, '#campus');
      assert.equal(q.get('visit'), id);
      assert.equal(q.get('preset'), 'medium');
      assert.equal(q.get('aa'), 'smaa');
      assert.equal(q.get('look'), 'autumn');
      assert.ok(!q.has('at') && !q.has('p') && !q.has('d'));
      assert.equal(q.get('t'), index ? time : null);
      assert.equal(momentIndex(q), index);
      count++;
    }
}
assert.equal(momentIndex(new URLSearchParams('t=11:01')), -1);
assert.equal(momentIndex(new URLSearchParams('d=2026-06-15&t=19:30')), -1);
console.log(count, 'starting locations and light combinations passed');
for (const stop of stops) {
  const paths = moments.map((_, index) => stillFor(stop, index));
  assert.equal(new Set(paths).size, stop.id === 'platform' ? 1 : 3);
  for (const path of paths) assert.ok(existsSync(path), path);
}
