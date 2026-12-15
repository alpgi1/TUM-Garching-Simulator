// kinderhaus.mjs: the Ingeborg Ortner Children's House (Kinderhaus), Lichtenbergstraße 9, by Hermann Kaufmann with aichner
// kazzer architekten (2010), modelled by hand, with its forecourt and its fenced garden. Form, sizes and sources:
// docs/buildings/kinderhaus.md. Heights are world metres (470 m above sea level = 0).
//
// A one-storey timber house in two offset wings joined by a foyer and a service block, under one thin flat roof that
// overhangs as verandas on slender dark steel posts. Walls of untreated upright boards with floor-to-ceiling glass and two
// grey box windows that stand out; board-marked concrete walls close the ends of the wings and rise a little above the roof.
// On the street side a tall concrete wall with the house's name and a screen of concrete fins; a forecourt of slabs and
// gravel inside a low wall of coloured toy bricks. The garden is a day-care's: fenced and closed, so the player stays out.
import { Model, clockwise } from './kit.mjs';

const m = new Model('kinderhaus', {
  replaces: ['DEBY_LOD2_8486676', 'DEBY_LOD2_41731357', 'DEBY_LOD2_41731359', 'DEBY_LOD2_41731361', 'DEBY_LOD2_41731363'],
});

// the plan's own frame: u along the wings' short side (east, turned 8.1 degrees south), v along the wings (south), from the
// forecourt's north-west corner (laser and LoD2)
const A = 8.1 * Math.PI / 180, O = [-155.5, -448.2], E = [Math.cos(A), Math.sin(A)], S = [-Math.sin(A), Math.cos(A)];
const W = (u, v) => [O[0] + u * E[0] + v * S[0], O[1] + u * E[1] + v * S[1]];
const Wp = ring => ring.map(([u, v]) => W(u, v));
const P3 = (u, v, y) => { const [x, z] = W(u, v); return [x, y, z]; };
const rect = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];     // clockwise on the map
const YAW = 8.1;

// heights (laser 2022): ground 5.0-5.1; floor, the glass's head and the roof's underside; the overhang's edge (8.3-8.5); the
// green roof (8.8); the concrete walls' tops (9.1); the skylight domes (9.2-9.3)
const G = 5.05, FOOT = G - 3.6, FLOOR = 5.1, HEAD = 8.1, SOFFIT = 8.15, EAVE = 8.45, SOIL = 8.8, CROWN = 9.1;

// a seeded random sequence, so that every bake lays the same toy bricks
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rand = rng(5531);

/**
 * A facade from a to b (plan points; outside on the side of kit.mjs's walls), boards from below the ground to the roof's
 * underside. spans: [from, to, kind] in plan metres along the facade's own axis (v for faces along the wings, u across);
 * kinds: glass (floor to ceiling in slim dark frames), door (the grey front door), box (a grey box window 0.6 m proud).
 */
function facade(a, b, spans = []) {
  const k = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? 0 : 1, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [t[1], -t[0]], s = c => (c - a[k]) / (b[k] - a[k]) * L;
  const openings = [], boxes = [];
  for (const [c0, c1, kind] of spans) {
    const [s0, s1] = [s(c0), s(c1)].sort((p, q) => p - q);
    if (kind === 'glass') openings.push({ s0, s1, y0: FLOOR, y1: HEAD, depth: 0.1, mat: 'kinderhausGlass', side: 'darkSteel', sill: 'darkSteel' });
    if (kind === 'door') openings.push({ s0, s1, y0: FLOOR, y1: HEAD, depth: 0.08, mat: 'kinderhausDoor', side: 'darkSteel', sill: 'darkSteel' });
    if (kind === 'box') { openings.push({ s0, s1, y0: 5.3, y1: 7.95, depth: 0, mat: 'none' }); boxes.push([s0, s1]); }
  }
  m.wall(Wp([a, b]), FOOT, SOFFIT, 'kinderhausBoards', { openings });
  // box windows: grey sheet sides, top and underside, a deep frame round the glass
  for (const [s0, s1] of boxes) {
    const at = (q, d) => [a[0] + t[0] * q + n[0] * d, a[1] + t[1] * q + n[1] * d], Y0 = 5.3, Y1 = 7.95, w = s1 - s0, D = 0.6;
    m.wall(Wp([at(s0, D), at(s1, D)]), Y0, Y1, 'greySteel', { openings: [{ s0: 0.12, s1: w - 0.12, y0: Y0 + 0.12, y1: Y1 - 0.12, depth: 0.15, mat: 'kinderhausGlass', side: 'greySteel' }] });
    m.wall(Wp([at(s0, 0), at(s0, D)]), Y0, Y1, 'greySteel');
    m.wall(Wp([at(s1, D), at(s1, 0)]), Y0, Y1, 'greySteel');
    m.slab(Wp([at(s0, 0), at(s1, 0), at(s1, D), at(s0, D)]), Y1, 'greySteel');
    m.slab(Wp([at(s0, 0), at(s1, 0), at(s1, D), at(s0, D)]), Y0, 'greySteel', { down: true });
  }
}

