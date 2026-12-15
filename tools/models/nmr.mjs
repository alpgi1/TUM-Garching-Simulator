// nmr.mjs: the Bavarian NMR Center (Bayerisches NMR-Zentrum, 2018), Ernst-Otto-Fischer-Straße 2, and east of it the sheds
// of the campus waste and refilling yard (Entsorgungszentrum, "Umfüllstation/Wertstoffhof", Ernst-Otto-Fischer-Straße 4)
// with its canopy, modelled by hand. Form, sizes and sources: docs/buildings/nmr.md. Heights are world metres (470 m above
// sea level = 0).
//
// The NMR Center is three strips under flat roofs, clad in red horizontal planks: the windowless spectrometer hall on the
// north, a narrow spine in the middle that rises a storey higher as a white box in fine horizontal profiles, its ends
// glazed behind white louvres over the doors, and two storeys of laboratories and offices on the south with band windows
// in white frames, a green roof with solar panels and two first-floor patios. The south-west corner stands open over a
// porch on a column, where the main entrance is. Only the west front has been photographed; the other fronts repeat its
// language (see the dossier).
import { Model, clockwise, offset } from './kit.mjs';

// the plan's own frame: u along the long faces (east, turned 8.1 degrees south), v across (south), from the hall's
// north-west corner (LoD2 and laser)
const A = 8.1 * Math.PI / 180, O = [49.1, -764.7], E = [Math.cos(A), Math.sin(A)], S = [-Math.sin(A), Math.cos(A)];
const W = (u, v) => [O[0] + u * E[0] + v * S[0], O[1] + u * E[1] + v * S[1]], Wp = ring => ring.map(([u, v]) => W(u, v));
const at = (u, v, y) => { const p = W(u, v); return [p[0], y, p[1]]; };
const rnd = (...k) => { let h = 7; for (const x of k) h = Math.sin(h * 91.7 + x * 12.9898) * 43758.5453; return h - Math.floor(h); };
const legs = path => path.reduce((s, p, i) => (i ? [...s, s[i - 1] + Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1])] : [0]), []);

/** A face whose normal is turned towards `want` (a world direction). */
function faceTo(md, pts, mat, uvs, want) {
  const a = pts[0], b = pts[1], c = pts[2], n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
  if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) md.face(pts.slice().reverse(), mat, uvs && uvs.slice().reverse());
  else md.face(pts, mat, uvs);
}
const outward = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return [dz / l, 0, -dx / l]; };

/**
 * A window set into a wall: path is the outer edge in map metres (two points, or three round a corner), the wall's outside
 * on its left as in kit walls. Glass `depth` behind the face with its bars every `pane` metres centred in each leg, sill,
 * head and jambs. blinds: [[s0, s1, mat]] along the inner path, lowered in front of the glass.
 */
function recess(md, path, y0, y1, { depth = 0.2, mat = 'glassDark', side = 'darkSteel', sill = side, head = side, pane = 1.25, vy = y => y - y0, blinds = [], floor = true } = {}) {
  const inner = offset(path, -depth, false);
  let along = 0;
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i], b = path[i + 1], p = inner[i], q = inner[i + 1], n = outward(a, b), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const k = Math.max(1, Math.round(len / pane)), u0 = pane - (len - k * pane) / 2;
    const lq = Math.hypot(q[0] - p[0], q[1] - p[1]), s = i === 0 ? 0 : len - lq;
    faceTo(md, [[q[0], y0, q[1]], [p[0], y0, p[1]], [p[0], y1, p[1]], [q[0], y1, q[1]]], mat,
      [[u0 + s + lq, vy(y0)], [u0 + s, vy(y0)], [u0 + s, vy(y1)], [u0 + s + lq, vy(y1)]], n);
    if (floor) faceTo(md, [[a[0], y0, a[1]], [b[0], y0, b[1]], [q[0], y0, q[1]], [p[0], y0, p[1]]], sill, [[0, 0], [len, 0], [len, depth], [0, depth]], [0, 1, 0]);
    faceTo(md, [[a[0], y1, a[1]], [b[0], y1, b[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], head, [[0, 0], [len, 0], [len, depth], [0, depth]], [0, -1, 0]);
    md.thin(() => {
      for (const [s0, s1, bm] of blinds) {
        const b0 = Math.max(s0 - along, 0), b1 = Math.min(s1 - along, lq);
        if (b1 - b0 < 0.1) continue;
        const P = t => [p[0] + (q[0] - p[0]) * t / lq + n[0] * 0.05, p[1] + (q[1] - p[1]) * t / lq + n[2] * 0.05];
        const c = P(b0), d = P(b1);
        faceTo(md, [[d[0], y0 + 0.02, d[1]], [c[0], y0 + 0.02, c[1]], [c[0], y1, c[1]], [d[0], y1, d[1]]], bm, [[b1, 0], [b0, 0], [b0, y1 - y0], [b1, y1 - y0]], n);
      }
    });
    along += lq;
  }
  const ends = [[path[0], inner[0], path[1]], [path.at(-1), inner.at(-1), path.at(-2)]];
  for (const [o, i, toward] of ends) {
    const d = [toward[0] - o[0], 0, toward[1] - o[1]];
    faceTo(md, [[o[0], y0, o[1]], [i[0], y0, i[1]], [i[0], y1, i[1]], [o[0], y1, o[1]]], side, [[0, 0], [depth, 0], [depth, y1 - y0], [0, y1 - y0]], d);
  }
}

