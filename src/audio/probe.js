// probe.js: the questions the sounds ask the world, answered from the baked data (no Web Audio, no three.js rendering:
// Node runs it in tools/check/sounds.mjs on the same CollisionWorld as the browser).
//
//   coverAt(x, y, z)      the ground class under a foot ('built' on a deck or a model's floor)
//   shelter(x, y, z)      0..1: under a canopy, in a passage or a stair pit (something within 6 m overhead)
//   openness(x, z)        0..1: 1 on an open field, 0 between buildings (share of building cells within about 30 m)
//   treesNear(x, z, r)    tree crowns within r metres: [{ x, y (crown), z, h, d }]
//   treeDensity(x, z)     crowns within 40 m, as 0..1 (25 or more is 1)
//   road(x, z)            the loudest road: { x, z, d, kind ('major' | 'street') } or null beyond 450 m
//   water(x, z, r)        the nearest water within r metres: { x, z, d, stream (narrow running water, not a pond) }
//   exits                 the U6 exits with their stair pits: [{ ref, x, z, top (ground round it), pit: { x0, x1, z0, z1, floor, cx, cz } }]
//   exitPit(x, z)         the exit whose pit holds x, z, or null
//   mensa(x, z)           { inside, d (to the building's outline, 0 inside), x, z (nearest point of it) }
//
// Everything costly is indexed once at start: water and buildings on a 2 m grid with summed areas, trees and road
// segments in hash grids.

const STEP = 2;                                        // metres per cell of the coarse grids

/** Distance from p to segment ab, and the nearest point. */
function toSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz;
  const t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l)) : 0;
  const x = ax + dx * t, z = az + dz * t;
  return { x, z, d: Math.hypot(px - x, pz - z) };
}

function inRing(r, x, z) {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, zi] = r[i], [xj, zj] = r[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

class Hash {
  constructor(cell) { this.cell = cell; this.map = new Map(); }
  key(i, j) { return i * 65536 + j; }
  add(x, z, item) {
    const k = this.key(Math.floor(x / this.cell), Math.floor(z / this.cell));
    if (!this.map.has(k)) this.map.set(k, []);
    this.map.get(k).push(item);
  }
  each(x, z, r, fn) {
    const c = this.cell, i0 = Math.floor((x - r) / c), i1 = Math.floor((x + r) / c), j0 = Math.floor((z - r) / c), j1 = Math.floor((z + r) / c);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const l = this.map.get(this.key(i, j)); if (l) for (const it of l) fn(it); }
  }
}

export class Probe {
  /**
   * @param {object} o  world (CollisionWorld), trees (the trees pack: arrays xyz, h), map (map.json: roads, u6, zones)
   */
  constructor({ world, trees, map }) {
    this.world = world;
    const g = world.ground;
    this.classes = g.classes;
    this.#grids(g);
    this.#trees(trees);
    this.#roads(map?.roads ?? []);
    this.#exits(map?.u6 ?? [], world.terrain.holes ?? []);
    const ring = map?.zones?.mensa?.rings?.[0];
    this.mensaRing = ring ?? null;
  }

  // -------------------------------------------------------------- indexes

