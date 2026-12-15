// entrepreneurship.mjs: the Entrepreneurship Center (UnternehmerTUM, TUM building 5433), Lichtenbergstraße 6, by a+r Architekten
// (2015), modelled by hand. Form, sizes and sources: docs/buildings/entrepreneurship.md. Heights are world metres (470 m above
// sea level = 0).
//
// A dark three-storey block of 82 x 36 m round three courtyards that open from the first floor up, two plant rooms on its
// roof and a one-storey hall with a green roof against the north side of its east half. Corrugated metal in dark brown-black,
// level in the window zones and upright in the bands at the floors, which stand a little proud. Tall single windows in light
// bronze boxes about 2.7 m apart, many behind bronze blinds; on the ground floor shop glazing in black frames, and louvre
// cladding with wide windows on the east side. The middle courtyard is a lane that runs south under the south wing to a white
// concrete portal.
import polygonClipping from 'polygon-clipping';
import { Model, clockwise, offset } from './kit.mjs';
import { KIT_INDEX } from '../../src/look/kitmaterials.js';

const m = new Model('entrepreneurship', { replaces: ['DEBY_LOD2_107614295', 'DEBY_LOD2_107614291'] });

// the plan's own frame: u east along the long faces (turned 8.28 degrees south), v south, from the north-west corner (laser)
const A = Math.atan2(11.8, 81.1), O = [-221.0, -535.9], E = [Math.cos(A), Math.sin(A)], S = [-Math.sin(A), Math.cos(A)];
const W = (u, v) => [O[0] + u * E[0] + v * S[0], O[1] + u * E[1] + v * S[1]];
const Wp = ring => ring.map(([u, v]) => W(u, v));
const P3 = (u, v, y) => { const [x, z] = W(u, v); return [x, y, z]; };
const rect = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];     // clockwise on the map
const YAW = A * 180 / Math.PI;

// heights (laser 2022 and the photos rectified with their solved poses): ground 4.9; the ground floor up to the first band,
// then two window zones between bands; roof deck and coping; the one-storey parts; the plant rooms. Round the courtyards
// the ground floor is taller and the first band deeper, so the first floor's windows there have a high sill (photo 5433_3).
const G = 4.9, FOOT = G - 3.6;
const B1 = [8.4, 9.25], Z1 = [9.25, 11.9], B2 = [11.9, 12.75], Z2 = [12.75, 15.45], TB = [15.45, 16.4];
const CB1 = [8.95, 10.2], CZ1 = [10.2, 11.9];
const ROOF = 16.05, LOW = 9.1, LOWTOP = 9.35, PLANT = 19.75, PLANTTOP = 20.0, SOFFIT = CB1[0];
const BAND = 0.15, WIN = 1.15, WD = 0.2, PANE = 2.15;   // bands stand proud; windows: width, reveal, upper pane

// the main block: u 0..81.87, v 0..36.19; the courtyards' walls (laser: their copings' edges, 0.15 m inside the walls)
const NE = 81.87, SO = 36.19;
const COURTS = { west: rect(12.8, 11.95, 28.6, 24.45), lane: rect(37.15, 7.25, 44.7, 29.25), east: rect(53.45, 11.55, 69.0, 24.35) };
const HALL = rect(41.4, -28.4, NE, 0), WELL = rect(54.7, -12.2, 68.2, -9.7);
const LOBBY = 40.1, LN = 12.45, LS = 30.0;              // the lobby's east face; the lane's open part runs from LN to LS
const LANE = [[37.15, LN], [44.7, LN], [44.7, SO], [LOBBY, SO], [LOBBY, LS], [37.15, LS]];   // open to the sky or the soffit

// a seeded random sequence, so that every bake draws the same blinds
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rand = rng(5433);

