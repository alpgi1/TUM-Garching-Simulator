// mpq.mjs: the Max Planck Institute of Quantum Optics (MPQ), Hans-Kopfermann-Straße 1 (1986), modelled by hand. Form, sizes
// and sources: docs/buildings/mpq.md. Heights are world metres (470 m above sea level = 0).
//
// A three-storey double comb clad in silver metal panels: a west and an east wing joined round a court open to the north
// and one open to the south, a taller central hall between them, and in the east a pointed prow with a low glazed entrance
// hall under a green roof against it. Every wing carries a glass lantern along its middle; glazed bands with dark roofs
// climb from the wings to the hall, whose east end is an arrow-shaped plant deck, and round that arrow a glass slope takes
// the east lantern's place. The ground floor is glazed, with a glass canopy along the south-east faces; the upper floors
// have groups of tall windows under dark ledges. The north-east head is a later block in darker panels.
import { Model, clockwise, offset, turn } from './kit.mjs';

const m = new Model('mpq', { replaces: ['DEBY_LOD2_14766508', 'DEBY_LOD2_105263848'] });

// the plan's own frame: u along the arms (east, turned 8.35 degrees south), v along the wings (south), from the west wing's
// north-west corner (LoD2)
const A = 8.35 * Math.PI / 180, O = [-109.6, 353.0], E = [Math.cos(A), Math.sin(A)], S = [-Math.sin(A), Math.cos(A)];
const W = (u, v) => [O[0] + u * E[0] + v * S[0], O[1] + u * E[1] + v * S[1]], Wp = ring => ring.map(([u, v]) => W(u, v));
const at = (u, v, y) => { const p = W(u, v); return [p[0], y, p[1]]; };

const FOOT = 2.2;                        // walls start below the ground (5.7-6.9)
const ROOF = 15.75, TOP = 16.2;          // the wings: gravel roof and coping (laser)
const LIT = 18.1, LB = 3.15, LT = 1.25;  // the lanterns: top height, half widths at the base and at the top (laser sections)
const HALL = { u0: 5.3, u1: 62.9, v0: 35.8, v1: 51.6, roof: 19.8, top: 20.2 };
const BAND = 18.4;                       // the dark roofs beside the hall and round its arrow (laser 18.1-18.4)
const LOW = 10.25, LOWTOP = 10.5;        // the entrance hall in front of the prow: green roof and coping (laser)

// the wings, clockwise from the west wing's south-west corner; the courts are notches of the outline, the prow points east
const MAIN = [[0, 82.7], [0, 51.6], [HALL.u0, 51.6], [HALL.u0, 35.8], [0, 35.8], [0, 0], [19, 0], [19, 16.6], [21.5, 19.4], [54.3, 19.4], [56.9, 16.7],
  [56.9, 0.2], [75.6, 0.2], [75.6, 28.1], [91.0, 43.5], [75.6, 58.9], [75.6, 97.2], [56.8, 97.2], [56.8, 70.9], [54.1, 68.3], [21.6, 68.3],
  [18.9, 70.9], [18.9, 82.6]];
const HEAD = [[60, 0.2], [60, -22.2], [65.2, -22.2], [65.2, -25.7], [75.9, -25.7], [75.9, 0.2]];
const ENTRY = [[81.6, 34.1], [87.5, 28.2], [102.45, 43.15], [87.55, 58.05], [82.0, 52.5], [91.0, 43.5]];
// the hall's east end: an arrow-shaped plant deck behind walls as high as the hall's, and round it the dark band and its glass
// slope round it (laser: deck 18.6, coping 20.3, band 18.4, glass down to the wings' roof 3.3 m out)
const ARROW = [[HALL.u1, HALL.v0], [69.6, HALL.v0], [76.9, 43.1], [68.4, HALL.v1], [HALL.u1, HALL.v1]], DECK = 18.6;
// the band's edge and the glass foot: u - v on the north side, u + v on the south side
const RIDGE = { n: 35.78, s: 121.98 }, FOOTL = { n: 38.47, s: 124.67 };

/** A face whose normal is turned towards `want` (a world direction). */
function face(pts, mat, uvs, want) {
  const a = pts[0], b = pts[1], c = pts[2], n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
  if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) m.face(pts.slice().reverse(), mat, uvs && uvs.slice().reverse());
  else m.face(pts, mat, uvs);
}

