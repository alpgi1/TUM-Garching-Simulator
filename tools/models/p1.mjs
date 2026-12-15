// p1.mjs: the car park P1 of the physics site (Parkhaus P1, Paula-Hahn-Weinheimer-Straße 4, built about 2018-20) east of
// Physics III, with the yard on its south side: a sunken transformer yard and a stair down to the plant rooms under it,
// a switchgear kiosk, and the recoolers east of it. Modelled by hand from the laser points (2022), the aerial photo
// (2025), LoD2 and OpenStreetMap; no photograph of it has been found. Form, sizes and sources: docs/buildings/p1.md.
// Heights are world metres (470 m above sea level = 0).
//
// A split-level car park of the common steel-and-precast kind: two halves 16.4 m deep, the north one half a storey
// (1.4 m) lower, joined by ramps at the split; two roofs cover the ramps on the top deck, and two stair towers stand in
// the west and east fronts. Steel columns every 2.5 m (one parking bay) stand in front of precast slab edges; between
// the edges galvanised bar railings and open air. The ground storey is closed with mesh panels where the ground runs
// above its floor, and open on the north front where the cars come in.
import earcut from 'earcut';
import { Model, clockwise } from './kit.mjs';

/** A model whose slabs measure their texture coordinates from a point near it (as in physics.mjs). */
class Local extends Model {
  constructor(id, o, origin) { super(id, o); this.origin = origin; }
  slab(poly, y, mat, { down = false, holes = [], along = 0 } = {}) {
    const ring = clockwise(poly), all = [...ring], at = [], [ox, oz] = this.origin;
    for (const h of holes) { at.push(all.length); all.push(...clockwise(h).reverse()); }
    const f = typeof y === 'function' ? y : () => y, t = earcut(all.flat(), at.length ? at : undefined), c = Math.cos(along), s = Math.sin(along);
    const V = all.map(([x, z]) => [x, f(x, z), z]), U = all.map(([x, z]) => [(x - ox) * c + (z - oz) * s, -(x - ox) * s + (z - oz) * c]);
    for (let i = 0; i < t.length; i += 3) {
      let [a, b, d] = [t[i], t[i + 1], t[i + 2]];
      const n = cross(sub(V[b], V[a]), sub(V[d], V[a]));
      if ((n[1] < 0) !== down) [b, d] = [d, b];
      this.face([V[a], V[b], V[d]], mat, [U[a], U[b], U[d]]);
    }
  }
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** A local frame: u along E, w along its left normal (north here); rect(u0, w0, u1, w1) is clockwise on the map. */
function frame(O, E) {
  const L = Math.hypot(...E), e = [E[0] / L, E[1] / L], n = [e[1], -e[0]];
  const P = (u, w) => [O[0] + e[0] * u + n[0] * w, O[1] + e[1] * u + n[1] * w];
  const U = (x, z) => (x - O[0]) * e[0] + (z - O[1]) * e[1], W = (x, z) => (x - O[0]) * n[0] + (z - O[1]) * n[1];
  const rect = (u0, w0, u1, w1) => [P(u0, w1), P(u1, w1), P(u1, w0), P(u0, w0)];
  return { P, U, W, rect, e, n, yaw: Math.atan2(e[1], e[0]) * 180 / Math.PI };
}

// u east along the long fronts (8.2 degrees south of east), w north; origin near the south-west corner (LoD2, laser)
const F = frame([667.3, -502.8], [55.1, 7.9]), { P, rect } = F;
const pt = (u, w, y) => { const [x, z] = P(u, w); return [x, y, z]; };
const pts = list => list.map(q => P(...q));
const m = new Local('p1', { replaces: ['DEBY_LOD2_108180780', 'DEBY_LOD2_108180747'] }, [700, -520]);

const DEEP = -0.9;                                    // walls start below the floors of the pits (0.15)
const U0 = -0.1, U1 = 55.75, W0 = -0.05, W1 = 32.95, WS = 16.4;
// decks at the fronts (laser): the south half from the yard up, the north half from the north forecourt; the top decks
// fall 0.3 m from the split to the fronts
const SOUTH = [3.0, 5.8, 8.6, 11.45], NORTH = [4.4, 7.2, 10.05], SPLIT_S = 11.75, SPLIT_N = 10.37;
const EDGE = 0.6, RAIL = 1.2, TOP = 12.8, BAY = 5;    // slab edges 0.6 m deep; railings 1.2 m; coping; the bays behind the front
const T1 = [U0, 11.8, 5.55, 19.6], T4 = [52.7, 13.3, U1, 19.7];     // stair towers
const R2 = [12.8, 11.1, 20.5, 21.9], R3 = [40.3, 11.2, 47.9, 21.9]; // ramp wells under their roofs
const LANES = [[17.1, 21.9], [27.1, 31.9]];                         // way in (OpenStreetMap) and way out (a raised barrier arm in the laser points), two bays wide

const southDeck = (x, z) => SOUTH[3] + (F.W(x, z) - W0) / (WS - W0) * (SPLIT_S - SOUTH[3]);
const northDeck = (x, z) => SPLIT_N - (F.W(x, z) - WS) / (W1 - WS) * (SPLIT_N - NORTH[2]);

// ---------------------------------------------------------------- the skin
/**
 * One straight run of the front from a to b ([u, w]; its outside on the left going a -> b on the map) for a half whose
 * decks are `d`. ground: 'mesh' closes the ground storey with mesh panels, 'open' leaves it open with a crash rail.
 */
function skin(a, b, d, { ground = 'mesh', lanes = [], cuts = [], phase = 0 } = {}) {
  const A = P(...a), B = P(...b), L = Math.hypot(B[0] - A[0], B[1] - A[1]), e0 = 0.12, e1 = L - 0.12, top = d.at(-1);
  const at = (s, k = 0) => { const t = s / L, n = [(B[1] - A[1]) / L, -(B[0] - A[0]) / L]; return [A[0] + (B[0] - A[0]) * t + n[0] * k, A[1] + (B[1] - A[1]) * t + n[1] * k]; };
  const openings = [ground === 'mesh'
    ? { s0: e0, s1: e1, y0: d[0] + 0.05, y1: d[1] - EDGE, depth: 0.06, mat: 'none', side: 'concrete' }
    : { s0: e0, s1: e1, y0: d[0] + 0.1, y1: d[1] - EDGE, depth: 0, mat: 'none' }];
  for (let i = 1; i + 1 < d.length; i++) openings.push({ s0: e0, s1: e1, y0: d[i] + 0.05, y1: d[i + 1] - EDGE, depth: 0, mat: 'none' });
  for (const [s0, s1] of cuts) openings.push({ s0, s1, y0: DEEP, y1: d[0] + 0.05, depth: 0, mat: 'none' });   // where a pit's own wall stands
  m.wall([A, B], DEEP, top + 0.05, 'concrete', { openings, v0: DEEP });
  // the mesh panels, their joints on the columns (phase: where the first column stands along the run, modulo a bay)
  if (ground === 'mesh') m.wall([at(e0, -0.06), at(e1, -0.06)], d[0] + 0.05, d[1] - EDGE, 'p1Mesh', { u0: e0 - phase + 2.5 });

  // railings of galvanised bars between the edges, a flat top rail; on the top deck seen from both sides
  m.thin(() => {
    for (let i = 1; i < d.length; i++) {
      const y0 = d[i] + 0.05, y1 = Math.min(d[i] + RAIL, TOP - 0.12), last = i === d.length - 1;
      m.wall([at(e0), at(e1)], y0, y1, 'p1Rail', { u0: 0.02 });
      if (last) m.wall([at(e1), at(e0)], y0, y1, 'p1Rail', { u0: 0.02 });
      const r0 = at(0), r1 = at(L);
      m.beam([r0[0], y1 + 0.03, r0[1]], [r1[0], y1 + 0.03, r1[1]], 0.08, 0.06, 'mensaGalv', { ends: false });
    }
    // the coping on the columns, 0.3 m wide; on the lower (north) half it runs a storey's height above the top deck
    const c0 = at(-0.02, 0.03), c1 = at(L + 0.02, 0.03), hc = top + RAIL + 0.3 < TOP - 0.3 ? 0.25 : 0.12;
    m.beam([c0[0], TOP - hc / 2, c0[1]], [c1[0], TOP - hc / 2, c1[1]], 0.3, hc, 'mensaGalv');
  });
  // crash rails along the open ground storey (two tubes, solid: the player does not walk into the car park)
  if (ground === 'open') {
    const spans = [];
    let s = e0;
    for (const [l0, l1] of lanes) { spans.push([s, l0]); s = l1; }
    spans.push([s, e1]);
    for (const [s0, s1] of spans) for (const h of [0.5, 0.95]) {
      const p = at(s0, -0.15), q = at(s1, -0.15);
      m.tube([p[0], d[0] + h, p[1]], [q[0], d[0] + h, q[1]], 0.05, 'mensaGalv', 6);
    }
  }
}

/** Columns in front of a front from a to b at the given distances along it (steel, galvanised; 0.14 x 0.24 m). */
function columns(a, b, list) {
  const A = P(...a), B = P(...b), L = Math.hypot(B[0] - A[0], B[1] - A[1]), t = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], n = [t[1], -t[0]];
  for (const s of list) {
    const c = [A[0] + t[0] * s + n[0] * 0.1, A[1] + t[1] * s + n[1] * 0.1], q = (i, j) => [c[0] + t[0] * 0.07 * i + n[0] * 0.12 * j, c[1] + t[1] * 0.07 * i + n[1] * 0.12 * j];
    m.block([q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)], DEEP, TOP + 0.04, { side: 'mensaGalv', top: 'mensaGalv' });
  }
}
const every = (from, to, step, off) => { const out = []; for (let s = off; s < to - 0.3; s += step) if (s > from + 0.3) out.push(s); return [from, ...out, to]; };

