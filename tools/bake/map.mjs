// map.mjs: what the in-app map needs that the other packs do not hold (written to data/pack/map.json.gz):
//
//   roads    named streets and paths as polylines, joined where they meet: { name, kind, pts }
//   u6       the U-Bahn entrances: { ref, x, z } (ref 'A', 'B', 'C', or null for the lift)
//   bikes    MyRadl rental stations: { name, x, z }
//   zones    per place: { rings, area, bb } where the place counts as "here" (place cards, the name under the minimap)
//   labels   per place: [x, z], a point well inside its main building, where its name goes on the map
//   models   footprints of the hand-made models with their own heights; they stand in for the LoD2 buildings in `hide`
//
// It also finds a door spot per place: where teleporting to the place puts the player, facing the building. The spot is
// written into the manifest's places (door: [x, z, yaw in degrees]).
import polygonClipping from 'polygon-clipping';
import { pointIn, ringArea } from './osm.mjs';

const GROW = { 1: 10, 2: 8, 3: 6 };                  // a building's zone reaches this far beyond its walls (by tier)
const RADIUS = { 1: 40, 2: 25, 3: 15 };              // a place without a building: a circle this big
const STREETS = new Set(['primary', 'secondary', 'secondary_link', 'tertiary', 'unclassified', 'residential', 'living_street',
  'service', 'pedestrian', 'path', 'track', 'cycleway']);
const MAJOR = new Set(['primary', 'secondary', 'secondary_link', 'tertiary']);
const MINOR = new Set(['path', 'track', 'cycleway', 'pedestrian']);
const PATHS = new Set(['footway', 'path', 'pedestrian', 'cycleway', 'service', 'living_street', 'residential', 'unclassified', 'tertiary', 'secondary']);
// OSM entrance values in the order a visitor would pick them; others (service, exit, emergency) are not for visitors
const DOOR_RANK = { main: 0, yes: 1, secondary: 2, staircase: 3, shop: 4 };
const OUT = 4;                                       // a door spot stands this far in front of the wall (the camera sees the door)

const r1 = v => Math.round(v * 10) / 10;
const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;

/** Douglas-Peucker on an open polyline. */
export function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(), [ax, az] = pts[a], [bx, bz] = pts[b], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1;
    let best = -1, bd = tol;
    for (let i = a + 1; i < b; i++) { const d = Math.abs(dx * (az - pts[i][1]) - (ax - pts[i][0]) * dz) / L; if (d > bd) { bd = d; best = i; } }
    if (best > 0) { keep[best] = 1; stack.push([a, best], [best, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

/** A closed ring simplified, split at the point farthest from the first so both halves have a real line between ends. */
function simplifyRing(ring, tol) {
  const pts = dist2(ring[0], ring.at(-1)) < 1e-9 ? ring.slice(0, -1) : ring;
  if (pts.length < 5) return pts;
  let far = 0, best = 0;
  pts.forEach((p, i) => { const d = dist2(p, pts[0]); if (d > best) { best = d; far = i; } });
  return [...simplify(pts.slice(0, far + 1), tol).slice(0, -1), ...simplify([...pts.slice(far), pts[0]], tol).slice(0, -1)];
}

const circle = ([x, z], r, n = 16) => Array.from({ length: n }, (_, i) => [x + Math.sin(i / n * Math.PI * 2) * r, z - Math.cos(i / n * Math.PI * 2) * r]);

/** Rings grown by d (the Minkowski sum with a disc): the union of the rings, a band along each edge and a disc at each corner. */
function grow(rings, d) {
  const parts = [];
  for (const r of rings) {
    parts.push([r]);
    for (let i = 0; i < r.length; i++) {
      const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L > 1e-6) {
        const nx = -(b[1] - a[1]) / L * d, nz = (b[0] - a[0]) / L * d;
        parts.push([[[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]]]);
      }
      parts.push([circle(a, d, 12)]);
    }
  }
  return union(parts);
}

/** polygon-clipping's union, with the points snapped to a grid (it can lose a segment on nearly equal coordinates). */
function union(parts) {
  for (const q of [100, 20, 10]) {
    try { return polygonClipping.union(...parts.map(poly => poly.map(r => r.map(([x, z]) => [Math.round(x * q) / q, Math.round(z * q) / q])))); } catch { /* next grid */ }
  }
  throw new Error('map: union failed');
}

/** A polyline grown by r: a capsule along each segment. */
const growLine = (pts, r) => union([...pts.map(p => [circle(p, r, 24)]),
  ...pts.slice(1).map((b, i) => { const a = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L * r, nz = (b[0] - a[0]) / L * r; return [[[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]]]; })]);

/** The zone as stored: outer rings only (a courtyard is still "here"), simplified, with its area and bounding box. */
function zoneOf(multi) {
  const rings = multi.map(poly => simplifyRing(poly[0], 0.75)).filter(r => r.length > 2);
  const area = rings.reduce((a, r) => a + Math.abs(ringArea(r)), 0);
  const xs = rings.flat().map(p => p[0]), zs = rings.flat().map(p => p[1]);
  return { rings: rings.map(r => r.map(([x, z]) => [r1(x), r1(z)])), area: Math.round(area), bb: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)].map(r1) };
}

