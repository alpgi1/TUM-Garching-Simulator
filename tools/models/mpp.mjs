// mpp.mjs: the new building of the Max Planck Institute for Physics (Brechensbauer Weinhart + Partner, 2019-2023),
// Boltzmannstraße 8, modelled by hand. Form, sizes and sources: docs/buildings/ipp.md (section MPP). Heights are world
// metres (470 m above sea level = 0).
//
// Two units under one skin of dark bronze ribbed sheet: the laboratory and office building in the south, four storeys round
// a courtyard whose floor is a roof garden over the two lower storeys, and the workshop building in the north, three
// storeys with a green roof. Between them, on the west towards Boltzmannstraße, a glass hall with a roof terrace; the
// workshops' top band runs on over it as a free beam and clasps the laboratories. A belt of ribbed sheet runs along the
// west side at the height of storey 2's floor, and a dark box with perforated shutters hangs over the café terrace at the
// entrance. Window ribbons in bronze frames, glass ground floors, solar panels on the roof.
//
// Everything is laid out in the building's own frame: u along the long sides of the courtyard (about east), v across
// them (about south), turned 13.4 degrees clockwise from the map grid; (0, 0) is the laboratories' north-west corner.
import { Model, DEG } from './kit.mjs';

const m = new Model('mpp', { replaces: ['DEBY_LOD2_108427330', 'DEBY_LOD2_108427328'] });
const FOOT = 1.3, G = 4.95;                            // walls start 3.6 m below the ground; ground and ground floor

const TH = 13.4 * DEG, O = [215.78, 55.2], E = [Math.cos(TH), Math.sin(TH)], S = [-Math.sin(TH), Math.cos(TH)];
const W = (u, v) => [O[0] + u * E[0] + v * S[0], O[1] + u * E[1] + v * S[1]];
const P = pts => pts.map(([u, v]) => W(u, v));
const rect = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const R = (u0, v0, u1, v1) => P(rect(u0, v0, u1, v1));

// a seeded random sequence, so that every bake draws the same facades
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------------------------------------------------------------- the plan (laser 2022, aerial photo 2025)
const LAB = { u0: 0, u1: 64.3, v0: -0.6, v1: 58.4 };                  // laboratories and offices
const COURT = { u0: 14.5, u1: 51, v0: 12.8, v1: 45.2 };              // the courtyard, its floor a garden on the roof of storey 1
const SHOP = { u0: -0.3, u1: 45.3, v0: -49, v1: -8.6 };              // the workshops
const HALL = { v0: SHOP.v1, v1: LAB.v0, u1: 14 };                     // the glass hall between the units
const BOX = { u0: -5.5, v0: 8, v1: 28.5, y0: 9.6, y1: 15.7 };         // the box over the entrance (photo from the west)
const BELT = { y0: 13.8, y1: 15.2, d: 0.8 };                          // the ribbed belt along the west side
const LINK = { u0: 26, u1: 33, y1: 10.8 };                            // the one-storey link across the yard between the units

// storeys of the laboratories (photo from the west, its pose solved on the laser corners): ground floor glass with a strip
// of high windows, storey 1 a ribbon and a strip under the ceiling, storey 2 tall windows with a transom (the courtyard's
// floor), storey 3 a ribbon; roof 22.5 behind a coping at 22.9. The workshops' west face has the same rows up to storey 2.
const ROOF = 22.5, TOP = 22.9, DECK = 15.4, HROOF = 17.45, HOUSE = 4.5;    // HROOF, HOUSE: the hall's terrace and roof house
const LROWS = [[G, 7.8, 'glassTall'], [8.3, 8.8, 'mppRibbon'], [11.0, 13.0, 'mppRibbon'], [13.3, 13.8, 'mppRibbon'], [15.2, 18.2, 'mppTall'], [19.4, 21.6, 'mppRibbon']];
// the workshops: ground floor, two ribbons; green roof 18.15 inside an edge at 19.05, coping 19.45
const SROOF = 19.05, STOP = 19.45, SFIELD = 18.15;
const SROWS = [[G + 0.25, 7.8, 'glassTall'], [10.3, 12.7, 'mppRibbon'], [14.9, 17.2, 'mppRibbon']];
const DEPTH = 0.22, PANE = 1.3;

/**
 * Window rows of one facade from a to b (u, v), seen from outside on its right. rows: [y0, y1, material];
 * runs(L, row index, rnd) gives the glazed stretches [s0, s1] along it; dark infill panels replace a few panes.
 */