// north front: the ground storey open, with two lanes; east, south and west: closed with mesh
skin([U0, W1], [U1, W1], NORTH, { ground: 'open', lanes: LANES.map(([a, b]) => [a - U0, b - U0]) });
skin([U1, W1], [U1, T4[3]], NORTH, { phase: 0 });
skin([U1, T4[1]], [U1, W0], SOUTH, { phase: 0.85 });
skin([U1, W0], [U0, W0], SOUTH, { cuts: [[U1 - 27.4, U1 - 5.5], [U1 - 44.4, U1 - 40.1]], phase: 1.25 });
skin([U0, W0], [U0, T1[1]], SOUTH, { phase: 0 });
skin([U0, T1[3]], [U0, W1], NORTH, { phase: 0.35 });
// columns every 2.5 m (the aerial photo shows their shadows on the south front at u = 2 + 2.5 k)
{
  const along = every(U0, U1, 2.5, 2.0);
  columns([U1, W0], [U0, W0], along.map(u => U1 - u));
  columns([U0, W1], [U1, W1], along.filter(u => !LANES.some(([a, b]) => u > a && u < b)).map(u => u - U0));
  const west = every(W0, W1, 2.5, 2.45).filter(w => w < T1[1] - 0.2 || w > T1[3] + 0.2);
  columns([U0, W0], [U0, W1], west.map(w => w - W0));
  const east = every(W0, W1, 2.5, 2.45).filter(w => w < T4[1] - 0.2 || w > T4[3] + 0.2);
  columns([U1, W1], [U1, W0], east.map(w => W1 - w));
}

