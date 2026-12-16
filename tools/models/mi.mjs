import { RECHNER } from '../../src/world/rechner.js';
import { FLOOR } from '../../src/world/magistrale.js';
import { inscription } from './inscriptions.mjs';
// mi.mjs: the building of the faculties for mathematics and informatics (MI, BMBW Architekten, 1999-2002), modelled
// by hand. Form, sizes and sources: docs/buildings/mi.md. Heights are world metres (470 m above sea level = 0).
//
// Two wings of four storeys with five fingers each stand on both sides of the Magistrale, a glass hall that widens
// towards the east, where the elliptical lecture hall 1 stands in front of its gable. The library closes the west end.
// The south wing is turned 5.2 degrees against the north wing, so each wing is laid out in a frame of its own: u along
// the hall (about east), v across it (about south), in metres from O. The hall is a model of its own (`mi-hall`), so a
// later batch can open it up without touching the rest.
import { Model, DEG, clockwise, offset, walk } from './kit.mjs';

const FOOT = 2.2;                                      // walls start below the ground: light wells and a sunken court reach 2.7
const O = [0, 80];
const frame = deg => {
  const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
  return { deg, w: (u, v) => [O[0] + u * c - v * s, O[1] + u * s + v * c], l: (x, z) => [(x - O[0]) * c + (z - O[1]) * s, -(x - O[0]) * s + (z - O[1]) * c] };
};
const NF = frame(8.1), SF = frame(13.3);
const toW = (F, pts) => pts.map(([u, v]) => F.w(u, v));
/** A rectangle in a frame, clockwise on the map. */
const rect = (F, u0, v0, u1, v1) => toW(F, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
/** The south wing's hall face (v = 5.2 in its own frame) at a north-frame u: its north-frame v. */
const D = 5.2 * DEG, sLineV = uN => { const uS = (uN + 5.2 * Math.sin(D)) / Math.cos(D); return uS * Math.sin(D) + 5.2 * Math.cos(D); };
const uS = uN => (uN + 5.2 * Math.sin(D)) / Math.cos(D);

const m = new Model('mi', { replaces: ['DEBY_LOD2_5284425', 'DEBY_LOD2_108899865', 'DEBY_LOD2_108899866', 'DEBY_LOD2_108899862', 'DEBY_LOD2_108899867'] });
export const hall = new Model('mi-hall');

// ---------------------------------------------------------------- facades of the wings
// Storeys: ground floor 6.6, then 11.1, 14.75, 18.35; roof 22.1 behind a parapet to 22.5. Silver aluminium panels; on
// every storey a band of windows in pairs (two panes, then a white strip), 3.6 m a pair. Near the hall end of each
// finger a column of single windows and a glazed stair slot; at the tips a glazed stair on the east corner.
const ROOF = 22.1, TOP = 22.5, P = 3.6, STRIP = 0.5, DEPTH = 0.18;
const HALL_CEIL = 21.8;                                // the wings' hall sides are open below this (magistrale.mjs, CEIL)
const BANDS = [[7.15, 9.8, 'miBandTall'], [12.0, 13.5, 'miBand'], [15.65, 17.15, 'miBand'], [19.25, 20.75, 'miBand']];

/**
 * Openings of a closed ring of walls, edge by edge. spec[i] describes the edge from ring[i] to ring[i + 1]:
 *   { long: 'start' | 'end', n, wrap }  a finger's long side; the tip at its start or end; wrap: the tip stair turns this corner
 *   { tip: 'start' | 'end' }            a finger's tip; its stair glass at the start or the end (always the east corner)
 *   { court: n }                        a bar between two fingers, n pairs in the middle
 *   { front: true }                     the south wing's end beside the east entrance
 *   { open: [y0, y1] }                  no wall from y0 to y1: the hall's side, where the galleries and the office fronts
 *                                       of the Magistrale stand instead (magistrale.mjs)
 *   {}                                  no windows (inside the hall)
 * Returns the openings and the white strips that stand in the bands.
 */
function layout(ring, spec) {
  const openings = [], strips = [];
  let s = 0;
  const band = (s0, n, rows = BANDS) => {
    for (const [y0, y1, mat] of rows) {
      openings.push({ s0, s1: s0 + n * P, y0, y1, depth: DEPTH, mat, side: 'white' });
      for (let k = 0; k <= n; k++) { const c = s0 + k * P; strips.push({ s0: Math.max(s0, c - STRIP / 2), s1: Math.min(s0 + n * P, c + STRIP / 2), y0, y1 }); }
    }
  };
  const single = c => {
    for (const [y0, y1] of BANDS.slice(1)) openings.push({ s0: c - 0.55, s1: c + 0.55, y0, y1, depth: 0.15, mat: 'miBand', side: 'white' });
    openings.push({ s0: c - 0.55, s1: c + 0.55, y0: 6.6, y1: 9.1, depth: 0.15, mat: 'glassDoor', side: 'white' });
  };
  const stair = (s0, s1) => openings.push({ s0, s1, y0: 6.9, y1: 21.6, depth: 0.15, mat: 'miStair', side: 'white' });
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), e = spec[i] ?? {};
    const at = d => e.long === 'start' || e.tip === 'start' ? s + d : s + L - d;            // d: metres from the tip (or the east corner)
    const span = (d0, d1) => [Math.min(at(d0), at(d1)), Math.max(at(d0), at(d1))];
    if (e.long) {
      const n = e.n ?? Math.floor((L - 16.3) / P), b0 = 5, b1 = b0 + n * P;
      if (e.wrap) stair(...span(0.4, 1.9));
      band(span(b0, b1)[0], n);
      single(at(b1 + 4.7));
      stair(...span(b1 + 7.3, b1 + 9.3));
    } else if (e.tip) {
      stair(...span(0.4, 6.0));
      single(at(L - 3.2));
    } else if (e.court !== undefined) {
      band(s + (L - e.court * P) / 2, e.court);
    } else if (e.front) {
      band(s + 1.2, 4, BANDS.slice(1));
      openings.push({ s0: s + 1.2, s1: s + 9, y0: 6.6, y1: 10.4, depth: 0.3, mat: 'glassDoor', side: 'white' });
    } else if (e.bands) {
      band(s + (L - e.bands * P) / 2, e.bands);
    } else if (e.open) {
      openings.push({ s0: s, s1: s + L, y0: e.open[0], y1: e.open[1], depth: 0, mat: 'none' });
    }
    s += L;
  });
  return { openings, strips };
}

