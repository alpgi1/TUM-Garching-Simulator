// wsi.mjs: the Walter Schottky Institute (WSI), Am Coulombwall 4 (1988), modelled by hand, with its annexes: the white
// container block south of it, the transformer house east of it and the yard of gas tanks beside that. Form, sizes and
// sources: docs/buildings/wsi-znn.md. Heights are world metres (470 m above sea level = 0).
//
// A long box of four storeys whose top storey sits back behind a glass slope on each long side, so that it reads as a
// three-storey front with a glazed roof behind it. The ends of the two three-storey bands reach 2.6 m past the central
// block's end walls. All fronts are one grid: light aluminium posts every 5.08 m, dark blue-black panels with a thin light
// rail, and bands of white-framed windows of three rows between them. The north slope is blue glass with fan hoods on it,
// the south one paler glass with three white boxes; a glass lantern and plant stand on the flat roof, a steel spiral stair
// at the east end.
import { Model, clockwise } from './kit.mjs';

const m = new Model('wsi', { replaces: ['DEBY_LOD2_5323120', 'DEBY_LOD2_108698314', 'DEBY_LOD2_5323143'] });

// the plan's own frame: u along the long fronts (east, turned 8.06 degrees south), v across them (south), from the central
// block's west wall (laser)
const A = 8.06 * Math.PI / 180, O = [528.1, -620.5], E = [Math.cos(A), Math.sin(A)], S = [-Math.sin(A), Math.cos(A)], YAW = 8.06;
const W = (u, v) => [O[0] + u * E[0] + v * S[0], O[1] + u * E[1] + v * S[1]], Wp = ring => ring.map(([u, v]) => W(u, v));
const at = (u, v, y) => { const p = W(u, v); return [p[0], y, p[1]]; };
const vAt = (x, z) => (x - O[0]) * S[0] + (z - O[1]) * S[1];
const rect = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

const G = 4.3, FOOT = G - 3.6;                 // the ground round it (laser 4.2-4.4)
const U0 = -2.625, U1 = 58.125;                // the bands' ends
const C0 = 0, C1 = 55.875;                     // the central block's end walls
const VN = -27.75, VNI = -20.0;                // the north band: front and inner edge
const VSI = 1.75, VS = 5.25;                   // the south band
const BAND = 13.6, COPE = 13.85;               // the bands' roofs and copings (laser 13.55-13.64, 13.81-13.89)
const RN = -17.25, RS = -1.5, GT = 16.85;      // the glass slopes' tops (laser)
const ROOF = 16.7, PAR = 16.95;                // the flat roof and its upstand (laser 16.67-16.73, 16.87-16.97)
const BAY = 5.0795, POSTS = [U0, ...Array.from({ length: 12 }, (_, k) => k * BAY), U1];
const ROWS = [[5.15, 6.85], [8.1, 9.85], [11.1, 12.95]];     // the window bands (dusk photo, scaled to the laser)
const RAILS = [7.47, 10.47];                                 // thin light rails across the panels
const LEDGES = [6.92, 9.92, 13.04];                          // and broad light ledges over the window bands
const LAND = [7.4, 10.45];                                   // the spiral stair's landings (photo 2008)
// the roof line over a cross-section: the glass slopes rise from the bands' copings to the flat roof
const slopeY = v => (v <= VNI || v >= VSI ? COPE : v < RN ? COPE + (v - VNI) / (RN - VNI) * (GT - COPE) : v > RS ? GT + (v - RS) / (VSI - RS) * (COPE - GT) : GT);
const endTop = v => Math.min(PAR, slopeY(v) + 0.1);

/** A face whose normal is turned towards `want` (a world direction). */
function face(pts, mat, uvs, want) {
  const a = pts[0], b = pts[1], c = pts[2], n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
  if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) m.face(pts.slice().reverse(), mat, uvs && uvs.slice().reverse());
  else m.face(pts, mat, uvs);
}
/** A world direction from one in the frame. */
const dir = (du, dv, y = 0) => [E[0] * du + S[0] * dv, y, E[1] * du + S[1] * dv];
/** A box in the frame: u0..u1, v0..v1, y0..y1. */
const box = (u0, v0, u1, v1, y0, y1, side, top = side) => m.block(Wp(rect(u0, v0, u1, v1)), y0, y1, { side, top });
/** Some windows have their blinds down (dusk photo): a fixed choice per window. */
const blind = k => ((k * 2654435761) >>> 0) % 100 < 12;

