// mpampe.mjs: the Max Planck Institutes for Astrophysics (MPA) and Extraterrestrial Physics (MPE), Karl-Schwarzschild-Straße 1
// and Gießenbachstraße 1, modelled by hand. Form, sizes and sources: docs/buildings/mpa-mpe.md. Heights are world metres (470 m
// above sea level = 0).
//
// MPA (1979): a white star round a round courtyard. Its arms are rendered white with ribbons and small square windows, the
// south finger and the east block are grey concrete, round concrete stair towers stand at the arms' ends, and a ramp-bridge
// leads over a sunken court to the glass entrance between red walls. The extension AE in the north-west carries the small
// observatory dome; the connector X2C runs north to MPE. MPE: X2, a long block of precast panels with two north-light
// lanterns on its roof, the low X2B and the gabled hall X2L beside it, and X5 in the east, two four-storey blocks with green
// roofs under a glass bridge and a steel pergola.
import polygonClipping from 'polygon-clipping';
import { Model, clockwise, turn } from './kit.mjs';

const m = new Model('mpampe', {
  replaces: ['DEBY_LOD2_5284459', 'DEBY_LOD2_52738496', 'DEBY_LOD2_5284461', 'DEBY_LOD2_52738498', 'DEBY_LOD2_5284432', 'DEBY_LOD2_5284460',
    'DEBY_LOD2_5284431', 'DEBY_LOD2_8486866', 'DEBY_LOD2_41731139', 'DEBY_LOD2_5284462', 'DEBY_LOD2_41731383', 'DEBY_LOD2_41731381', 'DEBY_LOD2_5284473'],
});
const FOOT = 0;                                           // walls start below the sunken entrance court (3.2) and every lawn

/**
 * Openings for a wall along path: on every segment at least minLen long, one window per row from margin to margin, or with
 * every > 0 single windows of width w at that spacing. rows: [[y0, y1, mat], ...]. skip(i): no windows on segment i.
 */
function windows(path, rows, { margin = 0.8, minLen = 3, every = 0, w = 1.2, depth = 0.15, side, skip = () => false } = {}) {
  const out = []; let s = 0;
  for (let i = 1; i < path.length; i++) {
    const L = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
    if (L >= minLen && !skip(i - 1)) for (const [y0, y1, mat] of rows) {
      if (every > 0) { const n = Math.floor((L - 2 * margin + every - w) / every); const s0 = s + (L - (n - 1) * every - w) / 2; for (let k = 0; k < n; k++) out.push({ s0: s0 + k * every, s1: s0 + k * every + w, y0, y1, depth, mat: mat ?? 'ribbon', side }); }
      else out.push({ s0: s + margin, s1: s + L - margin, y0, y1, depth, mat: mat ?? 'ribbon', side });
    }
    s += L;
  }
  return out;
}

/** A flat-roofed block: walls on the outline (any turn), windows, roof with a coping. */
function house(ring, top, { wall = 'studiRender', rows = [], roof = 'gravel', cap = 'greySteel', parapet = 0.4, foot = true, ...win } = {}) {
  const r = clockwise(ring), path = [...r, r[0]];
  m.wall(path, FOOT, top, wall, { openings: windows(path, rows, { side: wall, ...win }), v0: 4 });
  m.roof(r, top - parapet, parapet, { top: roof, wall, cap });
  if (foot) m.foot.push(r);
  return r;
}

