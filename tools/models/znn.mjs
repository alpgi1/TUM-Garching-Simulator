// znn.mjs: the Center for Nanotechnology and Nanomaterials (ZNN), Am Coulombwall 4a (HENN, 2010), modelled by hand. Form,
// sizes and sources: docs/buildings/wsi-znn.md. Heights are world metres (470 m above sea level = 0).
//
// A box of three storeys, 26 by 46 m, wrapped in a screen of white metal bands 0.8 m in front of its glass walls: per storey
// a broad band, a dark strip behind thin white blades, a narrow band, and a ribbon of windows. In the south-west corner the
// ground floor is all glass, cut in under the bands with a slanting edge at each end; the entrance is on the west side.
// A set-back top storey in dark bronze sheet with fine horizontal joints stands on the flat roof.
import { Model, clockwise, offset } from './kit.mjs';

const m = new Model('znn', { replaces: ['DEBY_LOD2_8486665'] });

// the plan's own frame: u along the north front (east, turned 8.15 degrees south), v along the long sides (south), from the
// screen's north-west corner (laser)
const A = 8.15 * Math.PI / 180, O = [614.184, -626.773], E = [Math.cos(A), Math.sin(A)], S = [-Math.sin(A), Math.cos(A)];
const W = (u, v) => [O[0] + u * E[0] + v * S[0], O[1] + u * E[1] + v * S[1]], Wp = ring => ring.map(([u, v]) => W(u, v));
const at = (u, v, y) => { const p = W(u, v); return [p[0], y, p[1]]; };
const rect = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

const G = 4.15, FOOT = G - 3.6;                // the ground round it (laser 4.1-4.2)
const LU = 26.1, LV = 46.1, D = 0.8;           // the screen's outline; the glass walls stand D behind it (laser)
const ROOF = 16.9, TOP = 17.2;                 // the flat roof and the screen's top (laser 16.85-16.95, 17.2-17.27)
// the screen per storey, read on the 2012 photo at the north-east corner and scaled to the laser: white bands, dark strips
// behind white blades, and the window ribbons between them
const BANDS = [[FOOT, 5.1], [6.7, 7.1], [7.8, 9.05], [10.6, 11.05], [11.8, 13.15], [14.75, 15.05], [16.2, TOP]];
const STRIPS = [[7.1, 7.8, 2], [11.05, 11.8, 2], [15.05, 16.2, 3]];    // with the number of blades
const RIBBONS = [[5.1, 6.7], [9.05, 10.6], [13.15, 14.75]];
// the glazed corner under the bands: where its slanting edges meet the ground and the band over it (renderings)
const HALL = { vg: 27.5, vt: 30.5, ug: 19.0, ut: 16.0, y: 6.7 };
const DOOR = [32.0, 34.2];                     // the entrance doors on the west side (OSM entrance at v 32.9)

/** A face whose normal is turned towards `want` (a world direction). */
function face(pts, mat, uvs, want) {
  const a = pts[0], b = pts[1], c = pts[2], n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
  if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) m.face(pts.slice().reverse(), mat, uvs && uvs.slice().reverse());
  else m.face(pts, mat, uvs);
}
const dir = (du, dv, y = 0) => [E[0] * du + S[0] * dv, y, E[1] * du + S[1] * dv];

// the four sides clockwise from the north-west corner: start, end (frame points)
const SIDES = { north: [[0, 0], [LU, 0]], east: [[LU, 0], [LU, LV]], south: [[LU, LV], [0, LV]], west: [[0, LV], [0, 0]] };
const side = name => {
  const [p, q] = SIDES[name], L = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], n = [t[1], -t[0]];
  return { p, q, L, t, n, pt: (s, d = 0) => [p[0] + t[0] * s - n[0] * d, p[1] + t[1] * s - n[1] * d], out: dir(n[0], n[1]) };
};
// along each side, the stretches of its window ribbons that have blades in front (2012 photo): the north end of the east
// side and the south end of its ground floor
const COVERED = { east: [[0.3, 8.5, 0], [0.3, 8.5, 1], [0.3, 8.5, 2], [40.0, LV - 0.3, 0]] };
// the glazed corner: on the west side from s = 0 (the south-west corner) to LV - vg, on the south side from s = LU - ug
const hallOn = { west: [0, LV - HALL.vg, LV - HALL.vt], south: [LU - HALL.ug, LU, LU - HALL.ut] };

