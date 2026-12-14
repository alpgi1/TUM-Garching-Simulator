// chemistry.mjs: the Department of Chemistry (opened 1977-78), modelled by hand. Form, sizes and sources:
// docs/buildings/chemistry.md. Heights are world metres (470 m above sea level = 0).
//
// Four laboratory towers (CH2, CH3, CH6, CH7) stand on a grid of wings: north-south blocks crossed by east-west bars.
// Each crossing is a node that rises two storeys above the roofs, glazed to the west and east, with three white shafts
// on its north and south faces. The long sides carry balconies on every floor; the ends are closed. Between the towers
// lie two-storey wings round two courtyards, and to the south-west the hall and library building CH1 with its rows of
// north-light roofs facing west. Hofgebäude 1 and 2 stand in the yard to the east.
import { Model, DEG, clockwise } from './kit.mjs';

const m = new Model('chemistry', { replaces: ['DEBY_LOD2_5284565', 'DEBY_LOD2_108899890', 'DEBY_LOD2_5284510', 'DEBY_LOD2_5284509', 'DEBY_LOD2_5284511',
  'DEBY_LOD2_5284508', 'DEBY_LOD2_41731367', 'DEBY_LOD2_108899893', 'DEBY_LOD2_108899889', 'DEBY_LOD2_108899894'] });
const FOOT = -1.5;                                     // walls start below the ground (1.6 to 6.5 here)

// ---------------------------------------------------------------- the building's own grid
// a runs east-north-east, b south-south-east (the grid is turned 8.1 degrees from the map), from the north-west corner
// of the first laboratory wing (CH6). Every measurement in this file is in this grid.
const TH = 8.118 * DEG, CO = Math.cos(TH), SI = Math.sin(TH), O = [53.8, -708.8], YAW = 8.118;
const L = (a, b) => [O[0] + a * CO - b * SI, O[1] + a * SI + b * CO];
const at = (a, y, b) => { const [x, z] = L(a, b); return [x, y, z]; };
const rect = (a0, b0, a1, b1) => [L(a0, b0), L(a1, b0), L(a1, b1), L(a0, b1)];
const poly = pts => pts.map(([a, b]) => L(a, b));
const bOf = (x, z) => -(x - O[0]) * SI + (z - O[1]) * CO;
const aOf = (x, z) => (x - O[0]) * CO + (z - O[1]) * SI;
/** A quad or triangle given in the grid ([a, y, b] points, counter-clockwise from the front). */
const quad = (pts, mat, uvs) => m.face(pts.map(p => at(...p)), mat, uvs);
/** A box in the grid: centre [a, y, b], size [along a, up, along b]. */
const box = ([a, y, b], size, mat) => m.box(at(a, y, b), size, mat, YAW);
// Slabs take their texture coordinates from the map; so far north the numbers would not fit the packed model, so they
// are counted from the grid's origin instead (the same for every slab, so patterns still run on across joints).
{
  const slab = m.slab.bind(m);
  m.slab = function (ring, y, mat, o = {}) {
    const k = this.uv.length, c = Math.cos(o.along ?? 0), s = Math.sin(o.along ?? 0), u0 = O[0] * c + O[1] * s, v0 = -O[0] * s + O[1] * c;
    slab(ring, y, mat, o);
    for (let i = k; i < this.uv.length; i += 2) { this.uv[i] -= u0; this.uv[i + 1] -= v0; }
  };
}
/** Deterministic noise for blinds and such. */
const hash = (...k) => { let h = 2166136261; for (const v of k) { h ^= Math.round(v * 100); h = Math.imul(h, 16777619); h ^= h >>> 13; } return ((h >>> 0) % 10000) / 10000; };

// A side of a wing: from p0 to p1 (grid points), the outside on the left when seen from above (north up), like the
// outlines of kit.mjs. P(s, o): s metres along, o metres out.
function side(p0, p1) {
  const da = p1[0] - p0[0], db = p1[1] - p0[1], len = Math.hypot(da, db), d = [da / len, db / len], n = [d[1], -d[0]];
  return { len, d, n, P: (s, o = 0) => [p0[0] + d[0] * s + n[0] * o, p0[1] + d[1] * s + n[1] * o] };
}
const W = (sd, s, o = 0) => L(...sd.P(s, o));
const sides = ([a0, b0, a1, b1]) => ({ N: side([a0, b0], [a1, b0]), E: side([a1, b0], [a1, b1]), S: side([a1, b1], [a0, b1]), W: side([a0, b1], [a0, b0]) });

// ---------------------------------------------------------------- the laboratory towers
// Floors (finished floor levels from the balcony slabs in the laser points); CH6/CH7 have five, CH2/CH3 six.
const FLOORS = { N: [3.65, 7.65, 11.65, 15.65, 19.65], S: [3.65, 7.65, 11.65, 15.65, 19.65, 23.65] };
const ROOF = { N: 23.45, S: 27.45 }, NODE = { N: 30.4, S: 34.45 }, SHAFT = { N: 32.2, S: 36.7 };
const BAL = 1.45, DOWN = 0.7, LEDGE = 0.8, BAY = 7.2, UP = 0.65;   // balcony depth and downstand, ledge depth, structural bay, balcony upstand

/** Bays of about 7.2 m along a length: the positions of the piers between them. */
const bays = (len, s0 = 0) => { const n = Math.max(1, Math.round(len / BAY)), w = len / n; return Array.from({ length: n - 1 }, (_, i) => s0 + w * (i + 1)); };

/** White and light grey blinds, some down, some half down, behind about a third of the panes. */
function blinds(sd, s0, s1, y0, y1, depth, seed) {
  m.thin(() => {
    for (let s = s0 + 0.05, k = 0; s + 1.2 < s1; k++) {
      const n = 1 + Math.floor(hash(seed, k, 1) * 3), w = Math.min(n * 1.25, s1 - s - 0.05), r = hash(seed, k, 2);
      if (r < 0.5) {
        const drop = (y1 - y0) * (r < 0.25 ? 1 : 0.3 + hash(seed, k, 3) * 0.6), A = sd.P(s, -depth + 0.04), B = sd.P(s + w, -depth + 0.04);
        quad([[B[0], y1 - drop, B[1]], [A[0], y1 - drop, A[1]], [A[0], y1, A[1]], [B[0], y1, B[1]]], 'chemistryBlind', [[y1 - drop, w], [y1 - drop, 0], [y1, 0], [y1, w]]);
      }
      s += w + 1.25 * Math.floor(hash(seed, k, 4) * 3);
    }
  });
}

