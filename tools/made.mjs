// made.mjs: ground surfaces drawn by this tool instead of photographed, for paving no free texture set has in the
// sizes found on the campus (measured on photos, see docs/buildings). Each function returns one repeat as a height
// field in metres, a brightness and warmth per pixel and a roughness; textures.mjs turns that into the usual maps.
// Everything wraps round at the edges.
const TAU = Math.PI * 2;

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

/** Rows of stones: `cols` x `rows` per repeat, each row shifted by `shift` stones, widths varied by `vary`. */
function laid({ tile, cols, rows, shift = 0.5, vary = 0, joint = 0.008, round = 0.02, dome = 0.004, wobble = 0, tone = 0.1, warm = 0.02, grain = 0.0006, sunk = 0.008, seed = 1 }) {
  const w = tile / cols, h = tile / rows;
  // where each row's joints are, in stones
  const cut = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => c + (hash(r, c, seed) - 0.5) * vary));
  return (u, v) => {
    const wx = wobble ? (fbm(u, v, 24, seed + 5) - 0.5) * wobble : 0, wy = wobble ? (fbm(u, v, 24, seed + 9) - 0.5) * wobble : 0;
    const yy = v * tile + wy, r = mod(Math.floor(yy / h), rows), ly = mod(yy, h);
    const xs = mod((u * tile + wx) / w - (r * shift) % 1, cols);
    let c = Math.floor(xs), a = cut[r][c], b = (c + 1 < cols ? cut[r][c + 1] : cut[r][0] + cols);
    if (xs < a) { c--; b = a; a = c >= 0 ? cut[r][c] : cut[r][cols - 1] - cols; c = mod(c, cols); }
    else if (xs >= b) { a = b; c = mod(c + 1, cols); b = a + 1; }
    const ex = Math.min(xs - a, b - xs) * w, ey = Math.min(ly, h - ly);
    // distance inwards from the stone's rounded outline
    const qx = Math.max(round - (ex - joint / 2), 0), qy = Math.max(round - (ey - joint / 2), 0);
    const d = Math.min(ex - joint / 2, ey - joint / 2, round - Math.hypot(qx, qy));
    const stone = step(-0.0015, 0.0025, d), g = fbm(u, v, 256, seed + 20, 2) - 0.5, big = fbm(u, v, 8, seed + 30) - 0.5;
    const shade = 1 + (hash(r, c, seed + 2) - 0.5) * 2 * tone;
    return {
      h: stone * (sunk + dome * (1 - Math.exp(-Math.max(d, 0) / 0.012))) + g * grain * 2 + (hash(r, c, seed + 4) - 0.5) * 0.0015 * stone,
      l: (stone * shade + (1 - stone) * 0.42) * (1 + g * 0.22 + big * 0.12),
      w: (hash(r, c, seed + 3) - 0.5) * 2 * warm * stone, r: 0.9 - 0.12 * stone + g * 0.08,
    };
  };
}

export const MADE = {
  // granite setts of about 10 cm, laid in rows
  sett: { tile: 1.6, at: laid({ tile: 1.6, cols: 16, rows: 16, vary: 0.32, joint: 0.011, round: 0.016, dome: 0.006, wobble: 0.008, tone: 0.2, warm: 0.035, grain: 0.0012, seed: 3 }) },
  // concrete blocks 20 x 10 cm in running bond
  block: { tile: 1.6, at: laid({ tile: 1.6, cols: 8, rows: 16, joint: 0.005, round: 0.004, dome: 0.001, tone: 0.11, warm: 0.03, sunk: 0.004, seed: 11 }) },
  // light concrete slabs 50 x 50 cm
  plate: { tile: 2, at: laid({ tile: 2, cols: 4, rows: 4, shift: 0.5, joint: 0.006, round: 0.003, dome: 0.0004, tone: 0.06, warm: 0.012, sunk: 0.004, grain: 0.0005, seed: 23 }) },
  // worn asphalt: fine stones in a dark binder, no cracks (they give a repeat away)
  tar: { tile: 1.8, at: (u, v) => {
    // each stone a small disc of its own size and shade in a 6 mm grid
    const n = 300, x = u * n, y = v * n, i0 = Math.floor(x), j0 = Math.floor(y), big = fbm(u, v, 6, 53) - 0.5;
    let st = 0, shade = 1, warm = 0;
    for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) {
      const a = mod(i, n), b = mod(j, n), d = Math.hypot(i + 0.2 + 0.6 * hash(a, b, 41) - x, j + 0.2 + 0.6 * hash(a, b, 43) - y), k = step(0.62, 0.3, d / (0.55 + 0.75 * hash(a, b, 47)));
      if (k > st) { st = k; shade = 0.72 + 0.62 * hash(a, b, 61) ** 1.6; warm = hash(a, b, 67) - 0.5; }
    }
    return { h: st * 0.0006 + big * 0.001, l: (0.74 * (1 - st) + st * shade) * (1.06 + big * 0.14), w: warm * 0.05 * st, r: 0.95 - st * 0.08 };
  } },
};

/** One made surface as the source images textures.mjs works with (raw RGB, size x size). */
export function makeSurface(name, size) {
  const { tile, at } = MADE[name], n = size * size, H = new Float32Array(n), color = Buffer.alloc(n * 3), normal = Buffer.alloc(n * 3), arm = Buffer.alloc(n * 3);
  const enc = x => { x = Math.min(1, Math.max(0, x)); return Math.round((x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055) * 255); };
  let top = 0;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const k = j * size + i, p = at((i + 0.5) / size, (j + 0.5) / size), l = p.l * 0.4;
    H[k] = p.h; top = Math.max(top, p.h);
    color[k * 3] = enc(l * (1 + p.w)); color[k * 3 + 1] = enc(l); color[k * 3 + 2] = enc(l * (1 - p.w));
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
