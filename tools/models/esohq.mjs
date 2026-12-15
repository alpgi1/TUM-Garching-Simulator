// esohq.mjs: the ESO headquarters, modelled by hand. Two models, because the two parts are built so differently:
//   esohq        the 1980 building (Fehling + Gogel): concave arcs round an X of top-lit halls, grey ribbed metal with
//                ribbon windows, the round block with its sedum roof and glass pyramid, the long ramp-bridge.
//   esohq-2013   the 2013 extension (Auer + Weber + Assoziierte): the office building of three round lobes whose upper
//                floors hang over a set-back ground floor, the round technical building, the glazed bridge on white
//                columns that forks from the old building to both.
// Sources and measurements: docs/buildings/eso-hq.md. Heights are world metres (470 m above sea level = 0).
import polygonClipping from 'polygon-clipping';
import { Model, polar, clockwise, offset, walk } from './kit.mjs';

const Y0 = 3.8;                                        // walls start below the lowest ground (4.1 on the south-west)
const FLOOR = 5.4, STOREY = 3.1;                       // the 1980 building: ground floor and storey height (four rows of windows under 17.9)
const close = r => [...r, r[0]];
const open = r => (r.length > 1 && r[0][0] === r.at(-1)[0] && r[0][1] === r.at(-1)[1] ? r.slice(0, -1) : r);
const circle = (c, r, n = 72, a0 = 0, a1 = 360) => { const out = []; for (let i = 0; i < n; i++) out.push(polar(c[0], c[1], r, a0 + (a1 - a0) * i / n)); return out; };
const arcPts = (c, r, a0, a1, step = 4) => { const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / step)), out = []; for (let i = 0; i <= n; i++) out.push(polar(c[0], c[1], r, a0 + (a1 - a0) * i / n)); return out; };
const annulus = (c, r0, r1, a0, a1) => close([...arcPts(c, r1, a0, a1), ...arcPts(c, r0, a1, a0)]);
const rect = (x0, z0, x1, z1) => close([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);

/** Walls round a polygon from polygon-clipping ([outer, ...holes], closed rings), facing out of it, to `top`.
 *  mat(a, b): the skin of the side from a to b; runs of one skin become one wall each. openings(length, skin). */
function walls(m, poly, top, mat, openings = () => []) {
  for (const [k, r] of poly.entries()) {
    let ring = clockwise(open(r));
    if (k) ring = ring.slice().reverse();               // a hole's walls face into the hole
    const n = ring.length, skins = ring.map((a, i) => mat(a, ring[(i + 1) % n]));
    const first = skins.findIndex((s, i) => s !== skins[(i + n - 1) % n]);
    if (first < 0) { m.wall(ring, Y0, top, skins[0], { closed: true, openings: openings(walk(close(ring)).total, skins[0]) }); continue; }
    for (let i = first, done = 0; done < n;) {
      const path = [ring[i % n]], skin = skins[i % n];
      do { i++; done++; path.push(ring[i % n]); } while (done < n && skins[i % n] === skin);
      m.wall(path, Y0, top, skin, { openings: openings(walk(path).total, skin) });
    }
  }
}

// ================================================================ esohq: the 1980 building
const old = new Model('esohq', { replaces: ['DEBY_LOD2_5284500', 'DEBY_LOD2_5284411'] });

// The LoD2 outline (it follows the laser within about 0.25 m), split below into parts of one height each.
const OUTLINE = [[189.7, 354.5], [191, 347.8], [207, 352.7], [217.1, 345.3], [216.7, 342.9], [212.1, 344.3], [211, 342.7], [212.9, 337.2], [212.4, 335.9], [211.2, 336.4], [209.9, 334.6], [210.9, 333.7], [210.1, 332.7], [204.3, 333.1], [204.7, 329.5], [206, 326.3], [208, 323.7], [211.5, 321.4], [215.7, 320.4], [215.7, 326.5], [217.2, 330.3], [222.5, 335], [222.8, 334], [229.4, 334.3], [229.7, 333.1], [231.5, 331.4], [232.6, 331.9], [235.2, 325.8], [236.2, 326.1], [235, 320.5], [231.1, 316.6], [234.7, 299], [240.9, 296.1], [242.5, 298.5], [241.1, 299.4], [239.6, 302.4], [239.8, 305.7], [241, 308.3], [238.6, 315.1], [240.8, 314.6], [242, 316.5], [240.1, 318.4], [245.5, 322.5], [243.3, 327.7], [243, 331.5], [244.4, 336.9], [246.4, 340], [249.2, 342.5], [252.6, 344.2], [256.3, 345], [260.1, 344.8], [259.7, 343.7], [263.3, 342.5], [264.1, 343.6], [266.4, 342.1], [269.4, 338.8], [271.6, 333.6], [276.8, 334.6], [276.3, 338.6], [280.9, 345.8], [284.8, 346.9], [283.7, 352.2], [280.1, 351.9], [275.6, 352.8], [271.7, 355], [268.7, 358.1], [266.5, 363.6], [266.6, 370.2], [268.8, 374.7], [272.6, 378.6], [268.6, 384.3], [270.3, 386], [265.8, 388.9], [260.9, 390.4], [253.6, 389.9], [248.9, 387.8], [245.1, 384.7], [242.2, 380.6], [239.4, 380.8], [239.1, 379.1], [235.5, 380.3], [234.4, 378.5], [235.9, 374.4], [234.6, 373.9], [231.1, 375.4], [233.8, 380], [224.7, 383.8], [219.1, 384.6], [213.6, 384.3], [205.6, 381.7], [198.8, 377], [193.5, 370.5], [191.3, 365.5], [190.2, 361.2]];
const RB = [217, 356];                                 // the round block's centre (the glass pyramid on the aerial photo, the radial sections)

// Parts in order, each the rest of the outline inside its shape; heights are the laser's roof levels (see the doc).
// skin: 'rib' grey ribbed metal with ribbon windows, 'white' white panels with ribbon windows. top: roof level.
const PARTS = [
  { name: 'light well', shape: annulus(RB, 17.6, 20.6, 135, 268), top: null },
  { name: 'outer ring', shape: annulus(RB, 20.6, 28.6, 132, 296), top: 8.1, skin: 'rib' },
  { name: 'inner ring', shape: annulus(RB, 14.6, 17.6, 132, 300), top: 7.9, skin: 'white' },
  { name: 'drum, north-east terrace', shape: annulus(RB, 8.7, 14.6, 5, 118), top: 9.9, skin: 'white' },
  { name: 'drum', shape: close(circle(RB, 14.6)), top: 11.25, skin: 'white', roof: 'esohqDrumSedum' },
  { name: 'court', shape: rect(240.5, 361.5, 247.5, 368.5), top: 8.8, skin: 'rib' },
  { name: 'north-west stair tower', shape: rect(212, 329, 220, 337.5), top: 19.8, skin: 'white' },
  { name: 'north-west wing', shape: rect(200, 316, 220, 337.5), top: 17.9, skin: 'rib' },
  { name: 'north arm, low', shape: rect(226, 290, 250, 307), top: 12.9, skin: 'rib' },
  { name: 'north arm, high', shape: rect(236.5, 307, 250, 321), top: 19.3, skin: 'white' },
  { name: 'north-east wing', shape: rect(258, 326, 292, 341.5), top: 19.5, skin: 'rib' },
  { name: 'east arc and south wing', shape: close([[256, 341.5], [292, 341.5], [292, 396], [228, 396], [228, 370.5], [257.5, 370.5], [257.5, 353]]), top: 22.9, skin: 'rib' },
  { name: 'halls and arms', shape: null, top: 16.4, skin: 'rib' },
];
{
  let rest = [[close(OUTLINE)]];
  const built = [];
  for (const p of PARTS) {
    const part = p.shape ? polygonClipping.intersection(rest, [[p.shape]]) : rest;
    if (p.shape) rest = polygonClipping.difference(rest, [[p.shape]]);
    if (p.top === null) continue;
    // The ribbed parts turn white with taller windows where they face the round block within 42 m, and on the south
    // wing's bulge over the garden west of the bridge (photo dsc_0602: white spandrel bands round the garden courts;
    // the 2016 drone view and dsc_0604: ribbed metal on the outer sides).
    const skin = (a, b) => {
      if (p.skin === 'white') return 'esohqWhite';
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L], M = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const v = [RB[0] - M[0], RB[1] - M[1]], d = Math.hypot(v[0], v[1]);
      if (d < 42 && (n[0] * v[0] + n[1] * v[1]) / d > 0.3) return 'esohqWhite';
      return M[0] > 238 && M[0] < 266 && M[1] > 372 && n[1] > 0.2 ? 'esohqWhite' : 'esohqRib';
    };
    // ribbon windows: one band per storey, set above each floor (ribbed walls 1.4 m tall from 0.9 m, white walls 1.7 m from
    // 0.7 m), while it stays 0.6 m under the roof; the ground floor's flush, so that no ledge lies where the ground runs
    // up to the wall
    const bands = (total, side) => {
      const out = [], [sill, h] = side === 'esohqWhite' ? [0.7, 1.7] : [0.9, 1.4];
      for (let y = FLOOR + sill; y + h < p.top - 0.6; y += STOREY) out.push({ s0: 0, s1: total, y0: y, y1: y + h, depth: y < 8 ? 0 : 0.1, mat: 'esohqWindow', side });
      return out;
    };
    for (const poly of part) {
      if (Math.abs(ringArea(poly[0])) < 2) continue;    // slivers where the shapes cut the outline
      walls(old, poly, p.top + 0.45, skin, bands);
      const [outer, ...holes] = poly.map(r => clockwise(open(r)));
      old.slab(outer, p.top, p.roof ?? 'gravel', { holes });
      old.wall(outer, p.top, p.top + 0.45, 'esohqCoping', { closed: true, back: true });  // the parapet's inner face
      for (const h of holes) old.wall(h.slice().reverse(), p.top, p.top + 0.45, 'esohqCoping', { closed: true, back: true });
      built.push(poly);
    }
  }
  // footprint for the map and the ground: everything built
  for (const poly of polygonClipping.union(...built.map(p => [p]))) old.foot.push(open(poly[0]));
}
function ringArea(r) { let a = 0; for (let i = 0; i + 1 < r.length; i++) a += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; return a / 2; }

