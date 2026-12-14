// exzellenzzentrum.mjs: the Exzellenzzentrum (Hermann Kaufmann with aichner kazzer architekten, 2010; colours by Erich
// Wiesner), modelled by hand. A concrete frame with timber facades behind balconies that run round the building: the
// balcony parapets are bands of red, yellow, white and anthracite panels, thin red posts carry the roof's edge, and a
// stair core in the north-west corner is clad in red slats. Sizes and sources: docs/buildings/exzellenzzentrum.md.
// Heights are world metres (470 m above sea level = 0).
import { DEG, Model } from './kit.mjs';

const m = new Model('exzellenzzentrum', { replaces: ['DEBY_LOD2_8486675'] });
const FOOT = 3.6;                                      // walls start below the ground

// The building's own frame: s across (east), t along (north). The long sides run 8.3 degrees off north.
const C = [211.4, -364.35], E = [Math.cos(8.3 * DEG), Math.sin(8.3 * DEG)], N = [E[1], -E[0]];
const W = ([s, t]) => [C[0] + s * E[0] + t * N[0], C[1] + s * E[1] + t * N[1]];
const path = pts => pts.map(W);

const GROUND = 5.1, SOFFIT = 8.85, FLOORS = [9.3, 12.7, 16.1], BANDS = [[8.85, 10.25], [12.25, 13.65], [15.65, 17.05]];
const EAVE = 19.25, FASCIA = 19.75, TOP = 20.15, ROOF = 19.95;
const FS = 7.25, FT = 12.35;                           // the facade: half width and half length (axis grid 3.40 m)
const BS = 8.13, BT = 13.2, BAND = 0.2;                // the outer face of the parapet bands, their thickness
const CORE = { w: -7.6, n: 12.65, e: -1.6, s: 1.9 };   // the stair core in the north-west corner, without balconies

// the windowed facade (open, clockwise from the core's east side) and the core's outer walls
const FACADE = [[CORE.e, FT], [FS, FT], [FS, -FT], [-FS, -FT], [-FS, CORE.s]];
const CORE_WALL = [[-FS, CORE.s], [CORE.w, CORE.s], [CORE.w, CORE.n], [CORE.e, CORE.n], [CORE.e, FT]];
const RING = [...FACADE, ...CORE_WALL.slice(1, -1)];
const EDGE = [[CORE.e, BT], [BS, BT], [BS, -BT], [-BS, -BT], [-BS, CORE.s]];
const strip = (outer, inner) => path([...outer, ...inner.slice().reverse()]);    // the balcony between two lines

// ---------------------------------------------------------------- ground floor: glass and white corrugated aluminium
{
  // the ring starts at the north-west corner: north side 0-14.5, east 14.5-39.2, south 39.2-53.7, west 53.7-78.4
  const ring = path([[-FS, FT], [FS, FT], [FS, -FT], [-FS, -FT]]), y0 = GROUND, y1 = SOFFIT - 0.1;
  const glass = (s0, s1) => ({ s0, s1, y0, y1, depth: 0, mat: 'glassTall' });
  const door = (s0, s1) => ({ s0, s1, y0, y1, depth: 0.25, mat: 'glassDoor', side: 'darkSteel', sill: 'plate' });
  const open = [
    glass(10.7, 14.5), glass(14.5, 20.45),             // the hall round the north-east corner
    door(22.25, 25.25),                                // main entrance (house number 17) on the east side
    glass(33.45, 39.2), glass(39.2, 53.7),             // the library round the south-east corner and the south side
    glass(58.45, 60.2), door(60.2, 61.6),              // west side (no photo: from the plans)
    door(67.65, 70.8),                                 // the entrance under the stair core
  ];
  m.wall(ring, FOOT, SOFFIT, 'exzRibbed', { closed: true, openings: open, v0: GROUND });
  m.foot.push(ring);
  // undersides: the balconies above the ground floor and the core (solid, so the player under them is outdoors)
  m.slab(strip(EDGE, FACADE), SOFFIT, 'concrete', { down: true });
  m.slab(path([[-FS, CORE.s], [CORE.w, CORE.s], [CORE.w, CORE.n], [CORE.e, CORE.n], [CORE.e, FT], [-FS, FT]]), SOFFIT, 'concrete', { down: true });
}