// ---------------------------------------------------------------- the bays seen through the open storeys
// The decks span the 16 m of each half without columns; behind the front the model shows a band 5 m deep: the deck,
// the soffit of the deck above, and a dark back where the car park goes on.
function bay(poly, back, y0, y1) {
  m.slab(pts(poly), y0, 'concrete');
  m.slab(pts(poly), y1, 'darkConcrete', { down: true });
  m.wall(pts(back), y0, y1, 'p1Inside');
}
{
  const S = [[U0, W0], [U1, W0], [U1, T4[1]], [U1 - BAY, T4[1]], [U1 - BAY, W0 + BAY], [U0 + BAY, W0 + BAY], [U0 + BAY, T1[1]], [U0, T1[1]]];
  const Sback = [[U1, T4[1]], [U1 - BAY, T4[1]], [U1 - BAY, W0 + BAY], [U0 + BAY, W0 + BAY], [U0 + BAY, T1[1]], [U0, T1[1]]];
  for (let i = 1; i < 3; i++) bay(S, Sback, SOUTH[i] + 0.05, SOUTH[i + 1] - EDGE);
  const N = [[U0, W1], [U1, W1], [U1, T4[3]], [U1 - BAY, T4[3]], [U1 - BAY, W1 - BAY], [U0 + BAY, W1 - BAY], [U0 + BAY, T1[3]], [U0, T1[3]]];
  const Nback = [[U0, T1[3]], [U0 + BAY, T1[3]], [U0 + BAY, W1 - BAY], [U1 - BAY, W1 - BAY], [U1 - BAY, T4[3]], [U1, T4[3]]];
  bay(N, Nback, NORTH[1] + 0.05, NORTH[2] - EDGE);
  // the ground storey of the north half is open on the north front only
  bay([[U0, W1], [U1, W1], [U1, W1 - BAY], [U0, W1 - BAY]], [[U0, W1 - BAY], [U1, W1 - BAY]], NORTH[0] + 0.1, NORTH[1] - EDGE);
  // stall lines on the decks along the long fronts, seen through the open storeys
  m.thin(() => {
    const bays = every(U0, U1, 2.5, 2.0).slice(1, -1);
    for (const u of bays) {
      for (const y of [SOUTH[1], SOUTH[2]]) line(u, W0 + 0.4, u, W0 + BAY - 0.1, () => y + 0.05);
      line(u, W1 - BAY + 0.1, u, W1 - 0.4, () => NORTH[1] + 0.05);
      if (!LANES.some(([a, b]) => u > a - 0.1 && u < b + 0.1)) line(u, W1 - BAY + 0.1, u, W1 - 0.4, () => NORTH[0] + 0.1);
    }
  });
}