/** Openings along a path: on every segment at least minLen long, per row one ribbon or single windows `every` metres. */
function windows(path, rows, { margin = 0.6, minLen = 2.5, every = 0, w = 1.2, depth = 0.15, side } = {}) {
  const out = []; let s = 0;
  for (let i = 1; i < path.length; i++) {
    const L = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
    if (L >= minLen) for (const [y0, y1, mat, ev = every, ww = w] of rows) {
      if (ev > 0) { const n = Math.max(0, Math.floor((L - 2 * margin + ev - ww) / ev)); const s0 = s + (L - (n - 1) * ev - ww) / 2; for (let k = 0; k < n; k++) out.push({ s0: s0 + k * ev, s1: s0 + k * ev + ww, y0, y1, depth, mat, side }); }
      else out.push({ s0: s + margin, s1: s + L - margin, y0, y1, depth, mat, side });
    }
    s += L;
  }
  return out;
}

/** Along every segment of a closed ring (clockwise): a strip from the wall at y0 out by d to y1 (canopies and ledges). */
function strips(ring, y0, y1, d, mat, { minLen = 3, inset = 0.3 } = {}) {
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < minLen) continue;
    const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [t[1], -t[0]], p = [a[0] + t[0] * inset, a[1] + t[1] * inset], q = [b[0] - t[0] * inset, b[1] - t[1] * inset];
    const pts = [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0] + n[0] * d, y1, q[1] + n[1] * d], [p[0] + n[0] * d, y1, p[1] + n[1] * d]];
    face(pts, mat, [[0, 0], [L, 0], [L, d], [0, d]], [n[0] * (y0 - y1 + 1e-3), d, n[1] * (y0 - y1 + 1e-3)]);
  }
}

/** A glass lantern along a centre line (frame points): sloping glass sides and top, closed ends. */
function lantern(line, mat = 'frm2SlopeGlass') {
  const c = Wp(line), L1 = offset(c, LB), L2 = offset(c, -LB), T1 = offset(c, LT), T2 = offset(c, -LT);
  const P = (p, y) => [p[0], y, p[1]];
  for (let i = 0; i + 1 < c.length; i++) {
    const d = [c[i + 1][0] - c[i][0], c[i + 1][1] - c[i][1]], len = Math.hypot(...d), n = [d[1] / len, -d[0] / len];
    face([P(L1[i], ROOF), P(L1[i + 1], ROOF), P(T1[i + 1], LIT), P(T1[i], LIT)], mat, [[0, 0], [len, 0], [len, 3], [0, 3]], [n[0], 1, n[1]]);
    face([P(T1[i], LIT), P(T1[i + 1], LIT), P(T2[i + 1], LIT), P(T2[i], LIT)], mat, [[0, 0], [len, 0], [len, 2.5], [0, 2.5]], [0, 1, 0]);
    face([P(T2[i], LIT), P(T2[i + 1], LIT), P(L2[i + 1], ROOF), P(L2[i], ROOF)], mat, [[0, 3], [len, 3], [len, 0], [0, 0]], [-n[0], 1, -n[1]]);
  }
  for (const [i, k] of [[0, -1], [c.length - 1, 1]]) {
    const j = i - k, d = [c[i][0] - c[j][0], c[i][1] - c[j][1]], len = Math.hypot(...d);
    face([P(L1[i], ROOF), P(L2[i], ROOF), P(T2[i], LIT), P(T1[i], LIT)], 'frm2Panel', [[0, 0], [6.3, 0], [4.4, 2.35], [1.9, 2.35]], [d[0] / len, 0, d[1] / len]);
  }
}

