// made.mjs: ground surfaces drawn by this tool instead of photographed, for paving no free texture set has in the
// sizes found on the campus (measured on photos, see docs/buildings). Each function returns one repeat as a height
// field in metres, a brightness, warmth and green (moss) per pixel and a roughness; textures.mjs turns that into the
// usual maps. Everything wraps round at the edges.
//
// What makes laid stones read as real at a few metres, in order: each stone lies a little crooked (its own tilt, so
// the sun picks out single stones), the stone's own grain (granite crystals, concrete sand and pores), worn and
// chipped edges, and joints filled with sand, grit and a little moss. Nothing larger than a stone is drawn here (no
// stains across stones): the ground shader shuffles whole rows of stones to hide the repeat, and puts the large
// patches in world space instead (src/look/ground.js).
const hash = (a, b = 0, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const mod = (a, n) => ((a % n) + n) % n;
const ease = t => t * t * (3 - 2 * t);
const step = (a, b, x) => ease(Math.min(1, Math.max(0, (x - a) / (b - a))));

/** Value noise with `n` cells per repeat, u and v in 0..1. */
function noise(u, v, n, seed) {
  const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), fx = ease(x - i), fy = ease(y - j);
  const h = (a, b) => hash(mod(a, n), mod(b, n), seed);
  return (h(i, j) * (1 - fx) + h(i + 1, j) * fx) * (1 - fy) + (h(i, j + 1) * (1 - fx) + h(i + 1, j + 1) * fx) * fy;
}
const fbm = (u, v, n, seed, o = 3) => { let s = 0, a = 0.5, t = 0; for (let k = 0; k < o; k++, n *= 2, a /= 2) { s += a * noise(u, v, n, seed + k); t += a; } return s / t; };
/** Cells of about `size` metres on a repeat of `tile` metres (a whole number per repeat, so it wraps). */
const cells = (tile, size) => Math.max(1, Math.round(tile / size));

/**
 * The stone's own surface: brightness (1 = mean), warmth and height in metres.
 *   granite: grey crystals of a few millimetres, black mica and white feldspar
 *   dark: dark grey granite, its light grains scattered over a dark ground
 *   concrete: fine sand with darker and lighter grains of the aggregate and small pores
 */
function grain(kind, tile, u, v, seed) {
  if (kind === 'granite') {
    const a = fbm(u, v, cells(tile, 0.006), seed, 2), d = noise(u, v, cells(tile, 0.0028), seed + 7), e = noise(u, v, cells(tile, 0.0045), seed + 13);
    const mica = step(0.7, 0.84, d), spar = step(0.34, 0.2, e);
    return { l: (1 + (a - 0.5) * 0.4) * (1 - 0.5 * mica) * (1 + 0.3 * spar), w: spar * 0.05 - mica * 0.02, h: (a - 0.5) * 0.0008 };
  }
  if (kind === 'dark') {
    const a = fbm(u, v, cells(tile, 0.006), seed, 2), d = noise(u, v, cells(tile, 0.0026), seed + 7), e = noise(u, v, cells(tile, 0.004), seed + 13);
    const spar = step(0.3, 0.16, e), quartz = step(0.78, 0.9, d);
    return { l: (1 + (a - 0.5) * 0.3) * (1 + 0.9 * spar) * (1 + 0.45 * quartz), w: -0.015 + spar * 0.02, h: (a - 0.5) * 0.0008 };
  }
  const sand = fbm(u, v, cells(tile, 0.003), seed, 2), agg = noise(u, v, cells(tile, 0.005), seed + 7), pore = noise(u, v, cells(tile, 0.0022), seed + 11);
  const dark = step(0.74, 0.86, agg), light = step(0.3, 0.17, agg), pit = step(0.8, 0.9, pore);
  return { l: (1 + (sand - 0.5) * 0.22) * (1 - 0.22 * dark) * (1 + 0.14 * light) * (1 - 0.45 * pit), w: light * 0.03 - dark * 0.01, h: (sand - 0.5) * 0.0005 - pit * 0.0006 };
}