/** White strips standing in the window bands, a little in front of the glass. */
function whiteStrips(ring, strips) {
  const w = walk([...ring, ring[0]]), d = DEPTH - 0.04;
  for (const { s0, s1, y0, y1 } of strips) {
    const a = w.at(s0 + 1e-4), b = w.at(s1 - 1e-4), A = y => [a.x - a.nx * d, y, a.z - a.nz * d], B = y => [b.x - b.nx * d, y, b.z - b.nz * d];
    m.face([B(y0), A(y0), A(y1), B(y1)], 'white', [[s1 - s0, 0], [0, 0], [0, y1 - y0], [s1 - s0, y1 - y0]]);
  }
}

/** A wing: walls with their windows, the roof behind the parapet. */
function wing(ring, spec) {
  let { openings, strips } = layout(ring, spec);
  // The ground floor of 00.05.011 extends into the court between fingers
  // 4 and 5. Only remove the portions of facade *inside* that room.
  const corner = spec.findIndex(edge => edge.rechner);
  if (corner !== -1) {
    let edge = 0;
    for (let i = 0; i <= corner; i++) edge += Math.hypot(ring[i+1][0] - ring[i][0], ring[i+1][1] - ring[i][1]);
    const a = edge - (NFING[4] - RECHNER.west), b = edge + (NCOURT - RECHNER.back);
    const top = FLOOR + RECHNER.height;
    const clip = item => {
      if (item.s1 <= a || item.s0 >= b || item.y0 >= top || item.y1 <= FLOOR) return [item];
      const start = Math.max(a, item.s0), end = Math.min(b, item.s1);
      const pieces = [];
      if (item.s0 < a) pieces.push({ ...item, s1: a });
      if (item.s1 > b) pieces.push({ ...item, s0: b });
      if (item.y1 > top) pieces.push({ ...item, s0: start, s1: end, y0: top });
      if (item.y0 < FLOOR) pieces.push({ ...item, s0: start, s1: end, y1: FLOOR });
      return pieces;
    };
    strips = strips.flatMap(clip);
    openings = openings.flatMap(clip);
    openings.push({ s0: a, s1: b, y0: FLOOR, y1: top, depth: 0, mat: 'none' });
  }
  m.wall(ring, FOOT, TOP, 'miPanel', { closed: true, openings, v0: 7.45 });
  whiteStrips(ring, strips);
  m.roof(ring, ROOF, TOP - ROOF, { top: 'gravel', wall: 'miPanel', cap: 'miAlu', t: 0.4 });
  m.foot.push(ring);
}

/** Solar panels lying on a roof: one slab per field, in the frame's direction. */
const solar = (F, fields, y) => { for (const [u0, v0, u1, v1] of fields) m.slab(rect(F, u0, v0, u1, v1), y, 'solar', { along: F.deg * DEG }); };

