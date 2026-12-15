// cbm.mjs: the Centre for Building Materials (CBM), the former Mensa of the campus (1978, converted 2021-2025), modelled
// by hand, with its raised deck, the eastern deck over the footpath tunnel and the small neighbours on its plot. Form,
// sizes and sources: docs/buildings/cbm.md. Heights are world metres (470 m above sea level = 0).
//
// A low building on a 7.2 m grid whose roofs fall in terraces from a small top storey (c, 14.9) over the middle roofs
// (b, 11.25) to one-storey rims on the north and west (a, 7.7). Twin white concrete beams on every grid line run north-south,
// stand up over every roof, follow its slopes and stick out over the eaves. The north faces of the steps are sloping glass.
// On the south a glazed ground floor at the level of the deck (7.6) under deep overhangs with timber soffits.
// Laid out in a frame turned like the campus grid: origin at the south-west corner of the deck, u along bearing 98.1
// degrees (east), v at right angles (south); the building lies at negative v.
import earcut from 'earcut';
import { Model, DEG, offset } from './kit.mjs';

const m = new Model('cbm', { replaces: ['DEBY_LOD2_5284422', 'DEBY_LOD2_104553068', 'DEBY_LOD2_108899896', 'DEBY_LOD2_5284513',
  'DEBY_LOD2_108899895', 'DEBY_LOD2_108899872'] });
const FOOT = -1.0;                                     // walls start below the ground (north 3.8, the west yard 2-3.7)

const C = Math.cos(8.1 * DEG), S = Math.sin(8.1 * DEG);
const w = (u, v) => [176.3 + u * C - v * S, -442.8 + u * S + v * C];
const P = (u, y, v) => { const [x, z] = w(u, v); return [x, y, z]; };
const rect = (u0, v0, u1, v1) => [w(u0, v0), w(u1, v0), w(u1, v1), w(u0, v1)];       // clockwise on the map
const pts = list => list.map(([u, v]) => w(u, v));
const U3 = [C, 0, S], V3 = [-S, 0, C];

const DECK = 7.6;                                      // the deck and the ground floor (EG)
const A = 7.7, B = 11.25, CT = 14.9;                   // roofs: the rims, the middle, the top storey
const SA = 7.0, SB = 10.4;                             // undersides of the roof plates (soffits)
const GU = k => 0.4 + 7.2 * k, GV = k => -0.5 - 7.2 * k;   // grid lines across u and across v

/** A face whose front is turned towards n. */
function out(p, mat, uvs, n) {
  const e1 = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], e2 = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]];
  const c = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  if (c[0] * n[0] + c[1] * n[1] + c[2] * n[2] < 0) { p = p.slice().reverse(); uvs = uvs && uvs.slice().reverse(); }
  m.face(p, mat, uvs);
}

// ---------------------------------------------------------------- the roof bands
// Each band runs between two grid lines (or the outer face of the outer beam, 0.75 m beyond it); its profile runs from
// the north eave to the south eave as [v, y]. Under the rims the plates are 0.7 m deep (soffit 7.0), under the middle
// roofs the ground floor is 2.8 m high (soffit 10.4). Laser 2022: eaves, slopes and the edges of the top storey.
const BANDS = [
  { u0: -21.95, u1: -6.4, top: [[-39.6, A], [-20.5, A]] },                                             // the west wing
  { u0: -7.55, u1: 7.6, top: [[-54.0, A], [-44.0, A], [-40.0, B], [-20.5, B]] },
  { u0: 7.6, u1: 22.0, top: [[-68.0, A], [-57.6, A], [-54.5, B], [-12.25, B]] },
  { u0: 22.0, u1: 28.45, top: [[-82.2, A], [-72.0, A], [-69.5, B], [-12.25, B]] },
  { u0: 28.45, u1: 35.65, top: [[-82.2, A], [-72.0, A], [-69.5, B], [-38.0, B], [-38.0, CT], [-29.0, CT], [-26.0, B], [-12.25, B]] },
  { u0: 35.65, u1: 51.55, top: [[-82.2, A], [-72.0, A], [-69.5, B], [-46.5, B], [-44.5, CT], [-29.0, CT], [-26.0, B], [-12.25, B]] },
  { u0: 51.55, u1: 58.75, top: [[-82.2, A], [-72.0, A], [-69.5, B], [-46.5, B], [-44.5, CT], [-35.5, CT], [-34.0, B], [-20.5, B]] },
  { u0: 58.75, u1: 65.2, top: [[-82.2, A], [-72.0, A], [-69.5, B], [-27.5, B]] },
  { u0: 65.2, u1: 80.35, top: [[-68.0, A], [-57.6, A], [-54.5, B], [-35.0, B]] },                     // the east wing
];

