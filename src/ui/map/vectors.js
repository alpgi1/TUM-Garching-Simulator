// vectors.js: everything on the map that is drawn anew for each view: building shadows, roofs and canopies from a grid
// index, street names along the roads, the U6 and MyRadl symbols and the place labels, placed so that none overlap.
//
// It draws through a small part of the Canvas2D interface (paths, fill, stroke, text, save/restore, globalAlpha,
// setLineDash, measureText), which a real canvas gives in the browser and src/ui/map/svg.js imitates in Node. Coordinates
// are turned into screen pixels here, so labels stay upright and lines keep their width when the map turns.

export const INK = '#1d2a36', BLUE = '#3070b3';
export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const STYLE = {
  shadow: '#4b4234', shadowAlpha: 0.2,
  roof: '#e1dbd0', roofEdge: '#a39a8b',
  named: '#eadcc2', namedEdge: '#988670',
  canopy: '#e6e1d7', canopyEdge: '#978e7e',
  halo: '#fbfaf7',
};
const CELL = 64;                                     // footprint grid, metres
const widths = new Map();

/** Text widths from a canvas, kept: the same few names are measured on every redraw. */
export const canvasMeasure = ctx => (t, f) => {
  const k = `${f}|${t}`;
  let w = widths.get(k);
  if (w === undefined) { ctx.font = f; w = ctx.measureText(t).width; widths.set(k, w); }
  return w;
};
const PAD = 3;                                       // free pixels around every label

/** A map view: centre (world), pixels per metre, turn (radians; heading-up is minus the camera's yaw), size in pixels. */
export class MapView {
  constructor({ cx, cz, ppm, rot = 0, w, h }) {
    Object.assign(this, { cx, cz, ppm, rot, w, h });
    this.c = Math.cos(rot); this.s = Math.sin(rot);
  }

  sx(x, z) { return this.w / 2 + ((x - this.cx) * this.c - (z - this.cz) * this.s) * this.ppm; }
  sy(x, z) { return this.h / 2 + ((x - this.cx) * this.s + (z - this.cz) * this.c) * this.ppm; }

  toWorld(px, py) {
    const u = (px - this.w / 2) / this.ppm, v = (py - this.h / 2) / this.ppm;
    return [this.cx + u * this.c + v * this.s, this.cz - u * this.s + v * this.c];
  }

  /** The world box that holds the whole view: [x0, z0, x1, z1]. */
  bounds(margin = 0) {
    const pts = [[0, 0], [this.w, 0], [0, this.h], [this.w, this.h]].map(([a, b]) => this.toWorld(a, b));
    const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]);
    return [Math.min(...xs) - margin, Math.min(...zs) - margin, Math.max(...xs) + margin, Math.max(...zs) + margin];
  }
}

/** What a kind of place is called on its card and in the place list. */
export const KIND = {
  faculty: 'Faculty', centre: 'Research centre', institute: 'Research institute', lecture: 'Lecture halls', amenity: 'Campus life',
  transport: 'U-Bahn', sport: 'Sport', art: 'Art', landmark: 'Landmark', company: 'Company',
};

const inRing = (r, x, z) => {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, zi] = r[i], [xj, zj] = r[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
};
/** Distance from a point to the nearest of some footprints' outer rings; 0 inside one. */
const wallDistance = (feet, x, z) => {
  let d = Infinity;
  for (const f of feet) {
    if (x < f.bb[0] - d || x > f.bb[2] + d || z < f.bb[1] - d || z > f.bb[3] + d) continue;
    for (const poly of f.polys) {
      const r = poly[0];
      if (inRing(r, x, z)) return 0;
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const [ax, az] = r[j], [bx, bz] = r[i], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
        const t = L2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)) : 0;
        d = Math.min(d, Math.hypot(ax + t * dx - x, az + t * dz - z));
      }
    }
  }
  return d;
};
const SITE = 20000;                                  // m²: a zone without buildings larger than this is a whole site
const DOOR = 4;                                      // m: this near a place's door spot, the player is at that place
const GROW = { 1: 10, 2: 8, 3: 6 };                  // as tools/bake/map.mjs grows a building's zone, by tier
/** Distance from a point to the nearest edge of some rings. */
const edgeDistance = (rings, x, z) => Math.min(...rings.map(r => {
  let d = Infinity;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, az] = r[j], [bx, bz] = r[i], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    const t = L2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)) : 0;
    d = Math.min(d, Math.hypot(ax + t * dx - x, az + t * dz - z));
  }
  return d;
}));
/**
 * How far a point inside a place's zone is from the place itself: from its own buildings' walls (0 inside); for a building
 * known only from OSM (a tent), from its outline, the zone's edge less the growth; for a point of interest (a U6 exit, a
 * sculpture, a pitch), from its point less 5 m; a whole site comes last.
 */