// The round block's sedum roof: an octagonal glass pyramid in the middle (apex 13.6, laser) and a ring of round
// skylights (photo dsc_0602).
old.thin(() => {
  const base = 11.25, apex = 13.6, R = 3.6, top = [RB[0], apex, RB[1]];
  for (let i = 0; i < 8; i++) {
    const [ax, az] = polar(RB[0], RB[1], R, 22.5 + i * 45), [bx, bz] = polar(RB[0], RB[1], R, 22.5 + (i + 1) * 45), L = Math.hypot(bx - ax, bz - az);
    old.face([[bx, base, bz], [ax, base, az], top], 'esohqPyramid', [[L, 0], [0, 0], [L / 2, 2.9]]);
  }
  for (let i = 0; i < 8; i++) { const [x, z] = polar(RB[0], RB[1], 7.6, i * 45); old.column(x, z, 0.45, base, base + 0.4, 'glassWhite', 10); }
});

// The stair hall's glazed ridge on the roof of the halls (laser: a strip at 17.4-18.6 from 241.5, 346 to 248.5, 363.5)
old.thin(() => {
  const A = [241.5, 346], B = [248.5, 363.5], L = Math.hypot(B[0] - A[0], B[1] - A[1]), t = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], n = [t[1], -t[0]];
  const y0 = 16.85, y1 = 18.4, P = (p, d, y) => [p[0] + n[0] * d, y, p[1] + n[1] * d];
  old.face([P(B, 1.3, y0), P(A, 1.3, y0), P(A, 0, y1), P(B, 0, y1)], 'esohqPyramid', [[L, 0], [0, 0], [0, 2], [L, 2]]);
  old.face([P(A, -1.3, y0), P(B, -1.3, y0), P(B, 0, y1), P(A, 0, y1)], 'esohqPyramid', [[0, 0], [L, 0], [L, 2], [0, 2]]);
  old.face([P(A, 1.3, y0), P(A, -1.3, y0), P(A, 0, y1)], 'esohqPyramid', [[2.6, 0], [0, 0], [1.3, 1.5]]);
  old.face([P(B, -1.3, y0), P(B, 1.3, y0), P(B, 0, y1)], 'esohqPyramid', [[2.6, 0], [0, 0], [1.3, 1.5]]);
});

