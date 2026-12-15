// cala-lex.mjs: the LMU's laser buildings on Am Coulombwall under their green mound, modelled by hand: LEX (Laboratory
// for Extreme Photonics, the west part, by 2011) and CALA (Centre for Advanced Laser Applications, 2016). Two models in one
// file, as they share one 106 m long south facade, its graphic and the meadow roof. Form, sizes and sources:
// docs/buildings/cala-lex.md. Heights are world metres (470 m above sea level = 0).
//
// Only the south facade shows as a building: 5.5 m of light grey render under a thin light coping, carrying the words
// "Centre for Advanced Laser Applications" (Büro Uebele) as large white fragments of letters: half discs, circles,
// triangles and bars, some cut by the coping, some left out. Three glazed entrances under thin dark canopies, three dark
// windows in deep frames and two grilles. The roof is a meadow that runs on into the mound on the north and east, fenced
// along its edges; three dark stacks stand on gravel beds on the north slope and three on the east slope, and lightning
// masts on the roof. At the east end a board-marked concrete wall slopes down with the mound, a door in its dark corner;
// at the west end a yard a storey's step above the street, reached by steps, with a pit for the cooling plant and a tall
// tank.
import { Model, clockwise } from './kit.mjs';

// the facade's own frame: s east along the facade line from the west corner (turned 8.1 degrees south), d out of the
// facade (south), from the laser points
const O = [387.85, -685.75], F = [0.9899, 0.1416], S = [-0.1416, 0.9899];
const P = (s, d) => [O[0] + s * F[0] + d * S[0], O[1] + s * F[1] + d * S[1]];
const at = (s, d, y) => { const p = P(s, d); return [p[0], y, p[1]]; };
const sOf = (x, z) => (x - O[0]) * F[0] + (z - O[1]) * F[1];
const rect = (s0, d0, s1, d1) => clockwise([P(s0, d0), P(s1, d0), P(s1, d1), P(s0, d1)]);
const ring = pts => clockwise(pts.map(([s, d]) => P(s, d)));
const OUT = [S[0], 0, S[1]], EAST = [F[0], 0, F[1]], WEST = [-F[0], 0, -F[1]], NORTH = [-S[0], 0, -S[1]], UP = [0, 1, 0];

const GROUND = 4.0, BASE = 0.4;                 // the street in front; walls start 3.6 m below it
const TOP = 9.35, COPE = 9.5, ROOF = 9.3;       // wall top, coping, the meadow
const LOW = 9.1;                                // the meadow along the copings, so that they stand 0.4 m over it
const END = 106.1, JOINT = 26.4, BACK = -23.0;  // the east corner, where LEX ends and CALA begins (paved strip), the north edge
const WEDGE = -5.25;                            // the face of the concrete wall at the east end

let m = null;                                   // the model being built

/** A face whose normal is turned towards `want` (a world direction). */
function face(pts, mat, uvs, want) {
  const a = pts[0], b = pts[1], c = pts[2], n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
  if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) m.face(pts.slice().reverse(), mat, uvs && uvs.slice().reverse());
  else m.face(pts, mat, uvs);
}
/** An upright rectangle of the frame from (s0, d0) to (s1, d1), y0 to y1, facing `want`. */
function upright(s0, d0, s1, d1, y0, y1, mat, want) {
  const L = Math.hypot(s1 - s0, d1 - d0);
  face([at(s0, d0, y0), at(s1, d1, y0), at(s1, d1, y1), at(s0, d0, y1)], mat, [[0, 0], [L, 0], [L, y1 - y0], [0, y1 - y0]], want);
}
/** A box of the frame. */
const box = (s0, d0, s1, d1, y0, y1, side, top = side, bottom = null) => m.block(rect(s0, d0, s1, d1), y0, y1, { side, top, bottom });

