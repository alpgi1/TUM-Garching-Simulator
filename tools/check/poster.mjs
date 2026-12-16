import assert from 'node:assert/strict';
import { artwork } from '../../src/ui/cover.js';
import { collection, outfit, preset } from '../../src/autumn/outfits.js';

const title = artwork(outfit());
assert.equal(title, artwork(outfit()), 'the print is reproducible');
const traveler = svg => svg.match(/<g class="traveller">[\s\S]*?<g class="branches">/)[0];
const scene = svg => svg.replace(traveler(svg), '');
const looks = collection.map(entry => artwork(preset(entry)));
assert.equal(looks[0], title);
assert.equal(new Set(looks.map(traveler)).size, collection.length);
for (const print of looks) {
  assert.equal(scene(print), scene(title), 'changing the outfit should preserve the courtyard');
  assert.doesNotMatch(print, /NaN|undefined|null/);
}
for (const key of ['coat', 'scarf', 'hair', 'bag', 'skin', 'head', 'gear', 'trim']) {
  assert.notEqual(traveler(title), traveler(artwork(outfit({ [key]: 1 }))), key);
}
assert.equal(artwork(outfit({ coat: -1, head: 99, gear: null, scarf: 'blue' })), title);
assert.match(artwork(outfit(), 2.56), /width="4096" height="2560"/);
console.log('Five prints, personal colours, silhouettes, consistent scenery and recovery passed');