/** A painted line 0.12 m wide from (u0, w0) to (u1, w1), y(x, z) the deck under it. */
function line(u0, w0, u1, w1, y) {
  const du = u1 - u0, dw = w1 - w0, l = Math.hypot(du, dw), su = -dw / l * 0.06, sw = du / l * 0.06;
  const q = [[u0 - su, w0 - sw], [u1 - su, w1 - sw], [u1 + su, w1 + sw], [u0 + su, w0 + sw]].map(([u, w]) => { const [x, z] = P(u, w); return [x, y(x, z) + 0.015, z]; });
  const n = cross(sub(q[1], q[0]), sub(q[2], q[0]));
  m.face(n[1] > 0 ? q : q.slice().reverse(), 'white', [[0, 0], [l, 0], [l, 0.12], [0, 0.12]]);
}

// ---------------------------------------------------------------- the top decks, the split and the ramps
{
  const south = [[U0, W0], [U1, W0], [U1, T4[1]], [T4[0], T4[1]], [T4[0], WS], [R3[2], WS], [R3[2], R3[1]], [R3[0], R3[1]], [R3[0], WS],
    [R2[2], WS], [R2[2], R2[1]], [R2[0], R2[1]], [R2[0], WS], [T1[2], WS], [T1[2], T1[1]], [U0, T1[1]]];
  const north = [[U0, W1], [U1, W1], [U1, T4[3]], [T4[0], T4[3]], [T4[0], WS], [R3[2], WS], [R3[2], R3[3]], [R3[0], R3[3]], [R3[0], WS],
    [R2[2], WS], [R2[2], R2[3]], [R2[0], R2[3]], [R2[0], WS], [T1[2], WS], [T1[2], T1[3]], [U0, T1[3]]];
  m.slab(pts(south), southDeck, 'concrete');
  m.slab(pts(north), northDeck, 'concrete');

  // stall lines (aerial photo): a row along each front and each side of the split, 5 m deep, 2.5 m apart
  m.thin(() => {
    const wells = [[R2[0] - 0.4, R2[2] + 0.4], [R3[0] - 0.4, R3[2] + 0.4]];
    const row = (u0, u1, w0, w1, y) => { for (const u of every(U0, U1, 2.5, 2.0).slice(1, -1)) if (u > u0 + 0.2 && u < u1 - 0.2 && !(w0 > 9 && w0 < 24 && wells.some(([a, b]) => u > a && u < b))) line(u, w0, u, w1, y); };
    row(U0, U1, W0 + 0.4, W0 + 5.0, southDeck);
    row(T1[2], T4[0], WS - 5.3, WS - 0.4, southDeck);
    row(T1[2], T4[0], WS + 0.4, WS + 5.0, northDeck);
    row(U0, U1, W1 - 5.0, W1 - 0.4, northDeck);
  });

  // the split: the south deck's edge and its railing over the north deck; below the edge the storey under the south
  // deck looks out over the north one
  for (const [u0, u1] of [[T1[2], R2[0]], [R2[2], R3[0]], [R3[2], T4[0]]]) {
    const a = P(u0, WS), b = P(u1, WS);
    m.wall([a, b], SPLIT_N - 0.3, SPLIT_S + 0.05, 'concrete', { openings: [{ s0: 0.1, s1: Math.hypot(b[0] - a[0], b[1] - a[1]) - 0.1, y0: SPLIT_N + 0.05, y1: SPLIT_S - EDGE, depth: 2.5, mat: 'p1Inside', side: 'darkConcrete', sill: 'p1Inside' }] });
    m.thin(() => {
      m.wall([a, b], SPLIT_S + 0.05, SPLIT_S + 1.0, 'p1Rail');
      m.wall([b, a], SPLIT_S + 0.05, SPLIT_S + 1.0, 'p1Rail');
      m.beam([a[0], SPLIT_S + 1.03, a[1]], [b[0], SPLIT_S + 1.03, b[1]], 0.08, 0.06, 'mensaGalv', { ends: false });
    });
  }
}