/** Material of a profile edge from p to q on the top. */
function topMat(p, q) {
  const dv = q[0] - p[0], dy = q[1] - p[1];
  if (Math.abs(dy) < 0.01) return p[1] > 13 ? 'mensaRoof' : 'cbmMembrane';
  if (Math.abs(dv) < 0.01) return 'seamDark';                                  // the top storey's north face
  return dy > 0 ? 'glassDark' : dv > 2 ? 'ribbon' : 'seamDark';                // glass facing north; the top storey's south slopes
}

function band({ u0, u1, top }) {
  const iFoot = top.findLastIndex(([, y]) => y < 9), vn = top[0][0], vs = top.at(-1)[0];
  const under = iFoot < top.length - 1 ? [[vs, SB], [top[iFoot + 1][0], SB], [top[iFoot + 1][0], SA], [vn, SA]] : [[vs, SA], [vn, SA]];
  const ring = [...top, ...under], nt = top.length;
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i], q = ring[(i + 1) % ring.length], dv = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dv, dy);
    if (L < 1e-6) continue;
    const mat = i < nt - 1 ? topMat(p, q) : i >= nt && i < ring.length - 1 && Math.abs(dy) < 0.01 ? 'cbmTimber' : 'cbmConcrete';
    const nv = -dy / L, ny = dv / L, n = [nv * V3[0], ny, nv * V3[2]];
    out([P(u0, p[1], p[0]), P(u1, p[1], p[0]), P(u1, q[1], q[0]), P(u0, q[1], q[0])], mat, [[u0, 0], [u1, 0], [u1, L], [u0, L]], n);
  }
  // the ends: the cross-section, cream (hidden where the next band is as high)
  const t = earcut(ring.flat());
  for (const [u, sg] of [[u0, -1], [u1, 1]]) for (let i = 0; i < t.length; i += 3) {
    const tri = [t[i], t[i + 1], t[i + 2]].map(k => ring[k]);
    out(tri.map(([v, y]) => P(u, y, v)), 'cbmConcrete', tri.map(([v, y]) => [v, y]), [sg * U3[0], 0, sg * U3[2]]);
  }
}
BANDS.forEach(band);

// ---------------------------------------------------------------- the twin beams
// On every grid line two beams 0.5 m wide with a 0.5 m gap, standing 1.0 m over the rims and the top storey and 1.25 m over
// the middle roofs (laser 8.55-8.9, 12.15-12.85, 15.85-15.95), following the slopes; their heads stick out 0.5 m beyond
// the eaves and reach 0.25-0.35 m below the fascias (photos).
const up = y => (y < 9 || y > 13 ? 1.0 : 1.25);
/** A beam along v at uc: path [[v, ylo, yhi], ...]. */
function fin(uc, path, wd = 0.5) {
  const ua = uc - wd / 2, ub = uc + wd / 2;
  for (let i = 0; i + 1 < path.length; i++) {
    const [va, la, ha] = path[i], [vb, lb, hb] = path[i + 1], L = Math.hypot(vb - va, hb - ha);
    if (L < 1e-6) continue;
    out([P(ua, la, va), P(ua, lb, vb), P(ua, hb, vb), P(ua, ha, va)], 'cbmConcrete', [[0, la], [L, lb], [L, hb], [0, ha]], [-U3[0], 0, -U3[2]]);
    out([P(ub, la, va), P(ub, lb, vb), P(ub, hb, vb), P(ub, ha, va)], 'cbmConcrete', [[0, la], [L, lb], [L, hb], [0, ha]], U3);
    const dv = vb - va, dy = hb - ha;
    out([P(ua, ha, va), P(ub, ha, va), P(ub, hb, vb), P(ua, hb, vb)], 'cbmConcrete', [[0, 0], [wd, 0], [wd, L], [0, L]], [-dy * V3[0], dv, -dy * V3[2]]);
  }
}
const head = (uc, v0, v1, y0, y1) => m.block(rect(uc - 0.25, v0, uc + 0.25, v1), y0, y1, { side: 'cbmConcrete', top: 'cbmConcrete', bottom: 'cbmConcrete' });
for (let k = -3; k <= 11; k++) for (const uc of [GU(k) - 0.5, GU(k) + 0.5]) {
  const b = BANDS.findLast(b => uc > b.u0 && uc < b.u1);
  if (!b) continue;
  const top = b.top, path = top.map(([v, y]) => [v, y - 0.05, y + up(y)]);
  for (let i = 0; i + 1 < top.length; i++) if (Math.abs(top[i + 1][0] - top[i][0]) < 0.01) { path[i][0] -= 0.3; path[i + 1][0] += 0.3; }
  const vn = top[0][0], vs = top.at(-1)[0], yn = top[0][1], ys = top.at(-1)[1];
  path[0][0] = vn + 0.6; path.at(-1)[0] = vs - 0.6;
  fin(uc, path);
  head(uc, vn - 0.5, vn + 0.6, (yn < 9 ? SA : SB) - 0.25, yn + up(yn));
  head(uc, vs - 0.6, vs + 0.5, (ys < 9 ? SA : SB) - 0.35, ys + up(ys));
}