/** A straight run from a to b (plan points; its outside on the side of kit.mjs's walls). at(s, d): d metres behind the face. */
function run(a, b) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [t[1], -t[0]];
  return { L, path: [W(...a), W(...b)], at: (s, d = 0) => [a[0] + t[0] * s - n[0] * d, a[1] + t[1] * s - n[1] * d] };
}
/** An upright face along a run from s0 to s1, d behind its face, seen from outside (back: from behind). */
function pane(r, s0, s1, y0, y1, d, mat, uv, back = false) {
  const q = (s, y) => P3(...r.at(s, d), y), pts = [q(s1, y0), q(s0, y0), q(s0, y1), q(s1, y1)];
  const uvs = uv ?? [[s1 - s0, 0], [0, 0], [0, y1 - y0], [s1 - s0, y1 - y0]];
  if (back) m.face(pts.slice().reverse(), mat, uvs.slice().reverse()); else m.face(pts, mat, uvs);
}
/** A level strip along a run from depth d0 to d1. */
function flat(r, s0, s1, d0, d1, y, mat, down = false) {
  m.slab([W(...r.at(s0, d0)), W(...r.at(s1, d0)), W(...r.at(s1, d1)), W(...r.at(s0, d1))], y, mat, { down });
}
/** Window centres: n on a step, centred in a run of length L. */
const centred = (L, n, step) => Array.from({ length: n }, (_, k) => (L - (n - 1) * step) / 2 + k * step);
/** Window centres on an axis through `first`, every `step`, that fit between s0 and s1 with their width. */
const axis = (first, step, s0, s1, w = WIN) => { const out = []; for (let k = -40; k < 80; k++) { const c = first + k * step; if (c - w / 2 >= s0 - 1e-6 && c + w / 2 <= s1 + 1e-6) out.push(c); } return out; };

/** The glass of a window (panes of about 1.1 m, a transom near the sill) and maybe a bronze blind let down from the top. */
function glazing(r, s0, s1, y0, y1, blind) {
  const w = s1 - s0, k = Math.max(1, Math.round(w / 1.1)) * 1.1 / w, H = y1 - y0, yb = y1 - blind * H;
  const uv = (s, y) => [(s - s0) * k, y - y1 + 2 * PANE];
  if (blind < 0.97) pane(r, s0, s1, y0, yb, WD, 'entreWindow', [uv(s1, y0), uv(s0, y0), uv(s0, yb), uv(s1, yb)]);
  if (blind > 0.03) pane(r, s0, s1, yb, y1, WD - 0.05, 'entreBlind', [[w, yb - y0], [0, yb - y0], [0, H], [w, H]]);
}
const blindOf = p => (rand() < p ? (rand() < 0.65 ? 1 : 0.3 + 0.5 * rand()) : 0);

/** A window zone between two bands: corrugated metal with windows in bronze boxes at the centres cs (metres along the run);
 *  corner: windows that wrap round an outside corner at the run's start or end. */
function zone(r, [y0, y1], cs, { corner = [false, false], w = WIN, blinds = 0.3 } = {}) {
  const ops = cs.map(c => [c - w / 2, c + w / 2]);
  if (corner[0]) ops.push([0, 0.95]);
  if (corner[1]) ops.push([r.L - 0.95, r.L]);
  const openings = ops.map(([s0, s1]) => ({ s0, s1, y0, y1, depth: WD, mat: 'none', side: 'entreFrame', sill: 'entreFrame' }));
  m.wall(r.path, y0, y1, 'entreClad', { openings });
  for (const o of openings) glazing(r, Math.max(o.s0, WD), Math.min(o.s1, r.L - WD), y0, y1, blindOf(blinds));
}
/** Both window zones of a run, with the same windows. */
const zones = (r, cs, o = {}) => { zone(r, Z1, cs, o); zone(r, Z2, cs, o); };

/**
 * The ground floor along a run, up to the first band. ops: [s0, s1, kind] with kind shop (glazing in black frames, set
 * back), door (glass doors), win (a wide window above a sill, in a bronze box), roll (a delivery door). wall: the cladding
 * between; plinth: a dark plinth this high in front of it, broken by the doors.
 */