/** A dark pier on the window wall, standing out 0.12 m, from y0 to y1. */
function pier(sd, s, y0, y1, w = 0.9, o = 0.12) {
  m.wall([W(sd, s - w / 2), W(sd, s - w / 2, o), W(sd, s + w / 2, o), W(sd, s + w / 2)], y0, y1, 'chemistryWall');
}

/**
 * One long side of a wing. kind: 'balc' (balconies on every upper floor, 1.45 m deep), 'ledge' (narrow ledges), 'end'
 * (closed end with a few windows). from: lowest height (where a lower wing stands against it). sa, sb: where the
 * balconies run (they may run on past the corner, to a spiral stair); ua, ub: where their upstand runs; ret0, ret1:
 * close the balcony at its start or end (true, or a test of the floor level). clip(F): changes for one floor.
 */
function facade(sd, kind, g, { from = FOOT, sa = 0, sb = sd.len, ua = sa, ub = sb, ret0 = false, ret1 = false, clip = null, seed = 0 } = {}) {
  const floors = FLOORS[g], top = ROOF[g] - 1.15, len = sd.len, path = [W(sd, 0), W(sd, len)];
  if (kind === 'end') {
    const open = floors.filter(F => F + 0.9 >= from).map(F => ({ s0: 0.5, s1: len - 0.5, y0: F + 0.9, y1: Math.min(F + 3.1, top - 0.2), depth: 0.06, mat: 'chemistryWall', side: 'chemistryConcrete' }));
    m.wall(path, from, top, 'chemistryConcrete', { openings: open, v0: 0 });
    m.thin(() => floors.filter(F => F + 0.9 >= from).forEach((F, i) => {
      for (const c of len > 12 ? [len / 2 - 3.1, len / 2 + 3.1] : [len / 2]) {
        if (hash(seed, i, c) < 0.3) continue;
        const A = sd.P(c - 0.62, -0.035), B = sd.P(c + 0.62, -0.035);
        quad([[B[0], F + 1.25, B[1]], [A[0], F + 1.25, A[1]], [A[0], F + 2.75, A[1]], [B[0], F + 2.75, B[1]]], 'chemistryGlass', [[1.24, 0], [0, 0], [0, 1.5], [1.24, 1.5]]);
      }
    }));
    return;
  }
  // the window wall: a band of windows on every floor, dark piers between the bays
  const deep = kind === 'ledge' ? 0.35 : 0.2, wins = floors.filter(F => F + 0.85 >= from - 0.01);
  m.wall(path, from, top, 'chemistryWall', { v0: 0, openings: wins.map(F => ({ s0: 0.25, s1: len - 0.25, y0: F + 0.85, y1: Math.min(F + 3.0, top - 0.2), depth: deep, mat: 'chemistryGlass', side: 'chemistryWall', sill: 'chemistryConcrete' })) });
  const piers = bays(len);
  for (const s of piers) pier(sd, s, from, top);
  wins.forEach((F, i) => blinds(sd, 0.3, len - 0.3, F + 0.85, Math.min(F + 3.0, top - 0.2), deep, seed * 31 + i));
  // balconies or ledges on the upper floors
  for (const F of floors.slice(1)) {
    const c = { sa, sb, ua, ub, ret0, ret1, ...(clip?.(F) ?? {}) }, test = r => (typeof r === 'function' ? r(F) : r);
    if (kind === 'balc') {
      if (F - 0.3 < from - 0.01) continue;
      const D = BAL, strip = [W(sd, c.sa), W(sd, c.sb), W(sd, c.sb, D), W(sd, c.sa, D)];
      m.slab(strip, F, 'chemistryConcrete');
      m.slab(strip, F - 0.3, 'chemistryConcrete', { down: true });
      // the front is a deep beam: an upstand above the slab and a downstand below it (CRC photo: deep concrete bands, short window bands)
      const yb = Math.max(F - 0.3 - DOWN, from);
      m.wall([W(sd, c.ua, D), W(sd, c.ub, D)], yb, F + UP, 'chemistryConcrete');
      m.wall([W(sd, c.ub, D - 0.18), W(sd, c.ua, D - 0.18)], yb, F - 0.3, 'chemistryConcrete');
      m.slab([W(sd, c.ua, D - 0.18), W(sd, c.ub, D - 0.18), W(sd, c.ub, D), W(sd, c.ua, D)], yb, 'chemistryConcrete', { down: true });
      m.slab([W(sd, c.ua, D - 0.18), W(sd, c.ub, D - 0.18), W(sd, c.ub, D), W(sd, c.ua, D)], F + UP, 'chemistryConcrete');
      m.wall([W(sd, c.ub, D - 0.18), W(sd, c.ua, D - 0.18)], F, F + UP, 'chemistryConcrete');
      if (test(c.ret0)) { m.wall([W(sd, c.sa), W(sd, c.sa, D)], F - 0.3, F + UP, 'chemistryConcrete'); m.wall([W(sd, c.sa, D - 0.18), W(sd, c.sa, D)], yb, F - 0.3, 'chemistryConcrete'); m.wall([W(sd, c.sa + 0.18, D), W(sd, c.sa + 0.18)], F, F + UP, 'chemistryConcrete'); }
      if (test(c.ret1)) { m.wall([W(sd, c.sb, D), W(sd, c.sb)], F - 0.3, F + UP, 'chemistryConcrete'); m.wall([W(sd, c.sb, D), W(sd, c.sb, D - 0.18)], yb, F - 0.3, 'chemistryConcrete'); m.wall([W(sd, c.sb - 0.18), W(sd, c.sb - 0.18, D)], F, F + UP, 'chemistryConcrete'); }
      m.thin(() => { const [a, b] = sd.P(c.ua, D - 0.09), [p, q] = sd.P(c.ub, D - 0.09); m.beam(at(a, F + 1.02, b), at(p, F + 1.02, q), 0.05, 0.05, 'whiteSteel', { ends: false }); });
    } else {
      if (F - 0.25 < from - 0.01) continue;
      const D = LEDGE, strip = [W(sd, c.sa), W(sd, c.sb), W(sd, c.sb, D), W(sd, c.sa, D)], y = F - 0.05;
      m.slab(strip, y, 'chemistryConcrete');
      m.slab(strip, y - 0.2, 'chemistryConcrete', { down: true });
      m.wall([W(sd, c.sa, D), W(sd, c.sb, D)], y - 0.2, y, 'chemistryConcrete');
      if (test(c.ret0)) m.wall([W(sd, c.sa), W(sd, c.sa, D)], y - 0.2, y, 'chemistryConcrete');
      if (test(c.ret1)) m.wall([W(sd, c.sb, D), W(sd, c.sb)], y - 0.2, y, 'chemistryConcrete');
      m.thin(() => {
        const [a, b] = sd.P(c.sa, D - 0.05), [p, q] = sd.P(c.sb, D - 0.05);
        for (const h of [0.5, 1.05]) m.beam(at(a, F + h, b), at(p, F + h, q), 0.04, 0.04, 'greySteel', { ends: false });
        for (let s = c.sa + 0.1; s < c.sb; s += 2.4) {
          const [u, v] = sd.P(Math.min(s, c.sb - 0.1) - 0.02, D - 0.05), [g, h] = sd.P(Math.min(s, c.sb - 0.1) + 0.02, D - 0.05);
          quad([[g, y, h], [u, y, v], [u, F + 1.05, v], [g, F + 1.05, h]], 'greySteel');
        }
      });
    }
  }
  // concrete posts at the front of the balconies, one at every bay
  if (kind === 'balc') {
    const last = FLOORS[g].at(-1) + UP, low = Math.max(from, FOOT);
    for (const s of piers) if (s > ua + 0.3 && s < ub - 0.3) m.wall([W(sd, s - 0.16, BAL - 0.3), W(sd, s - 0.16, BAL), W(sd, s + 0.16, BAL), W(sd, s + 0.16, BAL - 0.3)], low, last, 'chemistryConcrete');
  }
}