/**
 * One front along a straight run of the plan from p to q, clockwise round the building (outside on the left as one walks
 * it, seen from above). posts: distances from p of the posts, both ends included; each bay between two of them gets a window
 * per band unless `special` gives other openings. top: the coping's top, a number or a function of v. Posts are drawn at the
 * inner positions and at `edges`; the outer corners get theirs separately.
 */
function front(id, p, q, posts, { top = COPE, rows = ROWS, special = () => null, edges = [] } = {}) {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], n = [t[1], -t[0]];
  const pt = (s, d = 0) => [p[0] + t[0] * s + n[0] * d, p[1] + t[1] * s + n[1] * d];
  const openings = [];
  for (let i = 0; i + 1 < posts.length; i++) {
    const a = posts[i] + (i === 0 ? 0.25 : 0.15), b = posts[i + 1] - (i + 2 === posts.length ? 0.25 : 0.15);
    rows.forEach(([y0, y1], r) => {
      const sp = special(i, r, a, b);
      if (sp) openings.push(...sp);
      else openings.push({ s0: a, s1: b, y0, y1, depth: 0.1, mat: blind(id * 1000 + i * 10 + r) ? 'physicsBlind' : 'wsiWindow', side: 'mensaAlu' });
    });
  }
  const path = posts.map(s => W(...pt(s))), yTop = typeof top === 'function' ? (x, z) => top(vAt(x, z)) : () => top;
  m.wall(path, FOOT, (x, z) => yTop(x, z) - 0.25, 'wsiPanel', { openings });
  m.wall(Wp([pt(0, 0.03), pt(L, 0.03)]), (x, z) => yTop(x, z) - 0.25, yTop, 'mensaAlu');
  // the posts stand 0.25 m proud of the panels
  const yaw = Math.atan2(t[1], t[0]) * 180 / Math.PI + YAW;
  for (const s of [...posts.slice(1, -1), ...edges]) {
    const c = W(...pt(s, 0.05)), y1 = yTop(c[0], c[1]) + 0.02;
    m.box([c[0], (FOOT + y1) / 2, c[1]], [0.22, y1 - FOOT, 0.4], 'mensaAlu', yaw);
  }
  // the thin light rails across the panels
  m.thin(() => {
    for (const y of RAILS) m.beam(at(...pt(0.1, 0.03), y), at(...pt(L - 0.1, 0.03), y), 0.04, 0.05, 'mensaAlu');
    for (const y of LEDGES) m.beam(at(...pt(0.1, 0.07), y), at(...pt(L - 0.1, 0.07), y), 0.14, 0.14, 'mensaAlu');
  });
}

