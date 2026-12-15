// lmu-physik.mjs: the Faculty of Physics of the LMU Munich, Am Coulombwall 1, modelled by hand: the main building, the
// workshop north of it with the storey added for CALA in 2014-16, the two links between them and the small box east of
// the workshop. Form, sizes and sources: docs/buildings/lmu-physik.md. Heights are world metres (470 m above sea level = 0).
//
// The main building is a four-storey slab whose fair-faced concrete floor slabs run 1.8 m out beyond the facade on all
// four sides, the first one deeper than the others, under a deep cornice. Light grey posts stand on the slab edges in
// pairs, 2.45 m apart every 7.3 m, with a flat rail a metre over each slab; behind them anthracite panels and windows in
// light frames, many with their blinds down. The ground floor sits 2 m back behind square concrete columns along the south
// and west sides only (the north and east slabs are cantilevers). On the roof three plant boxes and two light wells that
// go down to the ground. The workshop is a long low hall under a deep concrete fascia, a green roof with solar rows and
// a railing all round; its added storey is an L of dark curtain walls under a thin light fascia, with terraces.
import { Model, clockwise, offset, turn, walk } from './kit.mjs';

const m = new Model('lmu-physik', { replaces: ['DEBY_LOD2_5284442', 'DEBY_LOD2_5284533'] });

// the plan's own frame: u along the long sides (east, turned 8.1 degrees south), w across them (north), from the main
// building's south-west slab corner (laser)
const A = 8.1 * Math.PI / 180, O = [372.85, -599.45], E = [Math.cos(A), Math.sin(A)], N = [Math.sin(A), -Math.cos(A)];
const P = (u, w) => [O[0] + u * E[0] + w * N[0], O[1] + u * E[1] + w * N[1]];
const at = (u, w, y) => { const p = P(u, w); return [p[0], y, p[1]]; };
/** A rectangle of the frame as a map outline, clockwise from its south-west corner. */
const rect = (u0, w0, u1, w1) => [P(u0, w0), P(u0, w1), P(u1, w1), P(u1, w0)];
const ring = pts => pts.map(([u, w]) => P(u, w));
if (turn(rect(0, 0, 1, 1)) <= 0) throw new Error('lmu-physik: the frame turns the wrong way');

let seed = 20261215;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };

/** A face whose normal is turned towards `want` (a world direction). */
function face(pts, mat, uvs, want) {
  const a = pts[0], b = pts[1], c = pts[2], n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
  if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) m.face(pts.slice().reverse(), mat, uvs && uvs.slice().reverse());
  else m.face(pts, mat, uvs);
}
/** An upright rectangle in the frame: from (u0, w0) to (u1, w1) and y0 to y1, facing `want` ([du, dw]). */
function upright(u0, w0, u1, w1, y0, y1, mat, [du, dw]) {
  const L = Math.hypot(u1 - u0, w1 - w0);
  face([at(u0, w0, y0), at(u1, w1, y0), at(u1, w1, y1), at(u0, w0, y1)], mat, [[0, 0], [L, 0], [L, y1 - y0], [0, y1 - y0]], [E[0] * du + N[0] * dw, 0, E[1] * du + N[1] * dw]);
}
/** A square post or pier of the frame: centre, size along u and w. */
const post = (u, w, su, sw, y0, y1, mat) => m.block(rect(u - su / 2, w - sw / 2, u + su / 2, w + sw / 2), y0, y1, { side: mat, top: null });

/** Distance along a frame rectangle's ring (from its south-west corner, clockwise) of a point on its side `face`. */
function along([u0, w0, u1, w1], side, c) {
  const a = w1 - w0, b = u1 - u0;
  return { W: c - w0, N: a + c - u0, E: a + b + w1 - c, S: 2 * a + b + u1 - c }[side];
}
/** An opening on side `face` of a frame rectangle from c0 to c1 (u on S and N, w on W and E). */
const opening = (R, side, c0, c1, o) => { const s0 = along(R, side, c0), s1 = along(R, side, c1); return { s0: Math.min(s0, s1), s1: Math.max(s0, s1), ...o }; };