// the ramp wells: from the north top deck up to the south one (west, under the higher roof), and from the storey under
// the south top deck up to the north top deck (east); kerb walls 1 m above the higher side; roofs on steel posts,
// falling to the north (laser: 14.85-14.5 and 13.45-13.2)
for (const [r, ys, yn, roof0, roof1] of [[R2, SPLIT_S - 0.03, SPLIT_N, 14.85, 14.5], [R3, SOUTH[2] + 0.05, SPLIT_N, 13.45, 13.2]]) {
  const [u0, w0, u1, w1] = r, ramp = (x, z) => ys + (F.W(x, z) - w0) / (w1 - w0) * (yn - ys);
  m.slab(rect(u0, w0, u1, w1), ramp, 'darkConcrete');
  const deck = w => (w < WS ? southDeck(...P(u0, w)) : northDeck(...P(u0, w)));
  const top = (x, z) => Math.max(ramp(x, z), deck(F.W(x, z))) + 1.0;
  for (const [a, b] of [[u0 - 0.25, u0], [u1, u1 + 0.25]]) m.block(rect(a, w0, b, w1), SOUTH[2], top, { side: 'concrete', top: 'mensaGalv' });
  if (ys < SPLIT_S - 0.5) {                          // the south deck's edge over the lower ramp, and its parapet
    m.wall(pts([[u0, w0], [u1, w0]]), ys - 0.2, SPLIT_S + 1.0, 'concrete');
    m.wall(pts([[u1, w0], [u0, w0]]), SPLIT_S - 0.1, SPLIT_S + 1.0, 'concrete');
  }
  const roof = (x, z) => roof0 + (F.W(x, z) - (w0 - 0.4)) / (w1 - w0 + 0.8) * (roof1 - roof0), ring = rect(u0 - 0.4, w0 - 0.4, u1 + 0.4, w1 + 0.4);
  m.thin(() => {
    m.slab(ring, roof, 'frm2Membrane');
    m.slab(ring, (x, z) => roof(x, z) - 0.35, 'darkConcrete', { down: true });
    m.wall(ring, (x, z) => roof(x, z) - 0.45, roof, 'mensaGalv', { closed: true });
    for (const u of [u0 - 0.12, u1 + 0.12]) for (const w of [w0 + 0.3, (w0 + w1) / 2, w1 - 0.3]) {
      const [x, z] = P(u, w);
      m.box([x, (top(x, z) - 1 + roof(x, z) - 0.35) / 2, z], [0.2, roof(x, z) - 0.35 - top(x, z) + 1, 0.2], 'mensaGalv', F.yaw);
    }
  });
}

// ---------------------------------------------------------------- the stair towers
// T1 (stair and lift, west front): roof 15.5 behind a parapet to 15.9; T4 (stair, east front): parapet to 14.85. Fair-faced
// concrete like the slab edges; a door at the foot and onto each top deck, a narrow glazed strip up the stair (assumed).
for (const [t, roof, door, glass] of [[T1, 15.5, 'west', 'west'], [T4, 14.45, 'east', 'east']]) {
  const [u0, w0, u1, w1] = t, ring = rect(u0, w0, u1, w1), top = roof + 0.4;
  const len = w1 - w0, wide = u1 - u0, g = door === 'west' ? 4.55 : 4.5;
  const outer = door === 'west' ? [ring[3], ring[0]] : [ring[1], ring[2]];       // the front in the car park's outer front
  const s = door === 'west' ? (w => w - w0) : (w => w1 - w);
  m.wall(outer, DEEP, top, 'concrete', { v0: DEEP, openings: [
    { s0: Math.min(s(14.0), s(15.2)), s1: Math.max(s(14.0), s(15.2)), y0: g, y1: g + 2.2, depth: 0.2, mat: 'glassDoor', side: 'mensaGalv' },
    { s0: Math.min(s(16.6), s(17.6)), s1: Math.max(s(16.6), s(17.6)), y0: g + 3.0, y1: roof - 0.6, depth: 0.12, mat: 'glassDark', side: 'mensaGalv' }] });
  // the other three sides rise above the top decks; doors onto them
  const inner = door === 'west' ? [ring[0], ring[1], ring[2], ring[3]] : [ring[2], ring[3], ring[0], ring[1]];
  const sides = [[inner[0], inner[1]], [inner[1], inner[2]], [inner[2], inner[3]]];
  sides.forEach(([a, b], i) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), openings = [];
    if (i === 1) {                                     // the side facing into the car park: a door to each deck
      const toS = door === 'west' ? [L - (13.6 - w0), L - (12.4 - w0)] : [14.0 - w0, 15.2 - w0];
      openings.push({ s0: Math.max(0.2, Math.min(...toS)), s1: Math.min(L - 0.2, Math.max(...toS)), y0: SPLIT_S - 0.15 + 0.05, y1: SPLIT_S + 2.1, depth: 0.15, mat: 'glassDoor', side: 'mensaGalv' });
      const toN = door === 'west' ? [L - (19.0 - w0), L - (17.8 - w0)] : [17.8 - w0, 19.0 - w0];
      openings.push({ s0: Math.max(0.2, Math.min(...toN)), s1: Math.min(L - 0.2, Math.max(...toN)), y0: SPLIT_N + 0.05, y1: SPLIT_N + 2.3, depth: 0.15, mat: 'glassDoor', side: 'mensaGalv' });
    }
    m.wall([a, b], NORTH[2] - 0.3, top, 'concrete', { openings });
  });
  m.roof(ring, roof, top - roof, { top: 'frm2Membrane', wall: 'concrete', cap: 'mensaGalv', t: 0.3 });
  m.thin(() => { const [x, z] = P(u0 + wide * 0.35, w0 + len * 0.6); m.box([x, roof + 0.35, z], [1.4, 0.7, 1.6], 'greySteel', F.yaw); });
}

