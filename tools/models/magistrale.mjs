// magistrale.mjs: the inside of the MI building's glass hall, the Magistrale (batch 6, the slide record): the floor, the
// galleries along both sides on the three upper storeys with the office fronts behind them, the six bridges across the
// hall, the two long stairs over the bridges, the slides' platforms, the steel under the glass roof, and parts that
// only stop the player: the two slides' tubes and troughs (drawn by src/world/slides.js) and the tops of the railings.
// Numbers: src/world/magistrale.js; what they rest on: docs/buildings/mi.md, "The Magistrale inside".
//
// Kept plain so that a later batch can dress it (furniture, lamps, signs, posters): one storey's office front is one
// wall with doors and windows, every railing is one call of `railing`.
import { RECHNER } from '../../src/world/rechner.js';
import { BISTRO, SOUTH_BAY, inBistro } from '../../src/world/miBistro.js';
import { Model, DEG } from './kit.mjs';
import {
  NF, SF, uS, southV, GW, GE, FLOOR, LEVELS, N_EDGE, N_BACK, S_EDGE, S_BACK, S_WEST, N_EAST, RAIL, BRIDGES, STAIRS,
  SLIDES, PLATFORMS, TUBE_R, WALL, MATS, slidePath, sampleAt,
} from '../../src/world/magistrale.js';

const m = new Model('mi-magistrale');
const n = (u, v) => NF.w(u, v), s = (u, v) => SF.w(u, v), at = ([x, z], y) => [x, y, z];
const rectN = (u0, v0, u1, v1) => [n(u0, v0), n(u1, v0), n(u1, v1), n(u0, v1)];
/** Where the north frame's line u = U meets the south frame's line v = V: world [x, z]. */
const meet = (U, V) => { const a = NF.l(...SF.w(0, V))[0], b = NF.l(...SF.w(1, V))[0]; return SF.w((U - a) / (b - a), V); };
const roofY = v => 22.75 + 0.142 * (v + 10);           // the roof glass over north frame v (tools/models/mi.mjs)
const ROOF_N = -10.9;                                  // the roof's north edge (north frame v)
const CEIL = 21.8;                                     // ceilings over the top galleries
const SLAB = 0.35;                                     // galleries' slabs
const ALONG_N = NF.deg * DEG, ALONG_S = SF.deg * DEG;

/** A slab with edges, a top and an underside; `along`: the direction the top's pattern runs. */
function deck(poly, y0, y1, { top = 'magiDeck', side = 'magiWall', bottom = 'magiWall', along = ALONG_N } = {}) {
  m.wall(poly, y0, y1, side, { closed: true });
  m.slab(poly, y1, top, { along });
  if (bottom) m.slab(poly, y0, bottom, { down: true, along });
}

/**
 * A railing from a to b (world [x, z]) standing on heights ya and yb: one quad of upright bars (src/look/bars.js), a
 * flat bar at the foot, a wooden handrail, posts about every 1.6 m, and a hidden strip above the handrail so that nobody
 * jumps over it. gaps: [s0, s1] in metres from a where the railing is open.
 */
function railing(a, b, ya, yb, gaps = []) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const cuts = [[0, L]];
  for (const [g0, g1] of gaps) {
    for (let i = cuts.length - 1; i >= 0; i--) {
      const [c0, c1] = cuts[i];
      if (g1 <= c0 || g0 >= c1) continue;
      cuts.splice(i, 1, ...[[c0, g0], [g1, c1]].filter(([p, q]) => q - p > 0.05));
    }
  }
  for (const [s0, s1] of cuts) {
    const P = (sv, dy) => { const t = sv / L; return [a[0] + (b[0] - a[0]) * t, ya + (yb - ya) * t + dy, a[1] + (b[1] - a[1]) * t]; };
    const l = s1 - s0;
    m.face([P(s0, 0.08), P(s1, 0.08), P(s1, RAIL - 0.05), P(s0, RAIL - 0.05)], 'magiBars', [[0, 0], [l, 0], [l, RAIL - 0.13], [0, RAIL - 0.13]]);
    m.face([P(s0, RAIL - 0.1), P(s1, RAIL - 0.1), P(s1, RAIL + 0.35), P(s0, RAIL + 0.35)], 'magiHidden');
    m.thin(() => {
      m.beam(P(s0, RAIL), P(s1, RAIL), 0.07, 0.045, 'magiWood');
      m.beam(P(s0, 0.06), P(s1, 0.06), 0.05, 0.04, 'magiSteel');
      const k = Math.max(1, Math.round(l / 1.6));
      for (let i = 0; i <= k; i++) { const q = s0 + l * i / k; m.beam(P(q, 0), P(q, RAIL - 0.02), 0.05, 0.05, 'magiSteel'); }
    });
  }
}

