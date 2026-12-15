// esosupernova.mjs: the ESO Supernova planetarium and visitor centre (Bernhardt + Partner, 2013-2018), modelled by hand.
// Form, sizes and sources: docs/buildings/eso-supernova.md. Heights are world metres (470 m above sea level = 0).
//
// Two round cores, each wrapped in a skin of bulging metal plates that spiral outwards clockwise and overlap like
// scales; the plates of the upper band and of the lower band end at different angles, so the skin looks twisted. Where
// a plate ends outside the next one, the gap between them is a narrow glazed slot. The cores touch at a glazed waist
// on the north (the entrance, under a flat canopy) and on the south (full-height glass over a sunken court). On the
// west core a round glass pavilion stands on the roof, on the east core the glass "star roof"; a timber deck joins them.
import polygonClipping from 'polygon-clipping';
import earcut from 'earcut';
import { Model, polar, smooth, walk, offset, clockwise } from './kit.mjs';

const m = new Model('esosupernova', { replaces: ['DEBY_LOD2_107614221', 'DEBY_LOD2_107614358'] });
const WC = [174.32, 418.05], EC = [199.95, 410.2];    // centres: circle fits to the west drum and the east dome (laser)
const BASE = 1.0;                                      // walls start below the sunken court (floor 2.9)
const ROOF = 19.1;                                     // the deck and the green roofs between the shells (laser 19.0-19.2)
const PANEL = 'esosupernovaPanel', SOFFIT = 'esosupernovaSoffit', JOINT = 'esosupernovaJoint', GLASS = 'esosupernovaGlass', SLOT = 'esosupernovaSlot';
const lerp = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- sweeps: a profile carried along a line of samples
/**
 * A surface swept along samples { x, z, nx, nz, u } (a point of the plate's reference line, its outward normal and the
 * pattern's u there). prof(i) gives the profile at sample i as [d, y] points from the first edge to the last, d metres
 * out along the normal; every sample has the same number of points. mats: one material per profile segment. hard: the
 * points where the profile turns sharply (normals are not averaged across them).
 */
function sweep(S, prof, mats, hard = new Set()) {
  const P = S.map((s, i) => prof(i).map(([d, y]) => [s.x + s.nx * d, y, s.z + s.nz * d]));
  const n = P[0].length, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const nrm = (i, j, side) => {                        // side: which profile segment the corner belongs to (j-1 -> j or j -> j+1)
    const a = P[Math.min(S.length - 1, i + 1)][j], b = P[Math.max(0, i - 1)][j], ta = sub(a, b);
    const j0 = hard.has(j) ? (side < 0 ? j - 1 : j) : Math.max(0, j - 1), j1 = hard.has(j) ? (side < 0 ? j : j + 1) : Math.min(n - 1, j + 1);
    const tp = sub(P[i][j1], P[i][j0]), c = [ta[1] * tp[2] - ta[2] * tp[1], ta[2] * tp[0] - ta[0] * tp[2], ta[0] * tp[1] - ta[1] * tp[0]], l = Math.hypot(...c) || 1;
    return [c[0] / l, c[1] / l, c[2] / l];
  };
  for (let i = 0; i + 1 < S.length; i++) for (let j = 0; j + 1 < n; j++) {
    const mat = Array.isArray(mats) ? mats[j] : mats;
    if (!mat) continue;
    const q = [P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]];
    const uv = [[S[i].u, P[i][j][1]], [S[i + 1].u, P[i + 1][j][1]], [S[i + 1].u, P[i + 1][j + 1][1]], [S[i].u, P[i][j + 1][1]]];
    m.face(q, mat, uv, [nrm(i, j, 1), nrm(i + 1, j, 1), nrm(i + 1, j + 1, -1), nrm(i, j + 1, -1)]);
  }
  return P;
}

/** A flat cap closing a profile at one sample, facing along the line (dir +1) or against it (-1). */
function cap(s, pts, mat, dir) {
  const t = [-s.nz * dir, s.nx * dir], tri = earcut(pts.flat()), V = pts.map(([d, y]) => [s.x + s.nx * d, y, s.z + s.nz * d]);
  for (let k = 0; k < tri.length; k += 3) {
    let [a, b, c] = [tri[k], tri[k + 1], tri[k + 2]];
    const e1 = [V[b][0] - V[a][0], V[b][2] - V[a][2]], e2 = [V[c][0] - V[a][0], V[c][2] - V[a][2]], e1y = V[b][1] - V[a][1], e2y = V[c][1] - V[a][1];
    const nx = e1y * e2[1] - e1[1] * e2y, nz = e1[0] * e2y - e1y * e2[0];  // the x and z of e1 x e2
    if (nx * t[0] + nz * t[1] < 0) [b, c] = [c, b];
    m.face([V[a], V[b], V[c]], mat, [pts[a], pts[b], pts[c]].map(([d, y]) => [d * -dir, y]));
  }
}