/** A blind let down in front of an opening of a wall along `path`: from the opening's head down by h. */
function blind(path, o, h) {
  const w = walk(path), a = w.at(o.s0 + 0.02), b = w.at(o.s1 - 0.02), d = (o.depth ?? 0.15) - 0.03, y1 = o.y1 - 0.02, y0 = Math.max(o.y0, y1 - h);
  const pa = [a.x - a.nx * d, a.z - a.nz * d], pb = [b.x - b.nx * d, b.z - b.nz * d], L = o.s1 - o.s0;
  face([[pa[0], y0, pa[1]], [pb[0], y0, pb[1]], [pb[0], y1, pb[1]], [pa[0], y1, pa[1]]], 'physicsBlind', [[0, 0], [L, 0], [L, y1 - y0], [0, y1 - y0]], [a.nx, 0, a.nz]);
}

// ================================================================= the main building
const GROUND = 4.35, FOOT = 0.8;
const L = 83.5, D = 25.85;                                   // the slab edge: length and depth
const SET = 1.8, SET0 = 2.0;                                 // the facade and the ground-floor wall behind the slab edge
const BANDS = [[7.3, 8.2], [11.5, 12.0], [15.4, 15.9]];      // slab edges: underside and top (laser)
const CORNICE = [19.25, 20.45], ROOF = 19.9;
const RAILS = [9.2, 13.05, 16.9];
const EDGE = rect(0, 0, L, D), inner = d => rect(d, d, L - d, D - d);
// the post pairs (photos, laid over the laser outline): every 7.305 m along the long sides, 7.32 m along the short ones
const PAIRS_U = Array.from({ length: 12 }, (_, k) => 0.35 + 7.305 * k), PAIRS_W = Array.from({ length: 4 }, (_, k) => 0.45 + 7.32 * k);
// light wells from the roof to the ground and the plant boxes on the roof (laser)
const WELLS = [[23.9, 9.5, 30.3, 16.3], [52.75, 9.5, 59.15, 16.3]];
const BOXES = [12.76, 41.87, 70.35].map(u => [u - 5.8, 12.85 - 6.15, u + 5.8, 12.85 + 6.15]);

// ---------------------------------------------------------------- the slab edges, the cornice, the roof
for (const [i, [y0, y1]] of BANDS.entries()) {
  m.wall(EDGE, y0, y1, 'lmuConcrete', { closed: true });
  m.slab(EDGE, y1, 'lmuSlab', { holes: [inner(SET + 0.1)] });
  m.slab(EDGE, y0, 'lmuSlab', { down: true, holes: [inner((i ? SET : SET0) + 0.1)] });
}
{
  const [y0, y1] = CORNICE, par = inner(0.35), rims = WELLS.map(([a, b, c, d]) => rect(a - 0.3, b - 0.3, c + 0.3, d + 0.3));
  m.wall(EDGE, y0, y1, 'lmuConcrete', { closed: true });
  m.slab(EDGE, y0, 'lmuSlab', { down: true, holes: [inner(SET + 0.1)] });
  m.slab(EDGE, y1, 'lmuSlab', { holes: [par] });
  m.wall(par, ROOF, y1, 'lmuSlab', { closed: true, back: true });
  m.slab(par, ROOF, 'gravel', { holes: rims });
  // the wells: a low rim on the roof, walls with a window band per storey facing in, a gravel floor
  for (const [k, W] of WELLS.entries()) {
    const well = rect(...W), rim = rims[k], path = clockwise(well).reverse();
    m.wall(rim, ROOF, 20.35, 'lmuSlab', { closed: true });
    m.slab(rim, 20.35, 'lmuSlab', { holes: [well] });
    const openings = [], loop = [...path, path[0]];
    let s = 0;
    for (let i = 1; i < loop.length; i++) {
      const len = Math.hypot(loop[i][0] - loop[i - 1][0], loop[i][1] - loop[i - 1][1]);
      for (const y of [GROUND, ...BANDS.map(b => b[1])]) openings.push({ s0: s + 0.5, s1: s + len - 0.5, y0: y + 0.9, y1: y + 2.95, depth: 0.1, mat: 'lmuWindow', side: 'mensaAlu' });
      s += len;
    }
    m.wall(path, 4.6, 20.35, 'lmuPanel', { closed: true, openings });
    m.slab(well, 4.6, 'gravel');
  }
  // the plant boxes: light ribbed cladding, a dark rim, a dark roof inside a low parapet (laser: roof 22.6, rim 23.15)
  for (const B of BOXES) {
    const r = rect(...B);
    m.wall(r, ROOF, 22.55, 'ribLight', { closed: true });
    m.wall(r, 22.55, 23.15, 'greySteel', { closed: true });
    m.roof(r, 22.6, 0.55, { top: 'atomeiRoof', wall: 'greySteel', cap: 'greySteel', t: 0.25 });
  }
}