// ---------------------------------------------------------------- the floor
// From the north wing's office fronts to the south wing's, between the gables; in the west, beyond the south wing, to the
// foot of the leaning glass wall and round the library's corner (as the walls in mi.mjs). Under the drum it is hidden.
const D = 5.2 * DEG, LEAN_S = -0.148;
const leanFoot = uN => SF.w(uS(uN), S_EDGE - LEAN_S * (roofY(southV(uN)) - 6.6));
m.slab([n(GW, N_BACK), n(N_EAST, N_BACK), n(N_EAST, -12.6), n(GE, -12.6), n(GE, southV(GE)), meet(GE, S_BACK), s(S_WEST, S_BACK),
  leanFoot(S_WEST * Math.cos(D) - 0.47), leanFoot(-62.0), n(-62.0, -2.7), n(GW, -2.7)], FLOOR, 'magiFloor', { along: ALONG_N });

// ---------------------------------------------------------------- office fronts behind the galleries
// White walls with a door and a window every 7.2 m on every storey (photos); 2 m behind the galleries' edges.
function front(a, b, south = false) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), openings = [];
  for (const y of [FLOOR, ...LEVELS]) for (let q = 1.5; q + 6 < L; q += 7.2) {
    if (!south && y === FLOOR && N_EAST - q > RECHNER.west && N_EAST - q - 5.1 < RECHNER.east) continue;
    if (south && y === FLOOR && inBistro(S_WEST + q + 2.55, 5.1)) continue;
    openings.push({ s0: q, s1: q + 1.1, y0: y, y1: y + 2.2, depth: 0.08, mat: 'magiDoor', side: 'magiWall' });
    openings.push({ s0: q + 2.5, s1: q + 5.1, y0: y + 1.0, y1: y + 2.4, depth: 0.1, mat: 'magiWindow', side: 'magiWall' });
  }
  if (!south) for (const {u, height} of RECHNER.doors) {
    const centre = N_EAST - u;
    openings.push({ s0: centre - RECHNER.width/2, s1: centre + RECHNER.width/2,
      y0: FLOOR, y1: FLOOR + height, depth: 0, mat: 'none' });
  }
  if (south) openings.push({
    s0: BISTRO.west - S_WEST, s1: BISTRO.east - S_WEST, y0: FLOOR, y1: LEVELS[0] - SLAB, depth: 0, mat: 'none',
  });
  m.wall([a, b], FLOOR, CEIL, 'magiWall', { openings, v0: FLOOR });
}
front(n(N_EAST, N_BACK), n(GW, N_BACK));
front(s(S_WEST, S_BACK), meet(GE, S_BACK), true);