function distanceTo(p, x, z) {
  if (p.own.length) return wallDistance(p.own, x, z);
  if (p.zone.area >= SITE) return 1e6;
  if (p.building) return Math.max(0, GROW[p.tier] - edgeDistance(p.zone.rings, x, z));
  return Math.max(0, Math.hypot(x - p.x, z - p.z) - 5);
}
const ringArea = r => Math.abs(r.reduce((a, [x, z], i) => { const [u, v] = r[(i + 1) % r.length]; return a + x * v - u * z; }, 0)) / 2;

/**
 * Everything the map draws, gathered once from the packs.
 * @param {{ manifest, buildings: object[] (buildings.json), map: object (map.json) }} o
 */
export class MapData {
  constructor({ manifest, buildings, map }) {
    this.manifest = manifest;
    this.box = map.box;
    this.roads = map.roads;
    this.u6 = map.u6.filter(e => e.ref);
    this.bikes = map.bikes;
    const hidden = new Set(map.models.flatMap(m => m.hide));
    // footprints: { rings (polygons as [outer, ...courts]), h, canopy, place, bb }
    const feet = [];
    buildings.forEach((b, i) => {
      if (hidden.has(i) || !b.foot.length) return;
      feet.push({ polys: b.foot, h: Math.max(0, b.height - b.ground), canopy: !!b.canopy, place: b.place });
    });
    for (const m of map.models) for (const r of m.rings) feet.push({ polys: [[r.pts]], h: r.h, canopy: false, place: r.place ?? m.place });
    for (const f of feet) {
      const pts = f.polys.flatMap(p => p[0]), xs = pts.map(p => p[0]), zs = pts.map(p => p[1]);
      f.bb = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
      f.area = f.polys.reduce((a, p) => a + ringArea(p[0]), 0);
    }
    // canopies first, so roofs that stand over them are drawn on top
    feet.sort((a, b) => (b.canopy - a.canopy) || (a.h - b.h));
    this.feet = feet;
    this.grid = new Map();
    feet.forEach((f, k) => {
      for (let i = Math.floor(f.bb[0] / CELL); i <= Math.floor(f.bb[2] / CELL); i++) for (let j = Math.floor(f.bb[1] / CELL); j <= Math.floor(f.bb[3] / CELL); j++) {
        const key = i * 4096 + j;
        if (!this.grid.has(key)) this.grid.set(key, []);
        this.grid.get(key).push(k);
      }
    });
    // places with their label point, main building and zone
    this.places = manifest.places.map(p => {
      const zone = map.zones[p.id], [lx, lz] = map.labels[p.id] ?? [p.x, p.z];
      const own = feet.filter(f => f.place === p.id && !f.canopy);
      const main = own.length ? own.reduce((a, f) => (f.area > a.area ? f : a)) : null;
      const exit = p.kind === 'transport' ? this.u6.find(e => Math.hypot(e.x - p.x, e.z - p.z) < 6) : null;
      return { ...p, lx, lz, main, own, zone, short: exit && p.id !== 'u6' ? exit.ref : null, size: main ? own.reduce((a, f) => a + f.area, 0) : zone?.area ?? 0 };
    });
    this.byId = Object.fromEntries(this.places.map(p => [p.id, p]));
    for (const r of this.roads) {                    // lengths along each road, for spacing its name
      r.len = [0];
      for (let i = 1; i < r.pts.length; i++) r.len.push(r.len[i - 1] + Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]));
    }
  }

  /** Footprints whose box meets the world box [x0, z0, x1, z1]. */
  feetIn([x0, z0, x1, z1]) {
    const seen = new Set(), out = [];
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
      for (const k of this.grid.get(i * 4096 + j) ?? []) {
        if (seen.has(k)) continue;
        seen.add(k);
        const f = this.feet[k];
        if (f.bb[0] <= x1 && f.bb[2] >= x0 && f.bb[1] <= z1 && f.bb[3] >= z0) out.push(k);
      }
    }
    return out.sort((a, b) => a - b).map(k => this.feet[k]);
  }

  /**
   * The place the point is in, or null. Of the zones that hold it: the place whose own buildings are nearest (zones grow
   * a few metres beyond the walls, so two can overlap between neighbours; see distanceTo), then the higher tier, then the
   * smaller zone. Near a place's door spot (where the map's teleport puts the player) that place counts as at 0 m, even
   * where the spot is outside its zone (a public spot outside a fence).
   */
  placeAt(x, z) {
    let best = null, bestD = Infinity;
    for (const p of this.places) {
      const zn = p.zone, atDoor = p.door && Math.hypot(x - p.door[0], z - p.door[1]) < DOOR;
      if (!zn || (!atDoor && (x < zn.bb[0] || x > zn.bb[2] || z < zn.bb[1] || z > zn.bb[3] || !zn.rings.some(r => inRing(r, x, z))))) continue;
      const d = atDoor ? 0 : Math.floor(distanceTo(p, x, z) / 2);    // in steps of 2 m: closer than that, tier and size decide
      if (!best || d < bestD || (d === bestD && (p.tier < best.tier || (p.tier === best.tier && zn.area < best.zone.area)))) { best = p; bestD = d; }
    }
    return best;
  }
}

