// frm2.mjs: FRM II, the research neutron source Heinz Maier-Leibnitz (1996-2004), and the halls of the Heinz
// Maier-Leibnitz Zentrum round it, modelled by hand: the reactor building (UJA), square below with glazed lean-to roofs in
// its corners and an octagon above under a shallow barrel roof; the white stack with red bands (UKA); the access building
// (UBA) north of it; the west neutron guide hall (UYH) between the reactor and the Atom-Ei, its concave west wall on the
// Atom-Ei's ring; the east guide hall (UYM) with its stair towers and its low annex. Form, sizes and sources:
// docs/buildings/frm2.md. Heights are world metres (470 m above sea level = 0).
//
// Everything is laid out in the reactor's own frame: u along its north wall (bearing 97.7 degrees, about east), v across
// it (about south), in metres from the reactor's north-west corner. The Atom-Ei's axis lies at u -92.1, v 21.17, on the
// guide hall's and the barrel's axis.
import { Model, arc, offset, DEG } from './kit.mjs';

const m = new Model('frm2', { replaces: ['DEBY_LOD2_5323135', 'DEBY_LOD2_108899868', 'DEBY_LOD2_108899869', 'DEBY_LOD2_108899873',
  'DEBY_LOD2_8486666'] });
const O = [549.8, -317.9], TURN = 7.73, CO = Math.cos(TURN * DEG), SI = Math.sin(TURN * DEG), FOOT = 0.6;   // ground 4.2-4.4
const EGG = [455.69, -309.31];                                 // the Atom-Ei's axis (atomei.mjs)
const W = (u, v) => [O[0] + u * CO - v * SI, O[1] + u * SI + v * CO];
const L = (x, z) => { const dx = x - O[0], dz = z - O[1]; return [dx * CO + dz * SI, -dx * SI + dz * CO]; };
const Wp = pts => pts.map(([u, v]) => W(u, v));
const Lp = pts => pts.map(([x, z]) => L(x, z));
const P = (u, v, y) => { const [x, z] = W(u, v); return [x, y, z]; };
const fl = f => (typeof f === 'function' ? (x, z) => f(...L(x, z)) : f);
const U = [CO, 0, SI], V = [-SI, 0, CO], UP = [0, 1, 0], DOWN = [0, -1, 0], neg = d => d.map(q => -q);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** A face turned so that its front looks along dir. */
function quad(pts, mat, dir, uvs, nrms) {
  const n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])), ok = dot(n, dir) >= 0;
  ok ? m.face(pts, mat, uvs, nrms) : m.face(pts.slice().reverse(), mat, uvs?.slice().reverse(), nrms?.slice().reverse());
}
/** Walls, slabs and boxes in the local frame; heights may be functions of (u, v). */
const wall = (path, y0, y1, mat, o = {}) => m.wall(Wp(path), fl(y0), fl(y1), mat, o);
const slab = (poly, y, mat, o = {}) => m.slab(Wp(poly), fl(y), mat, { ...o, holes: (o.holes ?? []).map(Wp), along: TURN * DEG });
const box = (u, v, y0, y1, w, d, mat) => { const [x, z] = W(u, v); m.box([x, (y0 + y1) / 2, z], [w, y1 - y0, d], mat, TURN); };
/** A parapet on the inside of an outline (local, the kit's clockwise order): its inner face and the coping. */
function parapet(path, y, top, { t = 0.3, closed = false, side = 'frm2Panel', cap = 'greySteel' } = {}) {
  const outer = Wp(closed ? [...path, path[0]] : path), inner = offset(Wp(path), -t, closed);
  if (closed) inner.push(inner[0]);
  m.wall(inner, y, top, side, { back: true });
  for (let i = 0; i + 1 < outer.length; i++) {
    const a = outer[i], b = outer[i + 1], c = inner[i + 1], d = inner[i];
    quad([[a[0], top, a[1]], [b[0], top, b[1]], [c[0], top, c[1]], [d[0], top, d[1]]], cap, UP);
  }
}
/** A strip laid on a wall, just in front of it: from (u0, v0) to (u1, v1), y0 to y1, out = the wall's outside (local). */
function strip(a, b, y0, y1, mat, out, d = 0.03) {
  const o = [out[0] * CO - out[1] * SI, 0, out[0] * SI + out[1] * CO], A = P(a[0], a[1], 0), B = P(b[0], b[1], 0);
  const p = (q, y) => [q[0] + o[0] * d, y, q[2] + o[2] * d], w = Math.hypot(B[0] - A[0], B[2] - A[2]);
  quad([p(A, y0), p(B, y0), p(B, y1), p(A, y1)], mat, o, [[0, 0], [w, 0], [w, y1 - y0], [0, y1 - y0]]);
}