// Rechnerhalle. Both openings and the room floor are part of the continuous
// collision mesh. The glazing looks out on the actual court, through the
// ground-floor return removed from the wing in mi.mjs.
{
  const {west:a, east:b, back:v, front, height} = RECHNER;
  const roof = FLOOR + height, room = rectN(a, v, b, front);
  m.slab(room, FLOOR, 'magiFloor', { along: ALONG_N });
  m.slab(room, roof, 'magiWall', { down:true, along: ALONG_N });
  m.wall([n(a,front), n(a,v)], FLOOR, roof, 'magiWall');
  m.wall([n(b,v), n(b,front)], FLOOR, roof, 'magiWall');
  m.wall([n(a,v), n(b,v)], FLOOR, roof, 'miAlu', { openings: [
    {s0: 0.53, s1: 13.93, y0:FLOOR+0.12, y1:roof-0.18, depth:0, mat:'railGlass'},
  ] });
  // Cover slab and plinth of the one-storey projection.
  const court = rectN(a, v, 33.85, -20.6);
  m.slab(court, roof + 0.17, 'gravel', { along: ALONG_N });
  for (const [bottom,top] of [[2.2, FLOOR], [roof, roof+0.17]])
    m.wall([n(a,-20.6), n(a,v), n(33.85,v)], bottom, top, 'miPanel');
}

// The Bistro has one public entrance off the hall. The other mapped door
// opens into a service passage outside this room and is modelled shut.
{
  const { west: a, east: b, front: v, back, door, clear } = BISTRO;
  const ceiling = LEVELS[0] - SLAB;
  const room = [s(a, S_BACK), s(b, S_BACK), s(b, back), s(a, back)];
  m.slab(room, FLOOR, 'magiFloor', { along: ALONG_N });
  m.slab(room, ceiling, 'magiWall', { down: true, along: ALONG_S });
  m.wall([s(a, v), s(a, back), s(b, back), s(b, v)], FLOOR, ceiling, 'magiWall');
  for (const [x, u] of [[a, door - clear / 2], [door + clear / 2, b]]) {
    m.wall([s(x, v), s(u, v)], FLOOR, FLOOR + .43, 'magiSteel');
    m.wall([s(x, v), s(u, v)], FLOOR + .43, FLOOR + 3.02, 'railGlass');
  }
  m.wall([s(a, v), s(b, v)], FLOOR + 3.02, ceiling, 'magiWall');
  m.wall([s(b, v), s(a, v)], FLOOR + 3.02, ceiling, 'magiWall');
}

// the galleries' ends: at the west gable (the north wing's own wall stands on from v -11.3), at the fifth north finger
// (whose east wall, seen from inside, needs a face), at the south wing's west end and at the east gable
m.wall([n(GW, N_BACK), n(GW, -11.3)], FLOOR, CEIL, 'magiWall');
m.thin(() => m.wall([n(N_EAST, -11.3), n(N_EAST, N_BACK)], FLOOR, 22.05, 'magiWall'));
m.wall([s(S_WEST, S_EDGE), s(S_WEST, S_BACK)], FLOOR, CEIL, 'magiWall');
m.wall([meet(GE, S_BACK), meet(GE, S_EDGE)], FLOOR, CEIL, 'magiWall');

// ---------------------------------------------------------------- ceilings over the top galleries
// North: to the roof's edge, with a white fascia up to the glass; south: under the wing's roof, whose wall above it is
// the fascia (mi.mjs).
m.slab(rectN(GW, N_BACK, N_EAST, ROOF_N), CEIL, 'magiWall', { down: true, along: ALONG_N });
m.wall([n(N_EAST, ROOF_N), n(GW, ROOF_N)], CEIL, 22.05, 'magiWall');
m.thin(() => {
  m.slab(rectN(GW, -11.3, N_EAST, ROOF_N), 22.05, 'miAlu', { along: ALONG_N });
  m.wall([n(N_EAST, N_BACK), n(N_EAST, ROOF_N)], CEIL, 22.05, 'magiWall');
});
m.slab([s(S_WEST, S_EDGE), meet(GE, S_EDGE), meet(GE, S_BACK), s(S_WEST, S_BACK)], CEIL, 'magiWall', { down: true, along: ALONG_S });