// ---------------------------------------------------------------- the glass walls behind the screen
{
  const inner = offset(clockwise(Wp(rect(0, 0, LU, LV))), -D, true), order = ['north', 'east', 'south', 'west'];
  // the inner ring starts at the north-west corner too: each side runs from s = D to L - D of the screen's side
  const openings = [];
  let s0 = 0;
  for (const name of order) {
    const g = side(name), a = D + 0.05, b = g.L - D - 0.05, at0 = s => s0 + s - D;   // a distance on the screen's side -> on the ring
    const glass = name === 'north' ? 'znnGlassN' : 'znnGlass';
    const cov = COVERED[name] ?? [];
    RIBBONS.forEach(([y0, y1], r) => {
      // split the ribbon where blades cover it (dark behind them) and where the glazed corner takes the ground floor
      const cuts = cov.filter(c => c[2] === r).map(c => [Math.max(a, c[0]), Math.min(b, c[1]), 'znnDark']);
      let spans = [[a, b, glass]];
      if (r === 0 && hallOn[name]) {
        const [h0, h1] = name === 'west' ? [a, hallOn.west[1] - 0.5] : [hallOn.south[0] + 0.5, b];
        spans = name === 'west' ? [[h1, b, glass]] : [[a, h0, glass]];
      }
      for (const [c0, c1, mat] of cuts) spans = spans.flatMap(([x0, x1, mm]) => (c1 <= x0 || c0 >= x1 ? [[x0, x1, mm]] : [[x0, c0, mm], [c0, c1, mat], [c1, x1, mm]].filter(([p, q]) => q - p > 0.05)));
      for (const [x0, x1, mat] of spans) openings.push({ s0: at0(x0), s1: at0(x1), y0, y1, depth: 0.05, mat, side: 'znnPanel' });
    });
    for (const [y0, y1] of STRIPS) openings.push({ s0: at0(a), s1: at0(b), y0, y1, depth: 0.02, mat: 'znnDark', side: 'znnDark' });
    // the glazed corner: glass from the ground to the band over it, the doors on the west side
    if (name === 'west') {
      const h1 = hallOn.west[1] - 0.5, d0 = LV - DOOR[1], d1 = LV - DOOR[0];
      openings.push({ s0: at0(a), s1: at0(d0), y0: G + 0.02, y1: HALL.y, depth: 0.05, mat: 'znnHall', side: 'znnPanel' },
        { s0: at0(d0), s1: at0(d1), y0: G + 0.02, y1: HALL.y, depth: 0.12, mat: 'glassDoor', side: 'znnPanel' },
        { s0: at0(d1), s1: at0(h1), y0: G + 0.02, y1: HALL.y, depth: 0.05, mat: 'znnHall', side: 'znnPanel' });
    }
    if (name === 'south') openings.push({ s0: at0(hallOn.south[0] + 0.5), s1: at0(b), y0: G + 0.02, y1: HALL.y, depth: 0.05, mat: 'znnHall', side: 'znnPanel' });
    s0 += g.L - 2 * D;
  }
  m.wall(inner, FOOT, BANDS.at(-1)[0], 'znnPanel', { closed: true, openings });
  m.roof(clockwise(Wp(rect(0, 0, LU, LV))), ROOF, TOP - ROOF, { top: 'frm2Membrane', wall: 'znnPanel', cap: 'znnPanel', t: D });
  m.foot.push(clockwise(Wp(rect(0, 0, LU, LV))));
  // on the east side the screen's top is 1.3 m wide (laser; the "slope" of LoD2 along that side)
  const e0 = LU - 1.3;
  m.slab(Wp(rect(e0, D, LU - D, LV - D)), TOP, 'znnPanel');
  face([at(e0, LV - D, ROOF), at(e0, D, ROOF), at(e0, D, TOP), at(e0, LV - D, TOP)], 'znnPanel', [[0, ROOF], [LV - 2 * D, ROOF], [LV - 2 * D, TOP], [0, TOP]], dir(-1, 0));
}

