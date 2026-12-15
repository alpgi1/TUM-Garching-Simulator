// atomei.mjs: the Atom-Ei, the first research reactor of Germany (FRM, Gerhard Weber, 1956-57), modelled by hand: the
// egg of aluminium standing-seam strips, the flat ring building round it with four wedges, the glazed lean-to canopy all
// round. Form, sizes and sources: docs/buildings/atom-ei.md. Heights are world metres (470 m above sea level = 0).
//
// Everything is laid out round the egg's axis: polar(r, a) with a compass angle a (0 north, clockwise). The egg is a lathe
// through the laser profile; each of its 160 strips is its own column of faces, so that the strip's panel joints can be
// staggered against its neighbours' (v offset per strip) and its shade can differ (one of three surfaces).
import { Model, polar, arc, smooth, DEG } from './kit.mjs';

const m = new Model('atomei', { replaces: ['DEBY_LOD2_5284450', 'DEBY_LOD2_108698323', 'DEBY_LOD2_108698332', 'DEBY_LOD2_108698333',
  'DEBY_LOD2_108698338', 'DEBY_LOD2_108698339', 'DEBY_LOD2_108698340'] });
const C = [455.69, -309.31], FOOT = 0.5, G = 4.15;          // the egg's axis; walls start 3.6 m below the ground (4.0-4.2)
const at = (r, a) => polar(C[0], C[1], r, a);
const P = (r, a, y) => { const [x, z] = at(r, a); return [x, y, z]; };
const rOf = (x, z) => Math.hypot(x - C[0], z - C[1]);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** A face turned so that its front looks along dir. */
function quad(pts, mat, uvs, dir, nrms) {
  const n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])), ok = dot(n, dir) >= 0;
  ok ? m.face(pts, mat, uvs, nrms) : m.face(pts.slice().reverse(), mat, uvs?.slice().reverse(), nrms?.slice().reverse());
}
/** The outward horizontal direction at compass angle a. */
const out = a => [Math.sin(a * DEG), 0, -Math.cos(a * DEG)];
/** Same faces on every bake: a small fixed random sequence. */
function rng(seed) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }

// ================================================================ the egg
// Profile: medians of 1 m slices of the laser points (y 10.25-33.75), below them the fitted ellipse (centre y 4.8,
// semi-axes 15.47 and 30.0) scaled to meet the table; the ring building hides the egg below y 8.7.
const TABLE = [[10.25, 15.15], [11.25, 15.06], [12.25, 14.96], [13.25, 14.82], [14.25, 14.67], [15.25, 14.51], [16.25, 14.29],
  [17.25, 14.08], [18.25, 13.85], [19.25, 13.59], [20.25, 13.32], [21.25, 12.99], [22.25, 12.66], [23.25, 12.26], [24.25, 11.84],
  [25.25, 11.36], [26.25, 10.83], [27.25, 10.24], [28.25, 9.61], [29.25, 8.93], [30.25, 8.18], [31.25, 7.25], [32.25, 6.13],
  [33.25, 4.73], [33.75, 3.89]];