/**
 * A wing: its core outline in the grid, the roof with its deep concrete fascia, and its four sides.
 * sides: { N, E, S, W } each [kind, options] or null (a node or another wing stands there).
 */
function wing(r, g, spec) {
  const sd = sides(r), off = {};
  for (const k of ['N', 'E', 'S', 'W']) { const s = spec[k]; off[k] = s && s[0] !== 'end' ? 0.3 : 0; if (s) facade(sd[k], s[0], g, { seed: r[0] * 7 + r[1] * 3 + k.charCodeAt(0), ...s[1] }); }
  const [a0, b0, a1, b1] = r, R = ROOF[g], ring = rect(a0 - off.W, b0 - off.N, a1 + off.E, b1 + off.S);
  m.wall(ring, R - 1.15, R + 0.55, 'chemistryConcrete', { closed: true, v0: R - 1.15 });
  m.roof(ring, R, 0.55, { top: 'chemistryRoof', wall: 'chemistryConcrete', cap: 'chemistryConcrete', t: 0.3 });
  for (const k of ['N', 'E', 'S', 'W']) if (off[k]) { const s = sd[k]; m.slab([W(s, 0), W(s, s.len), W(s, s.len, 0.3), W(s, 0, 0.3)], R - 1.15, 'chemistryConcrete', { down: true }); }
  m.foot.push(rect(...r));
}

/** A node: the crossing of a block and a bar, two storeys higher than the wings, glazed to the west and east. */
function node(r, g) {
  const [a0, b0, a1, b1] = r, R = ROOF[g], top = NODE[g], sd = sides(r), glaze = { s0: 0.3, s1: b1 - b0 - 0.3, y0: R + 0.55, y1: top - 0.9, depth: 0.35, mat: 'chemistryNodeGlass', side: 'plaster', sill: 'chemistryConcrete' };
  m.wall([W(sd.N, 0), W(sd.N, sd.N.len)], R, top + 0.2, 'plaster', { v0: R });
  m.wall([W(sd.E, 0), W(sd.E, sd.E.len)], R, top + 0.2, 'plaster', { v0: R + 0.55, openings: [glaze] });
  m.wall([W(sd.S, 0), W(sd.S, sd.S.len)], R, top + 0.2, 'plaster', { v0: R });
  m.wall([W(sd.W, 0), W(sd.W, sd.W.len)], R, top + 0.2, 'plaster', { v0: R + 0.55, openings: [glaze] });
  // the roof: a flat field between two raised strips over the glazing
  m.slab(rect(a0 + 3, b0, a1 - 3, b1), top, 'chemistryRoof');
  m.slab(rect(a0, b0, a0 + 3, b1), top + 0.2, 'plaster');
  m.slab(rect(a1 - 3, b0, a1, b1), top + 0.2, 'plaster');
  m.wall([L(a0 + 3, b0), L(a0 + 3, b1)], top, top + 0.2, 'plaster');
  m.wall([L(a1 - 3, b1), L(a1 - 3, b0)], top, top + 0.2, 'plaster');
  m.wall([L(a1 - 3, b0), L(a0 + 3, b0)], top, top + 0.2, 'plaster');
  m.wall([L(a0 + 3, b1), L(a1 - 3, b1)], top, top + 0.2, 'plaster');
  // three white shafts on each of the north and south faces, with louvres at the top and grilles on them
  const ys = SHAFT[g], spans = g === 'N' ? [[1.0, 6.3], [8.0, 14.2], [16.0, 21.4]] : [[1.6, 6.7], [8.7, 14.7], [17.2, 22.6]];
  for (const [p, q] of spans) for (const [c0, c1] of [[b0 - 3.8, b0], [b1, b1 + 3.8]]) {
    const out = c0 < b0 ? 'N' : 'S', s = sides([a0 + p, c0, a0 + q, c1]);
    for (const k of ['N', 'E', 'S', 'W']) {
      const face = s[k], louvre = k === out ? [{ s0: 0.4, s1: face.len - 0.4, y0: ys - 1.7, y1: ys - 0.45, depth: 0.12, mat: 'louvre', side: 'plaster' }] : [];
      m.wall([W(face, 0), W(face, face.len)], R, ys, 'plaster', { v0: R, openings: louvre });
    }
    m.slab(rect(a0 + p, c0, a0 + q, c1), ys, 'chemistryGrille');
    m.wall(rect(a0 + p + 0.25, c0 + 0.25, a0 + q - 0.25, c1 - 0.25), ys, ys + 0.12, 'plaster');
  }
  m.foot.push(rect(...r));
}