/** A flat plate parallel to the run a -> b (map points), d metres behind its face (negative: in front); uvs scaled by su, sv. */
function plate(md, a, b, s0, s1, y0, y1, d, mat, { su = 1, sv = 1 } = {}) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], n = [t[1], -t[0]];
  const P = (s, y) => [a[0] + t[0] * s - n[0] * d, y, a[1] + t[1] * s - n[1] * d];
  md.face([P(s1, y0), P(s0, y0), P(s0, y1), P(s1, y1)], mat, [[(s1 - s0) * su, 0], [0, 0], [0, (y1 - y0) * sv], [(s1 - s0) * su, (y1 - y0) * sv]]);
}

// ================================================================ the NMR Center
const m = new Model('nmr', { replaces: ['DEBY_LOD2_108180798'] });

// levels (laser 2022; window heights from the west photo, solved for its pose, see the dossier)
const GROUND = 2.7, FOOT = GROUND - 3.6;
const SOFFIT = 7.2;                         // underside of the first floor over the porch
const HEAD0 = 6.1;                          // head of the ground floor's glazing
const SILL1 = 8.5, HEAD1 = 10.36;           // the first floor's band windows
const TOP = 11.82;                          // parapets of the hall and the south part
const HALL = { u0: 0, u1: 61.6, v0: 0, v1: 13.06, roof: 11.47 };
const SP = { u0: 0.1, u1: 57.5, v0: 12.3, v1: 18.4, base: 11.05, roof: 15.72, top: 15.95 };   // the spine's white box
const SLOT = { v0: 13.06, v1: 17.54, depth: 0.55 };                    // the spine's glazed ends below the box
const SO = { u0: -1.25, u1: 58.45, v0: 17.54, v1: 33.1, roof: 11.42 };  // laboratories and offices
const PORCH = { u1: 17.0, v0: 30.65 };
const PATIOS = [[14.9, 21.6], [36.8, 43.4]], PV0 = SP.v1, PV1 = 22.9, PFLOOR = 7.75;
const RED = 'nmrRed', WHITE = 'nmrSiding';
const WIN = { mat: 'esohqWindow', pane: 1.55, depth: 0.18, side: 'whiteSteel', vy: y => HEAD1 - y };   // white frames, a low light under a transom

// ---------------------------------------------------------------- the hall: red planks all round, no windows
// (west photo; the north front has no photo). A sectional door on the east front, towards the yard, is assumed: the magnets
// have to come in somewhere.
{
  const path = [[HALL.u0, HALL.v1], [HALL.u0, HALL.v0], [HALL.u1, HALL.v0], [HALL.u1, HALL.v1], [SP.u1, HALL.v1]], s = legs(path);
  const openings = [
    { s0: s[2] + 4.5, s1: s[2] + 8.5, y0: GROUND, y1: 7.0, depth: 0.2, mat: 'frm2Access', side: 'darkSteel' },
    { s0: s[2] + 10.2, s1: s[2] + 11.3, y0: GROUND, y1: GROUND + 2.25, depth: 0.1, mat: 'greySteel', side: 'darkSteel' },
  ];
  m.wall(Wp(path), FOOT, TOP, RED, { openings, v0: TOP });
  m.roof(clockwise(Wp([[HALL.u0, HALL.v0], [HALL.u1, HALL.v0], [HALL.u1, HALL.v1], [HALL.u0, HALL.v1]])), HALL.roof, TOP - HALL.roof, { top: 'frm2Membrane', wall: RED, cap: RED, t: 0.55 });
  // an exhaust stack against the spine's north face (laser 17.3), and a hatch
  m.block(Wp([[25.9, 10.6], [27.6, 10.6], [27.6, SP.v0], [25.9, SP.v0]]), HALL.roof, 17.0, { side: 'greySteel', top: 'darkSteel' });
  m.column(...W(26.75, 11.45), 0.3, 17.0, 17.3, 'greySteel', 8);
  m.block(Wp([[9.0, 4.0], [10.2, 4.0], [10.2, 5.2], [9.0, 5.2]]), HALL.roof, HALL.roof + 0.5, { side: 'greySteel', top: 'greySteel' });
}

