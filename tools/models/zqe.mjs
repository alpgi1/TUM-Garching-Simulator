// zqe.mjs: the Center for Quantum Engineering (ZQE), Am Coulombwall (opened in October 2026), modelled by hand. Form,
// sizes and sources: docs/buildings/zqe.md. Heights are world metres (470 m above sea level = 0).
//
// A four-storey block round a small court, all four faces alike: a glass ground floor in light frames, then three bands
// of dark grey grooved metal panels with a ribbon of windows between each two; at two opposite corners of every face the
// windows of one floor reach down into the band below. On the roof a light membrane behind a white coping and a railing,
// a plant storey in the north with solar panels on top, the south plant behind light screens between two boxes, dry
// coolers on the wings and a field of solar panels along the south edge. East of it the paved way to the entrance with a
// grating along the front, and the bicycle shelter.
//
// The terrain still holds the building's construction pit: `pit` (the second model here) lays the finished ground over it.
import { Model, offset } from './kit.mjs';

const m = new Model('zqe', { replaces: ['DEBY_LOD2_108698305', 'DEBY_LOD2_108698317'] });

// the plan's own frame: u along the north and south faces (east, turned 8.03 degrees south), v across (south), from the
// north-west corner (LoD2 footprint, laser and aerial photo)
const A = 8.03 * Math.PI / 180, O = [676.3, -695.0], E = [Math.cos(A), Math.sin(A)], S = [-Math.sin(A), Math.cos(A)];
const W = (u, v) => [O[0] + u * E[0] + v * S[0], O[1] + u * E[1] + v * S[1]], Wp = r => r.map(p => W(...p));
const at = (u, v, y) => { const p = W(u, v); return [p[0], y, p[1]]; };
const rect = (u0, v0, u1, v1) => Wp([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);       // clockwise on the map

const L = 32.22, D = 47.26;                                // the block: u 0-L, v 0-D
const CT = { u0: 8.1, u1: 24.1, v0: 18.9, v1: 28.9 };      // the court
const FOOT = -1.75;                                        // walls start below the pit's floor
const G = 4.25, GF = 7.18, TOP = 18.5, ROOF = 18.0;        // ground floor, the head of its glass, coping, roof
const RIBBON = [[9.62, 11.62, 8.74], [14.06, 16.06, 13.18]];   // window ribbons, first and second floor: sill, head, tall sill
const MOD = 1.2, TALL = 6 * MOD;                           // panes and panel joints; the tall windows: six panes from a corner

// ---------------------------------------------------------------- the ground over the construction pit
// The terrain (DGM1 and the laser of 2022) still holds the pit, down to 1.4 m (5.6 m below the ground floor), and the
// bake is not changed here. This model lays the finished ground over it on the drawn terrain's own 4 m nodes, split along
// the same diagonals: nodes next to the building at its floor level, nodes in the pit further out filled smoothly up to
// the ground round about (a Laplace fill), the others at the terrain's height; all 2 cm above the terrain, with a steep
// edge down into it where the two meet. The paved ways and the forecourt are cut out of it and laid in the same surface.
// Where it lies less than 1.5 m above the terrain it has an underside 2 cm below: a walker set down on the old ground
// there (freeSpot goes by the terrain) meets a floor slab above the feet and steps up onto it, instead of standing inside
// the ground. Drop it once the bake fills the pit.
const PIT = {
  x0: 660, z0: -708, s: 4, nx: 18, nz: 19, lift: 0.02,
  // heights in cm, rows from north to south, x from 660 to 728
  h: `
  235 255 275 280 270 280 305 325 410 540 575 540 425 420 425 425 430 440
  270 270 275 275 275 275 330 450 585 655 685 700 610 465 415 430 430 430
  275 275 280 314 342 355 381 419 422 400 420 500 580 620 420 425 430 425
  285 295 321 360 422 422 422 422 420 416 420 422 422 485 405 430 425 425
  310 320 350 383 422 422 422 422 422 422 422 422 422 422 410 425 425 425
  325 365 377 401 422 422 422 422 422 422 422 422 422 420 420 425 425 425
  375 370 391 422 422 422 422 422 422 422 422 422 422 416 420 420 425 425
  375 370 396 422 422 422 422 422 422 422 422 422 422 403 370 395 480 430
  380 380 401 422 422 422 422 422 422 422 422 422 422 405 385 410 420 425
  385 390 405 422 422 422 422 422 422 422 422 422 422 410 390 420 490 425
  380 395 408 422 422 422 422 422 422 422 422 422 422 422 450 450 430 420
  390 400 412 422 422 422 422 422 422 422 422 422 410 410 430 435 420 420
  400 406 415 422 422 422 422 422 422 422 422 422 425 425 425 425 425 420
  400 407 422 422 422 422 422 422 422 422 422 422 420 415 405 415 420 425
  365 400 422 422 422 422 422 422 422 422 422 422 420 410 410 420 425 425
  395 405 422 422 422 422 422 422 422 422 422 422 410 415 425 420 420 425
  415 420 405 390 410 422 422 422 422 422 422 422 415 425 425 425 425 415
  420 415 415 410 405 405 415 420 410 410 410 420 420 420 425 420 415 415
  430 430 425 415 410 410 415 425 425 425 425 415 420 420 415 410 405 405`,
  // the drawn terrain at the nodes (4 m quads of the 2 m DGM grid), in cm
  t: `
   235  255  275  280  270  280  305  325  410  540  575  540  425  420  425  425  430  440
   270  270  275  275  275  275  330  450  585  655  685  700  610  465  415  430  430  430
   275  275  280  240  270  325  325  360  380  400  420  500  580  620  420  425  430  425
   285  295  295 -120 -145 -145 -145 -140  -40  120  240  340  380  485  405  430  425  425
   310  320  300 -135 -145 -140 -140 -145 -155 -155 -155 -145  115  360  410  425  425  425
   325  365  330 -145 -145 -140 -140 -140 -150 -150 -150 -150 -145  145  420  425  425  425
   375  370  320 -145 -135 -140 -140 -140 -145 -150 -145 -145 -145 -140  420  420  425  425
   375  370  235 -145    0   45   15 -115 -145 -140 -145 -145 -140 -135  370  395  480  430
   380  380  160  -60    0   35   50 -115 -140 -140 -145 -140 -140 -120  385  410  420  425
   385  390  125   15   15  -35  -95 -135 -140 -140 -145 -135 -140   55  390  420  490  425
   380  380   50   40   35  -30  -80 -140 -135 -135 -135 -135   55  350  450  450  430  420
   390  375  100   95   80   25   95 -110 -135 -135 -140 -130  410  410  430  435  420  420
   400  345  175  165   80  -75 -135 -140 -130 -130 -135 -115  425  425  425  425  425  420
   400  345  255  235   65 -140 -150 -140 -130 -130 -130   85  420  415  405  415  420  425
   365  380  325  310   70 -150 -150 -150 -145 -135 -130  115  420  410  410  420  425  425
   395  405  375  365   45 -165 -160 -155 -150 -145 -130  325  410  415  425  420  420  425
   415  420  405  390  375  370  360  320  115   40 -100  390  415  425  425  425  425  415
   420  415  415  410  405  405  415  420  410  410  410  420  420  420  425  420  415  415
   430  430  425  415  410  410  415  425  425  425  425  415  420  420  415  410  405  405`,
  // 0: the terrain's own height, 1: filled, 2: next to the building
  f: `
  000000000000000000 000000000000000000 000111111000000000 001122221111100000 001122222222210000 001122222222210000
  001222222222210000 001222222222210000 001222222222210000 001222222222210000 011222222222210000 011222222222000000
  011222222222000000 012222222222000000 012222222222000000 002222222222000000 000012222222000000 000000000000000000
  000000000000000000`,
};
const PH = PIT.h.trim().split(/\s+/).map(v => v / 100), PT = PIT.t.trim().split(/\s+/).map(v => v / 100), PF = PIT.f.replace(/\s+/g, '');
const nodeY = (i, j) => PH[j * PIT.nx + i] + PIT.lift;

/** A value given at the nodes, at (x, z) on the terrain's triangles; null outside the grid. */
function lerp(at, x, z) {
  const fi = (x - PIT.x0) / PIT.s, fj = (z - PIT.z0) / PIT.s, i = Math.floor(fi), j = Math.floor(fj), a = fi - i, b = fj - j;
  if (i < 0 || j < 0 || i + 1 >= PIT.nx || j + 1 >= PIT.nz) return null;
  const H = (p, q) => at(i + p, j + q);
  return a + b <= 1 ? H(0, 0) + (H(1, 0) - H(0, 0)) * a + (H(0, 1) - H(0, 0)) * b : H(1, 1) + (H(0, 1) - H(1, 1)) * (1 - a) + (H(1, 0) - H(1, 1)) * (1 - b);
}
/** The height of the finished ground at (x, z): the pit's fill where it lies, else the drawn terrain. */
export const groundAt = (x, z) => lerp(nodeY, x, z) ?? G;
/** The drawn terrain, and how far the finished ground lies above it. */
const terrainAt = (x, z) => lerp((i, j) => PT[j * PIT.nx + i], x, z);
const gapAt = (x, z) => groundAt(x, z) - (terrainAt(x, z) ?? G);

/** A face whose normal is turned towards `want` (a world direction). */
function faceOn(model, pts, mat, uvs, want, nrms) {
  const a = pts[0], b = pts[1], c = pts[2], n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
  if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) model.face(pts.slice().reverse(), mat, uvs && uvs.slice().reverse(), nrms && nrms.slice().reverse());
  else model.face(pts, mat, uvs, nrms);
}
const face = (pts, mat, uvs, want) => faceOn(m, pts, mat, uvs, want);

