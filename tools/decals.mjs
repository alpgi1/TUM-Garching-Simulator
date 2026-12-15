// decals.mjs: the pictures of the small things on the ground (batch 6), packed into one atlas, plus the October leaf
// litter that the ground shader tiles.
//
//   npm run decals                      # cached downloads in data/raw/decals (DECALS_CACHE=<dir> to put them elsewhere)
//
// Sources:
//   - Covers and the gully grate: CC0 photoscans from ambientCG (ambientcg.com, see CREDITS.md), all German street
//     furniture: a concrete-filled D400 cover, a ribbed and a vented cast-iron cover, a square utility cover, the double
//     cover of a telecom pit and a gully grate. They are cleaned on the way in: scaled down to the atlas (which takes
//     out the photo grain), smoothed with a median filter, their colour pulled to one tint per kind (TINT below) with a
//     little of the photo's own hue kept, so they read as clean shapes in the palette and can be recoloured here.
//   - Everything else is drawn here, from seeded random numbers: cracks (open and sealed with bitumen), asphalt patches,
//     chewing gum, oil, tyre marks, a slot drain, and the leaves (eight shapes in autumn colours).
//
// Output in assets/textures/:
//   decals/atlas_color.png    RGBA, sRGB: colour and coverage
//   decals/atlas_normal.png   RGB, half size: normal x and y (OpenGL: +x along the tile's u, +y up the picture,
//                             against v), roughness
//   decals/litter.png         RGBA, sRGB, tiling (LITTER.size metres per repeat): leaf colour, and in alpha each
//                             leaf's rank (0 = no leaf); the ground shows a leaf where rank > 1 - amount, so the litter
//                             thickens leaf by leaf as the amount grows
//   decals.json               every tile's rectangle (pixels and 0..1), the atlas size, the leaf sprites and the litter
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { unzipSync } from 'fflate';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = process.env.DECALS_CACHE || join(ROOT, 'data', 'raw', 'decals');
const OUT = join(ROOT, 'assets', 'textures');
const UA = 'campus-sim-texture-tool/1.0';
const W = 2048, PAD = 8;

// ---------------------------------------------------------------- colours (sRGB hex): change here to recolour
export const TINT = {
  iron: '#5d5750',          // weathered cast iron, a warm dark grey
  fill: '#9c9890',          // the concrete in filled covers
  steel: '#7d8084',         // the galvanised slot drain
  crack: '#2a2826',
  sealed: '#1b1b1c',        // bitumen crack sealant
  patch: '#5b5956',         // newer asphalt
  seam: '#232323',
  gum: ['#b9b6ae', '#cfcbc2', '#8d8a84', '#5e5b57'],
  oil: '#1f1b17',
  tyre: '#262422',
  leaves: ['#c99a35', '#d0a843', '#b5702f', '#a5582c', '#7d4a2c', '#6f5636', '#9a8f45', '#b58a3e'],
};

// ---------------------------------------------------------------- the scans
const SCANS = {
  coverFilled: { id: 'ManholeCover003', px: [256, 256], tint: 'iron', fill: true, keepHue: 0.15 },
  coverRibbed: { id: 'ManholeCover001', px: [256, 256], tint: 'iron', keepHue: 0.2 },
  coverVented: { id: 'ManholeCover005', px: [256, 256], tint: 'iron', keepHue: 0.1 },
  coverSquare: { id: 'ManholeCover011', px: [256, 256], tint: 'iron', fill: true, keepHue: 0.15 },
  coverTelecom: { id: 'ManholeCover007', px: [256, 128], tint: 'iron', fill: true, keepHue: 0.15 },
  gully: { id: 'Grate002', px: [256, 172], tint: 'iron', keepHue: 0.2, crop: true },
};

async function get(url, file) {
  if (existsSync(file)) return readFileSync(file);
  const res = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow' });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, buf);
  return buf;
}

async function scanMaps(id) {
  const zip = await get(`https://ambientcg.com/get?file=${id}_1K-JPG.zip`, join(CACHE, `${id}_1K-JPG.zip`));
  const files = unzipSync(new Uint8Array(zip), { filter: f => /_(Color|NormalGL|Roughness|Opacity|AmbientOcclusion)\.jpg$/.test(f.name) });
  const pick = re => Buffer.from(files[Object.keys(files).find(n => re.test(n))]);
  return { color: pick(/_Color\.jpg$/), normal: pick(/_NormalGL\.jpg$/), rough: pick(/_Roughness\.jpg$/), alpha: pick(/_Opacity\.jpg$/), ao: pick(/_AmbientOcclusion\.jpg$/) };
}

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const srgb = c => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const clamp01 = v => Math.max(0, Math.min(1, v));
const smoothstep = (e0, e1, x) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };

/** A tile: float RGBA colour (linear), normal xy (-1..1), roughness; w x h pixels. */
function tile(w, h) {
  const n = w * h;
  return { w, h, rgb: new Float32Array(n * 3), a: new Float32Array(n), nx: new Float32Array(n), ny: new Float32Array(n), rough: new Float32Array(n).fill(0.85), height: new Float32Array(n) };
}

async function scanTile(name, s) {
  const m = await scanMaps(s.id);
  let meta = await sharp(m.alpha).metadata(), box = null;
  if (s.crop) {                                         // cut the grate out of its square
    const { data, info } = await sharp(m.alpha).greyscale().raw().toBuffer({ resolveWithObject: true });
    let x0 = info.width, x1 = 0, y0 = info.height, y1 = 0;
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (data[y * info.width + x] > 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    box = { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
  }
  const [w, h] = s.px;
  const load = async (buf, ch, median = 0) => {
    let img = sharp(buf);
    if (box) img = img.extract(box);
    img = img.resize(w, h, { fit: 'fill', kernel: 'lanczos3' });
    if (median) img = img.median(median);
    if (ch === 1) img = img.greyscale();
    return (await img.removeAlpha().raw().toBuffer());
  };
  const col = await load(m.color, 3, 3), nrm = await load(m.normal, 3), rough = await load(m.rough, 1), alpha = await load(m.alpha, 1), ao = await load(m.ao, 1, 3);
  const t = tile(w, h), tint = hex(TINT[s.tint]).map(lin), fill = hex(TINT.fill).map(lin);
  const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  // the scan's luminance relative to its mean (over the cover only), with its contrast eased
  let mean = 0, cnt = 0;
  for (let i = 0; i < w * h; i++) if (alpha[i] > 128) { mean += lum([0, 1, 2].map(k => lin(col[i * 3 + k] / 255))); cnt++; }
  mean /= cnt || 1;
  for (let i = 0; i < w * h; i++) {
    const c = [0, 1, 2].map(k => lin(col[i * 3 + k] / 255)), L = Math.max(lum(c), 1e-4), r = Math.pow(L / mean, 0.8) * (0.85 + 0.15 * ao[i] / 255);
    // filled covers: the light concrete takes the fill colour, the iron its tint (split by brightness)
    const f = s.fill ? clamp01((L / mean - 1.05) / 0.35) : 0, T = [0, 1, 2].map(k => tint[k] * (1 - f) + fill[k] * f), TL = lum(T);
    // the tint at the scan's relative brightness, with a little of the scan's own hue
    for (let k = 0; k < 3; k++) t.rgb[i * 3 + k] = Math.max(0, T[k] * r * (1 - s.keepHue) + c[k] / L * TL * r * s.keepHue);
    t.a[i] = clamp01((alpha[i] / 255 - 0.35) / 0.3);
    t.nx[i] = (nrm[i * 3] / 255 * 2 - 1) * 0.85; t.ny[i] = (nrm[i * 3 + 1] / 255 * 2 - 1) * 0.85;
    t.rough[i] = Math.max(0.45, rough[i] / 255);
  }
  return t;
}

// ---------------------------------------------------------------- drawing helpers for the made tiles
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Smooth value noise, periodic over `per` cells when given. */
function noise2(seed, per = 0) {
  const r = rng(seed), N = 256, g = Float32Array.from({ length: N * N }, r);
  const at = (i, j) => { if (per) { i = ((i % per) + per) % per; j = ((j % per) + per) % per; } return g[(j & 255) * N + (i & 255)]; };
  const s = t => t * t * (3 - 2 * t);
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = s(x - i), v = s(y - j); return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
}
/** Distance from p to the segment a-b. */
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-9, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2));
  return Math.hypot(ax + dx * t - px, ay + dy * t - py);
}
/** Stroke a polyline of [x, y, width] points into a coverage buffer (max), anti-aliased; wrapX repeats across the tile. */
function stroke(cov, w, h, pts, { wrapX = false, soft = 0.8 } = {}) {
  for (let s = 0; s + 1 < pts.length; s++) {
    const [ax, ay, aw] = pts[s], [bx, by, bw] = pts[s + 1], r = Math.max(aw, bw) / 2 + soft + 1;
    for (const off of wrapX ? [-w, 0, w] : [0]) {
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx) + off - r)), x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx) + off + r));
      const y0 = Math.max(0, Math.floor(Math.min(ay, by) - r)), y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by) + r));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-9, t = Math.max(0, Math.min(1, ((x + 0.5 - off - ax) * dx + (y + 0.5 - ay) * dy) / L2));
        const d = Math.hypot(ax + dx * t - (x + 0.5 - off), ay + dy * t - (y + 0.5)), half = (aw + (bw - aw) * t) / 2;
        const c = clamp01((half + soft / 2 - d) / soft);
        if (c > cov[y * w + x]) cov[y * w + x] = c;
      }
    }
  }
}
/** A crack: a jagged random walk from (x, y) in direction a, with side branches. Returns polylines of [x, y, width]. */
function crackPaths(r, x, y, a, len, width, branches, step = 4) {
  const out = [], walk = (x, y, a, len, wid, depth) => {
    const pts = [[x, y, wid]], a0 = a;
    for (let s = 0; s < len; s += step) {
      a += (r() - 0.5) * 0.9 + (a0 - a) * 0.12; x += Math.cos(a) * step; y += Math.sin(a) * step;
      wid = Math.max(0.6, wid * (0.985 + (r() - 0.5) * 0.05));
      pts.push([x, y, wid]);
      if (depth < 2 && r() < branches / (len / step)) walk(x, y, a + (r() < 0.5 ? 1 : -1) * (0.5 + r() * 0.8), len * (0.25 + r() * 0.35), wid * 0.65, depth + 1);
    }
    out.push(pts);
  };
  walk(x, y, a, len, width, 0);
  return out;
}
function fillColour(t, hexOrLin, cov, alphaMul = 1, rough = null) {
  const c = typeof hexOrLin === 'string' ? hex(hexOrLin).map(lin) : hexOrLin;
  for (let i = 0; i < t.w * t.h; i++) if (cov[i] > 0) {
    const a = cov[i] * alphaMul, keep = t.a[i] * (1 - a), sum = a + keep || 1;
    for (let k = 0; k < 3; k++) t.rgb[i * 3 + k] = (c[k] * a + t.rgb[i * 3 + k] * keep) / sum;
    t.a[i] = Math.min(1, a + t.a[i] * (1 - a));
    if (rough !== null) t.rough[i] = t.rough[i] * (1 - cov[i]) + rough * cov[i];
  }
}
/** Normals from the height channel (scale: height units per pixel). */
function normalsFromHeight(t, scale, wrapX = false) {
  const H = t.height, w = t.w, h = t.h, at = (x, y) => H[Math.min(h - 1, Math.max(0, y)) * w + (wrapX ? ((x % w) + w) % w : Math.min(w - 1, Math.max(0, x)))];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * scale, dy = (at(x, y + 1) - at(x, y - 1)) * scale, L = Math.hypot(dx, dy, 1);
    // OpenGL convention, as the scans: +x along u, +y up the picture (v runs down it)
    t.nx[y * w + x] = -dx / L; t.ny[y * w + x] = dy / L;
  }
}