function facade(a, b, y1, rows, runs, { seed = 1, infill = 0.12, clad = 'mppClad', y0 = FOOT, skip = () => false, gf = 0.5 } = {}) {
  const path = P([a, b]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), rnd = rng(seed), openings = [];
  rows.forEach(([r0, r1, mat], k) => {
    for (const [s0, s1] of runs(L, k, rnd)) {
      const n = Math.max(1, Math.round((s1 - s0) / PANE)), w = (s1 - s0) / n;
      // panes in groups: a dark panel now and then (photos: one or two panes wide, on every storey)
      let s = s0;
      while (s < s1 - 1e-3) {
        const dark = mat !== 'glassTall' && r1 - r0 > 1 && rnd() < infill ? 1 + Math.floor(rnd() * 2) : 0;
        const e = Math.min(s1, s + (dark || 3 + Math.floor(rnd() * 8)) * w);
        if (!skip(s, e, r0, r1)) openings.push({ s0: s, s1: e, y0: r0 < G + 0.01 ? Math.max(y0, FOOT) : r0, y1: r1, depth: DEPTH, mat: dark ? 'mppPanel' : mat, side: 'mppPanel', sill: 'greySteel' });
        s = e;
      }
    }
  });
  // ground-floor glass starts at the foot of the wall, so that slopes never show a gap under it
  // (and sits back under the storeys above: 0.5 m, on the south side 1.5 m, aerial photo)
  for (const o of openings) if (o.mat === 'glassTall' && o.y0 <= G + 0.3) { o.y0 = FOOT; o.depth = gf; }
  m.wall(path, y0, y1, clad, { openings, v0: G });
  return L;
}
/** Glass from c0 metres after the start to c1 metres before the end, the same on every row. */
const span = (c0, c1) => L => [[c0, L - c1]];
/** Runs at fixed places: [[s0, s1], ...] (negative: from the end). */
const at = list => L => list.map(([a, b]) => [a < 0 ? L + a : a, b < 0 ? L + b : b]);

// ---------------------------------------------------------------- the laboratories and offices
{
  const { u0, u1, v0, v1 } = LAB;
  // outside walls, clockwise from the north-west: north (towards the yard), east, south, west
  facade([HALL.u1, v0], [u1, v0], TOP, LROWS, span(1.6, 1.6), { seed: 11 });
  facade([u1, v0], [u1, v1], TOP, LROWS, span(2.2, 2.2), { seed: 12 });
  facade([u1, v1], [u0, v1], TOP, LROWS, span(2.6, 4.2), { seed: 13, gf: 1.5 });
  // west: the box covers the middle storeys from v 8 to 30; the entrance and the café under it
  facade([u0, v1], [u0, BOX.v1], TOP, LROWS, span(4.2, 0.8), { seed: 14 });
  facade([u0, BOX.v1], [u0, BOX.v0], TOP, LROWS, span(0.4, 0.4), { seed: 15, skip: (s, e, r0, r1) => r0 > BOX.y0 - 0.5 && r1 < BOX.y1 + 0.3 });
  facade([u0, BOX.v0], [u0, v0], TOP, LROWS, span(0.5, 0.5), { seed: 16 });
  // the north wall over the hall's roof
  m.wall(P([[u0, v0], [HALL.u1, v0]]), HROOF - 0.4, TOP, 'mppClad', { v0: G, openings: [{ s0: 1, s1: HALL.u1 - 1, y0: 19.4, y1: 21.6, depth: DEPTH, mat: 'mppRibbon', side: 'mppPanel' }] });

  // the courtyard: white render, two storeys of windows over the roof garden
  const c = COURT, court = rect(c.u0, c.v0, c.u1, c.v1), crows = [[DECK + 0.2, 18.2, 'mppTall'], [19.4, 21.6, 'mppRibbon']];
  const ring = [[c.u0, c.v1], [c.u1, c.v1], [c.u1, c.v0], [c.u0, c.v0], [c.u0, c.v1]];     // anticlockwise: the walls face the court
  for (let i = 0; i < 4; i++) facade(ring[i], ring[i + 1], TOP, crows, span(1.2, 1.2), { seed: 20 + i, clad: 'studiRender', y0: DECK - 0.4, infill: 0.05 });

  // roof with the courtyard open; coping round the outside and the court
  const outer = R(u0, v0, u1, v1), hole = P(court);
  m.slab(outer, ROOF, 'mensaRoof', { holes: [hole] });
  // parapet insides (seen from the roof only): one wall a little inside the outline
  m.thin(() => {
    m.wall(R(u0 + 0.35, v0 + 0.35, u1 - 0.35, v1 - 0.35), ROOF, TOP, 'mppClad', { back: true, closed: true });
    m.slab(outer, TOP, 'mppPanel', { holes: [R(u0 + 0.35, v0 + 0.35, u1 - 0.35, v1 - 0.35)] });
    m.slab(P(rect(c.u0 - 0.3, c.v0 - 0.3, c.u1 + 0.3, c.v1 + 0.3)), TOP, 'mppPanel', { holes: [hole] });
  });
  m.foot.push(outer);
}