/** A straight wall from a to b (frame points), its outside on the left: P(s, y, d) is s along, at y, d behind the face. */
function frame(a, b) {
  const pa = W(...a), pb = W(...b), len = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]), t = [(pb[0] - pa[0]) / len, (pb[1] - pa[1]) / len], n = [t[1], -t[0]];
  return { pa, pb, len, t, n, P: (s, y, d = 0) => [pa[0] + t[0] * s - n[0] * d, y, pa[1] + t[1] * s - n[1] * d] };
}

/** A flat plate on such a wall from s0 to s1 and y0 to y1, d behind its face (negative: in front), facing out. */
function plate(f, s0, s1, y0, y1, d, mat) {
  m.face([f.P(s1, y0, d), f.P(s0, y0, d), f.P(s0, y1, d), f.P(s1, y1, d)], mat, [[s1 - s0, 0], [0, 0], [0, y1 - y0], [s1 - s0, y1 - y0]]);
}

// ---------------------------------------------------------------- the faces
/**
 * One face from a to b: the ground floor's glass set back 30 cm in bays of 3.6 m with a mullion 2.4 m into each (the
 * south elevation), the two window ribbons in 1.2 m panes set back 20 cm, mg from the corners, the panel joints on the
 * mullions. tall: for each ribbon null, 'start' or 'end', the corner where its windows reach down into the band below.
 * doors: [{ s0, s1, mat }] in the ground floor, a fixed light above each.
 */
