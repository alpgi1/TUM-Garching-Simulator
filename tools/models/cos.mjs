// cos.mjs: the Center for Organoid Systems (COS), Boltzmannstraße 12 (timber-hybrid modular research building, opened
// October 2026), modelled by hand. Form, sizes and sources: docs/buildings/cos.md. Heights are world metres (470 m above
// sea level = 0).
//
// A box of four storeys clad in upright larch boards and battens, ringed by anthracite bands at every floor (a deep one over
// the ground floor), with a technical storey of silver standing-seam sheet on top. The larch does not stop at a level line:
// its top edge is one inclined plane, highest at the north-west corner (where only a sliver of the silver shows) and lowest
// at the south-east corner, where it is the parapet of a roof terrace. The top storey is a C open to the east round a
// light court; east of it the terrace, and in the north-east the building steps back twice. Laid out in a frame turned
// like the campus grid: origin at the north-west corner, u along the north face (bearing 98.1 degrees, about east), v at
// right angles (about south), in metres.
import { Model, DEG } from './kit.mjs';

const m = new Model('cos', { replaces: ['DEBY_LOD2_108698313', 'DEBY_LOD2_108899870'] });

const A = 8.13 * DEG, C = Math.cos(A), S = Math.sin(A);
const w = (u, v) => [362.4 + u * C - v * S, -532.3 + u * S + v * C];
const P = (u, y, v) => { const [x, z] = w(u, v); return [x, y, z]; };
const local = (x, z) => [(x - 362.4) * C + (z + 532.3) * S, -(x - 362.4) * S + (z + 532.3) * C];
const rect = (u0, v0, u1, v1) => [w(u0, v0), w(u1, v0), w(u1, v1), w(u0, v1)];        // clockwise on the map

const U = 29.0, V = 39.2;                         // the box (LoD2 and the 2025 aerial photo)
const FOOT = -0.3, SILL = 3.35;                   // walls start below the ground (3.2-4.2); doors reach down into it
const THICK = [8.4, 9.1];                         // the deep band over the ground floor
const BANDS = [[11.0, 11.13], [15.0, 15.15], [18.85, 18.97]];
const TOP = 24.5, ROOF = 23.8;                    // the silver storey: coping (photos) and roof (LoD2)
const TERRACE = 18.9, COURT = 15.1, STEP2 = 15.1, STEP1 = 11.1;
// the top of the larch: a plane, 21.85 at the south-west corner, 23.4 at the north-west, 20.3 at the south-east (photos)
const copeUV = (u, v) => 23.4 - 0.0535 * u - 0.0395 * v;
const cope = (x, z) => copeUV(...local(x, z));

// window rows (sill, head) on the long faces, and the taller narrow windows of the short faces (photos)
const GF = [4.45, 6.5], R1 = [9.1, 10.7], R2 = [13.1, 14.5], R3 = [16.1, 18.35];
const N1 = [9.2, 10.8], N2 = [12.3, 14.8], N3 = [16.1, 18.7];
const PITCH = 3.8, FIRST = 1.0, WIN = 2.2;         // ten bays on the long faces

/** A wall from frame point a to b (outside to the left of a -> b on the map). */
const wallF = (a, b, y0, y1, mat, openings = [], o = {}) => m.wall([w(...a), w(...b)], y0, y1, mat, { openings, ...o });
/** A larch wall: the ground floor's boards, warmer and more orange, below the deep band; paler natural larch with grey
 * streaks above it (photo 5132_0). Openings go to the part they lie in. */