// ---------------------------------------------------------------- the walls
// The outline of the LoD2 footprint (the facades stand 0.5 m inside the grid lines), without the deck and the east plaza;
// on the south the ground floor's glass stands back behind the eaves. The north, east and west faces have no photo: a band
// of windows under the rims (sill 4.7 over the ground at 3.8), a second one where the middle roofs come out to the facade.
const RING = [[-20.7, -22.6], [-20.8, -36.0], [-6.4, -36.0], [-6.4, -50.4], [8.1, -50.35], [8.1, -64.8], [22.5, -64.8], [22.5, -79.2],
  [64.7, -79.2], [64.7, -64.8], [79.1, -64.8], [79.1, -37.0], [64.7, -37.0], [64.7, -29.8], [57.5, -29.8], [57.5, -22.6], [50.3, -22.6],
  [50.3, -15.4], [8.1, -15.4], [8.1, -22.6], [0.2, -22.6], [-6.4, -22.6]];
m.foot.push(pts(RING));

/** Bays of a run from a to b (frame), cut by the grid lines that cross it; pier: half its width at a line, end: at the ends. */
function bays(a, b, pier, end) {
  const alongU = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]), c0 = alongU ? a[0] : a[1], c1 = alongU ? b[0] : b[1];
  const L = Math.abs(c1 - c0), sg = Math.sign(c1 - c0), lines = [];
  for (let k = -5; k < 15; k++) { const s = ((alongU ? GU(k) : GV(k)) - c0) * sg; if (s > end && s < L - end) lines.push(s); }
  const cuts = [0, ...lines.sort((p, q) => p - q), L], res = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const s0 = cuts[i] + (i === 0 ? end : pier), s1 = cuts[i + 1] - (i + 2 === cuts.length ? end : pier);
    if (s1 - s0 > 0.8) res.push([s0, s1]);
  }
  return res;
}
const TP = { y0: 4.7, y1: 6.6 }, EG = { y0: 8.3, y1: 10.1 }, GLASS = { y0: 8.1, y1: 10.25, depth: 0.12 };
/** A wall from a to b (frame), outside on the left of a -> b on the map, with rows of windows in every bay and doors. */
function run(a, b, y0, y1, rows, { mat = 'cbmConcrete', pier = 0.6, end = 0.8, doors = [] } = {}) {
  const openings = [];
  for (const [s0, s1] of bays(a, b, pier, end)) for (const r of rows) {
    let parts = [[s0, s1]];
    for (const d of doors) if (d.y0 < r.y1 && d.y1 > r.y0) parts = parts.flatMap(([p, q]) => (d.s1 + 0.2 <= p || d.s0 - 0.2 >= q) ? [[p, q]] : [[p, d.s0 - 0.2], [d.s1 + 0.2, q]].filter(([x, z]) => z - x > 0.5));
    for (const [p, q] of parts) openings.push({ s0: p, s1: q, y0: r.y0, y1: r.y1, depth: r.depth ?? 0.2, mat: 'cbmWindow', side: 'cbmFrame', sill: 'cbmConcrete' });
  }
  for (const d of doors) openings.push({ depth: 0.15, mat: 'glassDoor', side: 'cbmFrame', ...d });
  m.wall([w(...a), w(...b)], y0, y1, mat, { openings, v0: y0 });
}
// the rims (one storey over the north ground) and the faces where the middle roofs come out to the facade
run([-20.7, -22.6], [-20.8, -36.0], FOOT, SA, [TP]);
run([-20.8, -36.0], [-6.4, -36.0], FOOT, SA, [TP]);
run([-6.4, -36.0], [-6.4, -50.4], FOOT, SA, [TP]);
run([-6.4, -50.4], [8.1, -50.35], FOOT, SA, [TP]);
run([8.1, -50.35], [8.1, -54.5], FOOT, SB, [TP, EG]);
run([8.1, -54.5], [8.1, -64.8], FOOT, SA, [TP]);
run([8.1, -64.8], [22.5, -64.8], FOOT, SA, [TP]);
run([22.5, -64.8], [22.5, -69.5], FOOT, SB, [TP, EG]);
run([22.5, -69.5], [22.5, -79.2], FOOT, SA, [TP]);
run([22.5, -79.2], [64.7, -79.2], FOOT, SA, [TP]);
run([64.7, -79.2], [64.7, -69.5], FOOT, SA, [TP]);
run([64.7, -69.5], [64.7, -64.8], FOOT, SB, [TP, EG]);
run([64.7, -64.8], [79.1, -64.8], FOOT, SA, [TP]);
run([79.1, -64.8], [79.1, -54.5], FOOT, SA, [TP]);
run([79.1, -54.5], [79.1, -51.1], FOOT, SB, [TP, EG]);
run([79.1, -51.1], [79.1, -37.0], FOOT, SB, [GLASS], { pier: 0.15, end: 0.3 });          // over the east plaza (7.6)
// the clerestories where a middle roof stands over a rim
run([-6.4, -22.6], [-6.4, -40.0], SA, SB, [EG]);
run([8.1, -40.0], [8.1, -50.35], SA, SB, [EG]);
run([22.5, -54.5], [22.5, -64.8], SA, SB, [EG]);
run([64.7, -64.8], [64.7, -54.5], SA, SB, [EG]);
// the ground floor on the deck: glass in dark green frames over a light sill, under the eaves, and a timber-clad band from
// the glass head to the soffit (photos 2026); entrances (OSM)
const G0 = DECK - 0.4, HEAD = 9.75;
function south(a, b, doors = []) {
  run(a, b, G0, HEAD, [{ y0: 8.1, y1: HEAD - 0.05, depth: 0.12 }], { pier: 0.15, end: 0.3, doors });
  m.wall([w(...a), w(...b)], HEAD, SB, 'cbmTimber', { v0: HEAD });
}
south([79.1, -37.0], [64.7, -37.0]);
south([64.7, -37.0], [64.7, -29.8]);
south([64.7, -29.8], [57.5, -29.8]);
south([57.5, -29.8], [57.5, -22.6]);
south([57.5, -22.6], [50.3, -22.6], [{ s0: 1.6, s1: 4.0, y0: DECK, y1: DECK + 2.1 }]);
south([50.3, -22.6], [50.3, -15.4]);
south([50.3, -15.4], [8.1, -15.4], [{ s0: 31.2, s1: 33.6, y0: DECK, y1: DECK + 2.1 }]);
south([8.1, -15.4], [8.1, -22.6]);
south([8.1, -22.6], [0.2, -22.6]);
// facing the west yard: two storeys under the middle roof, then the west wing with the student bar's door
run([0.2, -22.6], [-6.4, -22.6], FOOT, SB, [TP, EG], { end: 0.5 });
run([-6.4, -22.6], [-20.7, -22.6], FOOT, SA, [TP], { doors: [{ s0: 3.4, s1: 5.8, y0: 3.7, y1: 6.2 }] });