// ---------------------------------------------------------------- MPA: the star (LoD2 5284459, laser 2022)
// the outline, clockwise from the south-west wing's west tip; the court is LoD2's inner ring
const STAR = [[209.6, 234.2], [211.2, 231.8], [211.4, 229.7], [209.7, 227.4], [217.0, 223.6], [220.8, 230.9], [219.5, 233.0], [219.7, 233.6], [220.9, 233.5],
  [221.8, 234.2], [222.3, 233.9], [222.5, 231.0], [233.2, 231.6], [243.2, 228.9], [250.0, 217.2], [252.2, 217.1], [251.2, 213.7], [258.6, 214.2], [258.7, 212.2],
  [262.4, 212.4], [266.5, 210.2], [267.3, 208.5], [270.3, 205.7], [270.8, 196.9], [272.4, 196.0], [284.4, 209.3], [292.7, 214.0], [301.0, 211.8], [301.3, 212.9],
  [302.8, 212.8], [303.8, 216.4], [307.2, 217.9], [307.9, 219.1], [307.1, 220.8], [304.8, 220.8], [303.7, 221.9], [304.8, 226.0], [295.4, 227.6], [291.8, 236.5],
  [289.8, 245.8], [294.5, 253.0], [293.5, 253.7], [294.2, 255.0], [291.0, 257.1], [290.6, 260.8], [289.0, 262.0], [287.4, 261.0], [287.2, 259.3], [285.8, 258.7],
  [282.3, 261.0], [277.6, 253.8], [268.3, 251.7], [258.5, 252.8], [257.8, 251.7], [251.3, 259.8], [247.7, 256.9], [246.8, 257.6], [243.3, 257.6], [242.4, 256.3],
  [242.7, 254.9], [243.9, 254.2], [247.4, 254.0], [247.2, 253.5], [254.4, 244.7], [254.0, 239.9], [252.1, 237.1], [248.2, 234.8], [236.7, 237.6], [234.8, 241.1],
  [233.5, 241.6], [225.3, 238.2], [220.5, 238.0], [217.7, 239.5]];