// A low wall in OpenStreetMap runs 0.5-0.8 m off the south facade, along a sunken strip at the wall's foot (the terrain
// shows it); a grating at the wall's top closes the gap, so that nobody drops into it and stays there.
{
  const LINE = [[257.33, 390.88, 6.64], [253.04, 390.22, 7.78], [249.58, 388.82, 8.04], [246.77, 387.03, 7.01], [244.66, 384.51, 7.9], [243.29, 382.42, 9.16], [242.64, 380.78, 9.76]];
  const inward = LINE.map((p, i) => {                  // towards the building: the line runs west with the facade on its right
    const a = LINE[Math.max(0, i - 1)], b = LINE[Math.min(LINE.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    return [-dz / l, dx / l];
  });
  for (let i = 0; i + 1 < LINE.length; i++) {
    const [a, b] = [LINE[i], LINE[i + 1]], F = k => [LINE[k][0] + inward[k][0] * 1.1, LINE[k][1] + inward[k][1] * 1.1];
    const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
    const y = (x, z) => a[2] + (b[2] - a[2]) * Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)) - 0.02;
    old.slab([[a[0], a[1]], [b[0], b[1]], F(i + 1), F(i)], y, 'greySteel');
  }
}

// Entrance doors at the top of the ramp, on the first floor (reception node in OSM at 230.2, 331.8)
{
  const a = [229.7, 333.1], b = [231.5, 331.4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L];
  const P = (t, y) => [a[0] + (b[0] - a[0]) * t + n[0] * 0.04, y, a[1] + (b[1] - a[1]) * t + n[1] * 0.04];
  old.face([P(0.85, 9.3), P(0.15, 9.3), P(0.15, 11.7), P(0.85, 11.7)], 'glassDoor', [[L * 0.7, 0], [0, 0], [0, 2.4], [L * 0.7, 2.4]]);
}