// ---------------------------------------------------------------- the north wing
const NFING = [-104.1, -69.55, -35.05, -0.7, 33.85], NW = 12.95, NTIP = -69.65, NCOURT = -20.6, NHALL = -11.3, NPASS = -9.3, GW = -77.5, GE = 76.7;
{
  const pts = [], spec = [];
  NFING.forEach((u, i) => {
    const last = i === NFING.length - 1;
    pts.push([u, NTIP]); spec.push({ tip: 'end' });
    pts.push([u + NW, NTIP]); spec.push(last ? { long: 'start', wrap: true, n: 11 } : { long: 'start', wrap: true });
    if (!last) { pts.push([u + NW, NCOURT]); spec.push({ court: 5, rechner: i === 3 }); pts.push([NFING[i + 1], NCOURT]); spec.push({ long: 'end' }); }
  });
  pts.push([NFING[4] + NW, NHALL]); spec.push({ open: [FOOT, HALL_CEIL] });   // the hall side
  pts.push([GW, NHALL]); spec.push({});
  pts.push([GW, NPASS]); spec.push({ bands: 6 });                       // along the open passage beside the library
  pts.push([NFING[0], NPASS]); spec.push({ long: 'end', n: 12 });
  wing(toW(NF, pts), spec);
  // solar panels: two rows on every finger, broken twice; two rows on the strip on the bar
  for (const u of NFING) for (const [a, b] of [[NTIP + 1, -55.6], [-54.9, -38.6], [-37.9, NCOURT - 0.8]]) solar(NF, [[u + 1, a, u + 6.1, b], [u + 6.85, a, u + NW - 1, b]], ROOF + 0.3);
}

// ---------------------------------------------------------------- the south wing
const SFING = [-45.85, -13.9, 18.1, 50.1, 82.1], SW = 12.9, STIP = 56.8, SCOURT = 15.0, SHALL = 5.2;
const SEAST = SFING[4] + SW, SGABLE = uS(GE);
{
  const pts = [[SFING[0], SHALL], [SGABLE, SHALL], [SEAST, SHALL]], spec = [{ open: [FOOT, HALL_CEIL] }, { front: true }, { long: 'end', wrap: true, n: 9 }];
  for (let i = 4; i >= 0; i--) {
    const u = SFING[i];
    pts.push([u + SW, STIP]); spec.push({ tip: 'start' });
    pts.push([u, STIP]); spec.push(i ? { long: 'start' } : { long: 'start', n: 9 });
    if (i) { pts.push([u, SCOURT]); spec.push({ court: 4 }); pts.push([SFING[i - 1] + SW, SCOURT]); spec.push({ long: 'end', wrap: true }); }
  }
  wing(toW(SF, pts), spec);
  for (const u of SFING) for (const [a, b] of [[SCOURT + 0.5, 28.5], [29.2, 40.6], [41.3, STIP - 1]]) solar(SF, [[u + 1.4, a, u + 6.2, b], [u + 6.9, a, u + SW - 1, b]], ROOF + 0.3);
}

