// crc.mjs: the Catalysis Research Center (CRC), Ernst-Otto-Fischer-Straße 1 (2016), modelled by hand. Form, sizes and
// sources: docs/buildings/crc.md. Heights are world metres (470 m above sea level = 0).
//
// A three-storey block round a court, on a dark plinth that the falling ground lays bare in the north, west and south. The
// long faces are ribbons of windows between warm dark bronze panels; the east front is black, with a two-storey foyer and a
// terrace above it in a notch, a few tall window groups and the logo. In the court, black ribbed faces with narrow tall
// windows and glass bay boxes, silver ribbed ends and a floor of coloured rubber round planted beds. On the roof a U of
// plant behind light louvres and a glass ridge over the foyer; in the west a two-storey bridge to Chemistry over the
// service road.
import { Model, clockwise, offset, smooth } from './kit.mjs';

const m = new Model('crc', { replaces: ['DEBY_LOD2_52738488'] });

// the plan's own frame: u along the long faces (east, turned 8.1 degrees south), v across (south), from the north-west
// corner (laser and aerial photo)
const A = 8.1 * Math.PI / 180, O = [171.8, -692.4], E = [Math.cos(A), Math.sin(A)], S = [-Math.sin(A), Math.cos(A)];
const W = (u, v) => [O[0] + u * E[0] + v * S[0], O[1] + u * E[1] + v * S[1]], Wp = ring => ring.map(([u, v]) => W(u, v));
const at = (u, v, y) => { const p = W(u, v); return [p[0], y, p[1]]; };
const rnd = (...k) => { let h = 7; for (const x of k) h = Math.sin(h * 91.7 + x * 12.9898) * 43758.5453; return h - Math.floor(h); };

const FOOT = -1.7;                                  // walls start below the ground (1.9 at the west, up to 7.1 in the court)
const L = 93.05, D = 53.95;                         // the block: u 0-L, v 0-D
const FLOOR = [7.0, 11.2, 15.4];                    // floor levels; the court and the foyer lie at 7.0
const SILL = [7.5, 11.7, 15.9], HEAD = [10.45, 14.65, 18.85];
const PLINTH = 5.6, ROOF = 19.6, TOP = 20.1, CTOP = 20.7, BAY = 2.36;
const NOTCH = { u: 89.8, v0: 18.6, v1: 35.4 };     // the foyer's notch in the east front
const CT = { u0: 21.9, u1: 69.75, v0: 15.6, v1: 38.4 };
const PLANT = 23.7;                                 // the roof plant's grated top (laser 23.7, its edges 23.9)

/** A face whose normal is turned towards `want` (a world direction). */
function face(pts, mat, uvs, want) {
  const a = pts[0], b = pts[1], c = pts[2], n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
  if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) m.face(pts.slice().reverse(), mat, uvs && uvs.slice().reverse());
  else m.face(pts, mat, uvs);
}

/** A straight wall from a to b (frame points), its outside on the left: P(s, y, d) is s along, at y, d behind the face. */
function frame(a, b) {
  const pa = W(...a), pb = W(...b), len = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]), t = [(pb[0] - pa[0]) / len, (pb[1] - pa[1]) / len], n = [t[1], -t[0]];
  return { pa, pb, len, t, n, P: (s, y, d = 0) => [pa[0] + t[0] * s - n[0] * d, y, pa[1] + t[1] * s - n[1] * d] };
}

/** A flat plate on such a wall from s0 to s1 and y0 to y1, d behind its face (negative: in front), facing out. */
function plate(f, s0, s1, y0, y1, d, mat, both = false) {
  const q = [f.P(s1, y0, d), f.P(s0, y0, d), f.P(s0, y1, d), f.P(s1, y1, d)], uv = [[s1 - s0, 0], [0, 0], [0, y1 - y0], [s1 - s0, y1 - y0]];
  m.face(q, mat, uv);
  if (both) m.face(q.slice().reverse(), mat, uv.slice().reverse());
}

/** Strokes on a wall (frame f), d in front of it: each a polyline of [s, y], w wide. */
function strokes(f, lines, w, d, mat) {
  for (const line of lines) for (let i = 0; i + 1 < line.length; i++) {
    const [s0, y0] = line[i], [s1, y1] = line[i + 1], l = Math.hypot(s1 - s0, y1 - y0), ns = -(y1 - y0) / l * w / 2, ny = (s1 - s0) / l * w / 2;
    const e = 0.5 * w / l, a = [s0 - (s1 - s0) * e, y0 - (y1 - y0) * e], b = [s1 + (s1 - s0) * e, y1 + (y1 - y0) * e];   // overlap at the joints
    face([f.P(a[0] - ns, a[1] - ny, -d), f.P(b[0] - ns, b[1] - ny, -d), f.P(b[0] + ns, b[1] + ny, -d), f.P(a[0] + ns, a[1] + ny, -d)], mat, null, [f.n[0], 0, f.n[1]]);
  }
}