/** A spiral escape stair of steel, from the ground to the top balcony. */
function spiral(a, b, ytop, start = 0) {
  const r = 1.15, c = at(a, 0, b);
  m.column(c[0], c[2], 0.12, FOOT, ytop + 1.1, 'darkSteel', 8);
  m.thin(() => {
    const per = 8, rise = 4 / per, n = Math.ceil((ytop - 1.5) / rise);
    for (let i = 0; i < n; i++) {
      const y = ytop - (n - i) * rise, a0 = start + i * 360 / per, a1 = a0 + 360 / per;
      const p = (ang, rr, yy) => { const q = (ang + YAW) * DEG; return [c[0] + Math.sin(q) * rr, yy, c[2] - Math.cos(q) * rr]; };
      const step = [p(a0, 0.12, y), p(a0, r, y), p(a1, r, y + rise), p(a1, 0.12, y + rise)];
      m.face(step.slice().reverse(), 'greySteel');
      m.face(step.map(q => [q[0], q[1] - 0.06, q[2]]), 'greySteel');
      const band = [p(a0, r, y - 0.25), p(a1, r, y + rise - 0.25), p(a1, r, y + rise + 0.02), p(a0, r, y + 0.02)];
      if (m.face(band, 'darkSteel'), y < 12) m.face(band.slice().reverse(), 'darkSteel');
      const rail = [p(a0, r, y + 0.95), p(a1, r, y + rise + 0.95), p(a1, r, y + rise + 1.0), p(a0, r, y + 1.0)];
      m.face(rail, 'darkSteel');
      const post = [p(a0 - 2, r, y), p(a0 + 2, r, y), p(a0 + 2, r, y + 0.97), p(a0 - 2, r, y + 0.97)];
      if (i % 2 === 0) { m.face(post, 'darkSteel'); m.face(post.slice().reverse(), 'darkSteel'); }
    }
  });
}

// ---- the north group (CH6, CH7): five floors
const above = 12.2;                                    // the two-storey wings in between reach this
wing([0, 0, 23.2, 29], 'N', { N: ['end'], E: ['balc', { sa: -1, sb: 27.55, ret0: true }], W: ['balc', { sa: 1.45, sb: 30, ret1: true }] });
node([0, 29, 23.2, 45], 'N');
wing([0, 45, 23.2, 73.5], 'N', { E: ['balc', { from: above, ret1: true }], S: ['end'], W: ['balc', { sa: -1, ret0: true }] });
wing([-14.5, 29, 0, 45], 'N', { N: ['balc', { sa: -1, ub: 14.5 - BAL, ret0: true }], S: ['ledge', { sa: BAL, ret1: true }], W: ['end'] });
wing([23.2, 29, 57.1, 45], 'N', { N: ['balc', { from: 7, ua: BAL, ub: 33.9 - BAL, clip: F => (F < 12 ? { sb: 27.2, ub: 27.2, ret1: true } : {}) }], S: ['ledge', { from: above, sa: BAL, sb: 33.9 - BAL }] });
wing([57.1, 0, 80.5, 29], 'N', { N: ['end'], E: ['balc', { sa: -1, sb: 27.55, ret0: true }], W: ['balc', { from: above, sa: 1.45, sb: 30, ret1: true }] });
node([57.1, 29, 80.5, 45], 'N');
wing([57.1, 45, 80.5, 79], 'N', { E: ['balc', {}], W: ['balc', { from: above }] });
wing([80.5, 29, 95.3, 45], 'N', { N: ['balc', { ua: BAL, sb: 15.8, ret1: true }], E: ['end'], S: ['ledge', { ret0: true, sb: 14.8 - BAL }] });

// ---- the south group (CH2, CH3): six floors
const top6 = F => F > 21;                              // the floor the north group does not have
wing([57.1, 79, 80.5, 108], 'S', { N: ['end', { from: ROOF.N + 0.55 }], E: ['balc', { sb: 29 - BAL, ret0: top6 }], W: ['balc', { from: above, sa: BAL, ret1: top6 }] });
node([57.1, 108, 80.5, 124], 'S');
wing([57.1, 124, 80.5, 152.4], 'S', { E: ['balc', { ret1: true }], S: ['end'], W: ['balc', { ret0: true }] });
wing([42.5, 108, 57.1, 124], 'S', { N: ['balc', { ua: 0, ub: 14.6 - BAL, ret0: true, clip: F => (F < 12 ? { sb: 7.9, ub: 7.9, ret1: true } : {}) }], S: ['ledge', { sa: BAL, ret1: true }], W: ['end'] });
wing([80.5, 108, 115, 124], 'S', { N: ['balc', { ua: BAL, ub: 34.5 - BAL }], S: ['ledge', { sa: BAL, sb: 34.5 - BAL }] });
wing([115, 79, 138.5, 108], 'S', { N: ['end'], E: ['balc', { sa: -1, sb: 29 - BAL, ret0: true }], W: ['balc', { sa: BAL, sb: 30, ret1: true }] });
node([115, 108, 138.5, 124], 'S');
wing([115, 124, 138.5, 152.5], 'S', { E: ['balc', { ret1: true }], S: ['end'], W: ['balc', { ret0: true }] });
wing([138.5, 108, 153, 124], 'S', { N: ['balc', { ua: BAL, sb: 15.5, ret1: true }], E: ['end'], S: ['ledge', { ret0: true, sb: 14.5 - BAL }] });

// spiral escape stairs at the ends of the balconies
for (const [a, b, g] of [[-0.75, -2.15, 'N'], [23.95, -2.15, 'N'], [56.35, -2.15, 'N'], [81.25, -2.15, 'N'], [-0.75, 75.65, 'N'], [-16.65, 28.25, 'N'], [97.45, 28.25, 'N'],
  [114.25, 76.85, 'S'], [139.25, 76.85, 'S'], [155.15, 107.25, 'S']]) spiral(a, b, FLOORS[g].at(-1), hash(a, b) * 360);

// plant on the roofs: the steel frame and white ducts on CH7, the plant room on CH2
m.thin(() => {
  for (let b = 0.8; b < 21; b += 1.32) m.beam(at(57.6, 24.5, b), at(69.6, 24.5, b), 0.08, 0.12, 'greySteel', { ends: false });
  for (const a of [58, 63.6, 69.2]) m.beam(at(a, 24.4, 0.6), at(a, 24.4, 20.6), 0.1, 0.14, 'greySteel', { ends: false });
});
box([60.4, 24.6, 10], [1.8, 1.3, 5], 'whitePanel');
box([66.7, 24.6, 12], [1.8, 1.3, 9], 'whitePanel');
box([71.8, 24.5, 12.8], [3.5, 2.1, 3.5], 'whitePanel');
m.block(rect(65, 89.5, 71.5, 101.5), ROOF.S, 30.5, { side: 'whitePanel', top: 'chemistryRoof' });
box([70.5, 31.6, 92.5], [1, 2.4, 5], 'whitePanel');
m.thin(() => { for (let b = 87.5; b < 103; b += 1.5) m.beam(at(59, 28.7, b), at(64.5, 28.7, b), 0.08, 0.1, 'greySteel', { ends: false }); });