const larch = (a, b, y0, y1, openings = []) => {
  wallF(a, b, y0, THICK[0], 'cosLarchLow', openings.filter(o => o.y1 <= THICK[0]));
  wallF(a, b, THICK[0], y1, 'cosLarch', openings.filter(o => o.y0 >= THICK[0]));
};
/** Openings: one per column [s0, s1] and row [y0, y1]. */
const win = (cols, rows, mat = 'cosWindow', depth = 0.2) => cols.flatMap(([s0, s1]) => rows.map(([y0, y1]) => ({ s0, s1, y0, y1, depth, mat, side: 'darkSteel' })));
/** The bay columns of a long face, as [s0, s1] from its start, kept within [lo, hi] (distance from where the columns begin). */
const bays = (lo, hi, from = 0, flip = false, len = V) => Array.from({ length: 10 }, (_, k) => FIRST + k * PITCH).filter(s => s >= lo && s + WIN <= hi)
  .map(s => (flip ? [len - s - WIN - from, len - s - from] : [s - from, s + WIN - from]));
const outward = (a, b) => { const du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv); return { t: [du / L, dv / L], n: [dv / L, -du / L], L }; };
/** A band along a -> b standing d proud of the wall, ext longer at both ends so that bands meet round corners. */
function band(a, b, y0, y1, d, mat = 'darkSteel', ext = d) {
  const { t, n } = outward(a, b), p = [a[0] - t[0] * ext, a[1] - t[1] * ext], q = [b[0] + t[0] * ext, b[1] + t[1] * ext];
  m.block([p, q, [q[0] + n[0] * d, q[1] + n[1] * d], [p[0] + n[0] * d, p[1] + n[1] * d]].map(c => w(...c)), y0, y1, { side: mat, top: mat, bottom: mat });
}
/** A flat upright strip on the face of a -> b, s0..s1 along it, d in front (joints, louvres, doors laid on a wall). */
function strip(a, b, s0, s1, y0, y1, mat, d = 0.02) {
  const { t, n } = outward(a, b), q = s => [a[0] + t[0] * s + n[0] * d, a[1] + t[1] * s + n[1] * d];
  const [p0, p1] = [w(...q(s0)), w(...q(s1))];
  m.face([[p1[0], y0, p1[1]], [p0[0], y0, p0[1]], [p0[0], y1, p0[1]], [p1[0], y1, p1[1]]], mat, [[s1 - s0, 0], [0, 0], [0, y1 - y0], [s1 - s0, y1 - y0]]);
}
/** A parapet's inside and its cap along a -> b (frame), from the roof at y0 up to y1 (number or function of x, z), t thick. */
function parapet(a, b, y0, y1, t = 0.3, cap = 'darkSteel', side = 'cosLarch') {
  const { n } = outward(a, b), ia = [a[0] - n[0] * t, a[1] - n[1] * t], ib = [b[0] - n[0] * t, b[1] - n[1] * t];
  m.wall([w(...ib), w(...ia)], y0, y1, side);                                  // the inside, seen from the roof
  const f = typeof y1 === 'function' ? y1 : () => y1;
  m.slab([w(...a), w(...b), w(...ib), w(...ia)], (x, z) => f(x, z) + 0.04, cap);
}

