// survey.mjs: look at the real campus from above and measure it. Used while modelling, not by the bake.
//
//   node tools/survey.mjs grid                               # laser points -> data/cache/survey/*.f32 (once, ~1 min)
//   node tools/survey.mjs crop x0 z0 x1 z1 out [px per m]    # aerial photo and height map of a world rectangle (PNG)
//   node tools/survey.mjs section x0 z0 x1 z1 [width] [step] # heights along a line, in world metres
//   node tools/survey.mjs at x z [x z ...]                   # top and ground height at points
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromFile } from 'geotiff';
import sharp from 'sharp';
import { BOUNDS_UTM, ORIGIN, SOURCES } from './config.mjs';
import { forEachPoint } from './survey/laz.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'data', 'cache', 'survey');
const STEP = 0.25;
const X0 = BOUNDS_UTM.e0 - ORIGIN.e, X1 = BOUNDS_UTM.e1 - ORIGIN.e;
const Z0 = ORIGIN.n - BOUNDS_UTM.n1, Z1 = ORIGIN.n - BOUNDS_UTM.n0;
const W = Math.round((X1 - X0) / STEP), H = Math.round((Z1 - Z0) / STEP);

/** Highest and lowest laser point per 25 cm cell, NaN where there is none. */
function buildGrid() {
  mkdirSync(OUT, { recursive: true });
  const top = new Float32Array(W * H).fill(NaN), low = new Float32Array(W * H).fill(NaN);
  for (const f of SOURCES.laser.files) {
    forEachPoint(join(ROOT, 'data/raw/laser', f), (e, n, h, cls) => {
      if (cls === 7) return; // noise
      const i = Math.floor((e - ORIGIN.e - X0) / STEP), j = Math.floor((ORIGIN.n - n - Z0) / STEP);
      if (i < 0 || j < 0 || i >= W || j >= H) return;
      const y = h - ORIGIN.h, c = j * W + i;
      if (!(top[c] >= y)) top[c] = y;
      if (!(low[c] <= y)) low[c] = y;
    });
    console.log('read', f);
  }
  writeFileSync(join(OUT, 'top.f32'), Buffer.from(top.buffer));
  writeFileSync(join(OUT, 'low.f32'), Buffer.from(low.buffer));
}

let top, low;
function load() {
  if (top) return;
  if (!existsSync(join(OUT, 'top.f32'))) buildGrid();
  const f = n => { const b = readFileSync(join(OUT, n)); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };
  top = f('top.f32'); low = f('low.f32');
}
export function heights(x, z) {
  load();
  const i = Math.floor((x - X0) / STEP), j = Math.floor((z - Z0) / STEP);
  return i < 0 || j < 0 || i >= W || j >= H ? [NaN, NaN] : [top[j * W + i], low[j * W + i]];
}

/** RGB aerial photo of a world rectangle at `ppm` pixels per metre. */
export async function aerial(x0, z0, x1, z1, ppm = 5) {
  const w = Math.round((x1 - x0) * ppm), h = Math.round((z1 - z0) * ppm), out = Buffer.alloc(w * h * 3);
  for (const f of SOURCES.dop20.files) {
    const img = await (await fromFile(join(ROOT, 'data/raw/dop20', f))).getImage();
    const [be, bs, bE, bn] = img.getBoundingBox(), res = img.getResolution()[0];
    const e0 = Math.max(x0 + ORIGIN.e, be), e1 = Math.min(x1 + ORIGIN.e, bE), n1 = Math.min(ORIGIN.n - z0, bn), n0 = Math.max(ORIGIN.n - z1, bs);
    if (e0 >= e1 || n0 >= n1) continue;
    const win = [Math.floor((e0 - be) / res), Math.floor((bn - n1) / res), Math.ceil((e1 - be) / res), Math.ceil((bn - n0) / res)];
    const ww = win[2] - win[0], data = await img.readRasters({ window: win, samples: [0, 1, 2], interleave: true });
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const e = x0 + (i + 0.5) / ppm + ORIGIN.e, n = ORIGIN.n - z0 - (j + 0.5) / ppm;
      const px = Math.floor((e - be) / res) - win[0], py = Math.floor((bn - n) / res) - win[1];
      if (px < 0 || py < 0 || px >= ww || py >= win[3] - win[1]) continue;
      for (let k = 0; k < 3; k++) out[(j * w + i) * 3 + k] = data[(py * ww + px) * 3 + k];
    }
  }
  return { data: out, w, h };
}