// the court is round (aerial photo: radius 11.2 round (265.9, 225.1)); LoD2's inner ring is a rough 19-gon of the same size
const [CX, CZ, CR] = [265.9, 225.1, 11.2];
const COURT = Array.from({ length: 24 }, (_, i) => [CX + CR * Math.cos(-i / 24 * 2 * Math.PI), CZ + CR * Math.sin(-i / 24 * 2 * Math.PI)]);
const BULK = 14.4, WING = 11.6;                           // the arms round the court; the two-storey south-west wing
const WEST = [69, 70, 71, 72, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];          // the south-west wing's points
const SOUTH = [50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63];             // the south finger: grey concrete
const ENTRY = [64, 65];                                                             // the glass entrance in red walls
if (turn(STAR) <= 0) throw new Error('mpampe: the star must run clockwise');
{
  const P = i => STAR[i];
  // outside walls, segment by segment: the wing lower, the finger concrete, the entrance glazed; rows of three storeys
  const rows3 = [[5.4, 7.2], [8.6, 10.4], [11.8, 13.4]], rowsW = [[6.6, 7.7, 'glassDark'], [9.4, 10.5, 'glassDark']];
  for (let i = 0; i < STAR.length; i++) {
    const a = P(i), b = P((i + 1) % STAR.length), seg = [a, b], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const wing = WEST.includes(i) && i !== 12, south = SOUTH.includes(i), entry = ENTRY.includes(i);
    const top = wing ? WING : BULK, mat = south ? 'physicsPlanter' : entry ? 'miRed' : 'studiRender';
    let openings;
    if (entry) openings = [{ s0: 0.8, s1: L - 0.8, y0: 3.2, y1: 13.6, depth: 0.4, mat: 'glassTall', side: 'miRed' }];
    else if (wing) openings = windows(seg, rowsW, { every: 3.6, w: 1.1, side: mat, minLen: 2.5, depth: 0.2 });
    else if (south) openings = windows(seg, [[5.4, 13.4]], { every: 2.4, w: 0.6, side: mat, minLen: 3, depth: 0.25 });
    else openings = windows(seg, rows3, { side: mat, minLen: 4, margin: 0.9 });
    m.wall(seg, FOOT, top, mat, { openings, v0: 4 });
  }
  // the step from the wing up to the arms, and the roofs
  const wingRing = WEST.map(P), bulkRing = [];
  for (let i = 12; i <= 69; i++) bulkRing.push(P(i));
  m.wall([P(69), P(12)], WING, BULK, 'studiRender', { v0: 4 });
  m.slab(wingRing, WING - 0.35, 'gravel');
  m.slab(bulkRing, BULK - 0.35, 'gravel', { holes: [COURT] });
  m.thin(() => {
    // white copings all round (aerial photo: bright rims on every edge)
    m.slab(wingRing, WING, 'whiteSteel', { holes: [inset(wingRing, 0.5)] });
    m.wall([...inset(wingRing, 0.5), inset(wingRing, 0.5)[0]], WING - 0.35, WING, 'studiRender', { back: true });
    m.slab(bulkRing, BULK, 'whiteSteel', { holes: [inset(bulkRing, 0.5)] });
    m.slab(inset(COURT, -0.5), BULK, 'whiteSteel', { holes: [COURT] });
    m.wall([...inset(bulkRing, 0.5), inset(bulkRing, 0.5)[0]], BULK - 0.35, BULK, 'studiRender', { back: true });
    for (const [x, z] of [[262, 242], [281, 240], [242, 224], [268, 245], [228, 235], [292, 222]]) m.block(sq(x, z, 0.8), BULK - 0.35, BULK + 0.25, { side: 'whiteSteel', top: 'miRoofGlass' });
  });
  // the footprint without the court, in a west and an east half (the bake takes no holes): the court keeps its trees
  const cut = polygonClipping.difference([[...STAR, STAR[0]]], [[...COURT, COURT[0]]]);
  for (const half of [[[150, 150], [CX, 150], [CX, 300], [150, 300]], [[CX, 150], [350, 150], [350, 300], [CX, 300]]]) {
    for (const poly of polygonClipping.intersection(cut, [[...half, half[0]]])) m.foot.push(clockwise(poly[0].slice(0, -1)));
  }
  // a paved walk round the east side of the court (aerial photo: a pale crescent)
  const arcAt = (r, a) => [CX + r * Math.sin(a * Math.PI / 180), CZ - r * Math.cos(a * Math.PI / 180)];
  m.ground.push({ cls: 'paving', poly: [...Array.from({ length: 10 }, (_, i) => arcAt(CR - 0.1, 20 + i * 15.5)), ...Array.from({ length: 10 }, (_, i) => arcAt(CR - 2.6, 159.5 - i * 15.5))] });

  // the courtyard: curved walls of glass and render, the rows running all round
  const court = [...clockwise(COURT).reverse()];
  m.wall([...court, court[0]], FOOT, BULK, 'studiRender', { openings: windows([...court, court[0]], [[4.8, 7.6, 'glassTall'], [8.6, 10.6], [11.8, 13.4]], { side: 'studiRender', minLen: 2.4, margin: 0.4 }), v0: 4 });

  // the east block: grey concrete storeys over the arms, a taller part and the round stair tower (laser)
  const E1 = [[281.5, 210.6], [292.7, 214.0], [301.0, 211.8], [303.6, 216.6], [304.4, 225.9], [295.4, 227.6], [292.6, 234.6], [281.0, 234.6], [279.5, 228.6], [279.5, 216.0]];
  const E2 = [[282.0, 217.6], [291.0, 217.6], [291.0, 228.4], [282.0, 228.4]], E3 = [[280.2, 228.4], [287.6, 228.4], [287.6, 234.2], [280.2, 234.2]];
  const er = [[BULK + 0.4, 15.8, 'ribbon'], [16.2, 17.2, 'ribbon']];
  house(E1, 17.8, { wall: 'physicsPlanter', rows: er, foot: false, minLen: 4 });
  house(E2, 21.7, { wall: 'physicsPlanter', rows: [[18.6, 20.6]], foot: false, minLen: 4 });
  house(E3, 20.0, { wall: 'physicsPlanter', rows: [[18.4, 19.4]], foot: false, minLen: 4 });
  // the shaft: an octagon of grey concrete (photo from the south-south-west; aerial photo about 3.8 m across)
  m.column(279.3, 224.6, 2.0, FOOT, 23.8, 'physicsPlanter', 8);
  // a pale slope from the taller part down to the arms' roof (aerial photo, laser)
  {
    const [x0, x1, z0, z1, ya, yb] = [279.2, 284.4, 234.2, 241.0, 19.4, BULK], yz = (x, z) => ya + (yb - ya) * Math.min(1, Math.max(0, (z - z0) / (z1 - z0)));
    m.slab([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], yz, 'whitePanel');
    m.wall([[x1, z0], [x1, z1]], BULK - 0.4, yz, 'physicsPlanter');
    m.wall([[x0, z1], [x0, z0]], BULK - 0.4, yz, 'physicsPlanter');
  }
  m.thin(() => m.block(sq(296, 218.6, 3.0, 1.6), 17.4, 20.2, { side: 'greySteel', top: 'darkSteel' }));
  // round concrete stair towers at the ends of the south finger and the south-west arm (photo from the south)
  for (const [x, z] of [[245.0, 255.8], [235.4, 239.4]]) m.column(x, z, 2.4, FOOT, BULK + 0.6, 'physicsPlanter', 16);
  // the entrance: a glass roof over the gap between the arms, between red walls
  m.thin(() => m.slab([P(63), P(64), P(65), P(66), [250.9, 241.2]], 13.8, 'miRoofGlass'));
}