// ---------------------------------------------------------------- the walls (architect's ground plan, read at 30.6 px/m along
// the wings and 31.2 px/m across, set on the laser's end walls; the street and forecourt faces from the photos)
{
  // east wing, garden side: glass and boards (the doors are boards too), a box window, the hall's glazing at the south end
  facade([30.25, -2.3], [30.25, 29.5], [[-2.25, 0.74, 'glass'], [3.85, 5.91, 'glass'], [7.8, 10.29, 'box'], [11.05, 13.11, 'glass'],
    [16.18, 18.24, 'glass'], [22.46, 29.45, 'glass']]);
  // east wing, forecourt side (the corridor): boards about 2 m wide between narrow and wide glass (photos 07_19-13, -15)
  facade([19.12, 15.8], [19.12, -1.95], [[14.95, 15.8, 'glass'], [12.15, 12.95, 'glass'], [8.25, 10.15, 'glass'], [5.45, 6.25, 'glass'],
    [1.55, 3.45, 'glass'], [-1.25, -0.45, 'glass']]);
  // the service block's north face under the deep overhang: the front door by the east wing, glass between boards
  facade([4.0, 15.8], [19.12, 15.8], [[5.5, 6.5, 'glass'], [8.3, 10.3, 'glass'], [11.3, 12.3, 'glass'], [16.8, 18.0, 'door'], [18.0, 18.6, 'glass']]);
  // west wing, street side, from the foyer behind the fins to the south end
  facade([5.1, 53.55], [5.1, 22.2], [[22.25, 22.83, 'glass'], [23.85, 25.87, 'glass'], [28.33, 29.05, 'glass'], [30.06, 32.09, 'glass'],
    [34.15, 36.18, 'glass'], [37.26, 38.24, 'glass'], [39.29, 40.3, 'glass'], [41.35, 43.54, 'glass'], [45.6, 47.63, 'glass'],
    [48.67, 50.73, 'glass'], [52.8, 53.5, 'glass']]);
  // west wing, garden side
  facade([16.02, 28.0], [16.02, 53.55], [[29.14, 30.06, 'glass'], [33.23, 35.23, 'glass'], [38.37, 40.37, 'glass'], [41.25, 43.7, 'box'],
    [45.57, 47.63, 'glass'], [50.73, 53.5, 'glass']]);
  // the foyer's south glazing towards the garden, the hall's short west wall beside it, the service block's south corner
  facade([21.4, 28.0], [16.02, 28.0], [[16.07, 20.4, 'glass']]);
  facade([21.4, 29.5], [21.4, 28.0]);
  facade([5.1, 22.2], [3.45, 22.2]);

  // board-marked concrete: the wings' end walls, the full depth of the overhangs and a little above the roof (thicker where
  // the forecourt sees its end: laser and the Commons photo); the tall wall with the name on the street, thick at its north
  // end; a screen of twelve fins in front of the foyer (laser: tops 9.0-9.1; photo 07_19-17)
  const concrete = { side: 'kinderhausConcrete' };
  m.block(Wp([[17.8, -2.65], [32.1, -2.65], [32.1, -2.3], [19.12, -2.3], [19.12, -1.95], [17.8, -1.95]]), FOOT, CROWN, concrete);
  m.block(Wp(rect(21.25, 29.5, 32.1, 30.15)), FOOT, CROWN, concrete);
  m.block(Wp(rect(3.6, 53.55, 18.05, 53.95)), FOOT, CROWN, concrete);
  m.block(Wp([[3.15, 13.75], [4.0, 13.75], [4.0, 15.8], [3.45, 15.8], [3.45, 22.2], [3.15, 22.2]]), FOOT, CROWN, concrete);
  for (let k = 0; k < 12; k++) { const c = 22.41 + 0.47 * k; m.block(Wp(rect(3.1, c - 0.11, 3.45, c + 0.11)), FOOT, CROWN, concrete); }
}