/** Samples round a core from a0 to a1 (compass degrees, clockwise) on the spiral r(a). */
function around(c, a0, a1, r, step = 2.5) {
  const n = Math.max(2, Math.ceil((a1 - a0) / step)), out = [];
  let u = 0;
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * i / n, rad = a * Math.PI / 180, [x, z] = polar(c[0], c[1], r(a), a);
    if (i) u += Math.hypot(x - out[i - 1].x, z - out[i - 1].z);
    out.push({ x, z, nx: Math.sin(rad), nz: -Math.cos(rad), u, a });
  }
  return out;
}
/** Samples along a path in world metres; the outside lies on the side of (dz, -dx), as for kit walls. */
function along(path, step = 1.2) {
  const pts = smooth(path, step), w = walk(pts), n = Math.max(2, Math.round(w.total / step)), out = [];
  for (let i = 0; i <= n; i++) { const g = w.at(w.total * i / n); out.push({ x: g.x, z: g.z, nx: g.nx, nz: g.nz, u: w.total * i / n }); }
  for (let i = 1; i < n; i++) {                        // normals averaged over the neighbours, so the band bends smoothly
    const a = out[i - 1], b = out[i + 1], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz);
    out[i].nx = dz / l; out[i].nz = -dx / l;
  }
  return out;
}
const spiral = (a0, r0, a1, r1) => a => r0 + (r1 - r0) * (a - a0) / (a1 - a0);

// ---------------------------------------------------------------- the two profiles
// The upper band: the top strip that rises outwards to the rim, a rounded shoulder that leans out about a metre in the
// first three metres down, a dark soffit at its foot. ys: its foot, about 3.1 m below the rim (the ledges in the laser
// points lie at 17.0-18.3). The inner face stands on the roof.
function upperProfile(Y, ys) {
  const d = Y - ys, sh = [[0.16, 0.18], [0.38, 0.6], [0.62, 1.3], [0.82, 2.1], [0.95, 2.8]].filter(([, k]) => k < d - 0.05);
  const foot = 0.95 + 0.11 * Math.max(0, d - 2.8) - (d < 2.8 ? (2.8 - d) * 0.06 : 0);
  return [[-1.2, ROOF - 0.3], [-1.2, Y - 0.42], [-0.5, Y - 0.16], [0, Y], ...sh.map(([o, k]) => [o, Y - k]), [foot, ys], [foot - 2.3, ys]];
}
const UPPER_MATS = n => [PANEL, PANEL, PANEL, ...Array(n - 5).fill(PANEL), SOFFIT];

// The lower band: from a ledge at its top it leans out to the widest line at y 11, then turns in towards its foot, where
// it stands about 1.1 m inside the bulge (laser: ground seen under the overhang; photos). Two dark joints divide it into
// three bands (photos: joints near 14.6 and 10.2). The upper two lap like shingles: each leans out a little more towards
// its lower edge, which stands 0.32 m proud of the band below, with a dark step under it. bottom: where it ends; above
// the ground it ends with a soffit over a set-back glass storey.
const LAP = 0.32;
const lap = y => (y > 14.6 ? LAP * Math.min(1, Math.max(0, (17.6 - y) / 3)) : y > 10.2 ? LAP * (14.6 - y) / 4.4 : 0);
const lowerD = y => Math.max(-2.5, y > 11 ? -0.036 * (y - 11) ** 2 : -0.045 * (11 - y) ** 2) + lap(y);
function lowerProfile(ys, bottom) {
  const ys2 = ys + 0.02, out = [[lowerD(ys) - 2.0, ys2], [lowerD(ys), ys2]], J = [14.6, 10.2];
  const ladder = [16.0, 14.6 + 0.03, 14.6 - 0.03, 13.0, 11.6, 10.2 + 0.03, 10.2 - 0.03, 9.0, 7.8, 6.6, 5.5, 4.3, 3.0, BASE];
  const mats = [null];                                 // the ledge is drawn by the first segment (set below)
  for (const y of ladder) if (y < ys - 0.1 && y >= bottom - 1e-6) out.push([lowerD(y), y]);
  if (out.at(-1)[1] > bottom + 1e-6) out.push([lowerD(bottom), bottom]);
  if (bottom > BASE + 1e-6) out.push([lowerD(bottom) - 3.2, bottom]);
  for (let j = 1; j < out.length - 1; j++) { const y0 = out[j][1], y1 = out[j + 1][1]; mats.push(J.some(k => y0 > k && y1 < k && y0 - y1 < 0.1) ? JOINT : y0 === y1 ? SOFFIT : PANEL); }
  mats[0] = PANEL;
  return { pts: out, mats };
}