// ---------------------------------------------------------------- balconies on the bars between the fingers
// Slabs 1.4 to 1.5 m deep on the three upper storeys, with railings 1.05 m high.
function balconies(F, u0, u1, v0, v1, levels) {
  m.thin(() => {
    for (const y of levels) {
      const r = rect(F, u0, v0, u1, v1);
      m.block(r, y - 0.22, y, { side: 'miAlu', top: 'plate', bottom: 'white' });
      const a = F.w(u0, v1), b = F.w(u1, v1), up = (p, h) => [p[0], y + h, p[1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      m.face([up(b, 0), up(a, 0), up(a, 1.0), up(b, 1.0)], 'railGlass', [[L, 0], [0, 0], [0, 1], [L, 1]]);
      m.face([up(a, 0), up(b, 0), up(b, 1.0), up(a, 1.0)], 'railGlass', [[0, 0], [L, 0], [L, 1], [0, 1]]);
      m.beam(up(a, 1.03), up(b, 1.03), 0.06, 0.05, 'miAlu', { ends: false });
    }
  });
}
for (let i = 0; i < 4; i++) balconies(NF, NFING[i] + NW, NFING[i + 1], NCOURT, NCOURT - 1.4, [11.1, 14.75, 18.35]);
for (let i = 0; i < 4; i++) balconies(SF, SFING[i] + SW, SFING[i + 1], SCOURT, SCOURT + 1.5, i === 0 ? [14.75, 18.35] : [11.1, 14.75, 18.35]);

// ---------------------------------------------------------------- the storey on the bars: a long white box, its low hipped roof covered in solar panels
function strip(F, u0, u1, v0, v1, boxes, gaps) {
  const r = rect(F, u0, v0, u1, v1);
  m.wall(r, ROOF, 25.0, 'whitePanel', { closed: true, v0: ROOF });
  // hipped roof: eaves 0.35 m out at 25.05, ridge 25.35 along the middle
  const o = 0.35, e = rect(F, u0 - o, v0 - o, u1 + o, v1 + o), vc = (v0 + v1) / 2, h = (v1 - v0) / 2 + o, ridge = [F.w(u0 - o + h, vc), F.w(u1 + o - h, vc)];
  const Y = 25.05, R = 25.35, p = ([x, z], y) => [x, y, z], Ra = p(ridge[0], R), Rb = p(ridge[1], R), [nw, ne, se, sw] = e.map(q => p(q, Y));
  const uv = q => q.map(([x, , z]) => { const [u, v] = F.l(x, z); return [u, v]; }), roofFace = q => m.face(q, 'ribLight', uv(q));
  for (const q of [[nw, Ra, Rb, ne], [se, Rb, Ra, sw], [ne, Rb, se], [sw, Ra, nw]]) roofFace(q);
  m.slab(e, Y - 0.12, 'whitePanel', { down: true });
  m.wall(e, Y - 0.12, Y, 'whitePanel', { closed: true });
  // panels in two rows, broken at the gaps
  const cuts = [u0 + 1, ...gaps.flat(), u1 - 1];
  for (let i = 0; i + 1 < cuts.length; i += 2) for (const [a, b] of [[v0 + 0.3, vc - 0.9], [vc + 0.9, v1 - 0.3]]) {
    const q = rect(F, cuts[i], a, cuts[i + 1], b);
    m.slab(q, (x, z) => { const t = Math.abs(F.l(x, z)[1] - vc) / h; return R + 0.08 - (R - Y) * t; }, 'solar', { along: F.deg * DEG });
  }
  for (const [a0, b0, a1, b1, y] of boxes) m.block(rect(F, a0, b0, a1, b1), 24.6, y, { side: 'miAlu', top: 'greySteel' });
  m.foot.push(r);
}
strip(NF, -104.0, 46.7, -19.3, -11.8, [[2, -16.5, 9.5, -12.3, 29.2]], [[-89.6, -88.4], [-74.6, -73.4], [-59.6, -58.4], [-44.6, -43.4], [-29.6, -28.4], [-14.6, -13.4], [1, 10.5], [24.4, 25.6]]);
strip(SF, -45.7, 95.1, 6.3, 13.8, [[1, 7.2, 11, 9.6, 26.9], [14.5, 7.2, 18.8, 9.2, 26.9], [21.5, 7, 28.5, 11.5, 29.2]], [[-31.6, -30.4], [-16.6, -15.4], [0, 29.5], [43.4, 44.6], [58.4, 59.6], [73.4, 74.6]]);

// ---------------------------------------------------------------- low buildings in the south courtyards
{
  // between S1 and S2: one tall storey, roof 11.0
  const a = rect(SF, SFING[0] + SW + 0.03, SCOURT + 0.03, SFING[1] - 0.03, 22.5);      // a little in from the walls it stands against
  const w = walk([...a, a[0]]);
  m.wall(a, FOOT, 11.35, 'miPanel', { closed: true, v0: 7.45, openings: [{ s0: w.total - 7.5 - 17.5, s1: w.total - 7.5 - 1.5, y0: 7.1, y1: 9.9, depth: 0.18, mat: 'miBandTall', side: 'white' }] });
  m.roof(a, 11.0, 0.35, { top: 'gravel', wall: 'miPanel', cap: 'miAlu' });
  m.foot.push(a);
  // half-round glass rooms between S3 and S4 (standing in the sunken court) and between S4 and S5
  for (const [cu, r, low] of [[40.55, 6.2, 2.9], [72.55, 5.7, 5.4]]) {
    const arcPts = Array.from({ length: 17 }, (_, i) => SF.w(cu + r * Math.cos(Math.PI * i / 16), SCOURT + r * Math.sin(Math.PI * i / 16)));
    const ring = clockwise([...arcPts]), L = walk(arcPts).total;
    m.wall(arcPts, FOOT, 9.8, 'miAlu', { round: true, openings: [{ s0: 0.05, s1: L - 0.05, y0: low + 0.1, y1: 9.0, depth: 0.12, mat: 'miStair', side: 'miAlu' }] });
    m.slab(ring, 9.5, 'gravel');
    m.wall(offset(arcPts, -0.3), 9.5, 9.8, 'miAlu', { back: true, round: true });
    m.slab([...arcPts, ...offset(arcPts, -0.3).reverse()], 9.8, 'miAlu');
    m.foot.push(ring);
  }
}

// ---------------------------------------------------------------- the library (Teilbibliothek) at the west end
// Black glass panels with three bands of windows, silver panels on the west side; a white upper storey on the roof and
// a sunken glass roof beside it.
{
  const L = { w: -100.3, e: -62.0, n: -2.7, s: 30.0 }, ring = rect(NF, L.w, L.n, L.e, L.s), w = walk([...ring, ring[0]]);
  const rows = [[7.9, 9.0], [10.7, 11.8], [13.5, 14.6]], openings = [];
  const len = [L.e - L.w, L.s - L.n, L.e - L.w, L.s - L.n];
  let s = 0;
  len.slice(0, 3).forEach((l, i) => {
    const from = i === 0 ? 0.8 : 1.2, to = i === 0 ? L.e - GW + 0.8 : 1.2;   // the north side: only the part along the passage
    for (const [y0, y1] of rows) openings.push({ s0: s + from, s1: s + l - to, y0, y1, depth: 0.12, mat: 'miLibBand', side: 'miLib' });
    s += l;
  });
  m.wall(ring, FOOT, 16.7, 'miLib', { openings, v0: 6.6 });
  // the west side is an office strip in the silver panels of the wings, with three window bands (photo from the south-west)
  m.wall([ring[3], ring[0]], FOOT, 16.7, 'miPanel', { v0: 6.6, openings: rows.map(([y0, y1]) => ({ s0: 1.2, s1: len[3] - 1.2, y0: y0 - 0.3, y1, depth: 0.12, mat: 'miBand', side: 'white' })) });
  // roof with the sunken glass roof cut out
  const inner = offset(clockwise(ring), -0.35, true), well = rect(NF, -80.5, 5.5, -74.3, 23.3);
  m.slab(inner, 16.0, 'gravel', { holes: [well] });
  m.slab(clockwise(ring), 16.7, 'miAlu', { holes: [inner] });
  m.wall(inner, 16.0, 16.7, 'miLib', { closed: true, back: true });
  {
    const [a, b, c, d] = well.map(([x, z]) => [x, z]), y = (p, h) => [p[0], h, p[1]];
    m.face([y(a, 15.8), y(d, 15.8), y(c, 11.8), y(b, 11.8)], 'miRoofGlass', [[0, 0], [17.8, 0], [17.8, 7.4], [0, 7.4]]);   // slopes down to the east
    m.wall([b, c], 11.8, 16.0, 'miLib', { back: true });
    m.face([y(a, 16.0), y(a, 15.8), y(b, 11.8), y(b, 16.0)], 'miLib');
    m.face([y(c, 16.0), y(c, 11.8), y(d, 15.8), y(d, 16.0)], 'miLib');
  }
  // the white upper storey, an L on the roof
  const box = toW(NF, [[-88.5, -1], [-76.3, -1], [-76.3, 5.3], [-80.7, 5.3], [-80.7, 24.5], [-88.5, 24.5]]);
  m.wall(box, 16.0, 19.9, 'miPanel', { closed: true, v0: 16, openings: [{ s0: 0.6, s1: 11.6, y0: 17.0, y1: 18.6, depth: 0.12, mat: 'miBand', side: 'white' }] });
  m.roof(box, 19.5, 0.4, { top: 'gravel', wall: 'miPanel', cap: 'miAlu' });
  solar(NF, [[-88, 0, -81.2, 12.3], [-88, 13, -81.2, 23.8]], 19.75);
  solar(NF, [[-73.3, 1, -68.8, 29], [-68, 1, -63, 29], [-99.4, 24.8, -89.5, 29.2]], 16.3);
  for (const v of [5, 10.5, 16.5, 22]) m.box([...NF.w(-97, v).slice(0, 1), 16.55, NF.w(-97, v)[1]], [1.1, 1.1, 1.1], 'miAlu', NF.deg);
  m.foot.push(ring);
}

// ---------------------------------------------------------------- lecture hall 1: an elliptical drum clad in polished steel
// Its west part stands inside the hall; the hall's east gable stands on its roof.
const DRUM = { c: [84.65, -6.15], a: 12.46, b: 17.18, deg: 56.6 };
const drumPt = t => { const c = Math.cos(DRUM.deg * DEG), s = Math.sin(DRUM.deg * DEG), p = DRUM.a * Math.cos(t), q = DRUM.b * Math.sin(t); return [DRUM.c[0] + p * c - q * s, DRUM.c[1] + p * s + q * c]; };
/** Where the drum's edge crosses a line of constant u (north frame): [v north, v south]. */
const drumSpan = u => {
  const vs = [];
  for (let i = 0; i < 720; i++) { const a = drumPt(i / 720 * 2 * Math.PI), b = drumPt((i + 1) / 720 * 2 * Math.PI); if ((a[0] - u) * (b[0] - u) <= 0 && a[0] !== b[0]) vs.push(a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0])); }
  return [Math.min(...vs), Math.max(...vs)];
};
/** Where the drum's edge crosses a line of constant v: its western u. */
const drumWest = v => {
  let best = Infinity;
  for (let i = 0; i < 720; i++) { const a = drumPt(i / 720 * 2 * Math.PI), b = drumPt((i + 1) / 720 * 2 * Math.PI); if ((a[1] - v) * (b[1] - v) <= 0 && a[1] !== b[1]) best = Math.min(best, a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1])); }
  return best;
};
{
  const ring = clockwise(Array.from({ length: 72 }, (_, i) => NF.w(...drumPt(i / 72 * 2 * Math.PI))));
  m.wall(ring, FOOT, 12.9, 'miMirror', { closed: true, round: true, v0: 6.6 });
  m.wall(ring, 12.9, 13.5, 'miAlu', { closed: true, round: true });
  const inner = offset(ring, -0.6, true);
  m.slab(ring, 13.5, 'miAlu', { holes: [inner] });
  m.wall(inner, 12.9, 13.5, 'miAlu', { closed: true, round: true, back: true });
  m.slab(inner, 12.9, 'gravel');
  for (const [u, v] of [[86, -13], [93, -3]]) m.box([NF.w(u, v)[0], 13.15, NF.w(u, v)[1]], [1.2, 0.5, 1.2], 'white', NF.deg);
  m.foot.push(ring);
}