// ================================================================ the reactor building (UJA)
// Laser 2022: the base is a square of 42.4 m (u 0-42.4, v 0-42.4); its corners are lean-to roofs, glazed, falling from
// 15.6 at the octagon to about 11.7 at the corner. The octagon's walls rise to the flat roofs at 31.95 (parapet 32.25)
// along the north and south; between them the barrel, axis along u, radius 31.95, crest 36.39 at v 21.17, from v 7.0 (a
// 1.1 m step over the north roof) to v 36.5 (0.5 m over the south roof). The gables (u 0 and 42.4) carry the barrel as a
// blue lunette over light panels; the barrel overhangs them by 0.6 m with a light fascia under a dark edge.
const S = 42.4, PAR = 32.25, FLAT = 31.95, VN = 7.0, VS = 36.5, VC = 21.17, RB = 31.95, YB = 36.39 - RB, OV = 0.6;
const bY = v => YB + Math.sqrt(Math.max(0, RB * RB - (v - VC) ** 2));
const CH = {                                                     // chamfers [from, to] and the corner each cuts off
  nw: [[0, VN], [6.8, 0], [0, 0]], ne: [[35.6, 0], [S, VN], [S, 0]],
  se: [[S, VS], [35.5, S], [S, S]], sw: [[6.9, S], [0, VS], [0, S]],
};
/** Height of a corner's lean-to roof: 15.6 along the chamfer, falling 0.82 m per metre towards the corner. */
const lean = ([a, b]) => (u, v) => { const du = b[0] - a[0], dv = b[1] - a[1]; return 15.6 - 0.82 * Math.abs(((u - a[0]) * dv - (v - a[1]) * du) / Math.hypot(du, dv)); };
// small windows on the north (2009 photo): [u0, u1, y0, y1]
const NORTH_WIN = [[28.45, 30.45, 27.4, 29.0], [26.2, 27.35, 27.6, 28.3], [21.45, 22.45, 27.7, 28.5], [29.45, 30.45, 22.9, 23.6], [10.25, 11.45, 27.4, 28.1]];
const win = (u0, list) => list.map(([a, b, y0, y1]) => ({ s0: a - u0, s1: b - u0, y0, y1, depth: 0.12, mat: 'glassDark', side: 'frm2Panel', sill: 'greySteel' }));
{
  // the base: outer walls of the square, up to the lean-to roofs in the corners, to the parapet or the gable between
  const nw = lean(CH.nw), ne = lean(CH.ne), se = lean(CH.se), sw = lean(CH.sw);
  wall([[0, 0], [6.8, 0]], FOOT, nw, 'frm2Panel', { v0: FOOT });
  wall([[6.8, 0], [35.6, 0]], 10.9, PAR, 'frm2Panel', { openings: win(6.8, NORTH_WIN), u0: -0.15, v0: FOOT });   // the access building covers it below
  wall([[35.6, 0], [S, 0], [S, VN]], FOOT, ne, 'frm2Panel', { v0: FOOT });
  wall([[S, VN], [S, VS]], FOOT, FLAT, 'frm2Gable', { u0: 1.7 });            // joints on the bands
  wall([[S, VS], [S, S], [35.5, S]], FOOT, se, 'frm2Panel', { v0: FOOT });
  wall([[35.5, S], [6.9, S]], FOOT, PAR, 'frm2Panel', { u0: -0.05 });
  wall([[6.9, S], [0, S], [0, VS]], FOOT, sw, 'frm2Panel', { v0: FOOT });
  wall([[0, VS], [0, VN]], FOOT, FLAT, 'frm2Gable', { u0: 0.6 });
  wall([[0, VN], [0, 0]], FOOT, nw, 'frm2Panel', { v0: FOOT });
  // the octagon's chamfers from the lean-to roofs up; the glazed lean-to roofs
  for (const k of ['nw', 'ne', 'se', 'sw']) { const [a, b, c] = CH[k]; wall([a, b], 15.3, PAR, 'frm2Panel', { v0: FOOT }); slab([a, b, c], lean(CH[k]), 'frm2SlopeGlass'); }
  // the navy bands: on the centre line and 9.5 m either side on the north and south, 10.6 m on the gables
  for (const u of [11.7, 21.2, 30.7]) { strip([u - 0.15, 0], [u + 0.15, 0], 11.6, PAR, 'frm2Band', [0, -1]); strip([u + 0.15, S], [u - 0.15, S], FOOT + 3.6, PAR, 'frm2Band', [0, 1]); }
  for (const v of [10.6, 21.2, 31.8]) { strip([0, v + 0.15], [0, v - 0.15], 15.6, FLAT, 'frm2Band', [-1, 0]); strip([S, v - 0.15], [S, v + 0.15], 10.2, FLAT, 'frm2Band', [1, 0]); }

  // the flat roofs along the north and south with their parapets
  const north = [[0, VN], [6.8, 0], [35.6, 0], [S, VN]], south = [[S, VS], [35.5, S], [6.9, S], [0, VS]];
  slab(north, FLAT, 'frm2Membrane');
  slab(south, FLAT, 'frm2Membrane');
  parapet(north, FLAT, PAR);
  parapet(south, FLAT, PAR);

  // the barrel: standing seams down the slope, the lunettes on the gables, the fascia and soffit round its edge
  const VB = Array.from({ length: 41 }, (_, i) => VN + (VS - VN) * i / 40);
  const nrm = v => { const a = (v - VC) / RB, b = (bY(v) - YB) / RB; return [V[0] * a, b, V[2] * a]; };
  let s = 0;
  for (let i = 0; i + 1 < VB.length; i++) {
    const a = VB[i], b = VB[i + 1], ya = bY(a), yb = bY(b), ds = Math.hypot(b - a, yb - ya);
    quad([P(-OV, a, ya), P(S + OV, a, ya), P(S + OV, b, yb), P(-OV, b, yb)], 'frm2Roof', UP,
      [[0, s], [S + 2 * OV, s], [S + 2 * OV, s + ds], [0, s + ds]], [nrm(a), nrm(a), nrm(b), nrm(b)]);
    s += ds;
    for (const [u, e, dir] of [[0, -OV, neg(U)], [S, S + OV, U]]) {
      const la = Math.max(FLAT, ya - 0.55), lb = Math.max(FLAT, yb - 0.55);
      if (la > FLAT + 1e-3 || lb > FLAT + 1e-3) quad([P(u, a, FLAT), P(u, b, FLAT), P(u, b, lb), P(u, a, la)], 'frm2Lunette', dir, [[a, 0], [b, 0], [b, lb - FLAT], [a, la - FLAT]]);
      quad([P(e, a, la), P(e, b, lb), P(e, b, yb - 0.12), P(e, a, ya - 0.12)], 'frm2Fascia', dir, [[a, 0], [b, 0], [b, yb - 0.12 - lb], [a, ya - 0.12 - la]]);
      quad([P(e, a, ya - 0.12), P(e, b, yb - 0.12), P(e, b, yb + 0.03), P(e, a, ya + 0.03)], 'darkSteel', dir);
      quad([P(u, a, la), P(e, a, la), P(e, b, lb), P(u, b, lb)], 'frm2Fascia', DOWN);   // soffit of the overhang
    }
  }
  // the barrel's step over the north roof and its end over the south roof
  for (const [v, dir] of [[VN, neg(V)], [VS, V]]) {
    const y = bY(v), f = Math.max(FLAT, y - 0.55);
    if (f > FLAT + 1e-3) quad([P(-OV, v, FLAT), P(S + OV, v, FLAT), P(S + OV, v, f), P(-OV, v, f)], 'frm2Gable', dir, [[0, 0], [S + 2 * OV, 0], [S + 2 * OV, f - FLAT], [0, f - FLAT]]);
    quad([P(-OV, v, f), P(S + OV, v, f), P(S + OV, v, y - 0.12), P(-OV, v, y - 0.12)], 'frm2Fascia', dir);
    quad([P(-OV, v, y - 0.12), P(S + OV, v, y - 0.12), P(S + OV, v, y + 0.03), P(-OV, v, y + 0.03)], 'darkSteel', dir);
  }
  m.thin(() => {                                                 // brackets under the edge, about every 2.6 m
    for (const [u, du] of [[0, -OV / 2], [S, OV / 2]]) for (let v = 8.2; v < VS - 1; v += 2.6) box(u + du, v, bY(v) - 0.5, bY(v) - 0.1, OV, 0.12, 'darkSteel');
  });
}