// The ramp-bridge: visitors walk up from the north-west to the first-floor foyer. Laser: the deck rises from 6.5 at its
// foot (on an embankment as far as the terrain's drop at s 30) to 9.2 at the landing (LoD2 5284411, a nine-sided
// platform), 9.3 at the doors; white walls 1.1 m high on both sides (photo: the 2016 drone view); white piers under the
// part that bridges the drive.
{
  const R0 = [190.9, 271.5], R1 = [226.1, 325.2], L = Math.hypot(R1[0] - R0[0], R1[1] - R0[1]), t = [(R1[0] - R0[0]) / L, (R1[1] - R0[1]) / L], n = [t[1], -t[0]];
  const end = L - 2.9;                                 // where the ramp meets the landing
  const W = 1.5, deck = s => 6.5 + (9.25 - 6.5) * s / end, P = (s, d) => [R0[0] + t[0] * s + n[0] * d, R0[1] + t[1] * s + n[1] * d];
  const LANDING = [[222.9, 325], [222.9, 323.8], [225.8, 322], [228.5, 323.9], [229, 326.1], [228.6, 327.2], [226.7, 328.5], [225.5, 328.4], [223.6, 327.1]];
  const yAt = (x, z) => { const s = (x - R0[0]) * t[0] + (z - R0[1]) * t[1]; return deck(Math.max(0, Math.min(end, s))); };
  const ramp = [P(0, -W), P(0, W), P(end, W), P(end, -W)];
  old.slab(ramp, yAt, 'plate');
  old.slab(ramp, (x, z) => yAt(x, z) - 0.45, 'concrete', { down: true });
  const CLOSED = 30;                                   // closed down to the ground as far as the embankment and the low part go
  for (const d of [-W, W]) {
    const along = (s0, s1) => (d > 0 ? [P(s0, d), P(s1, d)] : [P(s1, d), P(s0, d)]);   // outside faces away from the deck
    old.wall(along(0, CLOSED), Y0, (x, z) => yAt(x, z) + 1.1, 'concrete');
    old.wall(along(CLOSED, end), (x, z) => yAt(x, z) - 0.45, (x, z) => yAt(x, z) + 1.1, 'concrete');
    old.wall(along(0, end).reverse(), (x, z) => yAt(x, z), (x, z) => yAt(x, z) + 1.1, 'concrete');
    old.slab([P(0, d - 0.1), P(0, d + 0.1), P(end, d + 0.1), P(end, d - 0.1)], (x, z) => yAt(x, z) + 1.1, 'whiteSteel');
  }
  // the closed part's end walls under the deck (where the piers begin), and the foot of the ramp
  old.wall([P(CLOSED, W), P(CLOSED, -W)], Y0, deck(CLOSED) - 0.45, 'concrete');
  old.wall([P(0, -W), P(0, W)], Y0, deck(0), 'concrete');
  for (let s = CLOSED + 6; s < end; s += 8) { const [x, z] = P(s, 0); old.column(x, z, 0.3, Y0, deck(s) - 0.45, 'white', 12); }
  // the landing: a platform at 9.25 with the same walls, open towards the ramp and the doors
  old.slab(LANDING, 9.25, 'plate');
  old.slab(LANDING, 8.8, 'concrete', { down: true });
  old.wall(clockwise(LANDING), 8.8, 9.25, 'concrete', { closed: true });
  for (const k of [0, 2, 3, 4, 6, 7, 8]) {             // open to the ramp (edge 1) and to the doors (edge 5)
    const a = LANDING[k], b = LANDING[(k + 1) % 9];
    old.wall([a, b], 9.25, 10.35, 'concrete');
    old.wall([b, a], 9.25, 10.35, 'concrete');
  }
  for (const p of [[225.8, 325.2]]) old.column(p[0], p[1], 0.35, Y0, 8.8, 'white', 12);
  // from the landing to the doors
  const D0 = [227.6, 327.9], D1 = [230.5, 332.1], dl = Math.hypot(D1[0] - D0[0], D1[1] - D0[1]), dt = [(D1[0] - D0[0]) / dl, (D1[1] - D0[1]) / dl], dn = [dt[1], -dt[0]];
  const Q = (s, d) => [D0[0] + dt[0] * s + dn[0] * d, D0[1] + dt[1] * s + dn[1] * d];
  old.slab([Q(0, -1.4), Q(0, 1.4), Q(dl, 1.4), Q(dl, -1.4)], 9.28, 'plate');
  old.slab([Q(0, -1.4), Q(0, 1.4), Q(dl, 1.4), Q(dl, -1.4)], 8.8, 'concrete', { down: true });
  for (const d of [-1.4, 1.4]) { const line = d > 0 ? [Q(0, d), Q(dl, d)] : [Q(dl, d), Q(0, d)]; old.wall(line, 8.8, 10.38, 'concrete'); old.wall(line.slice().reverse(), 9.28, 10.38, 'concrete'); }
}