function ground(r, ops, { wall = 'entreClad', plinth = 0, top = B1[0], blinds = 0.3 } = {}) {
  const openings = [];
  for (const [s0, s1, kind] of ops) {
    if (kind === 'shop') openings.push({ s0, s1, y0: G - 0.05, y1: top, depth: 0.3, mat: 'entreShop', side: 'entreBand', sill: 'entreBand' });
    if (kind === 'door') openings.push({ s0, s1, y0: G - 0.05, y1: top, depth: 0.3, mat: 'glassDoor', side: 'entreBand', sill: 'entreBand' });
    if (kind === 'win') openings.push({ s0, s1, y0: 5.9, y1: top, depth: WD, mat: 'none', side: 'entreFrame', sill: 'entreFrame' });
    if (kind === 'roll') openings.push({ s0, s1, y0: G - 0.05, y1: 8.0, depth: 0.25, mat: 'physicsLouvre', side: 'entreBand', sill: 'entreBand' });
  }
  m.wall(r.path, FOOT, top, wall, { openings });
  for (const o of openings) if (o.mat === 'none') glazing(r, o.s0, o.s1, o.y0, o.y1, blindOf(blinds));
  if (plinth) {
    let s = 0;
    for (const [s0, s1] of [...ops.filter(o => o[2] === 'door' || o[2] === 'roll' || o[2] === 'shop'), [r.L, r.L]].sort((p, q) => p[0] - q[0])) {
      if (s0 > s + 0.05) pane(r, s, s0, FOOT, G + plinth, -0.03, 'entreBand');
      s = Math.max(s, s1);
    }
  }
}

/** A band round a ring (clockwise; court: its walls face into the ring), BAND proud of the zones, with its underside. */
function band(ring, [y0, y1], { court = false, top = false } = {}) {
  const face = offset(ring, court ? -BAND : BAND, true), [outer, inner] = court ? [ring, face] : [face, ring];
  m.wall(Wp(face), y0, y1, 'entreBand', { closed: true, back: court });
  m.slab(Wp(outer), y0, 'entreBand', { down: true, holes: [Wp(inner)] });
  if (top) m.slab(Wp(outer), y1, 'entreBand', { holes: [Wp(inner)] });
}
/** The edge of a one-storey part along a run: a band from the courtyard's first band down to the coping, coping, inner face. */
function lowEdge(r, { rail = false } = {}) {
  pane(r, 0, r.L, CB1[0], LOWTOP, -BAND, 'entreBand');
  flat(r, 0, r.L, -BAND, 0, CB1[0], 'entreBand', true);
  flat(r, 0, r.L, -BAND, 0.3, LOWTOP, 'darkSteel');
  pane(r, 0, r.L, LOW, LOWTOP, 0.3, 'entreBand', null, true);
  if (rail) m.thin(() => {                             // a glass railing on the terrace's edge, a dark handrail
    const a = P3(...r.at(0.1, 0.12), LOWTOP), b = P3(...r.at(r.L - 0.1, 0.12), LOWTOP), up = y => [[a[0], y, a[2]], [b[0], y, b[2]]];
    const [p0, p1] = up(LOWTOP), [q0, q1] = up(LOWTOP + 1.0), q = [p1, p0, q0, q1], uv = [[r.L, 0], [0, 0], [0, 1], [r.L, 1]];
    m.face(q, 'railGlass', uv); m.face(q.slice().reverse(), 'railGlass', uv.slice().reverse());
    m.beam([a[0], LOWTOP + 1.05, a[2]], [b[0], LOWTOP + 1.05, b[2]], 0.06, 0.06, 'darkSteel');
  });
}