// ---------------------------------------------------------------- MPA: the ramp-bridge over the sunken court
{
  // from the path in the south-west (5.8) up to the entrance (7.6); laser: deck 6.7-7.6 over a court at 3.2-4.3
  const a = [237.6, 247.6], b = [252.8, 238.65], w = 1.4, d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...d), n = [-d[1] / L * w, d[0] / L * w];
  const deck = [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]];
  const y = (x, z) => 5.8 + 1.8 * Math.min(1, Math.max(0, ((x - a[0]) * d[0] + (z - a[1]) * d[1]) / (L * L)));
  m.slab(deck, y, 'plate');
  m.slab(deck, (x, z) => y(x, z) - 0.6, 'concrete', { down: true });
  for (const s of [1, -1]) {
    const e0 = [a[0] + s * n[0], a[1] + s * n[1]], e1 = [b[0] + s * n[0], b[1] + s * n[1]], side = s > 0 ? [e1, e0] : [e0, e1];
    m.wall(side, (x, z) => y(x, z) - 0.6, (x, z) => y(x, z) + 1.0, 'concrete', { v0: 4 });
    m.wall(side.slice().reverse(), (x, z) => y(x, z), (x, z) => y(x, z) + 1.0, 'concrete', { v0: 4, back: false });
  }
  m.thin(() => { for (const t of [0.25, 0.5, 0.75]) { const x = a[0] + d[0] * t, z = a[1] + d[1] * t; m.column(x, z, 0.25, FOOT, y(x, z) - 0.6, 'concrete', 8); } });
  m.ground.push({ cls: 'paving', poly: [[236.5, 244.5], [245.5, 236.5], [252.5, 240.5], [246.5, 249.5], [240.5, 252.5]] });
}

// ---------------------------------------------------------------- MPA: the extension AE with the dome, and the connector X2C
{
  const AE = [[220.2, 209.1], [224.7, 197.4], [248.0, 206.3], [247.5, 207.4], [253.9, 207.7], [253.7, 213.8], [251.2, 213.7], [252.2, 217.1], [250.6, 217.6], [244.6, 215.2], [243.5, 218.0]];
  // glass ground floor, two storeys of windows between grey shutter panels (photo from the south)
  house(AE, 15.6, { rows: [[5.2, 8.0, 'glassTall'], [9.0, 11.0], [12.3, 14.3]], every: 2.6, w: 1.6, minLen: 3, cap: 'whiteSteel' });
  // the dome on a short drum, and the plant: two rows of fans on the west end
  const [cx, cz, r] = [241.5, 211.2, 2.8];
  m.column(cx, cz, r, 15.2, 16.4, 'whitePanel', 16);
  dome(cx, cz, r, 16.4, 'whitePanel');
  m.thin(() => { m.block([[223.4, 205.4], [225.4, 200.2], [234.6, 203.7], [232.6, 208.9]], 15.2, 16.4, { side: 'greySteel', top: 'louvre' }); m.block(sq(236.5, 203.4, 1.6), 15.2, 17.2, { side: 'greySteel', top: 'greySteel' }); });

  const X2C = [[251.2, 205.8], [252.9, 173.4], [256.1, 173.5], [256.7, 168.2], [264.1, 169.9], [263.6, 173.9], [265.9, 174.0], [264.3, 206.7], [262.7, 206.6], [262.4, 212.4],
    [258.7, 212.2], [258.6, 214.2], [253.7, 214.0], [254.0, 206.0]];
  house(X2C, 15.0, { rows: [[5.0, 7.0], [8.4, 10.4], [11.8, 13.8]], minLen: 4, cap: 'whiteSteel' });
  m.thin(() => m.block(sq(258.5, 190, 2.0, 4.0), 14.6, 16.1, { side: 'greySteel', top: 'greySteel' }));
}