// ---------------------------------------------------------------- entrances: red porches, the east canopy
/**
 * A red porch. doors: [s0, s1] along its outline (clockwise from the north-west corner). open: doors one walks through
 * into the hall (batch 6), drawn without their glass, with the porch's inside: walls, a ceiling and a floor.
 */
function porch(F, u0, v0, u1, v1, doors, open = []) {
  const r = rect(F, u0, v0, u1, v1), door = mat => ([s0, s1]) => ({ s0, s1, y0: 6.6, y1: 9.0, depth: 0.2, mat, side: 'miAlu' });
  m.wall(r, FOOT, 9.9, 'miRed', { closed: true, v0: 6.6, openings: [...doors.map(door('glassDoor')), ...open.map(door('none'))] });
  m.slab(r, 9.9, 'bitumen');
  m.foot.push(r);
  if (!open.length) return;
  // inside, 20 cm in: the same doors on the shorter outline (each side 40 cm shorter, starting 20 cm later)
  const t = 0.2, lens = [u1 - u0, v1 - v0, u1 - u0, v1 - v0], inner = rect(F, u0 + t, v0 + t, u1 - t, v1 - t);
  const shift = s => { let k = 0, acc = 0; while (k < 3 && s > acc + lens[k]) acc += lens[k++]; return s - acc - t + lens.slice(0, k).reduce((a, l) => a + l - 2 * t, 0); };
  m.wall(inner, 6.55, 9.5, 'white', { closed: true, back: true, openings: open.map(([s0, s1]) => ({ s0: shift(s0), s1: shift(s1), y0: 6.6, y1: 9.0, depth: 0, mat: 'none' })) });
  m.slab(r, 9.5, 'white', { down: true });           // to the outside: every ray up from the porch meets a ceiling
  m.slab(inner, 6.57, 'magiFloor', { along: F.deg * DEG });
}
// north side, between the fifth finger and the drum; open into the hall (batch 6): its door and the same width of its
// south side, where it stands against the hall's leaning glass
porch(NF, 55.3, -17.7, 60.3, -12.5, [], [[1, 4], [11.2, 14.2]]);
porch(NF, -56.2, 1.3, -51.9, 5.0, [[4.3 + 3.7 + 0.8, 4.3 + 3.7 + 3.4]]);   // south side, west of the south wing
// the west gable, at the end of the passage; open into the hall as the north one: its west door and its east side
porch(NF, -81.0, -8.3, -75.8, -5.0, [], [[13.7 + 0.6, 13.7 + 2.7], [5.2 + 0.6, 5.2 + 2.7]]);
{
  // east entrance: a flat canopy between the gable, the drum and the south wing
  const v0 = 7.0, c = toW(NF, [[GE, v0], [85.5, v0], [85.5, sLineV(85.5)], [GE, sLineV(GE)]]);
  m.slab(c, 11.0, 'gravel');
  m.slab(c, 10.6, 'white', { down: true });
  m.wall(c, 10.6, 11.3, 'white', { closed: true });
}