// ------------------------------------------------------------------ boxes

const hits = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
const grown = (b, d) => ({ x0: b.x0 - d, y0: b.y0 - d, x1: b.x1 + d, y1: b.y1 + d });

/** Corners of a box turned by angle a about its centre (for street names). */
const corners = (cx, cy, w, h, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([u, v]) => [cx + u * c - v * s, cy + u * s + v * c]);
};
/** Whether two convex polygons overlap (separating axes). */
function overlap(P, Q) {
  for (const poly of [P, Q]) for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length], nx = ay - by, ny = bx - ax;
    let p0 = Infinity, p1 = -Infinity, q0 = Infinity, q1 = -Infinity;
    for (const [x, y] of P) { const d = x * nx + y * ny; p0 = Math.min(p0, d); p1 = Math.max(p1, d); }
    for (const [x, y] of Q) { const d = x * nx + y * ny; q0 = Math.min(q0, d); q1 = Math.max(q1, d); }
    if (p1 <= q0 || q1 <= p0) return false;
  }
  return true;
}
const boxPoly = b => [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]];

// ------------------------------------------------------------------ labels

/** Label fonts by tier: size in pixels and weight; street names and symbol letters. */
export const LABEL = {
  1: { size: 12.5, weight: 650, alpha: 1, wrap: 120 },
  2: { size: 11, weight: 500, alpha: 0.8, wrap: 104 },
  3: { size: 10.5, weight: 500, alpha: 0.7, wrap: 96 },
  street: { size: 10.5, weight: 400, alpha: 0.62 },
};
const font = (st, family, italic = false) => `${italic ? 'italic ' : ''}${st.weight} ${st.size}px ${family}`;

/**
 * Split a name into two lines when it is too wide: at the space, or after the hyphen, that makes the longer line
 * shortest ("U6 Garching-" over "Forschungszentrum").
 */
function wrap(text, maxW, measure) {
  const full = measure(text);
  const cuts = [...text.matchAll(/ |-(?=\p{L})/gu)].map(m => m.index);
  if (full <= maxW || !cuts.length) return { lines: [text], w: full };
  let best = null;
  for (const i of cuts) {
    const a = text[i] === '-' ? text.slice(0, i + 1) : text.slice(0, i), b = text.slice(i + 1).trim(), w = Math.max(measure(a), measure(b));
    if (!best || w < best.w) best = { lines: [a, b], w };
  }
  return best;
}

/** Where a ray from (x, y) along (dx, dy) leaves a screen polygon (the nearest crossing), as a distance, or 0. */
function rayExit(poly, x, y, dx, dy) {
  let best = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[j], [bx, by] = poly[i], ex = bx - ax, ey = by - ay, den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((ax - x) * ey - (ay - y) * ex) / den, u = ((ax - x) * dy - (ay - y) * dx) / den;
    if (t > 0 && u >= 0 && u <= 1 && (best === 0 || t < best)) best = t;
  }
  return best;
}