// ---------------------------------------------------------------- galleries
const southPoly = (y0, y1) => [s(S_WEST, y0), meet(GE, y0), meet(GE, y1), s(S_WEST, y1)];
for (const y of LEVELS) {
  deck(rectN(GW, N_BACK, N_EAST, N_EDGE), y - SLAB, y);
  // The mapped central gallery projects farther into the atrium. Keep the
  // surveyed bridges and both slide landings outside the two returns.
  const { west: a, east: b, rail } = SOUTH_BAY;
  const outline = southPoly(S_EDGE, S_BACK);
  outline.splice(1, 0, s(a, S_EDGE), s(a, rail), s(b, rail), s(b, S_EDGE));
  deck(outline, y - SLAB, y, { along: ALONG_S });
}

// ---------------------------------------------------------------- stairs
// Steel flights with open risers of 18 cm or more (more than the bike can roll up), from the floor over the bridges'
// sides, the bridges being the landings. A flight's treads are cut along lines of constant u, so that the east stair,
// which runs a little across the hall, meets the bridges' edges without a gap.
const W = 1.6, landings = [];                          // landings: { bridge, side: -1 west | 1 east, v: [v0, v1] }
const bridgeAt = (u, level) => BRIDGES.filter(b => b.level === level).sort((p, q) => Math.abs(p.u - u) - Math.abs(q.u - u))[0];
for (const st of STAIRS) {
  const uA = st.flights[0][0], uB = st.flights.at(-1)[1], vAt = u => st.v[0] + (st.v[1] - st.v[0]) * (u - uA) / (uB - uA);
  st.flights.forEach(([ua, ub], k) => {
    const ya = k ? LEVELS[k - 1] : FLOOR, yb = LEVELS[k], N = Math.floor((yb - ya) / 0.18 + 1e-6), h = (yb - ya) / N, g = (ub - ua) / (N - 1);
    for (let i = 1; i < N; i++) {
      const u0 = ua + (i - 1) * g, u1 = ua + i * g, top = ya + i * h;
      deck([[u0, vAt(u0) - W / 2], [u1, vAt(u1) - W / 2], [u1, vAt(u1) + W / 2], [u0, vAt(u0) + W / 2]].map(([u, v]) => n(u, v)), top - 0.06, top,
        { top: 'magiTread', side: 'magiDark', bottom: 'magiDark' });
    }
    // stringers under the sides, railings over them; the nosings' line runs from (ua, ya + h) to (ub, yb)
    for (const side of [-1, 1]) {
      const va = vAt(ua) + side * (W / 2 + 0.04), vb = vAt(ub) + side * (W / 2 + 0.04), A = n(ua, va), B = n(ub, vb);
      m.thin(() => m.beam(at(A, ya + h - 0.16), at(B, yb - 0.16), 0.07, 0.3, 'magiDark'));
      railing(A, B, ya + h, yb);
    }
    const near = v => [v - W / 2 - 0.1, v + W / 2 + 0.1];
    if (k) landings.push({ bridge: bridgeAt(ua, k - 1), side: Math.sign(ub - ua), v: near(vAt(ua)) });
    landings.push({ bridge: bridgeAt(ub, k), side: -Math.sign(ub - ua), v: near(vAt(ub)) });
  });
}

