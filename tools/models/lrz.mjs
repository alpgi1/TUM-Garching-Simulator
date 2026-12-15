// lrz.mjs: the Leibniz Supercomputing Centre (Leibniz-Rechenzentrum, Herzog + Partner; first phase 2006, second 2011),
// modelled by hand. Form, sizes and sources: docs/buildings/lrz.md. Heights are world metres (470 m above sea level = 0).
//
// Separate volumes for separate uses, all turned about 8 degrees clockwise from the grid, parallel to the street: the twin
// computer cube under its stainless-steel mesh, the long institute building along the street (institute 1), the lecture
// and seminar wing at its east end, institute 2 and the visualisation centre north of the courtyard, the bridge from the
// cube to institute 1 and the head of the sunken passage. Each volume is laid out in a frame of its own: u along the street
// (about east), v across it (about south), in metres from the frame's centre.
import { Model, DEG } from './kit.mjs';

const m = new Model('lrz', { replaces: ['DEBY_LOD2_62016', 'DEBY_LOD2_14766678', 'DEBY_LOD2_41731355', 'DEBY_LOD2_108899874', 'DEBY_LOD2_5284426',
  'DEBY_LOD2_14766516', 'DEBY_LOD2_14766514'] });
const FOOT = 0.8;                                      // walls start below the ground (the courtyard lies at 4.2)

const frame = (cx, cz, deg) => {
  const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG), w = (u, v) => [cx + u * c - v * s, cz + u * s + v * c];
  return {
    deg, w, l: (x, z) => [(x - cx) * c + (z - cz) * s, -(x - cx) * s + (z - cz) * c],
    p: (u, y, v) => { const [x, z] = w(u, v); return [x, y, z]; },
    rect: (u0, v0, u1, v1) => [w(u0, v0), w(u1, v0), w(u1, v1), w(u0, v1)],      // clockwise on the map
    pts: list => list.map(([u, v]) => w(u, v)),
  };
};
const C = frame(-108.5, 163.5, 7.97), I = frame(-6.5, 193.6, 8.2), L = frame(56, 188, 8.2), N = frame(-1, 165, 8.2);

// a seeded random sequence, so that every bake draws the same facades
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** An upright quad from a to b (world [x, z]), seen from the outside of a clockwise outline; d moves it outwards, ua: u at a. */
function quad(a, b, y0, y1, mat, { ua = 0, d = 0, vb = 0 } = {}) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / len, nz = -(b[0] - a[0]) / len;
  const A = y => [a[0] + nx * d, y, a[1] + nz * d], B = y => [b[0] + nx * d, y, b[1] + nz * d];
  m.face([B(y0), A(y0), A(y1), B(y1)], mat, [[ua + len, y0 - vb], [ua, y0 - vb], [ua, y1 - vb], [ua + len, y1 - vb]]);
}
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** A rectangle minus another, as up to four rectangles [s0, s1, y0, y1]. */
function minus([s0, s1, y0, y1], [h0, h1, k0, k1]) {
  if (h0 >= s1 || h1 <= s0 || k0 >= y1 || k1 <= y0) return [[s0, s1, y0, y1]];
  const out = [], a = Math.max(s0, h0), b = Math.min(s1, h1);
  if (k0 > y0) out.push([s0, s1, y0, k0]);
  if (k1 < y1) out.push([s0, s1, k1, y1]);
  const lo = Math.max(y0, k0), hi = Math.min(y1, k1);
  if (a > s0) out.push([s0, a, lo, hi]);
  if (b < s1) out.push([b, s1, lo, hi]);
  return out;
}

// ---------------------------------------------------------------- the twin cube
// 67.9 x 36.8 m, 27.5 m high (top 33.0). The east cube (2006) and the west cube (2011) stand under one skin of
// stainless-steel mesh, joined by a recess lined with mirrors. Behind the mesh, large squares in several greys, about
// a tenth of a face wide and an eighth of its height; on every face of each cube a red square with a light "1" in the
// top left corner and one with a "0" in the top right corner, each one square wide and two high (photos 2006-2012, the
// 2012 north elevation). The mesh is see-through in reality: here it is an opaque face with the squares as its shades.
const CU = 33.95, CV = 18.4, JW = -2.0, JE = 1.5, JD = 0.8, CTOP = 33.0, CG = 5.48, ROWS = 8, FASCIA = 32.65;
const cubeRnd = rng(2006);
const GREYS = ['lrzMeshLight', 'lrzMesh', 'lrzMesh', 'lrzMeshDark'];          // every square its own coordinates from 0: joints on its edges