// ---------------------------------------------------------------- the spine: a white box over two glazed ends
{
  const box = [[SP.u0, SP.v0], [SP.u1, SP.v0], [SP.u1, SP.v1], [SP.u0, SP.v1]], s = legs([...box, box[0]]);
  // the box's top floor looks south over the green roof in bands of windows over the ones below (no photo: assumed)
  const openings = [];
  for (const [u0, u1] of [[3.88, 11.52], [14.32, 21.96], [24.76, 32.4], [35.2, 42.84], [45.64, 53.28]]) {
    openings.push({ s0: s[2] + SP.u1 - u1, s1: s[2] + SP.u1 - u0, y0: 12.4, y1: 14.6, depth: 0, mat: 'none' });
    const blinds = rnd(u0, 3) < 0.5 ? [[0, 1.55 * (1 + Math.floor(rnd(u0) * 3)), 'physicsBlind']] : [];
    recess(m, [W(u1, SP.v1), W(u0, SP.v1)], 12.4, 14.6, { ...WIN, vy: y => 14.6 - y, blinds });
  }
  m.wall(Wp(box), SP.base, SP.top, WHITE, { closed: true, openings, v0: SP.top });
  m.roof(Wp(box), SP.roof, SP.top - SP.roof, { top: 'frm2Membrane', wall: WHITE, cap: 'whiteSteel', t: 0.3 });
  m.thin(() => {
    plate(m, W(SP.u0, SP.v0), W(SP.u1, SP.v0), 3.0, 3.6, 13.95, 14.85, -0.03, 'physicsLouvre');      // a grille (west photo)
    m.block(Wp([[6, 14.5], [7.2, 14.5], [7.2, 15.7], [6, 15.7]]), SP.roof, SP.roof + 0.55, { side: 'greySteel', top: 'greySteel' });
  });

  // the two ends below the box: glass set back between the red strips, white louvres from the doors' head to the box, a
  // double door in a dark frame (west photo: doors 2.4-5.3, louvres 6.0-11.0 every 0.3 m)
  for (const [u, dir] of [[HALL.u0, 1], [SP.u1, -1]]) {
    const a = W(u, dir > 0 ? SLOT.v1 : SLOT.v0), b = W(u, dir > 0 ? SLOT.v0 : SLOT.v1), len = SLOT.v1 - SLOT.v0;
    recess(m, [a, b], GROUND, SP.base, { depth: SLOT.depth, mat: 'glassDark', side: RED, head: WHITE, floor: false });
    const mid = len / 2;
    plate(m, a, b, mid - 1.3, mid + 1.3, GROUND, 5.3, SLOT.depth - 0.03, 'glassDoor', { su: 1.1 / 1.3, sv: 2.35 / 2.6 });
    m.thin(() => {
      plate(m, a, b, 0, len, 5.3, 5.45, SLOT.depth - 0.04, 'darkSteel');
      for (let y = 6.0; y < SP.base - 0.02; y += 0.3) {
        const p = at(u + dir * 0.14, SLOT.v0 + 0.02, y), q = at(u + dir * 0.14, SLOT.v1 - 0.02, y);
        m.beam(p, q, 0.24, 0.035, 'whiteSteel', { ends: false });
      }
    });
  }
}