// ---------------------------------------------------------------- the long faces: plinth, bronze bands, ribbons
/**
 * One of the bronze faces: the plinth recessed behind dark perforated panels, a ribbon of windows on every floor in bays
 * of 2.36 m (every third bay split into a pane and a narrow opener, a bay further on on the middle floor), the joints of the
 * panels on the mullions and at the sills. skip: [s0, s1, floors] where a ribbon stops (the bridge); doors: [s0, s1, y0, y1].
 */
function longFace(a, b, { skip = [], doors = [] } = {}) {
  const f = frame(a, b), n = Math.round((f.len - 1.0) / BAY), mg = (f.len - n * BAY) / 2, open = [];
  let s = 0.6;
  for (const [d0, d1, y0, y1] of doors) {
    open.push({ s0: s, s1: d0 - 0.2, y0: FOOT, y1: PLINTH, depth: 0.25, mat: 'mppMesh', side: 'crcFrame' });
    open.push({ s0: d0, s1: d1, y0, y1, depth: 0.25, mat: 'glassDoor', side: 'crcFrame' });
    s = d1 + 0.2;
  }
  open.push({ s0: s, s1: f.len - 0.6, y0: FOOT, y1: PLINTH, depth: 0.25, mat: 'mppMesh', side: 'crcFrame' });
  FLOOR.forEach((F, i) => {
    const cut = skip.filter(q => q[2].includes(i)), runs = [];
    let k0 = 0;
    for (let k = 0; k <= n; k++) {
      const blocked = k < n && cut.some(([a0, a1]) => mg + (k + 1) * BAY > a0 && mg + k * BAY < a1);
      if (k === n || blocked) { if (k > k0) runs.push([k0, k]); k0 = k + 1; }
    }
    for (const [ka, kb] of runs) {
      open.push({ s0: mg + ka * BAY, s1: mg + kb * BAY, y0: SILL[i], y1: HEAD[i], depth: 0.15, mat: 'crcGlass', side: 'crcFrame' });
      m.thin(() => { for (let k = ka; k < kb; k++) if ((k + (i === 1 ? 2 : 0)) % 3 === 0) plate(f, mg + k * BAY + 1.375, mg + k * BAY + 1.445, SILL[i], HEAD[i], 0.13, 'crcFrame'); });
    }
  });
  m.wall([f.pa, f.pb], FOOT, TOP, 'crcBronze', { openings: open, u0: -mg, v0: SILL[0] - 2 * 4.2 });
  return f;
}
// doors to the basement where OpenStreetMap has the north and south entrances (u 77.2 and 75), one seen in a photo of 2016
longFace([0, 0], [L, 0], { doors: [[76.15, 78.25, 3.5, 5.55]] });                 // north
longFace([L, D], [0, D], { doors: [[16.95, 19.05, 3.5, 5.55]] });                 // south
longFace([0, D], [0, 0], { skip: [[D - 42.8, D - 36.2, [0, 1]]] });               // west, the bridge on the lower two floors

// the light well along the north face under a grating (aerial photo; laser 3.1), laid on the ground: the baked terrain
// along its outer and inner edges (data/pack, 2026-12-15) at u 4, 6, 8, 10, 12, 14, 17, 19, 21, 23
{
  const US = [4, 6, 8, 10, 12, 14, 17, 19, 21, 23], OUT = [2.5, 2.8, 2.9, 2.9, 3.0, 3.1, 3.2, 3.2, 3.2, 3.2], IN = [2.5, 2.7, 2.7, 2.9, 3.2, 3.5, 3.6, 3.7, 3.6, 3.5];
  const lerp = (T, u) => { const i = Math.max(0, Math.min(US.length - 2, US.findLastIndex(x => x <= u))), t = Math.max(0, Math.min(1, (u - US[i]) / (US[i + 1] - US[i]))); return T[i] + (T[i + 1] - T[i]) * t; };
  const uv = (x, z) => { const dx = x - O[0], dz = z - O[1]; return [dx * E[0] + dz * E[1], dx * S[0] + dz * S[1]]; };
  const y = (x, z) => { const [u, v] = uv(x, z), t = Math.max(0, Math.min(1, (v + 2.2) / 2.1)); return lerp(OUT, u) * (1 - t) + lerp(IN, u) * t + 0.04; };
  const us = [4, 6, 8, 10, 12, 14, 17, 19, 21, 24];
  m.slab(Wp([...us.map(u => [u, -2.2]), ...us.slice().reverse().map(u => [u, -0.1])]), y, 'chemistryGrille');
}