// ---------------------------------------------------------------- the larch box: walls, windows, bands
// West face (from the south-west corner north): ten bays of windows of three panes on every floor, the windows hanging just
// under the bands (photos 5132_0, P1080711).
{
  const a = [0, V], b = [0, 0], cols = bays(0, V);
  larch(a, b, FOOT, cope, win(cols, [GF, R1, R2, R3]));
  m.foot.push(rect(0, 0, U, V));
}
// South face (from the south-east corner west): two narrow windows a floor at u 12.35 and 20.95; on the ground floor three
// glazed doors, the double main entrance the widest, and a dark service door (photos 5132_0, P1080709).
const SOUTH = [[U, V], [0, V]];
{
  const s = u => U - u, cols = [[s(13.0), s(11.7)], [s(21.6), s(20.3)]];
  const doors = [[2.4, 3.7, 'glassDoor'], [5.5, 8.85, 'glassDoor'], [11.8, 13.15, 'glassDoor'], [15.35, 16.2, 'darkSteel']]
    .map(([u0, u1, mat]) => ({ s0: s(u1), s1: s(u0), y0: SILL, y1: u1 - u0 > 3 ? 6.8 : 6.7, depth: 0.25, mat, side: 'darkSteel' }));
  larch(...SOUTH, FOOT, cope, [...win(cols, [N1, N2, N3]), ...doors, ...win([[s(24.8), s(23.4)]], [GF])]);
}
// North face: no photo. As the south face: two narrow windows a floor; on the ground floor windows and a service door. The
// east end steps down with the east face.
{
  const cols = [[11.7, 13.0], [20.3, 21.6]];
  larch([0, 0], [25.96, 0], FOOT, cope, [...win(cols, [N1, N2, N3]), ...win([[4.0, 5.4], [11.7, 13.0]], [GF]),
    { s0: 21.6, s1: 23.8, y0: SILL, y1: 6.4, depth: 0.25, mat: 'glassDoor', side: 'darkSteel' }]);
  larch([25.96, 0], [27.48, 0], FOOT, STEP2 + 1.1);
  larch([27.48, 0], [U, 0], FOOT, STEP1 + 1.1);
}
// East face: no photo. In the south half all four floors to the terrace's parapet; in the north half the ground floor and
// floor 01 only, floors 02 and 03 stepping back 1.5 m each (LoD2 roofs 11.1 and 15.1). The same ten bays as the west face.
{
  const north = bays(0, 19.4, 0), south = bays(19.4, V, 19.4);
  larch([U, 0], [U, 19.4], FOOT, STEP1 + 1.1, win(north, [GF, R1]));
  larch([U, 19.4], [U, V], FOOT, cope, [...win(south, [GF, R1, R2, R3]).filter(o => !(o.y0 === GF[0] && o.s0 > 7 && o.s0 < 9)),
    { s0: 7.0, s1: 9.6, y0: SILL, y1: 6.6, depth: 0.25, mat: 'glassDoor', side: 'darkSteel' }]);
  wallF([27.48, 0], [27.48, 19.4], STEP1, STEP2 + 1.1, 'cosLarch', win(north, [R2]));
  wallF([25.96, 0], [25.96, 19.4], STEP2, TERRACE + 1.1, 'cosLarch', win(north, [R3]));
  // the ends of the steps, facing north, up to the terrace's parapet
  wallF([25.96, 19.4], [27.48, 19.4], STEP2, cope, 'cosLarch');
  wallF([27.48, 19.4], [U, 19.4], STEP1, cope, 'cosLarch');
  m.slab([w(25.96, 0), w(27.48, 0), w(27.48, 19.4), w(25.96, 19.4)], STEP2, 'gravel');
  m.slab([w(27.48, 0), w(U, 0), w(U, 19.4), w(27.48, 19.4)], STEP1, 'gravel');
  parapet([27.48, 0], [27.48, 19.4], STEP1, STEP1 + 1.1, 0.25);           // the steps' edges (thin parapets, dark caps)
  parapet([U, 0], [U, 19.4], STEP1, STEP1 + 1.1, 0.25);
  parapet([25.96, 0], [25.96, 19.4], STEP2, STEP2 + 1.1, 0.25);
  parapet([25.96, 0], [27.48, 0], STEP2, STEP2 + 1.1, 0.25);
  parapet([27.48, 0], [U, 0], STEP1, STEP1 + 1.1, 0.25);
}