// ---------------------------------------------------------------- the north lanes: barriers and a card reader
// (barrier arms down: the car park is private, and the player stays out of it)
for (const [l0, l1] of LANES) {
  const g = NORTH[0];
  const [hx, hz] = P(l1 + 0.25, W1 + 0.45);
  m.box([hx, g + 0.55, hz], [0.35, 1.1, 0.35], 'yellow', F.yaw);
  const a = pt(l1 + 0.05, W1 + 0.45, g + 0.95), b = pt(l0 + 0.1, W1 + 0.45, g + 0.95);
  m.beam(a, b, 0.06, 0.09, 'p1Arm');
  const [rx, rz] = P(l1 + 0.3, W1 + 2.2);
  m.thin(() => { m.box([rx, g + 0.65, rz], [0.3, 1.3, 0.25], 'greySteel', F.yaw); m.box([rx, g + 1.15, rz - 0.0], [0.24, 0.3, 0.27], 'darkSteel', F.yaw); });
}
// the parking sign by the way in: a blue panel with a white P on a post
m.thin(() => {
  const u = LANES[0][0] - 1.2, w = W1 + 0.6, g = NORTH[0];
  const [x, z] = P(u, w);
  m.column(x, z, 0.04, g, g + 2.9, 'mensaGalv', 6);
  m.box([x, g + 2.55, z], [0.6, 0.6, 0.03], 'blue', F.yaw);
  const nf = [F.n[0] * 0.02, F.n[1] * 0.02], c = (du, y) => { const [px, pz] = P(u + du, w); return [px + nf[0], y, pz + nf[1]]; };
  // (seen from the north, so the stem is on the east)
  for (const [du0, du1, y0, y1] of [[0.07, 0.15, 2.33, 2.77], [-0.1, 0.07, 2.69, 2.77], [-0.1, 0.07, 2.5, 2.58], [-0.14, -0.06, 2.53, 2.74]]) {
    const q = [c(du0, g + y0), c(du1, g + y0), c(du1, g + y1), c(du0, g + y1)], n = cross(sub(q[1], q[0]), sub(q[2], q[0]));
    m.face(n[0] * F.n[0] + n[2] * F.n[1] > 0 ? q : q.slice().reverse(), 'white');
  }
});

m.foot.push(rect(U0, W0, U1, W1));

// ---------------------------------------------------------------- the yard: the transformer yard, the stair to the plant rooms
/**
 * A pit open to the sky, rectangular in (u, w). The bake cuts the ground over its bounding box along the world axes and
 * levels the ground round it, so the rest of that box is closed again at `fill` (as in galileo.mjs).
 */
function pit(r, floor, fill, routes) {
  const poly = rect(...r), xs = poly.map(p => p[0]), zs = poly.map(p => p[1]);
  const o = 0.15, box = [[Math.min(...xs) - o, Math.min(...zs) - o], [Math.max(...xs) + o, Math.min(...zs) - o], [Math.max(...xs) + o, Math.max(...zs) + o], [Math.min(...xs) - o, Math.max(...zs) + o]];
  m.holes.push({ poly, floor, routes });
  m.slab(box, fill, 'p1Asphalt', { holes: [poly] });
  m.slab(poly, floor, 'concrete');
  // the pit's own walls, facing in (the north side is the car park's front)
  const [u0, w0, u1, w1] = r;
  for (const [a, b] of [[[u0, w1], [u0, w0]], [[u0, w0], [u1, w0]], [[u1, w0], [u1, w1]]]) m.wall(pts([a, b]), floor - 0.1, fill + 0.05, 'concrete');
  return box;
}
/** A railing of galvanised bars on a path of [u, w] points at ground y, solid unless thin. */
function railing(path, y, { h = 0.9, solid = true } = {}) {
  for (let i = 0; i + 1 < path.length; i++) {
    const a = P(...path[i]), b = P(...path[i + 1]);
    const go = () => { m.wall([a, b], y, y + h - 0.05, 'p1Rail'); m.wall([b, a], y, y + h - 0.05, 'p1Rail'); };
    if (solid) go(); else m.thin(go);
    m.thin(() => m.beam([a[0], y + h - 0.025, a[1]], [b[0], y + h - 0.025, b[1]], 0.05, 0.05, 'mensaGalv', { ends: false }));
  }
}