// ---------------------------------------------------------------- the plates of both cores, from the laser points
// Upper plates: rim radius r(a) and rim height y(a) fitted to the highest point of the shell along each ray (survey
// grid, 1 degree steps, rms 0.1-0.4 m). Lower plates: radius of the widest line, fitted to the last point above 9 m.
// a0, a1: the angles drawn, a little beyond the measured ends where a plate runs on hidden behind its neighbour.
// caps: which ends show a glazed slot (0: start, 1: end).
const W_UP = [
  { a0: 141, a1: 199, r: spiral(146, 16.36, 196, 18.97), y: spiral(146, 20.37, 196, 21.44), caps: [1, 1] },
  { a0: 195, a1: 222, r: spiral(200, 16.3, 220, 18.4), y: spiral(201, 21.01, 220, 20.51), caps: [0, 1] },
  { a0: 218, a1: 291, r: spiral(225, 16.41, 288, 18.28), y: spiral(225, 19.82, 288, 20.85), caps: [0, 1] },
  { a0: 287, a1: 343, r: spiral(293, 15.23, 336, 16.07), y: spiral(293, 20.83, 336, 21.26), caps: [0, 0] },
  { a0: 339, a1: 373, r: spiral(341, 16.6, 368, 16.66), y: spiral(341, 21.29, 368, 20.21), caps: [1, 1] },
];
const W_LOW = [
  { a0: 137, a1: 179, r: spiral(137, 18.01, 177, 20.83), bottom: 5.7, caps: [1, 1] },
  { a0: 175, a1: 205, r: () => 20.17, bottom: 5.7, caps: [0, 1] },
  { a0: 203, a1: 220, r: () => 20.17, bottom: BASE, caps: [1, 1] },
  { a0: 216, a1: 263, r: spiral(223, 17.85, 261, 21.75), bottom: BASE, caps: [0, 1] },
  { a0: 259, a1: 291, r: spiral(265, 20.34, 289, 20.19), bottom: BASE, caps: [0, 1] },
  { a0: 287, a1: 339, r: spiral(293, 17.22, 337, 19.93), bottom: BASE, caps: [0, 1] },
  { a0: 335, a1: 380, r: spiral(341, 18.4, 368, 18.86), bottom: BASE, caps: [0, 1], depth1: 4.2 },
];
const E_UP = [
  { a0: 308, a1: 406, r: spiral(304, 13.85, 404, 14.05), y: a => 20.7 - 0.00018 * (a - 366) ** 2, caps: [1, 1] },
  { a0: 42, a1: 126, r: spiral(50, 11.85, 123, 14.38), y: spiral(50, 19.75, 123, 20.59), caps: [0, 1] },
  { a0: 122, a1: 187, r: spiral(128, 12.56, 183, 15.67), y: spiral(128, 20.1, 183, 20.82), caps: [0, 1] },
];
const E_LOW = [
  { a0: 299, a1: 406, r: () => 16.6, bottom: BASE, caps: [1, 1], depth0: 3.2 },
  { a0: 42, a1: 105, r: spiral(50, 14.05, 103, 16.88), bottom: BASE, caps: [0, 1] },
  { a0: 101, a1: 128, r: spiral(105, 15.85, 126, 16.77), bottom: BASE, caps: [0, 1] },
  { a0: 124, a1: 168, r: spiral(130, 14.63, 167, 18.14), bottom: BASE, caps: [0, 1] },
  { a0: 164, a1: 201, r: () => 17.24, bottom: BASE, caps: [0, 1], depth1: 3.4 },
];
const norm = a => ((a % 360) + 360) % 360;
const covers = (p, a) => { const b = norm(a - p.a0); return b <= p.a1 - p.a0 + 1e-6; };
const unwrap = (p, a) => p.a0 + norm(a - p.a0);
/** The foot of the upper band above angle a: the lowest of the upper plates there (the lower band's top). */
const footAt = (ups, a) => { let ys = Infinity; for (const p of ups) if (covers(p, a)) ys = Math.min(ys, p.y(unwrap(p, a)) - 3.1); return ys === Infinity ? 17.2 : ys; };

