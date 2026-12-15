// magistrale.js: the MI building's glass hall (the Magistrale) and its two slides (the Parabelrutschen), as numbers.
// Shared by the bake (tools/models/magistrale.mjs builds the floor, the galleries, the bridges, the stairs and the slides'
// platforms and supports from them) and the app (the tubes, src/world/slides.js; the ride, src/player/slide.js). No
// imports, so Node can read it. What each number rests on: docs/buildings/mi.md, "The Magistrale inside".
//
// Two frames as in tools/models/mi.mjs, around O = (0, 80): world = O + u (cos t, sin t) + v (-sin t, cos t). NF (t = 8.1
// degrees) is the north wing's and the hall's: u runs east along the hall, v south across it. SF (t = 13.3) is the south
// wing's. Heights are world metres (470 m above sea level = 0).
const DEG = Math.PI / 180;

export const O = [0, 80];
const frame = deg => {
  const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
  return {
    deg, c, s,
    w: (u, v) => [O[0] + u * c - v * s, O[1] + u * s + v * c],
    l: (x, z) => [(x - O[0]) * c + (z - O[1]) * s, -(x - O[0]) * s + (z - O[1]) * c],
  };
};
export const NF = frame(8.1), SF = frame(13.3);
const TURN = 5.2 * DEG;                                // the south wing against the north one
/** A north-frame u as a south-frame u on the line v_S = vS. */
export const uS = (uN, vS = 5.2) => (uN + vS * Math.sin(TURN)) / Math.cos(TURN);
/** The north-frame v of the south-frame line v_S = vS at a north-frame u. */
export const southV = (uN, vS = 5.2) => uS(uN, vS) * Math.sin(TURN) + vS * Math.cos(TURN);

// ---------------------------------------------------------------- the hall
export const GW = -77.5, GE = 76.7;                    // the gables
export const FLOOR = 6.55;                             // the hall's floor, as the wings' ground floor (laser: 6.5-6.6)
export const LEVELS = [11.1, 14.75, 18.35];            // the three upper floors: galleries and bridges (laser: 11.10, 14.72, 18.34)
// Galleries along both sides, 2 m deep: their edges where the laser sees the railings (north v -10.6..-10.0; south on the
// south wing's hall line), the office fronts 2 m behind them (not measured: under the wings' roofs)
export const N_EDGE = -10.35, N_BACK = -12.35;         // north frame v
export const S_EDGE = 5.2, S_BACK = 7.2;               // south frame v
export const S_WEST = -45.85;                          // south frame u: the south wing's west end (its galleries end there)
export const N_EAST = 46.8;                            // north frame u: the north wing's hall side ends at the fifth finger
export const RAIL = 1.0;                               // railing height above a deck
// Bridges across the hall, two on each upper floor: north frame u of the middle, deck width (laser: the decks' edges)
export const BRIDGES = [
  { u: -39.33, w: 2.7, level: 0 }, { u: 40.11, w: 2.8, level: 0 },
  { u: -29.83, w: 2.75, level: 1 }, { u: 30.8, w: 2.65, level: 1 },
  { u: -20.08, w: 2.4, level: 2 }, { u: 21.76, w: 2.5, level: 2 },
];
// The two long stairs in the middle of the hall, from the floor over the bridges to the third upper floor (laser profiles
// along v -1.1 in the west and from v -4.3 at the foot to -6.5 at the top in the east): flights between the bridges'
// edges, [u at the foot, u at the top]; every flight climbs one storey. The east one runs a little across the hall.
export const STAIRS = [
  { id: 'west', width: 1.6, v: [-1.0, -1.0], flights: [[-49.3, -40.68], [-37.98, -31.21], [-28.45, -21.28]] },
  { id: 'east', width: 1.6, v: [-4.4, -6.4], flights: [[50.6, 41.51], [38.71, 32.13], [29.48, 23.01]] },
];