  #grids(g) {
    const k = Math.round(STEP / g.res), nx = Math.floor(g.nx / k), nz = Math.floor(g.nz / k);
    const water = new Uint8Array(nx * nz), built = new Uint8Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      // the middle cell of each 2 m block decides
      const c = g.data[((j * k + (k >> 1)) * g.nx + i * k + (k >> 1)) * 2];
      if (c === g.water) water[j * nx + i] = 1;
      else if (c === g.building) built[j * nx + i] = 1;
    }
    const sat = a => {
      const s = new Uint32Array((nx + 1) * (nz + 1));
      for (let j = 0; j < nz; j++) { let row = 0; for (let i = 0; i < nx; i++) { row += a[j * nx + i]; s[(j + 1) * (nx + 1) + i + 1] = s[j * (nx + 1) + i + 1] + row; } }
      return s;
    };
    Object.assign(this, { gx0: g.x0, gz0: g.z0, gnx: nx, gnz: nz, satWater: sat(water), satBuilt: sat(built) });
    // water points with how narrow the water is around them (a stream is narrow, a pond is not)
    this.waterPts = new Hash(16);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (water[j * nx + i]) {
      const share = this.#share(this.satWater, i, j, 6);
      this.waterPts.add(g.x0 + (i + 0.5) * STEP, g.z0 + (j + 0.5) * STEP, { x: g.x0 + (i + 0.5) * STEP, z: g.z0 + (j + 0.5) * STEP, stream: share < 0.35 });
    }
  }

  /** Share of set cells in the square of half width r cells around cell i, j. */
  #share(sat, i, j, r) {
    const W = this.gnx + 1, i0 = Math.max(0, i - r), i1 = Math.min(this.gnx, i + r + 1), j0 = Math.max(0, j - r), j1 = Math.min(this.gnz, j + r + 1);
    const n = (i1 - i0) * (j1 - j0);
    return n > 0 ? (sat[j1 * W + i1] - sat[j0 * W + i1] - sat[j1 * W + i0] + sat[j0 * W + i0]) / n : 0;
  }

  #trees(trees) {
    this.treeHash = new Hash(16);
    if (!trees) return;
    const { xyz, h } = trees.arrays;
    for (let i = 0; i < h.length; i++) this.treeHash.add(xyz[i * 3], xyz[i * 3 + 2], { x: xyz[i * 3], y: xyz[i * 3 + 1], z: xyz[i * 3 + 2], h: h[i] });
  }

  #roads(roads) {
    this.majors = [];
    this.streets = new Hash(48);
    for (const r of roads) {
      if (r.kind === 'path') continue;
      for (let i = 1; i < r.pts.length; i++) {
        const s = { a: r.pts[i - 1], b: r.pts[i], kind: r.kind };
        if (r.kind === 'major') this.majors.push(s);
        else this.streets.add((s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2, s);
      }
    }
  }

  #exits(u6, holes) {
    this.exits = [];
    for (const e of u6) {
      if (!e.ref) continue;                             // the lift
      let best = null, bd = 15;
      for (const h of holes) {
        const cx = (h.x0 + h.x1) / 2, cz = (h.z0 + h.z1) / 2, d = Math.hypot(cx - e.x, cz - e.z);
        if (d < bd) { bd = d; best = { ...h, cx, cz }; }
      }
      if (!best) continue;
      // the ground round the pit: the top of the stairs
      const t = this.world.terrain, m = 1.5, b = best;
      const top = [[b.cx, b.z0 - m], [b.cx, b.z1 + m], [b.x0 - m, b.cz], [b.x1 + m, b.cz]].reduce((s, [x, z]) => s + t.surfaceAt(x, z), 0) / 4;
      this.exits.push({ ref: e.ref, x: e.x, z: e.z, pit: best, top });
    }
  }

  // -------------------------------------------------------------- questions

  coverAt(x, y, z) {
    const w = this.world, t = w.terrain.surfaceAt(x, z), s = w.support(x, z, y + 0.3);
    if (s - t > 0.1 && !this.#pitAt(x, z)) return 'built';
    const c = w.classAt(x, z);
    return c < 0 ? 'field' : this.classes[c];
  }

  #pitAt(x, z) { return (this.world.terrain.holes ?? []).find(o => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1) ?? null; }

  shelter(x, y, z) {
    if (this.#pitAt(x, z)) return 1;
    const up = this.world.headroom(x, y + 1, z, 6);
    return up < 6 ? 1 : 0;
  }

  // The roof above the MW street or MI atrium can be over 16 m up.
  // Keep the 6 m acoustics probe for close reflections and Mensa levels.
  overhead(x, y, z) {
    return this.world.headroom(x, y, z, 45) < 45;
  }

  openness(x, z) {
    const i = Math.floor((x - this.gx0) / STEP), j = Math.floor((z - this.gz0) / STEP);
    return 1 - Math.min(1, this.#share(this.satBuilt, i, j, 15) * 2.5);
  }

  treesNear(x, z, r) {
    const out = [];
    this.treeHash.each(x, z, r, t => { const d = Math.hypot(t.x - x, t.z - z); if (d <= r) out.push({ x: t.x, y: t.y + t.h * 0.8, z: t.z, h: t.h, d }); });
    return out;
  }

  treeDensity(x, z) {
    let n = 0;
    this.treeHash.each(x, z, 40, t => { if (Math.hypot(t.x - x, t.z - z) <= 40) n++; });
    return Math.min(1, n / 25);
  }

  road(x, z) {
    let best = null, score = 0;
    const consider = (s, ref, weight) => {
      const p = toSegment(x, z, s.a[0], s.a[1], s.b[0], s.b[1]), v = weight * ref / (ref + p.d);
      if (v > score) { score = v; best = { ...p, kind: s.kind, weight: v }; }
    };
    for (const s of this.majors) consider(s, 30, 1);
    this.streets.each(x, z, 120, s => consider(s, 12, 0.3));
    return best && best.d < 450 ? best : null;
  }

  water(x, z, r = 25) {
    let best = null;
    this.waterPts.each(x, z, r, p => {
      const d = Math.hypot(p.x - x, p.z - z) - (p.stream ? 0 : 6);    // streams before pond edges at the same distance
      if (d <= r && (!best || d < best.score)) best = { x: p.x, z: p.z, d: Math.hypot(p.x - x, p.z - z), stream: p.stream, score: d };
    });
    return best;
  }

  exitPit(x, z) { return this.exits.find(e => x > e.pit.x0 && x < e.pit.x1 && z > e.pit.z0 && z < e.pit.z1) ?? null; }

  mensa(x, z) {
    const r = this.mensaRing;
    if (!r) return { inside: false, d: Infinity, x, z };
    if (inRing(r, x, z)) return { inside: true, d: 0, x, z };
    let best = { d: Infinity, x, z };
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const p = toSegment(x, z, r[j][0], r[j][1], r[i][0], r[i][1]);
      if (p.d < best.d) best = p;
    }
    return { inside: false, ...best };
  }
}

/** Distance from x, z to a rectangle { x0, x1, z0, z1 } (0 inside). */
export const toBox = (b, x, z) => Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.z0 - z, 0, z - b.z1));