// ---------------------------------------------------------------- the upper storeys: panels, windows, blinds
{
  const R = [SET, SET, L - SET, D - SET], path = rect(...R), loop = [...path, path[0]];
  const PW = 1.0;                                            // one pane
  // window groups in a bay of the post rhythm: [offset from the bay's start, panes, door]; the photos show groups of two to
  // four panes, long bands and balcony doors, mixed from bay to bay and storey to storey
  const LAYOUTS = [[[0.6, 3], [4.0, 3]], [[0.9, 2], [3.4, 3]], [[0.6, 2], [3.1, 1, true], [4.6, 2]], [[0.6, 6]], [[1.2, 2], [4.2, 2]], [[0.5, 3], [3.9, 1, true], [5.3, 1]]];
  for (const [i, [, y]] of BANDS.entries()) {
    const top = i < 2 ? BANDS[i + 1][0] : CORNICE[0], openings = [], blinds = [];
    for (const [side, starts, len] of [['W', PAIRS_W, D], ['N', PAIRS_U, L], ['E', PAIRS_W, D], ['S', PAIRS_U, L]]) {
      const lo = SET + 0.35, hi = len - SET - 0.35;
      let last = -1e9;
      for (const b of starts) {
        for (const [off, n0, door] of LAYOUTS[Math.floor(rnd() * LAYOUTS.length)]) {
          const c0 = Math.max(lo, b + off, last + 0.3), n = Math.min(n0, Math.floor((hi - c0) / PW + 1e-6));
          if (n < Math.min(2, n0) || c0 + n * PW > hi + 1e-6) continue;
          last = c0 + n * PW;
          const o = opening(R, side, c0, c0 + n * PW, { y0: y + (door ? 0.05 : 0.85), y1: y + 3.05, depth: 0.12, mat: 'lmuWindow', side: 'mensaAlu' });
          openings.push(o);
          const q = rnd();
          if (q < 0.45) blinds.push([o, q < 0.15 ? 9 : 0.6 + rnd() * 1.4]);
        }
      }
    }
    m.wall(loop, y, top, 'lmuPanel', { openings, v0: y });
    m.thin(() => { for (const [o, h] of blinds) blind(loop, o, h); });
  }
}