// ---------------------------------------------------------------- upper floors: timber facade with white frames
{
  // each 3.40 m bay has a narrow opening pane and a wide fixed one; the narrow one sits at the bay's west end on the
  // north and south sides and at its north end on the east side (photos), and so on the west side too (no photo)
  const faces = [
    { a: [CORE.e, FT], b: [FS, FT], c0: CORE.e, c1: FS, axes: [0, 3.4, 6.8], key: 'n', first: true },
    { a: [FS, FT], b: [FS, -FT], c0: FT, c1: -FT, axes: [11.9, 8.5, 5.1, 1.7, -1.7, -5.1, -8.5, -11.9], key: 'e', first: true },
    { a: [FS, -FT], b: [-FS, -FT], c0: FS, c1: -FS, axes: [6.8, 3.4, 0, -3.4, -6.8], key: 's', first: false },
    { a: [-FS, -FT], b: [-FS, CORE.s], c0: -FT, c1: CORE.s, axes: [-11.9, -8.5, -5.1, -1.7], key: 'w', first: false },
  ];
  // coloured panels in some narrow panes: [side, a point in the pane, storey (0 = first floor), surface]
  const PANELS = [['e', -2.1, 0, 'exzWhite'], ['e', 8, 0, 'exzRed'], ['e', -8.9, 1, 'exzBlack'], ['e', 4.6, 1, 'exzYellow'], ['e', 1.2, 2, 'exzRed'],
    ['s', 0.4, 0, 'exzYellow'], ['s', -3, 1, 'exzYellow'], ['s', 0.4, 2, 'exzRed'],
    ['n', 0.4, 0, 'exzYellow'], ['n', 0.4, 1, 'exzYellow'], ['n', 0.4, 2, 'exzBlack'], ['n', 3.8, 2, 'exzRed']];
  const HEAD = [12.15, 15.55, 19.05], open = [];
  let along = 0;
  for (const f of faces) {
    const dir = Math.sign(f.c1 - f.c0), at = c => along + (c - f.c0) * dir, cuts = [f.c0, ...f.axes, f.c1];
    for (let i = 0; i + 1 < cuts.length; i++) {
      const a = cuts[i], b = cuts[i + 1], two = Math.abs(b - a) > 2, d = dir * 0.06;
      const panes = !two ? [[a + d, b - d]] : f.first ? [[a + d, a + 14 * d], [a + 16 * d, b - d]] : [[a + d, b - 16 * d], [b - 14 * d, b - d]];
      panes.forEach(([p, q], j) => FLOORS.forEach((y, k) => {
        const narrow = two && j === (f.first ? 0 : 1), panel = narrow && PANELS.find(([key, c, st]) => key === f.key && st === k && (c - p) * (c - q) < 0);
        open.push({ s0: at(p), s1: at(q), y0: y, y1: HEAD[k], depth: 0, mat: panel ? panel[3] : 'exzGlass' });
      }));
    }
    along += Math.abs(f.c1 - f.c0);
  }
  m.wall(path(FACADE), SOFFIT, TOP, 'whiteSteel', { openings: open });
  // the core: red slats from the first floor to the roof, a joint at every storey
  m.wall(path(CORE_WALL), SOFFIT, TOP, 'exzSlats');
  m.thin(() => { for (const y of [12.25, 15.65]) m.wall(path(CORE_WALL.slice(1, -1).map(([s, t]) => [s - (s < -7 ? 0.01 : 0), t + (t > 12 ? 0.01 : 0)])), y - 0.015, y + 0.015, 'black'); });
}