function core(c, ups, lows) {
  for (const p of ups) {
    const S = around(c, p.a0, p.a1, p.r), prof = i => upperProfile(p.y(S[i].a), p.y(S[i].a) - 3.1);
    const n = prof(0).length;
    // the upper band is out of reach: thin
    m.thin(() => {
      sweep(S, prof, UPPER_MATS(n), new Set([1, 3, n - 2]));
      if (p.caps[0]) cap(S[0], prof(0), SLOT, -1);
      if (p.caps[1]) cap(S.at(-1), prof(S.length - 1), SLOT, 1);
    });
  }
  for (const p of lows) {
    const S = around(c, p.a0, p.a1, p.r), prof = i => lowerProfile(footAt(ups, S[i].a), p.bottom).pts;
    // the profile must keep its number of points along the plate: take the ledder of the highest foot and clamp
    const tops = S.map(s => footAt(ups, s.a)), hi = Math.max(...tops), ref = lowerProfile(hi, p.bottom);
    const fixed = i => {
      const ys = tops[i];
      return ref.pts.map(([d, y], j) => {
        if (j < 2) return [j === 0 ? lowerD(ys) - 2.0 : lowerD(ys), ys + 0.02];
        if (j === ref.pts.length - 1 && p.bottom > BASE) return [lowerD(p.bottom) - 3.2, p.bottom];
        const yy = Math.min(y, ys - 0.02 * (ref.pts.length - j));
        return [lowerD(yy), yy];
      });
    };
    const steps = ref.mats.flatMap((mt, j) => (mt === JOINT ? [j, j + 1] : []));   // sharp edges round the dark steps
    sweep(S, fixed, ref.mats, new Set([1, ref.pts.length - 2, ...steps]));
    const close = (pts, depth) => [...pts.slice(1, p.bottom > BASE ? -1 : undefined), ...pts.slice(1, p.bottom > BASE ? -1 : undefined).reverse().map(([d, y]) => [d - depth, y])];
    if (p.caps[0]) cap(S[0], close(fixed(0), p.depth0 ?? 2.6), SLOT, -1);
    if (p.caps[1]) cap(S.at(-1), close(fixed(S.length - 1), p.depth1 ?? 2.6), SLOT, 1);
  }
}
core(WC, W_UP, W_LOW);
core(EC, E_UP, E_LOW);

// dark walls inside the cores, so that no gap between plates shows the sky
for (const [c, r] of [[WC, 12.6], [EC, 11.4]]) m.wall(arcPts(c, r, 48), BASE, ROOF - 0.05, SOFFIT, { closed: true, round: true });
function arcPts(c, r, n, a0 = 0, a1 = 360) { const out = []; for (let i = 0; i < n; i++) out.push(polar(c[0], c[1], r, a0 + (a1 - a0) * i / n)); return out; }

// ---------------------------------------------------------------- the waists
// North: the entrance. A band of the skin spans between the cores at the top (lip 20.1, laser), its foot sloping out to
// the glass wall below it (laser: 17.3 at z 403); the glass wall runs down to the flat canopy (top 10.8-11.4, LoD2 and
// laser), under which the entrance doors stand on the LoD2 outline. The band runs on into both cores, hidden.
const NORTH = [[175.6, 404.0], [177.24, 404.1], [179.5, 404.4], [182, 404.6], [184.5, 404.6], [186.8, 404.2], [188.6, 403.3], [189.8, 402.1], [190.6, 400.8], [191.2, 399.6]];
// South: full-height glass from the sunken court (2.9) to the band at the top (lip 20.0-20.1), on the LoD2 outline.
const SOUTH = [[198.5, 425.2], [196.8, 424.6], [195.0, 423.9], [192.5, 423.5], [190.0, 423.6], [188.2, 424.4], [186.7, 425.6], [185.5, 427.0], [184.3, 428.6], [183.2, 429.6]];
const waistBand = (S, prof, hard) => m.thin(() => sweep(S, () => prof, [PANEL, PANEL, PANEL, PANEL, PANEL, PANEL, PANEL, SOFFIT], hard));
const SN = along(NORTH), SS = along(SOUTH);
waistBand(SN, [[-1.2, ROOF - 0.3], [-1.2, 19.68], [-0.5, 19.94], [0, 20.1], [0.3, 19.65], [0.75, 18.85], [1.2, 17.9], [1.45, 17.3], [1.1, 17.3]], new Set([1, 3, 7]));
waistBand(SS, [[-1.2, ROOF - 0.3], [-1.2, 19.62], [-0.5, 19.88], [0, 20.05], [0.22, 19.75], [0.4, 19.2], [0.5, 18.75], [0.55, 18.6], [0.2, 18.6]], new Set([1, 3, 7]));
m.thin(() => sweep(SN, () => [[1.35, 17.3], [1.35, 11.2]], [GLASS]));
// the south glass: the shader's transoms (every 3.6 m from y 2.9) fall on the floors; solid where the player can reach it
sweep(SS, () => [[0.42, 18.6], [0.42, 2.85]], [GLASS]);
// a light band across it at the first floor, over the court storey (photo BX-01)
m.thin(() => sweep(SS, () => [[0.42, 6.35], [0.75, 6.35], [0.75, 5.75], [0.42, 5.75]], 'esosupernovaCornice', new Set([1, 2])));