// ---------------------------------------------------------------- the laboratories and offices
{
  // the first floor all round: band windows in white frames with blinds, the south corners wrapped by corner windows
  // (west photo: a band v 19.69-27.33 with a white screen, a venetian blind and clear glass, a corner window from v 30.77)
  const ring = [[SO.u0, SO.v0], [SO.u1, SO.v0], [SO.u1, SO.v1], [SO.u0, SO.v1]];
  const upper = [[SP.u1, SO.v0], [SO.u1, SO.v0], [SO.u1, SO.v1], [SO.u0, SO.v1], [SO.u0, SO.v0], [HALL.u0, SO.v0]], s = legs(upper);   // the north side is the spine's
  const LS = SO.u1 - SO.u0, LE = SO.v1 - SO.v0, CW = 2.33;
  const openings = [], hole = (s0, s1, y0 = SILL1, y1 = HEAD1) => openings.push({ s0, s1, y0, y1, depth: 0, mat: 'none' });
  const BANDS = [[3.88, 11.52], [14.32, 21.96], [24.76, 32.4], [35.2, 42.84], [45.64, 53.28]];
  // south front
  for (const [u0, u1] of BANDS) {
    hole(s[2] + SO.u1 - u1, s[2] + SO.u1 - u0);
    const r = rnd(u0, 1), n = Math.floor(rnd(u0, 2) * 3), blinds = r < 0.35 ? [[0, 1.55 * (2 + n), 'physicsBlind']] : r < 0.55 ? [[7.64 - 1.55 * (1 + n), 7.64, 'whiteSteel']] : r < 0.75 ? [[1.55, 1.55 * (3 + n), 'physicsBlind']] : [];
    recess(m, [W(u1, SO.v1), W(u0, SO.v1)], SILL1, HEAD1, { ...WIN, blinds });
  }
  // corner windows: south-west and south-east
  hole(s[2] + LS - CW, s[2] + LS); hole(s[3], s[3] + CW);
  recess(m, [W(SO.u0 + CW, SO.v1), W(SO.u0, SO.v1), W(SO.u0, SO.v1 - CW)], SILL1, HEAD1, { ...WIN, blinds: [[0, 1.4, 'physicsBlind']] });
  hole(s[1] + LE - CW, s[1] + LE); hole(s[2], s[2] + CW);
  recess(m, [W(SO.u1, SO.v1 - CW), W(SO.u1, SO.v1), W(SO.u1 - CW, SO.v1)], SILL1, HEAD1, WIN);
  // west front: the photographed band (its south end is clear, then a venetian blind, then a white screen)
  hole(s[3] + SO.v1 - 27.33, s[3] + SO.v1 - 19.69);
  recess(m, [W(SO.u0, 27.33), W(SO.u0, 19.69)], SILL1, HEAD1, { ...WIN, blinds: [[1.84, 5.28, 'physicsBlind'], [5.28, 7.64, 'whiteSteel']] });
  // east front: the same band, mirrored
  hole(s[1] + 19.69 - SO.v0, s[1] + 27.33 - SO.v0);
  recess(m, [W(SO.u1, 19.69), W(SO.u1, 27.33)], SILL1, HEAD1, { ...WIN, blinds: [[0, 3.1, 'physicsBlind']] });
  m.wall(Wp(upper), SOFFIT, TOP, RED, { openings, v0: TOP });

  // the ground floor: on the west a glass wall with curtains round the porch's corner and a door, labs behind windows on a
  // sill along the south and east, the entrance in the porch (OpenStreetMap: u 13.9)
  const path = [[SP.u1, SO.v0], [SO.u1, SO.v0], [SO.u1, SO.v1], [PORCH.u1, SO.v1], [PORCH.u1, PORCH.v0], [SO.u0, PORCH.v0], [SO.u0, SO.v0], [HALL.u0, SO.v0]];
  const g = legs(path), gopen = [], ghole = (s0, s1, y0, y1) => gopen.push({ s0, s1, y0, y1, depth: 0, mat: 'none' });
  const LAB = { mat: 'glassDark', pane: 1.25, depth: 0.2, side: 'darkSteel' };
  for (const [v0, v1] of [[19.69, 27.33], [29.6, 32.4]]) {                           // east
    ghole(g[1] + v0 - SO.v0, g[1] + v1 - SO.v0, 3.85, HEAD0);
    recess(m, [W(SO.u1, v0), W(SO.u1, v1)], 3.85, HEAD0, LAB);
  }
  for (const [u0, u1] of [[18.2, 21.96], [24.76, 32.4], [35.2, 42.84], [45.64, 53.28], [55.0, 57.5]]) {   // south
    ghole(g[2] + SO.u1 - u1, g[2] + SO.u1 - u0, 3.85, HEAD0);
    recess(m, [W(u1, SO.v1), W(u0, SO.v1)], 3.85, HEAD0, { ...LAB, blinds: rnd(u0, 5) < 0.4 ? [[0, 2.5, 'physicsBlind']] : [] });
  }
  // the entrance: a double door with a light over it (glass 2.7-6.1)
  ghole(g[4] + PORCH.u1 - 14.9, g[4] + PORCH.u1 - 12.7, GROUND, HEAD0);
  recess(m, [W(14.9, PORCH.v0), W(12.7, PORCH.v0)], GROUND, HEAD0, { mat: 'glassDoor', pane: 1.1, depth: 0.25, floor: false });
  // the curtained glass from the porch round the corner to v 19.8 (west photo: mullions about 1.85 m apart, a door at
  // v 24.14-25.26)
  ghole(g[4] + PORCH.u1 - 12.0, g[5], GROUND, HEAD0); ghole(g[5], g[5] + PORCH.v0 - 19.8, GROUND, HEAD0);
  recess(m, [W(12.0, PORCH.v0), W(SO.u0, PORCH.v0), W(SO.u0, 19.8)], GROUND, HEAD0, { mat: 'nmrGlass', pane: 1.85, depth: 0.3, floor: false });
  m.thin(() => plate(m, W(SO.u0, PORCH.v0), W(SO.u0, 19.8), PORCH.v0 - 25.26, PORCH.v0 - 24.14, GROUND, 5.05, 0.27, 'glassDoor', { su: 1.1 / 1.12 }));
  m.wall(Wp(path), FOOT, SOFFIT, RED, { openings: gopen, v0: TOP });
  // the porch: its ceiling and a round column (2016 photo)
  m.slab(Wp([[SO.u0, PORCH.v0], [PORCH.u1, PORCH.v0], [PORCH.u1, SO.v1], [SO.u0, SO.v1]]), SOFFIT, 'galileoSoffit', { down: true, along: A });
  m.column(...W(SO.u0 + 0.5, 31.15), 0.18, GROUND - 0.2, SOFFIT, 'whiteSteel', 12);

  // the roof: parapet and coping in the red, a green roof round the patios' rims
  const R = clockwise(Wp(ring)), inner = offset(R, -0.55, true);
  const holes = PATIOS.map(([a, b]) => clockwise(Wp([[a, PV0], [b, PV0], [b, PV1], [a, PV1]])));
  const rims = PATIOS.map(([a, b]) => clockwise(Wp([[a - 0.5, PV0], [b + 0.5, PV0], [b + 0.5, PV1 + 0.5], [a - 0.5, PV1 + 0.5]])));
  m.slab(inner, SO.roof, 'galileoRoof', { holes: rims });
  m.slab(R, TOP, RED, { holes: [inner] });
  m.wall(inner, SO.roof, TOP, RED, { closed: true, back: true });
  // the patios (laser 7.75): paved, glass doors on three sides, the spine's face on the fourth
  PATIOS.forEach(([a, b], i) => {
    m.slab(Wp([[a - 0.5, PV0], [a, PV0], [a, PV1], [b, PV1], [b, PV0], [b + 0.5, PV0], [b + 0.5, PV1 + 0.5], [a - 0.5, PV1 + 0.5]]), TOP, RED);
    m.wall(Wp([[b + 0.5, PV0], [b + 0.5, PV1 + 0.5], [a - 0.5, PV1 + 0.5], [a - 0.5, PV0]]), SO.roof, TOP, RED, { v0: TOP });
    m.slab(holes[i], PFLOOR, 'iasPaving');
    const sides = [[a, PV0], [a, PV1], [b, PV1], [b, PV0]], ps = legs(sides), popen = [];
    for (let k = 0; k < 3; k++) {
      const p = sides[k], q = sides[k + 1], len = ps[k + 1] - ps[k];
      popen.push({ s0: ps[k] + 0.6, s1: ps[k + 1] - 0.6, y0: PFLOOR, y1: HEAD1, depth: 0, mat: 'none' });
      const P = t => [p[0] + (q[0] - p[0]) * t / len, p[1] + (q[1] - p[1]) * t / len];
      recess(m, [W(...P(0.6)), W(...P(len - 0.6))], PFLOOR, HEAD1, { ...WIN, floor: false });
    }
    m.wall(Wp(sides), PFLOOR, TOP, RED, { openings: popen, v0: TOP });
    const n0 = [b, PV0], n1 = [a, PV0], nl = b - a;
    m.wall(Wp([n0, n1]), PFLOOR, SP.base, WHITE, { openings: [{ s0: 0.6, s1: nl - 0.6, y0: PFLOOR, y1: HEAD1, depth: 0, mat: 'none' }], v0: SP.top });
    recess(m, [W(b - 0.6, PV0), W(a + 0.6, PV0)], PFLOOR, HEAD1, { ...WIN, floor: false });
    m.thin(() => {                                                       // a table and benches (aerial photo)
      const cu = (a + b) / 2, cv = (PV0 + PV1) / 2 + 0.3;
      m.box(at(cu, cv, PFLOOR + 0.38), [1.8, 0.05, 0.8], 'mensaTimber', -8.1);
    });
  });

  // on the green roof: rows of solar panels facing south (aerial photo, laser 11.9-12.05) and a hatch on gravel
  m.thin(() => {
    const row = (u0, u1, v0, v1, hi = 11.95) => {
      m.face([at(u0, v1, SO.roof + 0.2), at(u1, v1, SO.roof + 0.2), at(u1, v0, hi), at(u0, v0, hi)], 'solar', [[0, 0], [u1 - u0, 0], [u1 - u0, v1 - v0], [0, v1 - v0]]);
      m.face([at(u0, v0, hi), at(u1, v0, hi), at(u1, v0, SO.roof), at(u0, v0, SO.roof)], 'greySteel', [[0, hi - SO.roof], [u1 - u0, hi - SO.roof], [u1 - u0, 0], [0, 0]]);
    };
    for (const [v0, v1] of [[22.75, 24.9], [25.1, 27.25]]) row(1.75, 7.25, v0, v1);
    row(18.25, 55.25, 25.1, 27.25); row(1.75, 55.25, 27.6, 29.75);
    row(46.75, 55.25, 20.25, 22.25, 12.05); row(46.75, 55.25, 22.75, 24.75, 12.05);
    m.slab(Wp([[9.25, 21.75], [14.3, 21.75], [14.3, 26], [9.25, 26]]), SO.roof + 0.02, 'gravel');
    m.block(Wp([[11.5, 24.0], [12.5, 24.0], [12.5, 25.0], [11.5, 25.0]]), SO.roof, SO.roof + 0.45, { side: 'greySteel', top: 'whitePanel' });
  });
}