// ---------------------------------------------------------------- the ground floor: wall, doors, windows, columns
{
  const R = [SET0, SET0, L - SET0, D - SET0], path = rect(...R), loop = [...path, path[0]];
  const win = { y0: 5.25, y1: 7.15, depth: 0.12, mat: 'lmuWindow', side: 'mensaAlu' }, door = { y0: GROUND, y1: 7.15, depth: 0.12, mat: 'glassDoor', side: 'mensaAlu' };
  // south and west from the photo of 5123 (back-projected onto the wall); the rest in the same manner, a window a bay
  const S = [[3.46, 5.85, 1.3], [6.05, 8.3, 1.3], [10.05, 11.7], [13.09, 16.28, 1.6], [17.8, 21.7, 0, door], [24.95, 28.16], [33.0, 37.5]];
  for (let k = 5; k < 11; k++) S.push([PAIRS_U[k] + 2.0, PAIRS_U[k] + 5.4, rnd() < 0.4 ? 1.2 : 0]);
  const Wl = [[6.8, 8.6, 0, door], [10.3, 12.55, 1.4], [12.75, 15.0, 1.4], [18.6, 22.2]];
  const Nl = [[19.2, 20.9, 0, door], [62.4, 64.2, 0, door]], El = [[6.0, 9.4], [13.0, 16.4], [19.5, 21.6, 0, door]];  // doors to the links
  for (let k = 0; k < 11; k++) {
    const c0 = PAIRS_U[k] + 1.5, c1 = PAIRS_U[k] + 5.5, h = rnd() < 0.3 ? 1.0 : 0;
    if (!Nl.some(([a, b]) => c0 < b + 0.5 && c1 > a - 0.5)) Nl.push([c0, c1, h]);
  }
  const openings = [], blinds = [];
  for (const [side, list] of [['S', S], ['W', Wl], ['N', Nl], ['E', El]]) {
    for (const [c0, c1, h, o = win] of list) {
      const a = Math.max(c0, SET0 + 0.3), b = Math.min(c1, (side === 'S' || side === 'N' ? L : D) - SET0 - 0.3);
      if (b - a < 0.8) continue;
      const q = opening(R, side, a, b, o);
      openings.push(q);
      if (h) blinds.push([q, h]);
    }
  }
  m.wall(loop, FOOT, BANDS[0][0], 'lmuPanelLow', { openings, v0: GROUND });
  m.thin(() => { for (const [o, h] of blinds) blind(loop, o, h); });
  // square columns along the south and west sides only, under the first post of each pair, 0.6 m in from the slab edge; a
  // column flush with the corner in the south-west
  post(0.25, 0.25, 0.5, 0.5, FOOT, BANDS[0][0], 'lmuSlab');
  for (const u of PAIRS_U.slice(1)) post(u, 0.85, 0.5, 0.5, FOOT, BANDS[0][0], 'lmuSlab');
  for (const w of PAIRS_W.slice(1)) post(0.85, w, 0.5, 0.5, FOOT, BANDS[0][0], 'lmuSlab');
  m.foot.push(EDGE);
}

// ---------------------------------------------------------------- the posts and rails, the LMU signs at the corner
m.thin(() => {
  const y0 = BANDS[0][1], y1 = CORNICE[0];
  // flat bars across the slab edge (they show their broad side when seen along the facade)
  for (const b of PAIRS_U) for (const u of [b, b + 2.45]) { post(u, 0.17, 0.07, 0.26, y0, y1, 'mensaAlu'); post(u, D - 0.17, 0.07, 0.26, y0, y1, 'mensaAlu'); }
  for (const b of PAIRS_W) for (const w of [b, b + 2.45]) { post(0.17, w, 0.26, 0.07, y0, y1, 'mensaAlu'); post(L - 0.17, w, 0.26, 0.07, y0, y1, 'mensaAlu'); }
  const r = rect(0.15, 0.15, L - 0.15, D - 0.15);
  for (const y of RAILS) for (let i = 0; i < 4; i++) { const a = r[i], b = r[(i + 1) % 4]; m.beam([a[0], y, a[1]], [b[0], y, b[1]], 0.05, 0.11, 'mensaAlu', { ends: false }); }
  // two white sign boxes on the deep slab edge, one each side of the south-west corner (photo of 5123: 1.5 and 1.6 m wide,
  // 7.62 to 8.27): the green LMU logo on the left, four lines of the university's name on the right
  const sy0 = 7.62, sy1 = 8.27, t = 0.08;
  for (const [side, len] of [['S', 1.6], ['W', 1.5]]) {
    // c: along the face from the corner; out: out of the face; a sign-local point from the viewer's left edge
    const q = side === 'S' ? (a, o, y) => at(a, -o, y) : (a, o, y) => at(-o, len - a, y), want = side === 'S' ? [-N[0], 0, -N[1]] : [-E[0], 0, -E[1]];
    m.block(side === 'S' ? rect(0, -t, len, 0) : rect(-t, 0, 0, len), sy0, sy1, { side: 'white', top: 'white', bottom: 'white' });
    const glyph = (a0, b0, a1, b1, mat, a2 = a0, a3 = a1) => face([q(a0, t + 0.004, sy0 + b0), q(a1, t + 0.004, sy0 + b0), q(a3, t + 0.004, sy0 + b1), q(a2, t + 0.004, sy0 + b1)], mat, null, want);
    const k = len / 1.5;
    glyph(0.2 * k, 0.08, 0.235 * k, 0.31, 'green'); glyph(0.2 * k, 0.08, 0.31 * k, 0.105, 'green');                              // L
    glyph(0.35 * k, 0.08, 0.4 * k, 0.31, 'green'); glyph(0.52 * k, 0.08, 0.57 * k, 0.31, 'green');                               // M
    glyph(0.435 * k, 0.14, 0.485 * k, 0.31, 'green', 0.35 * k, 0.4 * k); glyph(0.435 * k, 0.14, 0.485 * k, 0.31, 'green', 0.52 * k, 0.57 * k);
    glyph(0.61 * k, 0.12, 0.66 * k, 0.31, 'green'); glyph(0.73 * k, 0.12, 0.78 * k, 0.31, 'green'); glyph(0.61 * k, 0.08, 0.78 * k, 0.13, 'green');   // U
    for (const [j, w] of [[0, 0.33], [1, 0.45], [2, 0.42], [3, 0.36]]) glyph(0.88 * k, 0.3 - j * 0.05, (0.88 + w) * k, 0.322 - j * 0.05, 'letters');
    glyph(0.83 * k, 0.04, 0.836 * k, 0.61, 'greySteel');                                                                          // the panels' joint
  }
});