// the canopy over the entrance: the aerial photo's outline (its tip at 186.6, 396.4), top 11.2, a fascia 1.2 m deep; the
// lettering "ESO Supernova" with the logo on its front (photo BX-22)
const CANOPY = [[177.0, 402.6], [177.0, 400.6], [178.5, 400.0], [181.0, 399.3], [183.5, 398.4], [185.4, 397.3], [186.6, 396.5], [187.6, 396.9], [188.6, 398.3], [189.4, 400.2], [189.9, 401.9], [186.9, 402.85], [180.2, 402.95]];
{
  const ring = clockwise(CANOPY);
  m.slab(ring, 11.2, 'esosupernovaCornice');
  m.slab(ring, 10.0, 'esosupernovaCornice', { down: true });
  m.wall(ring, 10.0, 11.2, PANEL, { closed: true });
}
// the entrance front under the canopy: glass, two pairs of doors
m.wall([[180.2, 402.95], [186.9, 402.85]], 5.5, 10.0, GLASS, { openings: [{ s0: 1.6, s1: 3.2, y0: 6.3, y1: 8.6, depth: 0.12, mat: 'glassDoor' }, { s0: 3.6, s1: 5.2, y0: 6.3, y1: 8.6, depth: 0.12, mat: 'glassDoor' }], v0: 2.9 });

// ---------------------------------------------------------------- the west core's basement storey on the sunken court
// under the plates that end at 5.7 (photos BX-01, upr_IMG_5794: a glazed strip with blinds along the court)
sweep(around(WC, 137, 203, spiral(137, 15.6, 203, 17.8)), () => [[0, 5.75], [0, 2.85]], [GLASS]);

// ---------------------------------------------------------------- roofs: the deck, green roofs, the pavilion and the star roof
const ringAt = (c, ups, rIn) => {                      // the roof's edge round a core: under the inner face of the outermost plate
  const pts = [];
  for (let a = 0; a < 360; a += 2) { let r = rIn; for (const p of ups) if (covers(p, a)) r = Math.max(r, p.r(unwrap(p, a)) - 0.7); pts.push(polar(c[0], c[1], r, a)); }
  return pts;
};
const close = r => [...r, r[0]];
const disc = (c, r, n = 64) => close(arcPts(c, r, n));
const sector = (c, a0, a1, R = 40) => { const pts = [c]; for (let a = a0; a <= a1 + 1e-6; a += 5) pts.push(polar(c[0], c[1], R, a)); return close(pts); };
const waistPoly = [...offset(smooth(NORTH.slice(1, -1), 1.2), -0.6), ...offset(smooth(SOUTH.slice(1, -1), 1.2), -0.6)];
const roofArea = polygonClipping.difference(
  polygonClipping.union([close(ringAt(WC, W_UP, 13.4))], [close(ringAt(EC, E_UP, 11.8))], [close(waistPoly)]),
  [disc(WC, 12.3)], [disc(EC, 8.6)]);