// The bands: the deep one over the ground floor all round, the thin ones wherever the floor meets the outside
m.thin(() => {
  const ring = [[0, V], [0, 0], [U, 0], [U, V]];
  for (let i = 0; i < 4; i++) band(ring[i], ring[(i + 1) % 4], THICK[0], THICK[1], 0.22);
  // floor 01's band runs round the whole box; floor 02's and floor 03's step back with the east face
  for (let i = 0; i < 4; i++) band(ring[i], ring[(i + 1) % 4], ...BANDS[0], 0.07);
  for (const [y0, y1, ue] of [[...BANDS[1], 27.48], [...BANDS[2], 25.96]]) {
    band([0, V], [0, 0], y0, y1, 0.07); band([0, 0], [ue, 0], y0, y1, 0.07); band([ue, 0], [ue, 19.4], y0, y1, 0.07);
    band([ue, 19.4], [U, 19.4], y0, y1, 0.07); band([U, 19.4], [U, V], y0, y1, 0.07); band([U, V], [0, V], y0, y1, 0.07);
  }
  band([27.48, 0], [27.48, 19.4], ...BANDS[1], 0.07);
  // dark joints between the ground floor's boards, one a bay (west, east) and as in the photo on the south face
  for (const s of bays(0, V).map(c => c[1] + 0.35)) { strip([0, V], [0, 0], s, s + 0.07, FOOT, THICK[0], 'darkSteel'); strip([U, 0], [U, V], s, s + 0.07, FOOT, THICK[0], 'darkSteel'); }
  for (const u of [0.8, 5.0, 9.4, 14.1, 18.6, 23.0, 27.0]) { strip(...SOUTH, U - u, U - u + 0.07, FOOT, THICK[0], 'darkSteel'); strip([0, 0], [U, 0], u, u + 0.07, FOOT, THICK[0], 'darkSteel'); }
});
// dark posts at the ground floor's corners (photos: the south-west one)
for (const [u, v] of [[0, 0], [U, 0], [U, V], [0, V]]) {
  const du = u ? -0.55 : 0.55, dv = v ? -0.55 : 0.55, o = 0.03, us = [u - Math.sign(du) * o, u + du].sort((p, q) => p - q), vs = [v - Math.sign(dv) * o, v + dv].sort((p, q) => p - q);
  m.block(rect(us[0], vs[0], us[1], vs[1]), FOOT, THICK[0], { side: 'darkSteel', top: 'darkSteel' });
}