// ---------------------------------------------------------------- the courtyard: a garden on the roof of storey 1
{
  const c = COURT;
  m.slab(P(rect(c.u0, c.v0, c.u1, c.v1)), DECK, 'plate');
  // a one-storey wing on the west side of the court (roof 19.0) and the garden: four lawns between paths in a cross,
  // planters with steel edges, six white parasols (aerial photo 2025)
  const wing = R(c.u0, 27, c.u0 + 4, 41);
  m.wall(P([[c.u0 + 4, 27], [c.u0 + 4, 41]]).reverse(), DECK, 19.0, 'studiRender', { v0: DECK, openings: [{ s0: 0.6, s1: 13.4, y0: DECK + 0.1, y1: 18.4, depth: 0.1, mat: 'mppTall', side: 'studiRender' }] });
  m.wall(P([[c.u0, 41], [c.u0 + 4, 41]]), DECK, 19.0, 'studiRender', { v0: DECK });
  m.wall(P([[c.u0 + 4, 27], [c.u0, 27]]), DECK, 19.0, 'studiRender', { v0: DECK });
  m.slab(wing, 19.0, 'physics3Roof');
  const beds = [[19.5, 16.5, 31.5, 28.5], [33.5, 16.5, 46.5, 28.5], [19.5, 30.5, 31.5, 42.5], [33.5, 30.5, 46.5, 42.5]];
  for (const [a0, b0, a1, b1] of beds) m.block(R(a0, b0, a1, b1), DECK - 0.1, DECK + 0.35, { side: 'mensaRust', top: 'lawn' });
  m.thin(() => {
    for (const [u, v] of [[23.5, 20.5], [36, 22.5], [42, 30.5], [28, 34], [38.5, 38], [20.5, 33]]) {
      m.column(...W(u, v), 0.04, DECK, DECK + 2.6, 'whiteSteel', 6);
      const y = DECK + 2.55, r = 1.9;
      m.block(P([[u - r, v - r], [u + r, v - r], [u + r, v + r], [u - r, v + r]]), y, y + 0.06, { side: 'white', top: 'white', bottom: 'white' });
    }
  });
}

// ---------------------------------------------------------------- the box over the entrance
{
  const { u0, v0, v1, y0, y1 } = BOX;
  // the west face: a frame of dark panels round a field of perforated shutters, some turned open, over glass
  const face = P([[u0, v1], [u0, v0]]), L = v1 - v0, f0 = 1.6, f1 = L - 0.9, sy0 = 10.4, sy1 = 14.6;
  m.wall(face, y0, y1, 'mppPanel', { v0: y0, openings: [{ s0: f0, s1: f1, y0: sy0, y1: sy1, depth: 0.45, mat: 'mppRibbon', side: 'mppPanel', sill: 'mppPanel' }] });
  m.wall(P([[0, v1], [u0, v1]]), y0, y1, 'mppPanel', { v0: y0, openings: [{ s0: 3.2, s1: 4.4, y0: sy0, y1: sy1, depth: 0.25, mat: 'mppRibbon', side: 'mppPanel' }] });
  m.wall(P([[u0, v0], [0, v0]]), y0, y1, 'mppPanel', { v0: y0 });
  m.slab(R(u0, v0, 0, v1), y0, 'mppPanel', { down: true });                         // the underside: solid, so the terrace is outdoors
  m.slab(R(u0 + 0.3, v0 + 0.3, -0.1, v1 - 0.3), y1 - 0.25, 'physics3Roof');
  m.thin(() => {
    m.slab(R(u0, v0, 0, v1), y1, 'mppPanel', { holes: [R(u0 + 0.3, v0 + 0.3, -0.1, v1 - 0.3)] });
    m.wall(P([[u0 + 0.3, v0 + 0.3], [-0.1, v0 + 0.3], [-0.1, v1 - 0.3], [u0 + 0.3, v1 - 0.3], [u0 + 0.3, v0 + 0.3]]).reverse(), y1 - 0.25, y1, 'mppPanel');
    // shutters: 1.1 m wide, 0.4 m in front of the glass, every 1.25 m; some turned (photo from the north-west)
    const n = Math.floor((f1 - f0) / 1.25), turn = [0, 0, 25, 0, 40, 0, 0, 30, 0, 0, 35, 0, 0, 20, 0, 0, 30];
    for (let i = 0; i < n; i++) {
      const v = v1 - f0 - 0.62 - i * 1.25, t = (turn[i % turn.length]) * DEG, hw = 0.55;
      const a = [u0 - 0.12 - Math.sin(t) * hw, v + Math.cos(t) * hw], b = [u0 - 0.12 + Math.sin(t) * hw, v - Math.cos(t) * hw];
      m.wall(P([a, b]), sy0 + 0.1, sy1 - 0.1, 'mppMesh', { v0: sy0 });
      m.wall(P([b, a]), sy0 + 0.1, sy1 - 0.1, 'mppMesh', { v0: sy0 });
    }
  });
}