// ---------------------------------------------------------------- lettering on the parapet of the fifth north finger
{
  const u = NFING[4] + NW - 0.6;
  inscription(m, 'parapet', (along, up, out) => {
    const [x,z] = NF.w(u + out, -25.6 - along);
    return [x, TOP + 0.05 + up, z];
  }, 'white', 0.105);
  const [rx,rz] = NF.w(u + .055,-32.8);
  m.thin(() => m.box([rx,TOP + .034,rz],[.14,.078,14.48],'greySteel',NF.deg));
  m.thin(() => m.box([NF.w(u, -24.4)[0], TOP + 0.45, NF.w(u, -24.4)[1]], [0.12, 0.8, 1.5], 'blue', NF.deg));
}

// ---------------------------------------------------------------- the Magistrale (model mi-hall)
// A glass roof that rises 8 degrees towards the south, from the north wing's parapet to the south wing's storey on the
// bars; glass gables at both ends; glass walls that lean outwards at the foot where the hall is free on its sides.
// Batch 6 opened it (the inside: magistrale.mjs): seen from outside the glass is as before; from inside every pane has a
// clear face one looks out through (one-way, so the outside look and its cost stay as they were), the roof's underside
// too, which also tells the player's collision that the hall is not indoors. The glass casts no shadow: the sun comes in.
hall.noShadow = true;
{
  const h = hall, roofY = v => 22.75 + 0.142 * (v + 10), N = -10.9, yAt = (x, z) => roofY(NF.l(x, z)[1]);
  /**
   * A glass wall as before, and its clear inside (doors stay open in it), 3 cm in. Where the wall leans over the floor
   * its outside faces up from below, so the inside must be solid: the player's collision takes the first face straight
   * above for a roof's back (indoors) otherwise.
   */
  const glass = (path, y0, y1, o) => {
    h.wall(path, y0, y1, 'miHallGlass', o);
    const inside = () => h.wall(offset(path, -0.03), y0, y1, 'railGlass', { ...o, back: true, openings: (o.openings ?? []).filter(q => q.mat === 'none').map(q => ({ ...q, depth: 0 })) });
    o.lean ? inside() : h.thin(inside);
  };
  const corner = [[GW, N], [GE, N], [GE, sLineV(GE)], [GW, sLineV(GW)]], roof = toW(NF, corner);
  h.slab(roof, yAt, 'miRoofGlass', { along: NF.deg * DEG });
  h.slab(roof, (x, z) => yAt(x, z) - 0.15, 'railGlass', { down: true });
  h.wall(roof, (x, z) => yAt(x, z) - 0.15, yAt, 'miAlu', { closed: true });
  // main rafters across the roof every 5.2 m
  h.thin(() => {
    for (let u = GW + 2.6; u < GE; u += 5.2) {
      const a = NF.w(u, N + 0.1), b = NF.w(u, sLineV(u) - 0.1);
      h.beam([a[0], roofY(N + 0.1) + 0.05, a[1]], [b[0], roofY(sLineV(u) - 0.1) + 0.05, b[1]], 0.14, 0.1, 'miAlu', { ends: false });
    }
  });
  // the south edge stands above the bar's roof: a band of glass down to it
  glass([SF.w(SGABLE, SHALL), SF.w(SFING[0], SHALL)], 22.3, (x, z) => yAt(x, z) - 0.05, { v0: 22.3 });
  // north wall between the fifth finger and the drum: leans 1.7 m outwards at the foot
  const lean = -1.7 / 16.0, nWest = drumWest(-12.6 + lean * -6.9);
  // the north porch (open since batch 6) stands against it: a doorway at u 56.3 to 59.3
  const pDoor = { s0: 56.3 - (NFING[4] + NW), s1: 59.3 - (NFING[4] + NW), y0: 6.6, y1: 9.0, depth: 0.3, mat: 'none', side: 'miAlu' };
  glass(toW(NF, [[NFING[4] + NW, -12.6], [nWest, -12.6]]), 6.6, roofY(N), { lean, v0: 6.6, openings: [pDoor] });
  glass(toW(NF, [[nWest, -12.6 - lean * 6.9], [GE, -12.6 - lean * 6.9]]), 13.5, roofY(N), { lean, v0: 6.6 });
  h.wall(toW(NF, [[NFING[4] + NW, -12.6], [nWest, -12.6]]), FOOT, 6.6, 'darkSteel');
  // east gable: on the drum's roof, then down to the ground under the canopy, where the doors are
  const [, dS] = drumSpan(GE), nTop = v => 13.5 + (v - (-12.6 - lean * 6.9)) / (-lean * 9.1) * 9.1;
  const gTop = (x, z) => { const v = NF.l(x, z)[1]; return v < N ? Math.min(nTop(v), roofY(N)) : roofY(v); };
  glass(toW(NF, [[GE, -12.6 - lean * 6.9], [GE, N], [GE, dS]]), 13.5, gTop, { v0: 6.6 });
  const sv = sLineV(GE), mid = (sv - dS) / 2;
  // the doors under the canopy: glass, with a doorway of 2.4 m in the middle open since batch 6
  const band = (s0, s1, mat) => ({ s0, s1, y0: 6.6, y1: 9.4, depth: 0.15, mat, side: 'miAlu' });
  glass(toW(NF, [[GE, dS], [GE, sv]]), FOOT, gTop, { v0: 6.6, openings: [band(0.4, mid - 1.2, 'glassDoor'), { ...band(mid - 1.2, mid + 1.2, 'none'), y1: 9.0 }, band(mid + 1.2, sv - dS - 0.4, 'glassDoor')] });
  // west part of the south side, beyond the south wing: leans 1.8 m outwards over 12 m; over the library from its roof
  const sl = -0.148, sTop = (x, z) => roofY(NF.l(x, z)[1] - (-sl) * 17) - 0.05;
  const base = (uN, y) => SF.w(uS(uN), SHALL - sl * (roofY(sLineV(uN)) - y));
  glass([base(SFING[0] * Math.cos(D) - 0.47, 6.6), base(-62.0, 6.6)], 6.6, sTop, { lean: sl, v0: 6.6 });
  glass([base(-62.0, 16.0), base(GW, 16.0)], 16.0, (x, z) => roofY(NF.l(x, z)[1] - (-sl) * 8) - 0.05, { lean: sl, v0: 6.6 });
  // west gable: over the library, across the end of the passage, over the step of the north wing
  const wS = NF.l(...base(GW, 16.0))[1], wE = sLineV(GW), wTop = (x, z) => { const v = NF.l(x, z)[1]; return v > wE ? 16 + (wS - v) / (wS - wE) * (roofY(wE) - 16) : roofY(v); };
  glass(toW(NF, [[GW, wS], [GW, wE], [GW, -2.7]]), 16.0, wTop, { v0: 6.6 });
  // the west porch (open since batch 6) stands across it: a doorway at v -5.6 to -7.7
  glass(toW(NF, [[GW, -2.7], [GW, NPASS]]), FOOT, yAt, { v0: 6.6, openings: [{ s0: 2.9, s1: 5.0, y0: 6.6, y1: 9.0, depth: 0, mat: 'none' }] });
  glass(toW(NF, [[GW, NPASS], [GW, N]]), TOP, yAt, { v0: 6.6 });
  m.foot.push([...toW(NF, [[GW, NHALL], [NFING[4] + NW, NHALL], [NFING[4] + NW, -12.6], [GE, -12.6], [GE, sv]]), SF.w(SFING[0], SHALL), base(-62.0, 6.6), NF.w(GW, wS)]);
}

