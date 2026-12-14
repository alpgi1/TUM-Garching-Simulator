// mensa.mjs: the Mensa Garching (meck architekten, opened 2019), modelled by hand. A square of 75.6 m around a
// courtyard, two storeys clad in large untreated timber panels (laminated veneer lumber), bands of glass in light
// aluminium frames with the rails of fabric screens, a passage from the north, a covered hall in front of the cafeteria
// and an arcade to the south, all three open to walk through. Sizes and sources: docs/buildings/mensa.md.
// Heights are world metres (470 m above sea level = 0).
import { Model } from './kit.mjs';

const m = new Model('mensa', { replaces: ['DEBY_LOD2_108180799'] });
export default m;

// The building's own frame: u east along the north facade, v south along the west facade, metres from the north-west
// corner of the roof (laser). It is turned 8 degrees clockwise from the map grid.
const O = [242.522, -603.863], A = 8 * Math.PI / 180, C = Math.cos(A), S = Math.sin(A);
const W = (u, v) => [O[0] + u * C - v * S, O[1] + u * S + v * C];
const P = (u, y, v) => { const [x, z] = W(u, v); return [x, y, z]; };
const rect = (u0, v0, u1, v1) => [W(u0, v0), W(u1, v0), W(u1, v1), W(u0, v1)];
// Flat parts take their uvs in this frame: map coordinates this far from the origin would not fit the packed uvs.
{
  const slab = m.slab.bind(m);
  m.slab = (poly, y, mat, o) => {
    const k = m.uv.length;
    slab(poly, y, mat, o);
    for (let i = k; i < m.uv.length; i += 2) {
      const dx = m.pos[i * 1.5] - O[0], dz = m.pos[i * 1.5 + 2] - O[1];
      m.uv[i] = dx * C + dz * S; m.uv[i + 1] = -dx * S + dz * C;
    }
  };
}

const SIZE = 75.6, B = SIZE / 29;                    // the facade grid: 29 bays of 2.607 m, timber panels half as wide
const FOOT = 0.8;                                    // walls start below the ground (4.3-4.7)
const GF = 7.4, SILL = 8.15, TRANSOM = 9.68, HEAD = 13.6, ROOF = 15.85, TOP = 16.4;
const LOW = 4.45;                                    // sill of the ground-floor glass
const COURT = { u0: 5 * B, u1: 16 * B, v0: 13 * B, v1: 24 * B };
const HALL = 9 * B;                                  // the kitchen's back wall: north side of the covered hall
const PASS = 7 * B;                                  // east side of the passage from the north

// A facade face from a to b (local [u, v]); its outside is on the left looking from a to b.
const side = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, b, t: [(b[0] - a[0]) / L, (b[1] - a[1]) / L], L }; };
/** The point s along face f, d metres behind it (negative: in front), at height y. */
const at = (f, s, y, d = 0) => { const n = [f.t[1], -f.t[0]]; return P(f.a[0] + f.t[0] * s - n[0] * d, y, f.a[1] + f.t[1] * s - n[1] * d); };
/** A flat panel on face f from s0 to s1, d metres behind it (negative: in front), facing out. */
const panel = (f, s0, s1, y0, y1, mat, d = 0) => m.face([at(f, s1, y0, d), at(f, s0, y0, d), at(f, s0, y1, d), at(f, s1, y1, d)], mat, [[s1, y0], [s0, y0], [s0, y1], [s1, y1]]);
const wall = (f, y0, y1, mat, openings = []) => m.wall([W(...f.a), W(...f.b)], y0, y1, mat, { openings, v0: 4.3 });
const glass = (s0, s1, y0, y1, mat = 'mensaGlass', depth = 0.15) => ({ s0, s1, y0, y1, mat, depth, side: 'mensaAlu' });
const open = (s0, s1) => ({ s0, s1, y0: FOOT, y1: GF, mat: 'none', depth: 0 });
/** The upper band of glass: a low pane under the transom and a tall one, or a fabric screen let down over the tall one. */
const band = (s0, s1, screen = 0) => screen
  ? [glass(s0, s1, SILL, TRANSOM), glass(s0, s1, TRANSOM, screen), { s0, s1, y0: screen, y1: HEAD, mat: 'mensaScreen', depth: 0.07, side: 'mensaAlu' }]
  : [glass(s0, s1, SILL, TRANSOM), glass(s0, s1, TRANSOM, HEAD)];
const bands = [];                                    // [face, s0, s1, y0, y1]: for the rails and boxes