const green = polygonClipping.intersection(roofArea, polygonClipping.union([sector(WC, 140, 335)], [sector(EC, -25, 178)]));
const deck = polygonClipping.difference(roofArea, green);
const slabs = (mp, y, mat) => { for (const poly of mp) m.slab(poly[0].slice(0, -1), y, mat, { holes: poly.slice(1).map(h => h.slice(0, -1)) }); };
m.thin(() => {
  slabs(deck, ROOF, 'esosupernovaDeck');
  slabs(green, ROOF - 0.02, 'sedum');

  // the pavilion on the west core: glass walls under a light cornice (photo upr_IMG_5600), a green roof that rises to the
  // middle (laser: 22.8 at the edge, 23.2 at the centre), vent boxes and skylights on it (aerial photo)
  const g = arcPts(WC, 12.3, 64), cor = arcPts(WC, 12.95, 64), inn = arcPts(WC, 12.4, 64);
  m.wall(g, ROOF, 22.55, GLASS, { closed: true, round: true, v0: ROOF - 0.9 });
  m.slab(cor, 22.55, 'esosupernovaCornice', { down: true, holes: [g] });
  m.wall(cor, 22.55, 23.3, 'esosupernovaCornice', { closed: true, round: true });
  m.slab(cor, 23.3, 'esosupernovaCornice', { holes: [inn] });
  m.wall(inn, 22.95, 23.3, 'esosupernovaCornice', { closed: true, round: true, back: true });
  m.slab(inn, (x, z) => 23.2 - 0.035 * Math.hypot(x - WC[0], z - WC[1]), 'sedum');
  for (const [x, z, w, h] of [[172.3, 408.6, 1.5, 0.9], [182.8, 418.2, 1.5, 0.9], [179.7, 427.1, 1.4, 0.8], [168.6, 425.6, 0.9, 0.5], [165.8, 418.7, 0.9, 0.5], [176.8, 413.2, 0.8, 0.4]]) m.box([x, 22.9 + h / 2, z], [w, h, w], w > 1 ? 'whitePanel' : 'glassWhite', 20);

  // the star roof: a flat cap of glass, 16.5 m across on a light upstand (top 19.85), apex 21.85: a sphere of 18 m radius.
  // Every facet is one pane, so the shader's frames fall on its edges (the real panes are triangles).
  const R0 = 8.25, top = 21.85, base = 19.85, Rs = (R0 ** 2 + (top - base) ** 2) / (2 * (top - base)), cy = top - Rs, th = Math.asin(R0 / Rs);
  m.wall(arcPts(EC, 8.6, 64), ROOF, base, 'esosupernovaCornice', { closed: true, round: true });
  m.slab(arcPts(EC, 8.6, 64), base, 'esosupernovaCornice', { holes: [arcPts(EC, R0, 64)] });
  const RINGS = 5, SEG = 30, P = (k, i) => { const t = th * k / RINGS, a = 360 * i / SEG + (k % 2) * 180 / SEG, r = Rs * Math.sin(t), [x, z] = polar(EC[0], EC[1], r, a); return [x, cy + Rs * Math.cos(t), z]; };
  for (let k = 0; k < RINGS; k++) for (let i = 0; i < SEG; i++) {
    const q0 = P(k, i), q1 = P(k, i + 1), r0 = P(k + 1, i), r1 = P(k + 1, i + 1);
    m.face([q0, r1, r0], 'esosupernovaDome', [[0, 1.6], [1.6, 0], [0, 0]]);
    if (k) m.face([q0, q1, r1], 'esosupernovaDome', [[0, 1.6], [1.6, 1.6], [1.6, 0]]);
  }

  // four white vent boxes with low round steel cowls round the star roof (aerial and drone photos; laser: top 20.2-20.4)
  for (const [x, z, yaw] of [[192.5, 403.6, 45], [207.4, 404.0, -40], [208.5, 417.4, 50], [194.1, 421.0, -30]]) {
    m.box([x, ROOF + 0.55, z], [1.4, 1.1, 1.2], 'whitePanel', yaw);
    m.column(x, z, 0.3, ROOF + 1.1, ROOF + 1.32, 'greySteel', 10);
  }

  // stainless railings with a mesh infill along the deck (photos BX-35, upr_IMG_5600): inside the waist bands, along the
  // plates beside the deck and round the deck side of the star roof
  const railLine = (S, d) => S.map(s => [s.x + s.nx * d, s.z + s.nz * d]);
  rail(railLine(SN.slice(2, -2), -1.5));
  rail(railLine(SS.slice(2, -2), -1.5).reverse());
  rail(railLine(around(WC, 339, 372, W_UP[4].r), -1.5));
  rail(railLine(around(EC, 308, 332, E_UP[0].r), -1.5));
  rail(railLine(around(EC, 176, 186, E_UP[2].r), -1.5));
  rail(arcPts(EC, 8.95, 31, 180, 335).concat([polar(EC[0], EC[1], 8.95, 335)]));
});