// ---------------------------------------------------------------- the fronts, clockwise from the north-west corner
{
  const north = POSTS.map(u => u - U0), south = POSTS.map(u => U1 - u).reverse(), sN = u => u - U0, sS = u => U1 - u;
  const mid = [25.3975, 30.477];               // the middle bay, where both entrances are
  // north: the entrance in a dark recess filling the middle bay (aerial photo 2011; OSM entrance)
  front(1, [U0, VN], [U1, VN], north, {
    special: (i, r) => (i === 6 && r === 0 ? [{ s0: sN(mid[0] + 0.15), s1: sN(mid[1] - 0.15), y0: G + 0.02, y1: 6.85, depth: 1.2, mat: 'glassDoor', side: 'wsiPanel' }] : null),
  });
  front(2, [U1, VN], [U1, VNI], [0, 3.875, 7.75]);
  front(3, [U1, VNI], [C1, VNI], [0, U1 - C1]);
  // the east end of the central block, under the roof line; a door on the second floor to the spiral stair's landing
  const endRows = [...ROWS, [14.15, 15.95]], q = [0, 5.4375, 10.875, 16.3125, 21.75];
  const win = (s0, s1, y0, y1, mat = 'wsiWindow', depth = 0.1) => ({ s0, s1, y0, y1, depth, mat, side: 'mensaAlu' });
  // the top storey's windows only where the roof line leaves room for them: from lo to hi along the run
  const topRow = (lo, hi) => (i, r, a, b) => (r === 3 ? (Math.min(b, hi) - Math.max(a, lo) > 0.8 ? [win(Math.max(a, lo), Math.min(b, hi), 14.15, 15.95)] : []) : null);
  front(4, [C1, VNI], [C1, VSI], q, {
    top: endTop, rows: endRows, edges: [0.14, 21.61],
    special: (i, r, a, b) => (i === 3 && (r === 1 || r === 2) ? [win(a, 17.0, ...ROWS[r]), win(17.1, 19.3, LAND[r - 1] + 0.02, ROWS[r][1], 'glassDoor', 0.12), win(19.4, b, ...ROWS[r])] : topRow(3.05, 18.2)(i, r, a, b)),
  });
  front(5, [C1, VSI], [U1, VSI], [0, U1 - C1]);
  front(6, [U1, VSI], [U1, VS], [0, VS - VSI]);
  // south: the main entrance, a white panel and a door in the middle bay; the glazed side entrance under the canopy
  // (dusk photo 2008, OSM entrance)
  front(7, [U1, VS], [U0, VS], south, {
    special: (i, r) => {
      if (r !== 0) return null;
      if (i === 6) return [{ s0: sS(27.9), s1: sS(mid[0] + 0.15), y0: G + 0.02, y1: 6.85, depth: 0.03, mat: 'frm2White', side: 'mensaAlu' },
        { s0: sS(mid[1] - 0.15), s1: sS(27.95), y0: G + 0.02, y1: 6.85, depth: 0.15, mat: 'glassDoor', side: 'mensaAlu' }];
      if (i === 10) return [{ s0: sS(BAY * 2 - 0.15), s1: sS(8.6), y0: G + 0.02, y1: 6.85, depth: 0.1, mat: 'wsiWindow', side: 'mensaAlu' },
        { s0: sS(8.6), s1: sS(6.7), y0: G + 0.02, y1: 6.85, depth: 0.12, mat: 'glassDoor', side: 'mensaAlu' },
        { s0: sS(6.7), s1: sS(BAY + 0.15), y0: G + 0.02, y1: 6.85, depth: 0.1, mat: 'wsiWindow', side: 'mensaAlu' }];
      return null;
    },
  });
  front(8, [U0, VS], [U0, VSI], [0, VS - VSI]);
  front(9, [U0, VSI], [C0, VSI], [0, C0 - U0]);
  // the west end of the central block: dark panels and glass between white posts (aerial photo 2011)
  front(10, [C0, VSI], [C0, VNI], q, { top: endTop, rows: endRows, edges: [0.14, 21.61], special: topRow(3.55, 18.7) });
  front(11, [C0, VNI], [U0, VNI], [0, C0 - U0]);
  front(12, [U0, VNI], [U0, VN], [0, 3.875, 7.75]);
  // the outer corners' posts, square
  for (const [u, v, su, sv] of [[U0, VN, -1, -1], [U1, VN, 1, -1], [U1, VNI, 1, 1], [U1, VSI, 1, -1], [U1, VS, 1, 1], [U0, VS, -1, 1], [U0, VSI, -1, -1], [U0, VNI, -1, 1]]) {
    const c = W(u + su * 0.07, v + sv * 0.07);
    m.box([c[0], (FOOT + COPE + 0.02) / 2, c[1]], [0.45, COPE + 0.02 - FOOT, 0.45], 'mensaAlu', YAW);
  }
  m.foot.push(clockwise(Wp([[U0, VN], [U1, VN], [U1, VNI], [C1, VNI], [C1, VSI], [U1, VSI], [U1, VS], [U0, VS], [U0, VSI], [C0, VSI], [C0, VNI], [U0, VNI]])));
  m.ground.push({ cls: 'paving', poly: Wp(rect(C1, VNI, U1, VSI)) });           // the east recess round the stairs (aerial photo)
  box(58.45, 0.15, 60.0, 1.5, G - 0.1, 5.15, 'whiteSteel');                      // a low white box at the south-east corner (laser 5.15)
  // the glass canopy along the south front's west end, over the side entrance (dusk photo; laser 7.3-7.45)
  m.thin(() => {
    const a = -2.25, b = 12.9, v1 = VS + 1.3, y = 7.35;
    m.slab(Wp(rect(a, VS + 0.25, b, v1)), y, 'frm2SlopeGlass'); m.slab(Wp(rect(a, VS + 0.25, b, v1)), y - 0.02, 'frm2SlopeGlass', { down: true });
    m.beam(at(a, v1, y - 0.05), at(b, v1, y - 0.05), 0.08, 0.18, 'mensaAlu');
    for (let u = a + 0.2; u < b; u += 2.5) m.beam(at(u, VS + 0.25, y - 0.1), at(u, v1, y - 0.05), 0.06, 0.12, 'mensaAlu');
  });
}