/**
 * Rows of stones: `cols` x `rows` per repeat, each row shifted by `shift` stones, widths varied by `vary`.
 *   joint      width of the joint (m)          round   corner radius (m)        dome    rise of the stone's top (m)
 *   wobble     how far edges wander (m)        chip    how ragged edges are (m)  tilt    how crooked stones lie (m/m)
 *   tone, warm per-stone brightness and warmth  sunk   top of the stones above the joint fill (m)
 *   bump       unevenness of each top (m)      moss    share of joints with moss
 *   stone      the stone's grain (see grain)   base    brightness of the stones against the joint sand (1 = lighter)
 */
function laid({ tile, cols, rows, shift = 0.5, vary = 0, joint = 0.008, round = 0.02, dome = 0.004, wobble = 0, chip = 0, tilt = 0, bump = 0,
  tone = 0.1, warm = 0.02, sunk = 0.008, moss = 0, stone = 'concrete', base = 1, rough = 0.86, seed = 1 }) {
  const w = tile / cols, h = tile / rows;
  // where each row's joints are, in stones
  const cut = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => c + (hash(r, c, seed) - 0.5) * vary));
  return (u, v) => {
    const wx = wobble ? (fbm(u, v, cells(tile, 0.07), seed + 5) - 0.5) * wobble : 0, wy = wobble ? (fbm(u, v, cells(tile, 0.07), seed + 9) - 0.5) * wobble : 0;
    const yy = v * tile + wy, r = mod(Math.floor(yy / h), rows), ly = mod(yy, h);
    const xs = mod((u * tile + wx) / w - (r * shift) % 1, cols);
    let c = Math.floor(xs), a = cut[r][c], b = (c + 1 < cols ? cut[r][c + 1] : cut[r][0] + cols);
    if (xs < a) { c--; b = a; a = c >= 0 ? cut[r][c] : cut[r][cols - 1] - cols; c = mod(c, cols); }
    else if (xs >= b) { a = b; c = mod(c + 1, cols); b = a + 1; }
    const ex = Math.min(xs - a, b - xs) * w, ey = Math.min(ly, h - ly);
    // distance inwards from the stone's rounded outline, its edge made ragged by a little noise
    const rc = round * (0.6 + 0.8 * hash(r, c, seed + 6));
    const qx = Math.max(rc - (ex - joint / 2), 0), qy = Math.max(rc - (ey - joint / 2), 0);
    const rag = chip ? (fbm(u, v, cells(tile, 0.012), seed + 15, 2) - 0.5) * 2 * chip : 0;
    const d = Math.min(ex - joint / 2, ey - joint / 2, rc - Math.hypot(qx, qy)) + rag;
    const st = step(-0.0012, 0.0018, d);
    // the stone: its own tone, warmth and tilt, its grain and an uneven top
    const g = grain(stone, tile, u, v, seed + 20), sx = (xs - (a + b) / 2) * w, sy = ly - h / 2;
    const tx = (hash(r, c, seed + 7) - 0.5) * 2 * tilt, ty = (hash(r, c, seed + 8) - 0.5) * 2 * tilt;
    const top = sunk + dome * (1 - Math.exp(-Math.max(d, 0) / 0.01)) + tx * sx + ty * sy + (bump ? (fbm(u, v, cells(tile, 0.035), seed + 30, 2) - 0.5) * 2 * bump : 0) + g.h;
    const shade = 1 + (hash(r, c, seed + 2) - 0.5) * 2 * tone, sw = (hash(r, c, seed + 3) - 0.5) * 2 * warm;
    // worn edges are lighter, the foot of the stone darker (dirt kept in the joint's shade)
    const edge = 1 + 0.06 * step(0.006, 0.0005, d) * st;
    // the joint: sand and grit, darker and warmer, here and there green with moss
    const sand = fbm(u, v, cells(tile, 0.004), seed + 40, 2), grit = noise(u, v, cells(tile, 0.0025), seed + 41);
    const green = moss ? step(1 - moss, 1 - moss + 0.12, fbm(u, v, cells(tile, 0.15), seed + 42)) * step(0.35, 0.65, sand) : 0;
    const fill = 0.48 * (1 + (sand - 0.5) * 0.5) * (1 + 0.35 * step(0.75, 0.85, grit)) * (1 - 0.35 * green);
    return {
      h: st * top + (1 - st) * (sand - 0.5) * 0.002,
      l: st * base * shade * g.l * edge + (1 - st) * fill,
      w: st * (sw + g.w) + (1 - st) * 0.07,
      m: (1 - st) * green,
      r: st * (rough + (hash(r, c, seed + 4) - 0.5) * 0.08) + (1 - st) * 0.97,
    };
  };
}