const ell = y => 15.47 * Math.sqrt(1 - ((y - 4.8) / 30) ** 2) * (15.15 / 15.212);
const APEX = 34.77, CAP = 3.89, capY = r => APEX - (APEX - 33.75) * (r / CAP) ** 2;   // the resealed cover, 8 m across
const PROFILE = (() => {
  const ctrl = [...[4.0, 5.6, 7.2, 8.8].map(y => [ell(y), y]), ...TABLE.map(([y, r]) => [r, y])];
  const pts = smooth(ctrl, 0.05);
  let s = 0;
  return pts.map((p, i) => { if (i) s += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); return { r: p[0], y: p[1], s }; });
})();
/** Point of the profile at arc length s: radius, height and the outward normal in (r, y). */
function prof(s) {
  const L = PROFILE.length, i = Math.max(1, Math.min(L - 1, PROFILE.findIndex(p => p.s >= s)));
  const a = PROFILE[i - 1], b = PROFILE[i], t = (s - a.s) / ((b.s - a.s) || 1), r = a.r + (b.r - a.r) * t, y = a.y + (b.y - a.y) * t;
  const q0 = PROFILE[Math.max(0, i - 8)], q1 = PROFILE[Math.min(L - 1, i + 8)], dr = q1.r - q0.r, dy = q1.y - q0.y, l = Math.hypot(dr, dy);
  return { r, y, nr: dy / l, ny: -dr / l };
}
const TOTAL = PROFILE.at(-1).s, N = 160, W = 0.6, JOINT = 2.4;
// rings: closer where the profile turns (at most 2.4 degrees or 1.6 m apart). All 160 strips run up to the cover, narrowing
// from 0.6 m at the foot to 0.15 m at the top, as on the photographs (no strips stop on the way).
const RINGS = (() => {
  const out = [0], ang = s => { const p = prof(s); return Math.atan2(p.ny, p.nr); };
  let last = 0;
  for (let s = 0.05; s < TOTAL; s += 0.05) {
    if (Math.abs(ang(s) - ang(last)) > 2.4 * DEG || s - last > 1.6) { out.push(s); last = s; }
  }
  if (TOTAL - last < 0.4) out.pop();
  out.push(TOTAL);
  return out;
})();
const angleOf = i => i * 360 / N;
const skin = (s, a, lift = 0) => { const p = prof(s), d = out(a); return [C[0] + d[0] * (p.r + p.nr * lift), p.y + p.ny * lift, C[1] + d[2] * (p.r + p.nr * lift)]; };
const skinN = (s, a) => { const p = prof(s), d = out(a); return [d[0] * p.nr, p.ny, d[2] * p.nr]; };
{
  const rnd = rng(1957), shade = () => { const k = rnd(); return k < 0.16 ? 'eggAluDark' : k < 0.27 ? 'eggAluLight' : 'eggAlu'; };
  const low = Array.from({ length: N }, () => ({ off: rnd() * JOINT, mat: shade() }));
  for (let j = 0; j + 1 < RINGS.length; j++) {
    const s0 = RINGS[j], s1 = RINGS[j + 1];
    for (let i = 0; i < N; i++) {
      const a0 = angleOf(i), a1 = angleOf(i + 1), st = low[i], u0 = i * W, u1 = u0 + W;
      const pts = [skin(s0, a0), skin(s0, a1), skin(s1, a1), skin(s1, a0)], nrm = [skinN(s0, a0), skinN(s0, a1), skinN(s1, a1), skinN(s1, a0)];
      quad(pts, st.mat, [[u0, s0 + st.off], [u1, s0 + st.off], [u1, s1 + st.off], [u0, s1 + st.off]], nrm[0], nrm);
    }
  }
  // the cover: a shallow cap from r 3.89 to the apex, smooth sheet
  const capR = [CAP, 2.6, 1.3, 0];
  for (let k = 0; k + 1 < capR.length; k++) {
    const r0 = capR[k], r1 = capR[k + 1], n = N;
    for (let i = 0; i < n; i++) {
      const a0 = i * 360 / n, a1 = (i + 1) * 360 / n, cn = r => { const sl = 2 * (APEX - 33.75) * r / CAP ** 2, l = Math.hypot(sl, 1); return [sl / l, 1 / l]; };
      const v = (r, a) => P(r, a, capY(r)), nv = (r, a) => { const [h, y] = cn(r), d = out(a); return [d[0] * h, y, d[2] * h]; };
      const uv = (r, a) => { const [x, , z] = v(r, a); return [x - C[0], z - C[1]]; };
      if (r1 === 0) quad([v(r0, a0), v(r0, a1), v(0, 0)], 'eggCover', [uv(r0, a0), uv(r0, a1), [0, 0]], [0, 1, 0], [nv(r0, a0), nv(r0, a1), [0, 1, 0]]);
      else quad([v(r0, a0), v(r0, a1), v(r1, a1), v(r1, a0)], 'eggCover', [uv(r0, a0), uv(r0, a1), uv(r1, a1), uv(r1, a0)], [0, 1, 0], [nv(r0, a0), nv(r0, a1), nv(r1, a1), nv(r1, a0)]);
    }
  }
  // where the cover meets the strips: the edge of the cover sheet stands a little proud
  m.thin(() => {
    for (let i = 0; i < N; i++) {
      const a0 = angleOf(i), a1 = angleOf(i + 1), s = TOTAL;
      quad([skin(s, a0), skin(s, a1), skin(s, a1, 0.06), skin(s, a0, 0.06)], 'eggCover', null, skinN(s - 0.3, a0));
    }
  });

  // The 2009 repair: a few hundred small aluminium patches over hairline cracks, most of them where a seam meets a joint,
  // often several up the same seam; small flat ones on the joints, narrow upright ones on the seams, a few larger ones.
  m.thin(() => {
    const rp = rng(2009);
    let placed = 0, i = 0, k = 0;
    for (let tries = 0; placed < 300 && tries < 9000; tries++) {
      if (rp() < 0.55 || !placed) { i = Math.floor(rp() * N); k = Math.floor(rp() * 16); } else k += rp() < 0.5 ? 1 : -1;
      const s = k * JOINT - low[i].off;
      if (s < 3.5 || s > TOTAL - 1) continue;
      const p = prof(s);
      if (p.y < 10 || p.y > 31) continue;
      const kind = rp(), [ww, hh] = kind < 0.6 ? [0.3, 0.12] : kind < 0.85 ? [0.12, 0.34] : [0.5, 0.26];
      const a = angleOf(i + (kind >= 0.6 && kind < 0.85 ? 1 : rp() < 0.6 ? 1 : 0.5)), w = ww / 2, h = hh / 2;
      const c = skin(s, a, 0.025), n = skinN(s, a), t = [Math.cos(a * DEG), 0, Math.sin(a * DEG)], up = sub(skin(s + 0.1, a, 0.025), c).map(v => v / 0.1);
      const pt = (i1, j1) => [c[0] + t[0] * w * i1 + up[0] * h * j1, c[1] + up[1] * h * j1, c[2] + t[2] * w * i1 + up[2] * h * j1];
      quad([pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1)], 'eggPatch', null, n, [n, n, n, n]);
      placed++;
    }
  });

  // the steel ladder on the east side (the laser shows it at 79 degrees from the ring roof up to y 28.6)
  m.thin(() => {
    const a = 79, s0 = PROFILE.find(p => p.y > 8.9).s, s1 = PROFILE.find(p => p.y > 28.6).s, side = 0.22;
    const t = [Math.cos(a * DEG), 0, Math.sin(a * DEG)], off = (p, k) => [p[0] + t[0] * side * k, p[1], p[2] + t[2] * side * k];
    const steps = RINGS.filter(s => s > s0 && s < s1);
    const ss = [s0, ...steps, s1];
    for (let j = 0; j + 1 < ss.length; j++) for (const k of [-1, 1]) m.beam(off(skin(ss[j], a, 0.22), k), off(skin(ss[j + 1], a, 0.22), k), 0.05, 0.06, 'darkSteel', { ends: false });
    for (let s = s0 + 0.15; s < s1; s += 0.3) {
      const c = skin(s, a, 0.22), n = skinN(s, a), up = sub(skin(s + 0.05, a, 0.22), c).map(v => v / 0.05);
      const pt = (i1, j1) => [c[0] + t[0] * side * i1 + up[0] * 0.02 * j1, c[1] + up[1] * 0.02 * j1, c[2] + t[2] * side * i1 + up[2] * 0.02 * j1];
      quad([pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1)], 'darkSteel', null, n);
    }
  });
}