// ================================================================= the facade graphic
// Fragments read from the photos in the facade's (s, h) metres: a 1-D projective map along the facade and the coping and
// foot lines at each fragment (Commons 2022 from the south-west, NavigaTUM 5125 from the south-east, the CALA sheet from
// the east for the last letters). Past the CALA 1 entrance the photos are far and small: the order is right, the places
// are good to about a metre.
const ell = (sc, hc, a, b, t0, t1, n) => Array.from({ length: n + 1 }, (_, i) => { const t = t0 + (t1 - t0) * i / n; return [sc + a * Math.cos(t), hc + b * Math.sin(t)]; });
/** Half an ellipse whose flat side stands at sf: 'L' lies left (west) of it like a C, 'R' right of it like a D. */
const half = (sf, hc, a, b, side, n = 12) => side === 'L' ? ell(sf, hc, a, b, Math.PI / 2, 1.5 * Math.PI, n) : ell(sf, hc, a, b, -Math.PI / 2, Math.PI / 2, n);
const oval = (sc, hc, a, b, n = 28) => ell(sc, hc, a, b, 0, 2 * Math.PI, n).slice(0, -1);
const bar = (s0, s1, h0, h1) => [[s0, h0], [s1, h0], [s1, h1], [s0, h1]];
const GRAPHIC = [
  // CENTRE (the T is left out)
  half(2.15, 6.85, 1.45, 2.05, 'L'),
  bar(3.95, 4.82, 7.7, 8.95), bar(3.9, 4.72, 4.8, 6.1),
  [[7.6, 9.5], [8.85, 9.5], [8.85, 7.7]],
  half(14.0, 7.85, 1.25, 1.0, 'R'), [[14.0, 6.0], [14.0, 4.3], [14.95, 4.3]],
  bar(17.6, 18.5, 7.7, 8.9), bar(17.6, 18.45, 4.75, 6.05),
  // FOR (no F)
  oval(23.65, 6.87, 2.0, 1.93),
  half(26.75, 7.85, 1.3, 1.0, 'R'), [[26.8, 6.0], [26.8, 4.3], [27.7, 4.3]],
  // ADVANCED
  [[30.7, 5.7], [32.5, 5.7], [31.5, 7.5]],
  half(34.65, 6.95, 1.5, 1.95, 'R'),
  [[37.05, 9.5], [40.35, 9.5], [39.2, 6.3]],
  [[42.0, 6.7], [43.0, 6.7], [42.5, 7.75]],
  [[45.9, 9.5], [47.2, 9.5], [47.05, 6.75]],
  half(51.0, 6.67, 1.2, 1.93, 'L'),
  bar(52.5, 53.4, 7.65, 8.9),
  half(55.4, 6.9, 1.25, 1.9, 'R'),
  // LASER
  [[58.9, 9.5], [60.9, 9.5], [59.6, 6.2]],
  [[61.0, 5.8], [62.4, 5.8], [61.7, 7.4]],
  half(66.1, 7.97, 1.3, 0.78, 'L'), half(64.8, 5.97, 1.3, 0.78, 'R'),
  bar(67.4, 68.2, 7.7, 8.9), bar(67.4, 68.2, 4.75, 6.05),
  half(69.7, 7.85, 1.3, 1.0, 'R'), [[69.75, 6.0], [69.75, 4.3], [70.65, 4.3]],
  // APPLICATIONS (the middle letters hide behind the CALA 2 entrance)
  [[73.1, 6.0], [74.9, 6.0], [74.0, 7.5]],
  bar(77.0, 77.5, 5.0, 8.45),
  half(79.3, 7.87, 1.3, 0.98, 'R'),
  [[81.0, 5.8], [82.0, 5.8], [81.5, 7.05]],
  half(83.4, 8.02, 1.1, 0.83, 'R'), bar(83.5, 84.3, 4.5, 5.45),
  half(85.1, 8.0, 0.85, 0.8, 'R'), bar(85.0, 85.8, 4.5, 5.4),
  half(89.95, 7.95, 1.0, 0.85, 'L'),
  oval(98.2, 6.9, 1.6, 2.0),
  [[99.95, 7.0], [99.95, 4.1], [100.8, 4.1]], [[101.0, 9.5], [102.3, 9.5], [102.3, 7.25]],
  half(105.65, 8.05, 1.35, 0.95, 'L'), half(104.3, 5.75, 1.35, 0.88, 'R'),
];