// ---------------------------------------------------------------- the four outer facades
const N = side([0, 0], [SIZE, 0]), E = side([SIZE, 0], [SIZE, SIZE]), Sd = side([SIZE, SIZE], [0, SIZE]), Wd = side([0, SIZE], [0, 0]);
// north: the passage, a glazed service door, a lower band of glass in front of the servery
wall(N, FOOT, TOP, 'mensaTimber', [open(5 * B, PASS), glass(7.5 * B, 10.5 * B, 4.4, 7.0, 'glassDoor', 0.25), glass(5 * B, 21 * B, SILL, 11.6)]);
bands.push([N, 5 * B, 21 * B, SILL, 11.6]);
// east: a window in the closed north part, the loading bay down at the ramp, the entrance in its porch, a dark band of
// glass on the ground floor, and the dining hall above with its screens let down (as in the photo of March 2020)
wall(E, FOOT, TOP, 'mensaTimber', [
  glass(0.5 * B, 3 * B, 9.6, 12.6), { s0: 6.4, s1: 16.4, y0: 3.3, y1: GF, mat: 'ribLight', depth: 0.35, side: 'mensaTimber', sill: 'concrete' },
  { s0: HALL, s1: 11 * B, y0: 4.42, y1: GF, mat: 'glassDoor', depth: 1.8, side: 'mensaTimber', sill: 'concrete' },
  glass(44.7, 61.8, 4.7, GF, 'glassDark', 0.1), ...band(HALL, SIZE, 10.0)]);
bands.push([E, HALL, SIZE, SILL, HEAD]);
// south: closed corners, the glass lobby, the arcade; the dining hall's glass runs the whole length
wall(Sd, FOOT, TOP, 'mensaTimber', [glass(9 * B, 13 * B, LOW, GF, 'mensaGlassLow'), open(13 * B, 24 * B), ...band(0, SIZE)]);
bands.push([Sd, 0, SIZE, SILL, HEAD]);
// west: the cafeteria's glass on the ground floor; above, small windows in the north block, then the dining hall
wall(Wd, FOOT, TOP, 'mensaTimber', [glass(5 * B, 26 * B, LOW, GF, 'mensaGlassLow'), glass(25 * B, 28 * B, 8.3, 11.5, 'mensaGlassLow'), ...band(0, 20 * B)]);
bands.push([Wd, 0, 20 * B, SILL, HEAD], [Wd, 25 * B, 28 * B, 8.3, 11.5]);

// a light concrete plinth where the timber meets the ground
const plinth = (f, gaps) => { let s = 0; for (const [a, b] of [...gaps.sort((p, q) => p[0] - q[0]), [f.L, f.L]]) { if (a > s + 0.01) panel(f, s, a, 2.5, 4.68, 'concrete', -0.015); s = Math.max(s, b); } };
m.thin(() => {
  plinth(N, [[5 * B, PASS], [7.5 * B, 10.5 * B]]);
  plinth(E, [[6.4, 16.4], [HALL, 11 * B]]);
  plinth(Sd, [[9 * B, 24 * B]]);
  plinth(Wd, [[5 * B, 26 * B]]);
});