// ---------------------------------------------------------------- the silver storey, the court and the terrace
// The top storey (roof 23.8 in LoD2, coping 24.5 from the photos): a C over the west, north and south, open to the east round the
// court (floor 15.1). Silver standing seams above the larch's inclined edge on the outer faces, and from the terrace up on
// the inner ones.
const TOPC = [[0, 0], [20.11, 0], [20.11, 12.45], [12.0, 12.45], [12.0, 26.8], [20.05, 26.8], [20.05, V], [0, V]];
{
  wallF([0, V], [0, 0], cope, TOP, 'physics2Roof');
  wallF([0, 0], [20.11, 0], cope, TOP, 'physics2Roof');
  // the louvre near the south-west corner (photos), set in the seams
  wallF([20.05, V], [0, V], cope, TOP, 'physics2Roof', [{ s0: 20.05 - 4.4, s1: 20.05 - 2.45, y0: 22.3, y1: 23.5, depth: 0.08, mat: 'physicsLouvre', side: 'darkSteel' }]);
  // facing the terrace: a door out onto it and a louvre on each wing
  wallF([20.11, 0], [20.11, 12.45], TERRACE, TOP, 'physics2Roof', [{ s0: 3.0, s1: 4.2, y0: TERRACE, y1: 21.2, depth: 0.15, mat: 'darkSteel', side: 'darkSteel' },
    { s0: 6.5, s1: 9.5, y0: 20.6, y1: 22.6, depth: 0.08, mat: 'physicsLouvre', side: 'darkSteel' }]);
  wallF([20.05, 26.8], [20.05, V], TERRACE, TOP, 'physics2Roof', [{ s0: 4.0, s1: 7.0, y0: 20.6, y1: 22.6, depth: 0.08, mat: 'physicsLouvre', side: 'darkSteel' }]);
  // the court: larch with windows on floor 03 below the silver; the east side is floor 03 only, under the terrace's railing
  const cw = (a, b) => { const L = outward(a, b).L, n = Math.floor((L - 2 + 1.25) / 3.4), s0 = (L - (n - 1) * 3.4 - 2.15) / 2;
    return win(Array.from({ length: n }, (_, k) => [s0 + k * 3.4, s0 + k * 3.4 + 2.15]), [R3]); };
  for (const [a, b] of [[[20.11, 12.45], [12.0, 12.45]], [[12.0, 12.45], [12.0, 26.8]], [[12.0, 26.8], [20.05, 26.8]]]) {
    wallF(a, b, COURT, TERRACE, 'cosLarch', cw(a, b));
    wallF(a, b, TERRACE, TOP, 'physics2Roof');
  }
  wallF([20.05, 26.8], [20.11, 12.45], COURT, TERRACE + 1.1, 'cosLarch', cw([20.05, 26.8], [20.11, 12.45]));
  m.slab(rect(12.0, 12.45, 20.08, 26.8), COURT, 'gravel');
  m.roof(TOPC.map(p => w(...p)), ROOF, TOP - ROOF, { top: 'frm2Membrane', wall: 'physics2Roof', cap: 'greySteel', t: 0.3 });
}
// the terrace over floor 03, east of the silver storey; its parapets are the larch walls up to the inclined edge
{
  const TER = [[20.11, 0], [25.96, 0], [25.96, 19.4], [U, 19.4], [U, V], [20.05, V], [20.05, 26.8], [20.11, 12.45]];
  m.slab(TER.map(p => w(...p)), TERRACE, 'frm2Membrane');
}
m.thin(() => {
  parapet([U, V], [20.05, V], TERRACE, cope);
  parapet([U, 19.4], [U, V], TERRACE, cope);
  parapet([25.96, 19.4], [U, 19.4], TERRACE, cope);
  parapet([20.11, 0], [25.96, 0], TERRACE, cope);
  parapet([25.96, 0], [25.96, 19.4], TERRACE, TERRACE + 1.1, 0.25);
  parapet([20.05, 26.8], [20.11, 12.45], TERRACE, TERRACE + 1.1, 0.25);
  // the parapet's railing (photo 5132_0) along the south and east, and a dark flashing on the larch's edge under the silver
  const rail = (a, b) => { const [p, q] = [P(a[0], 0, a[1]), P(b[0], 0, b[1])];
    const ya = cope(p[0], p[2]) + 1.0, yb = cope(q[0], q[2]) + 1.0, n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / 2));
    m.beam([p[0], ya, p[2]], [q[0], yb, q[2]], 0.05, 0.05, 'greySteel');
    for (let k = 0; k <= n; k++) { const f = k / n, x = p[0] + (q[0] - p[0]) * f, z = p[2] + (q[2] - p[2]) * f; m.beam([x, cope(x, z) + 0.04, z], [x, cope(x, z) + 1.0, z], 0.04, 0.04, 'greySteel', { ends: false }); } };
  rail([U - 0.15, V - 0.15], [20.2, V - 0.15]); rail([U - 0.15, 19.6], [U - 0.15, V - 0.15]);
  for (const [a, b] of [[[0, V], [0, 0]], [[0, 0], [20.11, 0]], [[20.05, V], [0, V]]]) {
    const [p, q] = [P(a[0], 0, a[1]), P(b[0], 0, b[1])], { n } = outward(a, b), o = 0.03, N = [n[0] * C - n[1] * S, n[0] * S + n[1] * C];
    m.beam([p[0] + N[0] * o, cope(p[0], p[2]), p[2] + N[1] * o], [q[0] + N[0] * o, cope(q[0], q[2]), q[2] + N[1] * o], 0.06, 0.07, 'darkSteel');
  }
  // on the roof: an exhaust hood near the south-west corner (photos P1080709 and P1080711: top about 26), two vents near the
  // silver's east end (P1080709), lightning rods
  m.block(rect(5.5, 35.6, 6.9, 37.4), ROOF, 25.6, { side: 'greySteel', top: 'greySteel' });
  m.block(rect(5.3, 35.4, 7.1, 37.6), 25.8, 26.0, { side: 'greySteel', top: 'greySteel', bottom: 'greySteel' });
  for (const [u, v] of [[5.7, 35.8], [6.7, 35.8], [5.7, 37.2], [6.7, 37.2]]) m.beam(P(u, 25.6, v), P(u, 25.8, v), 0.08, 0.08, 'greySteel', { ends: false });
  for (const [u, v] of [[18.4, 37.4], [19.3, 36.2], [10.5, 5.0], [15.5, 8.0]]) m.block(rect(u - 0.4, v - 0.35, u + 0.4, v + 0.35), ROOF, ROOF + 1.3, { side: 'greySteel', top: 'darkSteel' });
  for (const [u, v] of [[0.3, 38.9], [0.3, 30.0], [0.3, 21.0], [0.3, 12.0], [0.3, 3.0], [0.3, 0.3], [10.0, 0.3], [19.8, 0.3], [10.0, 38.9], [19.7, 38.9]])
    m.beam(P(u, TOP, v), P(u, TOP + 2.6, v), 0.03, 0.03, 'greySteel', { ends: false });
});