// ---------------------------------------------------------------- the wings: walls, canopies, ledges, roof
{
  const ring = clockwise(Wp(MAIN)), path = [...ring, ring[0]];
  // a glazed ground floor; two floors of tall windows in groups of three, every 3.6 m (photos 2015)
  const openings = windows(path, [[5.0, 8.7, 'mensaGlassLow'], [10.0, 12.4, 'physicsGlass', 3.6, 2.7], [13.3, 15.5, 'physicsGlass', 3.6, 2.7]], { side: 'frm2Panel', depth: 0.2 });
  m.wall(path, FOOT, TOP, 'frm2Panel', { openings, v0: 6 });
  m.roof(ring, ROOF, TOP - ROOF, { top: 'gravel', wall: 'frm2Panel', cap: 'greySteel', t: 0.4 });
  m.foot.push(ring);
  m.thin(() => {
    strips(ring, 12.75, 12.75, 0.6, 'darkSteel');            // dark ledges over the windows
    strips(ring, 15.75, 15.75, 0.5, 'darkSteel');
    // the glass canopy over the ground floor, only along the prow's south-east face and the south-east wing (laser 8.4-8.9)
    const run = [[82.0, 52.5], [75.6, 58.9], [75.6, 97.2]], c = Wp(turn(Wp(MAIN)) > 0 ? run : run.slice().reverse()), o = offset(c, 2.0);
    for (let i = 0; i + 1 < c.length; i++) {
      const L = Math.hypot(c[i + 1][0] - c[i][0], c[i + 1][1] - c[i][1]);
      face([[c[i][0], 8.9, c[i][1]], [c[i + 1][0], 8.9, c[i + 1][1]], [o[i + 1][0], 8.5, o[i + 1][1]], [o[i][0], 8.5, o[i][1]]], 'frm2SlopeGlass', [[0, 0], [L, 0], [L, 2], [0, 2]], [0, 1, 0]);
    }
    // the yellow awning on it south of the prow (drone photos 2016)
    face([at(75.65, 59.5, 9.6), at(75.65, 72.5, 9.6), at(78.6, 72.5, 8.0), at(78.6, 59.5, 8.0)], 'exzYellow', [[0, 0], [13, 0], [13, 3.4], [0, 3.4]], [E[0], 1, E[1]]);
  });
}

// ---------------------------------------------------------------- the north-east head: darker panels, ribbons
{
  const ring = clockwise(Wp(HEAD)), path = [...ring, ring[0]];
  m.wall(path, FOOT, TOP, 'greyPanel', { openings: windows(path, [[6.4, 9.0, 'physicsGlass'], [10.1, 12.3, 'physicsGlass'], [13.3, 15.5, 'physicsGlass']], { side: 'greyPanel', minLen: 4, margin: 1.0 }), v0: 6 });
  m.roof(ring, ROOF, TOP - ROOF, { top: 'gravel', wall: 'greyPanel', cap: 'greySteel', t: 0.4 });
  m.foot.push(ring);
}