// ---------------------------------------------------------------- the paved square in front of the east end
// Grey granite setts with light bands of slabs that run along the hall, about 9 m apart (aerial photo 2025, drone
// photos 2016).
// The grove of small trees north of it, the lawn along the fifth finger and the trees to the east keep their ground.
{
  const areas = [[101, -45, 123, 104], [57, 52, 101, 104]];
  for (const [x0, z0, x1, z1] of areas) m.ground.push({ cls: 'darksett', poly: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] });
  for (let v = -150; v <= 30; v += 9) for (const [x0, z0, x1, z1] of areas) {
    // the band's line u -> NF.w(u, v), clipped to the rectangle
    let lo = -Infinity, hi = Infinity;
    const [ax, az] = NF.w(0, v), [bx, bz] = NF.w(1, v), dx = bx - ax, dz = bz - az;
    for (const [p, d, a, b] of [[ax, dx, x0, x1], [az, dz, z0, z1]]) { const t0 = (a - p) / d, t1 = (b - p) / d; lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1)); }
    if (hi - lo < 2) continue;
    m.ground.push({ cls: 'slab', poly: toW(NF, [[lo + 0.3, v - 0.5], [hi - 0.3, v - 0.5], [hi - 0.3, v + 0.5], [lo + 0.3, v + 0.5]]) });
  }
}

export default m;