function facade(a, b, mg, { tall = [null, null], doors = [], y0 = FOOT } = {}) {
  const f = frame(a, b), s0 = mg, s1 = f.len - mg, open = [], bays = [];
  let s = s0;
  for (const d of doors) {
    bays.push([s, d.s0]);
    open.push({ s0: d.s0, s1: d.s1, y0: G, y1: G + 2.55, depth: 0.3, mat: d.mat, side: 'darkSteel' });
    open.push({ s0: d.s0, s1: d.s1, y0: G + 2.65, y1: GF, depth: 0.3, mat: 'zqeGlassGF', side: 'darkSteel' });
    s = d.s1;
  }
  bays.push([s, s1]);
  for (const [b0, b1] of bays) {
    open.push({ s0: b0, s1: b1, y0: G, y1: GF, depth: 0.3, mat: 'zqeGlassGF', side: 'darkSteel', sill: 'greySteel' });
    for (let x = b0 + 2.4; x < b1 - 0.2; x += 3.6) plate(f, x - 0.035, x + 0.035, G, GF, 0.28, 'greySteel');
  }
  RIBBON.forEach(([sill, head, low], k) => {
    const w = { y1: head, depth: 0.2, side: 'darkSteel', sill: 'greySteel' };
    if (tall[k] === 'start') open.push({ ...w, s0, s1: s0 + TALL, y0: low, mat: 'zqeWindowTall' }, { ...w, s0: s0 + TALL, s1, y0: sill, mat: 'zqeWindow' });
    else if (tall[k] === 'end') open.push({ ...w, s0, s1: s1 - TALL, y0: sill, mat: 'zqeWindow' }, { ...w, s0: s1 - TALL, s1, y0: low, mat: 'zqeWindowTall' });
    else open.push({ ...w, s0, s1, y0: sill, mat: 'zqeWindow' });
  });
  m.wall([f.pa, f.pb], y0, TOP, 'zqePanel', { openings: open, u0: -mg });
}