// the top storey's ends where it stands over a middle roof: glass between the beams
const TOPWIN = { y0: B + 0.8, y1: CT - 0.5 };
run([28.42, -29.0], [28.42, -38.0], B, CT, [TOPWIN], { end: 0.4 });
run([35.62, -38.0], [35.62, -44.5], B, CT, [TOPWIN], { end: 0.4 });
run([51.58, -35.5], [51.58, -29.0], B, CT, [TOPWIN], { end: 0.4 });
// the east end is a closed concrete gable with a roof door (photos 2019 and 2026)
run([58.78, -44.5], [58.78, -35.5], B, CT, [], { doors: [{ s0: 4.0, s1: 5.0, y0: B, y1: B + 2.1 }] });

// columns under the deep eaves: square, cream, under the beam pairs
for (const [u, v] of [[8.0, -12.95], [14.8, -12.95], [22.0, -12.95], [29.2, -12.95], [36.4, -12.95], [43.6, -12.95], [50.8, -12.95],
  [0.4, -21.2], [58.0, -21.2], [65.0, -28.2], [72.4, -35.7], [79.6, -35.7]])
  m.block(rect(u - 0.25, v - 0.25, u + 0.25, v + 0.25), G0, SB, { side: 'cbmConcrete', top: null });

// ---------------------------------------------------------------- railings, plant and ducts on the roofs
/** A white tube railing 1.0 m high along the roof edge from u0 to u1 at v. */
function roofRail(u0, u1, v, y) {
  m.thin(() => {
    for (const h of [0.5, 1.0]) m.beam(P(u0, y + h, v), P(u1, y + h, v), 0.05, 0.05, 'whiteSteel', { ends: false });
    const n = Math.max(1, Math.round((u1 - u0) / 2.4));
    for (let k = 0; k <= n; k++) { const u = u0 + (u1 - u0) * k / n; m.beam(P(u, y, v), P(u, y + 1.0, v), 0.05, 0.05, 'whiteSteel', { ends: false }); }
  });
}
roofRail(-21.7, -6.4, -20.85, A);
roofRail(-7.3, 7.6, -20.85, B);
roofRail(7.6, 51.3, -12.6, B);
roofRail(51.55, 58.5, -20.85, B);
roofRail(58.75, 65.2, -27.85, B);
roofRail(65.2, 80.1, -35.35, B);
// the green upstands of the roof membrane behind the railings (photos)
for (const b of BANDS) { const [vs, y] = b.top.at(-1); m.block(rect(b.u0, vs - 0.25, b.u1, vs), y, y + 0.35, { side: 'cbmMembrane', top: 'greySteel' }); }
// air handling units on the north rim (aerial 2025: not in the 2022 laser, height a guess) and the duct along them
for (const [u0, u1] of [[44.0, 51.0], [51.6, 57.6], [58.2, 64.4]]) m.block(rect(u0, -80.8, u1, -75.6), A, A + 2.4, { side: 'ribLight', top: 'greySteel' });
m.block(rect(22.8, -77.0, 44.0, -76.0), A, A + 1.0, { side: 'whiteSteel', top: 'whiteSteel' });
// louvred plant boxes, fans and a roof light on the middle roofs and the top storey (aerial, photos)
m.block(rect(36.6, -51.6, 39.6, -46.8), B, B + 2.6, { side: 'ribLight', top: 'greySteel' });
m.block(rect(37.6, -43.6, 40.6, -37.0), CT, CT + 1.8, { side: 'ribLight', top: 'greySteel' });
m.block(rect(50.8, -41.0, 54.8, -36.6), CT, CT + 1.2, { side: 'louvre', top: 'greySteel' });
m.block(rect(30.2, -34.0, 34.8, -30.2), CT, CT + 1.2, { side: 'louvre', top: 'greySteel' });
m.block(rect(44.6, -42.0, 48.4, -37.2), CT, CT + 0.45, { side: 'greySteel', top: 'glassDark' });
m.thin(() => { const [x, z] = w(55.6, -38.6); m.column(x, z, 0.22, CT, CT + 3.0, 'iasSteel', 10); });