// ---------------------------------------------------------------- the central hall, its arrow-shaped east end, the bands
{
  const { u0, u1, v0, v1, roof, top } = HALL, ring = clockwise(Wp([[u0, v1], [u0, v0], [u1, v0], [u1, v1]]));
  // the west end is an outside wall from the ground; the long sides and the arrow rise from the bands (laser: coping 20.3)
  m.wall([W(u0, v1), W(u0, v0)], TOP, top, 'frm2Panel', { v0: 6 });          // over the wings' wall on the same line
  const run = [[u0, v0], ...ARROW.slice(1, 4), [u0, v1]];
  m.wall(Wp(turn(Wp(ARROW)) > 0 ? run : run.slice().reverse()), ROOF, top, 'frm2Panel', { v0: 6 });
  m.roof(ring, roof, top - roof, { top: 'gravel', wall: 'frm2Panel', cap: 'greySteel', t: 0.4 });
  m.roof(Wp(ARROW), DECK, top - DECK, { top: 'gravel', wall: 'frm2Panel', cap: 'greySteel', t: 0.4 });
  // the bands: glass slopes up from the arms' roofs, then a dark roof to the hall; from the west lantern's top to the east one's
  const ue = 66.1 + LT, uw = 8.85 + LT;
  for (const [vs, vt, vh, k] of [[25.5, 27.3, v0, -1], [61.6, 59.2, v1, 1]]) {
    face([at(uw, vs, ROOF), at(ue, vs, ROOF), at(ue, vt, BAND), at(uw, vt, BAND)], 'frm2SlopeGlass', [[0, 0], [ue - uw, 0], [ue - uw, 3], [0, 3]], [S[0] * k, 1, S[1] * k]);
    face([at(uw, vt, BAND), at(ue, vt, BAND), at(ue, vh, BAND), at(uw, vh, BAND)], 'bitumen', [[0, 0], [ue - uw, 0], [ue - uw, 8], [0, 8]], [0, 1, 0]);
    for (const [u, dir] of [[uw, -1], [ue, 1]]) face([at(u, vs, ROOF), at(u, vh, ROOF), at(u, vh, BAND), at(u, vt, BAND)], 'frm2Panel', [[0, 0], [8, 0], [8, 2.6], [0, 2.6]], [E[0] * dir, 0, E[1] * dir]);
  }
  // round the arrow: the dark band between its walls and the edge, the glass slope from the edge down to the wings' roof
  const nd = (d, c) => [(c + d) / 2, (c - d) / 2];              // frame point from u - v = d and u + v = c
  const tipR = nd(RIDGE.n, RIDGE.s), tipF = nd(FOOTL.n, FOOTL.s);
  const rN = [ue, ue - RIDGE.n], fN = [66.1 + LB, 66.1 + LB - FOOTL.n], rS = [ue, RIDGE.s - ue], fS = [66.1 + LB, FOOTL.s - 66.1 - LB];
  m.slab(Wp([rN, tipR, ARROW[2], ARROW[1], [ue, v0]]), BAND, 'bitumen');
  m.slab(Wp([[ue, v1], ARROW[3], ARROW[2], tipR, rS]), BAND, 'bitumen');
  const P = (q, y) => at(q[0], q[1], y);
  face([P(fN, ROOF), P(tipF, ROOF), P(tipR, BAND), P(rN, BAND)], 'frm2SlopeGlass', [[0, 0], [17, 0], [17, 3], [0, 3]], [1, 1, -1]);
  face([P(tipF, ROOF), P(fS, ROOF), P(rS, BAND), P(tipR, BAND)], 'frm2SlopeGlass', [[0, 0], [17, 0], [17, 3], [0, 3]], [1, 1, 1]);
  // small domes on the hall roof; plant and the blue tank on the deck (laser 21.5 and 23.5)
  m.thin(() => {
    for (let i = 0; i < 8; i++) { const c = W(12 + i * 6.5, 40 + (i % 2) * 7); m.block([[c[0] - 0.6, c[1] - 0.6], [c[0] + 0.6, c[1] - 0.6], [c[0] + 0.6, c[1] + 0.6], [c[0] - 0.6, c[1] + 0.6]], roof, roof + 0.45, { side: 'whiteSteel', top: 'whiteSteel' }); }
    m.block(Wp([[66.4, 38.4], [69.4, 38.4], [69.4, 42.4], [66.4, 42.4]]), DECK, 21.5, { side: 'greySteel', top: 'darkSteel' });
    const t = W(70.4, 41.5); m.column(t[0], t[1], 1.2, DECK, 23.4, 'frm2Lunette', 14);
  });
}

// ---------------------------------------------------------------- the lanterns along the wings
lantern([[8.85, 1.5], [8.85, HALL.v0]]);
lantern([[8.85, HALL.v1], [8.85, 81.2]]);
lantern([[66.1, 1.0], [66.1, 66.1 + LT - RIDGE.n]]);                 // the east wing's, broken by the band round the arrow
lantern([[66.1, RIDGE.s - 66.1 - LT], [66.1, 95.8]]);