// ---------------------------------------------------------------- the outside faces
{
  // north: windows on the south face's axis (photo 2015, rectified: every 2.74 m from u 2.29); on the ground floor louvre
  // cladding with a wide window under every third, west of the hall (unphotographed, like the east face)
  const N = run([0, 0], [NE, 0]);
  zones(N, axis(2.29, 2.74, 0.9, NE - 0.9));
  ground(run([0, 0], [41.4, 0]), axis(2.29 + 2.74, 8.22, 1, 40.4, 2.2).map(c => [c - 1.1, c + 1.1, 'win']), { wall: 'entreLouvre', plinth: 0.7 });
  // east: windows every 2.66 m from 3.05 m north of the south-east corner, a corner window there; on the ground floor
  // louvres over a dark plinth, three wide windows and a door (photo 2015, rectified)
  const Ea = run([NE, 0], [NE, SO]);
  zones(Ea, axis(SO - 3.05, 2.66, 0.6, SO - 1.5), { corner: [false, true], blinds: 0.35 });
  ground(Ea, [[SO - 10.1, SO - 7.95, 'win'], [SO - 14.1, SO - 11.95, 'win'], [SO - 22.25, SO - 20.0, 'win'], [SO - 18.5, SO - 17.5, 'door']], { wall: 'entreLouvre', plinth: 0.7 });
  // south: windows every 2.74 m from u 2.29 and the corner window; many blinds down (photos 2015 and 2022)
  const So = run([NE, SO], [0, SO]);
  zones(So, axis(NE - 2.29, -2.74, 0.9, NE - 0.6).filter(s => s > 1), { corner: [true, false], blinds: 0.45 });
  // ground floor, east to west: louvre screens before the workshop's glazing with two doors and one bay open; shop glazing
  // in 2.73 m bays with a door; the passage and the lobby under the white portal; shop glazing to the west end
  const s1 = run([NE, SO], [63.4, SO]), u = x => NE - x;
  ground(s1, [[u(75.2), u(73.6), 'door'], [u(71.7), u(69.0), 'shop'], [u(68.9), u(67.3), 'door']], { wall: 'entreLouvre', plinth: 0.3 });
  const s2 = run([63.4, SO], [44.7, SO]), u2 = x => 63.4 - x;
  ground(s2, [[0.05, u2(51.3), 'shop'], [u2(51.2), u2(49.8), 'door'], [u2(49.7), u2(45.35), 'shop']]);
  const s3 = run([LOBBY, SO], [0, SO]);                 // clad behind the portal, glazing west of it
  ground(s3, [[LOBBY - 32.3, LOBBY - 0.25, 'shop']]);
  // west: windows every 2.66 m centred; the ground floor like the east face (unphotographed)
  const Wf = run([0, SO], [0, 0]);
  zones(Wf, centred(SO, 13, 2.66));
  ground(Wf, [4.795, 12.775, 20.755, 28.735].map(c => [c - 1.1, c + 1.1, 'win']), { wall: 'entreLouvre', plinth: 0.7 });
  const outer = rect(0, 0, NE, SO);
  band(outer, B1, { top: true }); band(outer, B2, { top: true }); band(outer, TB);
}