// ---------------------------------------------------------------- the courtyard and the open ground floor
// The courtyard's four faces above the open ground floor (north: the covered hall, south: the arcade) and full height
// where the cafeteria (west) and the foyer (east) stand behind glass.
const CN = side([COURT.u1, COURT.v0], [COURT.u0, COURT.v0]), CW = side([COURT.u0, COURT.v0], [COURT.u0, COURT.v1]);
const CS = side([COURT.u0, COURT.v1], [COURT.u1, COURT.v1]), CE = side([COURT.u1, COURT.v1], [COURT.u1, COURT.v0]);
for (const f of [CN, CW, CS, CE]) { wall(f, GF, TOP, 'mensaTimber', band(0, f.L)); bands.push([f, 0, f.L, SILL, HEAD]); }
// Ground floor, west line (u = 5 bays): grey concrete along the passage (as seen through it in the photo from the
// north-west), then the cafeteria's glass towards the hall and the courtyard, the south block along the arcade.
const GW = side([COURT.u0, HALL], [COURT.u0, SIZE]);
wall(side([COURT.u0, 0], [COURT.u0, HALL]), FOOT, GF, 'concrete');
wall(GW, FOOT, GF, 'mensaTimber', [glass(0, 15 * B, LOW, GF, 'mensaGlassLow')]);
// east line (u = 16 bays): glass all along, the lobby by the arcade and the foyer with the grand stair
const GE = side([COURT.u1, SIZE], [COURT.u1, HALL]);
wall(GE, FOOT, GF, 'mensaTimber', [glass(0, GE.L, LOW, GF, 'mensaGlassLow')]);
// the kitchen: its dark back wall along the hall, its concrete side along the passage
const KS = side([COURT.u1, HALL], [PASS, HALL]), KW = side([PASS, HALL], [PASS, 0]);
wall(KS, FOOT, GF, 'darkSteel');
wall(KW, FOOT, GF, 'concrete');
// ceilings of the passage, the hall and the arcade (solid: nothing above them is in reach)
const hall = [W(COURT.u0, 0), W(PASS, 0), W(PASS, HALL), W(COURT.u1, HALL), W(COURT.u1, COURT.v0), W(COURT.u0, COURT.v0)];
const arcade = rect(COURT.u0, COURT.v1, COURT.u1, SIZE);
m.slab(hall, GF, 'mensaSoffit', { down: true });
m.slab(arcade, GF, 'mensaSoffit', { down: true });
// dark round columns on the 5.22 m grid
for (const u of [16.98, 22.18, 27.4, 32.62, 37.84]) for (const v of [27.3, 32.55, 63.9, 69.15, 74.4]) { const [x, z] = W(u, v); m.column(x, z, 0.2, 3.8, GF, 'darkSteel', 12); }
for (const v of [1.1, 6.35, 11.6, 16.85, 22.1]) { const [x, z] = W(16.98, v); m.column(x, z, 0.2, 3.8, GF, 'darkSteel', 12); }
// the lit signs on the hall's back wall: CAFETERIA pointing west, MENSA pointing east
m.thin(() => { panel(KS, 18.7, 22.7, 6.45, 6.8, 'mensaLed', -0.04); panel(KS, 8.9, 11.7, 6.45, 6.8, 'mensaLed', -0.04); });

// ---------------------------------------------------------------- roof
// Light membrane at 15.85 inside a coping 0.5 m wide (outside) and 0.8 m wide (courtyard); a raised plant deck in the
// north with an upstand; solar panels in rows facing south; hatches and boxes.
const court = rect(COURT.u0, COURT.v0, COURT.u1, COURT.v1), courtRim = rect(COURT.u0 - 0.8, COURT.v0 - 0.8, COURT.u1 + 0.8, COURT.v1 + 0.8);
const inner = rect(0.5, 0.5, SIZE - 0.5, SIZE - 0.5), plant = rect(7.2, 7.3, 67.8, 23.6);
m.slab(inner, ROOF, 'mensaRoof', { holes: [courtRim, plant] });
m.slab(rect(0, 0, SIZE, SIZE), TOP, 'mensaAlu', { holes: [inner] });
m.slab(courtRim, TOP, 'mensaAlu', { holes: [court] });
m.wall(inner, ROOF, TOP, 'mensaTimber', { closed: true, back: true });
m.wall(courtRim, ROOF, TOP, 'mensaTimber', { closed: true });
m.wall(plant, ROOF, 18.65, 'greyPanel', { closed: true });
m.roof(plant, 17.45, 1.2, { top: 'mensaRoof', wall: 'greyPanel', cap: 'mensaAlu', t: 1.0 });
const box = (u, v, w, d, y, h, mat = 'greyPanel') => { const [x, z] = W(u, v); m.box([x, y + h / 2, z], [w, h, d], mat, 8); };
for (const [u, v] of [[3.5, 4], [3.5, 10], [2.5, 16], [48.5, 4], [54.5, 4], [58, 4], [69, 4], [73, 4], [8.5, 27.5], [24.5, 27.5], [50.5, 27.5],
  [66, 27.5], [8.5, 48.5], [50.5, 48.5], [66, 48.5], [8.5, 69], [24.5, 69], [50.5, 69], [66, 69]]) box(u, v, 1.5, 1.5, ROOF, 0.55);
box(19.5, 12.5, 3, 5, 17.45, 1.3);                                   // fans
for (const [u, v, w, d] of [[14.5, 10, 1.5, 1.5], [14.5, 14.5, 1.5, 1.5], [14.5, 21, 1.5, 1.5], [11.5, 19.5, 1.5, 3], [19, 18.5, 1.5, 1.5], [24, 18.5, 1.5, 1.5],
  [35, 18.5, 1.5, 1.5], [40, 18.5, 1.5, 1.5], [48, 13.25, 1.5, 3.5], [47.5, 20, 1.5, 1.5], [54.5, 19.5, 1.5, 1.5], [62, 18.5, 1.5, 1.5], [63, 13, 1.5, 1.5]]) box(u, v, w, d, 17.45, 0.9);