// ---------------------------------------------------------------- made tiles
function crackTile(seed, w, h, kind) {
  const r = rng(seed), t = tile(w, h), cov = new Float32Array(w * h), halo = new Float32Array(w * h);
  let paths;
  if (kind === 'long') paths = crackPaths(r, 6, h / 2 + (r() - 0.5) * h * 0.3, (r() - 0.5) * 0.2, w - 12, 2.6, 3);
  else if (kind === 'branch') paths = crackPaths(r, 10, h * (0.3 + r() * 0.4), (r() - 0.5) * 0.6, w * 0.95, 3, 7);
  else {                                               // a net: a few cracks crossing, cells between them
    paths = [];
    for (let k = 0; k < 4; k++) paths.push(...crackPaths(r, w * (0.2 + r() * 0.6), h * (0.2 + r() * 0.6), r() * Math.PI * 2, w * (0.3 + r() * 0.3), 2.2, 1.5, 3));
  }
  for (const p of paths) {
    stroke(cov, w, h, p);
    stroke(halo, w, h, p.map(([x, y, wd]) => [x, y, wd * 3.2 + 3]), { soft: 4 });
  }
  // keep the ends inside the tile soft
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const e = Math.min(x, w - 1 - x, y, h - 1 - y), f = clamp01(e / 6), i = y * w + x;
    cov[i] *= f; halo[i] *= f;
    t.height[i] = -cov[i] * 1.2 - halo[i] * 0.15;
  }
  fillColour(t, TINT.crack, halo, 0.16);
  fillColour(t, TINT.crack, cov, 0.95);
  normalsFromHeight(t, 0.6);
  return t;
}
function sealedTile(seed, w, h, end = false) {
  // a band of bitumen 3-5 cm wide that meanders along u and repeats seamlessly (a run of cracks is laid end to end);
  // the end piece narrows and stops over its last 40 %
  const r = rng(seed), t = tile(w, h), cov = new Float32Array(w * h), n = noise2(seed, 8), pts = [];
  for (let x = -4; x <= w + 4; x += 2) {
    const u = x / w * 8, y = h / 2 + (n(u, 0.5) - 0.5) * h * 0.55, taper = end ? 1 - smoothstep(0.55, 0.93, x / w) : 1;
    const wid = h * (0.26 + 0.14 * n(u * 1.7 + 11, 2.5)) * (0.35 + 0.65 * taper);
    if (taper > 0.02) pts.push([x, y, wid]);
  }
  stroke(cov, w, h, pts, { wrapX: !end, soft: 1.5 });
  for (let i = 0; i < w * h; i++) t.height[i] = cov[i] * 0.4;
  fillColour(t, TINT.sealed, cov, 0.97, 0.38);
  normalsFromHeight(t, 0.8, true);
  r();
  return t;
}
function patchTile(seed, w, h) {
  // newer asphalt in a saw-cut rectangle: straight edges (each a little off square), the joint sealed with a band of
  // bitumen that is wider in places where it was poured generously
  const r = rng(seed), t = tile(w, h), n = noise2(seed), cov = new Float32Array(w * h), seam = new Float32Array(w * h);
  const m = Math.min(w, h) * 0.07, tilt = [0, 1, 2, 3].map(() => (r() - 0.5) * m * 0.5);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, fx = x / w - 0.5, fy = y / h - 0.5;
    const e = Math.min(x - m + tilt[0] * fy, w - 1 - m - x + tilt[1] * fy, y - m + tilt[2] * fx, h - 1 - m - y + tilt[3] * fx);
    cov[i] = clamp01(e / 1.0 + 0.5);
    const band = 2.2 + 3.2 * Math.pow(n(x / 18 + 40, y / 18), 2);           // half width of the sealing band, pixels
    seam[i] = clamp01(band - Math.abs(e) + 0.5) * (0.8 + 0.2 * n(x / 4 + 70, y / 4));
    t.height[i] = cov[i] * 0.2 + seam[i] * 0.3;
  }
  fillColour(t, TINT.patch, cov, 0.92, 0.75);
  for (let i = 0; i < w * h; i++) {             // a little uneven in tone, like rolled asphalt
    const x = i % w, y = (i / w) | 0, v = 0.94 + 0.12 * n(x / 30 + 9, y / 30);
    for (let k = 0; k < 3; k++) t.rgb[i * 3 + k] *= v;
  }
  fillColour(t, TINT.seam, seam, 0.92, 0.35);
  normalsFromHeight(t, 0.5);
  return t;
}
function gumTile(seed, w, h) {
  const r = rng(seed), t = tile(w, h);
  // flattened gum, 2-5 cm across (5 mm a pixel at the usual 1.3 m): big enough to read from standing height
  for (let k = 0; k < 64; k++) {
    const cx = 8 + r() * (w - 16), cy = 8 + r() * (h - 16), rad = 2.1 + r() * r() * 3.2, ecc = 0.75 + r() * 0.5, col = hex(TINT.gum[Math.floor(r() * r() * TINT.gum.length)]).map(lin);
    const cov = new Float32Array(w * h);
    for (let y = Math.floor(cy - rad - 2); y <= cy + rad + 2; y++) for (let x = Math.floor(cx - rad - 2); x <= cx + rad + 2; x++) {
      const d = Math.hypot((x + 0.5 - cx) / ecc, y + 0.5 - cy);
      cov[y * w + x] = clamp01(rad - d + 0.5);
    }
    fillColour(t, col, cov, 0.9, 0.6);
    for (let i = 0; i < w * h; i++) t.height[i] = Math.max(t.height[i], cov[i] * 0.5);
  }
  normalsFromHeight(t, 0.7);
  return t;
}
function oilTile(seed, w, h) {
  const r = rng(seed), t = tile(w, h), n = noise2(seed), cov = new Float32Array(w * h), cx = w / 2 + (r() - 0.5) * w * 0.1, cy = h / 2 + (r() - 0.5) * h * 0.1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = Math.hypot((x - cx) / (w * 0.42), (y - cy) / (h * 0.36)), wob = (n(x / 18, y / 18) - 0.5) * 0.7 + (n(x / 6 + 30, y / 6) - 0.5) * 0.2;
    const v = 1 - d + wob;
    cov[y * w + x] = clamp01(v / 0.25) * (0.35 + 0.65 * clamp01((v - 0.15) / 0.5));
  }
  fillColour(t, TINT.oil, cov, 0.85, 0.35);
  return t;
}
function tyreTile(seed, w, h) {
  // two faint dark arcs where a car turned into a bay
  const r = rng(seed), t = tile(w, h), cov = new Float32Array(w * h), n = noise2(seed);
  for (const off of [0.3, 0.7]) {
    const pts = [];
    for (let x = 4; x <= w - 4; x += 4) { const u = x / w, y = h * off + Math.sin(u * Math.PI * 0.8) * h * 0.18; pts.push([x, y, h * 0.16 * (0.5 + 0.5 * Math.sin(u * Math.PI))]); }
    stroke(cov, w, h, pts, { soft: 3 });
  }
  for (let i = 0; i < w * h; i++) { const x = i % w, y = (i / w) | 0; cov[i] *= 0.45 + 0.55 * n(x / 40, y / 25); }
  fillColour(t, TINT.tyre, cov, 0.9, 0.6);
  r();
  return t;
}
function slotTile(w, h) {
  // a galvanised slot drain grate: a frame and cross bars, repeating along u
  const t = tile(w, h), steel = hex(TINT.steel).map(lin), dark = hex('#141414').map(lin), frame = Math.round(h * 0.16);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, inFrame = y < frame || y >= h - frame, bar = (x % 16) < 6;
    const solid = inFrame || bar, c = solid ? steel : dark;
    for (let k = 0; k < 3; k++) t.rgb[i * 3 + k] = c[k] * (solid ? 0.9 + 0.1 * ((x * 7 + y * 3) % 5) / 5 : 1);
    t.a[i] = 1;
    t.height[i] = solid ? (inFrame ? 0.6 : 0.4) : -1;
    t.rough[i] = solid ? 0.5 : 0.95;
  }
  normalsFromHeight(t, 0.5, true);
  return t;
}

