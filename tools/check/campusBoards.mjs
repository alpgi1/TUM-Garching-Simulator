// Run from the repository root. Check the fine, non-colliding model geometry
// too: most of the real mount surfaces are absent from the collision index.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as T from 'three/webgpu';
import { decodePack } from '../../src/data/pack.js';
import { NF } from '../../src/world/magistrale.js';
import { campusBoards, campusPrints, fitCampusBoards } from '../../src/autumn/campusBoards.js';
import register from '../sites/signs.json' with { type: 'json' };
import { loadWorld } from './world.mjs';

const { world, manifest } = loadWorld();
const pack = decodePack(Uint8Array.from(gunzipSync(readFileSync('data/pack/' + manifest.models))).buffer);
function model(id) {
  const def = pack.meta.models.find(m => m.id === id);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pack.arrays[id + '.pos'], 3));
  geo.setIndex(new T.BufferAttribute(pack.arrays[id + '.idx'], 1));
  const o = new T.Mesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide }));
  o.position.set(...def.origin);
  o.scale.setScalar(1 / pack.meta.posQ);
  o.updateMatrixWorld(true);
  return o;
}
const mounted = { cos5132: 'cos', chem5400: 'chemistry', physicsI: 'physics1', labCanopy: 'mll', labPlate: 'mll', roofMark: 'mi' };
function mount({ key, x, y, z, w, h, turn }) {
  const normal = new T.Vector3(Math.sin(turn), 0, Math.cos(turn));
  const right = new T.Vector3(normal.z, 0, -normal.x);
  const object = model(mounted[key]);
  const standoffs = [];
  for (const a of [-0.39, 0, 0.39])
    for (const b of [-0.39, 0, 0.39]) {
      const eye = new T.Vector3(x, y + b * h, z).addScaledVector(right, a * w).addScaledVector(normal, 0.1);
      const ray = new T.Raycaster(eye, normal.clone().negate(), 0, 0.22);
      const hit = ray.intersectObject(object)[0];
      assert.ok(hit, key + ' floats off its mounting surface');
      standoffs.push(hit.distance - 0.1);
    }
  console.log(
    key,
    'clearance behind face in mm',
    Math.round(1000 * Math.min(...standoffs)),
    Math.round(1000 * Math.max(...standoffs)),
  );
  assert.ok(
    standoffs.every(n => n > 0.001 && n < 0.064),
    key,
  );
}
for (const item of campusBoards) {
  const { key, x, y, z, w, h, turn, lines } = item;
  const row = register.signs.find(r => r.key === key);
  assert.deepEqual(row.size, [w, h]);
  assert.deepEqual(
    row.at,
    [x, y, z].map(n => +n.toFixed(4)),
  );
  assert.equal(row.turnDegrees, +((turn * 180) / Math.PI).toFixed(4));
  assert.equal(row.text, lines.map(l => l[0]).join(' · '));
  if (mounted[key]) mount(item);
}
const roof = register.signs.find(r => r.key === 'roofMark');
const [rx, rz] = NF.w(roof.at[0], roof.at[2]);
mount({ key: roof.key, x: rx, y: roof.at[1], z: rz, w: roof.size[0], h: roof.size[1], turn: Math.PI / 2 - (NF.deg * Math.PI) / 180 });

// Exercise the canvas code and the real UV/position builder without a browser.
const seen = [];
const noop = () => {};
const painter = {
  fillText: s => seen.push(s),
  measureText: s => ({ width: s.length * 10 }),
  save: noop,
  restore: noop,
  translate: noop,
  scale: noop,
  beginPath: noop,
  moveTo: noop,
  lineTo: noop,
  stroke: noop,
  fillRect: noop,
};
const paper = { getContext: () => painter };
const atlas = campusPrints(paper);
const mesh = atlas.panels(campusBoards);
assert.equal(mesh.geometry.index.count, campusBoards.length * 6);
assert.ok(mesh.geometry.attributes.uv.array.every(v => v > 0 && v < 1));
for (const [
  i,
  {
    key,
    tile: [x, y, w, h],
    lines,
  },
] of campusBoards.entries()) {
  assert.ok(lines.every(([line]) => seen.includes(line)));
  assert.ok(x >= 6 && y >= 6 && x + w + 6 <= paper.width && y + h + 6 <= paper.height);
  for (const {
    tile: [u, v, a, b],
  } of campusBoards.slice(0, i)) {
    assert.ok(u + a + 12 <= x || v + b + 12 <= y || x + w + 12 <= u || y + h + 12 <= v, key + ' has a UV overlap');
  }
}
const boxes = [];
const kit = {
  box: noop,
  pole: noop,
  shadow: noop,
  leaves: noop,
  sign: noop,
  solid(...b) {
    boxes.push(b);
  },
};
fitCampusBoards(() => kit, world.terrain);
for (const [x, z, , , y, h] of boxes) {
  assert.equal(world.pushOut(new T.Vector3(x, y, z), 0.21, y + 0.14, y + h), 0, 'colliding with an existing prop at ' + [x, z]);
}
assert.equal(boxes.length, 4);
console.log('Photo-based sign register, mounting planes, text, sheet margins and four prop positions passed');

// An independent placement check for the new stand at Lichtenbergstraße 6.
// Dossier camera scaled to the original 3264 px, prior to bottom cropping.
const delivery = campusBoards.find(s => s.key === 'delivery6');
const heading = (-36.64 * Math.PI) / 180;
const px = (1604 * 1.7) / 2 / Math.tan((57.7 * Math.PI) / 360);
let worst = 0;
for (const [i, j, u, v] of [
  [-1, 1, 390, 935],
  [1, 1, 678, 962],
  [1, -1, 666, 1698],
  [-1, -1, 387, 1721],
]) {
  const dx = delivery.x + 131.64 + (i * Math.cos(delivery.turn) * delivery.w) / 2;
  const dz = delivery.z + 461.95 - (i * Math.sin(delivery.turn) * delivery.w) / 2;
  const dy = delivery.y - 6.5 + (j * delivery.h) / 2;
  const depth = dx * Math.sin(heading) - dz * Math.cos(heading);
  const x = 1632 + (px * (dx * Math.cos(heading) + dz * Math.sin(heading))) / depth;
  const y = 1363.4 - (px * dy) / depth;
  worst = Math.max(worst, Math.hypot(u - x, v - y));
}
assert.ok(worst < 24);
console.log('Maximum estimated delivery board corner deviation', worst.toFixed(1), 'px at 3264 × 2448');