// the transformer yard (NavigaTUM: "Vorraum Trafo Aussen" on the plant level): a pit 22 x 3.9 m in front of the south
// front, floor 0.15, a gangway of grating at 1.45 over most of it, a landing at 1.0 at its west end; railings round it
// on its concrete edge, a canopy over its north side at 5.6. No way down is visible from the yard: it is closed.
const YARD = 3.07;                                    // the bake levels the ground round the pits; the fill meets it
{
  const r = [5.5, -4.0, 27.4, W0];
  pit(r, 0.15, YARD, []);
  m.block(rect(5.5, -4.0, 7.9, W0), 0.15, 1.0, { side: 'concrete', top: 'concrete' });
  m.thin(() => {
    m.slab(rect(7.9, -3.7, 27.2, -0.7), 1.45, 'p1Grating');
    m.slab(rect(7.9, -3.7, 27.2, -0.7), 1.4, 'p1Grating', { down: true });
    for (const u of [8.2, 12.9, 17.6, 22.3, 26.9]) for (const w of [-3.5, -0.9]) { const [x, z] = P(u, w); m.box([x, 0.8, z], [0.1, 1.3, 0.1], 'mensaGalv', F.yaw); }
    // plant in the pit: two cabinets under the gangway's west end
    for (const u of [10.5, 14.5]) { const [x, z] = P(u, -0.45); m.box([x, 0.85, z], [2.2, 1.4, 0.5], 'greySteel', F.yaw); }
  });
  // the car park's front in the pit: concrete with steel doors and louvres (assumed: the laser sees nothing below 3 m)
  const A = P(27.4, W0), B = P(5.5, W0), L = 21.9, s = u => 27.4 - u;
  m.wall([A, B], 0.1, YARD + 0.05, 'concrete', { openings: [
    { s0: s(9.6), s1: s(8.4), y0: 1.0, y1: 3.0, depth: 0.12, mat: 'greySteel', side: 'mensaGalv' },
    { s0: s(13.5), s1: s(10.5), y0: 1.6, y1: 2.8, depth: 0.1, mat: 'louvre', side: 'mensaGalv' },
    { s0: s(21.0), s1: s(16.0), y0: 1.6, y1: 2.8, depth: 0.1, mat: 'louvre', side: 'mensaGalv' },
    { s0: s(23.5), s1: s(22.3), y0: 1.45, y1: 3.0, depth: 0.12, mat: 'greySteel', side: 'mensaGalv' },
    { s0: s(26.5), s1: s(24.5), y0: 1.6, y1: 2.8, depth: 0.1, mat: 'louvre', side: 'mensaGalv' }] });
  railing([[5.5, W0 - 0.05], [5.5, -4.0], [27.4, -4.0], [27.4, W0 - 0.05]], YARD);
  // the canopy (laser 5.6-5.8, out to 1.6 m)
  m.thin(() => m.block(rect(5.5, -1.6, 27.4, W0), 5.6, 5.8, { side: 'mensaGalv', top: 'ribLight', bottom: 'darkConcrete' }));
}

// the stair down to the plant rooms (aerial photo 2025, laser 2022): one flight of 12 steps going down eastwards along the
// pit's south side, from the yard (3.25) to a landing at 1.03 that runs back along the front to a steel door
{
  const r = [40.1, -2.35, 44.4, W0], floor = 1.03, top = 3.27, fill = 3.27;
  const route = (name, ...uw) => ({ name, path: uw.map(([u, w]) => P(u, w).map(c => +c.toFixed(2))) });
  pit(r, floor, fill, [route('basement stair', [37.4, -1.75], [40.0, -1.75], [44.0, -1.75])]);
  const n = 12, s0 = 40.1, s1 = 43.7, rise = (top - floor) / n, run = (s1 - s0) / n;
  for (let i = 0; i < n - 1; i++) m.block(rect(s0 + i * run, -2.35, s0 + (i + 1) * run, -1.15), floor - 0.05, top - (i + 1) * rise + 0.0, { side: 'concrete', top: 'concrete' });
  m.wall(pts([[44.4, W0], [40.1, W0]]), floor - 0.1, fill + 0.05, 'concrete', { openings: [{ s0: 0.6, s1: 1.8, y0: floor, y1: floor + 2.15, depth: 0.12, mat: 'greySteel', side: 'mensaGalv' }] });
  railing([[40.1, W0 - 0.05], [40.1, -1.15]], fill);
  railing([[40.1, -2.35], [44.4, -2.35], [44.4, W0 - 0.05]], fill);
  m.thin(() => {                                     // a handrail along the flight's open side
    const a = pt(40.2, -1.15, top + 0.9), b = pt(43.7, -1.15, floor + 0.9); m.beam(a, b, 0.05, 0.05, 'mensaGalv');
    for (const u of [40.3, 42.0, 43.6]) { const [x, z] = P(u, -1.15), y = top - (u - s0) / (s1 - s0) * (top - floor); m.box([x, y + 0.45, z], [0.04, 0.9, 0.04], 'mensaGalv', F.yaw); }
  });
}