// ---------------------------------------------------------------- footprint and ground
// the porch is left out of the outline; it, and the paved strip along the west front from the spine's door to the porch,
// are paving (aerial photo)
m.foot.push(clockwise(Wp([[HALL.u0, HALL.v0], [HALL.u1, HALL.v0], [HALL.u1, HALL.v1], [SP.u1, HALL.v1], [SP.u1, SO.v0], [SO.u1, SO.v0], [SO.u1, SO.v1],
  [PORCH.u1, SO.v1], [PORCH.u1, PORCH.v0], [SO.u0, PORCH.v0], [SO.u0, SO.v0], [HALL.u0, SO.v0]])));
m.ground.push({ cls: 'paving', poly: Wp([[-4.5, 13.0], [HALL.u0, 13.0], [HALL.u0, SO.v0], [SO.u0, SO.v0], [SO.u0, PORCH.v0], [PORCH.u1, PORCH.v0], [PORCH.u1, SO.v1],
  [16.0, SO.v1], [16.0, 37.0], [12.0, 37.0], [12.0, 34.2], [-4.5, 34.2]]) });
// east of the building the service yard is paved from the walls to the drive (aerial photo; the laser sees only the
// parked cars on it)
m.ground.push({ cls: 'asphalt', poly: Wp([[HALL.u1, -2.0], [64.5, -2.0], [64.5, 34.0], [SO.u1, 34.0], [SO.u1, SO.v0], [SP.u1, SO.v0], [SP.u1, HALL.v1],
  [HALL.u1, HALL.v1]]) });