// ---------------------------------------------------------------- the deck
// Small grey concrete pavers (20 x 10 cm, photos) at 7.6 in front of the ground floor, on a retaining wall 5 m above the
// sunken path along its south edge and the yard at its west end; to the east it runs on at the same height (the terrain
// carries it from there: the eastern deck over the footpath tunnel and the plaza before the east wing). Planters of
// grasses and shrubs (aerial, photos).
const DECKP = [[0.2, -22.6], [8.1, -22.6], [8.1, -15.4], [50.3, -15.4], [50.3, -22.6], [57.5, -22.6], [57.5, -29.8], [64.7, -29.8],
  [64.7, -37.0], [77.5, -37.0], [77.0, -24.0], [75.0, -19.0], [72.0, -16.0], [69.0, -13.0], [63.0, -10.0], [57.0, -7.0], [51.0, -4.0],
  [48.0, -2.0], [44.0, 0.5], [0.2, 0.5]];
m.block(pts(DECKP), FOOT, DECK, { side: 'concrete', top: 'cbmPaver' });
for (const [u0, v0, u1, v1] of [[7.8, -11.8, 14.5, -7.4], [22.2, -11.8, 28.6, -7.4]]) m.block(rect(u0, v0, u1, v1), DECK, DECK + 0.45, { side: 'concrete', top: 'cbmPlanter' });
{ const ring = Array.from({ length: 8 }, (_, i) => w(61.5 + 3.0 * Math.cos((i + 0.5) * Math.PI / 4), -17.5 + 2.6 * Math.sin((i + 0.5) * Math.PI / 4)));
  m.block(ring, DECK, DECK + 0.45, { side: 'concrete', top: 'cbmPlanter' }); }