// ---------------------------------------------------------------- the slides
// Two tubes of polished steel, 1 m wide, each from the south end of a third-floor bridge down to the floor in the north
// half of the hall, where their run-outs lie side by side and point opposite ways (photos: docs/buildings/mi.md). Each is a
// branch of a parabola in its height, y = H (1 - x / D)^2 over the distance x along the ground, with a short rounding at
// the top so that the rider sits level at the entry; in plan each curls from across the hall into its run-out.
// The two are mirror images about u = MIDDLE (halfway between the bridges), the east one a lane further south.
export const TUBE_R = 0.5;                             // inner radius (1 m, 12 mm wall)
export const WALL = 0.012;
const MIDDLE = (BRIDGES[4].u + BRIDGES[5].u) / 2;
const ENTRY = 1.6;                                     // m along the ground: the rounding from level to the parabola's slope
const RUNOUT = 5.2;                                    // m: the open trough after the tube's mouth
const TOP = LEVELS[2] + 0.45;                          // the tube's floor at the entry: a seat's height above the platform
const BOTTOM = FLOOR + 0.04;                           // and in the trough, on the hall's floor
/**
 * Per slide, in the north frame: entry [u, v] (the back of the tube, where the rider gets in from the platform), the
 * heading there (degrees from +u towards +v), the mouth [u, v] and the heading of the run-out, and how far the plan's
 * curve keeps its headings (Bezier handles).
 */
export const SLIDES = [
  { id: 'west', entry: [-17.55, 1.95], head0: -27, mouth: [MIDDLE - 0.15, -6.75], head1: 4, h0: 9.5, h1: 7.5 },
  { id: 'east', entry: [2 * MIDDLE + 17.55, 1.95 + 1.6], head0: 180 + 27, mouth: [MIDDLE + 0.15, -6.75 + 1.6], head1: 180 - 4, h0: 9.5, h1: 7.5 },
];
// Where the rider stands on the platform before getting in: 0.9 m behind the entry, on the bridge's side
export const PLATFORM = 0.95;
// The stack of mats: a small table beside the run-outs, on their north side (photo "TUM.-.Parabelrutsche2.jpg"); north
// frame [u, v], the table's turn (degrees, as the hall), its size [along, across] and the height of its top
export const MATS = { at: [MIDDLE - 3.6, -8.7], yaw: 8.1, size: [1.2, 0.7], top: FLOOR + 0.74 };
// The slides' platforms beside the top bridges: north frame u from the bridge's edge to the back of the tube, v from
// `north` to the south gallery's edge
export const PLATFORMS = SLIDES.map(S => {
  const b = BRIDGES.filter(q => q.level === 2).sort((p, q) => Math.abs(p.u - S.entry[0]) - Math.abs(q.u - S.entry[0]))[0];
  const east = S.entry[0] > b.u, edge = b.u + (east ? 1 : -1) * b.w / 2, back = S.entry[0] + (east ? 1 : -1) * 0.23;
  return { bridge: b, east, u: east ? [edge, back] : [back, edge], north: S.entry[1] - 1.0 };
});

/** A cubic Bezier in the plane, sampled: n + 1 points. */
function bezier(a, b, c, d, n) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, k = 1 - t;
    out.push([0, 1].map(j => k * k * k * a[j] + 3 * k * k * t * b[j] + 3 * k * t * t * c[j] + t * t * t * d[j]));
  }
  return out;
}

/**
 * The line a rider's mat follows down slide i (the tube's lowest line), resampled every `step` metres of its length:
 *   pos      Float64Array x, y, z per sample (world)
 *   tan      unit tangents; up: the tube's "down to up" axis across it (perpendicular to the tangent, in the vertical
 *            plane through it); curv: the curvature vector (d tan / d s)
 *   step, n, length; mouth: arc length where the closed tube ends; end: where the trough ends
 *   top: the height drop's numbers { H, D, slope (degrees at the top) }
 */