// ---------------------------------------------------------------- the roofs: bands, glass slopes, the flat roof
{
  m.roof(Wp(rect(U0, VN, U1, VNI)), BAND, COPE - BAND, { top: 'atomeiRoof', wall: 'mensaAlu', cap: 'mensaAlu', t: 0.3 });
  m.roof(Wp(rect(U0, VSI, U1, VS)), BAND, COPE - BAND, { top: 'atomeiRoof', wall: 'mensaAlu', cap: 'mensaAlu', t: 0.3 });
  m.roof(Wp(rect(C0, RN, C1, RS)), ROOF, PAR - ROOF, { top: 'atomeiRoof', wall: 'mensaAlu', cap: 'mensaAlu', t: 0.25 });
  // the slopes: blue glass to the north, paler to the south; their panes line up with the posts below
  const ln = Math.hypot(RN - VNI, GT - COPE), ls = Math.hypot(VSI - RS, GT - COPE);
  face([at(C0, VNI, COPE), at(C1, VNI, COPE), at(C1, RN, GT), at(C0, RN, GT)], 'wsiSlope', [[0, 0], [C1 - C0, 0], [C1 - C0, ln], [0, ln]], dir(0, -1, 1));
  // the south slope stops at three white boxes with flat tops (laser 16.2), which reach from the flat roof's edge to the band
  const DORM = [[21.5, 24.5], [25.5, 30.5], [31.5, 34.0]], gaps = [C0, ...DORM.flat(), C1];
  for (let i = 0; i < gaps.length; i += 2) face([at(gaps[i], VSI, COPE), at(gaps[i + 1], VSI, COPE), at(gaps[i + 1], RS, GT), at(gaps[i], RS, GT)], 'wsiSlopeSouth', [[gaps[i], 0], [gaps[i + 1], 0], [gaps[i + 1], ls], [gaps[i], ls]], dir(0, 1, 1));
  const yD = 16.2, vD = RS + (GT - yD) / (GT - COPE) * (VSI - RS);          // where the slope passes the boxes' tops
  for (const [u0, u1] of DORM) {
    box(u0, RS, u1, VSI + 0.2, BAND, yD, 'frm2White', 'whiteSteel');
    face([at(u0, RS, yD), at(u0, RS, GT), at(u0, vD, yD)], 'mensaAlu', [[0, 0], [0, 0.65], [0.7, 0]], dir(1, 0));
    face([at(u1, RS, yD), at(u1, RS, GT), at(u1, vD, yD)], 'mensaAlu', [[0, 0], [0, 0.65], [0.7, 0]], dir(-1, 0));
  }
  // the flat roof's edges over the slopes, seen above the glass and the boxes
  m.wall(Wp([[C0, RN], [C1, RN]]), GT - 0.05, PAR, 'mensaAlu');
  m.wall(Wp([[C1, RS], [C0, RS]]), 16.1, PAR, 'mensaAlu');
  m.thin(() => {
    // the posts run on up the slopes as glazing bars
    for (let k = 1; k < 11; k++) {
      const u = k * BAY;
      m.beam(at(u, VNI, COPE + 0.04), at(u, RN, GT + 0.04), 0.12, 0.08, 'mensaAlu', { ends: false });
      m.beam(at(u, VSI, COPE + 0.04), at(u, RS, GT + 0.04), 0.12, 0.08, 'mensaAlu', { ends: false });
    }
    // four pairs of white fan hoods on the north slope's west half (aerial photo 2011, laser 16.6)
    for (const u of [3.5, 8.5, 13.5, 18.5]) for (const du of [-0.5, 0.5]) {
      const c = W(u + du, -18.75);
      m.box([c[0], 15.75, c[1]], [0.8, 1.5, 1.1], 'whiteSteel', YAW);
    }
    // plant on the south band's roof behind its coping (laser 14-15.9)
    for (const [u0, v0, u1, v1, y] of [[19.2, 2.3, 20.9, 4.6, 15.4], [21.4, 2.4, 24.2, 4.6, 15.5], [27.0, 2.4, 30.0, 4.5, 14.6], [31.0, 2.4, 33.0, 4.5, 15.3], [34.5, 2.4, 36.5, 4.5, 14.9]]) box(u0, v0, u1, v1, BAND, y, 'greySteel');
  });
}