export default m;

// ================================================================ the waste and refilling yard: four sheds and the tanks
// (LoD2 108180796 flat at 6.1, 108180795 under a shallow barrel roof to 9.37 that overhangs both ends, 108180800 under a
// roof falling east 7.35 to 6.7, 108180793 flat at 7.1; laser). No photo: light ribbed sheeting, roller doors where the
// yard's drives meet them.
export const yard = new Model('nmryard', { replaces: ['DEBY_LOD2_108180795', 'DEBY_LOD2_108180796', 'DEBY_LOD2_108180800', 'DEBY_LOD2_108180793'] });
{
  const y = yard, YG = 2.6, YF = YG - 3.6;
  const door = (s0, s1, h, mat = 'lrzLouvre') => ({ s0: Math.min(s0, s1), s1: Math.max(s0, s1), y0: YG, y1: YG + h, depth: 0.12, mat, side: 'darkSteel' });
  // 108180796: flat roof behind a low parapet, two roller doors to the drive on the west, roof vents
  {
    const r = [[70.3, 11.2], [77.65, 11.2], [77.65, 31.2], [70.3, 31.2]], s = legs([...r, r[0]]);
    const tw = v => s[3] + 31.2 - v;                                       // along the west front, from its south end
    y.wall(Wp(r), YF, 6.4, 'ribLight', { closed: true, v0: YF, openings: [door(tw(14.0), tw(17.5), 3.4), door(tw(22.0), tw(25.5), 3.4), door(tw(28.5), tw(29.6), 2.2, 'greySteel')] });
    y.roof(clockwise(Wp(r)), 6.12, 0.28, { top: 'frm2Membrane', wall: 'ribLight', cap: 'greySteel', t: 0.25 });
    for (const [u, v] of [[73.0, 19.0], [72.6, 22.3], [72.6, 27.5]]) y.block(Wp([[u - 0.35, v - 0.35], [u + 0.35, v - 0.35], [u + 0.35, v + 0.35], [u - 0.35, v + 0.35]]), 6.1, 6.85, { side: 'greySteel', top: 'darkSteel' });
    y.foot.push(clockwise(Wp(r)));
  }
  // 108180795: the barrel-roofed hall, its roof 7.9 m across and 24.2 m long, a large door to the south under the overhang
  {
    const r = [[77.65, 11.27], [84.85, 11.27], [84.85, 31.1], [77.65, 31.1]], s = legs([...r, r[0]]), EAVE = 8.45;
    const cu = 81.25, half = 3.95, crown = 9.37, Rr = (half * half + (crown - EAVE) ** 2) / (2 * (crown - EAVE)), cy = crown - Rr;
    const arcY = u => cy + Math.sqrt(Math.max(0, Rr * Rr - (u - cu) ** 2));
    y.wall(Wp(r), YF, EAVE, 'ribLight', { closed: true, v0: YF, openings: [door(s[2] + 1.6, s[2] + 5.6, 4.5)] });
    const N = 10, us = Array.from({ length: N + 1 }, (_, i) => cu - half + 2 * half * i / N);
    for (const [v, want] of [[11.27, -1], [31.1, 1]]) {                 // the arched gables over the end walls
      const pts = us.filter(u => u > 77.65 && u < 84.85), ring = [77.65, ...pts, 84.85];
      for (let i = 0; i + 1 < ring.length; i++) {
        const u0 = ring[i], u1 = ring[i + 1];
        faceTo(y, [at(u0, v, EAVE), at(u1, v, EAVE), at(u1, v, arcY(u1)), at(u0, v, arcY(u0))], 'ribLight', [[u0, 0], [u1, 0], [u1, arcY(u1) - EAVE], [u0, arcY(u0) - EAVE]], [S[0] * want, 0, S[1] * want]);
      }
    }
    for (let i = 0; i < N; i++) {                                         // the roof, white on top, grey beneath
      const u0 = us[i], u1 = us[i + 1], y0 = arcY(u0), y1 = arcY(u1), v0 = 9.0, v1 = 33.2;
      y.face([at(u0, v1, y0), at(u1, v1, y1), at(u1, v0, y1), at(u0, v0, y0)], 'whiteSteel', [[0, 0], [1, 0], [1, 1], [0, 1]]);
      y.thin(() => y.face([at(u0, v0, y0 - 0.06), at(u1, v0, y1 - 0.06), at(u1, v1, y1 - 0.06), at(u0, v1, y0 - 0.06)], 'greySteel', [[0, 0], [1, 0], [1, 1], [0, 1]]));
    }
    y.foot.push(clockwise(Wp(r)));
  }
  // 108180800: a roof falling east, three roller doors to the open yard on the east
  {
    const r = [[84.75, 10.05], [93.0, 10.05], [93.0, 32.3], [84.75, 32.3]], s = legs([...r, r[0]]);
    const roofY = (x, z) => { const dx = x - O[0], dz = z - O[1], u = dx * E[0] + dz * E[1]; return 7.35 - (u - 84.75) * 0.62 / 8.25; };
    y.wall(Wp(r), YF, roofY, 'ribLight', { closed: true, v0: YF, openings: [14.5, 20.5, 26.5].map(v => door(s[1] + v - 10.05, s[1] + v + 4.0 - 10.05, 3.6)) });
    const over = offset(clockwise(Wp(r)), 0.25, true);
    y.block(over, (x, z) => roofY(x, z) - 0.15, (x, z) => roofY(x, z) + 0.05, { side: 'greySteel', top: 'frm2Roof', bottom: 'greySteel' });
    y.foot.push(clockwise(Wp(r)));
  }
  // 108180793: flat roof, a roller door and a steel door on the west
  {
    const r = [[77.15, 0.13], [92.74, 0.13], [92.74, 10.05], [84.8, 10.05], [84.8, 11.27], [77.15, 11.27]], s = legs([...r, r[0]]);
    const tw = v => s[5] + 11.27 - v;                                      // along the west front, from its south end
    y.wall(Wp(r), YF, 7.25, 'ribLight', { closed: true, v0: YF, openings: [door(tw(2.0), tw(5.6), 3.4), door(tw(6.5), tw(7.6), 2.2, 'greySteel')] });
    y.roof(clockwise(Wp(r)), 7.05, 0.2, { top: 'frm2Membrane', wall: 'ribLight', cap: 'greySteel', t: 0.25 });
    y.foot.push(clockwise(Wp(r)));
  }
  // north of the sheds: two upright cryogenic tanks (laser 10.0), their vaporiser, a gas cage and a container (laser 5.45)
  for (const u of [71.75, 74.2]) {
    y.column(...W(u, 9.3), 1.0, YG - 0.1, 9.55, 'whiteSteel', 12);
    y.tube(at(u, 9.3, 9.55), at(u, 9.3, 10.0), 1.0, 'whiteSteel', 12, { r1: 0.35, caps: true });
    y.foot.push(clockwise(Wp(Array.from({ length: 8 }, (_, i) => [u + Math.cos(i * Math.PI / 4), 9.3 + Math.sin(i * Math.PI / 4)]))));
  }
  y.block(Wp([[73.6, 6.0], [75.5, 6.0], [75.5, 7.2], [73.6, 7.2]]), YG - 0.1, 6.5, { side: 'chemistryGrille', top: 'darkSteel' });
  const cage = [[70.0, 0.2], [73.4, 0.2], [73.4, 6.2], [70.0, 6.2]], cont = [[74.0, 0.0], [76.5, 0.0], [76.5, 6.4], [74.0, 6.4]];
  y.block(Wp(cage), YG - 0.1, 5.2, { side: 'chemistryGrille', top: 'whiteSteel' });
  y.block(Wp(cont), YG - 0.1, 5.45, { side: 'ribLight', top: 'greySteel' });
  for (const r of [[[73.6, 6.0], [75.5, 6.0], [75.5, 7.2], [73.6, 7.2]], cage, cont]) y.foot.push(clockwise(Wp(r)));
  // the open yard east of the sheds, under the canopy and inside its L: hard standing, not lawn (aerial photo: grey, with a
  // loading zone hatched yellow and black in the middle that the ground classes cannot paint)
  y.ground.push({ cls: 'asphalt', poly: Wp([[93.0, 0.13], [120.4, 0.13], [120.4, 32.3], [93.0, 32.3]]) });
}