// the switchgear kiosk (LoD2 108180747, ALKIS "Umformer"): a light grey box 2 m high with louvred doors
{
  const r = rect(50.6, -3.5, 54.3, -1.25), g = 3.2, fr = r.slice(2).concat(r.slice(0, 2));
  m.wall([...fr, fr[0]], DEEP, g + 2.0, 'frm2White', { openings: [{ s0: 0.4, s1: 1.6, y0: g + 0.1, y1: g + 1.85, depth: 0.03, mat: 'louvre' }, { s0: 2.0, s1: 3.2, y0: g + 0.1, y1: g + 1.85, depth: 0.03, mat: 'louvre' }] });
  m.slab(r, g + 2.05, 'greySteel');
  m.wall(r, g + 1.95, g + 2.05, 'greySteel', { closed: true });
  m.foot.push(r);
}

// the yard is asphalt (OpenStreetMap: a driveway along it) up to the supply station on the south
m.ground.push({ cls: 'asphalt', poly: rect(-4.0, -15.1, 55.4, W0) });

// ---------------------------------------------------------------- the recoolers east of the car park (aerial photo 2025)
// Three rows of dry coolers on steel legs, white casings with a double row of black fans on top; light grey pipes come
// out of the east front at 9.6 and run over them on a frame. A grated shaft at the foot of the east front.
{
  const g = 4.28;
  for (const [u0, u1, w0, w1] of [[64.2, 66.3, 0.5, 13.8], [64.2, 66.3, 20.3, 31.8], [69.0, 71.3, 20.3, 31.8]]) {
    const r = rect(u0, w0, u1, w1), L = w1 - w0;
    m.wall([r[1], r[2]], g - 0.3, 7.45, 'whitePanel', { openings: [{ s0: 0.2, s1: L - 0.2, y0: g + 0.05, y1: g + 1.15, depth: 0.7, mat: 'darkSteel', side: 'darkSteel' }] });
    m.wall([r[3], r[0]], g - 0.3, 7.45, 'whitePanel', { openings: [{ s0: 0.2, s1: L - 0.2, y0: g + 0.05, y1: g + 1.15, depth: 0.7, mat: 'darkSteel', side: 'darkSteel' }] });
    m.wall([r[0], r[1]], g - 0.3, 7.45, 'whitePanel');
    m.wall([r[2], r[3]], g - 0.3, 7.45, 'whitePanel');
    m.slab(r, 7.45, 'whitePanel');
    m.thin(() => {
      const k = Math.round(L / 1.2);
      for (let i = 0; i < k; i++) for (const du of [0.27, 0.73]) {
        const c = P(u0 + (u1 - u0) * du, w0 + (i + 0.5) * L / k), ring = [];
        for (let j = 0; j < 8; j++) { const a = (j + 0.5) / 8 * Math.PI * 2; ring.push([c[0] + Math.cos(a) * 0.45, c[1] + Math.sin(a) * 0.45]); }
        m.slab(ring, 7.47, 'black');
      }
    });
  }
  m.thin(() => {
    // the pipe bridge from the east front, then over the coolers
    for (const [i, w] of [21.9, 22.5, 23.1, 23.7].entries()) m.tube(pt(U1 + 0.1, w, 9.6 - (i % 2) * 0.1), pt(70.2, w, 9.6 - (i % 2) * 0.1), 0.17, 'iasSteel', 8);
    for (const u of [63.0, 63.6]) m.tube(pt(u, 21.6, 9.35), pt(u, 13.0, 9.35), 0.15, 'iasSteel', 8);
    for (const u of [63.0, 63.6]) m.tube(pt(u, 13.2, 9.4), pt(u, 13.2, 7.4), 0.15, 'iasSteel', 8);
    for (const u of [59.5, 63.3, 67.6]) for (const w of [21.5, 24.1]) { const [x, z] = P(u, w); m.box([x, (g + 2 + 9.3) / 2, z], [0.16, 9.3 - g - 2, 0.16], 'mensaGalv', F.yaw); }
    for (const u of [59.5, 63.3, 67.6]) m.beam(pt(u, 21.4, 9.35), pt(u, 24.2, 9.35), 0.12, 0.12, 'mensaGalv');
  });
  for (const u of [59.5, 63.3, 67.6]) for (const w of [21.5, 24.1]) { const [x, z] = P(u, w); m.box([x, g + 1.0, z], [0.16, 2.0, 0.16], 'mensaGalv', F.yaw); }
  m.slab(rect(U1 + 0.05, 24.0, 58.0, 30.5), 4.32, 'p1Grating');
  m.wall(rect(U1 + 0.05, 24.0, 58.0, 30.5), 3.9, 4.32, 'mensaGalv', { closed: true });
}

export default m;