// ---------------------------------------------------------------- the slides' platforms
// A small deck of chequer plate beside each top bridge, the tube's open back at its far edge, a bar over it to swing in
// by (as on slides of this kind; the real start is not documented: docs/buildings/mi.md).
const Y2 = LEVELS[2];
PLATFORMS.forEach((p, i) => {
  const S = SLIDES[i], [u0, u1] = p.u, v0 = p.north, far = p.east ? u1 : u0;
  deck([n(u0, v0), n(u1, v0), n(u1, southV(u1)), n(u0, southV(u0))], Y2 - 0.3, Y2, { top: 'slidePlate', side: 'magiSteel', bottom: 'magiSteel' });
  landings.push({ bridge: p.bridge, side: p.east ? 1 : -1, v: [v0, southV(far) + 1] });
  railing(n(u0, v0), n(u1, v0), Y2, Y2);
  // the far edge, open where the tube comes through (1 m round, wider across at the slant, a little on from its back)
  const vc = S.entry[1] + (far - S.entry[0]) * Math.tan(S.head0 * DEG), half = (TUBE_R + WALL) / Math.abs(Math.cos(S.head0 * DEG)) + 0.08;
  const t0 = vc - half, t1 = vc + half, ve = southV(far);
  railing(n(far, v0), n(far, ve), Y2, Y2, [[t0 - v0, t1 - v0]]);
  m.thin(() => {
    for (const v of [t0, t1]) m.beam(at(n(far, v), Y2), at(n(far, v), Y2 + 2.05), 0.06, 0.06, 'magiSteel');
    m.beam(at(n(far, t0), Y2 + 1.95), at(n(far, t1), Y2 + 1.95), 0.05, 0.05, 'magiSteel');
  });
});

// ---------------------------------------------------------------- bridges
// Decks on two steel girders, 50 cm deep, from gallery to gallery; railings on both sides, open where a stair or a
// platform meets them.
for (const b of BRIDGES) {
  const y = LEVELS[b.level], u0 = b.u - b.w / 2, u1 = b.u + b.w / 2;
  deck([n(u0, N_EDGE), n(u1, N_EDGE), n(u1, southV(u1)), n(u0, southV(u0))], y - 0.5, y, { side: 'magiSteel', bottom: 'magiSteel' });
  for (const side of [-1, 1]) {
    const u = side < 0 ? u0 : u1, gaps = landings.filter(l => l.bridge === b && l.side === side).map(l => [l.v[0] - N_EDGE, l.v[1] - N_EDGE]);
    railing(n(u, N_EDGE), n(u, southV(u)), y, y, gaps);
  }
}

// ---------------------------------------------------------------- the galleries' railings, open where the bridges meet them
for (const [level, y] of LEVELS.entries()) {
  const here = BRIDGES.filter(b => b.level === level);
  railing(n(GW, N_EDGE), n(N_EAST, N_EDGE), y, y, here.map(b => [b.u - b.w / 2 - GW, b.u + b.w / 2 - GW]));
  railing(n(N_EAST, -11.3), n(N_EAST, N_EDGE), y, y);
  const { west: a, east: b, rail } = SOUTH_BAY;
  const gaps = here.map(b => [b.u - b.w / 2, b.u + b.w / 2].map(u => SF.l(...n(u, southV(u)))[0] - S_WEST));
  railing(s(S_WEST, S_EDGE), meet(GE, S_EDGE), y, y, [...gaps, [a - S_WEST, b - S_WEST]]);
  railing(s(a, S_EDGE), s(a, rail), y, y);
  railing(s(a, rail), s(b, rail), y, y);
  railing(s(b, rail), s(b, S_EDGE), y, y);
}

// ---------------------------------------------------------------- steel under the glass roof
// Girders across the hall under every rafter (5.2 m), purlins along it every 3 m (photos: a light steel frame).
m.thin(() => {
  for (let u = GW + 2.6; u < GE; u += 5.2) {
    const v0 = ROOF_N + 0.15, v1 = southV(u) - 0.15;
    m.beam(at(n(u, v0), roofY(v0) - 0.55), at(n(u, v1), roofY(v1) - 0.55), 0.16, 0.5, 'magiSteel');
  }
  for (let v = -8.5; v < southV(GE) - 0.5; v += 3) {
    // where the south edge (rising with u) leaves room for this purlin
    let ua = GW;
    while (southV(ua) < v + 0.4) ua += 0.5;
    m.beam(at(n(ua, v), roofY(v) - 0.24), at(n(GE, v), roofY(v) - 0.24), 0.09, 0.14, 'magiSteel', { ends: false });
  }
});