// ---------------------------------------------------------------- the two-storey wings between the towers
{
  // round the two courtyards: walls of dark windows, green roofs
  const low = poly([[23.2, 45], [29.5, 45], [29.5, 64], [50.5, 64], [50.5, 45], [57.1, 45], [57.1, 108], [50.4, 108], [50.4, 87.5], [29.8, 87.5], [29.8, 107],
    [42.5, 107], [42.5, 121.5], [22, 121.5], [22, 92.5], [14.6, 92.5], [14.6, 76], [11, 76], [11, 73.5], [23.2, 73.5]]);
  lowBlock(low, 11.8);
  // small rooftop houses at the east edge
  for (const [b0, b1] of [[67.5, 74.5], [76, 78.5], [82, 85.5]]) m.block(rect(53.6, b0, 56.6, b1), 11.8, 13.9, { side: 'plaster', top: 'chemistryRoof', openings: [] });
  // the strip west of CH7 and the block north of the hall
  lowBlock(rect(50.4, -0.5, 57.1, 29), 11.8);
  lowBlock(rect(28.5, -4, 45.3, 12), 11.5, { roof: 'chemistryRoof' });
  m.block(rect(40.8, -0.5, 43.8, 8.5), 11.5, 14, { side: 'glassWhite', top: 'glassWhite' });
  lowBlock(rect(23.2, 2.5, 28.5, 12), 6.9, { one: true, parapet: 0.3 });
  m.block(rect(24.8, 8.5, 28.3, 11), 6.9, 10.3, { side: 'chemistryWall', top: 'chemistryRoof' });
  lowBlock(rect(45.3, 2.5, 50.4, 12), 6.9, { one: true, parapet: 0.3 });
  // the hall north of the link: one tall storey, green roof, rows of skylights
  lowBlock(rect(23.2, 12, 50.4, 29), 6.8, { one: true, parapet: 0.15 });
  for (const [a0, a1, b0, b1] of [[24.5, 30.5, 14, 17.5], [35, 38, 14, 17.5], [41, 44, 14, 17.5], [45.5, 49.5, 16, 20], [24.5, 26, 23, 27], [27.5, 31.5, 23, 27], [35, 38.5, 23, 27], [42.5, 46.5, 23, 27]]) {
    m.block(rect(a0, b0, a1, b1), 6.95, 8.1, { side: 'whitePanel', top: 'whiteSteel' });
  }
  // the one-storey part between CH6 and the halls
  lowBlock(poly([[0, 73.5], [11, 73.5], [11, 76], [7.3, 76], [7.3, 92.5], [0, 92.5]]), 7.6, { one: true });
}

/** A low wing: dark window bands, a concrete fascia, a green roof. one: one storey. */
function lowBlock(ring, top, { one = false, roof = 'sedum', parapet = 0.4 } = {}) {
  ring = clockwise(ring);
  const ys = one ? [3.2] : [3.4, 7.6], h = one ? Math.min(2.8, top - 4) : 2.5, pts = [...ring, ring[0]], open = [];
  let s = 0;
  for (let i = 1; i < pts.length; i++) {
    const len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (len > 3) for (const y of ys) if (y + h < top - 0.6) open.push({ s0: s + 0.5, s1: s + len - 0.5, y0: y, y1: y + h, depth: 0.2, mat: 'chemistryGlass', side: 'chemistryWall', sill: 'chemistryConcrete' });
    s += len;
  }
  m.wall(ring, FOOT, top - 0.8, 'chemistryWall', { closed: true, openings: open, v0: 0 });
  m.wall(ring, top - 0.8, top + parapet, 'chemistryConcrete', { closed: true, v0: top - 0.8 });
  m.roof(ring, top, parapet, { top: roof, wall: 'chemistryConcrete', cap: 'chemistryConcrete', t: 0.25 });
  m.foot.push(ring);
}

// ---------------------------------------------------------------- the round pavilion in the south courtyard
{
  const [ca, cb] = [39.5, 97.5], c = at(ca, 0, cb), r = 7, n = 28, rim = 5.6, rise = 2.5, Rs = (r * r + rise * rise) / (2 * rise);
  const ring = Array.from({ length: n }, (_, i) => { const q = i / n * 2 * Math.PI; return [c[0] + Math.sin(q) * r, c[2] - Math.cos(q) * r]; });
  const open = Array.from({ length: n / 2 }, (_, i) => ({ s0: (i * 2 + 0.2) * 2 * Math.PI * r / n, s1: (i * 2 + 1.8) * 2 * Math.PI * r / n, y0: 2.6, y1: 4.9, depth: 0.15, mat: 'glassDark', side: 'chemistryConcrete' }));
  m.wall(ring, FOOT, rim, 'chemistryConcrete', { closed: true, round: true, openings: open });
  // a shallow dome of metal sheet
  const rings = [0, 0.35, 0.62, 0.84, 1].map(t => { const rr = r * (1 - t), y = rim + Math.sqrt(Rs * Rs - rr * rr) - (Rs - rise); return { rr: rr + 0.15 * (1 - t), y }; });
  for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < n; i++) {
    const q0 = i / n * 2 * Math.PI, q1 = (i + 1) / n * 2 * Math.PI, A = rings[k], B = rings[k + 1], P = (q, R) => [c[0] + Math.sin(q) * R.rr, R.y, c[2] - Math.cos(q) * R.rr];
    const u0 = i * 2 * Math.PI * r / n, u1 = (i + 1) * 2 * Math.PI * r / n;
    if (B.rr < 1e-3) m.face([P(q1, A), P(q0, A), P(q0, B)], 'ribLight', [[u1, 0], [u0, 0], [u0, 1]]);
    else m.face([P(q1, A), P(q0, A), P(q0, B), P(q1, B)], 'ribLight', [[u1, 0], [u0, 0], [u0, 1], [u1, 1]]);
  }
  m.foot.push(ring);
}