// ---------------------------------------------------------------- the east front: black panels, the foyer's notch
{
  const T = [[7.0, 10.45], [10.9, 14.65], [15.1, 18.85]], R = [0, 1, 2].map(i => [SILL[i], HEAD[i]]);
  const group = (s0, s1, rows) => rows.map(([y0, y1]) => ({ s0, s1, y0, y1, depth: 0.15, mat: 'crcPane', side: 'crcBlack' }));
  // north part: two panes at the corner, three tall ones beside the notch, the logo between them (photos 2016 and 2017)
  const fN = frame([L, 0], [L, NOTCH.v0]);
  m.wall([fN.pa, fN.pb], FOOT, TOP, 'crcBlack', { openings: [...group(0.1, 3.1, R), ...group(13.4, 17.9, T)], v0: TOP });
  const fS = frame([L, NOTCH.v1], [L, D]);
  m.wall([fS.pa, fS.pb], FOOT, TOP, 'crcBlack', { openings: [...group(0.6, 5.1, T), ...group(15.45, 18.45, R)], v0: TOP });
  // the logo: a ring round a peak (a reaction's energy curve) and CRC below it, in light metal letters
  m.thin(() => {
    const c = 8.35, y = 17.45, r = 1.05, ring = Array.from({ length: 25 }, (_, i) => [c + r * Math.cos(i / 24 * 2 * Math.PI), y + r * Math.sin(i / 24 * 2 * Math.PI)]);
    const peak = [[-0.92, -0.08], [-0.55, -0.06], [-0.3, 0.18], [-0.15, 0.5], [-0.04, 0.64], [0.07, 0.5], [0.18, 0.1], [0.3, -0.22], [0.45, -0.3], [0.93, -0.3]];
    // the face is seen from the east: s runs north to south, so the letters run with falling s
    strokes(fN, [ring, peak.map(([p, q]) => [c - p * r, y + q * r])], 0.09, 0.02, 'white');
    const h = 0.95, w = 0.62, g = 0.14, y0 = 14.85, x0 = -(3 * w + 2 * g) / 2;
    const Cg = [Array.from({ length: 10 }, (_, i) => { const a = (45 + i * 30) * Math.PI / 180; return [w / 2 + w / 2 * Math.cos(a), h / 2 + h / 2 * Math.sin(a)]; })];
    const Rg = [[[0, 0], [0, h], [0.6 * w, h], [0.85 * w, 0.88 * h], [0.85 * w, 0.62 * h], [0.6 * w, 0.5 * h], [0, 0.5 * h]], [[0.45 * w, 0.5 * h], [0.9 * w, 0]]];
    const put = (glyph, k) => glyph.map(line => line.map(([x, q]) => [c - (x0 + k * (w + g) + x), y0 + q]));
    strokes(fN, [...put(Cg, 0), ...put(Rg, 1), ...put(Cg, 2)], 0.1, 0.02, 'white');
  });

  // the notch: black sides, the foyer's glass in two tiers with the doors, the top floor's glass behind the terrace
  const n1 = frame([L, NOTCH.v0], [NOTCH.u, NOTCH.v0]), n2 = frame([NOTCH.u, NOTCH.v0], [NOTCH.u, NOTCH.v1]), n3 = frame([NOTCH.u, NOTCH.v1], [L, NOTCH.v1]);
  const SOFFIT = 18.65, FAS = 14.3, DECK = 15.15;
  m.wall([n1.pa, n1.pb], FOOT, SOFFIT, 'crcBlack', { v0: TOP });
  m.wall([n3.pa, n3.pb], FOOT, SOFFIT, 'crcBlack', { v0: TOP });
  const gl = (s0, s1, y0, y1, mat = 'crcFoyer') => ({ s0, s1, y0, y1, depth: 0.12, mat, side: 'crcBlack' });
  m.wall([n2.pa, n2.pb], FOOT, SOFFIT, 'crcBlack', {
    v0: TOP, openings: [gl(0.1, 6.8, 7.0, 10.35), gl(6.9, 9.1, 7.0, 9.4, 'glassDoor'), gl(6.9, 9.1, 9.5, 10.35), gl(9.2, 16.7, 7.0, 10.35),
      gl(0.1, 16.7, 10.45, FAS), gl(0.1, 16.7, DECK, SOFFIT - 0.05, 'crcFoyerTop')],
  });
  // the terrace: a cream fascia under a dark edge, cream soffit, light paving, a glass railing; above it the cream band
  // and the black frame across the notch, under the roof (photos 2016)
  const deck = Wp([[NOTCH.u, NOTCH.v0], [L, NOTCH.v0], [L, NOTCH.v1], [NOTCH.u, NOTCH.v1]]), fr = frame([L, NOTCH.v0], [L, NOTCH.v1]);
  m.slab(deck, DECK, 'iasPaving');
  m.slab(deck, FAS, 'galileoSoffit', { down: true });
  m.wall([fr.pa, fr.pb], FAS, 14.75, 'frm2Fascia');
  m.wall([fr.pa, fr.pb], 14.75, DECK, 'crcFrame');
  m.slab(deck, SOFFIT, 'galileoSoffit', { down: true });
  m.wall([fr.pa, fr.pb], SOFFIT, 19.1, 'frm2Fascia');
  m.wall([fr.pa, fr.pb], 19.1, TOP, 'crcBlack', { v0: TOP });
  m.thin(() => {
    plate(fr, 0.05, fr.len - 0.05, DECK, 16.15, 0.12, 'railGlass', true);
    m.beam(at(L - 0.12, NOTCH.v0 + 0.05, 16.15), at(L - 0.12, NOTCH.v1 - 0.05, 16.15), 0.06, 0.05, 'darkSteel');
  });
  // the paved terrace in front of it, between grass mounds at the corners and the path to the east (aerial photo 2025)
  m.ground.push({ cls: 'paving', poly: Wp([[NOTCH.u, 19.3], [104, 19.3], [106.5, 17], [106.5, 37], [104, 35], [NOTCH.u, 35]]) });
}