/** A railing 1.1 m tall on the deck along a line: a round top rail, posts every 1.6 m or so, the mesh as light glass. */
function rail(line, y = ROOF, h = 1.1) {
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 0.05) continue;
    m.tube([a[0], y + h, a[1]], [b[0], y + h, b[1]], 0.025, 'greySteel', 5);
    const q = [[a[0], y + 0.05, a[1]], [b[0], y + 0.05, b[1]], [b[0], y + h - 0.05, b[1]], [a[0], y + h - 0.05, a[1]]], uv = [[0, 0], [L, 0], [L, 1], [0, 1]];
    m.face(q, 'railGlass', uv); m.face(q.slice().reverse(), 'railGlass', uv.slice().reverse());
  }
  const w = walk(line);
  for (let s = 0; s <= w.total + 1e-6; s += w.total / Math.max(1, Math.round(w.total / 1.6))) { const p = w.at(Math.min(s, w.total)); m.beam([p.x, y, p.z], [p.x, y + h, p.z], 0.05, 0.05, 'greySteel', { ends: false }); }
}

// ---------------------------------------------------------------- the lettering on the canopy: "ESO Supernova" and the logo
// Strokes in a box 1 wide and 1 tall (lower case 0.7). Seen from the north (photo BX-22) the logo stands at the east end
// of the canopy's front and the name runs west from it, on the dark fascia.
const GLYPHS = {
  E: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.5], [0.8, 0.5]]], S: [[[1, 0.92], [0.85, 1], [0.15, 1], [0, 0.85], [0, 0.6], [0.15, 0.5], [0.85, 0.5], [1, 0.4], [1, 0.12], [0.85, 0], [0.15, 0], [0, 0.08]]],
  O: [[[0.2, 0], [0.8, 0], [1, 0.2], [1, 0.8], [0.8, 1], [0.2, 1], [0, 0.8], [0, 0.2], [0.2, 0]]],
  u: [[[0, 0.7], [0, 0.12], [0.15, 0], [0.85, 0], [1, 0.15]], [[1, 0.7], [1, 0]]], p: [[[0, -0.3], [0, 0.7]], [[0, 0.55], [0.2, 0.7], [0.85, 0.7], [1, 0.55], [1, 0.15], [0.85, 0], [0.2, 0], [0, 0.15]]],
  e: [[[0, 0.35], [1, 0.35], [1, 0.55], [0.85, 0.7], [0.15, 0.7], [0, 0.55], [0, 0.15], [0.15, 0], [0.9, 0]]], r: [[[0, 0], [0, 0.7]], [[0, 0.5], [0.25, 0.7], [0.8, 0.7]]],
  n: [[[0, 0], [0, 0.7]], [[0, 0.55], [0.2, 0.7], [0.85, 0.7], [1, 0.55], [1, 0]]], o: [[[0.15, 0], [0.85, 0], [1, 0.15], [1, 0.55], [0.85, 0.7], [0.15, 0.7], [0, 0.55], [0, 0.15], [0.15, 0]]],
  v: [[[0, 0.7], [0.5, 0], [1, 0.7]]], a: [[[0.1, 0.7], [0.85, 0.7], [1, 0.55], [1, 0]], [[1, 0.38], [0.15, 0.38], [0, 0.25], [0, 0.12], [0.15, 0], [0.85, 0], [1, 0.12]]],
};
{
  const front = walk(CANOPY.slice(1, 6)), H = 0.4, y0 = 10.42, wid = { ' ': 0.35, O: 0.95, E: 0.72, S: 0.75, r: 0.45, v: 0.7 };
  // s: metres from the east end of the front, read westwards; v: metres above the letters' foot
  const P = (s, v) => { const g = front.at(front.total - s); return [g.x + g.nx * 0.03, y0 + v, g.z + g.nz * 0.03]; };
  const N = s => { const g = front.at(front.total - s); return [g.nx, 0, g.nz]; };
  const stroke = (p, q, w = 0.05) => {
    const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, ox = -dy / l * w / 2, oy = dx / l * w / 2;
    const c = [[p[0] - ox, p[1] - oy], [q[0] - ox, q[1] - oy], [q[0] + ox, q[1] + oy], [p[0] + ox, p[1] + oy]];
    m.face(c.map(([s, v]) => P(s, v)), 'white', null, c.map(([s]) => N(s)));
  };
  m.thin(() => {
    let u = 1.0;
    const c = [u + 0.3, 0.5 * H], R = 0.3;              // the logo: a ring with a star of rays
    for (let i = 0; i < 16; i++) { const p = i / 16 * 2 * Math.PI, q = (i + 1) / 16 * 2 * Math.PI; stroke([c[0] + R * Math.cos(p), c[1] + R * Math.sin(p)], [c[0] + R * Math.cos(q), c[1] + R * Math.sin(q)], 0.06); }
    for (let i = 0; i < 4; i++) { const p = i / 4 * Math.PI; stroke([c[0] - R * 0.75 * Math.cos(p), c[1] - R * 0.75 * Math.sin(p)], [c[0] + R * 0.75 * Math.cos(p), c[1] + R * 0.75 * Math.sin(p)], 0.04); }
    u += 0.9;
    for (const ch of 'ESO Supernova') {
      const w = (wid[ch] ?? 0.62) * H;
      for (const line of GLYPHS[ch] ?? []) for (let k = 0; k + 1 < line.length; k++) stroke([u + line[k][0] * w, line[k][1] * H], [u + line[k + 1][0] * w, line[k + 1][1] * H]);
      u += w + 0.1;
    }
  });
}