// the low box on the east side (laser 7.2) and the stair tower in the south-east corner (19.7)
m.block(Wp([[S, 22.9], [44.7, 22.9], [44.7, 29.0], [S, 29.0]]), FOOT, 7.2, { side: 'frm2Panel', top: 'bitumen' });
m.block(Wp([[S, VS], [S, 39.6], [38.95, 39.6]]), FOOT, 19.7, { side: 'frm2Panel', top: 'bitumen' });

// the caged ladder on the north-east chamfer, from a small platform at 18.4 up to the roof
m.thin(() => {
  const [a, b] = CH.ne, t = 0.72, l = Math.hypot(b[0] - a[0], b[1] - a[1]), along = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], out = [along[1], -along[0]];
  const at = d => [a[0] + (b[0] - a[0]) * t + out[0] * d, a[1] + (b[1] - a[1]) * t + out[1] * d], side = (q, k) => [q[0] + along[0] * k, q[1] + along[1] * k];
  for (const k of [-0.22, 0.22]) { const q = side(at(0.25), k); m.beam(P(q[0], q[1], 18.4), P(q[0], q[1], PAR + 1.0), 0.06, 0.06, 'greySteel'); }
  for (let y = 19.0; y < PAR + 0.8; y += 0.6) m.beam(P(...side(at(0.25), -0.22), y), P(...side(at(0.25), 0.22), y), 0.03, 0.03, 'greySteel', { ends: false });
  for (const [k, d] of [[-0.36, 0.5], [0.36, 0.5], [-0.3, 0.9], [0.3, 0.9], [0, 1.0]]) { const q = side(at(d), k); m.beam(P(q[0], q[1], 20.6), P(q[0], q[1], PAR + 1.0), 0.04, 0.04, 'greySteel', { ends: false }); }
  for (let y = 20.6; y < PAR + 1.1; y += 1.8) {
    const p0 = side(at(0.25), -0.36), p1 = side(at(1.0), -0.36), p2 = side(at(1.0), 0.36), p3 = side(at(0.25), 0.36);
    m.beam(P(...p0, y), P(...p1, y), 0.05, 0.05, 'greySteel', { ends: false });
    m.beam(P(...p1, y), P(...p2, y), 0.05, 0.05, 'greySteel', { ends: false });
    m.beam(P(...p2, y), P(...p3, y), 0.05, 0.05, 'greySteel', { ends: false });
  }
  const c0 = side(at(0), -0.9), c1 = side(at(0), 0.9), c2 = side(at(1.3), 0.9), c3 = side(at(1.3), -0.9);
  m.block(Wp([c0, c1, c2, c3]), 18.25, 18.4, { side: 'greySteel', top: 'greySteel', bottom: 'greySteel' });
  m.beam(P(...c3, 19.45), P(...c2, 19.45), 0.05, 0.05, 'greySteel');
  for (const q of [c3, c2]) m.beam(P(...q, 18.4), P(...q, 19.45), 0.05, 0.05, 'greySteel');
});