// ---------------------------------------------------------------- the low entrance hall in front of the prow
{
  const ring = clockwise(Wp(ENTRY));
  // the four outer faces from the prow round to the prow, in the ring's (clockwise) order
  const fr = turn(Wp(ENTRY)) > 0 ? ENTRY.slice(0, 5) : ENTRY.slice(0, 5).reverse(), path = Wp(fr);
  const sAt = q => {                       // distance along the path of a frame point on it
    let s = 0;
    for (let i = 1; i < fr.length; i++) {
      const a = fr[i - 1], b = fr[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / (L * L);
      if (t >= 0 && t <= 1 && Math.abs((q[0] - a[0]) * (b[1] - a[1]) - (q[1] - a[1]) * (b[0] - a[0])) / L < 1e-3) return s + t * L;
      s += L;
    }
    throw new Error('mpq: point not on the entrance path');
  };
  // glass from the ground to just under the coping, a transom 0.75 m below its top, solid corners; on the north-east face
  // a broad pier 13.6 m from the east corner and the doors beside it (MPQ 20151021 01)
  const NE = ENTRY[1], EC = ENTRY[2], k = 13.6 / Math.hypot(NE[0] - EC[0], NE[1] - EC[1]);
  const pier = [EC[0] + (NE[0] - EC[0]) * k, EC[1] + (NE[1] - EC[1]) * k], sp = sAt(pier), dir = sAt(NE) > sp ? 1 : -1;
  const G0 = 5.9, G1 = 9.15, T0 = 9.25, T1 = 9.95, gl = { depth: 0.12, mat: 'mpqGlass', side: 'frm2Panel' }, openings = [];
  // a second door on the south-east face, 1 m from the east corner, where the path from the south arrives (drone photos 2016)
  const SEd = ENTRY[3], e1 = sAt(EC), e2 = sAt(SEd), u2 = (e2 - e1) / Math.abs(e2 - e1), q0 = e1 + u2 * 1.0, q1 = e1 + u2 * 3.1;
  const door2 = [Math.min(q0, q1), Math.max(q0, q1)];
  let s = 0;
  for (let i = 1; i < path.length; i++) {
    const L = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]), a = s + 0.45, b = s + L - 0.45;
    openings.push({ s0: a, s1: b, y0: T0, y1: T1, ...gl });
    if (sp > a && sp < b) {                // glass on the east corner's side of the pier, doors and glass on the other
      const lo = dir > 0 ? sp + 0.45 : sp - 2.55, hi = lo + 2.1;
      if (dir > 0) openings.push({ s0: a, s1: sp - 0.45, y0: G0, y1: G1, ...gl }, { s0: hi + 0.1, s1: b, y0: G0, y1: G1, ...gl });
      else openings.push({ s0: sp + 0.45, s1: b, y0: G0, y1: G1, ...gl }, { s0: a, s1: lo - 0.1, y0: G0, y1: G1, ...gl });
      openings.push({ s0: lo, s1: hi, y0: G0, y1: 8.3, depth: 0.12, mat: 'glassDoor', side: 'frm2Panel' }, { s0: lo, s1: hi, y0: 8.4, y1: G1, ...gl });
    } else if (door2[0] > a - 1 && door2[1] < b + 1) {
      const [lo, hi] = door2;
      openings.push({ s0: a, s1: lo - 0.1, y0: G0, y1: G1, ...gl }, { s0: hi + 0.1, s1: b, y0: G0, y1: G1, ...gl });
      openings.push({ s0: lo, s1: hi, y0: G0, y1: 8.3, depth: 0.12, mat: 'glassDoor', side: 'frm2Panel' }, { s0: lo, s1: hi, y0: 8.4, y1: G1, ...gl });
    } else openings.push({ s0: a, s1: b, y0: G0, y1: G1, ...gl });
    s += L;
  }
  m.wall(path, FOOT, LOWTOP, 'frm2Panel', { openings, v0: 6 });
  m.roof(ring, LOW, LOWTOP - LOW, { top: 'sedum', wall: 'frm2Panel', cap: 'greySteel', t: 0.35 });
  m.foot.push(ring);
  { // the pier stands a little proud of the glass
    const p = W(...pier), t = [(EC[0] - NE[0]), (EC[1] - NE[1])], tl = Math.hypot(...t), tu = [t[0] / tl, t[1] / tl], nu = [tu[1], -tu[0]];
    const wt = [E[0] * tu[0] + S[0] * tu[1], E[1] * tu[0] + S[1] * tu[1]], wn = [E[0] * nu[0] + S[0] * nu[1], E[1] * nu[0] + S[1] * nu[1]];
    const q = (a, b) => [p[0] + wt[0] * a + wn[0] * b, p[1] + wt[1] * a + wn[1] * b];
    m.block(clockwise([q(-0.45, -0.1), q(0.45, -0.1), q(0.45, 0.3), q(-0.45, 0.3)]), FOOT, LOWTOP, { side: 'frm2Panel', top: 'greySteel' });
  }
  // the green roof in fields between raised metal frames (aerial photo): three along the north-east edge, two beyond the
  // prow's tip; given by u - v and u + v
  m.thin(() => {
    const nd = (d, c) => [(c + d) / 2, (c - d) / 2], y = (LOW + LOWTOP) / 2 + 0.1;
    for (const [d0, c0, d1, c1] of [[59.3, 125.1, 47.5, 125.1], [59.3, 134.5, 47.5, 134.5], [47.5, 134.5, 47.5, 145.6], [47.5, 140.0, 29.5, 140.0]]) {
      const a = nd(d0, c0), b = nd(d1, c1); m.beam(at(a[0], a[1], y), at(b[0], b[1], y), 0.6, 0.4, 'frm2Panel');
    }
  });
}

export default m;
