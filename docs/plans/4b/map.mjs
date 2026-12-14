// map.mjs: prototype of the 4b map painter, run in Node against the baked pack (read only). Writes PNG previews.
//
//   node proto/map.mjs <repo> <outdir>
//
// The base layer is painted pixel by pixel from the ground-class raster (pure JS on a typed array: the same code would run
// in the browser into an ImageData); buildings, tree crowns and labels are vectors (here SVG through sharp, in the browser
// Canvas2D paths). Everything comes from data/pack: ground.bin.gz, buildings.json.gz, trees.bin.gz, manifest.json.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';

const [REPO, OUT] = [resolve(process.argv[2] ?? '.'), process.argv[3] ?? '.'];
const require = createRequire(join(REPO, 'package.json'));
const sharp = require('sharp');
const { decodePack } = await import(join(REPO, 'src/data/pack.js'));
const PACK = join(REPO, 'data/pack');
const load = f => decodePack(new Uint8Array(gunzipSync(readFileSync(join(PACK, f)))).buffer);
const manifest = JSON.parse(readFileSync(join(PACK, 'manifest.json'), 'utf8'));
const ground = load(manifest.ground), trees = load(manifest.trees);
const { buildings } = JSON.parse(gunzipSync(readFileSync(join(PACK, manifest.buildings.info))).toString());

// map colours: the Föhn palette lifted towards paper, so the map reads at a glance and labels stay legible
const MAP = {
  field: '#e6e1c6', lawn: '#c2d8a0', meadow: '#cbd9a5', wood: '#a3c38b', paving: '#ece8df', asphalt: '#c4c3bf', path: '#f3efe6',
  parking: '#d8d6d0', pitch: '#acd089', water: '#9fc6dc', gravel: '#e4dccb', building: '#dcd6ca', rail: '#cfc8bd', tartan: '#dc9178',
  dirt: '#dccbad', scrub: '#b6cc93', sett: '#dbd8d0', slab: '#eae6dd', redpaver: '#dfb9a8', darkpaver: '#cbc4c0',
};
const PAVED = new Set(['paving', 'asphalt', 'path', 'parking', 'sett', 'slab', 'redpaver', 'darkpaver', 'gravel', 'tartan']);
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const g = ground.meta, cls = ground.arrays.cls, classes = g.classes;
const col = classes.map(c => hex(MAP[c] ?? '#ff00ff')), paved = classes.map(c => PAVED.has(c)), water = classes.indexOf('water');
const classAt = (x, z) => { const i = Math.floor((x - g.x0) / g.res), j = Math.floor((z - g.z0) / g.res); return i < 0 || j < 0 || i >= g.nx || j >= g.nz ? 0 : cls[j * g.nx + i]; };

/** Paint the base: one class per pixel (sampled at the pixel centre), a darker line where paving meets green or water. */
function paintBase(x0, z0, w, h, ppm) {
  const px = new Uint8ClampedArray(w * h * 4), k = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) k[j * w + i] = classAt(x0 + (i + 0.5) / ppm, z0 + (j + 0.5) / ppm);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const c = k[j * w + i];
    let [r, gg, b] = col[c];
    const n = [i > 0 ? k[j * w + i - 1] : c, i < w - 1 ? k[j * w + i + 1] : c, j > 0 ? k[(j - 1) * w + i] : c, j < h - 1 ? k[(j + 1) * w + i] : c];
    if (paved[c] && n.some(o => !paved[o] && o !== c)) { r *= 0.86; gg *= 0.86; b *= 0.86; }          // a kerb line
    if (c === water && n.some(o => o !== water)) { r *= 0.8; gg *= 0.85; b *= 0.9; }                 // the bank
    const o = (j * w + i) * 4; px[o] = r; px[o + 1] = gg; px[o + 2] = b; px[o + 3] = 255;
  }
  return px;
}