// ================================================================ the stack (UKA)
// Laser: a white tube 2.4 m across (2.65 m at the cap) at u 45.3, v 33.15 by the reactor's east wall, top 54.4. Two red
// bands of about 1.5 m under the cap (2009 photo), two platforms at 28.0 and 30.6 joining it to the reactor.
{
  const [x, z] = W(45.3, 33.15), t = (y0, y1, mat, r = 1.2, caps = false) => m.tube([x, y0, z], [x, y1, z], r, mat, 20, { caps });
  t(FOOT, 49.2, 'white'); t(49.2, 50.7, 'frm2Red', 1.205); t(50.7, 52.35, 'white'); t(52.35, 53.85, 'frm2Red', 1.205);
  t(53.85, 54.25, 'white', 1.32, true); t(54.25, 54.4, 'darkSteel', 1.33, true);
  m.thin(() => {
    m.beam([x + 0.6, 54.4, z + 0.9], [x + 0.6, 55.5, z + 0.9], 0.04, 0.04, 'darkSteel');
    m.beam([x - 0.5, 54.4, z - 0.8], [x - 0.5, 55.0, z - 0.8], 0.04, 0.04, 'darkSteel');
    const ring = arc(x, z, 1.2, 0, 360, 20).map(([a, b]) => L(a, b));
    for (const y of [28.0, 30.6]) {
      const deck = [[S, 31.4], [46.8, 31.4], [46.8, 35.2], [S, 35.2]];
      slab(deck, y, 'greySteel', { holes: [ring] });
      slab(deck, y - 0.15, 'greySteel', { holes: [ring], down: true });
      wall([[S, 31.4], [46.8, 31.4], [46.8, 35.2], [S, 35.2]], y - 0.15, y, 'greySteel');
      const rail = [[S, 31.4], [46.8, 31.4], [46.8, 35.2], [S, 35.2]].map(([u, v]) => P(u, v, y + 1.05));
      for (let i = 0; i < 3; i++) m.beam(rail[i], rail[i + 1], 0.05, 0.05, 'greySteel', { ends: false });
      for (const [u, v] of [[44.6, 31.4], [46.8, 31.4], [46.8, 33.3], [46.8, 35.2], [44.6, 35.2]]) m.beam(P(u, v, y), P(u, v, y + 1.05), 0.05, 0.05, 'greySteel', { ends: false });
    }
  });
  m.foot.push(arc(x, z, 1.25, 0, 360, 16).slice(0, -1));
}

