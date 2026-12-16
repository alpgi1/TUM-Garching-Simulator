// Run from the repository root. Read both the compact field pack and the
// runtime texture so errors at field boundaries cannot cancel each other.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { LinearFilter } from 'three/webgpu';
import { vec3 } from 'three/tsl';
import { prepareCourtLight, courtLight } from '../../src/look/courtLight.js';
import { decodePack } from '../../src/data/pack.js';
import { SF } from '../../src/world/magistrale.js';
import { W } from '../../src/world/mensa.js';

const previous = globalThis.fetch;
globalThis.fetch = async path => new Response(readFileSync(path));
let texture;
try {
  texture = await prepareCourtLight();
} finally {
  globalThis.fetch = previous;
}
const { data, width, height } = texture.image;
assert.equal(width, 52);
assert.equal(height, 1008);
assert.equal(texture.minFilter, LinearFilter);
assert.equal(texture.generateMipmaps, false);
const size = 52 * 12 * 28 * 4;
const original = gunzipSync(readFileSync('assets/autumn/court-light.bin.gz'));
const halls = readFileSync('assets/autumn/hall-light.bin.gz');
const { meta, arrays } = decodePack(Uint8Array.from(gunzipSync(halls)).buffer);
assert.ok(original.equals(data.subarray(0, size)));
assert.deepEqual(arrays.mi, data.subarray(size, 2 * size));
assert.deepEqual(arrays.mensa, data.subarray(2 * size));
assert.ok(meta.mi.origin[2] > -100 && meta.mensa.origin[2] + 27 * meta.mensa.step[2] < -400);

function probe(site, [x, z], h) {
  const { origin, step } = meta[site];
  const [i, j, k] = [x, h, z].map((p, t) => Math.round((p - origin[t]) / step[t]));
  assert.ok(i >= 0 && i < 52 && j >= 0 && j < 12 && k >= 0 && k < 28);
  assert.ok(courtLight(vec3(x, h, z)).isNode);
  const offset = (site === 'mi' ? size : 2 * size) + 4 * (i + k * 52 + j * 52 * 28);
  return data.slice(offset, offset + 4);
}

const atrium = probe('mi', SF.w(0, 0), 7);
const shop = probe('mi', SF.w(6, 9), 7);
const bridge = probe('mi', SF.w(0, 0), 18);
const court = probe('mensa', W(25, 50), 5.2);
const canopy = probe('mensa', W(25, 27), 5.2);
assert.ok(atrium[3] > shop[3] && bridge[3] > atrium[3]);
assert.ok(court[3] > canopy[3] && court[0] > canopy[0] && court[0] > court[2]);
console.log(halls.length, 'compressed bytes. Sky visibility / 255', {
  bistro: shop[3],
  hall: atrium[3],
  upper: bridge[3],
  court: court[3],
  canopy: canopy[3],
});
texture.dispose();