// ---------------------------------------------------------------- leaves
const tri = x => 1 - 2 * Math.abs(x - Math.floor(x) - 0.5);          // a triangle wave 0..1, period 1
/**
 * Leaf shapes of the campus trees, in leaf units (length 1 from the stalk end, t = 0, to the tip, t = 1; v across):
 * `w(t)` gives the half width of leaves with a midrib, `r(a)` the outline radius round a centre at t = c of palmate
 * ones (a = 0 towards the tip). `veins` says how the veins run.
 */
const LEAF_SHAPES = [
  { name: 'lime', w: t => 0.42 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05) ** 0.8), 0.85) * (1 - 0.18 * t), cordate: 0.17 },
  { name: 'hornbeam', w: t => 0.29 * Math.pow(Math.sin(Math.PI * t), 0.85) * (1 + 0.06 * tri(t * 22)) },
  { name: 'maple', c: 0.45, r: a => 0.5 * (0.5 + 0.5 * Math.pow(tri(a * 5 / (2 * Math.PI) + 0.5), 1.3)) * (Math.cos(a) < -0.93 ? 0.6 : 1) },
  { name: 'oak', w: t => 0.34 * Math.pow(Math.sin(Math.PI * t), 0.5) * (0.55 + 0.45 * t) * (0.62 + 0.38 * Math.abs(Math.sin(Math.PI * 4.5 * t))) },
  { name: 'birch', w: t => 0.36 * (t < 0.4 ? Math.sin(Math.PI * t / 0.8) : Math.pow((1 - t) / 0.6, 0.9)) * (1 + 0.05 * tri(t * 26)) },
  { name: 'plane', c: 0.45, r: a => 0.5 * (0.55 + 0.45 * Math.pow(tri(a * 5 / (2 * Math.PI) + 0.5), 1.4)) * (Math.cos(a) < -0.9 ? 0.6 : 1) },
];
/** How far (leaf units) a point lies inside the leaf's outline, and whether it lies on a vein. */
function leafAt(sh, t, v) {
  const av = Math.abs(v);
  if (sh.r) {
    const du = t - sh.c, a = Math.atan2(v, du), rr = Math.hypot(du, v), R = sh.r(a);
    // veins from the centre to each lobe tip, and the stalk
    const lobe = Math.round(a * 5 / (2 * Math.PI)) * 2 * Math.PI / 5, vein = Math.abs(Math.sin(a - lobe)) * rr < 0.01 && rr < R * 0.85 && Math.cos(a - lobe) > 0;
    return { edge: R - rr, vein };
  }
  let edge = t < 0 || t > 1 ? Math.min(t, 1 - t) - av : sh.w(t) - av;
  if (sh.cordate) edge = Math.max(edge, sh.cordate - Math.hypot(t - sh.cordate * 0.9, av - sh.cordate * 0.95));   // the heart's two lobes
  const rib = av < 0.011 && t > 0 && t < 0.96;
  let side = false;
  for (let k = 0; k < 6; k++) { const tk = 0.1 + k * 0.14; if (t > tk && Math.abs(av - (t - tk) * 0.85) < 0.008 && av < sh.w(Math.min(1, t)) * 0.82) side = true; }
  return { edge, vein: rib || side };
}
/** Draw one leaf into an RGBA float canvas centred at (cx, cy), `len` pixels long, turned by `rot`. */
function drawLeaf(cv, W2, H2, cx, cy, len, rot, shape, colour, r, { wrap = false, rank = 1, rankBuf = null } = {}) {
  const sh = LEAF_SHAPES[shape], c = hex(colour).map(lin), cr = Math.cos(rot), sr = Math.sin(rot);
  const tone = 0.9 + r() * 0.18, vein = c.map(v => v * 0.8), spot = r() < 0.35, sx = r() * 0.5 + 0.25, sv = (r() - 0.5) * 0.2;
  const R = len * 0.8;
  for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
    let X = x, Y = y;
    if (wrap) { X = ((x % W2) + W2) % W2; Y = ((y % H2) + H2) % H2; } else if (x < 0 || y < 0 || x >= W2 || y >= H2) continue;
    // leaf frame: t along the midrib from the stalk end (0) to the tip (1), v across
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, t = (dx * cr + dy * sr) / len + 0.5, v = (-dx * sr + dy * cr) / len;
    const { edge, vein: onVein } = leafAt(sh, t, v);
    const stalk = Math.abs(v) < 0.018 && t < (sh.r ? sh.c - 0.05 : 0.02) && t > -0.16 ? 1 : 0;
    const cov = Math.max(clamp01(edge * len / 1.1 + 0.5), stalk);
    if (cov <= 0) continue;
    const i = Y * W2 + X;
    // flat colour, a little darker towards the rim and along the veins; a brown blotch on some
    const rim = clamp01(1 - edge * len / 4) * 0.2, sp = spot ? clamp01(1 - Math.hypot(t - sx, v - sv) * 8) * 0.4 : 0;
    const shade = tone * (1 - rim) * (1 - sp), src = onVein || stalk ? vein : c;
    for (let k = 0; k < 3; k++) cv.rgb[i * 3 + k] = src[k] * shade * cov + cv.rgb[i * 3 + k] * (1 - cov);
    cv.a[i] = Math.max(cv.a[i], cov);
    if (rankBuf && cov > 0.5) rankBuf[i] = rank;
  }
}
function leafSprites(seed) {
  // 8 sprites (4 x 2 cells of 128 px): shapes and colours mixed, each leaf pointing along +u
  const r = rng(seed), C = 128, t = tile(C * 4, C * 2), list = [];
  for (let k = 0; k < 8; k++) {
    const shape = k % LEAF_SHAPES.length, colour = TINT.leaves[(k * 3) % TINT.leaves.length];
    const cv = { rgb: new Float32Array(C * C * 3), a: new Float32Array(C * C) };
    drawLeaf(cv, C, C, C * 0.54, C / 2, C * 0.74, 0, shape, colour, r);
    const ox = (k % 4) * C, oy = Math.floor(k / 4) * C;
    for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) {
      const s = y * C + x, d = (oy + y) * t.w + ox + x;
      t.a[d] = cv.a[s];
      for (let c = 0; c < 3; c++) t.rgb[d * 3 + c] = cv.rgb[s * 3 + c];
      t.rough[d] = 0.7;
    }
    list.push({ shape: LEAF_SHAPES[shape].name, colour });
  }
  return { t, list, cell: C };
}
export const LITTER = { px: 512, size: 1.0, leaves: 260 };
// how common each shape is on the campus paths: limes and hornbeams most, the star-shaped maple and plane leaves fewer
const SHAPE_SHARE = { lime: 3, hornbeam: 3, maple: 1, oak: 1, birch: 2, plane: 0.7 };
const pickShape = v => {
  const total = LEAF_SHAPES.reduce((a, s) => a + SHAPE_SHARE[s.name], 0);
  let x = v * total;
  for (let i = 0; i < LEAF_SHAPES.length; i++) { x -= SHAPE_SHARE[LEAF_SHAPES[i].name]; if (x <= 0) return i; }
  return 0;
};
function litter(seed) {
  const r = rng(seed), S = LITTER.px, cv = { rgb: new Float32Array(S * S * 3), a: new Float32Array(S * S) }, rank = new Float32Array(S * S);
  // ranks rise through the list, so each leaf lies on top of the lower ranked ones and a pixel always shows its highest
  const ls = Array.from({ length: LITTER.leaves }, () => r()).sort((a, b) => a - b);
  for (const rk of ls) {
    const len = S / LITTER.size * (0.055 + r() * 0.06), shape = pickShape(r()), colour = TINT.leaves[Math.floor(r() * TINT.leaves.length)];
    drawLeaf(cv, S, S, r() * S, r() * S, len, r() * Math.PI * 2, shape, colour, r, { wrap: true, rank: Math.max(rk, 0.02), rankBuf: rank });
  }
  return { cv, rank, S };
}