// ---------------------------------------------------------------- the court
{
  const fN = frame([CT.u1, CT.v0], [CT.u0, CT.v0]), fW = frame([CT.u0, CT.v0], [CT.u0, CT.v1]);
  const fS = frame([CT.u0, CT.v1], [CT.u1, CT.v1]), fE = frame([CT.u1, CT.v1], [CT.u1, CT.v0]);
  // glass bay boxes standing 1.25 m out of the black faces, [floor, u0, u1] (aerial photo, laser, court photo 2016)
  const BOXES = { N: [[2, 37.5, 40.5], [2, 58.0, 61.5], [1, 48.5, 51.0]], S: [[2, 30.5, 33.5], [2, 51.0, 54.5], [1, 41.5, 44.5]] };
  for (const [f, side, sOf] of [[fN, 'N', u => CT.u1 - u], [fS, 'S', u => u - CT.u0]]) {
    const boxes = BOXES[side].map(([i, u0, u1]) => [i, Math.min(sOf(u0), sOf(u1)), Math.max(sOf(u0), sOf(u1))]), open = [];
    // narrow tall windows at uneven spacings, on the ground floor two wide glass doors among them
    FLOOR.forEach((F, i) => {
      const wide = i === 0 ? [f.len * (side === 'N' ? 0.3 : 0.62), f.len * (side === 'N' ? 0.74 : 0.18)] : [];
      for (const c of wide) open.push({ s0: c - 1.15, s1: c + 1.15, y0: F + 0.2, y1: F + 3.55, depth: 0.25, mat: 'crcPane', side: 'crcFrame' });
      for (let s = 1.0 + rnd(i, side.charCodeAt(0)) * 1.5; s + 1.0 < f.len - 0.9; s += 2.3 + rnd(s, i) * 2.8) {
        const clash = [...boxes.filter(b => b[0] === i).map(b => [b[1] - 0.4, b[2] + 0.4]), ...wide.map(c => [c - 1.6, c + 1.6])].some(([a0, a1]) => s + 1.0 > a0 && s < a1);
        if (!clash) open.push({ s0: s, s1: s + 1.0, y0: F + 0.35, y1: F + 3.55, depth: 0.25, mat: 'crcSlot', side: 'crcFrame' });
      }
    });
    m.wall([f.pa, f.pb], FOOT, CTOP, 'crcRib', { openings: open });
    m.thin(() => {
      for (const [i, s0, s1] of boxes) bayBox(f, s0, s1, FLOOR[i] - 0.3, FLOOR[i] + 3.6);
      fins(f, [...open, ...boxes.map(([i, s0, s1]) => ({ s0, s1, y0: FLOOR[i] - 0.3, y1: FLOOR[i] + 3.6 }))], 7.2, CTOP - 0.05);
    });
  }
  // the silver ends: three windows a floor, a door at one end of the ground floor
  for (const [f, door] of [[fW, [0.3, 2.5]], [fE, [20.3, 22.5]]]) {
    const open = [];
    FLOOR.forEach((F, i) => {
      for (const [s0, s1] of [[0.3, 2.5], [3.9, 19.2], [20.6, 22.8].map(x => Math.min(x, f.len - 0.3))]) {
        if (i === 0 && Math.abs(s0 - door[0]) < 1) {
          open.push({ s0, s1, y0: F + 0.2, y1: F + 2.4, depth: 0.2, mat: 'glassDoor', side: 'crcFrame' }, { s0, s1, y0: F + 2.5, y1: F + 3.45, depth: 0.2, mat: 'crcPane', side: 'crcFrame' });
        } else open.push({ s0, s1, y0: F + 0.5, y1: F + 3.45, depth: 0.2, mat: 'crcPane', side: 'crcFrame' });
      }
    });
    m.wall([f.pa, f.pb], FOOT, CTOP, 'crcRibSilver', { openings: open });
  }

  // the floor: orange rubber with flowing fields of other colours round planted beds (aerial photo 2025, court photo 2016).
  // The beds are the ground's own green with the surveyed trees; the rest of the court is paved, so no grass comes through
  // the rubber: one outline round the court that reaches each bed by a hair-thin slit and runs round it
  const blobUV = (u, v, ru, rv, k, n = 18) => Array.from({ length: n }, (_, i) => {
    const q = i / n * 2 * Math.PI, f = 1 + 0.13 * Math.sin(2 * q + k * 1.7) + 0.08 * Math.sin(3 * q + k * 2.9);
    return [Math.min(CT.u1 - 0.05, Math.max(CT.u0 + 0.05, u + ru * f * Math.cos(q))), Math.min(CT.v1 - 0.05, Math.max(CT.v0 + 0.05, v + rv * f * Math.sin(q)))];
  });
  const blob = (...a) => Wp(blobUV(...a));
  const beds = [[38.6, 20.0, 2.6, 2.2], [52.7, 24.6, 3.6, 3.0], [45.3, 29.4, 2.8, 2.0], [30.4, 30.0, 2.8, 2.2], [61.4, 29.5, 2.9, 2.2], [56.0, 17.3, 1.9, 1.5]].map(([u, v, a, b], k) => blobUV(u, v, a, b, k + 3));
  const court = clockwise(Wp([[CT.u0, CT.v0], [CT.u1, CT.v0], [CT.u1, CT.v1], [CT.u0, CT.v1]]));
  m.slab(court, 7.2, 'crcRubber', { holes: beds.map(Wp) });
  const ring = [[CT.u0, CT.v0]], e = 0.001;
  for (const h of beds.map(h => ({ h, k: h.reduce((b, p, i) => (p[1] < h[b][1] ? i : b), 0) })).sort((a, b) => a.h[a.k][0] - b.h[b.k][0])) {
    const top = h.h[h.k];
    ring.push([top[0] - e, CT.v0], [top[0] - e, top[1]]);
    for (let j = 0; j <= h.h.length; j++) ring.push(h.h[(h.k - j + h.h.length) % h.h.length]);      // backwards: the bed stays out
    ring.push([top[0] + e, top[1]], [top[0] + e, CT.v0]);
  }
  m.ground.push({ cls: 'paving', poly: Wp([...ring, [CT.u1, CT.v0], [CT.u1, CT.v1], [CT.u0, CT.v1]]) });
  // the coloured fields over it, none over a bed or another field: each shrinks until it is clear of them
  const inside = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c; } return c; };
  const clear = (q, others) => others.every(o => !q.some(p => inside(p, o)) && !o.some(p => inside(p, q)));
  const placed = beds.map(h => h.map(([u, v], i, all) => { const c = all.reduce((t, p) => [t[0] + p[0] / all.length, t[1] + p[1] / all.length], [0, 0]); return [c[0] + (u - c[0]) * 1.08, c[1] + (v - c[1]) * 1.08]; }));
  const fields = [[23.6, 21.0, 1.9, 5.4, 'crcRubberPink'], [30.5, 16.9, 5.0, 1.3, 'crcRubberPink'], [31.4, 22.0, 3.3, 3.2, 'crcRubberBlue'],
    [37.6, 24.4, 2.4, 3.2, 'crcRubberGreen'], [44.6, 17.2, 2.6, 1.4, 'crcRubberGreen'], [44.8, 24.6, 3.6, 2.3, 'crcRubberGrey'], [60.2, 18.6, 3.6, 2.8, 'crcRubberGreen'],
    [65.9, 24.0, 1.8, 3.2, 'crcRubberBlue'], [25.5, 31.2, 3.0, 2.0, 'crcRubberGreen'], [37.6, 34.2, 4.2, 2.2, 'crcRubberBlue'], [53.0, 35.2, 4.4, 2.4, 'yellow'],
    [67.7, 33.6, 1.9, 4.4, 'crcRubberPink'], [24.3, 36.4, 2.3, 1.8, 'crcRubberPink'], [62.0, 35.8, 2.6, 1.6, 'crcRubberGreen'], [45.5, 36.6, 2.4, 1.3, 'crcRubberGreen']];
  // a grey path winding through from end to end, 1.8 m wide
  const line = smooth([[22.0, 25.6], [30, 26.0], [37, 27.6], [42, 32.6], [48, 32.8], [55, 29.6], [60, 26.0], [66, 25.0], [69.7, 26.6]], 1.0);
  const lineL = offset(line, 0.9), lineR = offset(line, -0.9), path = [...lineL, ...lineR.reverse()];
  m.thin(() => {
    m.slab(Wp(path), 7.22, 'crcRubberGrey');
    placed.push(path);
    for (const [u, v, a, b, mat] of fields) {
      for (let k = 1; k >= 0.45; k -= 0.05) {
        const q = blobUV(u, v, a * k, b * k, mat.length + a * 3);
        if (clear(q, placed)) { m.slab(Wp(q), 7.22, mat); placed.push(q); break; }
      }
    }
  });
}