/** Height map of the same rectangle: hue by height, shaded by slope. */
function relief(x0, z0, x1, z1, ppm) {
  const w = Math.round((x1 - x0) * ppm), h = Math.round((z1 - z0) * ppm), out = Buffer.alloc(w * h * 3), hs = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = x0 + (i + 0.5) / ppm, z = z0 + (j + 0.5) / ppm;
    let y = heights(x, z)[0];
    for (let r = 1; isNaN(y) && r < 4; r++) for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) { const q = heights(x + a * STEP, z + b * STEP)[0]; if (!isNaN(q)) { y = q; break; } }
    hs[j * w + i] = y;
  }
  const stops = [[2, 40, 60, 90], [5, 70, 120, 90], [8, 150, 170, 80], [12, 220, 190, 80], [16, 230, 120, 60], [20, 220, 60, 80], [25, 230, 120, 220], [32, 255, 255, 255]];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const y = hs[j * w + i];
    if (isNaN(y)) continue;
    const a = hs[j * w + Math.min(w - 1, i + 1)], b = hs[Math.min(h - 1, j + 1) * w + i];
    const s = Math.max(0.35, Math.min(1.5, 1 + ((y - a) + (y - b)) * ppm * 0.12)) || 1;
    let k = 0;
    while (k < stops.length - 2 && y > stops[k + 1][0]) k++;
    const t = Math.max(0, Math.min(1, (y - stops[k][0]) / (stops[k + 1][0] - stops[k][0])));
    for (let c = 0; c < 3; c++) out[(j * w + i) * 3 + c] = Math.max(0, Math.min(255, (stops[k][c + 1] * (1 - t) + stops[k + 1][c + 1] * t) * s));
  }
  return { data: out, w, h };
}

const gridSvg = (x0, z0, x1, z1, ppm) => {
  const span = Math.max(x1 - x0, z1 - z0), step = [1, 2, 5, 10, 20, 50, 100].find(s => span / s <= 14), w = (x1 - x0) * ppm, h = (z1 - z0) * ppm;
  let s = '';
  for (let x = Math.ceil(x0 / step) * step; x < x1; x += step) s += `<path d="M${(x - x0) * ppm} 0V${h}" stroke="#fff" stroke-opacity=".28"/><text x="${(x - x0) * ppm + 2}" y="11">${x}</text>`;
  for (let z = Math.ceil(z0 / step) * step; z < z1; z += step) s += `<path d="M0 ${(z - z0) * ppm}H${w}" stroke="#fff" stroke-opacity=".28"/><text x="2" y="${(z - z0) * ppm - 2}">${z}</text>`;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" font-family="Helvetica" font-size="11" fill="#ff0" stroke-width="1">${s}</svg>`);
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd, ...a] = process.argv.slice(2), num = a.map(Number);
  if (cmd === 'grid') buildGrid();
  else if (cmd === 'crop') {
    const [x0, z0, x1, z1] = num, ppm = num[5] || 5, svg = gridSvg(x0, z0, x1, z1, ppm);
    for (const [name, im] of [['photo', await aerial(x0, z0, x1, z1, ppm)], ['height', relief(x0, z0, x1, z1, ppm)]]) {
      await sharp(im.data, { raw: { width: im.w, height: im.h, channels: 3 } }).composite([{ input: svg }]).png().toFile(`${a[4]}-${name}.png`);
      console.log(`${a[4]}-${name}.png ${im.w}x${im.h}`);
    }
  } else if (cmd === 'section') {
    const [x0, z0, x1, z1, width = 0.5, step = 0.5] = num, len = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / len, uz = (z1 - z0) / len;
    const row = [];
    for (let s = 0; s <= len; s += step) {
      let t = -1e9, l = 1e9;
      for (let o = -width / 2; o <= width / 2; o += STEP) for (let q = 0; q < step; q += STEP) {
        const [p, b] = heights(x0 + ux * (s + q) - uz * o, z0 + uz * (s + q) + ux * o);
        if (p > t) t = p;
        if (b < l) l = b;
      }
      row.push(`${s.toFixed(1)}:${t < -1e8 ? '-' : t.toFixed(1)}/${l > 1e8 ? '-' : l.toFixed(1)}`);
    }
    console.log(row.join(' '));
  } else if (cmd === 'at') for (let i = 0; i + 1 < num.length; i += 2) console.log(num[i], num[i + 1], heights(num[i], num[i + 1]).map(v => v.toFixed(2)).join(' / '));
  else console.log('survey: grid | crop | section | at (see the header)');
}