// ================================================================ the yard's canopy (LoD2 108180878, OpenStreetMap roof)
// An L of open bays on steel columns: along the north a roof in three saw-teeth rising south (laser 8.1-8.3 to 9.1), along
// the east two falling east (9.2 to 8.2-8.4). Open beneath, so it has no footprint.
export const canopy = new Model('nmrcanopy', { replaces: ['DEBY_LOD2_108180878'] });
{
  const c = canopy, YG = 2.6, U0 = 92.74, U1 = 109.45, UM = 114.1, U2 = 120.4, V0 = 0.13, VN = 14.1, V1 = 31.6;
  /** A sloping sheet: p four [u, v, y] counter-clockwise from above, uvs given; nearly white on top (aerial photo), grey beneath. */
  const sheet = (p, uvs) => {
    c.face(p.map(q => at(...q)), 'atomeiCanopy', uvs);
    c.thin(() => c.face(p.slice().reverse().map(q => at(q[0], q[1], q[2] - 0.08)), 'greySteel'));
  };
  /** An upright sheet seen from both sides: from (ua, va) to (ub, vb), bottom ya0 -> yb0, top ya1 -> yb1. */
  const upright = (ua, va, ub, vb, ya0, yb0, ya1, yb1) => c.thin(() => {
    const pts = [at(ua, va, ya0), at(ub, vb, yb0), at(ub, vb, yb1), at(ua, va, ya1)], l = Math.hypot(ub - ua, vb - va);
    const uvs = [[0, 0], [l, 0], [l, yb1 - yb0], [0, ya1 - ya0]];
    c.face(pts, 'greySteel', uvs); c.face(pts.slice().reverse(), 'greySteel', uvs.slice().reverse());
  });
  // the north wing: [v0, v1, low edge, high edge]
  const north = [[V0, 4.75, 8.15, 9.08], [4.75, 9.3, 8.28, 9.08], [9.3, VN, 8.32, 9.15]];
  north.forEach(([v0, v1, lo, hi], i) => {
    const L = Math.hypot(v1 - v0, hi - lo);
    sheet([[U0, v1, hi], [U1, v1, hi], [U1, v0, lo], [U0, v0, lo]], [[0, L], [U1 - U0, L], [U1 - U0, 0], [0, 0]]);
    const next = north[i + 1]?.[2] ?? hi - 0.35;
    upright(U0, v1, U1, v1, next, next, hi, hi);                              // the step down to the next tooth
    upright(U1, v0, U1, v1, lo, hi, 9.18, 9.18);                              // where the east wing rises over it
  });
  upright(U0, V0, U1, V0, 8.15 - 0.3, 8.15 - 0.3, 8.15, 8.15);
  upright(U0, VN, U0, V0, 9.15 - 0.3, 8.15 - 0.3, 9.15, 8.15);
  // the east wing: [u0, u1, high edge, low edge]
  for (const [u0, u1, hi, lo] of [[U1, UM, 9.18, 8.37], [UM, U2, 9.2, 8.17]]) {
    const L = Math.hypot(u1 - u0, hi - lo);
    sheet([[u0, V1, hi], [u1, V1, lo], [u1, V0, lo], [u0, V0, hi]], [[V1 - V0, 0], [V1 - V0, L], [0, L], [0, 0]]);
    upright(u1, V0, u1, V1, lo - 0.35, lo - 0.35, u1 === UM ? 9.2 : lo, u1 === UM ? 9.2 : lo);
    upright(u0, V1, u1, V1, hi - 0.35, lo - 0.35, hi, lo);
    upright(u1, V0, u0, V0, lo - 0.35, hi - 0.35, lo, hi);
  }
  upright(U1, V1, U1, VN, 9.18 - 0.35, 9.18 - 0.35, 9.18, 9.18);
  // columns round the edge, eaves beams
  const cols = [];
  for (const u of [93.0, 98.6, 104.1, 109.65, 115.0, 120.15]) cols.push([u, 0.35]);
  for (const u of [93.0, 98.6, 104.1, 109.65]) cols.push([u, 13.9]);
  for (const v of [19.8, 25.6, 31.35]) cols.push([109.65, v]);
  for (const v of [6.2, 12.1, 18.0, 23.9, 31.35]) cols.push([120.15, v]);
  for (const [u, v] of cols) c.column(...W(u, v), 0.12, YG - 0.2, 8.1, 'greySteel', 6);
  c.thin(() => {
    const ring = [[93.0, 0.35], [120.15, 0.35], [120.15, 31.35], [109.65, 31.35], [109.65, 13.9], [93.0, 13.9]];
    ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; c.beam(at(...a, 7.95), at(...b, 7.95), 0.2, 0.3, 'greySteel', { ends: false }); });
  });
}