box(62.75, 21.5, 6.5, 3, 17.45, 2.5, 'glassWhite');                 // the glazed stair head
m.thin(() => {
  // solar panels: rows 1.1 m deep, from 16.55 at the back down to 15.95
  const row = (u0, u1, v) => {
    const a = P(u0, 15.95, v + 0.55), b = P(u1, 15.95, v + 0.55), c = P(u1, 16.55, v - 0.55), d = P(u0, 16.55, v - 0.55), L = u1 - u0;
    m.face([a, b, c, d], 'solar', [[0, 0], [L, 0], [L, 1.25], [0, 1.25]]);
    m.face([P(u1, ROOF, v - 0.55), P(u0, ROOF, v - 0.55), d, c], 'darkSteel', [[0, 0], [L, 0], [L, 0.7], [0, 0.7]]);
  };
  for (const v of [24.5, 29.6, 65.9, 71.0]) row(22.4, 44.3, v);
  for (const v of [24.5, 29.7, 32.2, 34.8, 37.3, 39.8, 42.4, 44.9, 50.0, 52.6, 55.3, 57.8, 60.7, 63.3, 66.1, 71.1]) row(45.4, 70.6, v);

  // ---------------------------------------------------------------- facade details (out of reach)
  // the guide rails of the fabric screens at every bay line, the screen box above and a ledge below each band
  // (the rails are ladders standing out from the glass: two bars 0.27 m apart, a rung every 0.78 m)
  for (const [f, s0, s1, y0, y1] of bands) {
    for (let s = s0; s <= s1 + 1e-3; s += B) {
      for (const d of [0.12, -0.15]) m.beam(at(f, s, y0, d), at(f, s, y1 - 0.4, d), 0.035, 0.035, 'mensaAlu', { ends: false });
      for (let y = y0 + 0.4; y < y1 - 0.5; y += 0.78) {
        const q = [at(f, s, y, 0.12), at(f, s, y, -0.15), at(f, s, y + 0.03, -0.15), at(f, s, y + 0.03, 0.12)];
        m.face(q, 'mensaAlu'); m.face(q.slice().reverse(), 'mensaAlu');
      }
    }
    m.beam(at(f, s0, y1 - 0.22, -0.05), at(f, s1, y1 - 0.22, -0.05), 0.34, 0.46, 'mensaAlu');
    m.beam(at(f, s0, y0 - 0.03, -0.06), at(f, s1, y0 - 0.03, -0.06), 0.2, 0.06, 'mensaAlu');
  }
  // corner posts where the glass turns round the corner
  for (const [u, v] of [[0.09, SIZE - 0.09], [SIZE - 0.09, SIZE - 0.09]]) box(u, v, 0.18, 0.18, SILL, HEAD - SILL, 'mensaAlu');
});

// ---------------------------------------------------------------- footprint and ground
// Closed parts only: the west strip (north block, cafeteria, south block), the kitchen, the east part (foyer, lobby,
// offices). The passage, hall, arcade and courtyard stay open ground.
m.foot.push(rect(0, 0, COURT.u0, SIZE), rect(PASS, 0, SIZE, HALL), rect(COURT.u1, HALL, SIZE, SIZE));
m.ground.push({ cls: 'paving', poly: hall }, { cls: 'paving', poly: arcade });
// the broad paved walk along the south front (aerial photo: 8 m deep, from beyond the west end to beyond the east end)
m.ground.push({ cls: 'paving', poly: rect(-10, SIZE, 90, 83.5) });
// The courtyard is paved too, except the beds of its three pines (single-tree survey), which keep their trees.
{
  const pines = [[22.1, 49.4], [28.8, 45.8], [24.2, 39.8]], pits = pines.map(([u, v]) => [u - 1.5, v - 1.5, u + 1.5, v + 1.5]);
  for (const [u, v] of pines) m.trees.push({ at: W(u, v), r: 2.5, kind: 'conifer' });
  const vs = [...new Set([COURT.v0, COURT.v1, ...pits.flatMap(p => [p[1], p[3]])])].sort((a, b) => a - b);
  for (let i = 0; i + 1 < vs.length; i++) {
    const v0 = vs[i], v1 = vs[i + 1], mid = (v0 + v1) / 2, cut = pits.filter(p => p[1] < mid && p[3] > mid).sort((a, b) => a[0] - b[0]);
    let u = COURT.u0;
    for (const p of [...cut, [COURT.u1, 0, COURT.u1, 0]]) { if (p[0] > u + 0.01) m.ground.push({ cls: 'paving', poly: rect(u, v0, p[0], v1) }); u = Math.max(u, p[2]); }
  }
}