// ---------------------------------------------------------------- the hall between the units and the beam over it
{
  const { v0, v1, u1 } = HALL, gl = 0.4;
  // west face (photo from the west): glass ground floor and high windows, the ribbed band of storey 1's floor, two storeys of
  // glass set back a little, a dark fascia under the roof terrace and its railing; the terrace runs back to a roof house
  facade([0, v1], [0, v0], 11.0, [[G, 7.8, 'glassTall'], [8.3, 8.8, 'mppRibbon']], span(0.3, 0.3), { seed: 31 });
  m.wall(P([[gl, v1], [gl, v0]]), 11.0, 16.3, 'mppTall', { v0: 11.0 });
  m.slab(R(0, v0, gl, v1), 11.0, 'mppClad');
  m.slab(R(0, v0, gl, v1), 16.3, 'mppPanel', { down: true });
  m.wall(P([[0, v1], [0, v0]]), 16.3, HROOF, 'mppPanel', { v0: 16.3 });
  m.slab(R(0, v0, HOUSE, v1), HROOF, 'plate');
  m.wall(P([[HOUSE, v1], [HOUSE, v0]]), HROOF - 0.4, SROOF, 'studiRender', { v0: HROOF, openings: [{ s0: 1.2, s1: v1 - v0 - 1.2, y0: HROOF + 0.1, y1: SROOF - 0.5, depth: 0.1, mat: 'glassTall', side: 'studiRender' }] });
  m.slab(R(HOUSE, v0, u1, v1), SROOF, 'physics3Roof');
  m.wall(P([[u1, SHOP.v1], [u1, v1]]), FOOT, SROOF, 'mppClad', { v0: G, openings: [{ s0: 0.8, s1: 7.0, y0: 11.0, y1: 13.0, depth: DEPTH, mat: 'mppRibbon', side: 'mppPanel' }, { s0: 0.8, s1: 7.0, y0: 15.2, y1: 18.2, depth: DEPTH, mat: 'mppTall', side: 'mppPanel' }] });
  // the beam: the workshops' top band running on to the laboratories, free over the terrace
  m.block(R(SHOP.u0, v0, 1.2, v1), 18.25, STOP + 0.15, { side: 'mppClad', top: 'mppPanel', bottom: 'mppPanel' });
  m.thin(() => {
    for (const u of [0.15]) { m.wall(P([[u, v1], [u, v0]]), HROOF, HROOF + 0.5, 'railGlass', { v0: 0 }); m.wall(P([[u, v0], [u, v1]]), HROOF, HROOF + 0.5, 'railGlass', { v0: 0 }); }
    m.wall(P([[0.25, v1], [0.25, v0]]), 11.0, 11.5, 'railGlass', { v0: 0 });
  });
  m.foot.push(R(0, v0, u1, v1));
}