// ---------------------------------------------------------------- the annex and the tank
// A low larch box 2.6-3.5 m in front of the south face (LoD2 108899870: 8 x 4.7 m, 3 m), with a dark fascia and a door
// in its south face; a white upright tank (liquid nitrogen) behind its east end (photo 5132_0, 2026).
{
  const box = [[10.65, 42.9], [18.75, 42.9], [18.75, 47.6], [10.65, 47.6]], ring = box.map(p => w(...p));
  wallF(box[0], box[1], FOOT, 6.85, 'cosLarchLow');
  wallF(box[1], box[2], FOOT, 6.85, 'cosLarchLow');
  wallF(box[2], box[3], FOOT, 6.85, 'cosLarchLow', [{ s0: 1.0, s1: 2.1, y0: 3.85, y1: 6.0, depth: 0.1, mat: 'cosLarchLow', side: 'darkSteel' }]);
  wallF(box[3], box[0], FOOT, 6.85, 'cosLarchLow');
  m.roof(ring, 6.55, 0.3, { top: 'bitumen', wall: 'darkSteel', cap: 'darkSteel', t: 0.15 });
  m.thin(() => { const r = box.map(p => p); for (let i = 0; i < 4; i++) band(r[i], r[(i + 1) % 4], 6.4, 6.85, 0.05, 'darkSteel'); });
  m.foot.push(ring);
  const [tx, tz] = w(21.0, 46.3);                     // a metre clear of the annex
  m.column(tx, tz, 1.2, 3.6, 8.2, 'whiteSteel', 16);
  m.thin(() => m.tube([tx, 8.2, tz], [tx, 8.75, tz], 1.2, 'whiteSteel', 16, { caps: true, r1: 0.45 }));
}
// The blue TUM sign stele at the car park ("5132 Boltzmannstraße 12, Center for Organoid Systems and Tissue Engineering"),
// about 0.85 m wide and 2.55 m tall on a low concrete plinth, facing the street (photo 5132_0, solved camera)
m.box([347.16, 3.95, -488.22], [0.4, 0.3, 1.05], 'concrete', 8.13);
m.box([347.16, 5.2, -488.22], [0.2, 2.6, 0.85], 'blue', 8.13);

// ---------------------------------------------------------------- ground cover
// Concrete-block paving along the south face and round the annex, the car park in front of the south-west corner (photo
// 5132_0); the gravel strip with young trees in front of the west face keeps its trees.
m.ground.push({ cls: 'paving', poly: [w(-2.5, V), w(U + 2.5, V), w(U + 2.5, V + 2.6), w(-2.5, V + 2.6)] });
m.ground.push({ cls: 'paving', poly: [w(10.0, V + 2.6), w(23.0, V + 2.6), w(23.0, 48.3), w(10.0, 48.3)] });
m.ground.push({ cls: 'parking', poly: [w(-6.0, V + 2.6), w(10.4, V + 2.6), w(10.4, V + 8.2), w(-6.0, V + 8.2)] });

export default m;