// ---------------------------------------------------------------- on the flat roof: the lantern, plant, hatches, stacks
{
  // the lantern: a glass ridge along u, its north eave lower than its south one (laser 17.45, 17.9, ridge 19.15)
  const a = 25.0, b = 30.6, vn = -12.5, vs = -6.5, vr = -9.5, en = 17.45, es = 17.9, rr = 19.15;
  face([at(a, vn, ROOF), at(b, vn, ROOF), at(b, vn, en), at(a, vn, en)], 'mensaAlu', [[0, 0], [b - a, 0], [b - a, en - ROOF], [0, en - ROOF]], dir(0, -1));
  face([at(a, vs, ROOF), at(b, vs, ROOF), at(b, vs, es), at(a, vs, es)], 'mensaAlu', [[0, 0], [b - a, 0], [b - a, es - ROOF], [0, es - ROOF]], dir(0, 1));
  const l1 = Math.hypot(vr - vn, rr - en), l2 = Math.hypot(vs - vr, rr - es);
  face([at(a, vn, en), at(b, vn, en), at(b, vr, rr), at(a, vr, rr)], 'wsiSlope', [[0, 0], [b - a, 0], [b - a, l1], [0, l1]], dir(0, -1, 1));
  face([at(a, vs, es), at(b, vs, es), at(b, vr, rr), at(a, vr, rr)], 'wsiSlopeSouth', [[0, 0], [b - a, 0], [b - a, l2], [0, l2]], dir(0, 1, 1));
  for (const [u, k] of [[a, -1], [b, 1]]) {
    face([at(u, vn, ROOF), at(u, vs, ROOF), at(u, vs, es), at(u, vn, en)], 'mensaAlu', [[0, 0], [6, 0], [6, es - ROOF], [0, en - ROOF]], dir(k, 0));
    face([at(u, vn, en), at(u, vs, es), at(u, vr, rr)], 'wsiSlopeSouth', [[0, 0], [6, 0.45], [3, 1.7]], dir(k, 0));
  }
  m.thin(() => {
    box(20.5, -12.5, 24.9, -6.5, ROOF, 17.3, 'greySteel', 'chemistryGrille');          // a low plant deck west of it
    for (const [u0, u1] of [[39.5, 42], [47.5, 50]]) for (const [v0, v1] of [[-15, -13.5], [-6, -4.5]]) box(u0, v0, u1, v1, ROOF, ROOF + 0.35, 'whiteSteel');
    box(13, -9, 16, -7, ROOF, 18.0, 'greySteel');
    box(33.5, -9, 35.5, -6, ROOF, 18.4, 'greySteel', 'darkSteel');
    box(35.5, -6, 37.5, -3.5, ROOF, 18.57, 'whiteSteel');
    for (const [u, v, y] of [[34.0, -8.0, 21.3], [34.9, -7.0, 20.6], [34.4, -5.2, 19.6]]) { const c = W(u, v); m.column(c[0], c[1], 0.18, ROOF, y, 'greySteel', 8); }
    for (const [u0, u1] of [[5, 6.5], [9.5, 10.5], [14, 15.5]]) box(u0, -6.3, u1, -4.2, ROOF, 17.55, 'greySteel', 'mensaAlu');
  });
}