/** The strokes of a digit in a cell [s0, s1, y0, y1] on the line a -> b, light grey on the red square, 3 cm in front. */
function digit(a, b, len, ch, [s0, s1, y0, y1]) {
  const W = s1 - s0, H = y1 - y0, at = s => lerp2(a, b, s / len);
  const bar = (p0, p1, q0, q1) => quad(at(s0 + p0 * W), at(s0 + p1 * W), y0 + q0 * H, y0 + q1 * H, 'lrzMeshLight', { ua: s0 + p0 * W, d: 0.03 });
  // the cell runs from b's side to a's side as seen from outside: mirror the glyph so it reads the right way round
  const flip = (p0, p1) => [1 - p1, 1 - p0];
  m.thin(() => {
    if (ch === '1') {
      bar(...flip(0.44, 0.62), 0.1, 0.9);
      bar(...flip(0.3, 0.44), 0.8, 0.9);
    } else {
      bar(...flip(0.26, 0.4), 0.17, 0.83);
      bar(...flip(0.6, 0.74), 0.17, 0.83);
      bar(...flip(0.36, 0.64), 0.1, 0.18);
      bar(...flip(0.36, 0.64), 0.82, 0.9);
      for (const [p, q] of [[0.26, 0.17], [0.64, 0.1]]) bar(...flip(p, p + 0.1), q, q + 0.07);
      for (const [p, q] of [[0.26, 0.76], [0.64, 0.83]]) bar(...flip(p, p + 0.1), q, q + 0.07);
    }
  });
}

/** One face of a cube: squares of mesh in three greys, the two digit squares at the top, a light fascia; holes: [s0, s1, y0, y1]. */
function meshFace(A, B, cols, { holes = [] } = {}) {
  const a = C.w(...A), b = C.w(...B), len = Math.hypot(b[0] - a[0], b[1] - a[1]), cw = len / cols, rh = (FASCIA - CG) / ROWS;
  const at = s => lerp2(a, b, s / len);
  for (let j = 0; j < cols; j++) {
    for (let i = 0; i < ROWS; i++) {
      const s0 = j * cw, s1 = (j + 1) * cw, y1 = FASCIA - i * rh, y0 = i === ROWS - 1 ? FOOT : y1 - rh;
      // the column at a is on the right seen from outside: "0" there, "1" in the last column
      const red = i < 2 && (j === 0 || j === cols - 1);
      let mat = red ? 'lrzDigit' : GREYS[Math.floor(cubeRnd() * GREYS.length)];
      let pieces = [[s0, s1, y0, y1]];
      for (const h of holes) pieces = pieces.flatMap(p => minus(p, h));
      for (const [p0, p1, q0, q1] of pieces) quad(at(p0), at(p1), q0, q1, mat, { ua: p0 - s0, vb: y0 });
      if (red && i === 0) digit(a, b, len, j === 0 ? '0' : '1', [s0, s1, y1 - 2 * rh, y1]);
    }
  }
  quad(a, b, FASCIA, CTOP, 'whiteSteel');
  // the mesh panels' horizontal joints: light bars at every row
  m.thin(() => {
    for (let i = 1; i < ROWS; i++) {
      const y = FASCIA - i * rh;
      let pieces = [[0, len, y - 0.05, y + 0.05]];
      for (const h of holes) pieces = pieces.flatMap(p => minus(p, h));
      for (const [p0, p1, q0, q1] of pieces) quad(at(p0), at(p1), q0, q1, 'mensaAlu', { d: 0.03 });
    }
  });
  return { a, b, len, at };
}
{
  // north and south faces, broken by the joint; east and west faces whole
  meshFace([-CU, -CV], [JW, -CV], 9);
  meshFace([JE, -CV], [CU, -CV], 9);
  // the east face: the bridge comes in through a deep white portal near its south end
  const PORTAL = [CV + 10.6, CV + 15.6, 15.3, 20.6];
  const east = meshFace([CU, -CV], [CU, CV], 10, { holes: [PORTAL] });
  {
    const [s0, s1, y0, y1] = PORTAL, d = 1.2, p = east.at(s0), q = east.at(s1), n = [C.w(1, 0)[0] - C.w(0, 0)[0], C.w(1, 0)[1] - C.w(0, 0)[1]];
    const back = s => [east.at(s)[0] - n[0] * d, east.at(s)[1] - n[1] * d];
    quad(back(s0), back(s1), y0, y1, 'lrzMeshDark');
    quad(p, back(s0), y0, y1, 'whiteSteel'); quad(back(s1), q, y0, y1, 'whiteSteel');
    const P3 = ([x, z], y) => [x, y, z];
    m.face([P3(q, y1), P3(back(s1), y1), P3(back(s0), y1), P3(p, y1)], 'whiteSteel');
    m.face([P3(p, y0), P3(back(s0), y0), P3(back(s1), y0), P3(q, y0)], 'whiteSteel');
  }
  meshFace([CU, CV], [JE, CV], 9);
  meshFace([JW, CV], [-CU, CV], 9);
  meshFace([-CU, CV], [-CU, -CV], 10);
  // the joint: the cubes' ends turn in, the recess is lined with tall mirrors and a thin red line
  for (const sgn of [-1, 1]) {
    const v0 = sgn * CV, v1 = sgn * (CV - JD), pts = sgn < 0 ? [[JW, v0], [JW, v1], [JE, v1], [JE, v0]] : [[JE, v0], [JE, v1], [JW, v1], [JW, v0]];
    const [p, q, r, s] = pts.map(([u, v]) => C.w(u, v));
    quad(p, q, FOOT, CTOP, 'lrzMesh'); quad(r, s, FOOT, CTOP, 'lrzMesh');
    quad(q, r, FOOT, 33.45, 'miMirror');
    m.thin(() => { const c = lerp2(q, r, 0.5), e = lerp2(q, r, 0.5 + 0.05 / 3.5); quad(c, e, CG, 33.2, 'lrzDigit', { d: 0.02 }); });
  }
  m.foot.push(C.pts([[-CU, -CV], [JW, -CV], [JW, -CV + JD], [JE, -CV + JD], [JE, -CV], [CU, -CV], [CU, CV], [JE, CV], [JE, CV - JD], [JW, CV - JD], [JW, CV], [-CU, CV]]));
}