// ================================================================= the workshop
const WS = { roof: 9.6, top: 10.05, soffit: 8.9 };
// the roof outline (laser), clockwise from the south-west, and the walls under it: 1.5 m back in the west and south, 3 m
// back under the deep north overhang, flush in the east
const WSRING = [[0.2, 43.2], [-0.2, 69.0], [82.95, 68.4], [83.0, 43.2]], WSWALL = [1.5, 44.7, 83.0, 66.0];
// the added storey (2014-16): its roof outline, clockwise from the north-west (laser)
const ADD = [[35.6, 67.8], [61.3, 67.8], [61.3, 61.9], [82.6, 61.85], [82.6, 44.65], [52.4, 44.65], [52.4, 52.05], [35.6, 52.05]];
const ADDY = { wall: 12.95, roof: 13.45 };

// ---------------------------------------------------------------- the hall: dark panels between concrete piers, fascia
{
  const R = WSWALL, path = rect(...R), loop = [...path, path[0]], outline = ring(WSRING);
  const glass = { y0: 4.6, y1: 8.7, depth: 0.1, mat: 'lmuCurtain', side: 'darkSteel' }, door = { y0: GROUND, y1: 6.9, depth: 0.15, mat: 'glassDoor', side: 'darkSteel' };
  const openings = [
    // the north side behind the slender columns: glazed from bay to bay (aerial photo 2011)
    ...Array.from({ length: 11 }, (_, k) => opening(R, 'N', 2.2 + 7.305 * k, 8.4 + 7.305 * k, glass)),
    // doors where the links arrive (laser: the links' roofs reach the wall)
    opening(R, 'S', 19.2, 20.9, door), opening(R, 'S', 62.4, 64.2, door),
    // a few windows high in the south and east walls (no photo)
    ...[31.5, 46.1, 75.3].map(u => opening(R, 'S', u, u + 3.9, { ...glass, y0: 6.6 })), ...[50, 58].map(w => opening(R, 'E', w, w + 3.9, { ...glass, y0: 6.6 })),
    opening(R, 'E', 54.5, 56.3, door),
  ];
  m.wall(loop, FOOT, WS.soffit, 'lmuWsPanel', { openings, v0: GROUND });
  // the fascia, its underside over the walls, the roof behind a parapet
  m.wall(outline, WS.soffit, WS.top, 'concrete', { closed: true });
  m.slab(outline, WS.soffit, 'concrete', { down: true, holes: [path] });
  const par = offset(clockwise(outline), -0.3, true);
  m.slab(outline, WS.top, 'concrete', { holes: [par] });
  m.wall(par, WS.roof, WS.top, 'concrete', { closed: true, back: true });
  m.slab(par, WS.roof, 'sedum');
  m.foot.push(outline);
  // piers along the west and south walls, every 7.3 m like the main building (photo of 5123: the west end)
  for (const w of [44.7, 51.95, 59.2, 66.0]) post(1.5, w, 0.45, 0.7, FOOT, WS.soffit, 'concrete');
  for (let u = 8.8; u < 82; u += 7.305) post(u, 44.7, 0.7, 0.45, FOOT, WS.soffit, 'concrete');
  // slender round columns along the north overhang
  for (let u = 5.3; u < 82; u += 7.305) { const p = P(u, 68.2 - u * 0.0072); m.column(p[0], p[1], 0.16, FOOT, WS.soffit, 'concrete', 8); }
  // the light well along the east wall, under a grating (laser: 0.6 below)
  m.slab(rect(83.0, 46.0, 85.2, 64.0), GROUND + 0.04, 'chemistryGrille');
  m.ground.push({ cls: 'paving', poly: rect(83.0, 45.5, 85.7, 64.5) });
}