// ---------------------------------------------------------------- packing and writing
function pack(tiles) {
  // shelves, tallest first
  const order = Object.entries(tiles).sort((a, b) => b[1].h - a[1].h || b[1].w - a[1].w);
  let x = 0, y = 0, shelf = 0;
  const rects = {};
  for (const [name, t] of order) {
    if (x + t.w + 2 * PAD > W) { x = 0; y += shelf; shelf = 0; }
    rects[name] = { x: x + PAD, y: y + PAD, w: t.w, h: t.h };
    x += t.w + 2 * PAD; shelf = Math.max(shelf, t.h + 2 * PAD);
  }
  const H = 2 ** Math.ceil(Math.log2(y + shelf));
  return { rects, H };
}

async function main() {
  const tiles = {};
  for (const [name, s] of Object.entries(SCANS)) { process.stdout.write(`${name} `); tiles[name] = await scanTile(name, s); }
  tiles.crackLong = crackTile(11, 512, 128, 'long');
  tiles.crackBranch = crackTile(23, 512, 224, 'branch');
  tiles.crackNet = crackTile(37, 256, 256, 'net');
  tiles.sealed = sealedTile(41, 512, 48);
  tiles.sealedEnd = sealedTile(41, 512, 48, true);
  tiles.patchSquare = patchTile(53, 256, 256);
  tiles.patchLong = patchTile(59, 512, 112);
  tiles.gum = gumTile(61, 256, 256);
  tiles.oil = oilTile(67, 256, 256);
  tiles.oilSmall = oilTile(71, 128, 128);
  tiles.tyre = tyreTile(73, 512, 112);
  tiles.slot = slotTile(256, 80);
  const sprites = leafSprites(79);
  tiles.leaves = sprites.t;
  console.log();

  const { rects, H } = pack(tiles);
  const col = Buffer.alloc(W * H * 4), nrm = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i++) { nrm[i * 3] = 128; nrm[i * 3 + 1] = 128; nrm[i * 3 + 2] = 230; }
  for (const [name, t] of Object.entries(tiles)) {
    const R = rects[name];
    // the tile and its padding: colour and normal extend from the nearest edge pixel, coverage is 0 outside
    for (let y = -PAD; y < t.h + PAD; y++) for (let x = -PAD; x < t.w + PAD; x++) {
      const sx = Math.min(t.w - 1, Math.max(0, x)), sy = Math.min(t.h - 1, Math.max(0, y)), s = sy * t.w + sx, d = (R.y + y) * W + R.x + x;
      const inside = x === sx && y === sy;
      for (let k = 0; k < 3; k++) col[d * 4 + k] = Math.round(srgb(clamp01(t.rgb[s * 3 + k])) * 255);
      col[d * 4 + 3] = inside ? Math.round(clamp01(t.a[s]) * 255) : 0;
      nrm[d * 3] = Math.round((clamp01(t.nx[s] * 0.5 + 0.5)) * 255); nrm[d * 3 + 1] = Math.round((clamp01(t.ny[s] * 0.5 + 0.5)) * 255);
      nrm[d * 3 + 2] = Math.round(clamp01(t.rough[s]) * 255);
    }
  }
  // where coverage is zero inside a tile the colour is undefined: bleed the nearest covered colour in, so mip levels do
  // not pull a black fringe into the edges
  const covered = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) covered[i] = col[i * 4 + 3] > 8 ? 1 : 0;
  for (let pass = 0; pass < 6; pass++) {
    const next = covered.slice();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (covered[i]) continue;
      let n = 0; const s = [0, 0, 0];
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        const j = Y * W + X; if (!covered[j]) continue;
        for (let k = 0; k < 3; k++) s[k] += col[j * 4 + k]; n++;
      }
      if (n) { for (let k = 0; k < 3; k++) col[i * 4 + k] = Math.round(s[k] / n); next[i] = 1; }
    }
    covered.set(next);
  }
  mkdirSync(join(OUT, 'decals'), { recursive: true });
  await sharp(col, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 9, adaptiveFiltering: true }).toFile(join(OUT, 'decals', 'atlas_color.png'));
  // the relief at half the colour's resolution is enough (a quarter of the memory); same coordinates
  await sharp(nrm, { raw: { width: W, height: H, channels: 3 } }).resize(W / 2, H / 2, { kernel: 'lanczos3' }).png({ compressionLevel: 9, adaptiveFiltering: true }).toFile(join(OUT, 'decals', 'atlas_normal.png'));

  // the litter: colour in RGB, rank in alpha
  const L = litter(83), S = L.S, lit = Buffer.alloc(S * S * 4);
  const mean = [0, 0, 0]; let mc = 0;
  for (let i = 0; i < S * S; i++) if (L.cv.a[i] > 0.5) { for (let k = 0; k < 3; k++) mean[k] += L.cv.rgb[i * 3 + k] / L.cv.a[i]; mc++; }
  for (let k = 0; k < 3; k++) mean[k] /= mc || 1;
  for (let i = 0; i < S * S; i++) {
    const a = L.cv.a[i];
    for (let k = 0; k < 3; k++) lit[i * 4 + k] = Math.round(srgb(clamp01(a > 0.02 ? L.cv.rgb[i * 3 + k] / a : mean[k])) * 255);
    lit[i * 4 + 3] = Math.round(clamp01(L.rank[i]) * 255);
  }
  await sharp(lit, { raw: { width: S, height: S, channels: 4 } }).png({ compressionLevel: 9 }).toFile(join(OUT, 'decals', 'litter.png'));
  let cover = 0; for (let i = 0; i < S * S; i++) cover += L.rank[i] > 0 ? 1 : 0;

  const uv = r => [r.x / W, r.y / H, r.w / W, r.h / H].map(v => +v.toFixed(6));
  const json = {
    size: [W, H],
    tiles: Object.fromEntries(Object.entries(rects).map(([k, r]) => [k, { px: [r.x, r.y, r.w, r.h], uv: uv(r) }])),
    sprites: { tile: 'leaves', cols: 4, rows: 2, leaves: sprites.list },
    litter: { file: 'decals/litter.png', size: LITTER.size, px: S, cover: +(cover / (S * S)).toFixed(3), mean: mean.map(v => +v.toFixed(4)) },
    sources: Object.fromEntries(Object.entries(SCANS).map(([k, s]) => [k, `ambientcg:${s.id}`])),
  };
  writeFileSync(join(OUT, 'decals.json'), JSON.stringify(json, null, 1));
  console.log(`decals: atlas ${W}x${H}, ${Object.keys(rects).length} tiles; litter ${S}px covers ${(100 * json.litter.cover).toFixed(0)} %`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