// the roof: a rim 4.6 m wide at the top of the facade, the plant deck 2.4 m lower inside it, mostly under a walkway
// grating; on it the dry coolers of the west cube (four in the north row, three in the south row), the fan housings and
// stacks of the east cube (laser 2022, aerial photo 2025). Since 2011 a white tubular frame on posts runs round the inner
// edge of the rim, 3 m above it (the rail of the facade access gondola).
{
  const IU = 29.4, IV = 13.76, DECK = 30.6, GRATE = 31.9;
  const outer = C.pts([[-CU, -CV], [JW, -CV], [JW, -CV + JD], [JE, -CV + JD], [JE, -CV], [CU, -CV], [CU, CV], [JE, CV], [JE, CV - JD], [JW, CV - JD], [JW, CV], [-CU, CV]]);
  const inner = C.rect(-IU, -IV, IU, IV);
  m.slab(outer, CTOP, 'whitePanel', { holes: [inner], along: C.deg * DEG });
  m.wall(inner, DECK, CTOP, 'greyPanel', { closed: true, back: true });
  m.slab(inner, DECK, 'gravel');
  m.slab(C.rect(-IU, -IV + 1.3, IU - 4.4, IV - 2.3), GRATE, 'chemistryGrille', { along: C.deg * DEG });
  // the joint's cap across the rim
  for (const sgn of [-1, 1]) m.block(C.rect(JW, sgn < 0 ? -CV : IV, JE, sgn < 0 ? -IV : CV), 32.9, 33.45, { side: 'greySteel', top: 'greySteel', bottom: 'greySteel' });
  const box = (u0, v0, u1, v1, y1, side = 'whiteSteel', top = side) => m.block(C.rect(u0, v0, u1, v1), GRATE - 0.05, y1, { side, top });
  // dry coolers: white housings, two dark fields of fans on top
  const cooler = (u0, v0, u1, v1) => {
    box(u0, v0, u1, v1, 35.8, 'whiteSteel');
    const h = (v1 - v0) / 2;
    m.slab(C.rect(u0 + 0.3, v0 + 0.3, u1 - 0.3, v0 + h - 0.45), 35.82, 'louvre', { along: C.deg * DEG });
    m.slab(C.rect(u0 + 0.3, v0 + h + 0.45, u1 - 0.3, v1 - 0.3), 35.82, 'louvre', { along: C.deg * DEG });
  };
  for (const [u0, u1] of [[-26.9, -21.1], [-20.1, -14.3], [-13.3, -7.4], [-6.6, -0.8]]) cooler(u0, -11.8, u1, -5.6);
  for (const [u0, u1] of [[-20.1, -14.3], [-13.3, -7.4], [-6.3, -0.5]]) cooler(u0, 5.0, u1, 10.9);
  // smaller units: two square ones in the south-west, two long white boxes in the middle, housings by the joint
  box(-27.3, 4.6, -24.8, 8.8, 34.8); box(-24.3, 4.6, -21.8, 8.8, 34.8);
  box(-15.8, -2.8, -8.0, -1.3, 34.4); box(-19.3, 0.7, -12.0, 2.1, 34.4);
  box(1.3, -11.6, 4.3, -5.3, 36.4, 'greyPanel', 'louvre'); box(1.5, 4.2, 4.6, 10.2, 35.0, 'greyPanel', 'louvre');
  // the east cube: fan housings with round stacks
  const stacks = (u0, v0, u1, v1, n, y = 34.3) => {
    box(u0, v0, u1, v1, y, 'greySteel', 'greySteel');
    m.thin(() => { for (let k = 0; k < n; k++) { const v = v0 + (v1 - v0) * (k + 0.5) / n, [x, z] = C.w((u0 + u1) / 2, v); m.tube([x, y - 0.1, z], [x, y + 0.8, z], Math.min(0.95, (u1 - u0) / 2 - 0.1), 'whiteSteel', 12, { caps: true }); } });
  };
  stacks(10.4, -11.6, 13.0, -2.8, 3); stacks(14.4, -9.6, 17.1, -4.4, 2);
  stacks(13.4, 4.4, 15.8, 9.8, 2); stacks(17.4, 4.4, 19.6, 9.8, 2); stacks(21.4, 4.4, 23.8, 9.8, 2);
  box(6.0, -1.5, 9.5, 2.5, 33.6, 'greyPanel', 'greySteel');
  // the white frame round the inner edge of the rim: two rails 1.4 m apart at 36.0 on posts every 6 m, cross bars
  m.thin(() => {
    const ring = (o) => C.rect(-IU - o, -IV - o, IU + o, IV + o), r0 = ring(0.7), r1 = ring(-0.7), Y = 36.0;
    for (const r of [r0, r1]) for (let i = 0; i < 4; i++) { const p = r[i], q = r[(i + 1) % 4]; m.beam([p[0], Y, p[1]], [q[0], Y, q[1]], 0.16, 0.16, 'whiteSteel'); }
    for (let i = 0; i < 4; i++) {
      const p0 = r0[i], q0 = r0[(i + 1) % 4], p1 = r1[i], q1 = r1[(i + 1) % 4], len = Math.hypot(q0[0] - p0[0], q0[1] - p0[1]), n = Math.round(len / 3);
      for (let k = 0; k < n; k++) {
        const t = k / n, a = lerp2(p0, q0, t), b = lerp2(p1, q1, t);
        m.beam([a[0], Y, a[1]], [b[0], Y, b[1]], 0.1, 0.1, 'whiteSteel');
        if (k % 2 === 0) { m.tube([a[0], CTOP, a[1]], [a[0], Y, a[1]], 0.1, 'whiteSteel', 6); m.tube([a[0], CTOP, a[1]], [lerp2(p0, q0, (k + 1) / n)[0], Y, lerp2(p0, q0, (k + 1) / n)[1]], 0.05, 'whiteSteel', 5); }
      }
    }
    // lightning rods along the outer edge
    for (let i = 0; i < 4; i++) {
      const r = C.rect(-CU + 0.3, -CV + 0.3, CU - 0.3, CV - 0.3), p = r[i], q = r[(i + 1) % 4], len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(len / 8);
      for (let k = 0; k < n; k++) { const a = lerp2(p, q, k / n); m.tube([a[0], CTOP, a[1]], [a[0], 37.7, a[1]], 0.025, 'greySteel', 4); }
    }
  });
}