// ---------------------------------------------------------------- the courtyards
{
  // upper floors: walls face into the courts, windows on a 2.7 m axis, those of the first floor short (photo 5433_3)
  const up = (ring, wins) => {
    const r = ring.slice().reverse();
    for (let i = 0; i < 4; i++) { const R = run(r[i], r[(i + 1) % 4]), [cs, o = {}] = wins(i, R.L); zone(R, CZ1, cs, o); zone(R, Z2, cs, o); }
  };
  const even = (i, L) => [centred(L, Math.max(1, Math.floor((L - 1) / 2.7)), 2.7)];
  up(COURTS.west, even);
  up(COURTS.east, even);
  // the lane: eight windows a side; the south wing bridges it with one column of windows near its west end
  up(COURTS.lane, (i, L) => (i === 0 ? [[1.1]] : i % 2 ? [centred(L, 8, 2.7)] : even(i, L)));
  for (const c of Object.values(COURTS)) { band(c, CB1, { court: true, top: true }); band(c, B2, { court: true, top: true }); band(c, TB, { court: true }); }
  // ground floors round the open parts: tall shop glazing with doors, cladding; the one-storey parts' edges
  const shopRun = (a, b, doors = [], to = null) => {
    const r = run(a, b), ops = [], end = to ?? r.L - 0.3;
    let s = 0.3;
    for (const [d0, d1] of [...doors].sort((p, q) => p[0] - q[0])) { ops.push([s, d0 - 0.1, 'shop'], [d0, d1, 'door']); s = d1 + 0.1; }
    ops.push([s, end, 'shop']);
    ground(r, ops, { top: CB1[0] });
    return r;
  };
  // west court: open part u 12.8-28.6, v 11.95-21.3, a one-storey strip south of it
  lowEdge(shopRun([12.8, 21.3], [28.6, 21.3]));
  shopRun([28.6, 21.3], [28.6, 11.95]);
  shopRun([28.6, 11.95], [12.8, 11.95], [[6.6, 8.8]]);
  shopRun([12.8, 11.95], [12.8, 21.3]);
  m.slab(Wp(rect(12.8, 21.3, 28.6, 24.45)), LOW, 'entreRoof');
  // east court: open part u 53.45-60.4, v 11.55-21.3; the one-storey parts east and south of it carry a terrace
  lowEdge(shopRun([53.45, 21.3], [60.4, 21.3]), { rail: true });
  lowEdge(shopRun([60.4, 21.3], [60.4, 11.55]), { rail: true });
  shopRun([60.4, 11.55], [53.45, 11.55]);
  shopRun([53.45, 11.55], [53.45, 21.3], [[3.6, 5.8]]);
  m.slab(Wp([[60.4, 11.55], [69.0, 11.55], [69.0, 24.35], [53.45, 24.35], [53.45, 21.3], [60.4, 21.3]]), LOW, 'plate');
  // the lane (photo 5433_3): glazing with a door on each side, cladding towards the south wing; at its north end a
  // one-storey part under a green roof
  lowEdge(shopRun([44.7, LN], [37.15, LN], [[3.0, 4.5]]));
  m.slab(Wp(rect(37.15, 7.25, 44.7, LN)), LOW, 'sedum');
  shopRun([37.15, LN], [37.15, LS], [[16.0 - LN, 17.1 - LN]], 22.2 - LN);
  const east = run([44.7, SO], [44.7, LN]), at = v => SO - v;
  ground(east, [[at(28.5) + 0.4, at(26.5) - 0.4, 'door'], [at(23.2), at(17.7) - 0.1, 'shop'], [at(17.7), at(16.6), 'door'], [at(16.6) + 0.1, east.L - 0.3, 'shop']], { top: CB1[0] });
}

// ---------------------------------------------------------------- the passage under the south wing, the lobby, the portal
{
  // the passage runs from the lane to the south face, 4.6 m wide (laser, photo 5433_3); the lobby west of it opens to the
  // lane with glass doors beside a dark pier
  ground(run([37.15, LS], [LOBBY, LS]), [[0.1, 2.1, 'door']], { top: SOFFIT });
  ground(run([LOBBY, LS], [LOBBY, SO]), [], { top: SOFFIT });
  m.slab(Wp(rect(37.15, COURTS.lane[2][1], 44.7, SO)), SOFFIT, 'galileoSoffit', { down: true });
  pane(run([44.7, SO], [LOBBY, SO]), 0, 44.7 - LOBBY, B1[0], SOFFIT, 0, 'entreBand', null, true);   // above the passage's mouth
  // the white concrete portal round the passage's mouth (photo 2015; laser: top 8.3, 1.3 m deep), a round white column
  const box = (r, y0, y1) => m.block(Wp(r), y0, y1, { side: 'studiRender', top: 'studiRender', bottom: 'studiRender' });
  box(rect(32.3, SO, 45.3, 37.45), 7.85, 8.35);
  box(rect(32.3, SO, 32.8, 37.45), FOOT, 7.85);
  box(rect(44.7, SO, 45.3, 37.45), FOOT, 7.85);
  const c = W(40.5, 35.85); m.column(c[0], c[1], 0.2, FOOT, SOFFIT, 'studiRender', 12);
  // the white stele before the portal and the red parcel box by the east face (photos 2015 and 2022)
  const st = W(31.4, 38.7); m.box([st[0], G + 0.9, st[1]], [0.9, 2.6, 0.35], 'studiRender', YAW);
  const pb = W(84.0, 29.3); m.box([pb[0], G + 0.55, pb[1]], [0.3, 1.3, 0.3], 'frm2Red', YAW); m.box([pb[0], G + 1.35, pb[1]], [0.7, 0.5, 0.45], 'frm2Red', YAW);
}