// ---------------------------------------------------------------- the name on the street wall (photos 07_19-13, -17: dark
// capitals 0.21 m high, their foot 0.88 m above the paving, from 0.4 m inside the wall's north end)
const GLYPHS = {
  I: [[0.35, 0, 0.35, 1]], N: [[0, 0, 0, 1], [0, 1, 0.7, 0], [0.7, 0, 0.7, 1]], G: [[0.7, 1, 0, 1], [0, 1, 0, 0], [0, 0, 0.7, 0], [0.7, 0, 0.7, 0.45], [0.7, 0.45, 0.35, 0.45]],
  E: [[0, 0, 0, 1], [0, 1, 0.65, 1], [0, 0.5, 0.5, 0.5], [0, 0, 0.65, 0]], B: [[0, 0, 0, 1], [0, 1, 0.55, 1], [0.55, 1, 0.55, 0.5], [0, 0.5, 0.7, 0.5], [0.7, 0.5, 0.7, 0], [0.7, 0, 0, 0]],
  O: [[0, 0, 0, 1], [0, 1, 0.7, 1], [0.7, 1, 0.7, 0], [0.7, 0, 0, 0]], R: [[0, 0, 0, 1], [0, 1, 0.7, 1], [0.7, 1, 0.7, 0.5], [0.7, 0.5, 0, 0.5], [0.3, 0.5, 0.7, 0]],
  T: [[0, 1, 0.7, 1], [0.35, 1, 0.35, 0]], K: [[0, 0, 0, 1], [0, 0.4, 0.7, 1], [0.25, 0.6, 0.7, 0]],
  D: [[0, 0, 0, 1], [0, 1, 0.5, 1], [0.5, 1, 0.7, 0.8], [0.7, 0.8, 0.7, 0.2], [0.7, 0.2, 0.5, 0], [0.5, 0, 0, 0]],
  H: [[0, 0, 0, 1], [0.7, 0, 0.7, 1], [0, 0.5, 0.7, 0.5]], A: [[0, 0, 0.35, 1], [0.35, 1, 0.7, 0], [0.13, 0.38, 0.57, 0.38]],
  U: [[0, 1, 0, 0], [0, 0, 0.7, 0], [0.7, 0, 0.7, 1]], S: [[0.7, 1, 0, 1], [0, 1, 0, 0.5], [0, 0.5, 0.7, 0.5], [0.7, 0.5, 0.7, 0], [0.7, 0, 0, 0]],
  '-': [[0.1, 0.5, 0.6, 0.5]],
};
m.thin(() => {
  const h = 0.21, adv = 0.205, sw = 0.02, base = G + 0.88, u = 3.15 - 0.006;
  let x = 13.75 + 0.4;
  for (const ch of 'INGEBORG ORTNER - KINDERHAUS') {
    for (const [x0, y0, x1, y1] of GLYPHS[ch] ?? []) {
      const p = [x + x0 * h, y0 * h], q = [x + x1 * h, y1 * h], l = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], e = [-d[1], d[0]];
      const c = (o, i, j) => { const s = [o[0] + d[0] * i * sw / 2 + e[0] * j * sw / 2, o[1] + d[1] * i * sw / 2 + e[1] * j * sw / 2]; return P3(u, s[0], base + s[1]); };
      m.face([c(p, -1, -1), c(q, 1, -1), c(q, 1, 1), c(p, -1, 1)], 'letters', [[0, 0], [l, 0], [l, sw], [0, sw]]);
    }
    x += adv;
  }
});