/** Retaining wall along a path (frame), the low side on its outside, t thick, with openings; its top at y. */
function retaining(path, y, t, openings = []) {
  const p = pts(path), inner = offset(p, -t);
  m.wall(p, FOOT, y, 'concrete', { openings });
  m.wall(inner.slice().reverse(), FOOT, y, 'concrete');
  m.slab([...p, ...inner.slice().reverse()], y, 'concrete');
  for (const [a, b] of [[inner[0], p[0]], [p.at(-1), inner.at(-1)]]) m.wall([a, b], FOOT, y, 'concrete');
}
// the abutment of the eastern deck: its west face at the foot of the terrain's ramp, with the tunnel mouth (OSM 191972711);
// behind it a plate at deck height as far as the terrain reaches 7.6
const ABUT = [[50.0, 15.0], [50.0, 9.5], [47.0, 7.0], [46.0, 7.0], [46.0, 2.0], [44.0, 0.5]];
const ABUTP = [...ABUT, [46.5, 0.5], [47.0, 2.0], [48.3, 4.0], [49.8, 6.0], [51.3, 7.0], [51.3, 9.0], [52.8, 10.0], [52.8, 15.0]];
m.wall(pts(ABUT), FOOT, DECK, 'concrete', { openings: [{ s0: 11.1, s1: 14.1, y0: 2.5, y1: 5.0, depth: 2.0, mat: 'black', side: 'concrete' }] });
m.slab(pts(ABUTP), DECK, 'cbmPaver');
// the edges of the IAS service yard (2.1) with the tunnel's east mouth, and the east plaza's north edge
const YARD = [[94.3, -22.2], [82.0, -22.2], [73.5, -9.0], [73.5, -1.5], [91.0, -1.5]], PLAZA = [[79.1, -50.8], [94.3, -50.8]];
retaining(YARD, 7.8, 1.2, [{ s0: 30.7, s1: 33.7, y0: 2.1, y1: 4.7, depth: 2.0, mat: 'black', side: 'concrete' }]);
retaining(PLAZA, 7.8, 1.0);
// the terrain's ramp into the yard leaves a pit between the yard's north wall and the box: filled to the plaza's height
m.block(rect(89.5, -26.8, 94.3, -23.4), FOOT, 7.8, { side: 'concrete', top: 'cbmPaver' });

/** Glass railing 1.1 m high on stainless posts along a path (frame) at height y; the glass stops the player, the posts are thin. */
function rail(path, y, h = 1.1) {
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i], b = path[i + 1], [ax, az] = w(...a), [bx, bz] = w(...b), L = Math.hypot(bx - ax, bz - az), t = h - 0.08;
    const q = [[bx, y, bz], [ax, y, az], [ax, y + t, az], [bx, y + t, bz]], uv = [[L, 0], [0, 0], [0, 1], [L, 1]];
    m.face(q, 'railGlass', uv); m.face(q.slice().reverse(), 'railGlass', uv.slice().reverse());
    m.beam(P(a[0], y + h - 0.03, a[1]), P(b[0], y + h - 0.03, b[1]), 0.05, 0.05, 'iasSteel', { ends: false });
    m.thin(() => {
      const K = Math.max(1, Math.round(L / 2.0));
      for (let k = 0; k <= K; k++) { const f = k / K; m.beam(P(a[0] + (b[0] - a[0]) * f, y, a[1] + (b[1] - a[1]) * f), P(a[0] + (b[0] - a[0]) * f, y + h, a[1] + (b[1] - a[1]) * f), 0.045, 0.045, 'iasSteel', { ends: false }); }
    });
  }
}
rail(offset([...ABUT, [0.2, 0.5], [0.2, -22.4]], -0.12), DECK);
rail(offset(YARD, -0.4), 7.8);
rail(offset(PLAZA, -0.4), 7.8);