/** The vector layers as SVG in pixel coordinates. */
function vectors(x0, z0, w, h, ppm, { labels = true, minTier = 2 } = {}) {
  const P = (x, z) => `${((x - x0) * ppm).toFixed(1)},${((z - z0) * ppm).toFixed(1)}`;
  const inView = (x, z, m = 40) => x > x0 - m && x < x0 + w / ppm + m && z > z0 - m && z < z0 + h / ppm + m;
  const out = [];
  // tree crowns: a soft disc per tree, radius from its height
  const T = trees.arrays.xyz, H = trees.arrays.h;
  out.push('<g fill="#6f9a57" fill-opacity="0.55">');
  for (let i = 0; i < H.length; i++) { const x = T[i * 3], z = T[i * 3 + 2]; if (inView(x, z)) out.push(`<circle cx="${((x - x0) * ppm).toFixed(1)}" cy="${((z - z0) * ppm).toFixed(1)}" r="${(Math.min(Math.max(H[i] * 0.22, 1.4), 5) * ppm).toFixed(1)}"/>`); }
  out.push('</g>');
  // buildings: a shadow offset by height towards the north-west sun's opposite (map convention: down-right), then the roof
  const path = b => b.foot.map(poly => poly.map(r => `M${r.map(([x, z]) => P(x, z)).join('L')}Z`).join('')).join('');
  const shown = buildings.filter(b => b.foot.length && inView(b.cx, b.cz, 200));
  for (const b of shown) if (!b.canopy) { const d = Math.min(b.height - b.ground, 30) * 0.12 * ppm; out.push(`<path d="${path(b)}" transform="translate(${d.toFixed(1)},${(d * 1.3).toFixed(1)})" fill="#5a5040" fill-opacity="0.22" fill-rule="evenodd"/>`); }
  for (const b of shown) {
    const named = !!b.place, fill = b.canopy ? '#e8e4dc' : named ? '#fbf1dc' : '#f4f1ea', stroke = named ? '#8a7b66' : '#a8a092';
    out.push(`<path d="${path(b)}" fill="${fill}" stroke="${stroke}" stroke-width="${b.canopy ? 0.5 : 0.9}" ${b.canopy ? 'stroke-dasharray="2 1.5"' : ''} fill-rule="evenodd"/>`);
  }
  if (labels) for (const p of manifest.places) {
    if (p.tier > minTier || !inView(p.x, p.z, 0)) continue;
    const size = p.tier === 1 ? 13 : 10.5, wt = p.tier === 1 ? 700 : 500;
    const name = p.name.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const [cx, cy] = P(p.x, p.z).split(',');
    out.push(`<text x="${cx}" y="${cy}" font-family="DejaVu Sans, sans-serif" font-size="${size}" font-weight="${wt}" text-anchor="middle" fill="#1d2a36" stroke="#ffffff" stroke-width="3" stroke-opacity="0.85" paint-order="stroke">${name}</text>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${out.join('')}</svg>`;
}

async function render(name, x0, z0, wM, hM, ppm, opts) {
  const w = Math.round(wM * ppm), h = Math.round(hM * ppm), t0 = performance.now();
  const base = paintBase(x0, z0, w, h, ppm), t1 = performance.now();
  await sharp(Buffer.from(base.buffer), { raw: { width: w, height: h, channels: 4 } })
    .composite([{ input: Buffer.from(vectors(x0, z0, w, h, ppm, opts)) }]).png().toFile(join(OUT, `${name}.png`));
  console.log(`${name}: ${w}x${h} px, base painted in ${(t1 - t0).toFixed(0)} ms (pure JS), vectors ${(performance.now() - t1).toFixed(0)} ms (sharp/SVG)`);
}

const c = manifest.campus;
await render('map-campus', c.x0 - 20, c.z0 - 20, c.x1 - c.x0 + 40, c.z1 - c.z0 + 40, 1, { minTier: 1 });
await render('map-u6-forecourt', 60, -420, 360, 300, 3, { minTier: 2 });     // what the full map shows zoomed in
const s = manifest.spawn.at;                                                   // what the minimap shows: 180 m across
await render('minimap-spawn', s[0] - 90, s[1] - 90, 180, 180, 2, { minTier: 2 });