// ---------------------------------------------------------------- the roof: one thin slab over both wings and the verandas,
// light timber underneath, a light metal edge; the green roof inside it (aerial photo), skylight domes and four vents
{
  // the overhang's edge (laser and aerial photo); corners that meet a concrete wall stop inside it
  const OUT = [[17.9, -2.5], [32.0, -2.5], [32.0, 29.8], [21.4, 29.8], [21.4, 29.3], [17.95, 29.3], [17.95, 53.75], [3.7, 53.75],
    [3.7, 22.1], [3.3, 22.1], [3.3, 14.0], [17.9, 14.0]];
  const GREEN = [[19.2, -2.25], [30.0, -2.25], [30.0, 29.45], [21.5, 29.45], [21.5, 28.0], [16.0, 28.0], [16.0, 53.5], [5.2, 53.5],
    [5.2, 22.1], [3.6, 22.1], [3.6, 16.0], [19.2, 16.0]];
  const out = clockwise(Wp(OUT)), green = clockwise(Wp(GREEN));
  m.slab(out, SOFFIT, 'kinderhausSoffit', { down: true });
  m.wall(out, SOFFIT, EAVE, 'kinderhausFascia', { closed: true });
  m.slab(out, EAVE, 'greySteel', { holes: [green] });
  m.wall(green, EAVE, SOIL, 'kinderhausFascia', { closed: true });
  m.slab(green, SOIL, 'kinderhausSedum');
  m.thin(() => {
    // round domes of white acrylic, seven down each wing (laser and aerial photo)
    const dome = (u, v) => {
      const [x, z] = W(u, v), N = 8, ring = (r, y) => Array.from({ length: N + 1 }, (_, i) => { const q = i / N * 2 * Math.PI; return [x + r * Math.cos(q), y, z + r * Math.sin(q)]; });
      const a = ring(0.62, SOIL - 0.02), b = ring(0.45, SOIL + 0.32), top = [x, SOIL + 0.45, z];
      for (let i = 0; i < N; i++) {
        const q = i / N * 2 * Math.PI, q1 = (i + 1) / N * 2 * Math.PI, nr = (t, k) => [Math.cos(t) * k, 0.55, Math.sin(t) * k];
        m.face([a[i + 1], a[i], b[i], b[i + 1]], 'whiteSteel', [[0.5, 0], [0, 0], [0, 0.4], [0.5, 0.4]], [nr(q1, 0.85), nr(q, 0.85), nr(q, 0.85), nr(q1, 0.85)]);
        m.face([b[i + 1], b[i], top], 'whiteSteel', [[0.35, 0], [0, 0], [0.17, 0.45]], [nr(q1, 0.5), nr(q, 0.5), [0, 1, 0]]);
      }
    };
    for (const v of [-0.4, 2.3, 5.1, 9.1, 13.0, 16.2, 18.6]) dome(23.8, v);
    for (const v of [32.6, 35.2, 38.1, 42.1, 46.1, 49.1, 51.6]) dome(9.75, v);
    for (const [u, v] of [[8.3, 50.55], [8.4, 33.8], [22.2, 17.5], [22.6, 0.8]]) { const [x, z] = W(u, v); m.box([x, SOIL + 0.5, z], [0.5, 1.0, 0.5], 'greySteel', YAW); }
    // the verandas' slender dark steel posts, about 3.2 m apart (photos 07_19-19, -23, -27)
    const post = (u, v) => { const [x, z] = W(u, v); m.tube([x, G - 0.3, z], [x, SOFFIT, z], 0.045, 'darkSteel', 6); };
    for (let k = 0; k < 10; k++) post(31.45, 27.72 - 3.223 * k);
    for (let k = 0; k < 8; k++) post(17.2, 52.25 - 3.22 * k);
  });
}