// ---------------------------------------------------------------- the blue canopy on the eastern deck
// Blue square steel posts and edge beams under a thin flat roof (OSM roof 1325283762, aerial); five posts a side about
// 3.5 m apart and the edge beams at about 10.8, both read from a photo of 2026 with a solved camera; the roof brownish red
// seen from above.
{
  const u0 = 68.6, u1 = 72.4, v0 = -7.5, v1 = 7.0, y0 = 7.5, yr = 11.1;
  for (const u of [u0 + 0.15, u1 - 0.15]) {
    for (let k = 0; k <= 4; k++) { const v = v0 + 0.15 + (v1 - v0 - 0.3) * k / 4; m.block(rect(u - 0.08, v - 0.08, u + 0.08, v + 0.08), y0, yr, { side: 'blue', top: null }); }
    m.thin(() => m.beam(P(u, yr - 0.15, v0), P(u, yr - 0.15, v1), 0.15, 0.3, 'blue'));
  }
  m.thin(() => m.block(rect(u0, v0, u1, v1), yr, yr + 0.18, { side: 'whiteSteel', top: 'mensaRust', bottom: 'greySteel' }));
}

// ---------------------------------------------------------------- the small neighbours
// The loading canopy on the north yard (LoD2 108899896, OSM roof 1335945608: a white roof at 8.7 on posts), the box at the
// edge of the IAS service yard (LoD2 5284513, 3.5 m). LoD2 108899895 and 108899872 are a van and a site container parked
// west of the building in 2025 (aerial; nothing there in the 2022 laser): left out.
{
  m.thin(() => m.block(rect(1.1, -80.6, 15.3, -73.3), 8.3, 8.7, { side: 'whiteSteel', top: 'whitePanel', bottom: 'greySteel' }));
  for (const u of [1.5, 8.2, 14.9]) for (const v of [-80.2, -73.7]) { const [x, z] = w(u, v); m.column(x, z, 0.1, 3.0, 8.3, 'greySteel', 8); }
  const box = rect(94.3, -26.8, 103.1, -21.8);
  m.block(box, FOOT, 7.9, { side: 'concrete', top: 'gravel' });
  m.foot.push(box);
}

// ---------------------------------------------------------------- ground cover
// Where the terrain carries the pavers: the same grey 20 x 10 cm concrete blocks as the deck
m.ground.push({ cls: 'greypaver', poly: pts(DECKP) });
m.ground.push({ cls: 'greypaver', poly: pts(ABUTP) });
// the eastern deck and the plaza before the east wing (paved, aerial and photos), the IAS service yard (asphalt)
m.ground.push({ cls: 'greypaver', poly: pts([[48.0, -2.0], [51.0, -4.0], [57.0, -7.0], [63.0, -10.0], [69.0, -13.0], [72.0, -16.0], [75.0, -19.0],
  [77.0, -24.0], [77.5, -37.0], [79.1, -37.0], [79.1, -50.8], [94.3, -50.8], [94.3, -22.2], [82.0, -22.2], [73.5, -9.0], [73.5, -1.5],
  [78.0, -1.5], [78.0, 12.0], [52.8, 12.0], [52.8, 10.0], [51.3, 9.0], [51.3, 7.0], [49.8, 6.0], [48.3, 4.0], [47.0, 2.0], [46.5, 0.5], [44.0, 0.5]]) });
m.ground.push({ cls: 'asphalt', poly: pts([[82.0, -22.2], [94.3, -22.2], [94.3, -1.5], [73.5, -1.5], [73.5, -9.0]]) });

export default m;