// ================================================================ esohq-2013: the extension, its technical building and the bridge
// LoD2 107614228 lumps the three into one outline (it fits the office building within about 0.5 m); the parts are
// taken from it. 108858976, a one-storey building in LoD2 north of the technical building, is not there any more
// (aerial photo 2025 and laser 2022 show lawn and trees), so it is replaced by nothing.
const ext = new Model('esohq-2013', { replaces: ['DEBY_LOD2_107614228', 'DEBY_LOD2_108858976'] });
const EXT = [[254.9, 446.9], [255.7, 441], [259.7, 433], [263.9, 428.7], [269, 425.5], [274.7, 423.7], [280.6, 423.3], [286.5, 424.4], [293.7, 427.3], [300.2, 427.4], [293.9, 415], [294.3, 412.3], [293.3, 406.4], [289.7, 401.2], [285.4, 398.4], [282.3, 397.4], [276.3, 397.5], [273.8, 398.5], [261.7, 391.4], [258.5, 390.5], [264.2, 389.9], [272.1, 393.9], [277.9, 394.8], [283.7, 394.5], [290.2, 392.6], [296.7, 388.5], [300.7, 384.3], [303, 380.5], [306.3, 379.5], [305.2, 374.3], [306.8, 367.4], [310.6, 361.4], [314.7, 357.9], [321.3, 355.2], [328.4, 354.9], [335.2, 357], [340.9, 361.3], [344.8, 367.2], [345.9, 372.4], [344.3, 379.3], [340.5, 385.3], [336.4, 388.8], [333.2, 390.4], [328, 391.8], [322.7, 391.9], [319.2, 391.1], [314.3, 388.9], [310.2, 385.5], [307.4, 381.7], [302.7, 385.9], [298.1, 393.1], [296.4, 398.7], [296.2, 407.5], [298.9, 415.6], [302.1, 420.5], [306.3, 424.6], [309.7, 420.4], [314.3, 416.4], [317, 415], [323, 413.4], [329.1, 413.6], [334.9, 415.5], [337.5, 417.2], [341.9, 421.5], [344.8, 426.8], [346, 432.8], [345.4, 439], [343.9, 444], [344.8, 450], [347.1, 453.3], [353.2, 457], [357.7, 461.3], [359.4, 464], [361.3, 469.8], [361.7, 473], [360.7, 478.9], [358.8, 483], [356.4, 486.1], [351.1, 490.1], [344.4, 492], [340.1, 492], [336, 491.1], [329.8, 487.5], [325.4, 481.8], [323.6, 477.3], [323.1, 473.1], [324.1, 464.7], [322.8, 459], [320.1, 455.6], [316.3, 453.2], [309.8, 452.4], [305.7, 453.8], [302.2, 456.5], [295.8, 465.1], [291.1, 468.7], [282.6, 471.5], [276.6, 471.6], [268, 469], [263, 465.7], [260.9, 463.5], [259, 461.1], [256.3, 455.8], [255, 450]];
const COURTS = [
  [[267.6, 446.9], [268.1, 450.7], [269.7, 454.1], [273.4, 457.5], [277, 458.8], [280.8, 458.9], [284.6, 457.7], [287.7, 455.3], [289.8, 451.9], [285.5, 437.8], [282, 436.3], [276.9, 436.2], [272.3, 438.2], [269, 442]],
  [[334.3, 472.3], [334.8, 475.4], [336.3, 478.2], [338.9, 480.2], [342.1, 480.9], [345.3, 480.4], [348, 478.7], [349.8, 476], [350.3, 473.9], [350.1, 470.8], [349.2, 468.7], [345.9, 465.7], [336.2, 467.5], [335.1, 469.2]],
];
const WELLS = [[304.3, 439.9, 3.7], [333.7, 454.3, 2.9]];  // two round light wells through the roof
const OFFICE = [...EXT.slice(55), ...EXT.slice(0, 10)];
const BRIDGE = [...EXT.slice(9, 29), ...EXT.slice(48, 56)];
const TECH = [325.18, 371.49], TECH_R = 20.83;         // circle fit to the laser (the LoD2 outline is flattened on the north)