/** Distance from a point to the edges of rings. */
function edgeDist(rings, x, z) {
  let d = Infinity;
  for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, az] = r[j], [bx, bz] = r[i], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    d = Math.min(d, Math.hypot(ax + t * dx - x, az + t * dz - z));
  }
  return d;
}

/** The point inside a polygon farthest from its edges (a grid search, refined twice): where a label sits best. */
function labelPoint(poly) {
  const xs = poly[0].map(p => p[0]), zs = poly[0].map(p => p[1]);
  let x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  const inside = (x, z) => pointIn(poly[0], [x, z]) && !poly.slice(1).some(h => pointIn(h, [x, z]));
  let best = [(x0 + x1) / 2, (z0 + z1) / 2], bd = -1;
  for (let pass = 0; pass < 3; pass++) {
    const step = Math.max(x1 - x0, z1 - z0) / 24;
    for (let x = x0; x <= x1 + 1e-9; x += step) for (let z = z0; z <= z1 + 1e-9; z += step) {
      if (!inside(x, z)) continue;
      const d = edgeDist(poly, x, z);
      if (d > bd) { bd = d; best = [x, z]; }
    }
    [x0, x1, z0, z1] = [best[0] - step * 2, best[0] + step * 2, best[1] - step * 2, best[1] + step * 2];
  }
  return best;
}

/** Join polylines that share an end into longer ones. */
function chain(lines) {
  const out = [], left = lines.map(l => [...l]), same = (a, b) => dist2(a, b) < 0.25;
  while (left.length) {
    let cur = left.pop(), grew = true;
    while (grew) {
      grew = false;
      for (let i = 0; i < left.length; i++) {
        const w = left[i];
        if (same(w[0], cur.at(-1))) cur = cur.concat(w.slice(1));
        else if (same(w.at(-1), cur.at(-1))) cur = cur.concat(w.slice(0, -1).reverse());
        else if (same(w.at(-1), cur[0])) cur = w.slice(0, -1).concat(cur);
        else if (same(w[0], cur[0])) cur = w.slice(1).reverse().concat(cur);
        else continue;
        left.splice(i, 1); grew = true; break;
      }
    }
    out.push(cur);
  }
  return out;
}

/** The runs of a polyline that lie inside a box. */
function clip(pts, b) {
  const runs = [];
  let run = [];
  for (const p of pts) {
    if (p[0] > b.x0 && p[0] < b.x1 && p[1] > b.z0 && p[1] < b.z1) run.push(p);
    else { if (run.length) run.push(p); if (run.length > 1) runs.push(run); run = []; }
  }
  if (run.length > 1) runs.push(run);
  return runs;
}

/**
 * @param {object} o
 *   osm        parseOsm's result; raw: the Overpass answer (for features parseOsm does not keep, such as rental stations drawn as areas)
 *   places     with x, z, tier, bids and the optional hints `zone` and `door` (see data/places.json)
 *   buildings  bake.mjs's buildings (foot, canopy, bb, cx, cz, g, place)
 *   models     tools/models MODELS; holes: their stair pits
 *   box        the area the map shows; toWorld(lat, lon) -> [x, z]; heightAt(x, z)
 */