/** The black faces of the court are folded into uneven saw teeth (court photo 2016), stopped by the windows and boxes. */
function fins(f, open, y0, y1) {
  for (let s = 0.25; s + 0.6 <= f.len - 0.25;) {
    const w = 0.32 + rnd(s, 1) * 0.22, a = s, b = s + w * (0.65 + rnd(s, 2) * 0.2), c = s + w, d = 0.07 + rnd(s, 3) * 0.1;
    const cuts = open.filter(o => o.s1 > a - 0.03 && o.s0 < c + 0.03).map(o => [o.y0 - 0.04, o.y1 + 0.04]).sort((p, q) => p[0] - q[0]);
    let lo = y0;
    for (const [c0, c1] of [...cuts, [y1, y1]]) {
      const hi = Math.min(c0, y1);
      if (hi > lo + 0.3) {
        const A = y => f.P(a, y, 0), B = y => f.P(b, y, -d), C = y => f.P(c, y, 0), out = [f.n[0], 0, f.n[1]];
        face([A(lo), B(lo), B(hi), A(hi)], 'crcRib', [[0, lo], [w * 0.8, lo], [w * 0.8, hi], [0, hi]], out);
        face([B(lo), C(lo), C(hi), B(hi)], 'crcRib', [[0, lo], [w * 0.3, lo], [w * 0.3, hi], [0, hi]], out);
        face([A(hi), B(hi), C(hi)], 'crcFrame', null, [0, 1, 0]);
        face([A(lo), B(lo), C(lo)], 'crcFrame', null, [0, -1, 0]);
      }
      lo = Math.max(lo, c1);
    }
    s = c;
  }
}