// ================================================================ the ring building and its wedges
// Outer wall r 24.45; inner wall r 16.4, about 1 m from the egg (the gap is open to the ground). The flat roof rises
// outwards from 8.7 to 9.07. Four wedges cross the ring radially and close the gap: the north one is the entrance
// porch, the east one the link to FRM II's west guide hall.
const R_OUT = 24.45, R_IN = 16.4, ringY = r => 8.7 + (r - 16.5) * 0.0465;
const WEDGES = {
  n: { a0: 358.3, a1: 378.0, rf: 26.9, y: r => (r < 24 ? 9.35 + (r - 16.5) * 0.083 : 9.97 + (r - 24) * 0.05) },
  e: { a0: 88.3, a1: 107.8, rf: R_OUT, y: r => (r < 24 ? 8.35 + (r - 16.5) * 0.045 : 8.69 + (r - 24) * 0.04) },
  s: { a0: 178.3, a1: 198.0, rf: 27.0, y: r => 7.97 + (r - 16.5) * 0.052 },
  w: { a0: 268.3, a1: 288.1, rf: 27.2, y: r => 8.17 + (r - 16.5) * 0.024 },
};
const SECTORS = [[18.0, 88.3], [107.8, 178.3], [198.0, 268.3], [288.1, 358.3]];
const segs = (a0, a1, per = 1.5) => Math.max(1, Math.round((a1 - a0) / per));
const yr = f => (x, z) => f(rOf(x, z));