// ---------------------------------------------------------------- the forecourt: a low wall of coloured toy bricks in a steel
// frame along the street (OSM way 1359636129, set on the laser: 1.05 m high), the gap in it the way in; concrete benches
{
  const TOP = G + 1.05, BRICKS = ['kinderhausBrickRed', 'kinderhausBrickYellow', 'kinderhausBrickBlue', 'kinderhausBrickGreen'];
  const toyWall = (a, b) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [t[1], -t[0]];
    const at = (s, d) => [a[0] + t[0] * s + n[0] * d, a[1] + t[1] * s + n[1] * d];
    // thousands of mixed bricks: patches of one colour, one to three bricks long (0.16 m) and three or four high (0.096 m),
    // on the bricks' own joints, staggered row by row and side by side (the street's side and the forecourt's)
    const BL = 0.16, BH = 0.096, ROWS = [3, 4, 3, 4];
    for (const side of [1, -1]) for (let r = 0, y0 = G - 0.3; r < ROWS.length; y0 += ROWS[r] * BH, r++) {
      const y1 = r === ROWS.length - 1 ? TOP : y0 + ROWS[r] * BH, cuts = [0];
      while (cuts.at(-1) < L - 2 * BL) cuts.push(Math.min(L, cuts.at(-1) + BL * (1 + Math.floor(rand() * 3))));
      if (cuts.at(-1) < L) cuts.push(L);
      let last = -1;
      for (let i = 0; i + 1 < cuts.length; i++) {
        let c; do c = Math.floor(rand() * 4); while (c === last); last = c;
        const [s0, s1] = side > 0 ? [cuts[i], cuts[i + 1]] : [L - cuts[i + 1], L - cuts[i]];
        m.wall(Wp(side > 0 ? [at(s0, 0.15), at(s1, 0.15)] : [at(s1, -0.15), at(s0, -0.15)]), y0, y1, BRICKS[c], { v0: G - 0.3, u0: cuts[i] });
      }
    }
    m.slab(Wp([at(0, -0.17), at(L, -0.17), at(L, 0.17), at(0, 0.17)]), TOP + 0.04, 'greySteel');
    m.wall(Wp([at(0, 0.17), at(L, 0.17)]), TOP - 0.04, TOP + 0.04, 'greySteel');
    m.wall(Wp([at(L, -0.17), at(0, -0.17)]), TOP - 0.04, TOP + 0.04, 'greySteel');
    m.wall(Wp([at(0, -0.17), at(0, 0.17)]), G - 0.3, TOP + 0.04, 'greySteel');
    m.wall(Wp([at(L, 0.17), at(L, -0.17)]), G - 0.3, TOP + 0.04, 'greySteel');
  };
  toyWall([3.5, 10.0], [3.5, -2.55]);
  toyWall([3.65, -2.4], [15.6, -2.4]);
  // OSM way 1359636129 is this wall, 0.45 m off the laser: the bake drops it (world metres round both legs)
  m.noWalls.push([[-152.2, -451.4], [-140.6, -449.7], [-140.9, -447.9], [-150.7, -449.3], [-152.4, -437.1], [-154.2, -437.3]]);
  const bench = (u, v) => {
    for (const k of [-0.6, 0.6]) { const [x, z] = W(u + k, v); m.box([x, G + 0.2, z], [0.3, 0.5, 0.42], 'concrete', YAW); }
    const [x, z] = W(u, v); m.box([x, G + 0.48, z], [1.9, 0.06, 0.45], 'kinderhausSoffit', YAW);
  };
  bench(11.8, 8.3); bench(7.5, 4.5);
}