// ---------------------------------------------------------------- the bridge from the cube to institute 1
// A glazed steel truss on the fourth storey, 2.6 m wide, 3.1 m deep (16.4 to 19.55), light grey frame (Haver & Boecker
// photos, laser).
{
  const v0 = -4.4, v1 = -1.8, uE = -57.5, cubeFace = (() => { const [x, z] = I.w(-60, (v0 + v1) / 2), [u] = C.l(x, z); return -60 - (u - CU) - 1.0; })();
  const u0 = cubeFace, y0 = 16.4, y1 = 19.55;
  m.thin(() => {
    m.block(I.rect(u0, v0, uE, v1), y0, y0 + 0.45, { side: 'greySteel', top: 'greySteel', bottom: 'greySteel' });
    m.block(I.rect(u0, v0, uE, v1), y1 - 0.3, y1, { side: 'whiteSteel', top: 'greySteel', bottom: 'greySteel' });
    for (const v of [v0, v1]) {
      const a = I.w(u0, v), b = I.w(uE, v);
      if (v === v0) quad(a, b, y0 + 0.45, y1 - 0.3, 'glassWhite', { d: -0.1 }); else quad(b, a, y0 + 0.45, y1 - 0.3, 'glassWhite', { d: -0.1 });
      // the truss in front of the glass: chords and V diagonals
      const n = 5, P = (t, y) => { const q = lerp2(a, b, t); return [q[0], y, q[1]]; };
      for (let k = 0; k < n; k++) {
        m.beam(P(k / n, y0 + 0.4), P((k + 0.5) / n, y1 - 0.25), 0.12, 0.12, 'whiteSteel');
        m.beam(P((k + 0.5) / n, y1 - 0.25), P((k + 1) / n, y0 + 0.4), 0.12, 0.12, 'whiteSteel');
      }
    }
  });
}