/** A glass box standing out of a court face (frame f) from s0 to s1 and y0 to y1: a thick bronze frame, a deep tray. */
function bayBox(f, s0, s1, y0, y1, o = 1.25, t = 0.18, tray = 0.5) {
  const Q = (s, y, d) => f.P(s, y, -d), out = [f.n[0], 0, f.n[1]], along = [f.t[0], 0, f.t[1]], w = s1 - s0;
  const quad = (p, mat, want, uw = 1, vh = 1) => face(p, mat, [[0, 0], [uw, 0], [uw, vh], [0, vh]], want);
  quad([Q(s0, y1, 0), Q(s1, y1, 0), Q(s1, y1, o), Q(s0, y1, o)], 'crcFrame', [0, 1, 0], w, o);
  quad([Q(s0, y0, 0), Q(s1, y0, 0), Q(s1, y0, o), Q(s0, y0, o)], 'crcFrame', [0, -1, 0], w, o);
  // the front: a frame round the glass, which sits 6 cm back
  quad([Q(s0, y0, o), Q(s1, y0, o), Q(s1, y0 + tray, o), Q(s0, y0 + tray, o)], 'crcFrame', out, w, tray);
  quad([Q(s0, y1 - t, o), Q(s1, y1 - t, o), Q(s1, y1, o), Q(s0, y1, o)], 'crcFrame', out, w, t);
  quad([Q(s0, y0 + tray, o), Q(s0 + t, y0 + tray, o), Q(s0 + t, y1 - t, o), Q(s0, y1 - t, o)], 'crcFrame', out, t, 1);
  quad([Q(s1 - t, y0 + tray, o), Q(s1, y0 + tray, o), Q(s1, y1 - t, o), Q(s1 - t, y1 - t, o)], 'crcFrame', out, t, 1);
  const g = o - 0.06, a = s0 + t, b = s1 - t, lo = y0 + tray, hi = y1 - t;
  face([Q(a, lo, g), Q(b, lo, g), Q(b, hi, g), Q(a, hi, g)], 'crcBay', [[0, 0], [b - a, 0], [b - a, hi - lo], [0, hi - lo]], out);
  quad([Q(a, lo, g), Q(b, lo, g), Q(b, lo, o), Q(a, lo, o)], 'crcFrame', [0, 1, 0], b - a, 0.06);
  quad([Q(a, hi, g), Q(b, hi, g), Q(b, hi, o), Q(a, hi, o)], 'crcFrame', [0, -1, 0], b - a, 0.06);
  quad([Q(a, lo, g), Q(a, hi, g), Q(a, hi, o), Q(a, lo, o)], 'crcFrame', along, 0.06, 1);
  quad([Q(b, lo, g), Q(b, hi, g), Q(b, hi, o), Q(b, lo, o)], 'crcFrame', [-along[0], 0, -along[2]], 0.06, 1);
  // the sides: glass between the tray, the top and the front post
  for (const [s, k] of [[s0, -1], [s1, 1]]) {
    const want = [along[0] * k, 0, along[2] * k];
    quad([Q(s, y0, 0), Q(s, y0, o), Q(s, lo, o), Q(s, lo, 0)], 'crcFrame', want, o, tray);
    quad([Q(s, hi, 0), Q(s, hi, o), Q(s, y1, o), Q(s, y1, 0)], 'crcFrame', want, o, t);
    quad([Q(s, lo, o - t), Q(s, lo, o), Q(s, hi, o), Q(s, hi, o - t)], 'crcFrame', want, t, 1);
    face([Q(s, lo, 0), Q(s, lo, o - t), Q(s, hi, o - t), Q(s, hi, 0)], 'crcBay', [[0, 0], [o - t, 0], [o - t, hi - lo], [0, hi - lo]], want);
  }
}