// ---------------------------------------------------------------- the office building
// The ground floor set back 2.4 m under the hanging upper floors, a light wall outside and glazed to the courtyards
// (photos eso1350a, dsc_0604); the upper floors
// behind anthracite fins turned 40 degrees; a dark fascia, a dark edge strip at 16.8 and the red-brown sedum roof at
// 17.9 (laser 16.7-16.9 and 17.9-18.0) set back 1.6 m; the middle lobe's round conference drum at 18.5.
{
  const outer = clockwise(OFFICE), courts = COURTS.map(c => clockwise(c));
  const GF = 9.3, UP = 16.2, EDGE = 16.8, ROOF = 17.9;
  ext.wall(offset(outer, -2.4, true), Y0, GF, 'esohqGround', { closed: true, v0: 5.4 });   // outside: a light closed wall with doors (photo eso1350a)
  ext.slab(outer, GF, 'esohqSoffit', { down: true, holes: [offset(outer, -2.4, true)] });
  ext.wall(outer, GF, UP, 'esohqGlass', { closed: true, v0: GF });
  ext.wall(outer, UP, EDGE + 0.1, 'esohqFascia', { closed: true });
  for (const c of courts) {
    const inward = c.slice().reverse();                // walls face into the courtyard
    ext.wall(offset(inward, -2.4, true), Y0, GF, 'esohqGroundGlass', { closed: true, v0: 5.4 });
    ext.slab(offset(c, 2.4, true), GF, 'esohqSoffit', { down: true, holes: [c] });
    ext.wall(inward, GF, UP, 'esohqGlass', { closed: true, v0: GF });
    ext.wall(inward, UP, EDGE + 0.1, 'esohqFascia', { closed: true });
  }
  ext.thin(() => {
    const top = offset(outer, -1.6, true), ctop = courts.map(c => offset(c, 1.6, true)), wells = WELLS.map(([x, z, r]) => circle([x, z], r, 24));
    ext.slab(outer, EDGE, 'esohqRoofEdge', { holes: [top] });
    courts.forEach((c, i) => ext.slab(ctop[i], EDGE, 'esohqRoofEdge', { holes: [c] }));
    ext.wall(top, EDGE, ROOF, 'esohqFascia', { closed: true });
    for (const c of ctop) ext.wall(c.slice().reverse(), EDGE, ROOF, 'esohqFascia', { closed: true });
    ext.slab(top, ROOF, 'esohqSedum', { holes: [...ctop, ...wells] });
    for (const w of wells) { ext.wall(w.slice().reverse(), GF + 0.1, ROOF, 'esohqGlass', { closed: true, round: true, v0: GF }); ext.slab(w, GF + 0.1, 'glassDark'); }
    // the conference drum in the middle lobe (aerial photo: a light disc with a glazed strip)
    const drum = circle([325.3, 433.2], 13.6, 48);
    ext.wall(drum, ROOF, 18.5, 'esohqFascia', { closed: true, round: true });
    ext.slab(drum, 18.5, 'esohqTechRoof');
    ext.box([326.5, 18.6, 437.5], [9, 0.2, 2.2], 'glassBlue', -38);
    // the fins: one every 1.35 m round every facade of the upper floors, 0.6 m deep, turned 40 degrees
    const FIN = 0.6, fins = ring => {
      const w = walk(close(ring)), n = Math.round(w.total / 1.35);
      for (let i = 0; i < n; i++) {
        const g = w.at(w.total * i / n), c = Math.cos(40 * Math.PI / 180), s = Math.sin(40 * Math.PI / 180);
        const d = [g.nx * c - g.nz * s, g.nz * c + g.nx * s], a = [g.x, g.z], b = [g.x + d[0] * FIN, g.z + d[1] * FIN];
        const q = [[b[0], GF + 0.05, b[1]], [a[0], GF + 0.05, a[1]], [a[0], UP, a[1]], [b[0], UP, b[1]]], uv = [[FIN, 0], [0, 0], [0, UP - GF], [FIN, UP - GF]];
        ext.face(q, 'esohqFin', uv); ext.face(q.slice().reverse(), 'esohqFin', uv.slice().reverse());
      }
    };
    fins(outer); for (const c of courts) fins(c.slice().reverse());
  });
  // footprint: the outline cut through the courtyards, so that no piece has a hole
  const cuts = [250, 278.8, 342.2, 366].map((x, i, a) => i ? rect(a[i - 1], 380, x, 495) : null).filter(Boolean);
  for (const box of cuts) for (const poly of polygonClipping.intersection([[close(outer), ...courts.map(close)]], [[box]])) ext.foot.push(open(poly[0]));
}