// ---------------------------------------------------------------- the spiral stair at the east end (photo 2008, laser)
// two turns of 16 steps round a pole, each ending at a landing that reaches west to a door in the end wall (photo: landings
// at about 7.4 and 10.4)
m.thin(() => {
  const cu = 58.75, cv = -1.8, r = 1.4, n = 16, step = 22.5 * Math.PI / 180, end = Math.PI;
  const P = (q, rr, y) => at(cu + rr * Math.cos(q), cv + rr * Math.sin(q), y);
  const c = W(cu, cv);
  m.column(c[0], c[1], 0.09, FOOT, LAND[1] + 1.1, 'mensaAlu', 8);
  let y0 = G;
  for (const ly of LAND) {
    const rise = (ly - y0) / n;
    for (let i = 0; i < n - 1; i++) {
      const q0 = end - (n - 1 - i) * step, q1 = q0 + step, y = y0 + (i + 1) * rise;
      face([P(q0, 0.08, y), P(q0, r, y), P(q1, r, y)], 'greySteel', [[0, 0], [r, 0], [r, 0.55]], [0, 1, 0]);
      face([P(q0, 0.08, y - 0.04), P(q0, r, y - 0.04), P(q1, r, y - 0.04)], 'greySteel', [[0, 0], [r, 0], [r, 0.55]], [0, -1, 0]);
      m.tube(P(q0, r, y + 0.95), P(q1, r, y + rise + 0.95), 0.025, 'mensaAlu', 4);
      if (i % 2 === 0) m.tube(P(q0, r - 0.03, y), P(q0, r - 0.03, y + 0.95), 0.012, 'mensaAlu', 3);
    }
    // the landing from the pole to the wall, with a railing on both sides
    const lp = rect(C1, cv - 1.0, cu, cv + 1.0);
    m.slab(Wp(lp), ly, 'chemistryGrille'); m.slab(Wp(lp), ly - 0.05, 'greySteel', { down: true });
    for (const v of [cv - 1.0, cv + 1.0]) {
      m.beam(at(C1, v, ly + 1.05), at(cu, v, ly + 1.05), 0.05, 0.05, 'mensaAlu');
      m.beam(at(C1, v, ly + 0.5), at(cu, v, ly + 0.5), 0.03, 0.03, 'mensaAlu');
    }
    y0 = ly;
  }
});