// ---------------------------------------------------------------- the roof: copings, gravel, plant, the foyer's glass ridge
{
  const R = Wp([[0, 0], [L, 0], [L, D], [0, D]]), Ri = offset(R, -0.45, true);
  const C = clockwise(Wp([[CT.u0, CT.v0], [CT.u1, CT.v0], [CT.u1, CT.v1], [CT.u0, CT.v1]])), Co = offset(C, 1.2, true);
  m.slab(R, TOP, 'crcFrame', { holes: [Ri] });
  m.wall(Ri, ROOF, TOP, 'crcBronze', { closed: true, back: true });
  m.slab(Co, CTOP, 'crcFrame', { holes: [C] });                 // the court's edge stands higher and wider (laser 20.65-20.8)
  m.wall(Co, ROOF, CTOP, 'crcFrame', { closed: true });
  m.slab(Ri, ROOF, 'gravel', { holes: [Co] });
  // the plant: a U round the court behind light louvres, its top a grating with a rail round the edge (laser 23.7, 23.9)
  const U = clockwise(Wp([[2.5, 2.5], [86.5, 2.5], [86.5, 12.5], [20, 12.5], [20, 41.5], [86.5, 41.5], [86.5, 51.75], [2.5, 51.75]]));
  m.wall([...U, U[0]], ROOF, PLANT + 0.2, 'crcLouvre', { v0: ROOF });
  m.roof(U, PLANT, 0.2, { top: 'chemistryGrille', wall: 'crcLouvre', cap: 'whiteSteel', t: 0.3 });
  m.thin(() => {
    // white hoods over the exhausts in four pairs and two on the west wing, dark fans at the ends (aerial photo, laser 24.1)
    for (const [u0, u1] of [[8.75, 13.25], [34, 38.25], [54.75, 59.25], [72.75, 80]]) for (const [v0, v1] of [[5.75, 9.0], [45.25, 48.25]]) m.block(Wp([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]), PLANT, 24.15, { side: 'whiteSteel', top: 'whiteSteel' });
    for (const [v0, v1] of [[25, 28.5], [36, 38.5]]) m.block(Wp([[8.5, v0], [11, v0], [11, v1], [8.5, v1]]), PLANT, 24.1, { side: 'whiteSteel', top: 'whiteSteel' });
    for (const [u0, u1] of [[4.5, 6.5], [82, 83.6]]) for (const [v0, v1] of [[6.8, 8.6], [42.2, 44.0]]) m.block(Wp([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]), PLANT, 24.4, { side: 'darkSteel', top: 'black' });
    // a hatch on the east wing's roof
    m.block(Wp([[81, 13.5], [85, 13.5], [85, 17.5], [81, 17.5]]), ROOF, 20.1, { side: 'whiteSteel', top: 'whiteSteel' });
  });
  // the glass ridge over the foyer: one slope rising to the east (laser 20.4 to 21.8)
  const u0 = 79, u1 = 84.5, v0 = 20.75, v1 = 33, lo = 20.4, hi = 21.8;
  face([at(u0, v0, lo), at(u0, v1, lo), at(u1, v1, hi), at(u1, v0, hi)], 'glassBlue', [[0, 0], [v1 - v0, 0], [v1 - v0, 5.7], [0, 5.7]], [-E[0], 4, -E[1]]);
  m.wall([W(u1, v0), W(u1, v1)], ROOF, hi, 'whitePanel');
  m.wall([W(u0, v1), W(u0, v0)], ROOF, lo, 'whitePanel');
  for (const [v, k] of [[v0, -1], [v1, 1]]) face([at(u0, v, ROOF), at(u1, v, ROOF), at(u1, v, hi), at(u0, v, lo)], 'whitePanel', [[0, 0], [5.5, 0], [5.5, 2.2], [0, 0.8]], [S[0] * k, 0, S[1] * k]);
}