// ---------------------------------------------------------------- the garden (closed): its fence, a timber shed at its
// north-east corner, the nest swing on a frame of round logs over gravel (laser: beam 2.5 m up, aerial photo)
{
  // OSM way 1067299285 (the outer of two fences; mesh panels on posts, about 1.3 m), from inside the west wing's south wall
  // to inside the shed, and a last length from the shed to the east wing's north wall; ground in cm (baked terrain)
  const FENCE = [
    [[-159.21, -394.44], [-159.5, -389.4], [-158.2, -385.9], [-155, -383.1], [-148.8, -380.8], [-146.5, -379.4], [-144.4, -376.4],
      [-142.7, -373.3], [-139.4, -370.9], [-135.6, -369.8], [-131.4, -370.1], [-127.2, -371.6], [-122.7, -374], [-116, -381.7],
      [-111.9, -388.8], [-108.1, -399.7], [-106.9, -402.7], [-104.9, -405.2], [-102.7, -407.2], [-101.3, -409.4], [-100.4, -412.2],
      [-100, -415.5], [-99.4, -422.6], [-98.7, -428.1], [-97.5, -432.2], [-96.3, -434.8], [-96.2, -437.3], [-96.8, -440],
      [-98.1, -441.7], [-99.7, -443], [-104.69, -443.95]],
    [[-110.26, -444.54], [-123.52, -446.12]],
  ];
  const GROUND = [[505, 515, 516, 522, 531, 528, 538, 563, 564, 564, 562, 556, 535, 533, 547, 534, 543, 548, 555, 553, 552, 546,
    541, 545, 542, 535, 522, 507, 501, 502, 500], [503, 505]];
  const H = 1.3, PANEL = 2.5;
  FENCE.forEach((line, f) => {
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i], line[i + 1]], [ga, gb] = [GROUND[f][i] / 100, GROUND[f][i + 1] / 100], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const q = [[b[0], gb - 0.3, b[1]], [a[0], ga - 0.3, a[1]], [a[0], ga + H, a[1]], [b[0], gb + H, b[1]]], uv = [[L, 0], [0, 0], [0, H + 0.3], [L, H + 0.3]];
      m.face(q, 'railGlass', uv); m.face(q.slice().reverse(), 'railGlass', uv.slice().reverse());
      m.thin(() => {
        m.beam([a[0], ga + H, a[1]], [b[0], gb + H, b[1]], 0.04, 0.04, 'greySteel', { ends: false });
        const np = Math.max(1, Math.ceil(L / PANEL));
        for (let k = i ? 1 : 0; k <= np; k++) {
          const s = k / np, x = a[0] + (b[0] - a[0]) * s, z = a[1] + (b[1] - a[1]) * s, g = ga + (gb - ga) * s;
          m.tube([x, g - 0.3, z], [x, g + H + 0.05, z], 0.03, 'greySteel', 4);
        }
      });
    }
  });
  // the shed: boards under a flat dark roof (laser: 5.8 x 3.3 m, 2.6 m high)
  m.block(Wp(rect(45.2, -3.1, 51.0, 0.2)), FOOT, G + 2.55, { side: 'kinderhausBoards', top: 'bitumen' });
  m.foot.push(clockwise(Wp(rect(45.2, -3.1, 51.0, 0.2))));
  m.thin(() => {
    // the swing: a beam on two pairs of legs, a blue nest on red ropes
    const y = G + 2.45, x0 = -129.6, x1 = -125.7, z = -398.9, gz = 5.0, log = 'kinderhausLog';
    m.tube([x0 - 0.1, y, z], [x1 + 0.1, y, z], 0.08, log, 6);
    for (const xe of [x0, x1]) for (const dz of [-0.9, 0.9]) m.tube([xe, y + 0.05, z], [xe, gz - 0.2, z + dz * 1.08], 0.07, log, 6);
    const xm = (x0 + x1) / 2;
    for (const k of [-1, 1]) m.tube([xm + k * 0.45, y - 0.05, z], [xm + k * 0.42, gz + 0.55, z], 0.015, 'kinderhausBrickRed', 4);
    m.tube([xm, gz + 0.5, z], [xm, gz + 0.58, z], 0.5, 'kinderhausBrickBlue', 8, { caps: true });
  });
}