// ---------------------------------------------------------------- the technical building
// A black ribbed drum (photo dsc_0604). Laser: the middle, between chords at z 358 and 384, is roofed at 19.9 and glazed
// above the drum's rim (15.9); north and south of it plant yards at 14.2 inside the rim, with louvres and four white
// cooling units on the south.
{
  const ring = circle(TECH, TECH_R, 64), N = 358, S = 384;
  ext.wall(ring, Y0, 15.9, 'esohqTechRib', { closed: true, round: true });
  ext.thin(() => {
    ext.wall(ring, 14.2, 15.9, 'esohqTechRib', { closed: true, round: true, back: true });
    ext.slab(ring, 14.2, 'bitumen');
    const aN = Math.asin((TECH[1] - N) / TECH_R) * 180 / Math.PI, aS = Math.asin((S - TECH[1]) / TECH_R) * 180 / Math.PI;
    const east = arcPts(TECH, TECH_R - 0.02, 90 - aN, 90 + aS, 5), west = arcPts(TECH, TECH_R - 0.02, 270 - aS, 270 + aN, 5);
    const mid = [...east, ...west];                    // clockwise: down the east side, up the west side
    ext.wall(east, 15.9, 19.9, 'esohqTechGlass', { round: true, v0: 15.9 });
    ext.wall(west, 15.9, 19.9, 'esohqTechGlass', { round: true, v0: 15.9 });
    ext.wall([east.at(-1), west[0]], 14.2, 19.9, 'esohqTechGlass', { v0: 15.9 });
    ext.wall([west.at(-1), east[0]], 14.2, 19.9, 'esohqTechGlass', { v0: 15.9 });
    ext.slab(mid, 19.9, 'esohqTechRoof');
    ext.wall(mid, 19.9, 20.25, 'esohqFascia', { closed: true });
    for (const x of [-9, -3, 3, 9]) ext.box([TECH[0] + x, 15.0, S + 4.6], [4.2, 1.6, 2.4], 'whitePanel');
    for (const x of [-8, 0, 8]) ext.box([TECH[0] + x, 15.0, N - 4.2], [5, 1.6, 2], 'louvre');
    for (const [x, z] of [[-4, 0], [5, -5], [2, 7]]) ext.box([TECH[0] + x, 20.5, TECH[1] + z], [2.4, 1.2, 1.6], 'whitePanel');
  });
  ext.foot.push(ring);
}

// ---------------------------------------------------------------- the bridge
// A glazed storey on white round columns, forking from the old building's cafeteria to the technical building and the
// office building (photo dsc_0604): floor 9.0, roof 12.4-13.1 (laser), dark fins at the glass, a dark flat roof.
{
  const b = clockwise(BRIDGE);
  ext.slab(b, 8.45, 'esohqSoffit', { down: true });
  ext.wall(b, 8.45, 9.1, 'esohqFascia', { closed: true });
  ext.wall(b, 9.1, 12.5, 'esohqGlass', { closed: true, v0: 9.1 });
  ext.wall(b, 12.5, 13.05, 'esohqFascia', { closed: true });
  ext.thin(() => ext.slab(b, 13.0, 'bitumen'));
  for (const [x, z] of [[268.5, 393.6], [277.5, 396.2], [286.5, 396.3], [295.4, 395.2], [301.2, 386.3], [296.4, 404.5], [299.4, 414.2]]) ext.column(x, z, 0.28, Y0, 8.45, 'white', 12);
  ext.foot.push(b);
}

export { old as esohq, ext as esohq2013 };