// ---------------------------------------------------------------- the bridge to Chemistry
// Two storeys over the service road, narrowing from 7.6 m at Chemistry to 5.9 m at the CRC (laser and aerial photo:
// underside 6.1, roof 15.5, parapet about 16.0; the road below at 2.0). It meets Chemistry's north-east tower flush at its
// east end (chemistry.mjs: a 95.3, b 37-44.6) by a lower joint, and the CRC's west face by another. No photo shows it;
// its faces take the CRC's bronze panels and window ribbons.
{
  const vN = u => 37.43 - 0.04205 * (u + 23.84), vS = u => 45.04 - 0.11687 * (u + 23.84);
  const BOT = 6.1, BR = 15.5, BTOP = 15.85, J0 = -23.84, J1 = -22.75, K0 = -1.25;
  const body = [[J1, vN(J1)], [K0, vN(K0)], [K0, vS(K0)], [J1, vS(J1)]];
  const north = frame([J1, vN(J1)], [K0, vN(K0)]), south = frame([K0, vS(K0)], [J1, vS(J1)]);
  for (const f of [north, south]) {
    const n = Math.floor((f.len - 0.8) / BAY), mg = (f.len - n * BAY) / 2;
    m.wall([f.pa, f.pb], BOT, BTOP, 'crcBronze', { u0: -mg, v0: SILL[0] - 2 * 4.2, openings: [[7.75, 10.45], [11.7, 14.65]].map(([y0, y1]) => ({ s0: mg, s1: f.len - mg, y0, y1, depth: 0.15, mat: 'crcGlass', side: 'crcFrame' })) });
  }
  m.wall([W(J1, vS(J1)), W(J1, vN(J1))], BOT, BTOP, 'crcBronze');                // the ends, round the narrower joints
  m.wall([W(K0, vN(K0)), W(K0, vS(K0))], BOT, BTOP, 'crcBronze');
  m.roof(Wp(body), BR, BTOP - BR, { top: 'gravel', wall: 'crcBronze', cap: 'crcFrame', t: 0.3 });
  m.slab(Wp(body), BOT, 'crcFrame', { down: true });
  // the joints: dark glass between dark frames, a little narrower (laser: roofs 14.0 and 15.1)
  for (const [ua, ub, y1] of [[J0, J1, 14.0], [K0, 0, 15.1]]) {
    const r = [[ua, vN(ua) + 0.25], [ub, vN(ub) + 0.25], [ub, vS(ub) - 0.25], [ua, vS(ua) - 0.25]];
    for (const [a, b] of [[r[0], r[1]], [r[2], r[3]]]) m.wall([W(...a), W(...b)], BOT, y1, 'crcBlack', { openings: [{ s0: 0.08, s1: Math.hypot(b[0] - a[0], b[1] - a[1]) - 0.08, y0: BOT + 0.9, y1: y1 - 0.4, depth: 0.08, mat: 'glassDark', side: 'crcBlack' }] });
    m.slab(Wp(r), y1, 'crcFrame');
    m.slab(Wp(r), BOT, 'crcFrame', { down: true });
  }
}

// ---------------------------------------------------------------- footprint: the four wings round the court
m.foot.push(clockwise(Wp([[0, 0], [L, 0], [L, CT.v0], [0, CT.v0]])));
m.foot.push(clockwise(Wp([[0, CT.v1], [L, CT.v1], [L, D], [0, D]])));
m.foot.push(clockwise(Wp([[0, CT.v0], [CT.u0, CT.v0], [CT.u0, CT.v1], [0, CT.v1]])));
m.foot.push(clockwise(Wp([[CT.u1, CT.v0], [L, CT.v0], [L, NOTCH.v0], [NOTCH.u, NOTCH.v0], [NOTCH.u, NOTCH.v1], [L, NOTCH.v1], [L, CT.v1], [CT.u1, CT.v1]])));
m.trees.push(...[[38.6, 20.0], [52.7, 23.9], [45.3, 29.1], [30.4, 29.9], [61.4, 29.3]].map(([u, v]) => ({ at: W(u, v), r: 2, kind: 'broadleaf' })));

export default m;