// ---------------------------------------------------------------- the lower roof: solar rows, terraces, the railing
m.thin(() => {
  const y = WS.roof;
  // four rows of panels on stands over the west part, tilted to the south (laser: 10.4-10.9)
  for (const w of [52.2, 56.2, 60.2, 64.2]) {
    face([at(2.5, w - 0.8, y + 0.4), at(23.5, w - 0.8, y + 0.4), at(23.5, w + 0.8, y + 1.25), at(2.5, w + 0.8, y + 1.25)], 'solar', [[0, 0], [21, 0], [21, 1.8], [0, 1.8]], [-N[0], 1, -N[1]]);
    upright(2.5, w + 0.8, 23.5, w + 0.8, y, y + 1.25, 'darkSteel', [0, 1]);
  }
  m.block(rect(25.6, 64.8, 26.8, 66.0), y, y + 0.45, { side: 'whiteSteel', top: 'frm2SlopeGlass' });       // skylight
  { const p = P(23.4, 49.3); m.column(p[0], p[1], 0.3, y, y + 0.8, 'greySteel', 10); }                    // vent
  // terraces: concrete slabs north of the added storey and south of its west part, sedum beds, a pebble strip
  m.slab(ring([[35.6, 66.8], [35.6, 68.4], [82.6, 68.05], [82.6, 61.85], [61.3, 61.9], [61.3, 66.8]]), y + 0.03, 'iasPaving');
  m.slab(rect(35.6, 43.6, 52.4, 52.05), y + 0.03, 'iasPaving');
  // (CALA sheet, looking west along the terrace: slabs by the glass, a green bed in front of the west part, a path, a long
  // bed of red-brown sedum and white pebbles along the railing)
  m.slab(rect(61.3, 62.4, 71.5, 64.6), y + 0.08, 'sedum');
  m.slab(rect(61.3, 65.6, 82.6, 67.3), y + 0.08, 'esohqSedum');
  m.slab(ring([[61.3, 67.3], [61.3, 68.2], [82.6, 68.05], [82.6, 67.3]]), y + 0.06, 'gravel');
  m.block(rect(39.7, 49.0, 41.3, 50.6), y, y + 0.6, { side: 'white', top: 'sedum' });                        // plant box
  // the railing round the roof edge: posts and rails (the bars between are left out: no see-through faces)
  const rail = ring([[82.8, 61.7], [82.8, 68.2], [0.0, 68.8], [0.4, 43.4], [82.8, 43.4]]), top = WS.top + 1.05;
  for (let i = 0; i + 1 < rail.length; i++) {
    const a = rail[i], b = rail[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / 3));
    for (const yy of [WS.top + 0.12, top]) m.beam([a[0], yy, a[1]], [b[0], yy, b[1]], 0.05, 0.05, 'darkSteel', { ends: false });
    for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; m.beam([x, WS.top, z], [x, top, z], 0.06, 0.06, 'darkSteel', { ends: false }); }
  }
});