// outside, clockwise from the north-west corner; the tall windows wrap round the corners: first floor at the north-east and
// the south-west, second floor at the south-east and the north-west (the south elevation shows its two)
facade([0, 0], [L, 0], 0.51, { tall: ['end', 'start'] });
facade([L, 0], [L, D], 0.83, { tall: ['start', 'end'], doors: [{ s0: 26.4, s1: 28.2, mat: 'greySteel' }, { s0: 37.5, s1: 39.9, mat: 'glassDoor' }] });
facade([L, D], [0, D], 0.51, { tall: ['end', 'start'] });
facade([0, D], [0, 0], 0.83, { tall: ['start', 'end'] });
// the court, its faces seen from inside it: twelve panes on the long sides, seven on the short ones
facade([CT.u0, CT.v0], [CT.u0, CT.v1], 0.8, { y0: G - 0.3 });
facade([CT.u0, CT.v1], [CT.u1, CT.v1], 0.8, { y0: G - 0.3 });
facade([CT.u1, CT.v1], [CT.u1, CT.v0], 0.8, { y0: G - 0.3 });
facade([CT.u1, CT.v0], [CT.u0, CT.v0], 0.8, { y0: G - 0.3 });
m.slab(rect(CT.u0, CT.v0, CT.u1, CT.v1), G, 'gravel');

// ---------------------------------------------------------------- the roof
const R = rect(0, 0, L, D), C = rect(CT.u0, CT.v0, CT.u1, CT.v1), Rin = offset(R, -0.45, true), Cout = offset(C, 0.45, true);
m.slab(Rin, ROOF, 'mensaRoof', { holes: [Cout] });
m.slab(R, TOP, 'whiteSteel', { holes: [Rin] });
m.slab(Cout, TOP, 'whiteSteel', { holes: [C] });
m.wall(Rin, ROOF, TOP, 'whiteSteel', { closed: true, back: true });
m.wall(Cout, ROOF, TOP, 'whiteSteel', { closed: true });

/** A box on the frame: u0-u1, v0-v1, y0-y1. */
const box = (u0, v0, u1, v1, y0, y1, side, top = side) => m.block(rect(u0, v0, u1, v1), y0, y1, { side, top });

/** A round fan seen from above: a dark disc of r at (u, v, y). */
function fan(u, v, y, r, n = 8) {
  const p = k => at(u + r * Math.cos(k / n * 2 * Math.PI), v + r * Math.sin(k / n * 2 * Math.PI), y);
  for (let i = 1; i + 1 < n; i++) face([p(0), p(i), p(i + 1)], 'black', null, [0, 1, 0]);
}