// ---------------------------------------------------------------- institute 1: four storeys along the street
// The north half (offices facing the green) runs 12 m further west than the south half (service rooms facing the street);
// at the east end the south half runs 6.2 m further east as a red rendered block. Roof 19.85 behind a parapet to 20.25.
// South: a glazed wall behind an outer sunshade facade 1.1 m in front of it: grating shelves at 8.75, 11.95, 15.15 and
// 18.35 (laser), each carrying a band of grey perforated louvres 2 m high with a thin red edge at its foot, the glazed
// ground floor under the lowest; white posts at the ends (photos 2006 and 2012). North: a grid of windows in grey frames,
// many with orange-brown blinds, above a light well with a clipped hedge on its edge (photo 2012, laser).
const ROOF1 = 19.85, TOP1 = 20.25, SHELVES = [8.75, 11.95, 15.15, 18.35];
const NW1 = -57.5, NE1 = 51.25, SW1 = -45.5, SE1 = 57.47, NV = -5.87, MV = 1.3, SV = 6.06, SUN = 7.17;
{
  const ring = I.pts([[NW1, NV], [NE1, NV], [NE1, MV], [SE1, MV], [SE1, SV], [SW1, SV], [SW1, MV], [NW1, MV]]);
  m.foot.push(ring);
  // north: storey bands of windows, two panes to a bay of 2.6 m, about a third of the bays behind orange blinds
  const rnd = rng(41), bands = [[5.75, 8.5], [8.95, 11.7], [12.15, 14.9], [15.35, 19.3]], openings = [];
  const north = NE1 - NW1, BAY = 2.6, n = Math.floor((north - 1.2) / BAY), off = (north - n * BAY) / 2;
  bands.forEach(([y0, y1], r) => {
    for (let k = 0; k < n; k++) {
      const blind = r < 3 && rnd() < 0.35;
      openings.push({ s0: off + k * BAY + 0.06, s1: off + (k + 1) * BAY - 0.06, y0, y1, depth: 0.14, mat: blind ? 'lrzTimber' : 'ribbon', side: 'greySteel' });
    }
  });
  m.wall([ring[0], ring[1]], FOOT, 5.6, 'concrete');
  m.wall([ring[0], ring[1]], 5.6, TOP1, 'greySteel', { openings, v0: 5.55 });
  // the east end of the north half: the entrance hall's translucent glass, four storeys, clear glass beside the stair
  const hall = [ring[1], ring[2]], hl = MV - NV;
  m.wall(hall, FOOT, TOP1, 'greySteel', { v0: 5.55, openings: [
    { s0: 0.25, s1: hl - 2.75, y0: 10.15, y1: 19.6, depth: 0.12, mat: 'lrzTranslucent', side: 'greySteel' },
    { s0: 0.25, s1: hl - 2.75, y0: 6.4, y1: 9.95, depth: 0.4, mat: 'glassDoor', side: 'greySteel' },
    { s0: hl - 2.6, s1: hl - 0.15, y0: 6.4, y1: 19.6, depth: 0.12, mat: 'lrzGlass', side: 'greySteel' }] });
  // the red block: rendered on the east, its north side glazed (a stair), a light plinth
  m.wall([ring[2], ring[3]], FOOT, TOP1, 'greySteel', { v0: 5.55, openings: [{ s0: 0.2, s1: SE1 - NE1 - 0.2, y0: 6.6, y1: 19.6, depth: 0.12, mat: 'lrzGlass', side: 'greySteel' }] });
  m.wall([ring[3], ring[4]], 6.9, TOP1, 'lrzRed');
  m.wall([ring[3], ring[4]], FOOT, 6.9, 'concrete');
  // south: glazed wall behind the sunshade
  m.wall([ring[4], ring[5]], FOOT, TOP1, 'ribbon', { v0: 5.55 });
  // the west part of the north half: windows to the south, a closed end towards the cube with the bridge's door
  m.wall([ring[5], ring[6]], FOOT, TOP1, 'ribLight');
  m.wall([ring[6], ring[7]], FOOT, TOP1, 'greySteel', { v0: 5.55, openings: bands.map(([y0, y1]) => ({ s0: 0.6, s1: SW1 - NW1 - 0.6, y0, y1, depth: 0.14, mat: 'ribbon', side: 'greySteel' })) });
  m.wall([ring[7], ring[0]], FOOT, TOP1, 'ribLight', { openings: [{ s0: MV + 1.8, s1: MV + 4.4, y0: 16.4, y1: 19.55, depth: 0.3, mat: 'glassDoor', side: 'greySteel' }] });
  m.roof(ring, ROOF1, TOP1 - ROOF1, { top: 'mensaRoof', wall: 'greySteel', cap: 'greySteel', t: 0.3 });
  // plant on the roof: stair exits and housings (aerial photo)
  for (const [u0, v0, u1, v1, y] of [[-50.5, -3.2, -46.6, 0.8, 21.4], [-42.6, -2.8, -38.6, 0.9, 21.3], [43.5, 2.3, 47.6, 5.2, 21.1], [-4.2, 3.9, -3.0, 5.0, 20.6]]) m.block(I.rect(u0, v0, u1, v1), ROOF1 - 0.1, y, { side: 'whiteSteel', top: 'greySteel' });
  // the sunshade: shelves of grating on brackets, louvre bands with a red foot, white posts at the ends
  m.thin(() => {
    const front = (u0, u1, y0, y1, mat, out) => m.block(I.rect(u0, SV, u1, SV + out), y0, y1, { side: mat, top: mat, bottom: mat });
    for (const y of SHELVES) {
      m.slab(I.rect(SW1, SV, SE1, SUN), y, 'chemistryGrille', { along: I.deg * DEG });
      m.slab(I.rect(SW1, SV, SE1, SUN), y - 0.08, 'greySteel', { down: true });
      m.block(I.rect(SW1, SUN - 0.12, SE1, SUN), y - 0.01, y + 0.04, { side: 'miRed', top: 'miRed', bottom: 'miRed' });
      const top = y === 18.35 ? TOP1 : y + 2.0;
      m.block(I.rect(SW1, SUN - 0.1, SE1, SUN - 0.04), y + 0.05, top, { side: 'lrzLouvre', top: 'greySteel', bottom: 'greySteel' });
      for (let u = SW1 + 0.2; u < SE1; u += 6.5) m.block(I.rect(u, SV, u + 0.08, SUN - 0.1), y - 0.35, y, { side: 'greySteel', top: 'greySteel' });
    }
    for (const u of [SW1 + 0.05, SE1 - 0.15]) front(u, u + 0.1, 5.5, TOP1 + 0.1, 'whiteSteel', SUN - SV + 0.05);
  });
  // the north side: the light well's edge and its clipped hedge (the well itself is not cut into the ground)
  for (const [u0, u1] of [[-62.5, 28.3], [33.6, 43.0]]) m.block(I.rect(u0, -9.05, u1, -7.95), 3.0, 5.55, { side: 'lrzHedge', top: 'lrzHedge' });
  m.block(I.rect(-62.5, -7.95, -58.6, NV), 3.0, 5.55, { side: 'lrzHedge', top: 'lrzHedge' });
  for (const [u0, u1] of [[-58.6, 28.3], [33.6, 43.0]]) m.block(I.rect(u0, -7.95, u1, -7.75), 3.0, 4.6, { side: 'concrete', top: 'concrete' });
}