// ---------------------------------------------------------------- MPE: X2 with its lanterns, X2B, X2L and the annex
{
  const X2 = [[195.5, 154.3], [199.9, 134.8], [231.2, 141.9], [270.6, 150.9], [266.1, 170.4], [223.8, 160.7], [212.1, 158.1], [212.6, 155.8], [199.3, 152.8], [198.8, 155.0]];
  // three storeys of precast panels with punched pairs of windows (drone photo from the north-west, 2016); the coping and
  // the gravel roof from the laser section at x 214 (roof 15.6, coping 15.95)
  const X2ROOF = 15.6, X2TOP = 15.95, O = [199.9, 134.8], E = [Math.cos(12.8 * Math.PI / 180), Math.sin(12.8 * Math.PI / 180)], S = [-E[1], E[0]];
  const W = (u, v) => [O[0] + u * E[0] + v * S[0], O[1] + u * E[1] + v * S[1]], at = (u, v, y) => { const p = W(u, v); return [p[0], y, p[1]]; };
  {
    const r = clockwise(X2), rows = [[5.0, 6.7], [8.7, 10.4], [12.3, 14.0]];
    for (let i = 0; i < r.length; i++) {
      const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let openings = windows([a, b], rows, { every: 2.9, w: 1.8, side: 'concrete', minLen: 4, margin: 1.0, depth: 0.2 });
      // the west end: a row of windows on top, the entrance glazed over two storeys below; the glass turns the corner
      if (i === 0) openings = [...windows([a, b], [[12.3, 14.0]], { every: 2.5, w: 1.6, side: 'concrete', margin: 1.2, depth: 0.2 }),
        { s0: 7, s1: L - 0.6, y0: 3.8, y1: 11.2, depth: 0.35, mat: 'glassTall', side: 'concrete' }];
      if (i === 1) openings = [...openings.filter(o => !(o.y0 < 7 && o.s0 < 6.5)), { s0: 0.6, s1: 5.6, y0: 3.8, y1: 7.6, depth: 0.35, mat: 'glassTall', side: 'concrete' }];
      m.wall([a, b], FOOT, X2TOP, 'concrete', { openings, v0: 4 });
    }
    m.roof(r, X2ROOF, X2TOP - X2ROOF, { top: 'gravel', wall: 'concrete', cap: 'concrete', t: 0.5 });
    m.foot.push(r);
  }
  // two north-light lanterns: glass nearly upright on the north, a ribbed slope down to the south (laser section at x 214;
  // ends from the drone photo), a smaller ribbed housing between them, plant and pipes
  m.thin(() => {
    const prism = (u0, u1, sec, glass) => {
      const L = u1 - u0;
      for (let k = 0; k + 1 < sec.length; k++) {
        const [va, ya] = sec[k], [vb, yb] = sec[k + 1], d = Math.hypot(vb - va, yb - ya), mat = k === 0 && glass ? glass : 'ribLight';
        m.face([at(u1, va, ya), at(u0, va, ya), at(u0, vb, yb), at(u1, vb, yb)], mat, [[0, 0], [L, 0], [L, d], [0, d]]);
      }
      const ring = sec.map(([v, y]) => [v, y]), n = ring.length;
      const wq = [ring[0], ring[n - 1], ...ring.slice(1, n - 1).reverse()];
      m.face(wq.map(([v, y]) => at(u0, v, y)), 'ribLight', wq.map(([v, y]) => [v, y]));
      const eq = [...wq].reverse(); m.face(eq.map(([v, y]) => at(u1, v, y)), 'ribLight', eq.map(([v, y]) => [-v, y]));
    };
    for (const [u0, u1] of [[8, 26], [34, 61.5]]) prism(u0, u1, [[5.85, X2ROOF], [6.4, 18.1], [6.8, 18.2], [12.7, X2ROOF]], 'glassDark');
    prism(28.5, 32.5, [[6.2, X2ROOF], [6.2, 17.1], [6.6, 17.2], [10.4, X2ROOF]]);
    for (const u of [19.5, 21.2, 22.9, 24.6]) { const c = W(u, 13.8); m.block(sq(c[0], c[1], 0.5), X2ROOF, 16.5, { side: 'whiteSteel', top: 'darkSteel' }); }
    for (const [u, v, w, d, h] of [[28, 13.2, 1.5, 1.2, 17.0], [45, 16, 1.3, 1.3, 17.0], [55, 15, 1.3, 1.0, 16.8]]) { const c = W(u, v); m.block(sq(c[0], c[1], w / 2, d / 2), X2ROOF, h, { side: 'whiteSteel', top: 'greySteel' }); }
    m.tube(at(1.5, 1.3, 15.85), at(68.5, 1.3, 15.85), 0.12, 'greySteel', 6);
    m.tube(at(1.3, 1.5, 15.85), at(1.3, 18.5, 15.85), 0.12, 'greySteel', 6);
    m.tube(at(2.2, -0.75, 16.7), at(2.2, 1.3, 16.7), 0.15, 'greySteel', 6);
  });
  // the steel flue at the north-west corner, standing off the wall and over the coping
  { const c = W(2.2, -0.75); m.column(c[0], c[1], 0.35, FOOT, 17.3, 'greySteel', 10); }
  house([[192.6, 182.2], [199.4, 152.7], [212.6, 155.8], [205.9, 185.3]], 10.4, { wall: 'concrete', rows: [[4.9, 7.0], [8.0, 9.6]], roof: 'bitumen', minLen: 4 });
  house([[179.2, 199.6], [180.3, 194.7], [188.3, 196.5], [187.2, 201.4]], 10.0, { wall: 'concrete', roof: 'bitumen' });

  // X2L: a hall with a shallow gable along its length, eaves 10.4, ridge 12.3 (laser)
  const H = [[167.3, 197.9], [175.3, 162.8], [186.9, 165.4], [178.9, 200.6]];
  const ra = [(H[0][0] + H[3][0]) / 2, (H[0][1] + H[3][1]) / 2], rb = [(H[1][0] + H[2][0]) / 2, (H[1][1] + H[2][1]) / 2], half = Math.hypot(H[3][0] - H[0][0], H[3][1] - H[0][1]) / 2;
  const rl = Math.hypot(rb[0] - ra[0], rb[1] - ra[1]), rd = [(rb[0] - ra[0]) / rl, (rb[1] - ra[1]) / rl];
  const gy = (x, z) => 12.3 - 1.9 * Math.min(1, Math.abs((x - ra[0]) * -rd[1] + (z - ra[1]) * rd[0]) / half);
  const hr = clockwise(H);
  m.wall([...hr, hr[0]], FOOT, gy, 'whitePanel', { openings: windows([...hr, hr[0]], [[8.0, 9.6]], { every: 3.0, w: 2.0, side: 'whitePanel', minLen: 8 }), v0: 5 });
  m.slab([H[0], H[1], rb, ra], gy, 'ribLight');
  m.slab([ra, rb, H[2], H[3]], gy, 'ribLight');
  m.foot.push(hr);
}