/** A row of solar panels from u0 to u1, its low front edge at vf facing south, d deep and tilted t degrees, on y. */
function panels(u0, u1, vf, d, y, t = 12) {
  const c = Math.cos(t * Math.PI / 180), s = Math.sin(t * Math.PI / 180), yf = y + 0.2, yb = yf + d * s, vb = vf - d * c;
  face([at(u0, vf, yf), at(u1, vf, yf), at(u1, vb, yb), at(u0, vb, yb)], 'solar', [[0, 0], [u1 - u0, 0], [u1 - u0, d], [0, d]], [0, 1, 0]);
  const north = [-S[0], 0, -S[1]], east = [E[0], 0, E[1]];
  face([at(u0, vb, y), at(u1, vb, y), at(u1, vb, yb), at(u0, vb, yb)], 'greySteel', null, north);
  face([at(u0, vf, y), at(u0, vb, y), at(u0, vb, yb), at(u0, vf, yf)], 'greySteel', null, east.map(v => -v));
  face([at(u1, vf, y), at(u1, vb, y), at(u1, vb, yb), at(u1, vf, yf)], 'greySteel', null, east);
}

m.thin(() => {
  // the railing, 80 cm inside the edge and 60 cm above the coping (south elevation), posts every 2.4 m
  const rr = offset(R, -0.8, true);
  for (let i = 0; i < 4; i++) {
    const [ax, az] = rr[i], [bx, bz] = rr[(i + 1) % 4], n = Math.round(Math.hypot(bx - ax, bz - az) / 2.4);
    for (let k = 0; k < n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; m.beam([x, ROOF, z], [x, TOP + 0.6, z], 0.05, 0.05, 'greySteel', { ends: false }); }
    m.beam([ax, TOP + 0.6, az], [bx, TOP + 0.6, bz], 0.06, 0.05, 'greySteel');
  }

  // the plant storey in the north, in light horizontal profiles, its roof covered with solar panels in groups of four
  const TB = rect(4.3, 4.45, 27.9, 16.16);
  m.wall(TB, ROOF - 0.1, 22.45, 'nmrSiding', { closed: true });
  m.roof(TB, 22.15, 0.3, { top: 'mensaRoof', wall: 'whiteSteel', cap: 'whiteSteel', t: 0.3 });
  for (const [vf, c0, c1] of [[7.8, 2, 9], [9.9, 0, 9], [12.0, 0, 9], [14.1, 0, 5]])
    for (let c = c0; c <= c1; c++) panels(4.8 + 2.24 * c, 6.7 + 2.24 * c, vf, 1.8, 22.15);
  box(6.9, 6.3, 7.9, 7.3, 22.1, 22.6, 'greySteel');               // a roof hatch
  box(22.2, 13.3, 24.7, 14.8, 22.1, 22.45, 'whiteSteel');          // a skylight

  // two round exhaust fans north of it
  for (const [u, v] of [[23.6, 2.8], [26.4, 2.85]]) { const c = at(u, v, 0); m.column(c[0], c[2], 0.65, ROOF - 0.05, 19.1, 'greySteel', 10); fan(u, v, 19.12, 0.55, 10); }

  // brown patches on the roof, at the corners of the wings (aerial photo)
  for (const [u0, v0, u1, v1] of [[0.6, 2.5, 3.5, 8.0], [27.6, 3.0, 31.6, 11.0], [28.6, 13.0, 31.6, 17.0], [2.0, 27.5, 4.7, 30.0], [26.5, 27.3, 30.0, 29.1]])
    m.slab(rect(u0, v0, u1, v1), ROOF + 0.03, 'zqeTerrace');

  // dry coolers on the west and east wings, five fans each
  box(2.2, 17.4, 5.5, 25.4, ROOF - 0.05, 19.6, 'greySteel');
  for (let k = 0; k < 5; k++) fan(3.85, 18.2 + 1.6 * k, 19.62, 0.65);
  box(26.5, 17.5, 29.5, 25.0, ROOF - 0.05, 19.6, 'greySteel');
  for (let k = 0; k < 5; k++) fan(28.0, 18.25 + 1.5 * k, 19.62, 0.62);

  // the south plant: two boxes in light profiles and screens between them, two coolers of twelve fans inside
  box(1.97, 31.15, 4.4, 36.9, ROOF - 0.05, 21.63, 'nmrSiding', 'mensaRoof');
  box(24.1, 31.4, 30.17, 36.9, ROOF - 0.05, 22.93, 'nmrSiding', 'mensaRoof');
  for (const v of [30.4, 36.9]) {
    const path = [W(4.4, v), W(24.1, v)];
    m.wall(path, ROOF - 0.05, 21.25, 'nmrSiding');
    m.wall(path, ROOF - 0.05, 21.25, 'nmrSiding', { back: true });
  }
  for (const u0 of [7.5, 15.2]) {
    box(u0, 31.3, u0 + 7.1, 34.4, ROOF - 0.05, 20.2, 'greySteel');
    for (const v of [32.1, 33.6]) for (let k = 0; k < 6; k++) fan(u0 + 0.6 + 1.18 * k, v, 20.22, 0.5);
  }
  // nine small vents on a curb south of it
  box(10.5, 37.0, 21.5, 38.5, ROOF - 0.05, 18.3, 'whiteSteel');
  for (let k = 0; k < 9; k++) box(11.4 + 1.05 * k, 37.45, 12.0 + 1.05 * k, 38.05, 18.3, 18.8, 'darkSteel');

  // the solar field along the south edge, in two halves; its first row only at the ends
  for (let k = 0; k < 6; k++) {
    const vf = 39.4 + 1.08 * k + 0.95;
    for (const [u0, u1] of k ? [[1.0, 15.4], [16.2, 31.0]] : [[1.0, 3.5], [27.5, 31.0]]) panels(u0, u1, vf, 0.95, ROOF);
  }
});

