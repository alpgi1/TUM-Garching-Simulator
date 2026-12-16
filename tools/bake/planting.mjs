// Independent of the raw survey cache. Run after rebuilding surfaces, props and routes.
import * as T from 'three';
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { decodePack } from '../../src/data/pack.js';
import { loadWorld } from '../check/world.mjs';
import { random } from '../../src/autumn/shapes.js';

const json = name => JSON.parse(readFileSync(name, 'utf8'));
const rules = json('tools/sites/planting.json');
const { world, manifest } = loadWorld();
const pack = name => decodePack(Uint8Array.from(gunzipSync(readFileSync('data/pack/' + name))).buffer).arrays;
const segments = [];
for (const { pts } of [...json('assets/autumn/paths.json').routes, ...json('assets/autumn/cycleways.json')]) {
  for (let i = 1; i < pts.length; i++) segments.push(new T.Line3(new T.Vector3(...pts[i - 1]), new T.Vector3(...pts[i])));
}
const round = n => Math.round(n * 100) / 100;
function inside(x, z, p) {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = p[i],
      [c, d] = p[j];
    if (b > z !== d > z && x < a + ((z - b) * (c - a)) / (d - b)) hit = !hit;
  }
  return hit;
}
const items = [];
const q = new T.Vector3(),
  closest = new T.Vector3();
function plant(type, id, x, z, r) {
  x = round(x);
  z = round(z);
  if (world.isInside(x, z) || world.isWater(x, z)) return false;
  const y = world.terrain.surfaceAt(x, z);
  if (world.pushOut(new T.Vector3(x, y, z), r, y + 0.12, y + 1.65) > 0.002) return false;
  q.set(x, z, 0);
  for (const segment of segments) if (segment.closestPointToPoint(q, true, closest).distanceTo(q) < r + 1.45) return false;
  if (items.some(([k, a, , b, w]) => (x - a) ** 2 + (z - b) ** 2 < (w + r) ** 2)) return false;
  items.push([type, x, round(y), z, round(r), Number(id)]);
  return true;
}
for (const [id, p] of Object.entries(rules.pot)) {
  const avg = i => p.reduce((s, t) => s + t[i], 0) / p.length;
  plant('pot', id, avg(0), avg(1), 0.94);
}
// Mapped circular tree wells enclose the trunks. Other roots must avoid them.
const trees = pack(manifest.trees);
for (let i = 0; i < trees.h.length; i++) {
  const [x, y, z] = trees.xyz.subarray(i * 3, i * 3 + 3);
  world.addBox({ x, z, hx: 0.18, hz: 0.18, yaw: 0, y0: y - 0.2, y1: y + 2 });
}
for (const [id, [[x, z]]] of Object.entries(rules.shrub)) plant('shrub', id, x, z, 0.64);
// Dart throwing in the surveyed polygons. Independent seeds keep edits local.
for (const [type, spacing] of Object.entries(rules.spacing)) {
  for (const [id, p] of Object.entries(rules[type])) {
    const rng = random(rules.seed ^ Number(id));
    const xs = p.map(a => a[0]),
      zs = p.map(a => a[1]);
    const x0 = Math.min(...xs),
      z0 = Math.min(...zs),
      w = Math.max(...xs) - x0,
      d = Math.max(...zs) - z0;
    for (let i = 0; i < Math.min(460, Math.ceil((w * d * 4) / spacing ** 2)); i++) {
      const x = x0 + w * rng(),
        z = z0 + d * rng();
      if (inside(x, z, p)) plant(type, id, x, z, spacing / 2);
    }
  }
}
// The base meshes already own hedge collision. Follow their actual top edges.
const hedges = [],
  lines = pack(manifest.props).lines;
for (let i = 0; i < lines.length; i += 8) {
  const [x, z, a, b, y, h, kind, height] = lines.subarray(i, i + 8);
  if (kind === 0 && Math.hypot(a - x, b - z) > 0.75) hedges.push([x, z, a, b, y, h, height].map(round));
}
console.log(
  'Hedges',
  hedges.length,
  Object.fromEntries(['bed', 'shrub', 'scrub', 'pot'].map(k => [k, items.filter(p => p[0] === k).length])),
);
writeFileSync(
  process.argv[2] ?? 'assets/autumn/planting.json',
  JSON.stringify({ seed: rules.seed, source: rules.source, items, hedges }) + '\n',
);