// ================================================================ the access building (UBA)
// LoD2 outline, laser: roof 11.05, parapet 11.6, two plant boxes at 13.4 and 14.1. Grey-blue panels; on the north a few
// window groups and louvres (2009 photo), on the slanting north-west side a white fascia over a band of blue glass.
const ACC = [[-15.31, -2.06], [1.31, -18.64], [40.55, -18.72], [40.56, -4.5], [36.02, -0.04], [0, 0], [0.03, -2.02]];
{
  const g = (s0, s1, y0, y1, mat = 'glassDark') => ({ s0, s1, y0, y1, depth: 0.1, mat, side: 'frm2Access', sill: 'greySteel' });
  wall([ACC[0], ACC[1]], FOOT, 10.4, 'frm2Access', { openings: [g(0.8, 22.6, 7.0, 9.6, 'glassBlue')] });
  wall([ACC[0], ACC[1]], 10.4, 11.6, 'whitePanel');
  wall([ACC[1], ACC[2]], FOOT, 11.6, 'frm2Access', { openings: [
    g(8.6, 10.6, 4.4, 9.8, 'louvre'), g(12.4, 14.4, 4.4, 9.8, 'louvre'), g(17.6, 21.2, 7.3, 9.5), g(27.0, 33.0, 7.3, 9.5), g(23.0, 25.6, 4.4, 7.6, 'darkSteel')] });
  wall([ACC[2], ACC[3], ACC[4], ACC[5], ACC[6], ACC[0]], FOOT, 11.6, 'frm2Access', { openings: [g(4.0, 10.0, 7.3, 9.5)] });
  slab(ACC, 11.05, 'bitumen');
  parapet(ACC, 11.05, 11.6, { closed: true, side: 'frm2Access' });
  box(5.25, -3.8, 11.05, 13.45, 6.5, 2.8, 'greySteel');
  box(27.0, -9.8, 11.05, 14.1, 7.0, 2.4, 'greySteel');
  m.thin(() => {
    for (const [u, v, w, d, h] of [[14, -6, 2.4, 1.6, 1.4], [18, -6, 2.4, 1.6, 1.4], [33, -13.5, 3, 2, 1.2], [10, -14, 4, 1.2, 0.9], [20, -15, 1.6, 1.6, 1.1]]) box(u, v, 11.05, 11.05 + h, w, d, 'greySteel');
    for (const [u, v] of [[23, -4.2], [12.5, -9]]) { const [x, z] = W(u, v); m.tube([x, 11.05, z], [x, 13.2, z], 0.25, 'greySteel', 8, { caps: true }); }
  });
  m.foot.push(Wp(ACC));
}