// ---------------------------------------------------------------- the canopy over the main entrance
// A dark steel slab at 10.0 hung on two rods over the doors of the entrance hall, between the bar and the red block
// (night photo, laser).
m.thin(() => {
  const r = I.rect(NE1, -5.25, 55.6, -0.45);
  m.block(r, 9.7, 10.0, { side: 'darkSteel', top: 'darkSteel', bottom: 'darkSteel' });
  for (const v of [-4.9, -0.8]) m.tube(I.p(55.3, 10.0, v), I.p(NE1, 13.4, v), 0.03, 'greySteel', 5);
});

// ---------------------------------------------------------------- the lecture and seminar wing
// The lecture halls (roof 17.35 behind a parapet to 17.5): red render on the east with one joint, silver standing seam
// elsewhere. In front of them to the south the seminar bar, four storeys to 21.6: silver standing seam, a band of dark
// horizontal louvres over its lower part on the south, its east end a stair tower glazed in teal to the north and east
// under a band of louvres at the top, silver to the south like the bar (photos 2006). The forecourt in the east, with a concrete wall and light benches along the bar's sunken strip.
{
  const halls = L.rect(-16.75, -8.29, 12.75, 0.8);
  m.wall([halls[0], halls[1]], FOOT, 17.5, 'ribLight');
  m.wall([halls[1], halls[2]], FOOT, 17.5, 'lrzRed');
  m.thin(() => { const c = lerp2(halls[1], halls[2], 0.5), e = lerp2(halls[1], halls[2], 0.5 + 0.03 / 9.1); quad(c, e, 5.0, 17.3, 'darkSteel', { d: 0.01 }); });
  m.wall([halls[3], halls[0]], FOOT, 17.5, 'ribLight');
  m.wall([halls[2], halls[3]], FOOT, 17.5, 'ribLight');
  m.roof(halls, 17.35, 0.15, { top: 'mensaRoof', wall: 'ribLight', cap: 'whiteSteel', t: 0.3 });
  for (const [u0, v0, u1, v1] of [[-14.8, -6.6, -9.2, -2.9], [-8.6, -6.6, -3.4, -2.9]]) m.slab(L.rect(u0, v0, u1, v1), 17.45, 'solar', { along: L.deg * DEG });
  m.foot.push(halls);
  // the bar, thickened to the north where it meets the halls
  const bar = L.pts([[-18.75, 2.87], [-14.5, 2.87], [-14.5, 0.8], [10.4, 0.8], [10.4, 2.87], [16.1, 2.87], [16.1, 7.25], [-18.75, 7.25]]);
  m.wall(bar, FOOT, 21.6, 'ribLight', { closed: true });
  const tower = L.rect(16.1, 2.87, 20.25, 7.25);
  m.wall(tower.slice(0, 3), FOOT, 20.1, 'lrzGlass', { v0: 4.9 });
  m.wall(tower.slice(0, 3), 20.1, 21.6, 'lrzLouvre', { v0: 20.1 });
  m.wall(tower.slice(2), FOOT, 21.6, 'ribLight');
  m.thin(() => {
    for (const [u, v] of [[16.1, 2.87], [20.25, 2.87], [20.25, 7.25]]) m.beam(L.p(u, FOOT, v), L.p(u, 21.65, v), 0.12, 0.12, 'mensaAlu', { ends: false });
  });
  m.roof(bar, 21.15, 0.45, { top: 'mensaRoof', wall: 'ribLight', cap: 'greySteel', t: 0.3 });
  m.slab(tower, 21.55, 'greySteel');
  m.foot.push(bar, tower);
  for (const [u0, v0, u1, v1, y] of [[2.6, 3.5, 5.6, 6.3, 21.95], [8.2, 4.6, 9.5, 5.8, 21.6]]) m.block(L.rect(u0, v0, u1, v1), 21.0, y, { side: 'whiteSteel', top: 'greySteel' });
  // the screen of dark louvres in front of the bar's south face, and the cover of the narrow well between the bar and
  // institute 1 (laser 16.4)
  m.thin(() => {
    m.block(L.rect(-9.8, 7.25, 12.6, 7.85), 6.0, 17.25, { side: 'lrzLouvre', top: 'greySteel', bottom: 'greySteel' });
    m.block(L.rect(-14.2, 7.25, -9.8, 8.45), 16.1, 16.4, { side: 'greySteel', top: 'greySteel', bottom: 'greySteel' });
  });
  // two concrete walls (top 7.4) along the sunken strip at the bar's foot; on the first one benches of timber lit from
  // below, the forecourt falling a metre to the east (night photo, laser)
  m.block(L.rect(-9.75, 8.8, 19.6, 9.1), FOOT, 7.4, { side: 'concrete', top: 'concrete' });
  m.block(L.rect(-4.5, 10.85, 20.4, 11.15), FOOT, 7.4, { side: 'concrete', top: 'concrete' });
  m.thin(() => {
    for (let k = 0; k < 9; k++) {
      const u = -6.0 + k * 2.6, y = 6.25 - 0.04 * (u + 0.9) + 0.45;
      m.block(L.rect(u, 9.1, u + 1.8, 9.55), y - 0.1, y, { side: 'lrzTimber', top: 'lrzTimber', bottom: 'lit' });
    }
  });
}

