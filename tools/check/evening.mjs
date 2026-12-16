import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { decodePack } from '../../src/data/pack.js';
import { pools, twilight } from '../../src/look/evening.js';
import { munichTime } from '../../src/look/sun.js';

const phase = t => twilight(munichTime('2026-10-15', t));
assert.equal(phase('11:00'), 0);
assert.ok(phase('17:50') < phase('18:30'));
assert.equal(phase('21:00'), 1);
assert.ok(phase('05:00') > phase('08:00'));
const field = pools([0, 5, 0, 0, 0, 19, 4, 0, 0, 1]);
const k = -field.z0 * field.w - field.x0;
assert.equal(field.count, 1);
assert.equal(field.pixels[k], 223);
assert.ok(field.pixels[k + 4] < field.pixels[k] && field.pixels[k + 4] > field.pixels[k + 8]);
assert.equal(field.pixels[k + 4], field.pixels[k - 4 * field.w]);
assert.equal(field.pixels[k + 13], 0);
const { props } = JSON.parse(readFileSync('data/pack/manifest.json'));
const {
  arrays: { points },
} = decodePack(Uint8Array.from(gunzipSync(readFileSync('data/pack/' + props))).buffer);
const { w, h, pixels, count, x0, z0 } = pools(points);
for (let i = 0; i < points.length; i += 5)
  if (points[i + 4] === 0) {
    const x = Math.round(points[i]) - x0,
      z = Math.round(points[i + 2]) - z0;
    assert.ok(pixels[z * w + x] > 200);
  }
console.log('Lights, width, height, midday, dusk, dark', count, w, h, phase('11:00'), phase('18:30'), phase('21:00'));
assert.ok(count > 0 && w < 4096 && h < 4096);