// ---------------------------------------------------------------- CH1: lecture halls and library
// Bands 7.2 m wide running north-south, each with a north-light along its west edge, stepping down at both ends.
const BANDS = [
  { a0: -14.5, a1: -7.3, p: [[105.5, 13.3], [126, 13.3], [130, 10], [140, 10]] },
  { a0: -7.3, a1: 0, p: [[100, 13.3], [141.5, 13.3], [144.5, 10], [154, 10]] },
  { a0: 0, a1: 7.3, p: [[92.5, 13.3], [141.5, 13.3], [144.5, 10], [154, 10]] },
  { a0: 7.3, a1: 14.6, p: [[76, 11], [84.5, 11], [86.5, 13.3], [156, 13.3], [158.5, 10.2], [168.5, 10.2]] },
  { a0: 14.6, a1: 22, p: [[92.5, 13.3], [156, 13.3], [158.5, 10.2], [168.5, 10.2]] },
  { a0: 22, a1: 29, p: [[121.5, 13.3], [142, 13.3], [144.5, 9.9], [154, 9.9]] },
  { a0: 29, a1: 37.8, p: [[121.5, 13.3], [142, 13.3], [144.5, 9.9], [154, 9.9]], door: { s0: 0.2, s1: 5.4, y0: 6.1, y1: 9 } },
];
const profile = (p, b) => { if (b < p[0][0] - 1e-6 || b > p.at(-1)[0] + 1e-6) return null; for (let i = 1; i < p.length; i++) if (b <= p[i][0] + 1e-9) { const t = (b - p[i - 1][0]) / (p[i][0] - p[i - 1][0] || 1); return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t; } return p.at(-1)[1]; };
/** What stands next to CH1 at a grid point: another band, the low wings, or nothing (the ground). */
function besideCH1(a, b) {
  let h = FOOT;
  for (const B of BANDS) if (a > B.a0 && a < B.a1) { const y = profile(B.p, b); if (y !== null) h = Math.max(h, y); }
  if (a > 0 && a < 7.3 && b > 73.5 && b < 92.5) h = Math.max(h, 7.6);
  if (a > 7.3 && a < 11 && b > 73.5 && b < 76) h = Math.max(h, 7.6);
  if (a > 11 && a < 23.2 && b > 73.5 && b < 76) h = Math.max(h, 11.8);
  if (a > 14.6 && a < 23.2 && b > 76 && b < 92.5) h = Math.max(h, 11.8);
  if (a > 22 && a < 42.5 && b > 92.5 && b < 121.5) h = Math.max(h, 11.8);
  return h;
}
{
  for (const B of BANDS) {
    const { a0, a1, p } = B, b0 = p[0][0], b1 = p.at(-1)[0], own = (x, z) => profile(p, Math.min(b1, Math.max(b0, bOf(x, z))));
    // long sides: only what shows above the neighbour, cut at every break of either profile
    for (const [aa, dir, nb] of [[a1, 1, a1 + 0.1], [a0, -1, a0 - 0.1]]) {
      const cuts = new Set([b0, b1, ...p.map(q => q[0])]);
      for (const C of BANDS) if (C !== B && (C.a0 < nb && C.a1 > nb)) C.p.forEach(q => { if (q[0] > b0 && q[0] < b1) cuts.add(q[0]); });
      for (const v of [73.5, 76, 92.5, 121.5]) if (v > b0 && v < b1) cuts.add(v);
      const bs = [...cuts].sort((x, y) => x - y);
      const path = (dir > 0 ? bs : bs.slice().reverse()).map(b => L(aa, b));
      const floor = (x, z) => Math.min(own(x, z), besideCH1(nb, Math.min(b1 - 0.01, Math.max(b0 + 0.01, bOf(x, z)))));
      m.wall(path, floor, own, 'chemistryConcrete', { v0: 0 });
    }
    // ends
    for (const [bb, s] of [[b0, -0.1], [b1, 0.1]]) {
      const y = profile(p, bb), low = Math.min(y, besideCH1((a0 + a1) / 2, bb + s)), path = s < 0 ? [L(a0, bb), L(a1, bb)] : [L(a1, bb), L(a0, bb)];
      m.wall(path, low, y, 'chemistryConcrete', { v0: 0, openings: s > 0 && B.door ? [{ ...B.door, mat: 'none', depth: 0 }] : [] });
    }
    // the roof, the north-light and a light coping on every edge
    const roofY = (x, z) => profile(p, Math.min(b1, Math.max(b0, bOf(x, z))));
    for (let i = 1; i < p.length; i++) m.slab(rect(a0, p[i - 1][0], a1, p[i][0]), roofY, 'chemistryRoof');
    const bs = p.map(q => q[0]), edge = [L(a0, b0), ...bs.map(b => L(a1, b)), ...bs.slice().reverse().map(b => L(a0, b))];
    m.thin(() => m.wall(edge, (x, z) => roofY(x, z) - 0.7, (x, z) => roofY(x, z) + 0.15, 'whitePanel', { closed: true }));
    northLight(a0 + 0.05, B.a1 - B.a0 > 8 ? 2 : 2, p, b0 + 0.6, b1 - 0.6);
    if (B.a1 - B.a0 > 8) northLight(a1 - 2.05, 2, p, b0 + 0.6, b1 - 0.6);
    m.foot.push(rect(a0, b0, a1, b1));
  }
}

/** A north-light along b: glass sloping up from the west, a short white upstand on the east. */
function northLight(a, w, p, b0, b1) {
  const cut = [b0, ...p.map(q => q[0]).filter(b => b > b0 && b < b1), b1], y = b => profile(p, b), hi = 1.0;
  for (let i = 1; i < cut.length; i++) {
    const s = cut[i - 1], e = cut[i], ys = y(s), ye = y(e), len = Math.hypot(e - s, ye - ys);
    quad([[a, ys, s], [a, ye, e], [a + w * 0.72, ye + hi, e], [a + w * 0.72, ys + hi, s]], 'glassBlue', [[0, 0], [len, 0], [len, 1.24], [0, 1.24]]);
    quad([[a + w * 0.72, ys + hi, s], [a + w * 0.72, ye + hi, e], [a + w, ye + hi, e], [a + w, ys + hi, s]], 'whiteSteel');
    quad([[a + w, ys + hi, s], [a + w, ye + hi, e], [a + w, ye, e], [a + w, ys, s]], 'whitePanel', [[0, 1], [len, 1], [len, 0], [0, 0]]);
  }
  for (const [b, flip] of [[b0, false], [b1, true]]) {
    const yy = y(b), f = [[a, yy, b], [a + w, yy, b], [a + w, yy + hi, b], [a + w * 0.72, yy + hi, b]];
    flip ? quad(f.slice().reverse(), 'whitePanel') : quad(f, 'whitePanel');
  }
}