// ---------------------------------------------------------------- the workshops
{
  const { u0, u1, v0, v1 } = SHOP;
  // north (towards the U-Bahn): two ribbons broken by a dark panel and a blind stretch (photo from the north)
  facade([u0, v0], [u1, v0], STOP, SROWS, at([[1.9, 10.3], [20.3, 44.0]]), { seed: 41, infill: 0.04 });
  facade([u1, v0], [u1, v1], STOP, SROWS, at([[2, 16.4], [22.6, 38.4]]), { seed: 42, infill: 0.06 });
  facade([u1, v1], [HALL.u1, v1], STOP, SROWS, at([[1.6, 29.6]]), { seed: 43 });
  // west: the laboratories' rows up to storey 2 (photo from the north-west)
  facade([u0, v1], [u0, v0], STOP, LROWS.slice(0, 5), span(0.8, 1.6), { seed: 44, infill: 0.05 });
  // the step to the hall's face, and the workshops' south wall over the hall's terrace
  m.wall(P([[0.4, v1], [u0, v1]]), FOOT, HROOF - 0.4, 'mppClad', { v0: G });
  m.wall(P([[HOUSE, v1], [u0, v1]]), HROOF - 0.4, STOP, 'mppClad', { v0: G });
  // the belt: ribbed sheet 0.8 m proud of the face along the workshops and round the laboratories' north-west corner
  const { y0: b0, y1: b1, d } = BELT;
  m.block(R(u0 - d, v0 + 2, u0, v1), b0, b1, { side: 'mppClad', top: 'mppPanel', bottom: 'mppPanel' });
  m.block(R(-d, LAB.v0 - 1.5, 0, BOX.v0), b0, b1, { side: 'mppClad', top: 'mppPanel', bottom: 'mppPanel' });
  // roof: an edge at 19.05 round a lower green field with eight roof lights, a plant box and a hood
  const ring = P([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
  const field = { u0: 9, u1: 44.6, v0: -37.8, v1: -21 };
  m.slab(ring, SROOF, 'physics3Roof', { holes: [R(field.u0, field.v0, field.u1, field.v1)] });
  m.slab(R(field.u0, field.v0, field.u1, field.v1), SFIELD, 'physics3Roof');
  m.wall(R(field.u0, field.v0, field.u1, field.v1).reverse(), SFIELD, SROOF, 'mppPanel', { closed: true });
  m.thin(() => {
    m.slab(ring, STOP, 'mppPanel', { holes: [R(u0 + 0.35, v0 + 0.35, u1 - 0.35, v1 - 0.35)] });
    m.wall(R(u0 + 0.35, v0 + 0.35, u1 - 0.35, v1 - 0.35).reverse(), SROOF, STOP, 'mppClad', { closed: true });
    for (const v of [-32.7, -26]) for (const u of [15.3, 22.1, 28.9, 35.7]) {
      m.block(R(u - 0.9, v - 0.9, u + 0.9, v + 0.9), SFIELD, SFIELD + 0.35, { side: 'whiteSteel', top: 'whiteSteel' });
      m.block(R(u - 0.7, v - 0.7, u + 0.7, v + 0.7), SFIELD + 0.35, SFIELD + 0.6, { side: 'miRoofGlass', top: 'miRoofGlass' });
    }
    m.block(R(8, -14.5, 11, -10), SROOF, 20.3, { side: 'greySteel', top: 'greySteel' });
    m.block(R(4.8, -39.8, 7.2, -37.6), SROOF, 20.0, { side: 'greySteel', top: 'greySteel' });
  });
  m.foot.push(ring);
}

// ---------------------------------------------------------------- the yard between the units and the link across it
{
  const v0 = SHOP.v1, v1 = LAB.v0;
  const band = [{ s0: 0.6, s1: v1 - v0 - 0.6, y0: 6.0, y1: 8.6, depth: DEPTH, mat: 'mppRibbon', side: 'mppPanel' }];
  m.wall(P([[LINK.u0, v1], [LINK.u0, v0]]), FOOT, LINK.y1, 'mppClad', { v0: G, openings: band });
  m.wall(P([[LINK.u1, v0], [LINK.u1, v1]]), FOOT, LINK.y1, 'mppClad', { v0: G, openings: band });
  m.slab(R(LINK.u0, v0, LINK.u1, v1), LINK.y1, 'physics3Roof');
  m.foot.push(R(LINK.u0, v0, LINK.u1, v1));
  m.ground.push({ cls: 'asphalt', poly: R(HALL.u1, v0, 50, v1) });
}

// ---------------------------------------------------------------- plant and lights on the laboratories' roof (aerial photo, laser)
m.thin(() => {
  // the white plant screen by the hall, two dry coolers on the north wing
  const screen = rect(6, -0.2, 13.2, 9);
  m.wall(P(screen), ROOF, 25.6, 'whitePanel', { closed: true });
  m.wall(P(screen.map(([u, v]) => [u + (u < 9 ? 0.2 : -0.2), v + (v < 4 ? 0.2 : -0.2)])).reverse(), ROOF, 25.6, 'whitePanel', { closed: true });
  m.slab(P(screen), 25.6, 'whitePanel', { holes: [P(screen.map(([u, v]) => [u + (u < 9 ? 0.2 : -0.2), v + (v < 4 ? 0.2 : -0.2)]))] });
  m.block(R(7, 1, 12, 8), ROOF, 24.2, { side: 'greySteel', top: 'darkSteel' });
  for (const [a, b] of [[18.5, 29], [29.6, 40.2]]) {
    m.block(R(a, 3.6, b, 6.4), ROOF, 23.6, { side: 'greySteel', top: 'greySteel' });
    m.block(R(a + 0.2, 3.8, b - 0.2, 6.2), 23.6, 25.6, { side: 'louvre', top: 'darkSteel' });
  }
  // roof lights: glass lanterns with a sloping top
  const lantern = (u0, v0, u1, v1, h0, h1) => {
    m.block(R(u0, v0, u1, v1), ROOF, h1 - 0.3, { side: 'mppPanel', top: null });
    m.slab(R(u0, v0, u1, v1), (x, z) => { const u = (x - O[0]) * E[0] + (z - O[1]) * E[1]; return h0 + (h1 - h0) * (u - u1) / (u0 - u1); }, 'miRoofGlass');
  };
  lantern(8, 16, 12, 28.5, 23.4, 24.2);
  lantern(40.5, 7.5, 46, 10.5, 23.3, 23.8);
  lantern(31, 47.5, 36, 50.5, 23.4, 23.8);
  lantern(8, 45.8, 11.5, 47.8, 23.4, 23.8);
  for (const [u0, v0, u1, v1, h] of [[52, 11, 54.2, 14, 25.2], [52, 43, 54.2, 45.2, 25.4], [4.5, 44.5, 9.5, 49, 23.8], [55.5, 52, 58.5, 55, 23.6]]) m.block(R(u0, v0, u1, v1), ROOF, h, { side: 'greySteel', top: 'greySteel' });
  // solar panels in fields on the west, south and east wings (aerial photo 2025)
  const solar = (u0, v0, u1, v1) => m.slab(R(u0, v0, u1, v1), ROOF + 0.45, 'solar', { along: TH });
  solar(1.2, 3, 6.8, 14); solar(1.2, 15, 6.8, 42); solar(1.2, 43, 6.8, 55.8); solar(8.5, 30, 13.2, 43.5);
  solar(14, 49.5, 29.5, 52.7); solar(14, 53.5, 30, 56.6); solar(37.5, 50, 50.5, 53); solar(37.5, 53.8, 50.5, 56.8);
  solar(52.8, 15.5, 57.5, 41.5); solar(58.3, 15.5, 63, 41.5); solar(52.8, 46.5, 57.5, 56.5); solar(58.3, 46.5, 63, 56.5);
});

// ---------------------------------------------------------------- the low store north of the workshops (LoD2 108427328)
{
  const a = [-1.2, -83.4], b = [4.6, -83.4], c = [4.95, SHOP.v0], d = [-1.15, SHOP.v0];
  const ring = [a, b, c, d];
  m.wall(P(ring), FOOT, 7.6, 'concrete', { closed: true, v0: G });
  m.slab(P(ring), 7.6, 'mensaRoof');
  m.wall(P([[b[0] + 0.05, -56], [c[0] + 0.05, SHOP.v0 - 0.3]]), G, 7.2, 'glassTall', { v0: G });
  m.foot.push(P(ring));
}

// ---------------------------------------------------------------- the ground: the café terrace and the paths round the building
m.ground.push({ cls: 'slab', poly: P([[-13, -15], [-0.31, -15], [-0.31, SHOP.v1], [-0.01, SHOP.v1], [-0.01, 34], [-9, 34], [-13, 20]]) });
m.ground.push({ cls: 'slab', poly: R(LAB.u0, LAB.v1, LAB.u1 + 1.5, LAB.v1 + 3.2) });

export default m;