const make = (o) => ({ tile: o.tile, cols: o.cols, rows: o.rows, at: laid(o) });

export const MADE = {
  // granite setts of about 10 cm (9/11), laid in rows: split tops, each stone a little crooked
  sett: make({ tile: 1.6, cols: 16, rows: 16, vary: 0.34, joint: 0.012, round: 0.014, dome: 0.004, wobble: 0.007, chip: 0.0025, tilt: 0.045, bump: 0.0014,
    tone: 0.16, warm: 0.04, sunk: 0.008, moss: 0.22, stone: 'granite', rough: 0.8, seed: 3 }),
  // dark grey granite setts, the same size: the sand in the joints is lighter than the stones (MI square, Galileo's court)
  darksett: make({ tile: 1.6, cols: 16, rows: 16, vary: 0.3, joint: 0.011, round: 0.012, dome: 0.0035, wobble: 0.006, chip: 0.002, tilt: 0.04, bump: 0.0012,
    tone: 0.12, warm: 0.02, sunk: 0.008, moss: 0.12, stone: 'dark', base: 0.42, rough: 0.78, seed: 31 }),
  // concrete blocks 20 x 10 cm in running bond, chamfered
  block: make({ tile: 1.6, cols: 8, rows: 16, joint: 0.005, round: 0.004, dome: 0.0025, chip: 0.0006, tilt: 0.02, bump: 0.0004, tone: 0.1, warm: 0.03,
    sunk: 0.004, moss: 0.1, seed: 11 }),
  // light concrete slabs 50 x 50 cm
  plate: make({ tile: 2, cols: 4, rows: 4, shift: 0.5, joint: 0.006, round: 0.003, dome: 0.0012, chip: 0.0006, tilt: 0.008, bump: 0.0005, tone: 0.06, warm: 0.015,
    sunk: 0.004, moss: 0.08, seed: 23 }),
};

/** One made surface as the source images textures.mjs works with (raw RGB, size x size). */
export function makeSurface(name, size) {
  const { tile, at } = MADE[name], n = size * size, H = new Float32Array(n), color = Buffer.alloc(n * 3), normal = Buffer.alloc(n * 3), arm = Buffer.alloc(n * 3);
  const enc = x => { x = Math.min(1, Math.max(0, x)); return Math.round((x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055) * 255); };
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const k = j * size + i, p = at((i + 0.5) / size, (j + 0.5) / size), l = p.l * 0.4, m = p.m ?? 0;
    H[k] = p.h;
    color[k * 3] = enc(l * (1 + p.w) * (1 - 0.45 * m)); color[k * 3 + 1] = enc(l * (1 + 0.1 * m)); color[k * 3 + 2] = enc(l * (1 - p.w) * (1 - 0.75 * m));
    arm[k * 3 + 1] = Math.round(Math.min(1, Math.max(0, p.r)) * 255);
  }
  const px = tile / size;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const g = (a, b) => H[mod(j + b, size) * size + mod(i + a, size)], k = (j * size + i) * 3;
    const nx = -(g(1, 0) - g(-1, 0)) / (2 * px), ny = (g(0, 1) - g(0, -1)) / (2 * px), L = Math.hypot(nx, ny, 1); // OpenGL: +y is up the picture
    normal[k] = Math.round((nx / L * 0.5 + 0.5) * 255); normal[k + 1] = Math.round((ny / L * 0.5 + 0.5) * 255); normal[k + 2] = Math.round((1 / L * 0.5 + 0.5) * 255);
    let s = 0; for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4], [9, 9], [-9, 9], [9, -9], [-9, -9]]) s += Math.max(0, g(a, b) - H[j * size + i]);
    arm[k] = Math.round(255 * Math.max(0.35, 1 - s / 8 / 0.011));
  }
  return { color, normal, arm };
}