// CH1's walls: tall library windows on the west, a band of windows on the low ends, the main entrance on the south
m.thin(() => {
  const pane = (a0, b0, a1, b1, y0, y1, mat, out) => { const [o0, o1] = [L(a0, b0), L(a1, b1)], d = [o1[0] - o0[0], o1[1] - o0[1]], l = Math.hypot(...d), n = [d[1] / l * out, -d[0] / l * out]; m.face([[o1[0] + n[0], y0, o1[1] + n[1]], [o0[0] + n[0], y0, o0[1] + n[1]], [o0[0] + n[0], y1, o0[1] + n[1]], [o1[0] + n[0], y1, o1[1] + n[1]]], mat, [[l, 0], [0, 0], [0, y1 - y0], [l, y1 - y0]]); };
  pane(-14.5, 124, -14.5, 107, 5.4, 12.3, 'glassWhite', 0.02);          // library, west
  pane(-14.5, 139.5, -14.5, 128, 5.6, 8.4, 'glassDark', 0.02);
  pane(-7.3, 153.5, -7.3, 140.5, 5.8, 8.6, 'glassDark', 0.02);
  pane(-14, 105.5, -7.8, 105.5, 5.4, 12.3, 'glassWhite', 0.02);         // north ends
  pane(-6.8, 100, -0.5, 100, 5.4, 8.4, 'glassDark', 0.02);
  pane(0.5, 92.5, 6.8, 92.5, 8.2, 12.2, 'glassDark', 0.02);
  pane(14.1, 168.5, 7.8, 168.5, 6.6, 9.0, 'glassDark', 0.02);         // south ends
  pane(21.5, 168.5, 15.1, 168.5, 6.6, 9.0, 'glassDark', 0.02);
  pane(-0.5, 154, -6.8, 154, 6.4, 9.0, 'glassDark', 0.02);
  pane(6.8, 154, 0.5, 154, 6.4, 9.0, 'glassDark', 0.02);
  pane(28.5, 154, 22.5, 154, 6.5, 8.9, 'glassDark', 0.02);
  pane(22, 158, 22, 168, 6.6, 9.0, 'glassDark', 0.02);                // east side of the south halls
});
{
  // the main entrance on the south side: a recess with maroon doors and round windows, glass beside it, the sign
  const y0 = 6.1, sd = side([37.8, 154], [29, 154]);
  m.wall([W(sd, 0.2), W(sd, 0.2, -1.2)], y0 - 1, 9.0, 'whitePanel');
  m.wall([W(sd, 5.4, -1.2), W(sd, 5.4)], y0 - 1, 9.0, 'whitePanel');
  m.slab([W(sd, 0.2), W(sd, 5.4), W(sd, 5.4, -1.2), W(sd, 0.2, -1.2)], 9.0, 'chemistryConcrete', { down: true });
  m.wall([W(sd, 0.2, -1.2), W(sd, 5.4, -1.2)], y0 - 1, 9.0, 'whitePanel', { openings: [{ s0: 0.4, s1: 1.6, y0: y0 + 0.1, y1: 8.6, depth: 0.05, mat: 'glassDark', side: 'whitePanel' },
    { s0: 1.8, s1: 4.2, y0: y0, y1: 8.45, depth: 0.08, mat: 'chemistryDoor', side: 'darkSteel' }, { s0: 4.4, s1: 5.0, y0: y0 + 0.1, y1: 8.6, depth: 0.05, mat: 'glassDark', side: 'whitePanel' }] });
  m.thin(() => {
    for (const cs of [2.4, 3.6]) {                     // the round windows in the doors
      const [a, b] = sd.P(cs, -1.2 - 0.06), q = Array.from({ length: 10 }, (_, i) => { const t = i / 10 * 2 * Math.PI; return [a + sd.d[0] * Math.cos(t) * 0.33, y0 + 1.55 + Math.sin(t) * 0.33, b + sd.d[1] * Math.cos(t) * 0.33]; });
      for (let i = 0; i < 10; i++) quad([[a, y0 + 1.55, b], q[(i + 1) % 10], q[i]], 'glassDark');
    }
    const [a, b] = sd.P(6.2, 0.03), [p, q] = sd.P(7.1, 0.03);  // the sign: TUM blue, white letters
    quad([[p, 6.9, q], [a, 6.9, b], [a, 8.3, b], [p, 8.3, q]], 'blue');
    for (let k = 0; k < 3; k++) { const [u, v] = sd.P(6.3, 0.04), [s, t] = sd.P(6.3 + [0.7, 0.5, 0.6][k], 0.04); quad([[s, 8.05 - k * 0.12, t], [u, 8.05 - k * 0.12, v], [u, 8.11 - k * 0.12, v], [s, 8.11 - k * 0.12, t]], 'white'); }
  });
  // two flat concrete canopies over the forecourt, and the covered walk along the east side of CH1
  for (const [b0, b1] of [[154.8, 159.2], [164.9, 169.2]]) canopy(rect(23, b0, 37.4, b1), 8.65, [[24.5, b0 + 0.6], [36, b0 + 0.6], [24.5, b1 - 0.6], [36, b1 - 0.6], [30.2, b0 + 0.6], [30.2, b1 - 0.6]]);
  canopy(rect(39, 141, 40.8, 161), 8.6, [[40.2, 143], [40.2, 151], [40.2, 159]]);
}

/** A flat concrete canopy on round columns, with a solid underside. */
function canopy(ring, top, cols) {
  m.slab(ring, top, 'chemistryConcrete');
  m.slab(ring, top - 0.45, 'whitePanel', { down: true });   // painted white underneath (K5 photo)
  m.wall(ring, top - 0.45, top, 'chemistryConcrete', { closed: true });
  for (const [a, b] of cols) { const [x, z] = L(a, b); m.column(x, z, 0.18, 4, top - 0.45, 'chemistryConcrete', 10); }
}