// ================================================================ the west neutron guide hall (UYH)
// Laser: the central hall (v 7.94-34.39) under a very shallow gable (eaves 14.7, ridge 15.1 on the axis, parapet 15.6),
// its west wall concave on a circle of 27.9 m round the Atom-Ei's axis (the Atom-Ei's east link ends on it); the two
// wings either side (u -61.5 to 0) with green roofs at 11.25 and parapets at 11.57. The south wing runs on along the
// reactor's south-west corner to u 7.6.
{
  const A = 27.9, north = arc(EGG[0], EGG[1], A, 97.73, 69.4, 8), south = arc(EGG[0], EGG[1], A, 126.0, 97.73, 8);
  const nL = Lp(north), sL = Lp(south), NW = nL.at(-1), SW = sL[0];
  const ridge = (u, v) => 15.1 - 0.4 * Math.min(1, Math.abs(v - VC) / 13.23);
  // the central hall: walls, the dark glass band over the Atom-Ei's ring (2009 photo from the west), the roof in two halves
  const hall = [[0, 7.94], [0, 34.39], ...sL, ...nL.slice(1)];
  const arcPath = [...sL, ...nL.slice(1)], arcLen = arcPath.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - arcPath[i - 1][0], p[1] - arcPath[i - 1][1]) : 0), 0);
  wall(arcPath, FOOT, 15.6, 'frm2Hall', { round: true, openings: [
    { s0: 0.6, s1: arcLen * 0.29, y0: 8.9, y1: 10.9, depth: 0.12, mat: 'glassDark', side: 'frm2Hall', sill: 'greySteel' },
    { s0: arcLen * 0.71, s1: arcLen - 0.6, y0: 8.9, y1: 10.9, depth: 0.12, mat: 'glassDark', side: 'frm2Hall', sill: 'greySteel' }] });
  wall([NW, [0, 7.94]], FOOT, 15.6, 'frm2Hall');
  wall([[0, 34.39], SW], FOOT, 15.6, 'frm2Hall');
  slab([...nL, [0, 7.94], [0, VC]], ridge, 'frm2Membrane');
  slab([[0, VC], [0, 34.39], ...sL], ridge, 'frm2Membrane');
  parapet(hall, 14.7, 15.6, { closed: true, side: 'frm2Hall' });
  // the wings
  const nwing = [[-61.5, -2.04], [0, -2.02], [0, 7.94], [-61.5, 7.94]];
  const swing = [[-61.5, 34.39], [0, 34.39], [0, S], [7.6, S], [7.6, 44.39], [-61.5, 44.39]];
  const band = (s0, s1) => ({ s0, s1, y0: 6.6, y1: 8.6, depth: 0.12, mat: 'glassDark', side: 'frm2Hall', sill: 'greySteel' });
  wall([[-61.5, 7.94], [-61.5, -2.04], [-15.31, -2.06]], FOOT, 11.57, 'frm2Hall', { openings: [band(1.5, 8.5), band(11.5, 55.5)] });
  wall([[7.6, S], [7.6, 44.39], [-61.5, 44.39], [-61.5, 34.39]], FOOT, 11.55, 'frm2Hall', { openings: [band(4, 66), band(72.5, 79.5)] });
  slab(nwing, 11.25, 'sedum');
  slab(swing, 11.22, 'sedum');
  parapet([[-61.5, 7.94], [-61.5, -2.04], [0, -2.02]], 11.25, 11.57, { side: 'frm2Hall' });
  parapet([[7.6, S], [7.6, 44.39], [-61.5, 44.39], [-61.5, 34.39]], 11.22, 11.55, { side: 'frm2Hall' });
  m.thin(() => {
    for (let u = -35.5; u < -15; u += 5) { box(u, 4.6, 11.25, 11.85, 1.3, 1.3, 'whitePanel'); box(u, 37.4, 11.22, 11.82, 1.3, 1.3, 'whitePanel'); }
    const [x, z] = W(-42.4, 5.66); m.tube([x, 11.25, z], [x, 18.5, z], 0.35, 'greySteel', 10, { caps: true });
  });
  m.foot.push(Wp([[-61.5, -2.04], [0.03, -2.02], [0, 0], [0, S], [7.6, S], [7.6, 44.39], [-61.5, 44.39], [-61.5, 34.39], ...sL, ...nL.slice(1), [-61.5, 7.94]]));
}