// ---------------------------------------------------------------- the slides: what stops the player, and their supports
// The tubes and troughs themselves are drawn by src/world/slides.js. Here: the tubes as closed pipes (capped at the
// back, where the rider climbs in, and at the mouth), the troughs as open half pipes one can walk in, all of the hidden
// surface. The rider does not need them: the ride follows the line (src/player/slide.js).
const ringPts = (p, sv, r, a0, a1, k) => {
  const q = sampleAt(p, sv), c = [q.x + q.ux * TUBE_R, q.y + q.uy * TUBE_R, q.z + q.uz * TUBE_R];
  // side = tan x up
  const sx = q.ty * q.uz - q.tz * q.uy, sy = q.tz * q.ux - q.tx * q.uz, sz = q.tx * q.uy - q.ty * q.ux, l = Math.hypot(sx, sy, sz);
  return Array.from({ length: k + 1 }, (_, j) => {
    const a = a0 + (a1 - a0) * j / k, cs = Math.cos(a) * r / l, sn = Math.sin(a) * r;
    return [c[0] + sx * cs + q.ux * sn, c[1] + sy * cs + q.uy * sn, c[2] + sz * cs + q.uz * sn];
  });
};
SLIDES.forEach((S, i) => {
  const p = slidePath(i, 0.1), R = TUBE_R + WALL + 0.02, K = 12, step = 0.5;
  // the tube: rings every half metre from the back to the mouth, faces outwards
  const along = [];
  for (let sv = 0; sv < p.mouth - 0.05; sv += step) along.push(sv);
  along.push(p.mouth);
  let prev = ringPts(p, 0, R, 0, Math.PI * 2, K);
  for (let k = 1; k + 1 < K; k++) m.face([prev[0], prev[k], prev[k + 1]], 'magiHidden');     // the cap at the back
  for (const sv of along.slice(1)) {
    const cur = ringPts(p, sv, R, 0, Math.PI * 2, K);
    for (let k = 0; k < K; k++) m.face([prev[k], cur[k], cur[k + 1], prev[k + 1]], 'magiHidden');
    prev = cur;
  }
  for (let k = 1; k + 1 < K; k++) m.face([prev[0], prev[k + 1], prev[k]], 'magiHidden');     // and at the mouth: nobody walks up into it
  // where the tube is low enough to be climbed on from the floor or a trough's rim: a steep tent over it, so that nobody
  // walks up the slide on its back (the walker slides off its flanks, src/player/collision.js pushOut)
  const tent = sv => {
    const [l, r] = [ringPts(p, sv, R, Math.PI, Math.PI, 1)[0], ringPts(p, sv, R, 0, 0, 1)[0]], q = sampleAt(p, sv);
    return [l, r, [q.x + q.ux * (TUBE_R + R + 1.3), q.y + q.uy * (TUBE_R + R + 1.3), q.z + q.uz * (TUBE_R + R + 1.3)]];
  };
  let lowS = p.mouth;
  while (lowS > 0 && sampleAt(p, lowS).y < FLOOR + 3) lowS -= step;
  let t0 = tent(p.mouth);
  m.face([t0[1], t0[0], t0[2]], 'magiHidden');
  for (let sv = p.mouth - step; sv > lowS - 1e-6; sv -= step) {
    const t1 = tent(Math.max(sv, lowS));
    m.face([t0[0], t1[0], t1[2], t0[2]], 'magiHidden');
    m.face([t1[1], t0[1], t0[2], t1[2]], 'magiHidden');
    t0 = t1;
  }
  m.face([t0[0], t0[1], t0[2]], 'magiHidden');
  // the trough: the lower half, faces inwards (its floor faces up)
  let low = ringPts(p, p.mouth, TUBE_R + 0.01, Math.PI, Math.PI * 2, K / 2);
  for (let sv = p.mouth + step; sv < p.end + step - 1e-6; sv += step) {
    const cur = ringPts(p, Math.min(sv, p.end), TUBE_R + 0.01, Math.PI, Math.PI * 2, K / 2);
    for (let k = 0; k < K / 2; k++) m.face([low[k], low[k + 1], cur[k + 1], cur[k]], 'magiHidden');
    low = cur;
  }
  // supports: saddles on the floor where the tube comes down low, rods up to the roof's girders where it crosses one
  m.thin(() => {
    const q = {};
    for (const back of [2.2, 5.0]) {
      sampleAt(p, p.mouth - back, q);
      const bottom = q.y - WALL - 0.01 - 0.15 * Math.abs(q.ty) / Math.sqrt(1 - q.ty * q.ty), hgt = bottom - FLOOR;   // clear of the slope
      if (hgt < 0.08 || hgt > 2.5) continue;
      const yaw = Math.atan2(q.tz, q.tx) / DEG;
      m.box([q.x, FLOOR + hgt / 2, q.z], [0.14, hgt, 0.7], 'magiSteel', yaw);
      m.box([q.x, bottom - 0.03, q.z], [0.3, 0.06, 0.9], 'magiSteel', yaw);
    }
    for (let u = GW + 2.6; u < GE; u += 5.2) {
      // where the tube's line crosses the girder's u (between two samples), if there is room for a rod above it
      for (let k = 20; k + 1 < p.n && k * p.step < p.mouth - 3; k++) {
        const a = NF.l(p.pos[k * 3], p.pos[k * 3 + 2])[0] - u, b = NF.l(p.pos[k * 3 + 3], p.pos[k * 3 + 5])[0] - u;
        if (a * b > 0) continue;
        sampleAt(p, (k + a / (a - b)) * p.step, q);
        // the tube's highest point over its axis: the circle cut by an upright line through a sloping tube
        const cx = q.x + q.ux * TUBE_R, cz = q.z + q.uz * TUBE_R, top = q.y + q.uy * TUBE_R + (TUBE_R + WALL) / Math.sqrt(1 - q.ty * q.ty);
        const roof = roofY(NF.l(cx, cz)[1]) - 0.8;
        if (roof - top > 1.5) {
          // a clamp on the top, clear of the tube's slope under its corners
          const lift = 0.085 * Math.abs(q.ty) / Math.sqrt(1 - q.ty * q.ty);
          m.box([cx, top + lift + 0.04, cz], [0.12, 0.1, 0.12], 'magiSteel');
          m.tube([cx, top + lift + 0.09, cz], [cx, roof, cz], 0.02, 'magiSteel', 6);
        }
        break;
      }
    }
    // at the top: a bracket from the bridge's girder to the tube's underside, 2.5 m down the tube
    sampleAt(p, 2.5, q);
    const pl = PLATFORMS[i], edge = pl.east ? pl.u[0] : pl.u[1], [, qv] = NF.l(q.x, q.z), A = n(edge, qv);
    m.beam([A[0], Y2 - 0.5, A[1]], [q.x, q.y - WALL - 0.12, q.z], 0.1, 0.12, 'magiSteel');
  });
});

// ---------------------------------------------------------------- the table with the mats (the mats: src/world/slides.js)
{
  const [x, z] = n(...MATS.at), h = MATS.top - FLOOR;
  m.box([x, MATS.top - 0.02, z], [MATS.size[0], 0.04, MATS.size[1]], 'magiWood', MATS.yaw);
  m.thin(() => {
    const c = Math.cos(MATS.yaw * DEG), sn = Math.sin(MATS.yaw * DEG);
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const a = i * (MATS.size[0] / 2 - 0.06), b = j * (MATS.size[1] / 2 - 0.06);
      m.box([x + a * c - b * sn, FLOOR + (h - 0.04) / 2, z + a * sn + b * c], [0.05, h - 0.04, 0.05], 'magiSteel', MATS.yaw);
    }
  });
  m.box([x, FLOOR + 0.35, z], [MATS.size[0] - 0.1, 0.7, MATS.size[1] - 0.1], 'magiHidden', MATS.yaw);
}

export default m;