/** Clip a convex (s, h) polygon to the half plane k * p[i] <= v. */
function clip(poly, i, k, v) {
  const out = [];
  for (let j = 0; j < poly.length; j++) {
    const p = poly[j], q = poly[(j + 1) % poly.length], ip = k * p[i] <= v, iq = k * q[i] <= v;
    if (ip) out.push(p);
    if (ip !== iq) { const t = (v - k * p[i]) / (k * q[i] - k * p[i]); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  }
  return out;
}
/** The fragments with their centre between s0 and s1, 12 mm in front of the facade, cut at the coping and the corners. */
function graphic(s0, s1) {
  m.thin(() => {
    for (const shape of GRAPHIC) {
      const c = shape.reduce((a, p) => a + p[0], 0) / shape.length;
      if (c < s0 || c >= s1) continue;
      let p = clip(clip(clip(shape, 1, 1, TOP - 0.02), 0, -1, -0.03), 0, 1, END - 0.03);
      if (p.length < 3) continue;
      const area = p.reduce((a, q, j) => { const r = p[(j + 1) % p.length]; return a + q[0] * r[1] - r[0] * q[1]; }, 0);
      if (area < 0) p = p.reverse();
      for (let j = 1; j + 1 < p.length; j++) face([p[0], p[j], p[j + 1]].map(([s, h]) => at(s, 0.012, h)), 'calaLetter', [p[0], p[j], p[j + 1]], OUT);
    }
  });
}

// ================================================================= openings in the south facade
// Entrances: glazing to the canopies' undersides in dark frames; windows: dark glass in deep frames; [s0, s1, y0, y1, mat, depth]
const OPENINGS = [
  [4.75, 9.35, GROUND, 7.25, 'calaEntrance', 0.1],      // LEX
  [41.0, 46.9, 5.3, 6.65, 'calaWindow', 0.3],
  [51.05, 54.3, GROUND, 7.25, 'calaEntrance', 0.1],     // CALA 1
  [86.0, 89.6, 5.1, 6.5, 'calaWindow', 0.3],
  [90.2, 91.1, GROUND, 7.25, 'calaDoor', 0.1],          // CALA 2: a solid leaf beside the glass
  [91.1, 96.2, GROUND, 7.25, 'calaEntrance', 0.1],
  [101.3, 104.2, 4.9, 6.45, 'calaWindow', 0.3],
];
const CANOPIES = [[4.7, 9.4], [51.0, 57.4], [90.0, 96.4]];   // laser: 2.85 m deep, top 7.6
const GRILLES = [[14.45, 15.8, 6.7, 7.5], [24.7, 26.1, 6.75, 7.55]];

/** The south facade from s0 to s1 (walked east to west, so that its outside faces south), with its coping. */
function facade(s0, s1) {
  const openings = OPENINGS.filter(o => o[0] >= s0 && o[1] <= s1).map(([a, b, y0, y1, mat, depth]) => ({ s0: s1 - b, s1: s1 - a, y0, y1, mat, depth, side: 'calaCanopy' }));
  m.wall([P(s1, 0), P(s0, 0)], BASE, TOP, 'calaRender', { openings, u0: s0 });
  box(s0 ? s0 : -0.04, 0.04, s1 === END ? END + 0.04 : s1, -0.35, LOW - 0.02, COPE, 'mensaAlu');
  for (const [a, b] of CANOPIES) if (a >= s0 && b <= s1) box(a, -0.05, b, 2.85, 7.25, 7.6, 'calaCanopy', a < JOINT ? 'calaCanopy' : 'mensaAlu', 'greySteel');
  for (const [a, b, y0, y1] of GRILLES) if (a >= s0 && b <= s1) upright(a, 0.025, b, 0.025, y0, y1, 'calaGrille', OUT);
  graphic(s0, s1);
}

/** A white sign stele in front of the facade. */
const stele = (s, d) => box(s - 0.42, d + 0.1, s + 0.42, d - 0.1, GROUND - 0.2, GROUND + 2.3, 'white');

// The meadow: LOW within a hop of the copings (a bicycle cannot get onto them), ROOF further in, clear of the baked
// terrain under it (up to 9.2 in the north-east and north-west corners). The west coping ends at d -16, where the mound
// has come up to the roof (DOP 2025): north of it the meadow runs on over the wall.
const WCOPE = -16.0;
const clamp01 = v => Math.max(0, Math.min(1, v));
const lowD = d => clamp01((-6.0 - d) / 3.0);
const lowW = (s, d) => (s >= JOINT ? 1 : Math.max(clamp01((s - 5.6) / 3.0), clamp01((WCOPE - d) / 3)));
const roofY = (s, d) => LOW + (ROOF - LOW) * Math.min(lowD(d), lowW(s, d));
// Its edge where it runs into the mound: past the north, east and west edges it falls faster than the baked terrain, so
// that it slips under the terrain within half a metre and the two meet without a crease. hN, hE and hW: its height there.
const hN = d => (d >= BACK ? ROOF : d >= BACK - 0.5 ? ROOF - 1.4 * (BACK - d) : ROOF - 0.7 - 0.5 * (BACK - 0.5 - d));
const hE = s => (s <= END ? ROOF : s <= 107 ? ROOF - 0.4 * (s - END) / (107 - END) : ROOF - 0.4 - 0.5 * (s - 107));
const hW = (s, d) => roofY(0.35, d) - (s < 0 ? 0.4 * -s / 1.5 : 0);
/** Quads over a grid of the frame (cols along s, rows along d), at height y(s, d), facing up. */
function meadow(cols, rows, y, mat = 'calaMeadow') {
  for (let i = 0; i + 1 < cols.length; i++) for (let j = 0; j + 1 < rows.length; j++) {
    const q = [[cols[i], rows[j]], [cols[i + 1], rows[j]], [cols[i + 1], rows[j + 1]], [cols[i], rows[j + 1]]];
    face(q.map(([s, d]) => at(s, d, y(s, d))), mat, null, UP);
  }
}

/** The meadow roof from s0 to s1 inside the copings, the gravel strip along the facade's coping, and its edge into the mound. */
function roof(s0, s1, { west = false, east = false } = {}) {
  const a = west ? s0 + 0.35 : s0, e = east ? s1 - 0.35 : s1;
  m.slab(ring([[a, -0.35], [e, -0.35], [e, -0.85], [a, -0.85]]), LOW, 'gravel');
  if (west) meadow([a, 5.6, 8.6, s1], [-0.85, -6.0, -9.0, WCOPE, WCOPE - 3, BACK], roofY);
  else meadow([a, e], [-0.85, -6.0, -9.0, BACK], roofY);
  if (east) meadow([e, s1], [WEDGE, -6.0, -9.0, BACK], roofY);
  meadow([...(west ? [-1.5, 0] : [s0]), s1, ...(east ? [107, 110] : [])], [BACK, BACK - 0.5, -26.5], (s, d) => Math.min(hN(d), hE(s)) - (s < 0 ? 0.4 * -s / 1.5 : 0));
  if (east) meadow([s1, 107, 110], [-8.6, BACK], s => hE(s));
}

// ================================================================= LEX
const lex = new Model('lex', { replaces: ['DEBY_LOD2_26857204'] });
m = lex;
facade(0, JOINT);
// the west wall: plain render, a steel door to the yard under a small canopy
m.wall([P(0, 0), P(0, WCOPE)], BASE, TOP, 'calaRender', { openings: [{ s0: 2.4, s1: 3.5, y0: 5.3, y1: 7.5, mat: 'calaDoor', depth: 0.1, side: 'calaCanopy' }] });
m.wall([P(0, WCOPE), P(0, BACK)], BASE, LOW - 0.05, 'calaRender');
box(-0.04, -0.35, 0.35, WCOPE, LOW - 0.02, COPE, 'mensaAlu');
meadow([-1.5, 0, 0.35], [WCOPE, WCOPE - 3, BACK], hW);
face([at(-1.5, WCOPE, LOW - 1.2), at(0, WCOPE, LOW - 1.2), at(0, WCOPE, hW(0, WCOPE)), at(-1.5, WCOPE, hW(-1.5, WCOPE))], 'calaMeadow', null, OUT);
box(-0.9, -2.2, 0.0, -3.7, 7.62, 7.74, 'calaCanopy', 'calaCanopy', 'greySteel');
roof(0, JOINT, { west: true });
lex.foot.push(rect(0, 0, JOINT, BACK));
stele(9.8, 3.85);
box(8.58, 2.17, 9.02, 1.83, GROUND - 0.2, GROUND + 1.3, 'calaCanopy');                  // the bell and letter box
m.column(...P(4.5, 4.4), 0.07, GROUND - 0.2, GROUND + 1.0, 'greySteel', 8);           // a bollard
// the steps from the street up to the yard along the west wall (six risers), a handrail on the wall
for (let k = 1; k <= 6; k++) box(-2.9, 0.6 - (k - 1) * 0.33, -0.02, -2.3, GROUND - 0.4, GROUND + k * 0.2167, 'concrete');
m.thin(() => m.tube(at(-0.07, 0.45, GROUND + 0.95), at(-0.07, -1.5, GROUND + 1.3 + 0.95), 0.025, 'greySteel', 6));
// the yard: the cooling plant's pit (square to the map, not to the building), its walls and railing, the plant and a tall
// tank beside it
const PIT = [378.4, -702.25, 384.75, -692.5];
{
  const [x0, z0, x1, z1] = PIT, t = 0.25, y0 = 2.9, y1 = 5.45;
  const walls = [[[x0 - t, z0 - t], [x1 + t, z0]], [[x0 - t, z1], [x1 + t, z1 + t]], [[x0 - t, z0], [x0, z1]], [[x1, z0], [x1 + t, z1]]];
  for (const [[a, b], [c, d]] of walls) lex.block(clockwise([[a, b], [c, b], [c, d], [a, d]]), y0, y1, { side: 'concrete', top: 'concrete' });
  // the railing round it: posts and two rails, solid so that nobody walks in
  const rail = [[x0 - t / 2, z1 + t / 2], [x1 + t / 2, z1 + t / 2], [x1 + t / 2, z0 - t / 2], [x0 - t / 2, z0 - t / 2], [x0 - t / 2, z1 + t / 2]];
  for (let i = 0; i + 1 < rail.length; i++) {
    const [ax, az] = rail[i], [bx, bz] = rail[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 2.2);
    for (let k = 0; k < n; k++) { const q = k / n; lex.box([ax + (bx - ax) * q, y1 + 0.55, az + (bz - az) * q], [0.05, 1.1, 0.05], 'greySteel'); }
    for (const h of [0.55, 1.08]) lex.beam([ax, y1 + h, az], [bx, y1 + h, bz], 0.05, 0.05, 'greySteel');
  }
  lex.block(clockwise([[380.5, -699.0], [383.3, -699.0], [383.3, -694.2], [380.5, -694.2]]), 3.1, 6.2, { side: 'whiteSteel', top: 'greySteel' });
  lex.column(381.6, -689.95, 1.0, GROUND + 1.0, 9.25, 'whiteSteel', 16);
  lex.ground.push({ cls: 'paving', poly: ring([[-12.5, -1.6], [-0.3, -1.6], [-0.3, -16.0], [-4.3, -16.0], [-3.5, -5.6], [-12.5, -5.6]]) });
  lex.ground.push({ cls: 'slab', poly: clockwise([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) });
}
lex.ground.push({ cls: 'greypaver', poly: rect(3.4, 0.05, 10.0, 3.8) });
// the street and the pavement before the front are level (photos); the 2 m terrain grid smears the mound behind into
// them, up to 1.5 m at the LEX entrance (the area reaches into the building, so that the grid is level up to the wall)
lex.level.push({ poly: rect(1.5, -4.0, JOINT, 3.5), y: GROUND });
// three exhaust stacks on a gravel bed on the north slope (laser: 1.9 m across, top 12.5)
box(19.4, -25.3, 25.8, -27.8, 6.8, 8.55, 'gravel');
for (const s of [20.65, 22.6, 24.55]) { const [x, z] = P(s, -26.5); lex.column(x, z, 0.95, 8.5, 12.5, 'calaStack', 16); }

// ================================================================= CALA
const cala = new Model('cala', { replaces: ['DEBY_LOD2_108180801'] });
m = cala;
facade(JOINT, END);
// the east end: the facade turns north for 5.25 m, then the concrete wall runs east, its top falling with the mound
m.wall([P(END, WEDGE), P(END, 0)], BASE, TOP, 'calaRender');
box(END - 0.35, -0.35, END + 0.04, WEDGE, LOW - 0.02, COPE, 'mensaAlu');
roof(JOINT, END, { east: true });
cala.foot.push(rect(JOINT, 0, END, BACK));
const wedgeTop = s => (s <= 108.4 ? TOP : Math.max(4.05, TOP - 0.36 * (s - 108.4)));
const W1 = 123.3;
m.wall([P(W1, WEDGE), P(108.4, WEDGE), P(END, WEDGE)], 3.3, (x, z) => wedgeTop(sOf(x, z)), 'calaConcrete',
  { openings: [{ s0: W1 - 108.4, s1: W1 - 106.15, y0: 4.8, y1: 7.6, mat: 'glassDoor', depth: 0.9, side: 'calaRender' }] });
// its top: a light metal edge, and the meadow behind it down to the slope
for (const [a, b] of [[END, 108.4], [108.4, W1]]) m.beam(at(a, WEDGE - 0.05, wedgeTop(a) + 0.03), at(b, WEDGE - 0.05, wedgeTop(b) + 0.03), 0.12, 0.06, 'mensaAlu', { ends: false });
// (the slope 3.35 m behind the wall, from the baked terrain, less 0.15 m; up to s 110 the roof's east edge)
const SLOPE = [[110, 8.35], [112, 7.65], [114, 6.95], [116, 6.2], [118, 5.5], [120, 4.85], [122, 4.25], [W1, 3.9]];
const far = s => (s <= 110 ? hE(s) : (([a, ya], [b, yb]) => ya + (yb - ya) * (s - a) / (b - a))(...SLOPE.slice(SLOPE.findLastIndex(p => p[0] <= s), SLOPE.findLastIndex(p => p[0] <= s) + 2)) - 0.15);
meadow([END, 107, 108.4, 110, 112, 114, 116, 118, 120, 122, W1 - 0.01], [WEDGE, -8.6], (s, d) => (d === WEDGE ? wedgeTop(s) : far(s)));
const capY = (s, d) => wedgeTop(s) + (far(s) - wedgeTop(s)) * (WEDGE - d) / (WEDGE + 8.6);
// where the roof's low strip meets it, a step of up to 0.25 m: closed
face([at(END, WEDGE, LOW), at(END, -6.0, LOW), at(END, -6.0, capY(END, -6.0)), at(END, WEDGE, TOP)], 'calaMeadow', null, WEST);
face([at(END, -6.0, LOW), at(END, -8.6, roofY(END, -8.6)), at(END, -8.6, capY(END, -8.6)), at(END, -6.0, capY(END, -6.0))], 'calaMeadow', null, WEST);
// the railing along the top of the wall, from the facade's coping on: posts and two rails (solid: it keeps riders and
// walkers off the edge)
const RAIL = -5.45;
for (let s = END + 0.1; s < W1; s += 2.0) m.box(at(s, RAIL, wedgeTop(s) + 0.45), [0.05, 1.1, 0.05], 'greySteel');
for (const h of [0.5, 1.0]) for (const [a, b] of [[END + 0.1, 108.4], [108.4, W1 - 0.5]]) m.beam(at(a, RAIL, wedgeTop(a) + h), at(b, RAIL, wedgeTop(b) + h), 0.05, 0.05, 'greySteel');
// in front of it: steps from the street and a platform before the door
for (let k = 1; k <= 4; k++) box(END + 0.02, 0.5 - (k - 1) * 0.4, 110.0, -1.2, GROUND - 0.4, GROUND + k * 0.2, 'concrete');
box(END + 0.02, -1.2, 110.5, WEDGE + 0.02, GROUND - 0.4, 4.8, 'concrete', 'concrete');
// the front level with the street, as at LEX; before the east wedge the street falls to 3.9 and the bank behind the wall
// buried its foot, the steps and the door
cala.level.push({ poly: rect(JOINT, -4.0, 104.0, 3.5), y: GROUND });
cala.level.push({ poly: rect(104.0, -7.5, W1, 3.5), y: 3.9, margin: 1 });   // to under the meadow behind the wall
cala.ground.push({ cls: 'greypaver', poly: rect(50.6, 0.05, 57.6, 3.6) });
cala.ground.push({ cls: 'greypaver', poly: rect(90.0, 0.05, 96.8, 3.6) });
stele(58.2, 2.5);
stele(99.6, 2.6);
// three stacks on a gravel bed on the east slope (laser: top 9.7)
box(115.0, -15.2, 118.3, -22.9, 4.8, 6.15, 'gravel');
for (const d of [-16.6, -19.0, -21.4]) { const [x, z] = P(116.65, d); cala.column(x, z, 0.95, 6.1, 9.7, 'calaStack', 16); }

// ================================================================= on the roofs of both
// skylights (aerial photo 2025): low upstands with light tops; the paved strip over the joint; lightning masts
const SKY = [[29.1, -5.7], [29.1, -9.3], [29.1, -16.0], [33.8, -5.7], [33.8, -16.0], [38.7, -5.7], [38.7, -16.0], [63.6, -14.2], [63.5, -21.9], [85.3, -14.2], [85.3, -21.9]];
m = cala;
for (const [s, d] of SKY) box(s - 0.75, d + 0.75, s + 0.75, d - 0.75, LOW - 0.1, ROOF + 0.55, 'greySteel', 'white');
for (const [s, d] of [[99.4, -10.0]]) box(s - 0.5, d + 0.5, s + 0.5, d - 0.5, LOW - 0.1, ROOF + 0.45, 'greySteel', 'white');
meadow([JOINT + 0.05, JOINT + 1.3], [-0.4, -6.0, -9.0, BACK], (s, d) => roofY(s, d) + 0.03, 'concrete');
m = lex;
box(25.45, -4.65, 26.35, -5.55, LOW - 0.1, ROOF + 0.6, 'greySteel', 'greySteel');                // a vent
for (const [mod, s, d] of [[lex, 24.0, -21.5], [cala, 61.0, -20.5], [cala, 97.0, -20.5]]) {
  m = mod;
  m.thin(() => {
    m.tube(at(s, d, ROOF), at(s, d, ROOF + 6.5), 0.07, 'greySteel', 6, { r1: 0.03 });
    for (let k = 0; k < 3; k++) { const a = k * 2.094; m.tube(at(s + Math.cos(a) * 0.8, d + Math.sin(a) * 0.8, ROOF), at(s, d, ROOF + 1.6), 0.025, 'greySteel', 5); }
  });
}

// The fence round the roof (CALA sheet: a light mesh fence along the ridge of the mound, north and east): posts and two
// rails, solid, the mesh left out. Along the north edge, down the east edge to the wall's railing, and on the west over the
// wall to the coping's end (assumed: it closes the roof there).
// its foot: on the west lip, on the terrain along the north edge (8.9-9.1) and the east edge (9.1-9.2), on the cap at the
// south-east end (the terrain falls away there)
const meadowY = (s, d) => (s < 0 ? hW(s, d) : s <= END ? 9.05 : d < -8.6 ? 9.15 : Math.max(capY(s, d), Math.min(9.15, 9.15 + 0.5 * (d + 8))));
function fence(mod, pts, first = true) {
  m = mod;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [s0, d0] = pts[i], [s1, d1] = pts[i + 1], L = Math.hypot(s1 - s0, d1 - d0), n = Math.max(1, Math.round(L / 2.5));
    // posts (a corner's post comes with the leg before it), then the rails
    for (let k = i || !first ? 1 : 0; k <= n; k++) {
      const s = s0 + (s1 - s0) * k / n, d = d0 + (d1 - d0) * k / n;
      m.box(at(s, d, meadowY(s, d) + 0.5), [0.06, 1.6, 0.06], 'greySteel');
    }
    for (const h of [0.6, 1.25]) m.beam(at(s0, d0, meadowY(s0, d0) + h), at(s1, d1, meadowY(s1, d1) + h), 0.04, 0.04, 'greySteel');
  }
}
const FN = BACK - 0.2, FE = 107.0;
fence(lex, [[-0.2, WCOPE - 0.05], [-0.2, FN], [JOINT, FN]]);
fence(cala, [[JOINT, FN], [FE, FN], [FE, -8.6], [FE, RAIL]], false);

// short lightning rods along the facade's coping
for (let s = 5; s < END; s += 10) { m = s < JOINT ? lex : cala; m.thin(() => m.tube(at(s, -0.2, COPE), at(s, -0.2, COPE + 1.5), 0.02, 'greySteel', 5)); }

export { lex };
export default cala;