export function slidePath(i, step = 0.1) {
  const S = SLIDES[i], dir = a => [Math.cos(a * DEG), Math.sin(a * DEG)];
  const d0 = dir(S.head0), d1 = dir(S.head1);
  const plan = bezier(S.entry, [S.entry[0] + d0[0] * S.h0, S.entry[1] + d0[1] * S.h0], [S.mouth[0] - d1[0] * S.h1, S.mouth[1] - d1[1] * S.h1], S.mouth, 600);
  for (let k = 1; k <= 52; k++) plan.push([S.mouth[0] + d1[0] * RUNOUT * k / 52, S.mouth[1] + d1[1] * RUNOUT * k / 52]);
  // distance along the ground
  const xs = [0];
  for (let k = 1; k < plan.length; k++) xs.push(xs[k - 1] + Math.hypot(plan[k][0] - plan[k - 1][0], plan[k][1] - plan[k - 1][1]));
  const Lm = xs[600], Dp = Lm - ENTRY;
  // TOP = BOTTOM + H + slope * ENTRY / 2 with slope = 2 H / Dp
  const H = (TOP - BOTTOM) / (1 + ENTRY / Dp), s0 = 2 * H / Dp;
  const height = x => (x <= ENTRY ? TOP - s0 * x * x / (2 * ENTRY) : x >= Lm ? BOTTOM : BOTTOM + H * (1 - (x - ENTRY) / Dp) ** 2);
  const raw = plan.map(([u, v], k) => { const [x, z] = NF.w(u, v); return [x, height(xs[k]), z]; });
  // resample by length in 3D
  const acc = [0];
  for (let k = 1; k < raw.length; k++) acc.push(acc[k - 1] + Math.hypot(raw[k][0] - raw[k - 1][0], raw[k][1] - raw[k - 1][1], raw[k][2] - raw[k - 1][2]));
  const length = acc.at(-1), n = Math.floor(length / step) + 1, pos = new Float64Array(n * 3);
  let j = 0, mouth = 0;
  for (let k = 0; k < n; k++) {
    const s = Math.min(k * step, length);
    while (j < acc.length - 2 && acc[j + 1] < s) j++;
    const t = (s - acc[j]) / Math.max(1e-9, acc[j + 1] - acc[j]);
    for (let q = 0; q < 3; q++) pos[k * 3 + q] = raw[j][q] + (raw[j + 1][q] - raw[j][q]) * t;
    if (j < 600) mouth = s;
  }
  // tangents by central differences, then curvature
  const tan = new Float64Array(n * 3), up = new Float64Array(n * 3), curv = new Float64Array(n * 3);
  for (let k = 0; k < n; k++) {
    const a = Math.max(0, k - 1), b = Math.min(n - 1, k + 1);
    let tx = pos[b * 3] - pos[a * 3], ty = pos[b * 3 + 1] - pos[a * 3 + 1], tz = pos[b * 3 + 2] - pos[a * 3 + 2];
    const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
    tan.set([tx, ty, tz], k * 3);
    // up: the world's up, less its part along the tangent
    let ux = -ty * tx, uy = 1 - ty * ty, uz = -ty * tz;
    const m = Math.hypot(ux, uy, uz) || 1;
    up.set([ux / m, uy / m, uz / m], k * 3);
  }
  for (let k = 0; k < n; k++) {
    const a = Math.max(0, k - 2), b = Math.min(n - 1, k + 2), ds = (b - a) * step;
    for (let q = 0; q < 3; q++) curv[k * 3 + q] = (tan[b * 3 + q] - tan[a * 3 + q]) / ds;
  }
  return { id: S.id, pos, tan, up, curv, step, n, length, mouth, end: length, top: { H, D: Dp, slope: Math.atan(s0) / DEG, entry: ENTRY, plan: Lm } };
}

/** Sample a path at arc length s: { x, y, z, tx, ty, tz, ux, uy, uz, cx, cy, cz } (linear between samples). */
export function sampleAt(p, s, out = {}) {
  const f = Math.min(Math.max(s / p.step, 0), p.n - 1.0001), k = Math.floor(f), t = f - k;
  const L = (arr, q) => arr[k * 3 + q] + (arr[(k + 1) * 3 + q] - arr[k * 3 + q]) * t;
  out.x = L(p.pos, 0); out.y = L(p.pos, 1); out.z = L(p.pos, 2);
  out.tx = L(p.tan, 0); out.ty = L(p.tan, 1); out.tz = L(p.tan, 2);
  out.ux = L(p.up, 0); out.uy = L(p.up, 1); out.uz = L(p.up, 2);
  out.cx = L(p.curv, 0); out.cy = L(p.curv, 1); out.cz = L(p.curv, 2);
  return out;
}

/** The world spot [x, z] and the facing yaw (radians, compass) where a rider stands before getting into slide i. */
export function platformSpot(i) {
  const S = SLIDES[i], a = S.head0 * DEG, u = S.entry[0] - Math.cos(a) * PLATFORM, v = S.entry[1] - Math.sin(a) * PLATFORM;
  const [x, z] = NF.w(u, v), [ex, ez] = NF.w(S.entry[0], S.entry[1]);
  return { x, z, y: LEVELS[2], yaw: Math.atan2(ex - x, -(ez - z)) };
}