// ================================================================ the east neutron guide hall (UYM)
// Laser: the hall u 49.6-70.3, v -35 to 56.9, green roof 18.8, parapet 19.05, plant boxes up to 21; stair towers on its
// west side (24.0); a walkway at 15.05 along the west side between them, its railing posts at 16.1, the window band above
// it (2009 photo); the annex (10.15) in the corner between the access building and the reactor. The 2009 photo shows the
// north end: grey-blue panels below the walkway, white above, the north stair tower white with a dark curtain wall on its
// west side. The east and south sides are not on any photo; the model gives them the west side's two tones.
{
  const H = [[49.6, -35.0], [70.3, -35.0], [70.3, 56.9], [49.6, 56.9]], LOW = 14.8;
  const g = (s0, s1, y0, y1, side) => ({ s0, s1, y0, y1, depth: 0.12, mat: 'glassDark', side, sill: 'greySteel' });
  wall([H[0], H[1]], FOOT, LOW, 'frm2Access', { openings: [g(2.0, 18.7, 6.6, 8.2, 'frm2Access'), g(2.0, 18.7, 10.4, 12.0, 'frm2Access')] });
  wall([H[1], H[2], H[3], H[0]], FOOT, LOW, 'frm2Access');
  wall([H[0], H[1]], LOW, 19.05, 'frm2White', { openings: [g(2.0, 18.7, 15.6, 17.6, 'frm2White')] });
  wall([H[1], H[2], H[3]], LOW, 19.05, 'frm2White');
  wall([H[3], H[0]], LOW, 19.05, 'frm2White', { openings: [g(15.1, 76.8, 15.6, 17.6, 'frm2White')] });
  slab(H, 18.8, 'sedum');
  parapet(H, 18.8, 19.05, { closed: true, t: 0.35, side: 'frm2White' });
  const walk = [[48.3, -19.9], [49.6, -19.9], [49.6, 41.8], [48.3, 41.8]];
  m.block(Wp(walk), 14.8, 15.05, { side: 'greySteel', top: 'greySteel', bottom: 'greySteel' });
  m.thin(() => {
    m.beam(P(48.35, -19.9, 16.1), P(48.35, 41.8, 16.1), 0.05, 0.06, 'greySteel');
    m.beam(P(48.35, -19.9, 15.6), P(48.35, 41.8, 15.6), 0.03, 0.03, 'greySteel', { ends: false });
    for (let v = -19.9; v < 41.9; v += 3.86) m.beam(P(48.35, v, 15.05), P(48.35, v, 16.1), 0.05, 0.05, 'greySteel', { ends: false });
  });
  for (const [v0, v1, glass] of [[-32.8, -19.9, true], [41.8, 54.8, false]]) {
    const T = [[47.5, v0], [51.8, v0], [51.8, v1], [47.5, v1]];
    wall(T, FOOT, 24.25, 'frm2White', { closed: true, openings: glass ? [{ s0: 22.1, s1: 31.1, y0: 4.4, y1: 15.0, depth: 0.15, mat: 'glassTall', side: 'frm2White', sill: 'greySteel' }] : [] });
    slab(T, 24.0, 'frm2Membrane');
    parapet(T, 24.0, 24.25, { closed: true, side: 'frm2White' });
  }
  const annex = [[38.26, 0.06], [49.6, -12.3], [49.6, 23.0], [42.47, 22.9], [S, 0]];
  wall([annex[0], annex[1]], FOOT, 10.45, 'frm2Access', { openings: [g(3, 13, 6.6, 8.8, 'frm2Access')] });
  wall([annex[1], annex[2], annex[3], annex[4], annex[0]], FOOT, 10.45, 'frm2Access');
  slab(annex, 10.15, 'bitumen');
  parapet(annex, 10.15, 10.45, { closed: true, side: 'frm2Access' });
  m.thin(() => {
    for (const [u, v, w, d] of [[59.5, -21, 3, 6], [59.5, -9, 3, 4], [60, 9, 2.4, 2.4], [60, 30, 2.4, 2.4], [59.5, 48, 3, 3], [64, 51, 2, 2]]) box(u, v, 18.8, 20.8, w, d, 'whitePanel');
  });
  m.foot.push(Wp([[49.6, -35.0], [70.3, -35.0], [70.3, 56.9], [49.6, 56.9], [49.6, 54.8], [47.5, 54.8], [47.5, 41.8], [49.6, 41.8], [49.6, 23.0],
    [S, 22.9], [S, 0], [38.26, 0.06], [49.6, -12.3], [49.6, -19.9], [47.5, -19.9], [47.5, -32.8], [49.6, -32.8]]));
}

// the reactor's footprint, with the low box on its east side
m.foot.push(Wp([[0, 0], [S, 0], [S, 22.9], [44.7, 22.9], [44.7, 29.0], [S, 29.0], [S, S], [0, S]]));

export default m;