// ---------------------------------------------------------------- MPE: X5 West, X5 Ost, the glass bridge and the pergola
{
  const rows4 = [[4.8, 7.2], [8.2, 10.6], [11.6, 14.0], [15.0, 16.8]];
  // X5 West: the four-storey block is set back 3 m behind a one-storey strip on its west and south (laser)
  house([[277.2, 152.3], [301.4, 157.8], [305.2, 176.8], [277.2, 170.5]], 17.5, { wall: 'whitePanel', rows: rows4, roof: 'sedum', foot: false, minLen: 4 });
  house([[274.2, 188.6], [274.4, 158.7], [276.5, 152.1], [277.2, 152.3], [277.2, 170.5], [305.2, 176.8], [305.8, 179.8], [291.3, 176.5], [291.2, 185.2]], 8.1,
    { wall: 'whitePanel', rows: [[4.8, 7.3, 'glassTall']], roof: 'sedum', foot: false, minLen: 2.5 });
  m.foot.push(clockwise([[274.2, 188.6], [274.4, 158.7], [276.5, 152.1], [301.4, 157.8], [305.8, 179.8], [291.3, 176.5], [291.2, 185.2]]));
  house([[267.2, 165.9], [269.5, 155.5], [275.3, 156.8], [274.4, 158.7], [274.3, 172.6], [271.9, 172.1], [273.1, 167.3]], 14.5, { wall: 'whitePanel', rows: [[4.8, 7.0], [8.4, 10.6], [11.8, 13.6]], minLen: 3 });
  // X5 Ost, plant on the roof
  house([[318.5, 161.7], [364.1, 172.1], [362.5, 179.2], [361.0, 178.9], [360.1, 182.8], [361.6, 183.2], [359.6, 192.1], [323.0, 183.7]], 17.5, { wall: 'whitePanel', rows: rows4, roof: 'sedum', minLen: 4 });
  m.thin(() => {
    for (const [x, z, w, d, h] of [[340, 172, 3, 3, 19.2], [354, 184, 2.4, 2.4, 18.6], [292, 160, 2.4, 2.4, 18.6], [286, 166, 3, 2.4, 19.0], [330, 180, 2, 2, 18.6]]) m.block(sq(x, z, w / 2, d / 2), 17.1, h, { side: 'greySteel', top: 'greySteel' });
  });
  // the glass bridge between them, and the steel pergola over the gap (aerial photo: a grid of beams)
  house([[303.0, 165.5], [320.1, 169.5], [320.7, 172.5], [303.6, 168.5]], 17.3, { wall: 'glassTall', rows: [], cap: 'darkSteel' });
  m.thin(() => {
    const g = [[302.8, 161.0], [320.2, 164.9], [324.0, 182.6], [306.0, 178.7]], y = 17.8;
    for (let k = 0; k <= 6; k++) { const t = k / 6; m.beam([g[0][0] + (g[1][0] - g[0][0]) * t, y, g[0][1] + (g[1][1] - g[0][1]) * t], [g[3][0] + (g[2][0] - g[3][0]) * t, y, g[3][1] + (g[2][1] - g[3][1]) * t], 0.2, 0.4, 'darkSteel'); }
    for (let k = 0; k <= 6; k++) { const t = k / 6; m.beam([g[0][0] + (g[3][0] - g[0][0]) * t, y + 0.3, g[0][1] + (g[3][1] - g[0][1]) * t], [g[1][0] + (g[2][0] - g[1][0]) * t, y + 0.3, g[1][1] + (g[2][1] - g[1][1]) * t], 0.15, 0.2, 'darkSteel'); }
  });
}