// ---------------------------------------------------------------- the sunken court and the low wall on the south-west
// White upright cylinders stand in the court in front of the south glass, about 4.5 m tall (photos BX-01, upr_IMG_5794);
// what they are is not known.
for (const [x, z, h] of [[186.9, 428.9, 4.6], [188.0, 428.2, 4.9], [191.6, 426.3, 4.4]]) m.tube([x, 2.9, z], [x, 2.9 + h, z], 0.32, 'white', 12, { caps: true, r1: 0.26 });
// A low plinth faced with the panels along the south-west foot of the west core, top 7.65 (laser), wider at its north
// end (aerial photo), with a terrace at 6.8 between it and the shell (laser; photo upr_kh9a1127, left). Its purpose is
// not known; the emergency exit marked in OSM is at its south end.
{
  const A = [150.6, 420.2], B = [163.4, 437.3], L = Math.hypot(B[0] - A[0], B[1] - A[1]), inw = [(B[1] - A[1]) / L, -(B[0] - A[0]) / L];
  const At = (p, d) => [p[0] + inw[0] * d, p[1] + inw[1] * d];
  m.block([A, B, At(B, 0.9), At(A, 1.8)], 4.4, 7.65, { side: PANEL, top: 'esosupernovaCornice' });
  const ang = p => (Math.atan2(p[0] - WC[0], -(p[1] - WC[1])) * 180 / Math.PI + 360) % 360, arc = [];
  for (let a = ang(At(A, 1.8)); a >= ang(At(B, 0.9)) - 1e-6; a -= 3) {
    let r = 0;
    for (const p of W_LOW) if (covers(p, a)) r = Math.max(r, p.r(unwrap(p, a)) - 1.6);
    arc.push(polar(WC[0], WC[1], r, a));
  }
  m.block([At(A, 1.8), At(B, 0.9), ...arc.reverse()], 4.4, 6.8, { side: PANEL, top: 'plate' });
}

// ---------------------------------------------------------------- footprint and ground
// the outline at the foot of the lower plates (1.1 m inside the bulge), the basement glass on the court, the waist glass
{
  const foot = (c, lows, basement) => {
    const pts = [];
    for (let a = 0; a < 360; a += 2) {
      let r = 0;
      for (const p of lows) if (covers(p, a)) r = Math.max(r, p.bottom > BASE ? basement(unwrap(p, a)) : p.r(unwrap(p, a)) - 1.1);
      if (r) pts.push(polar(c[0], c[1], r, a));
    }
    return close(pts);
  };
  const waist = close([...offset(smooth(NORTH.slice(1, -1), 1.2), 1.35), ...offset(smooth(SOUTH.slice(1, -1), 1.2), 0.42)]);
  const all = polygonClipping.union([foot(WC, W_LOW, spiral(137, 15.6, 203, 17.8))], [foot(EC, E_LOW)], [waist]);
  for (const poly of all) m.foot.push(poly[0].slice(0, -1));
  // gravel along the foot of the shells (photos), light slabs in the sunken court (aerial photo), paving under the canopy
  const strip = (c, lows) => {
    for (const p of lows) {
      if (p.bottom > BASE) continue;
      const o = [], i = [];
      for (let a = p.a0; a <= p.a1 + 1e-6; a += 2) { o.push(polar(c[0], c[1], p.r(a) + 0.35, a)); i.push(polar(c[0], c[1], p.r(a) - 1.6, a)); }
      m.ground.push({ cls: 'gravel', poly: [...o, ...i.reverse()] });
    }
  };
  strip(WC, W_LOW); strip(EC, E_LOW);
  m.ground.push({ cls: 'slab', poly: [[185.6, 428.6], [187.6, 426.4], [190.2, 424.9], [194.6, 424.3], [196.6, 426.6], [196.6, 430.2], [194.6, 433.0], [191.8, 434.1], [188.0, 433.6], [185.8, 432.0], [185.2, 430.2]] });
  m.ground.push({ cls: 'paving', poly: CANOPY });
}

export default m;