// ---------------------------------------------------------------- roof, plant rooms, roof gear
{
  const outer = rect(0, 0, NE, SO), inner = offset(outer, -0.35, true), courts = Object.values(COURTS), out = courts.map(c => offset(c, 0.35, true));
  m.slab(Wp(inner), ROOF, 'entreRoof', { holes: out.map(Wp) });
  m.slab(Wp(offset(outer, BAND, true)), TB[1], 'darkSteel', { holes: [Wp(inner)] });
  m.wall(Wp(inner), ROOF, TB[1], 'entreBand', { closed: true, back: true });
  courts.forEach((c, i) => {
    m.slab(Wp(out[i]), TB[1], 'darkSteel', { holes: [Wp(offset(c, -BAND, true))] });
    m.wall(Wp(out[i]), ROOF, TB[1], 'entreBand', { closed: true });
  });
  // the plant rooms (laser: top 20.0), clad like the walls, a dark louvre on the south faces
  for (const [p, vent] of [[rect(12.2, 4.7, 32.7, 11.85), [14, 16]], [rect(49.3, 24.3, 69.82, 31.8), [52, 54]]]) {
    m.wall(Wp(p), ROOF - 0.05, PLANTTOP, 'entreClad', { closed: true });
    m.roof(Wp(p), PLANT, PLANTTOP - PLANT, { top: 'entreRoof', wall: 'entreClad', cap: 'darkSteel', t: 0.3 });
    const r = run(p[2], p[3]); pane(r, p[2][0] - vent[1], p[2][0] - vent[0], 18.4, 19.5, -0.03, 'physicsLouvre');
  }
  // white units with fans and the pipes between them (aerial photo 2025)
  m.thin(() => {
    const unit = (u, v, w, d, h, fans) => {
      const c = W(u, v); m.box([c[0], ROOF + h / 2, c[1]], [w, h, d], 'whiteSteel', YAW);
      for (const [fu, fv] of fans) { const f = W(u + fu, v + fv); m.column(f[0], f[1], 0.42, ROOF + h, ROOF + h + 0.08, 'black', 10); }
    };
    unit(31.35, 14.0, 1.8, 3.0, 1.2, [[0, -0.7], [0, 0.7]]);
    unit(50.6, 21.5, 3.0, 3.0, 1.2, [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]);
    unit(55.6, 7.5, 1.4, 1.0, 0.8, []);
    const pipe = pts => pts.slice(1).forEach((q, i) => m.beam(P3(...pts[i], ROOF + 0.35), P3(...q, ROOF + 0.35), 0.25, 0.25, 'whiteSteel'));
    pipe([[31.4, 15.5], [31.4, 24.4]]);
    pipe([[51.4, 20.0], [51.4, 7.2], [54.9, 7.2]]);
  });
}