// ---------------------------------------------------------------- the container block south of it (LoD2 108698314)
{
  const hi = rect(6.3, 13.7, 24.5, 21.05), lo = rect(0.3, 13.7, 6.3, 18.6), HI = 10.21, LO = 7.21, F1 = 7.2;
  // white modules 2.43 m wide; a window in every other one on the long sides, a door to the stair on the east side
  const win = (L, y0s, every = 2) => {
    const out = [], k = Math.floor(L / 2.43);
    for (let i = 0; i < k; i += every) for (const y0 of y0s) out.push({ s0: i * 2.43 + 0.65, s1: i * 2.43 + 1.8, y0, y1: y0 + 1.15, depth: 0.06, mat: 'esohqWindow', side: 'whiteSteel' });
    return out;
  };
  const ring = clockwise(Wp(hi));
  // walls one by one, clockwise from the north-west corner: north, east, south, west
  const H = (a, b) => Wp([a, b]);
  m.wall(H([6.3, 13.7], [24.5, 13.7]), FOOT, HI, 'wsiContainer', { openings: win(18.2, [5.4, 8.3]) });
  m.wall(H([24.5, 13.7], [24.5, 21.05]), FOOT, HI, 'wsiContainer', { openings: [{ s0: 5.9, s1: 6.9, y0: F1 + 0.05, y1: F1 + 2.1, depth: 0.05, mat: 'greySteel', side: 'whiteSteel' }] });
  m.wall(H([24.5, 21.05], [6.3, 21.05]), FOOT, HI, 'wsiContainer', { openings: win(18.2, [5.4, 8.3]).map(o => ({ ...o, s0: o.s0 + 1.2, s1: o.s1 + 1.2 })) });
  m.wall(H([6.3, 21.05], [6.3, 18.6]), FOOT, HI, 'wsiContainer');
  m.wall(H([6.3, 18.6], [6.3, 13.7]), LO, HI, 'wsiContainer');
  m.roof(ring, HI - 0.15, 0.15, { top: 'frm2Membrane', wall: 'whiteSteel', cap: 'whiteSteel', t: 0.12 });
  const lr = clockwise(Wp(lo));
  m.wall(H([0.3, 13.7], [6.3, 13.7]), FOOT, LO, 'wsiContainer', { openings: win(6, [5.4]) });
  m.wall(H([6.3, 18.6], [0.3, 18.6]), FOOT, LO, 'wsiContainer', { openings: win(6, [5.4]) });
  m.wall(H([0.3, 18.6], [0.3, 13.7]), FOOT, LO, 'wsiContainer');
  m.roof(lr, LO - 0.15, 0.15, { top: 'frm2Membrane', wall: 'whiteSteel', cap: 'whiteSteel', t: 0.12 });
  m.foot.push(clockwise(Wp([[0.3, 13.7], [24.5, 13.7], [24.5, 21.05], [6.3, 21.05], [6.3, 18.6], [0.3, 18.6]])));
  // the steel stair up the east side to the upper floor: a flight rising south, a landing at the top
  m.thin(() => {
    const u0 = 24.55, u1 = 25.45, v0 = 14.9, v1 = 19.4, n = 16, rise = (F1 - G) / n, run = (v1 - v0) / n;
    for (let i = 0; i < n; i++) {
      const v = v0 + i * run, y = G + (i + 1) * rise;
      face([at(u0, v, y), at(u1, v, y), at(u1, v + run, y), at(u0, v + run, y)], 'chemistryGrille', [[0, 0], [0.9, 0], [0.9, run], [0, run]], [0, 1, 0]);
      face([at(u0, v, y - 0.03), at(u1, v, y - 0.03), at(u1, v + run, y - 0.03), at(u0, v + run, y - 0.03)], 'greySteel', [[0, 0], [0.9, 0], [0.9, run], [0, run]], [0, -1, 0]);
    }
    for (const u of [u0, u1]) m.beam(at(u, v0, G), at(u, v1, F1), 0.05, 0.22, 'greySteel');
    const land = rect(u0, v1, u1 + 0.3, 21.0);
    m.slab(Wp(land), F1, 'chemistryGrille'); m.slab(Wp(land), F1 - 0.05, 'greySteel', { down: true });
    m.beam(at(u1, v0, G + 1.0), at(u1, v1, F1 + 1.0), 0.05, 0.05, 'whiteSteel');
    m.beam(at(u1 + 0.3, v1, F1 + 1.0), at(u1 + 0.3, 21.0, F1 + 1.0), 0.05, 0.05, 'whiteSteel');
    m.beam(at(u0, 21.0, F1 + 1.0), at(u1 + 0.3, 21.0, F1 + 1.0), 0.05, 0.05, 'whiteSteel');
    for (const [u, v, y] of [[u1, v0, G], [u1, (v0 + v1) / 2, (G + F1) / 2], [u1 + 0.3, v1, F1], [u1 + 0.3, 21.0, F1], [u0, 21.0, F1]]) m.beam(at(u, v, FOOT + 3.5), at(u, v, y + 1.0), 0.05, 0.05, 'whiteSteel', { ends: false });
  });
}