// ---------------------------------------------------------------- east of it
// the bicycle shelter: an L of dark blue-grey sheet on a spine of posts (aerial photo; LoD2 roof 7.21), the bicycles under
// it come with the street furniture
const SHELTER = Wp([[39.3, 18.2], [47.7, 18.2], [47.7, 25.9], [43.9, 25.9], [43.9, 36.4], [39.3, 36.4]]);
m.thin(() => {
  m.slab(SHELTER, 7.2, 'louvre');
  m.slab(SHELTER, 7.05, 'greySteel', { down: true });
  m.wall(SHELTER, 7.05, 7.2, 'louvre', { closed: true });
});
for (const [u, v] of [[42.6, 21.0], [46.6, 21.0], [42.6, 27.0], [42.6, 31.5], [42.6, 35.8]]) {
  const p = W(u, v);
  m.beam([p[0], groundAt(...p) - 0.2, p[1]], [p[0], 7.05, p[1]], 0.12, 0.12, 'darkSteel', { ends: false });
}

// a white box north of it (a substation or a container; 2.5 m high in the laser, not in LoD2)
box(43.3, 11.5, 48.7, 14.9, 3.4, 6.73, 'whitePanel', 'whiteSteel');
{ const f = frame([48.7, 14.9], [43.3, 14.9]); plate(f, 1.6, 3.0, groundAt(...W(46.6, 14.9)), 6.4, -0.02, 'darkSteel'); }

// a long concrete seat on the forecourt
box(15.2, 48.6, 20.3, 49.6, G - 0.3, G + 0.45, 'concrete');

// ---------------------------------------------------------------- footprint and ground
m.foot.push(rect(0, 0, L, CT.v0), rect(0, CT.v1, L, D), rect(0, CT.v0, CT.u0, CT.v1), rect(CT.u1, CT.v0, L, CT.v1));
m.foot.push(rect(43.3, 11.5, 48.7, 14.9));
const PAVED = [
  rect(L, -1.5, 37.0, D),                                  // the way along the east front
  rect(37.0, 16.7, 39.3, 39.5),                            // ... widening to the bicycle shelter
  rect(39.3, 25.9, 45.5, 39.5),                            // under the shelter's long arm and south of it
  rect(39.3, 18.2, 47.7, 25.9),                            // under its short arm
  [[701.6, -643.7], [706.34, -643.03], [706.34, -639.2], [701.6, -639.2]],   // the way's end at the road
];
const FORECOURT = [
  [[668.5, -648.37], [669.7, -648.2], [693.0, -644.91], [693.0, -639.2], [668.5, -639.2]],
  [[693.0, -644.91], [701.6, -643.7], [701.6, -643.0], [693.0, -643.0]],
];
for (const poly of PAVED) m.ground.push({ cls: 'paving', poly });
m.ground.push({ cls: 'paving', poly: rect(44.9, 14.9, 47.6, 18.2) });     // the white box's step
for (const poly of FORECOURT) m.ground.push({ cls: 'slab', poly });
m.ground.push({ cls: 'gravel', poly: rect(CT.u0, CT.v0, CT.u1, CT.v1) });