// the ring: per sector, outer wall in three bands (brick under the canopy, the window ribbon, the dark coping), inner wall,
// end walls, roof
for (const [a0, a1] of SECTORS) {
  const n = segs(a0, a1), outer = arc(C[0], C[1], R_OUT, a0, a1, n), inner = arc(C[0], C[1], R_IN, a1, a0, n);
  const L = 2 * Math.PI * R_OUT * (a1 - a0) / 360;
  m.wall(outer, FOOT, 7.42, 'atomeiBrick', { round: true });
  m.wall(outer, 7.42, 8.65, 'atomeiFascia', { round: true, openings: [{ s0: 0.08, s1: L - 0.08, y0: 7.42, y1: 8.65, depth: 0.1, mat: 'atomeiRibbon', side: 'white' }] });
  m.wall(outer, 8.65, ringY(R_OUT), 'atomeiFascia', { round: true });
  m.wall(inner, 4.0, ringY(R_IN), 'darkConcrete', { round: true });
  m.wall([at(R_OUT, a1), at(R_IN, a1)], FOOT, yr(ringY), 'atomeiFascia');
  m.wall([at(R_IN, a0), at(R_OUT, a0)], FOOT, yr(ringY), 'atomeiFascia');
  m.slab([...arc(C[0], C[1], R_OUT, a0, a1, n), ...inner], yr(ringY), 'atomeiRoof');
}

// the wedges: brick, then under the roof edge a white lintel, a dark fascia and a light coping that stands about 0.23 m
// above the roof (Garching 20 shows all three over the west wedge); the north one is the porch and has its own front
const edge = fy => ({ top: (x, z) => fy(x, z) + 0.23, cop: (x, z) => fy(x, z) - 0.12, fas: (x, z) => fy(x, z) - 0.44 });
function bands(path, fy, round, from = FOOT) {
  const e = edge(fy);
  m.wall(path, from, e.fas, 'atomeiBrick', { round });
  m.wall(path, e.fas, e.cop, 'atomeiFascia', { round });
  m.wall(path, e.cop, e.top, 'atomeiFasciaLight', { round });
}
for (const [key, w] of Object.entries(WEDGES)) {
  const { a0, a1, rf, y } = w, n = segs(a0, a1, 2), fy = yr(y), rIn = 15.0;
  const rs = key === 'n' ? R_OUT : rf, front = arc(C[0], C[1], rs, a0, a1, n);       // the porch in front of the north one is open
  for (const [p, q] of [[at(rIn, a0), at(rs, a0)], [at(rs, a1), at(rIn, a1)]]) {
    if (key === 'n') { m.wall([p, q], FOOT, (x, z) => fy(x, z) - 0.55, 'atomeiBrick'); m.wall([p, q], (x, z) => fy(x, z) - 0.55, fy, 'atomeiPorch'); }
    else bands([p, q], fy, false);
  }
  m.slab([...arc(C[0], C[1], rf, a0, a1, n), ...arc(C[0], C[1], rIn, a1, a0, n)], fy, 'atomeiRoof');
  const Lf = 2 * Math.PI * rs * (a1 - a0) / 360, e = edge(fy);
  if (key === 'w') {
    // a dark recess about 1 m deep under a white lintel; a wide brick pier at the north end, a narrow one at the south end
    m.wall(front, FOOT, 7.8, 'atomeiBrick', { round: true, openings: [{ s0: 0.25, s1: Lf - 1.05, y0: G - 0.05, y1: 7.8, depth: 1.0, mat: 'darkSteel', side: 'white', sill: 'darkConcrete' }] });
    m.wall(front, 7.8, e.fas, 'white', { round: true });
    m.wall(front, e.fas, e.cop, 'atomeiFascia', { round: true });
    m.wall(front, e.cop, e.top, 'atomeiFasciaLight', { round: true });
  } else if (key === 's') {
    // not photographed: a door in the middle (a guess)
    m.wall(front, FOOT, e.fas, 'atomeiBrick', { round: true, openings: [{ s0: Lf / 2 - 1.4, s1: Lf / 2 + 1.4, y0: G - 0.05, y1: 7.0, depth: 0.3, mat: 'glassDoor', side: 'white' }] });
    m.wall(front, e.fas, e.cop, 'atomeiFascia', { round: true });
    m.wall(front, e.cop, e.top, 'atomeiFasciaLight', { round: true });
  } else if (key === 'n') {
    // the entrance wall under the porch: dark glass in teal-blue frames, a white lintel, the light blue door of the personnel lock
    m.wall(front, FOOT, 7.55, 'atomeiEntrance', { round: true, openings: [{ s0: 3.75, s1: 5.25, y0: G - 0.05, y1: G + 2.45, depth: 0.12, mat: 'atomeiDoor', side: 'atomeiPorch' }] });
    m.wall(front, 7.55, 7.92, 'white', { round: true });
    m.wall(front, 7.92, fy, 'atomeiFascia', { round: true });
  }
}