// ---------------------------------------------------------------- the transformer house (LoD2 5323143) and the tank yard
{
  const tr = rect(72.5, -14.0, 77.5, 0.6), TOP = 7.5;
  // plain light walls, steel doors to the driveway on the west, a louvre band under the coping
  m.wall(Wp([[77.5, 0.6], [72.5, 0.6], [72.5, -14.0]]), FOOT, TOP, 'concrete', {
    openings: [{ s0: 5.0 + 3.0, s1: 5.0 + 4.3, y0: G + 0.02, y1: 6.5, depth: 0.05, mat: 'greySteel', side: 'greySteel' }, { s0: 5.0 + 9.0, s1: 5.0 + 10.3, y0: G + 0.02, y1: 6.5, depth: 0.05, mat: 'greySteel', side: 'greySteel' },
      { s0: 5.0 + 1.0, s1: 5.0 + 13.6, y0: 6.75, y1: 7.05, depth: 0.04, mat: 'lrzLouvre', side: 'greySteel' }],
  });
  m.wall(Wp([[72.5, -14.0], [77.5, -14.0], [77.5, 0.6]]), FOOT, TOP, 'concrete');
  m.roof(clockwise(Wp(tr)), TOP - 0.2, 0.2, { top: 'frm2Membrane', wall: 'greySteel', cap: 'greySteel', t: 0.15 });
  m.foot.push(clockwise(Wp(tr)));
  // the yard north of it: a low wall on the west, a steel fence round it (laser 7.6; photo 2012), two white tanks with domed
  // tops on legs and the vaporisers
  const yard = [[72.4, -14.0], [72.4, -27.6], [77.5, -27.6], [77.5, -14.0]], FY = 7.4;
  for (let i = 0; i + 1 < yard.length; i++) {
    const [a, b] = [yard[i], yard[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (const k of [1, -1]) face([at(...a, G - 0.1), at(...b, G - 0.1), at(...b, FY), at(...a, FY)], 'lrzMesh', [[0, 0], [L, 0], [L, FY - G], [0, FY - G]], dir(k * (b[1] - a[1]), -k * (b[0] - a[0])));
  }
  m.wall(Wp([[72.4, -14.0], [72.4, -27.6]]), FOOT, G + 0.5, 'concrete');
  m.thin(() => {
    for (let i = 0; i + 1 < yard.length; i++) {
      const [a, b] = [yard[i], yard[i + 1]], K = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.5));
      m.beam(at(...a, FY), at(...b, FY), 0.06, 0.06, 'greySteel');
      for (let k = 0; k <= K; k++) { const p = W(a[0] + (b[0] - a[0]) * k / K, a[1] + (b[1] - a[1]) * k / K); m.column(p[0], p[1], 0.04, G - 0.1, FY, 'greySteel', 6); }
    }
    for (const [u, v, r, y] of [[74.8, -16.0, 1.4, 12.8], [74.7, -21.0, 1.1, 11.55]]) {
      const c = W(u, v), y0 = G + 0.9;
      m.column(c[0], c[1], r, y0, y - r * 0.45, 'whiteSteel', 16);
      m.tube([c[0], y - r * 0.45, c[1]], [c[0], y, c[1]], r, 'whiteSteel', 16, { caps: true, r1: r * 0.45 });
      for (let k = 0; k < 4; k++) { const q = (k + 0.5) * Math.PI / 2, p = W(u + Math.cos(q) * r * 0.8, v + Math.sin(q) * r * 0.8); m.column(p[0], p[1], 0.08, G, y0 + 0.1, 'greySteel', 6); }
    }
    box(75.6, -25.8, 77.0, -23.0, G, 7.4, 'mensaAlu', 'greySteel');
    box(72.9, -26.8, 74.2, -24.6, G, 6.2, 'mensaAlu', 'greySteel');
  });
}

export default m;