// ---------------------------------------------------------------- the screen: white bands, blades
/** One band on one side from s0 to s1: its front, the shelves above and below it back to the glass, and its ends. */
function band(g, s0, s1, y0, y1) {
  const L = g.L, i0 = s0 < 1e-3 ? D : s0, i1 = s1 > L - 1e-3 ? L - D : s1;
  const Q = (s, d, y) => { const w = W(...g.pt(s, d)); return [w[0], y, w[1]]; };
  face([Q(s0, 0, y0), Q(s1, 0, y0), Q(s1, 0, y1), Q(s0, 0, y1)], 'znnPanel', [[s0, y0], [s1, y0], [s1, y1], [s0, y1]], g.out);
  if (y1 < TOP - 1e-3) face([Q(s0, 0, y1), Q(s1, 0, y1), Q(i1, D, y1), Q(i0, D, y1)], 'znnPanel', [[s0, 0], [s1, 0], [i1, D], [i0, D]], [0, 1, 0]);
  if (y0 > G) face([Q(s0, 0, y0), Q(s1, 0, y0), Q(i1, D, y0), Q(i0, D, y0)], 'znnPanel', [[s0, 0], [s1, 0], [i1, D], [i0, D]], [0, -1, 0]);
  const tw = dir(g.t[0], g.t[1]);
  if (s0 > 1e-3) face([Q(s0, 0, y0), Q(s0, D, y0), Q(s0, D, y1), Q(s0, 0, y1)], 'znnPanel', [[0, y0], [D, y0], [D, y1], [0, y1]], [-tw[0], 0, -tw[2]]);
  if (s1 < L - 1e-3) face([Q(s1, 0, y0), Q(s1, D, y0), Q(s1, D, y1), Q(s1, 0, y1)], 'znnPanel', [[0, y0], [D, y0], [D, y1], [0, y1]], tw);
}
for (const name of ['north', 'east', 'south', 'west']) {
  const g = side(name), h = hallOn[name];
  for (const [y0, y1] of BANDS) {
    if (y0 < G && h) {                         // the lowest band stops at the glazed corner's slanting edge
      if (name === 'west') band(g, h[1] + 0.3, g.L, y0, y1); else band(g, 0, h[0] - 0.3, y0, y1);
    } else band(g, 0, g.L, y0, y1);
  }
  // the slanting edge: a white strip from the ground up to the band over the glazed corner
  if (h) {
    const [sg, st] = name === 'west' ? [h[1], h[2]] : [h[0], h[2]], k = name === 'west' ? 1 : -1, Q = (s, y) => { const w = W(...g.pt(s, 0)); return [w[0], y, w[1]]; };
    face([Q(sg + 0.3 * k, G - 0.05), Q(sg - 0.3 * k, G - 0.05), Q(st - 0.3 * k, HALL.y), Q(st + 0.3 * k, HALL.y)], 'znnPanel', [[0, 0], [0.6, 0], [0.6, 2.9], [0, 2.9]], g.out);
    face([Q(sg + 0.3 * k, G - 0.05), Q(sg - 0.3 * k, G - 0.05), Q(st - 0.3 * k, HALL.y), Q(st + 0.3 * k, HALL.y)], 'znnPanel', [[0, 0], [0.6, 0], [0.6, 2.9], [0, 2.9]], [-g.out[0], 0, -g.out[2]]);
  }
  m.thin(() => {
    const Q = (s, d, y) => { const w = W(...g.pt(s, d)); return [w[0], y, w[1]]; }, B = 0.35;
    // thin white blades across the dark strips, with a dark backing B behind the screen's face (the strips read black from
    // every angle on the photos, not as a deep slot), and over the covered stretches of the window ribbons
    for (const [y0, y1, n] of STRIPS) {
      for (let k = 1; k <= n; k++) { const y = y0 + (y1 - y0) * k / (n + 1); m.beam(Q(0.05, 0.12, y), Q(g.L - 0.05, 0.12, y), 0.22, 0.05, 'whiteSteel', { ends: false }); }
      face([Q(B, B, y0), Q(g.L - B, B, y0), Q(g.L - B, B, y1), Q(B, B, y1)], 'znnDark', null, g.out);
    }
    for (const [c0, c1, r] of COVERED[name] ?? []) {
      const [y0, y1] = RIBBONS[r];
      for (let k = 1; k <= 4; k++) { const y = y0 + (y1 - y0) * k / 5; m.beam(Q(c0, 0.12, y), Q(c1, 0.12, y), 0.22, 0.05, 'whiteSteel'); }
    }
  });
}

// ---------------------------------------------------------------- the top storey: dark bronze sheet with fine joints
{
  const ring = clockwise(Wp(rect(2.8, 7.4, 23.45, 38.6)));   // laser
  m.wall(ring, ROOF, 21.45, 'znnRib', { closed: true });
  m.roof(ring, 21.15, 0.3, { top: 'frm2Membrane', wall: 'znnRib', cap: 'greySteel', t: 0.25 });
  m.foot.push(ring);
  m.thin(() => { for (const v of [23.0, 27.0]) { const c = W(11.75, v); m.column(c[0], c[1], 0.45, 21.15, 21.6, 'darkSteel', 10); } });
}

// ---------------------------------------------------------------- the ground: the yard north of it, the square at the corner
m.ground.push({ cls: 'asphalt', poly: Wp([[-5, -5], [4, -5], [4, -11], [26, -11], [26, 0], [-5, 0]]) });
m.ground.push({ cls: 'paving', poly: Wp(rect(-13, 30, 0, 33)) });
m.ground.push({ cls: 'redpaver', poly: Wp(rect(-13, 33, 0, LV)) });

export default m;