// ---------------------------------------------------------------- balconies: coloured parapet bands, floors, red posts
{
  // a side of the band line: point at coordinate c, d metres inwards; lo..hi the coordinates it covers
  const SIDE = {
    n: { pt: (c, d) => [c, BT - d], lo: d => CORE.e, hi: d => BS - d, axis: c => c },
    e: { pt: (c, d) => [BS - d, c], lo: d => -BT + d, hi: d => BT - d, axis: c => c - 1.7 },
    s: { pt: (c, d) => [c, -BT + d], lo: d => -BS + d, hi: d => BS - d, axis: c => c },
    w: { pt: (c, d) => [-BS + d, c], lo: d => -BT + d, hi: d => CORE.s, axis: c => c - 1.7 },
  };
  // the colours by storey, each run in clockwise order: [side, from, to, surface]
  const RUNS = [
    [['n', CORE.e, BS, 'exzYellow'], ['e', BT, -1.7, 'exzYellow'], ['e', -1.7, -BT, 'exzRed'], ['s', BS, -BS, 'exzRed'], ['w', -BT, CORE.s, 'exzRed']],
    [['n', CORE.e, BS, 'exzRed'], ['e', BT, -5.1, 'exzRed'], ['e', -5.1, -BT, 'exzYellow'], ['s', BS, -BS, 'exzYellow'], ['w', -BT, CORE.s, 'exzYellow']],
    [['n', CORE.e, 3.4, 'exzWhite'], ['n', 3.4, BS, 'exzBlack'], ['e', BT, -1.7, 'exzWhite'], ['e', -1.7, -BT, 'exzBlack'], ['s', BS, 0, 'exzBlack'], ['s', 0, -BS, 'exzWhite'], ['w', -BT, CORE.s, 'exzWhite']],
  ];
  const inner = EDGE.map(([s, t], i) => [i === 0 ? s : s - Math.sign(s) * BAND, i === EDGE.length - 1 ? t : t - Math.sign(t) * BAND]);
  RUNS.forEach((runs, k) => {
    const [b0, b1] = BANDS[k], floor = FLOORS[k];
    m.slab(strip(inner, FACADE), floor, 'concrete');
    if (k > 0) m.slab(strip(EDGE, FACADE), b0, 'concrete', { down: true });
    for (const [key, from, to, mat] of runs) {
      const S = SIDE[key], dir = Math.sign(to - from), clamp = (c, d) => Math.min(S.hi(d), Math.max(S.lo(d), c));
      const a = S.pt(from, 0), b = S.pt(to, 0), ai = S.pt(clamp(from, BAND), BAND), bi = S.pt(clamp(to, BAND), BAND), u0 = dir * S.axis(from);
      m.wall(path([a, b]), b0, b1, mat, { u0, v0: b0 });
      m.wall(path([ai, bi]), floor, b1, mat, { u0, v0: b0, back: true });
      m.slab(path([a, b, bi, ai]), b1, mat);
    }
    // the band's ends against the core
    m.wall(path([[CORE.e, CORE.n], [CORE.e, BT]]), b0, b1, RUNS[k][0][3], { v0: b0 });
    m.wall(path([[-BS, CORE.s], [CORE.w, CORE.s]]), b0, b1, RUNS[k].at(-1)[3], { v0: b0 });
  });
  // thin red posts at the band line on every axis, from band to band and up to the roof's edge
  const posts = [[-1.5, BT], [0, BT], [3.4, BT], [6.8, BT], [BS, BT], ...[11.9, 8.5, 5.1, 1.7, -1.7, -5.1, -8.5, -11.9].map(t => [BS, t]), [BS, -BT],
    ...[6.8, 3.4, 0, -3.4, -6.8].map(s => [s, -BT]), [-BS, -BT], ...[-11.9, -8.5, -5.1, -1.7, 1.75].map(t => [-BS, t])];
  m.thin(() => {
    for (const [s, t] of posts) {
      const [x, z] = W([s - Math.sign(s) * (Math.abs(s) > BS - 0.01 ? 0.05 : 0), t - Math.sign(t) * (Math.abs(t) > BT - 0.01 ? 0.05 : 0)]);
      for (const [y0, y1] of [[BANDS[0][1], BANDS[1][0]], [BANDS[1][1], BANDS[2][0]], [BANDS[2][1], EAVE]]) m.beam([x, y0, z], [x, y1, z], 0.06, 0.06, 'exzRed', { ends: false });
    }
  });
}

// ---------------------------------------------------------------- the roof: a thin black edge over the balconies
{
  const LIP = [[CORE.e, BT + 0.1], [BS + 0.07, BT + 0.1], [BS + 0.07, -BT - 0.1], [-BS - 0.07, -BT - 0.1], [-BS - 0.07, CORE.s]];
  m.wall(path([[CORE.e, CORE.n], ...LIP, [CORE.w, CORE.s]]), EAVE, FASCIA, 'exzBlack', { v0: EAVE });
  m.slab(strip(LIP, FACADE), EAVE, 'black', { down: true });
  m.slab(strip(LIP, FACADE), FASCIA, 'ribLight');
  m.roof(path(RING), ROOF, TOP - ROOF, { top: 'gravel', wall: 'whiteSteel', cap: 'ribLight', t: 0.3 });
  // plant room with an exhaust stack and a hood (laser)
  m.block(path([[-4, 8], [-0.75, 8], [-0.75, 4.3], [-4, 4.3]]), ROOF, 21, { side: 'greySteel', top: 'greySteel' });
  m.thin(() => {
    m.block(path([[-2.5, 9.1], [-1.75, 9.1], [-1.75, 8], [-2.5, 8]]), ROOF, 21.4, { side: 'greySteel', top: 'darkSteel' });
    m.block(path([[-3, 6.6], [-2.6, 6.6], [-2.6, 5.9], [-3, 5.9]]), 21, 21.4, { side: 'greySteel', top: 'greySteel' });
  });
}

export default m;