// ---------------------------------------------------------------- institute 2 and the visualisation centre (2011)
// Institute 2: three storeys under a green roof (15.6), the north-west corner cut back, a notch between it and the
// visualisation centre open to the south. Its south face: storeys of glass with fine timber louvres in the double panes,
// grating shelves at the floors, round white columns (photo 2012). The visualisation centre (V2C): a closed block to 17.05
// clad in light precast concrete whose relief repeats the cube's mesh (photo 2012).
{
  const V0 = 19.07, ring = N.pts([[-25.0, -8.02], [V0, -8.02], [V0, -0.6], [12.53, -0.6], [12.53, 4.87], [-31.0, 4.87], [-31.0, -2.48], [-25.0, -2.48]]);
  const v2c = N.rect(V0, -8.03, 31.8, 6.84);
  const rows = [[5.6, 8.3], [9.2, 11.9], [12.8, 15.0]];
  // the south face: storeys of glass (the lower ones half timber louvres), shelves at the floors
  const south = 12.53 + 31.0, sOpen = rows.map(([y0, y1]) => ({ s0: 0.3, s1: south - 0.3, y0, y1, depth: 0.15, mat: 'ribbon', side: 'greySteel' }));
  m.wall([ring[4], ring[5]], FOOT, 16.0, 'greySteel', { openings: sOpen, v0: 5.0 });
  m.thin(() => {
    for (const [y0] of rows) {
      m.slab(N.rect(-31.0, 4.87, 12.53, 5.85), y0 - 0.35, 'chemistryGrille', { along: N.deg * DEG });
      m.slab(N.rect(-31.0, 4.87, 12.53, 5.85), y0 - 0.43, 'greySteel', { down: true });
      // timber louvres in the lower half of each storey's glass
      quad(N.w(12.53 - 0.3, 4.87), N.w(-31.0 + 0.3, 4.87), y0 + 0.05, y0 + 1.05, 'lrzTimber', { d: -0.12 });
    }
    for (let u = -30.4; u < 12.5; u += 3.9) { const [x, z] = N.w(u, 5.7); m.column(x, z, 0.09, 4.2, 15.6, 'whiteSteel', 8); }
  });
  for (const k of [0, 2, 3, 5, 6, 7]) {
    const seg = [ring[k], ring[(k + 1) % 8]], len = Math.hypot(seg[1][0] - seg[0][0], seg[1][1] - seg[0][1]);
    m.wall(seg, FOOT, 16.0, 'greySteel', { v0: 5.0, openings: len > 3 ? rows.map(([y0, y1]) => ({ s0: 0.4, s1: len - 0.4, y0, y1, depth: 0.15, mat: 'ribbon', side: 'greySteel' })) : [] });
  }
  m.roof(ring, 15.6, 0.4, { top: 'sedum', wall: 'greySteel', cap: 'greySteel', t: 0.35 });
  m.block(N.rect(9.4, -6.6, 12.2, -3.4), 15.5, 17.0, { side: 'whiteSteel', top: 'greySteel' });
  m.foot.push(ring);
  // V2C
  m.wall(v2c, FOOT, 17.05, 'lrzRelief', { closed: true });
  m.roof(v2c, 16.4, 0.65, { top: 'mensaRoof', wall: 'lrzRelief', cap: 'lrzRelief', t: 0.5 });
  m.foot.push(v2c);
  // the head of the sunken passage to institute 1
  const head = N.rect(27.12, 15.69, 32.08, 21.43);
  m.wall(head, FOOT, 6.4, 'concrete', { closed: true, openings: [{ s0: 1.0, s1: 3.96, y0: 4.35, y1: 6.25, depth: 0.2, mat: 'glassDoor', side: 'greySteel' }] });
  m.roof(head, 6.25, 0.15, { top: 'gravel', wall: 'concrete', cap: 'greySteel', t: 0.25 });
  m.foot.push(head);
}

// the paved forecourt in front of the entrance, round the red block's north side and between the two walls (aerial photo)
m.ground.push({ cls: 'paving', poly: L.pts([[-9.8, 9.1], [20.4, 9.1], [20.4, 24.0], [-3.6, 24.0], [-3.6, 15.75], [-9.8, 15.75]]) });

// ---------------------------------------------------------------- the bicycle shelter
// A glass roof at 8.3 on light steel posts, south of the west end of institute 1 (laser, aerial photo).
m.thin(() => {
  const r = I.rect(-59.6, 10.8, -39.9, 13.8);
  m.slab(r, 8.3, 'glassWhite', { along: I.deg * DEG });
  m.slab(r, 8.2, 'glassWhite', { down: true });
  for (let u = -59.2; u < -39.9; u += 3.9) for (const v of [11.0, 13.6]) m.tube(I.p(u, 5.0, v), I.p(u, 8.2, v), 0.05, 'greySteel', 6);
});

export default m;
