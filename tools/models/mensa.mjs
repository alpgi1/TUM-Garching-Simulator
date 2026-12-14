// mensa.mjs: the Mensa Garching (meck architekten, opened 2019), modelled by hand. A square of 75.6 m around a
// courtyard, two storeys clad in large untreated timber panels (laminated veneer lumber), bands of glass in light
// aluminium frames with the rails of fabric screens, a passage from the north, a covered hall in front of the cafeteria
// and an arcade to the south, all three open to walk through. Sizes and sources: docs/buildings/mensa.md.
// Heights are world metres (470 m above sea level = 0).
import { Model, clockwise } from './kit.mjs';

const m = new Model('mensa', { replaces: ['DEBY_LOD2_108180799'] });
export default m;

// The building's own frame: u east along the north facade, v south along the west facade, metres from the north-west
// corner of the roof (laser). It is turned 8 degrees clockwise from the map grid.
const O = [242.522, -603.863], A = 8 * Math.PI / 180, C = Math.cos(A), S = Math.sin(A);
const W = (u, v) => [O[0] + u * C - v * S, O[1] + u * S + v * C];
const P = (u, y, v) => { const [x, z] = W(u, v); return [x, y, z]; };
const rect = (u0, v0, u1, v1) => [W(u0, v0), W(u1, v0), W(u1, v1), W(u0, v1)];
// Flat parts take their uvs in this frame (u, v; or v, u while `across` is set, for slats that run along u).
let across = false;
{
  const slab = m.slab.bind(m);
  m.slab = (poly, y, mat, o) => {
    const k = m.uv.length;
    slab(poly, y, mat, o);
    for (let i = k; i < m.uv.length; i += 2) {
      const dx = m.pos[i * 1.5] - O[0], dz = m.pos[i * 1.5 + 2] - O[1], u = dx * C + dz * S, v = -dx * S + dz * C;
      m.uv[i] = across ? v : u; m.uv[i + 1] = across ? u : v;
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
const clad = [];                                     // [face, y0, y1, openings] of every timber face: for the panels' tones
const wall = (f, y0, y1, mat, openings = []) => {
  if (mat === 'mensaTimber') clad.push([f, y0, y1, openings]);
  m.wall([W(...f.a), W(...f.b)], y0, y1, mat, { openings, v0: 4.3 });
};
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

// The panels have weathered unevenly (photos of 2020 and 2023): single panels stand out darker and browner or paler and
// greyer, often a whole column of them, and the panels of the ground floor are darker on the whole. Sheets of the darker
// and the paler timber lie 12 mm in front of the closed parts of every timber face, one panel each, chosen by a fixed hash.
{
  const hash = (...n) => {
    let h = 0x811c9dc5;
    for (const x of n) { h = Math.imul(h ^ (x + 0x9e37), 0x85ebca6b); h ^= h >>> 15; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 13; }
    return (h >>> 0) / 4294967296;
  };
  const sheet = (f, s0, s1, y0, y1, mat) => m.face([at(f, s1, y0, -0.012), at(f, s0, y0, -0.012), at(f, s0, y1, -0.012), at(f, s1, y1, -0.012)], mat,
    [[s1, y0 - 4.3], [s0, y0 - 4.3], [s0, y1 - 4.3], [s1, y1 - 4.3]]);
  const H = B / 2, rows = [4.3, 7.4, 10.5, 13.6, 16.7];
  m.thin(() => clad.forEach(([f, ya, yb, openings], fi) => {
    for (let k = 0; k * H < f.L - 0.01; k++) {
      const s0 = k * H, s1 = Math.min(f.L, s0 + H), col = hash(fi, k);
      for (let r = 0; r + 1 < rows.length; r++) {
        const c0 = Math.max(rows[r], ya, 4.68), c1 = Math.min(rows[r + 1], yb);   // above the plinth
        if (c1 - c0 < 0.3) continue;
        const t = r === 0 ? hash(fi, k, r) * 0.3 : hash(fi, k, r) < 0.75 ? col : hash(fi, k, r, 7);
        const mat = t < 0.22 ? 'mensaTimberDark' : t > 0.8 ? 'mensaTimberPale' : null;
        if (!mat) continue;
        let parts = [[c0, c1]], skip = false;
        for (const o of openings) {
          if (o.s0 >= s1 - 1e-3 || o.s1 <= s0 + 1e-3 || o.y0 >= c1 || o.y1 <= c0) continue;
          if (o.s0 > s0 + 1e-3 || o.s1 < s1 - 1e-3) { skip = true; break; }       // an opening over part of the panel
          parts = parts.flatMap(([p, q]) => [[p, Math.min(q, o.y0)], [Math.max(p, o.y1), q]]).filter(([p, q]) => q - p > 0.25);
        }
        if (!skip) for (const [p, q] of parts) sheet(f, s0, s1, p, q, mat);
      }
    }
  }));
}

// ---------------------------------------------------------------- footprint and ground
// Closed parts only: the west strip (north block, cafeteria, south block), the kitchen, the east part (foyer, lobby,
// offices). The passage, hall, arcade and courtyard stay open ground.
m.foot.push(rect(0, 0, COURT.u0, SIZE), rect(PASS, 0, SIZE, HALL), rect(COURT.u1, HALL, SIZE, SIZE));
m.ground.push({ cls: 'paving', poly: hall }, { cls: 'paving', poly: arcade });
// the broad paved walk along the south front (aerial photo: 8 m deep, from beyond the west end to beyond the east end)
m.ground.push({ cls: 'paving', poly: rect(-10, SIZE, 90, 83.5) });
// The courtyard: a grey surface of fine chippings (photos), with round beds of dark grey gravel under its three pines
// (single-tree survey). No ground class is meant for either; the nearest in look are 'asphalt' (the same fine texture as
// 'path', whose light colour comes out a fifth too bright against the tables in the sunlit photo) and 'rail' (the
// ballast of tracks). Only a 0.2 m square under each trunk stays unpainted, so that the bake keeps the surveyed trees.
const PINES = [[22.1, 49.4], [28.8, 45.8], [24.2, 39.8]];
for (const [u, v] of PINES) m.trees.push({ at: W(u, v), r: 2.5, kind: 'conifer' });
{
  const keep = PINES.map(([u, v]) => [u - 0.1, v - 0.1, u + 0.1, v + 0.1]);
  const vs = [...new Set([COURT.v0, COURT.v1, ...keep.flatMap(p => [p[1], p[3]])])].sort((a, b) => a - b);
  for (let i = 0; i + 1 < vs.length; i++) {
    const v0 = vs[i], v1 = vs[i + 1], mid = (v0 + v1) / 2, cut = keep.filter(p => p[1] < mid && p[3] > mid).sort((a, b) => a[0] - b[0]);
    let u = COURT.u0;
    for (const p of [...cut, [COURT.u1, 0, COURT.u1, 0]]) { if (p[0] > u + 0.01) m.ground.push({ cls: 'asphalt', poly: rect(u, v0, p[0], v1) }); u = Math.max(u, p[2]); }
  }
  // a bed of 1.6 m radius in four pieces round the trunk: the disc clipped to the bands above, below, left and right of it
  const clip = (poly, [u0, v0, u1, v1]) => {
    let out = poly;
    for (const [k, lim, keepBelow] of [[0, u0, false], [0, u1, true], [1, v0, false], [1, v1, true]]) {
      const inn = q => keepBelow ? q[k] <= lim : q[k] >= lim, next = [];
      out.forEach((a, i) => {
        const b = out[(i + 1) % out.length];
        if (inn(a)) next.push(a);
        if (inn(a) !== inn(b)) { const t = (lim - a[k]) / (b[k] - a[k]); next.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
      });
      out = next;
    }
    return out;
  };
  for (const [u, v] of PINES) {
    const disc = Array.from({ length: 24 }, (_, i) => [u + 1.6 * Math.cos(i * Math.PI / 12), v + 1.6 * Math.sin(i * Math.PI / 12)]), e = 0.1, F = 1e3;
    for (const band of [[-F, -F, F, v - e], [-F, v + e, F, F], [-F, v - e, u - e, v + e], [u + e, v - e, F, v + e]]) {
      const piece = clip(disc, band);
      if (piece.length > 2) m.ground.push({ cls: 'rail', poly: piece.map(q => W(...q)) });
    }
  }
}

// ---------------------------------------------------------------- outdoor furniture (solid: they stop the player)
// From the architects' photo of the courtyard (pose solved, positions from the size of the tops and the aerial photo):
// round picnic tables with three curved benches each (galvanised legs, grey slatted tops, a disc in the middle) between
// the pines, and ten long tables with a bench on each side in a row along the cafeteria's glass.
// Each table stands level at the highest point of the laser ground under it (g, from the baked terrain); its legs reach
// 0.12-0.15 m lower, where the ground falls away.
const ring = (u, v, r, n, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + i * 2 * Math.PI / n; return [u + r * Math.cos(a), v + r * Math.sin(a)]; });
/** A flat board on a local outline (u, v), from y0 to y1: top, underside and edges. */
const board = (poly, y0, y1, mat) => { const r = clockwise(poly.map(q => W(...q))); m.slab(r, y1, mat); m.slab(r, y0, mat, { down: true }); m.wall(r, y0, y1, mat, { closed: true }); };
const bar = (a, b, w, h, mat = 'mensaGalv') => m.beam(P(...a), P(...b), w, h, mat, { ends: false });
const DEG = Math.PI / 180;
function roundTable(u, v, g, turn) {
  const top = g + 0.76, seat = g + 0.46;
  board(ring(u, v, 0.9, 16, turn), top - 0.04, top, 'mensaSlat');
  m.slab(clockwise(ring(u, v, 0.32, 12).map(q => W(...q))), top + 0.006, 'mensaGalv');
  for (let k = 0; k < 3; k++) {
    const mid = turn + k * 120 * DEG, a0 = mid - 42 * DEG, a1 = mid + 42 * DEG, n = 5, arc = r => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (n - 1); return [u + r * Math.cos(a), v + r * Math.sin(a)]; });
    board([...arc(1.38), ...arc(1.05).reverse()], seat - 0.045, seat, 'mensaSlat');
    const at = (r, y, da = 0) => [u + r * Math.cos(mid + da), y, v + r * Math.sin(mid + da)];
    bar(at(0.5, top - 0.05), at(1.0, g - 0.12), 0.14, 0.035);           // the leg, splayed out under the bench
    bar(at(0.7, seat - 0.07), at(1.36, seat - 0.07), 0.06, 0.04);       // the bench's arm
    bar(at(0.25, top - 0.06), at(0.85, top - 0.06), 0.06, 0.04);        // and the table's
  }
}
function longTable(u0, u1, v, g) {
  const top = g + 0.74, seat = g + 0.45, L = (q0, q1, w0, w1) => [[q0, w0], [q1, w0], [q1, w1], [q0, w1]];
  across = true;
  board(L(u0, u1, v - 0.38, v + 0.38), top - 0.05, top, 'mensaSlat');
  for (const s of [-1, 1]) board(L(u0 + 0.1, u1 - 0.1, v + s * 0.83, v + s * 0.53), seat - 0.045, seat, 'mensaSlat');
  across = false;
  for (const uf of [u0 + 0.4, u1 - 0.4]) {
    bar([uf, g - 0.1, v - 0.78], [uf, g - 0.1, v + 0.78], 0.07, 0.1);    // foot
    bar([uf, g - 0.15, v], [uf, top - 0.05, v], 0.08, 0.08);               // post under the table
    for (const s of [-1, 1]) bar([uf, g - 0.15, v + s * 0.68], [uf, seat - 0.045, v + s * 0.68], 0.06, 0.06);
    bar([uf, top - 0.09, v - 0.36], [uf, top - 0.09, v + 0.36], 0.05, 0.05);
  }
}
const ROUND = [[22.7, 54.0, 4.52], [24.9, 49.9, 4.48], [23.7, 44.2, 4.51], [28.2, 51.6, 4.5], [32.4, 49.6, 4.51], [34.8, 44.3, 4.59],
  [36.7, 37.0, 4.66], [36.2, 53.7, 4.63], [29.4, 41.4, 4.55], [28.6, 55.4, 4.5], [32.4, 54.6, 4.5], [36.6, 47.8, 4.61], [25.4, 57.6, 4.53]];
ROUND.forEach(([u, v, g], i) => roundTable(u, v, g, ((i * 47) % 120) * DEG));
// long tables 2.0 m apart (no way between them), 2.4-2.5 m where one can walk between; 1.2 m clear of the glass for the
// cafeteria's doors
for (const [v, g] of [[55.1, 4.69], [53.1, 4.7], [51.1, 4.7], [48.6, 4.7], [46.6, 4.71], [44.2, 4.73], [42.2, 4.74], [39.8, 4.73], [37.8, 4.71],
  [35.4, 4.74]]) longTable(14.25, 18.25, v, g);

// The sculpture north-east of the pines: two heads in profile, cut from thick weathering steel, one behind the other
// (the real one is a single block with a figure cut through it).
{
  const head = [[0.25, 0], [0, 0.7], [0, 1.3], [0.25, 1.85], [0.6, 2.0], [1.0, 1.8], [1.12, 1.45], [1.25, 1.2], [1.1, 1.08], [1.12, 0.95],
    [1.05, 0.88], [1.1, 0.7], [0.85, 0.55], [0.8, 0]];
  const cut = (u, v, t) => {
    const g = 4.5, pt = ([s, y], w) => P(u + s - 0.6, g + y, v + w), mid = [0.55, 1.05];
    for (let i = 0; i < head.length; i++) {
      const a = head[i], b = head[(i + 1) % head.length];
      m.face([pt(a, -t / 2), pt(b, -t / 2), pt(b, t / 2), pt(a, t / 2)], 'mensaRust', [[0, a[1]], [1, b[1]], [1, b[1]], [0, a[1]]]);
      m.face([pt(mid, -t / 2), pt(b, -t / 2), pt(a, -t / 2)], 'mensaRust', [mid, b, a]);
      m.face([pt(mid, t / 2), pt(a, t / 2), pt(b, t / 2)], 'mensaRust', [mid, a, b]);
    }
  };
  cut(30.7, 39.4, 0.3);
  cut(31.3, 40.1, 0.3);
}

// The steel letters M E N S A on the timber south of the east entrance, at eye height (Commons photo of 2020 for the place,
// the architects' close-up for the letters: 0.29 m high, strokes 35 mm, set 40 mm off the wall). Out of reach.
m.thin(() => {
  const h = 0.29, y0 = 6.25, s0 = 32.2, t = 0.035;                  // s0: the left edge of the M, seen from the east
  const glyphs = {                                                  // left edge from s0 (m), width (m), strokes in 0..1
    M: [0, 0.33, [[0, 0, 0, 1], [0, 1, 0.5, 0.45], [0.5, 0.45, 1, 1], [1, 1, 1, 0]]],
    E: [0.725, 0.18, [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0.5, 0.85, 0.5], [0, 0, 1, 0]]],
    N: [1.365, 0.21, [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]]],
    S: [2.035, 0.19, [[1, 1, 0, 1], [0, 1, 0, 0.5], [0, 0.5, 1, 0.5], [1, 0.5, 1, 0], [1, 0, 0, 0]]],
    A: [2.665, 0.24, [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.22, 0.4, 0.78, 0.4]]],
  };
  for (const [x, w, strokes] of Object.values(glyphs)) {
    for (const [x0, q0, x1, q1] of strokes) {
      // seen from the east, left is south: s runs against the reading direction
      const a = [s0 - x - x0 * w, y0 + q0 * h], b = [s0 - x - x1 * w, y0 + q1 * h], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = [-(b[1] - a[1]) / L * t / 2, (b[0] - a[0]) / L * t / 2], e = [(b[0] - a[0]) / L * t / 2, (b[1] - a[1]) / L * t / 2];
      const q = [[a[0] - n[0] - e[0], a[1] - n[1] - e[1]], [b[0] - n[0] + e[0], b[1] - n[1] + e[1]], [b[0] + n[0] + e[0], b[1] + n[1] + e[1]], [a[0] + n[0] - e[0], a[1] + n[1] - e[1]]];
      const pts = q.map(([s, y]) => at(E, s, y, -0.04)), [p0, p1, p2] = pts;
      const nx = (p1[1] - p0[1]) * (p2[2] - p0[2]) - (p1[2] - p0[2]) * (p2[1] - p0[1]), nz = (p1[0] - p0[0]) * (p2[1] - p0[1]) - (p1[1] - p0[1]) * (p2[0] - p0[0]);
      m.face(nx * C + nz * S > 0 ? pts : pts.reverse(), 'mensaAlu');           // facing east, out of the wall
    }
  }
});