export default m;

export const pit = new Model('zqepit');
{
  const UV = [704, -640], area = p => p.reduce((s, [x, z], k) => { const [X, Z] = p[(k + 1) % p.length]; return s + x * Z - X * z; }, 0) / 2;
  /** The part of a convex polygon where keep (linear in x and z) is not negative. */
  const clip = (poly, keep) => {
    const out = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length], hp = keep(p), hq = keep(q);
      if (hp >= 0) out.push(p);
      if ((hp >= 0) !== (hq >= 0)) { const t = hp / (hp - hq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    });
    return out.length >= 3 && Math.abs(area(out)) > 1e-4 ? out : [];
  };
  /** Pieces of a convex polygon P inside and outside a convex cutter Q. */
  const split = (P, Q) => {
    const sg = Math.sign(area(Q)), outs = [];
    let inside = P;
    for (let k = 0; k < Q.length && inside.length >= 3; k++) {
      const [ax, az] = Q[k], [bx, bz] = Q[(k + 1) % Q.length], h = ([x, z]) => sg * ((bx - ax) * (z - az) - (bz - az) * (x - ax));
      const o = clip(inside, p => -h(p));
      if (o.length) outs.push(o);
      inside = clip(inside, h);
    }
    return { inside, outs };
  };
  // the patch reaches 0.8 m in under the building, out of sight below the sills: a bike's wheel that touches a wall must
  // still find ground there, not the pit's floor up to five metres below
  const UNDER = rect(0.8, 0.8, L - 0.8, D - 0.8);
  const CUT = [
    [null, UNDER],                                           // the building
    ['zqeGrating', rect(L, 0, L + 0.9, D)],                  // a grating along the east front
    ['zqeGrating', rect(33.6, 7.4, 37.6, 16.7)],             // and a large one in the way (blue-grey on the aerial photo)
    ...PAVED.map(p => ['plate', p]),
    ...FORECOURT.map(p => ['plate', p]),
  ];
  const inside = (Q, [x, z]) => { const sg = Math.sign(area(Q)); return Q.every(([ax, az], k) => { const [bx, bz] = Q[(k + 1) % Q.length]; return sg * ((bx - ax) * (z - az) - (bz - az) * (x - ax)) >= 0; }); };
  /** What the patch is made of at (x, z): null inside the building. */
  const matAt = (x, z) => { for (const [mat, Q] of CUT) if (inside(Q, [x, z])) return mat; return 'lawn'; };
  /** A smooth normal: the slope over two metres round about. */
  const normalAt = (x, z) => { const gx = (groundAt(x + 1, z) - groundAt(x - 1, z)) / 2, gz = (groundAt(x, z + 1) - groundAt(x, z - 1)) / 2, l = Math.hypot(gx, 1, gz); return [-gx / l, 1 / l, -gz / l]; };
  const sR = Math.sign(area(UNDER)), inFoot = ([x, z]) => UNDER.every(([ax, az], k) => { const [bx, bz] = UNDER[(k + 1) % 4]; return sR * ((bx - ax) * (z - az) - (bz - az) * (x - ax)) >= -1e-6; });
  const emitted = (i, j) => i >= 0 && j >= 0 && i + 1 < PIT.nx && j + 1 < PIT.nz && [[0, 0], [1, 0], [0, 1], [1, 1]].some(([p, q]) => PF[(j + q) * PIT.nx + i + p] !== '0');
  const N = (i, j) => [PIT.x0 + i * PIT.s, PIT.z0 + j * PIT.s];
  for (let j = 0; j + 1 < PIT.nz; j++) for (let i = 0; i + 1 < PIT.nx; i++) {
    if (!emitted(i, j)) continue;
    const corners = [N(i, j), N(i + 1, j), N(i, j + 1), N(i + 1, j + 1)];
    if (corners.every(inFoot)) continue;
    for (const tri of [[corners[0], corners[2], corners[1]], [corners[1], corners[2], corners[3]]]) {
      let pieces = [[undefined, tri]];
      for (const [mat, Q] of CUT) {
        const next = [];
        for (const [have, P] of pieces) {
          if (have !== undefined) { next.push([have, P]); continue; }
          const { inside, outs } = split(P, Q);
          if (inside.length) next.push([mat, inside]);
          for (const o of outs) next.push([undefined, o]);
        }
        pieces = next;
      }
      // no T-junctions between the pieces (the packed positions are rounded, and the walker's feet would find the cracks):
      // every corner of a piece that lies on another piece's edge becomes a corner of that one too, and each piece is
      // fanned from its middle
      pieces = pieces.filter(([mat]) => mat !== null);
      const corners = pieces.flatMap(([, P]) => P);
      for (const [mat, P0] of pieces) {
        const P = [];
        P0.forEach((a, k) => {
          const b = P0[(k + 1) % P0.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
          P.push(a);
          corners.map(c => [((c[0] - a[0]) * dx + (c[1] - a[1]) * dz) / (l * l), c])
            .filter(([t, c]) => t > 1e-6 && t < 1 - 1e-6 && Math.abs((c[0] - a[0]) * dz - (c[1] - a[1]) * dx) / l < 1e-6)
            .sort((p, q) => p[0] - q[0])
            .forEach(([, c]) => { const q = P.at(-1); if (Math.hypot(c[0] - q[0], c[1] - q[1]) > 1e-6) P.push(c); });
        });
        const fan = (poly, y, want, normals) => {
          const c = [poly.reduce((s, p) => s + p[0], 0) / poly.length, poly.reduce((s, p) => s + p[1], 0) / poly.length], ring = [...poly, poly[0]];
          for (let k = 0; k + 1 < ring.length; k++) {
            const T = [c, ring[k], ring[k + 1]];
            faceOn(pit, T.map(([x, z]) => [x, y(x, z), z]), mat ?? 'lawn', T.map(([x, z]) => [x - UV[0], z - UV[1]]), want, normals && T.map(([x, z]) => normalAt(x, z)));
          }
        };
        fan(P, groundAt, [0, 1, 0], true);
        const B = clip(P, ([x, z]) => 1.5 - gapAt(x, z));
        if (B.length) fan(B, (x, z) => groundAt(x, z) - 0.02, [0, -1, 0], false);
      }
    }
    // where the patch meets the drawn terrain: a steep edge down below it, a metre at a time in what lies there
    for (const [p, q, di, dj] of [[[i, j], [i + 1, j], 0, -1], [[i + 1, j], [i + 1, j + 1], 1, 0], [[i + 1, j + 1], [i, j + 1], 0, 1], [[i, j + 1], [i, j], -1, 0]]) {
      if (emitted(i + di, j + dj)) continue;
      const a = N(...p), b = N(...q);
      if (inFoot(a) && inFoot(b)) continue;
      for (let k = 0; k < 4; k++) {
        const A = [a[0] + (b[0] - a[0]) * k / 4, a[1] + (b[1] - a[1]) * k / 4], Bq = [a[0] + (b[0] - a[0]) * (k + 1) / 4, a[1] + (b[1] - a[1]) * (k + 1) / 4];
        const mat = matAt((A[0] + Bq[0]) / 2 - di * 0.1, (A[1] + Bq[1]) / 2 - dj * 0.1);
        if (mat === null) continue;
        const out = ([x, z]) => [x + di * 0.3, z + dj * 0.3], A1 = out(A), B1 = out(Bq), low = ([x, z]) => (terrainAt(x, z) ?? groundAt(x, z)) - 0.25;
        faceOn(pit, [[A[0], groundAt(...A), A[1]], [Bq[0], groundAt(...Bq), Bq[1]], [B1[0], low(B1), B1[1]], [A1[0], low(A1), A1[1]]], mat, [A, Bq, B1, A1].map(([x, z]) => [x - UV[0], z - UV[1]]), [di, 1, dj]);
      }
    }
  }
}