/**
 * Place the labels of the places in view: by tier, then by size; each tries its building (when the name has 8 pixels of
 * roof on either side), then eight places around it, then eight further out with a leader, and is left out if
 * all of them hit an earlier label or an obstacle.
 * @param {MapView} view
 * @param {MapData} data
 * @param {(text: string, font: string) => number} measure
 * @param {object} o  { family, obstacles: [{x0,y0,x1,y1}], inside(box) -> bool, minTier3 (px/m from which tier 3 shows), only: Set of ids }
 * @returns {{ placed: object[], dropped: object[] }}
 */
export function placeLabels(view, data, measure, { family = FONT, obstacles = [], inside = () => true, minTier3 = 2, only = null } = {}) {
  const [x0, z0, x1, z1] = view.bounds(40);
  const want = data.places.filter(p => (!only || only.has(p.id)) && p.lx > x0 && p.lx < x1 && p.lz > z0 && p.lz < z1 && (p.tier < 3 || view.ppm >= minTier3));
  want.sort((a, b) => a.tier - b.tier || b.size - a.size);
  const taken = obstacles.map(o => grown(o, 0)), placed = [], dropped = [];
  // each place's own label point: another place's label keeps off it if it can (Atom-Ei's off the FRM II hall)
  const anchors = want.map(p => { const x = view.sx(p.lx, p.lz), y = view.sy(p.lx, p.lz); return { id: p.id, x0: x - 9, y0: y - 9, x1: x + 9, y1: y + 9 }; });
  for (const p of want) {
    const st = LABEL[p.tier] ?? LABEL[3], f = font(st, family), m = t => measure(t, f);
    const text = p.short ?? p.name, { lines, w } = p.short ? { lines: [text], w: m(text) } : wrap(text, st.wrap, m);
    const lh = st.size * 1.18, h = lh * lines.length;
    const ax = view.sx(p.lx, p.lz), ay = view.sy(p.lx, p.lz);
    // the building's outline on screen, and the room the label has on it
    const poly = p.main?.polys.reduce((a, q) => (q[0].length > a.length ? q[0] : a), []).map(([x, z]) => [view.sx(x, z), view.sy(x, z)]) ?? null;
    const cands = [];
    if (poly?.length) {
      const span = rayExit(poly, ax, ay, 1, 0) + rayExit(poly, ax, ay, -1, 0), tall = rayExit(poly, ax, ay, 0, 1) + rayExit(poly, ax, ay, 0, -1);
      if (span >= w + 16 && tall >= h + 8) cands.push({ cx: ax, cy: ay, leader: null });
    }
    const r0 = p.short ? 9 : poly ? 0 : 3;            // a point place: around its dot or symbol
    for (const gap of [4, 16]) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) {
        const edge = poly?.length ? rayExit(poly, ax, ay, dx, dy) : r0, ex = ax + dx * edge, ey = ay + dy * edge;
        // the label's centre: beyond the edge by the gap and by half its own size along the direction
        const cx = ex + dx * (gap + w / 2), cy = ey + dy * (gap + h / 2);
        cands.push({ cx, cy, leader: gap > 4 ? [ex, ey] : null });
      }
    }
    let got = null;
    const others = anchors.filter(a => a.id !== p.id);
    for (const strict of [true, false]) {
      for (const c of cands) {
        const box = { x0: c.cx - w / 2, y0: c.cy - h / 2, x1: c.cx + w / 2, y1: c.cy + h / 2 }, g = grown(box, PAD);
        if (!inside(box) || taken.some(t => hits(g, t)) || (strict && others.some(a => hits(box, a)))) continue;
        got = { ...c, box };
        break;
      }
      if (got) break;
    }
    if (!got) { dropped.push(p); continue; }
    taken.push(got.box);
    placed.push({ id: p.id, tier: p.tier, lines, w, h, lh, font: f, alpha: st.alpha, ...got, anchor: [ax, ay], point: !poly?.length && !p.short });
  }
  return { placed, dropped };
}

/**
 * Street names along the roads: once per 250 m of road at most, on a straight enough stretch, upright, and only where
 * they hit no place label (their boxes are passed in `taken`).
 */