// the north porch: its roof runs on to r 26.9 over the entrance, on two white columns at the front corners. In 2011 its
// edge was a thin blue-grey fascia from 7.92 to 8.5 (Forschungsreaktor Muenchen 1-4); the 2022 laser finds a light roof
// above it rising to 10.1 at the front, so the old fascia is kept and the newer edge above it is light grey.
{
  const { a0, a1, rf, y } = WEDGES.n, n = segs(a0, a1, 2), fy = yr(y), SOFFIT = 7.92, OLD = 8.5;
  const front = arc(C[0], C[1], rf, a0, a1, n), back = arc(C[0], C[1], R_OUT, a1, a0, n);
  m.slab([...front, ...back], SOFFIT, 'white', { down: true });
  m.wall(front, SOFFIT, OLD, 'atomeiPorch', { round: true });
  m.wall(front, OLD, fy, 'atomeiFasciaLight', { round: true });
  for (const side of [[at(R_OUT, a0), at(rf, a0)], [at(rf, a1), at(R_OUT, a1)]]) {
    m.wall(side, SOFFIT, OLD, 'atomeiPorch');
    m.wall(side, OLD, fy, 'atomeiFasciaLight');
  }
  for (const a of [a0 + 0.9, a1 - 0.9]) { const [x, z] = at(rf - 0.35, a); m.box([x, (FOOT + SOFFIT) / 2, z], [0.4, SOFFIT - FOOT, 0.4], 'white', 90 - a); }
}

// the east link to the guide hall: from the ring to the hall's concave west wall (r about 27.9)
{
  const a0 = 86.5, a1 = 109.5, r1 = 27.9, y = WEDGES.e.y, fy = yr(y), n = segs(a0, a1, 2);
  for (const [p, q] of [[at(R_OUT, a0), at(r1, a0)], [at(r1, a1), at(R_OUT, a1)]]) bands([p, q], fy, false);
  m.slab([...arc(C[0], C[1], r1, a0, a1, n), ...arc(C[0], C[1], R_OUT, a1, a0, n)], fy, 'atomeiRoof');
}

// plant on the ring roof: two boxes and small round vents (laser and aerial photo)
m.thin(() => {
  m.box([476.9, (ringY(21) + 10.7) / 2, -313.25], [2.8, 10.7 - ringY(21), 2.1], 'greySteel', -8);
  m.box([466.15, (ringY(16.5) + 9.55) / 2, -323.5], [1.3, 9.55 - ringY(16.5), 1.6], 'greySteel', -8);
  for (const [x, z] of [[448.5, -291.5], [458.6, -293.2], [462.1, -293.0], [464.8, -289.0], [458.8, -285.6], [439.2, -301.6], [471.4, -322.5]]) {
    const yb = ringY(rOf(x, z)) - 0.05;
    m.column(x, z, 0.3, yb, yb + 0.55, 'whiteSteel', 8);
  }
});