// ---------------------------------------------------------------- footprint and ground (aerial photo 2025 and the photos)
{
  // the walls' outline with the concrete walls (the verandas stay outside it: they are paved)
  m.foot.push(clockwise(Wp([[17.8, -2.65], [32.1, -2.65], [32.1, -2.3], [30.25, -2.3], [30.25, 29.5], [32.1, 29.5], [32.1, 30.15],
    [21.25, 30.15], [21.25, 29.5], [21.4, 29.5], [21.4, 28.0], [16.02, 28.0], [16.02, 53.55], [18.05, 53.55], [18.05, 53.95],
    [3.6, 53.95], [3.6, 53.55], [5.1, 53.55], [5.1, 22.2], [3.15, 22.2], [3.15, 13.75], [4.0, 13.75], [4.0, 15.8], [19.12, 15.8],
    [19.12, -1.95], [17.8, -1.95]])));
  // light concrete slabs: the forecourt's way from the street to the door and along the east wing, the garden verandas
  m.ground.push({ cls: 'slab', poly: clockwise(Wp([[3.45, 15.8], [3.45, 9.6], [15.6, 9.6], [15.6, -4.5], [17.8, -4.5], [17.8, -1.95],
    [19.12, -1.95], [19.12, 15.8]])) });
  m.ground.push({ cls: 'slab', poly: clockwise(Wp(rect(30.25, -2.65, 35.0, 30.15))) });
  m.ground.push({ cls: 'slab', poly: clockwise(Wp([[16.02, 28.0], [21.25, 28.0], [21.25, 29.5], [20.6, 29.5], [20.6, 53.95], [16.02, 53.95]])) });
  // gravel: the forecourt's north part with the benches, round a square pit for its broad tree (the bake keeps no tree that
  // stands on a model's ground), the strip under the street-side overhang
  for (const r of [rect(3.65, -2.25, 15.6, 0.45), rect(3.65, 1.45, 15.6, 9.6), rect(3.65, 0.45, 7.72, 1.45), rect(8.72, 0.45, 15.6, 1.45)]) {
    m.ground.push({ cls: 'gravel', poly: clockwise(Wp(r)) });
  }
  m.ground.push({ cls: 'gravel', poly: clockwise(Wp(rect(3.0, 22.2, 5.1, 53.55))) });
  // the garden's sand pits and the swing's gravel bed (world points, read from the aerial photo)
  for (const poly of [
    [[-117.8, -447.0], [-115.6, -447.4], [-114.1, -445.2], [-114.6, -442.8], [-116.6, -442.5], [-117.9, -444.4]],
    [[-109.7, -440.9], [-108.4, -438.4], [-110, -435], [-111.9, -432.2], [-114.7, -432.5], [-115.3, -434.4], [-113.75, -437.5], [-111.9, -440.6]],
    [[-105, -437.5], [-102.8, -435.9], [-102.6, -431.9], [-104.4, -427.8], [-106.9, -426.9], [-110, -427.8], [-112.2, -430], [-110.9, -431.6],
      [-107.5, -433.4], [-106.6, -436.6]],
    [[-130.6, -404.7], [-125.3, -404.7], [-125.3, -394.4], [-130.6, -394.4]],
    [[-121.6, -396.6], [-119.7, -395], [-115.6, -394.7], [-114.1, -392.5], [-114.7, -389.1], [-117.5, -387.2], [-120, -385.9], [-124.4, -385.6],
      [-126.25, -387.5], [-125, -389.7], [-123.1, -391.9], [-122.5, -395]],
  ]) m.ground.push({ cls: 'gravel', poly: clockwise(poly) });
  // the forecourt's tree (single-tree survey at u 8.2, v 0.95): broad-leaved in the Commons photo of 2022
  m.trees.push({ at: W(8.22, 0.95), r: 1.5, kind: 'broadleaf' });
}

export default m;