// ---------------------------------------------------------------- helpers
/** A ring moved inwards by d metres (outwards for negative d), any turn. */
function inset(ring, d) {
  const r = clockwise(ring), n = r.length, out = [];
  for (let i = 0; i < n; i++) {
    const p = r[(i + n - 1) % n], c = r[i], q = r[(i + 1) % n];
    const n1 = norm([c[1] - p[1], p[0] - c[0]]), n2 = norm([q[1] - c[1], c[0] - q[0]]), b = norm([n1[0] + n2[0], n1[1] + n2[1]]), k = d / Math.max(0.3, b[0] * n1[0] + b[1] * n1[1]);
    out.push([c[0] - b[0] * k, c[1] - b[1] * k]);
  }
  return out;
}
function norm([x, z]) { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; }
/** A square (or w x d box) footprint round x, z. */
function sq(x, z, w, d = w) { return [[x - w, z - d], [x + w, z - d], [x + w, z + d], [x - w, z + d]]; }
/** A half sphere of faceted rings. */
function dome(cx, cz, r, y, mat, n = 16, k = 5) {
  for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) {
    const a0 = j / k * Math.PI / 2, a1 = (j + 1) / k * Math.PI / 2, q0 = i / n * 2 * Math.PI, q1 = (i + 1) / n * 2 * Math.PI;
    const P = (a, q) => [cx + Math.sin(q) * r * Math.cos(a), y + r * Math.sin(a), cz - Math.cos(q) * r * Math.cos(a)];
    if (j === k - 1) m.face([P(a0, q1), P(a0, q0), P(a1, q0)], mat, [[0, 0], [1, 0], [0.5, 1]]);
    else m.face([P(a0, q1), P(a0, q0), P(a1, q0), P(a1, q1)], mat, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
}

export default m;