// ================================================================ the canopy ring
// A lean-to of translucent ribbed sheet from the outer wall (7.38) to r 27.5 (7.18), on light steel posts with braces.
{
  const R0 = R_OUT, R1 = 27.5, Y0 = 7.38, Y1 = 7.18, T = 0.07, RP = 27.3;
  const CAN = [[15.6, 86.5], [109.5, 178.0], [198.0, 268.3], [288.2, 360.7]];   // in front of the porch's corners at the north
  m.thin(() => {
    for (const [a0, a1] of CAN) {
      const n = segs(a0, a1, 1.5);
      for (let i = 0; i < n; i++) {
        const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, ua = a * DEG * 26, ub = b * DEG * 26;
        quad([P(R0, a, Y0), P(R1, a, Y1), P(R1, b, Y1), P(R0, b, Y0)], 'atomeiCanopy', [[ua, 0], [ua, R1 - R0], [ub, R1 - R0], [ub, 0]], [0, 1, 0]);
        quad([P(R0, a, Y0 - T), P(R1, a, Y1 - T), P(R1, b, Y1 - T), P(R0, b, Y0 - T)], 'atomeiCanopy', [[ua, 0], [ua, R1 - R0], [ub, R1 - R0], [ub, 0]], [0, -1, 0]);
      }
      // the gutter along the outer edge, a flashing along the wall
      const edge = arc(C[0], C[1], R1, a0, a1, n);
      m.wall(edge, Y1 - 0.2, Y1 + 0.04, 'atomeiSteel', { round: true });
      m.wall(edge.slice().reverse(), Y1 - 0.2, Y1 + 0.04, 'atomeiSteel', { round: true });
      m.wall(arc(C[0], C[1], R0 + 0.01, a0, a1, n), Y0 - 0.12, Y0 + 0.05, 'atomeiSteel', { round: true });
      // posts about every 5.5 m, each with two braces up to the edge beam, and a rafter back to the wall
      const k = Math.max(2, Math.round(2 * Math.PI * RP * (a1 - a0) / 360 / 5.5));
      for (let j = 0; j <= k; j++) {
        const a = a0 + 0.6 + (a1 - a0 - 1.2) * j / k, d = 0.9 / RP / DEG;
        m.beam(P(R1 - 0.08, a, Y1 - 0.2), P(R0, a, Y0 - 0.12), 0.08, 0.14, 'atomeiSteel', { ends: false });
        for (const s of [-1, 1]) if ((j > 0 || s > 0) && (j < k || s < 0)) m.beam(P(RP, a, 6.35), P(RP, a + s * d, Y1 - 0.2), 0.05, 0.05, 'atomeiSteel', { ends: false });
      }
    }
  });
  // the posts stop the player
  for (const [a0, a1] of CAN) {
    const k = Math.max(2, Math.round(2 * Math.PI * RP * (a1 - a0) / 360 / 5.5));
    for (let j = 0; j <= k; j++) { const a = a0 + 0.6 + (a1 - a0 - 1.2) * j / k, [x, z] = at(RP, a); m.box([x, (G - 0.3 + Y1 - 0.2) / 2, z], [0.1, Y1 - 0.2 - G + 0.3, 0.1], 'atomeiSteel', 90 - a); }
  }
}

// ================================================================ footprint and ground
{
  const o = [];
  const add = (r, a0, a1, per = 2) => o.push(...arc(C[0], C[1], r, a0, a1, segs(a0, a1, per)));
  add(26.9, 358.3, 378.0); add(R_OUT, 378.0, 446.5);
  add(27.9, 446.5, 469.5); add(R_OUT, 469.5, 538.3);
  add(27.0, 538.3, 558.0); add(R_OUT, 558.0, 628.3);
  add(27.2, 628.3, 648.1); add(R_OUT, 648.1, 718.3);
  m.foot.push(o.filter((p, i) => i === 0 || Math.hypot(p[0] - o[i - 1][0], p[1] - o[i - 1][1]) > 0.01));
  // paving under the canopy ring
  m.ground.push({ cls: 'paving', poly: [...arc(C[0], C[1], 27.6, 0, 360, 120), ...arc(C[0], C[1], 24.3, 360, 0, 120)] });
}

export default m;