// ---------------------------------------------------------------- the hall north of the east half (the MakerSpace workshop)
{
  // one storey (laser: roof 9.0-9.2, coping 9.3); louvre cladding over a plinth with wide windows, a delivery door on the
  // north side (the sign by the road points deliveries this way); unphotographed, so it follows the main block's east face
  const Hw = run([41.4, 0], [41.4, -28.4]), Hn = run([41.4, -28.4], [NE, -28.4]), He = run([NE, -28.4], [NE, 0]);
  const wins = (L, n, w = 2.2) => centred(L, n, 5.4).map(c => [c - w / 2, c + w / 2, 'win']);
  ground(Hw, wins(Hw.L, 5), { wall: 'entreLouvre', plinth: 0.7 });
  ground(Hn, [...wins(28, 5), [32.5, 36.5, 'roll']], { wall: 'entreLouvre', plinth: 0.7 });
  ground(He, wins(He.L, 5), { wall: 'entreLouvre', plinth: 0.7 });
  const path = [[41.4, -0.15], [41.4, -28.4], [NE, -28.4], [NE, -0.15]], face = offset(path, BAND);
  m.wall(Wp(face), B1[0], LOWTOP, 'entreBand');
  m.slab(Wp([...face, ...path.slice().reverse()]), B1[0], 'entreBand', { down: true });
  m.slab(Wp([[41.25, 0], [41.25, -28.55], [82.02, -28.55], [82.02, 0], [81.52, 0], [81.52, -28.05], [41.75, -28.05], [41.75, 0]]), LOWTOP, 'darkSteel');
  m.wall(Wp([[41.75, 0], [41.75, -28.05], [81.52, -28.05], [81.52, 0]]), LOW, LOWTOP, 'entreBand', { back: true });
  // the green roof with a gravel margin (aerial photo: brownish sedum, a light border)
  m.slab(Wp([[41.75, 0], [41.75, -28.05], [81.52, -28.05], [81.52, 0], [80.72, 0], [80.72, -27.25], [42.55, -27.25], [42.55, 0]]), LOW, 'gravel');
  const rim = offset(WELL, 0.4, true);
  m.slab(Wp(rect(42.55, -27.25, 80.72, 0)), LOW, 'galileoRoof', { holes: [Wp(rim)] });
  // the light well: a narrow open court in the hall (laser: open down to 4.8, a light coping round it)
  m.thin(() => {
    m.wall(Wp(WELL.slice().reverse()), G - 0.1, LOW, 'entreShop', { closed: true, v0: G - 0.05 });
    m.wall(Wp(WELL.slice().reverse()), LOW, LOWTOP + 0.1, 'concrete', { closed: true });
    m.wall(Wp(rim), LOW, LOWTOP + 0.1, 'concrete', { closed: true });
    m.slab(Wp(rim), LOWTOP + 0.1, 'concrete', { holes: [Wp(WELL)] });
    m.slab(Wp(WELL), G + 0.05, 'plate');
    // roof lights and vents
    for (const [u, v] of [[45.81, -25.46], [45.85, -16.88], [45.85, -11.32], [48.89, -11.26], [75.27, -10.55], [75.6, -6.86]]) {
      const c = W(u, v); m.box([c[0], LOW + 0.3, c[1]], [1.0, 0.6, 1.0], 'whiteSteel', YAW);
    }
  });
}

// ---------------------------------------------------------------- footprints and ground
{
  const close = r => [...r, r[0]];
  const body = polygonClipping.union([close(rect(0, 0, NE, SO))], [close(HALL)]);
  const cut = polygonClipping.difference(body, [close(rect(12.8, 11.95, 28.6, 21.3))], [close(LANE)], [close(rect(53.45, 11.55, 60.4, 21.3))]);
  // in three pieces through the courts (the bake takes no holes): the courts keep their lawns and trees
  for (const [a, b] of [[-1, 20.9], [20.9, 57], [57, 90]]) {
    for (const poly of polygonClipping.intersection(cut, [close(rect(a, -40, b, 50))])) m.foot.push(clockwise(Wp(poly[0].slice(0, -1))));
  }
  m.ground.push({ cls: 'asphalt', poly: Wp(LANE) });
  m.ground.push({ cls: 'paving', poly: Wp(rect(32.3, SO, 45.3, 37.45)) });
}

// the corrugated metal of the window zones runs level: turn its u and v
{
  const k = KIT_INDEX.entreClad;
  for (let i = 0; i < m.mat.length; i++) if (m.mat[i] === k) { const t = m.uv[2 * i]; m.uv[2 * i] = m.uv[2 * i + 1]; m.uv[2 * i + 1] = t; }
}

export default m;