// the pitched glass roof between CH1 and CH2, white frames
{
  const [a0, a1, b0, b1, eave, ridge] = [40, 52, 126, 140, 5.2, 7.5], am = (a0 + a1) / 2;
  m.wall(rect(a0, b0, a1, b1), FOOT, eave, 'glassWhite', { closed: true, v0: 2.5 });
  const roofY = (x, z) => eave + (ridge - eave) * (1 - Math.abs(aOf(x, z) - am) / ((a1 - a0) / 2));
  m.slab(rect(a0 - 0.3, b0 - 0.3, am, b1 + 0.3), roofY, 'glassWhite');
  m.slab(rect(am, b0 - 0.3, a1 + 0.3, b1 + 0.3), roofY, 'glassWhite');
  for (const b of [b0, b1]) { const f = [[a0, eave, b], [a1, eave, b], [am, ridge, b]]; b === b0 ? quad(f.slice().reverse(), 'glassWhite') : quad(f, 'glassWhite'); }
  m.foot.push(rect(a0, b0, a1, b1));
}

// ---------------------------------------------------------------- the yard buildings
{
  // Hofgebäude 1: a hall with a raised middle and clerestories on both sides, skylights along the ridge
  const [a0, a1, b0, b1] = [87.8, 108.2, 57.6, 93.6];
  const prof = [[87.8, 7.3], [93, 8.65], [93, 9.9], [98, 11.35], [102.7, 9.9], [102.7, 8.65], [108.2, 7.1]];
  m.wall([L(a0, b1), L(a0, b0)], FOOT, 7.3, 'chemistryConcrete', { openings: [{ s0: 1, s1: b1 - b0 - 1, y0: 3, y1: 6.2, depth: 0.2, mat: 'glassDark', side: 'chemistryConcrete' }] });
  m.wall([L(a1, b0), L(a1, b1)], FOOT, 7.1, 'chemistryConcrete', { openings: [{ s0: 1, s1: b1 - b0 - 1, y0: 3, y1: 6.0, depth: 0.2, mat: 'glassDark', side: 'chemistryConcrete' }] });
  for (let i = 1; i < prof.length; i++) {
    const [p, q] = [prof[i - 1], prof[i]];
    if (Math.abs(q[0] - p[0]) < 1e-3) {                // a clerestory: glass facing out
      const east = p[0] > 98, path = east ? [L(p[0], b0), L(p[0], b1)] : [L(p[0], b1), L(p[0], b0)];
      m.wall(path, Math.min(p[1], q[1]), Math.max(p[1], q[1]), 'glassWhite', { v0: Math.min(p[1], q[1]) });
      continue;
    }
    const f = (x, z) => p[1] + (q[1] - p[1]) * (aOf(x, z) - p[0]) / (q[0] - p[0]);
    m.slab(rect(p[0], b0, q[0], b1), f, 'ribLight', { along: TH + Math.PI / 2 });
    for (const b of [b0, b1]) {
      const g = [[p[0], FOOT, b], [q[0], FOOT, b], [q[0], q[1], b], [p[0], p[1], b]], uv = [[p[0], FOOT], [q[0], FOOT], [q[0], q[1]], [p[0], p[1]]];
      b === b0 ? quad(g.slice().reverse(), 'chemistryConcrete', uv.slice().reverse()) : quad(g, 'chemistryConcrete', uv);
    }
  }
  m.block(rect(87.8, 72, 93, 79), 8.5, 9.2, { side: 'chemistryConcrete', top: 'chemistryRoof' });
  for (const b of [61, 70, 75, 79.5, 83.5, 91]) for (const a of [96.3, 99.7]) box([a, 11.35 - Math.abs(a - 98) * 0.29 + 0.15, b], [1.3, 0.5, 1.3], 'glassWhite');
  m.foot.push(rect(a0, b0, a1, b1));
  // its annexes, roofs falling away from the hall
  const lean = (r, yNear, yFar, nearB) => { m.wall(rect(...r), FOOT, (x, z) => yNear + (yFar - yNear) * Math.abs(bOf(x, z) - nearB) / Math.abs(r[3] - r[1]), 'chemistryConcrete', { closed: true, openings: [] }); m.slab(rect(...r), (x, z) => yNear + (yFar - yNear) * Math.abs(bOf(x, z) - nearB) / Math.abs(r[3] - r[1]) + 0.01, 'chemistryRoof'); m.foot.push(rect(...r)); };
  lean([93.4, 52, 102.7, 57.6], 8.3, 7, 57.6);
  lean([93.4, 93.6, 102.7, 99.8], 8.4, 7.4, 93.6);
  // the covered link from CH7 to the hall, and a white container in the yard
  lowBlock(rect(80.5, 84.5, 87.8, 87), 8.4, { one: true, roof: 'chemistryRoof', parapet: 0.2 });
  m.block(rect(81, 70.5, 87.5, 80), FOOT, 4.9, { side: 'whitePanel', top: 'whiteSteel' });
  m.foot.push(rect(81, 70.5, 87.5, 80));
  // Hofgebäude 2: one tall storey with a green roof
  lowBlock(poly([[87.7, -0.3], [108.3, -0.3], [108.3, 14.7], [102.7, 14.7], [102.7, 20.6], [93.3, 20.6], [93.3, 14.7], [87.7, 14.7]]), 6.8, { one: true });
}

// ---------------------------------------------------------------- hard ground seen on the aerial photo
m.ground.push({ cls: 'asphalt', poly: poly([[81.95, 46], [111, 46], [111, 104], [81.95, 104]]) });     // the yard round Hofgebäude 1
m.ground.push({ cls: 'parking', poly: poly([[81.95, 124.8], [113.5, 124.8], [113.5, 151], [81.95, 151]]) }); // car park between CH2 and CH3
m.ground.push({ cls: 'asphalt', poly: poly([[92, 151], [98, 151], [98, 172], [92, 172]]) });
m.ground.push({ cls: 'paving', poly: poly([[22, 154], [38, 154], [38, 159.6], [22, 159.6]]) });     // under the first canopy, to the doors
m.ground.push({ cls: 'paving', poly: poly([[22, 164.5], [38, 164.5], [38, 169.5], [22, 169.5]]) }); // under the second canopy
m.ground.push({ cls: 'paving', poly: poly([[7.5, 169.5], [48.5, 169.5], [50.5, 174], [54, 177.5], [58.5, 179], [58.5, 186.5], [50, 186.5], [50, 181.5],
  [26, 181.5], [26, 186.5], [7.5, 186.5]]) });                                                     // the paved forecourt in front of the entrance (DOP 2025)

export default m;