export function bakeMap({ osm, raw, places, buildings, models, box, toWorld, heightAt }) {
  const solidOf = p => p.bids.map(i => buildings[i]).filter(b => !b.canopy && b.foot.length);
  const outer = bs => bs.flatMap(b => b.foot.map(poly => poly[0]));
  const byId = Object.fromEntries(places.map(p => [p.id, p]));
  const notes = [];

  // the hand-made models' outlines by the LoD2 buildings they stand in for
  const modelRings = new Map();
  for (const m of models) for (const id of m.replaces) modelRings.set(id, m.foot.map(r => (dist2(r[0], r.at(-1)) < 1e-9 ? r.slice(0, -1) : r)));
  /** A place's outlines: its LoD2 buildings, and the rings of a model standing in for them that overlap them (a model
   *  often reaches beyond the LoD2 parts: ramps, courts, wings; one model may hold two places, so only overlapping rings). */
  const outlines = bs => {
    const own = outer(bs), extra = [];
    for (const r of new Set(bs.flatMap(b => modelRings.get(b.rec.id) ?? []))) {
      if (own.some(q => q.some(v => pointIn(r, v)) || r.some(v => pointIn(q, v)))) extra.push(r);
    }
    if (!extra.length) return own;
    // merged first: split courts and abutting wings share edges, which the grown bands would repeat
    return union([...own, ...extra].map(r => [r])).map(poly => poly[0].slice(0, -1));
  };

  // ---------------------------------------------------------------- zones and label points
  const zones = {}, labels = {};
  for (const p of places) {
    const solid = solidOf(p), hint = p.zone;
    let multi;
    if (typeof hint === 'number') multi = [[circle([p.x, p.z], hint, 32)]];
    else if (hint?.through) multi = growLine(hint.through.map(id => [byId[id].x, byId[id].z]), hint.r);
    else if (hint === 'site' || hint === 'pitch') {
      const kinds = hint === 'site' ? ['campus'] : ['pitch', 'playground'];
      const area = osm.areas.filter(a => kinds.includes(a.kind) && pointIn(a.rings[0], [p.x, p.z]) && Math.abs(ringArea(a.rings[0])) < 4e5)
        .sort((a, b) => Math.abs(ringArea(a.rings[0])) - Math.abs(ringArea(b.rings[0])))[0];
      if (area) multi = hint === 'site' ? [[area.rings[0]]] : grow([area.rings[0]], 4);
      else notes.push(`${p.id}: no OSM ${hint} around the point`);
    } else if (solid.length) {
      try { multi = grow(outlines(solid).map(r => simplifyRing(r, 0.5)), GROW[p.tier]); } catch {
        notes.push(`${p.id}: its model's outline does not merge; the zone follows the LoD2 outline`);
        multi = grow(outer(solid).map(r => simplifyRing(r, 0.5)), GROW[p.tier]);
      }
    }
    else if (p.building) {
      // named as a building, but LoD2 has none there (a tent, a new interim building): the OSM outline
      const o = osm.buildings.filter(b => pointIn(b.rings[0], [p.x, p.z])).sort((a, b) => Math.abs(ringArea(a.rings[0])) - Math.abs(ringArea(b.rings[0])))[0];
      if (o) multi = grow([o.rings[0]], GROW[p.tier]);
    }
    multi ??= [[circle([p.x, p.z], RADIUS[p.tier], 32)]];
    zones[p.id] = zoneOf(multi);
    if (!zones[p.id].rings.some(r => pointIn(r, [p.x, p.z]))) notes.push(`${p.id}: its point is outside its zone`);
    if (solid.length) {
      const main = solid.reduce((a, b) => (b.area > a.area ? b : a));
      labels[p.id] = labelPoint(main.foot.reduce((a, poly) => (Math.abs(ringArea(poly[0])) > Math.abs(ringArea(a[0])) ? poly : a))).map(r1);
    } else labels[p.id] = [r1(p.x), r1(p.z)];
  }

  // ---------------------------------------------------------------- door spots
  const entrances = osm.points.filter(q => q.tags.entrance in DOOR_RANK && q.tags.indoor !== 'yes' && !(+q.tags.level < 0));
  const pits = models.flatMap(m => m.holes.map(h => h.poly));
  const lanes = osm.roads.filter(r => PATHS.has(r.kind) && !r.tunnel).map(r => r.pts);
  // a building's walls: its LoD2 outline, and the hand-made model's where one stands in for it (doors are on those)
  const wallsOf = bs => bs.flatMap(b => [...b.foot.map(poly => poly[0]), ...(modelRings.get(b.rec.id) ?? [])]);
  /** The nearest point on the outer walls of some buildings: { x, z, nx, nz (outward), d }. */
  const onWalls = (bs, x, z) => {
    let best = { d: Infinity };
    const rings = wallsOf(bs);
    for (const r of rings) {
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const [ax, az] = r[j], [bx, bz] = r[i], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
        if (L < 1.5) continue;
        const t = Math.max(0.05, Math.min(0.95, ((x - ax) * dx + (z - az) * dz) / (L * L))), px = ax + t * dx, pz = az + t * dz, d = Math.hypot(px - x, pz - z);
        if (d >= best.d) continue;
        let nx = -dz / L, nz = dx / L;
        const ahead = rings.some(q => pointIn(q, [px + nx * 0.3, pz + nz * 0.3])), behind = rings.some(q => pointIn(q, [px - nx * 0.3, pz - nz * 0.3]));
        if (ahead && behind) continue;                 // a wall between two parts of the building
        if (ahead) { nx = -nx; nz = -nz; }
        best = { x: px, z: pz, nx, nz, d };
      }
    }
    return best;
  };
  const yawOf = (fx, fz) => Math.round(Math.atan2(fx, -fz) * 180 / Math.PI);
  const doors = {}, how = {};
  for (const p of places) {
    const solid = solidOf(p);
    if (p.door) {                                    // by hand: [lat, lon], turned to face the nearest wall
      const [x, z] = toWorld(...p.door), w = solid.length ? onWalls(solid, x, z) : null;
      doors[p.id] = [r1(x), r1(z), w ? yawOf(w.x - x, w.z - z) : null]; how[p.id] = 'by hand';
      continue;
    }
    if (solid.length) {
      // an OSM entrance on the building's walls: the main one, else the one nearest to the place's point
      let pick = null;
      for (const q of entrances) {
        const w = onWalls(solid, q.x, q.z);
        if (w.d > 5) continue;
        const key = DOOR_RANK[q.tags.entrance] * 1e4 + Math.hypot(q.x - p.x, q.z - p.z);
        if (!pick || key < pick.key) pick = { key, w, q };
      }
      if (pick) {
        const { w } = pick;
        doors[p.id] = [r1(w.x + w.nx * OUT), r1(w.z + w.nz * OUT), yawOf(-w.nx, -w.nz)];
        how[p.id] = `OSM entrance=${pick.q.tags.entrance}`;
        continue;
      }
      // none: the side of the building nearest to a road or path
      let best = null;
      for (const b of solid) for (const poly of b.foot) {
        const r = poly[0];
        for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
          const L = Math.hypot(r[i][0] - r[j][0], r[i][1] - r[j][1]);
          for (let s = 1; s < L; s += 2) {
            const x = r[j][0] + (r[i][0] - r[j][0]) * s / L, z = r[j][1] + (r[i][1] - r[j][1]) * s / L;
            let d = Infinity;
            for (const l of lanes) for (let k = 0; k + 1 < l.length; k++) {
              const [ax, az] = l[k], [bx, bz] = l[k + 1];
              if (Math.max(ax, bx) < x - 60 || Math.min(ax, bx) > x + 60 || Math.max(az, bz) < z - 60 || Math.min(az, bz) > z + 60) continue;
              const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
              d = Math.min(d, Math.hypot(ax + t * dx - x, az + t * dz - z));
            }
            if (!best || d < best.d) best = { d, x, z };
          }
        }
      }
      const w = onWalls(solid, best.x, best.z);
      doors[p.id] = [r1(w.x + w.nx * OUT), r1(w.z + w.nz * OUT), yawOf(-w.nx, -w.nz)];
      how[p.id] = 'facing the nearest road';
      continue;
    }
    // at a stair pit (the U6 exits): in front of the end of the pit nearest to the point, looking down the stairs
    const pit = pits.find(poly => pointIn(poly, [p.x, p.z]) || edgeDist([poly], p.x, p.z) < 2);
    if (pit) {
      const c = pit.reduce((a, q) => [a[0] + q[0] / pit.length, a[1] + q[1] / pit.length], [0, 0]);
      const e = [[pit[1][0] - pit[0][0], pit[1][1] - pit[0][1]], [pit[2][0] - pit[1][0], pit[2][1] - pit[1][1]]].sort((a, b) => Math.hypot(...b) - Math.hypot(...a))[0];
      const L = Math.hypot(...e), ax = e[0] / L, az = e[1] / L, along = (p.x - c[0]) * ax + (p.z - c[1]) * az, sgn = Math.sign(along) || 1;
      const across = (p.x - c[0]) * -az + (p.z - c[1]) * ax;
      const x = c[0] + ax * sgn * (L / 2 + 3.5) - az * across, z = c[1] + az * sgn * (L / 2 + 3.5) + ax * across;
      doors[p.id] = [r1(x), r1(z), yawOf(-ax * sgn, -az * sgn)]; how[p.id] = 'in front of the stairs';
      continue;
    }
    doors[p.id] = [r1(p.x), r1(p.z), null]; how[p.id] = 'the place point';
  }

  // ---------------------------------------------------------------- named roads
  const named = new Map();
  for (const r of osm.roads) {
    if (!r.name || r.tunnel || !STREETS.has(r.kind)) continue;
    if (!named.has(r.name)) named.set(r.name, []);
    named.get(r.name).push(r);
  }
  const roads = [];
  for (const [name, ways] of named) {
    const kind = ways.some(w => MAJOR.has(w.kind)) ? 'major' : ways.every(w => MINOR.has(w.kind)) ? 'path' : 'street';
    for (const line of chain(ways.map(w => w.pts))) for (const run of clip(line, box)) {
      const pts = simplify(run, 0.8).map(([x, z]) => [r1(x), r1(z)]);
      if (pts.length > 1) roads.push({ name, kind, pts });
    }
  }

  // ---------------------------------------------------------------- symbols
  const inBox = (x, z) => x > box.x0 && x < box.x1 && z > box.z0 && z < box.z1;
  const u6 = osm.points.filter(q => q.tags.railway === 'subway_entrance' && inBox(q.x, q.z))
    .map(q => ({ ref: q.tags.ref || null, x: r1(q.x), z: r1(q.z) })).sort((a, b) => (a.ref ?? 'Z').localeCompare(b.ref ?? 'Z'));
  const bikes = [];
  for (const el of raw.elements) {
    const t = el.tags || {};
    if (t.amenity !== 'bicycle_rental' || !/myradl/i.test(`${t.operator} ${t.network}`)) continue;
    const g = el.type === 'node' ? [[el.lat, el.lon]] : (el.geometry || []).map(q => [q.lat, q.lon]);
    if (!g.length) continue;
    const pts = g.map(([lat, lon]) => toWorld(lat, lon)), x = pts.reduce((a, q) => a + q[0], 0) / pts.length, z = pts.reduce((a, q) => a + q[1], 0) / pts.length;
    if (inBox(x, z)) bikes.push({ name: (t.name || 'MyRadl').replace(/\s*\(Garching Forschungszentrum\)$/, ''), x: r1(x), z: r1(z), osm: `${el.type[0]}${el.id}` });
  }

  // ---------------------------------------------------------------- hand-made models' footprints, each ring with its own height
  const out = [];
  for (const m of models) {
    if (!m.foot.length) continue;
    const replaced = m.replaces.map(id => buildings.findIndex(b => b.rec.id === id)).filter(i => i >= 0);
    const hide = replaced.filter(i => !buildings[i].canopy);
    const place = hide.map(i => buildings[i].place?.id).find(Boolean) ?? null;
    const rings = m.foot.map(r => {
      const ring = dist2(r[0], r.at(-1)) < 1e-9 ? r.slice(0, -1) : r;
      const xs = ring.map(q => q[0]), zs = ring.map(q => q[1]), [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
      let top = -Infinity;
      for (let i = 0; i < m.pos.length; i += 3) {
        const x = m.pos[i], z = m.pos[i + 2];
        if (x < x0 || x > x1 || z < z0 || z > z1 || m.pos[i + 1] <= top || !pointIn(ring, [x, z])) continue;
        top = m.pos[i + 1];
      }
      const c = ring.reduce((a, q) => [a[0] + q[0] / ring.length, a[1] + q[1] / ring.length], [0, 0]);
      // a model can hold two places (the MPA and the MPE): each ring takes the place of the LoD2 building it overlaps
      const under = hide.map(i => buildings[i]).filter(b => b.place && b.foot.some(poly => poly[0].some(v => pointIn(ring, v)) || ring.some(v => pointIn(poly[0], v))));
      const own = under.length ? under.reduce((a, b) => (b.area > a.area ? b : a)).place.id : null;
      return { h: r1(Math.max(0, top - heightAt(...c))), pts: simplifyRing(ring, 0.15).map(([x, z]) => [r1(x), r1(z)]), ...(own && own !== place ? { place: own } : {}) };
    }).filter(r => r.pts.length > 2);
    out.push({ id: m.id, place, hide, rings });
  }

  return {
    map: { version: 1, box, roads, u6, bikes, zones, labels, models: out },
    doors, how, notes,
    summary: `${roads.length} road lines (${named.size} names), ${u6.length} U6 entrances, ${bikes.length} MyRadl stations (${bikes.map(b => b.name).join(', ')}), ` +
      `${Object.keys(zones).length} zones, ${out.length} model footprints`,
  };
}