// ---------------------------------------------------------------- the added storey: curtain walls under a thin fascia
{
  const roofRing = ring(ADD), walls = offset(roofRing, -0.9, true), loop = [...walls, walls[0]];
  const openings = [];
  let s = 0;
  for (let i = 1; i < loop.length; i++) {
    const a = loop[i - 1], b = loop[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    // the west part's east face towards the terrace and the east part's east face: dark horizontal cladding (CALA sheet);
    // everything else glazed, with doors on the terrace side
    const du = (b[0] - a[0]) * E[0] + (b[1] - a[1]) * E[1], dw = (b[0] - a[0]) * N[0] + (b[1] - a[1]) * N[1];
    const closed = Math.abs(du) < 1 && dw < 0 && (i === 2 || i === 4);
    if (!closed && len > 2) {
      openings.push({ s0: s + 0.3, s1: s + len - 0.3, y0: WS.roof + 0.15, y1: ADDY.wall - 0.1, depth: 0.08, mat: 'lmuCurtain', side: 'darkSteel' });
    }
    s += len;
  }
  m.wall(loop, WS.roof, ADDY.wall, 'lmuCladding', { openings });
  // the thin light fascia and its coping round a green roof gone olive-brown (aerial photo)
  const cope = offset(roofRing, -0.35, true);
  m.wall(roofRing, ADDY.wall, ADDY.roof + 0.1, 'mensaAlu', { closed: true });
  m.slab(roofRing, ADDY.wall, 'darkSteel', { down: true, holes: [walls] });
  m.slab(roofRing, ADDY.roof + 0.1, 'mensaAlu', { holes: [cope] });
  m.wall(cope, ADDY.roof, ADDY.roof + 0.1, 'mensaAlu', { closed: true, back: true });
  m.slab(cope, ADDY.roof, 'galileoRoof');
  m.thin(() => {
    // a silver louvre panel on the west part's east face (CALA sheet); the raised light box on the roof (laser 14.0)
    upright(61.3 - 0.9 + 0.02, 63.0, 61.3 - 0.9 + 0.02, 65.2, WS.roof + 0.2, ADDY.wall - 0.3, 'lrzLouvre', [1, 0]);
    m.block(rect(56.7, 53.45, 72.7, 58.25), ADDY.roof, 14.0, { side: 'mensaAlu', top: 'greySteel' });
    // downpipes at the corners of the terrace side
    for (const u of [62.2, 81.0]) { const p = P(u, 61.85 - 0.75); m.tube([p[0], WS.roof, p[1]], [p[0], ADDY.wall, p[1]], 0.06, 'mensaAlu', 6); }
  });
}

// ================================================================= the links: open walkways under concrete roofs
for (const [u0, u1] of [[18.2, 21.9], [61.5, 65.1]]) {
  const r = rect(u0, D - SET0, u1, 44.7);
  m.block(r, 7.0, 7.4, { side: 'lmuSlab', top: 'bitumen', bottom: 'lmuSlab' });
  for (const w of [D + 0.4, 31.8, 37.6, 43.4]) for (const u of [u0 + 0.15, u1 - 0.15]) post(u, w, 0.16, 0.16, FOOT, 7.0, 'darkSteel');
  m.foot.push(rect(u0, D, u1, WSRING[0][1]));
}

// ================================================================= the small box east of the workshop
{
  const r = rect(95.8, 63.8, 102.9, 70.95), path = [...r, r[0]];
  m.wall(path, FOOT, 7.0, 'concrete', { openings: [opening([95.8, 63.8, 102.9, 70.95], 'W', 66.0, 67.2, { y0: 4.1, y1: 6.2, depth: 0.08, mat: 'greySteel', side: 'greySteel' })] });
  m.roof(r, 6.7, 0.3, { top: 'gravel', wall: 'concrete', cap: 'greySteel', t: 0.25 });
  m.foot.push(r);
}

export default m;