export function placeStreets(view, data, measure, { family = FONT, taken = [], inside = () => true, every = 250 } = {}) {
  const f = font(LABEL.street, family, true), h = LABEL.street.size * 1.2, out = [];
  const polys = taken.map(b => boxPoly(grown(b, PAD)));
  const [x0, z0, x1, z1] = view.bounds(20);
  for (const r of data.roads) {
    if (!r.pts.some(([x, z]) => x > x0 && x < x1 && z > z0 && z < z1)) continue;
    const w = measure(r.name, f), total = r.len.at(-1);
    if (total * view.ppm < w + 16) continue;
    const n = Math.max(1, Math.floor(total / every));
    for (let k = 0; k < n; k++) {
      const want = total * (k + 0.5) / n;
      // the straight run (segments turning less than 10 degrees) nearest to `want` that is long enough on screen
      let best = null;
      for (let i = 0; i + 1 < r.pts.length; i++) {
        let j = i + 1;
        const a0 = Math.atan2(r.pts[i + 1][1] - r.pts[i][1], r.pts[i + 1][0] - r.pts[i][0]);
        while (j + 1 < r.pts.length) {
          const a1 = Math.atan2(r.pts[j + 1][1] - r.pts[j][1], r.pts[j + 1][0] - r.pts[j][0]);
          if (Math.abs(((a1 - a0 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) > 0.17) break;
          j++;
        }
        const L = (r.len[j] - r.len[i]) * view.ppm;
        if (L < w + 12) continue;
        const mid = Math.min(Math.max(want, r.len[i] + (w / 2 + 6) / view.ppm), r.len[j] - (w / 2 + 6) / view.ppm), d = Math.abs(mid - want);
        if (!best || d < best.d) best = { i, j, mid, d };
      }
      if (!best || best.d > every / 2) continue;
      // the point at `mid` along the run, and the run's direction on screen
      let s = best.i;
      while (s + 1 < best.j && r.len[s + 1] < best.mid) s++;
      const [ax, az] = r.pts[s], [bx, bz] = r.pts[s + 1], t = (best.mid - r.len[s]) / ((r.len[s + 1] - r.len[s]) || 1);
      const px = ax + (bx - ax) * t, pz = az + (bz - az) * t, cx = view.sx(px, pz), cy = view.sy(px, pz);
      const [ex, ez] = r.pts[best.j], [sx0, sz0] = r.pts[best.i];
      let a = Math.atan2(view.sy(ex, ez) - view.sy(sx0, sz0), view.sx(ex, ez) - view.sx(sx0, sz0));
      if (a > Math.PI / 2) a -= Math.PI; else if (a < -Math.PI / 2) a += Math.PI;
      const P = corners(cx, cy, w + 2 * PAD, h + 2 * PAD, a);
      const bb = { x0: Math.min(...P.map(q => q[0])), y0: Math.min(...P.map(q => q[1])), x1: Math.max(...P.map(q => q[0])), y1: Math.max(...P.map(q => q[1])) };
      if (!inside(bb) || polys.some(q => overlap(P, q))) continue;
      polys.push(P);
      out.push({ name: r.name, cx, cy, a, w, h, font: f, poly: P });
    }
  }
  return out;
}

// ------------------------------------------------------------------ drawing

function path(ctx, view, polys, dx = 0, dy = 0) {
  ctx.beginPath();
  for (const poly of polys) for (const ring of poly) {
    ring.forEach(([x, z], i) => { const sx = view.sx(x, z) + dx, sy = view.sy(x, z) + dy; if (i) ctx.lineTo(sx, sy); else ctx.moveTo(sx, sy); });
    ctx.closePath();
  }
}

/** Shadows, canopies and roofs of the buildings in view. */
export function drawBuildings(ctx, view, data) {
  const feet = data.feetIn(view.bounds(30));
  const k = Math.min(1, 0.55 + view.ppm * 0.2);      // thinner edges when zoomed out
  ctx.save();
  ctx.lineJoin = 'round';
  // shadows: down and to the right, as on a printed map, by height
  ctx.fillStyle = STYLE.shadow;
  ctx.globalAlpha = STYLE.shadowAlpha;
  for (const f of feet) {
    if (f.canopy || f.h < 1) continue;
    const d = Math.min(f.h, 30) * 0.12 * view.ppm;
    path(ctx, view, f.polys, d * 0.8, d);
    ctx.fill('evenodd');
  }
  ctx.globalAlpha = 1;
  for (const f of feet) {
    path(ctx, view, f.polys);
    if (f.canopy) {
      ctx.globalAlpha = 0.55; ctx.fillStyle = STYLE.canopy; ctx.fill('evenodd'); ctx.globalAlpha = 1;
      ctx.setLineDash([2, 1.6]); ctx.lineWidth = 0.7; ctx.strokeStyle = STYLE.canopyEdge; ctx.stroke(); ctx.setLineDash([]);
    } else {
      ctx.fillStyle = f.place ? STYLE.named : STYLE.roof; ctx.fill('evenodd');
      ctx.lineWidth = (f.place ? 1 : 0.8) * k; ctx.strokeStyle = f.place ? STYLE.namedEdge : STYLE.roofEdge; ctx.stroke();
    }
  }
  ctx.restore();
}

function haloText(ctx, text, x, y, alpha, halo = 3) {
  ctx.globalAlpha = 0.92;
  ctx.lineWidth = halo; ctx.strokeStyle = STYLE.halo; ctx.lineJoin = 'round';
  ctx.strokeText(text, x, y);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = INK;
  ctx.fillText(text, x, y);
  ctx.globalAlpha = 1;
}

export function drawStreets(ctx, streets) {
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const s of streets) {
    ctx.save();
    ctx.translate(s.cx, s.cy); ctx.rotate(s.a);
    ctx.font = s.font;
    haloText(ctx, s.name, 0, 0, LABEL.street.alpha, 2.6);
    ctx.restore();
  }
  ctx.restore();
}

export function drawLabels(ctx, labels) {
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const l of labels) {
    if (l.point) { ctx.beginPath(); ctx.arc(l.anchor[0], l.anchor[1], 2.2, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.globalAlpha = 0.7; ctx.fill(); ctx.globalAlpha = 1; }
    if (l.leader) {
      // from the building's edge to the nearest point of the label's box
      const bx = Math.min(Math.max(l.leader[0], l.box.x0), l.box.x1), by = Math.min(Math.max(l.leader[1], l.box.y0), l.box.y1);
      ctx.beginPath(); ctx.moveTo(l.leader[0], l.leader[1]); ctx.lineTo(bx, by);
      ctx.lineWidth = 1; ctx.strokeStyle = INK; ctx.globalAlpha = 0.45; ctx.stroke(); ctx.globalAlpha = 1;
    }
    ctx.font = l.font;
    l.lines.forEach((t, i) => haloText(ctx, t, l.cx, l.cy + (i - (l.lines.length - 1) / 2) * l.lh, l.alpha));
  }
  ctx.restore();
}

/** A rounded square of side s centred at x, y. */
function rounded(ctx, x, y, s, r) {
  const a = x - s / 2, b = y - s / 2;
  ctx.beginPath();
  ctx.moveTo(a + r, b); ctx.lineTo(a + s - r, b); ctx.arc(a + s - r, b + r, r, -Math.PI / 2, 0);
  ctx.lineTo(a + s, b + s - r); ctx.arc(a + s - r, b + s - r, r, 0, Math.PI / 2);
  ctx.lineTo(a + r, b + s); ctx.arc(a + r, b + s - r, r, Math.PI / 2, Math.PI);
  ctx.lineTo(a, b + r); ctx.arc(a + r, b + r, r, Math.PI, Math.PI * 1.5);
  ctx.closePath();
}

/** The U-Bahn sign: a white U on TUM blue (the map's one accent). */
export function drawU(ctx, x, y, s = 14, family = FONT) {
  ctx.save();
  rounded(ctx, x, y, s, s * 0.18);
  ctx.fillStyle = BLUE; ctx.fill();
  ctx.lineWidth = 1.2; ctx.strokeStyle = '#ffffff'; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = `700 ${s * 0.78}px ${family}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('U', x, y + s * 0.04);
  ctx.restore();
}

/** A rental-bike station: a small bicycle in a white disc. own: the player's bike, white on TUM blue. */
export function drawBike(ctx, x, y, s = 15, own = false) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, s / 2, 0, Math.PI * 2);
  ctx.fillStyle = own ? BLUE : '#ffffff'; ctx.fill(); ctx.lineWidth = own ? 1.5 : 1; ctx.strokeStyle = own ? '#ffffff' : INK; ctx.globalAlpha = own ? 1 : 0.55; ctx.stroke(); ctx.globalAlpha = own ? 1 : 0.85;
  const k = s / 15, r = 2.3 * k, w = 3.3 * k;
  ctx.lineWidth = 1.1 * k; ctx.strokeStyle = own ? '#ffffff' : INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(x - w, y + 1.4 * k, r, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w, y + 1.4 * k, r, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - w, y + 1.4 * k); ctx.lineTo(x - 0.6 * k, y + 1.4 * k); ctx.lineTo(x + 1.6 * k, y - 2 * k); ctx.lineTo(x - 1.6 * k, y - 2 * k); ctx.closePath();
  ctx.moveTo(x + 1.6 * k, y - 2 * k); ctx.lineTo(x + w, y + 1.4 * k);
  ctx.moveTo(x - 1.6 * k, y - 2 * k); ctx.lineTo(x - 2 * k, y - 3.2 * k);
  ctx.moveTo(x + 1.6 * k, y - 2 * k); ctx.lineTo(x + 1.2 * k, y - 3.4 * k);
  ctx.stroke();
  ctx.restore();
}

/** The player: a TUM-blue arrow pointing along a (radians, screen; 0 = up). */
export function drawArrow(ctx, x, y, a, s = 13) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(a);
  ctx.beginPath(); ctx.moveTo(0, -s * 0.62); ctx.lineTo(s * 0.46, s * 0.46); ctx.lineTo(0, s * 0.22); ctx.lineTo(-s * 0.46, s * 0.46); ctx.closePath();
  ctx.globalAlpha = 0.25; ctx.fillStyle = '#000000'; ctx.translate(0.6, 1.2); ctx.fill(); ctx.translate(-0.6, -1.2); ctx.globalAlpha = 1;
  ctx.fillStyle = BLUE; ctx.fill();
  ctx.lineWidth = 1.6; ctx.lineJoin = 'round'; ctx.strokeStyle = '#ffffff'; ctx.stroke();
  ctx.restore();
}

/** A pin for a chosen spot (the teleport target). */
export function drawPin(ctx, x, y, s = 22) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.arc(x, y - s * 0.62, s * 0.34, Math.PI * 0.78, Math.PI * 0.22);
  ctx.closePath();
  ctx.globalAlpha = 0.25; ctx.fillStyle = '#000000'; ctx.translate(0.6, 1.2); ctx.fill(); ctx.translate(-0.6, -1.2); ctx.globalAlpha = 1;
  ctx.fillStyle = BLUE; ctx.fill();
  ctx.lineWidth = 1.5; ctx.strokeStyle = '#ffffff'; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y - s * 0.62, s * 0.12, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.restore();
}

/** The symbols in view as obstacles for the labels: [{ kind, x, y, box }]. */
export function symbolsIn(view, data) {
  const out = [];
  const add = (kind, e, s) => {
    const x = view.sx(e.x, e.z), y = view.sy(e.x, e.z);
    if (x < -s || y < -s || x > view.w + s || y > view.h + s) return;
    out.push({ kind, x, y, ref: e.ref, name: e.name, box: { x0: x - s / 2, y0: y - s / 2, x1: x + s / 2, y1: y + s / 2 } });
  };
  for (const e of data.u6) add('u6', e, view.ppm >= 1.5 ? 15 : 13);
  for (const e of data.bikes) add('bike', e, view.ppm >= 1.5 ? 15 : 13);
  return out;
}

export function drawSymbols(ctx, symbols, family = FONT) {
  for (const s of symbols) {
    const size = s.box.x1 - s.box.x0;
    if (s.kind === 'u6') drawU(ctx, s.x, s.y, size, family); else drawBike(ctx, s.x, s.y, size);
  }
}

/**
 * The whole vector layer for a view. Returns what it placed (labels and street names), for the checks.
 * @param {object} o  { family, measure, obstacles, inside, streets (true), labels (true) }
 */
export function drawVectors(ctx, view, data, { family = FONT, measure, obstacles = [], inside = () => true, streets = true, labels = true } = {}) {
  measure ??= canvasMeasure(ctx);
  drawBuildings(ctx, view, data);
  const symbols = symbolsIn(view, data);
  const blocks = [...obstacles, ...symbols.map(s => s.box)];
  const placed = labels ? placeLabels(view, data, measure, { family, obstacles: blocks, inside }) : { placed: [], dropped: [] };
  const names = streets && view.ppm >= 1.5 ? placeStreets(view, data, measure, { family, taken: [...blocks, ...placed.placed.map(l => l.box)], inside }) : [];
  drawStreets(ctx, names);
  drawSymbols(ctx, symbols, family);
  drawLabels(ctx, placed.placed);
  return { ...placed, streets: names, symbols };
}
