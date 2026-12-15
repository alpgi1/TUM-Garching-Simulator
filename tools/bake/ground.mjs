// ground.mjs: ground cover as one class per cell, plus how far each cell's centre is from the edge of its class.
//
// Layers, each painted over the last: ALKIS land use (complete, coarse) -> OSM areas (lawns, parking, pitches,
// plazas) -> OSM paths and roads (with the widths measured in roads.mjs) -> hand-drawn sites (tools/models) -> LoD2
// building footprints (canopies only pave the green under them).
//
// The distances are computed from the shapes themselves, not from the cells, so the shader can put every edge where
// it really runs (src/look/ground.js): straight at any angle, to a centimetre or two, on cells of half a metre.
import * as shapefile from 'shapefile';

// Keep in step with src/look/palette.js GROUND. New classes go at the end, so earlier packs keep their meaning.
export const CLASSES = ['field', 'lawn', 'meadow', 'wood', 'paving', 'asphalt', 'path', 'parking',
  'pitch', 'water', 'gravel', 'building', 'rail', 'tartan', 'dirt', 'scrub', 'sett', 'slab', 'redpaver', 'darkpaver',
  'darksett', 'greypaver'];
const C = Object.fromEntries(CLASSES.map((n, i) => [n, i]));

/** ALKIS 'Tatsächliche Nutzung' (nutzart, bez) -> class. */
function alkisClass(nutzart, bez) {
  switch (nutzart) {
    case 'Wald': return C.wood;
    case 'Gehölz': return C.scrub;
    case 'Landwirtschaft': return bez === 'Ackerland' ? C.field : C.meadow;
    case 'Heide': case 'Moor': case 'Sumpf': case 'Flugverkehr': return C.meadow;
    case 'Unland/Vegetationslose Fläche': return C.gravel;
    case 'Straßenverkehr': return C.lawn;       // the whole parcel with its verges; the road itself comes from OSM
    case 'Weg': return C.gravel;
    case 'Platz': return /Parkplatz|Rastplatz/.test(bez || '') ? C.parking : C.paving;
    case 'Bahnverkehr': return C.rail;
    case 'Stehendes Gewässer': case 'Fließgewässer': case 'Hafenbecken': case 'Meer': return C.water;
    case 'Tagebau, Grube, Steinbruch': return C.dirt;
    case 'Industrie- und Gewerbefläche':
      return /Umspannstation|Versorgungsanlage|Entsorgung|Lagerfläche/.test(bez || '') ? C.gravel : C.paving;
    case 'Sport-, Freizeit- und Erholungsfläche': return bez === 'Sportanlage' ? C.pitch : C.lawn;
    default: return C.lawn; // Wohnbaufläche, gemischte Nutzung, besondere funktionale Prägung, Friedhof: green between buildings
  }
}

const OSM_AREA = { grass: C.lawn, farmland: C.field, wood: C.wood, playground: C.lawn, parking: C.parking,
  paving: C.paving, pitch: C.pitch, water: C.water, construction: C.dirt };
const AREA_ORDER = ['farmland', 'grass', 'wood', 'playground', 'construction', 'parking', 'paving', 'pitch', 'water'];
export const VEHICLE = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'service',
  'living_street', 'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link', 'road', 'busway']);

/** Distances are kept up to this many metres from an edge, in steps of 1 / EDGE_Q metres. */
export const EDGE_MAX = 1, EDGE_Q = 128;

export class GroundRaster {
  constructor({ x0, z0, res, nx, nz }) {
    Object.assign(this, { x0, z0, res, nx, nz, cls: new Uint8Array(nx * nz).fill(C.field), edge: new Float32Array(nx * nz).fill(EDGE_MAX) });
    this.near = new Float32Array(nx * nz).fill(1e9);      // scratch: distance from each cell to the shape being painted
  }

  /** Distance from the cells within `reach` of a polyline to it, into this.near. Returns the cells touched. */
  #distances(lines, reach) {
    const { x0, z0, res, nx, nz, near } = this, touched = [];
    for (const pts of lines) for (let s = 0; s + 1 < pts.length; s++) {
      const [Ax, Az] = pts[s], [Bx, Bz] = pts[s + 1], L = Math.hypot(Bx - Ax, Bz - Az), n = Math.max(1, Math.ceil(L / 12));
      for (let k = 0; k < n; k++) {                       // long lines in pieces, so a diagonal does not scan a huge box
        const ax = Ax + (Bx - Ax) * k / n, az = Az + (Bz - Az) * k / n, bx = Ax + (Bx - Ax) * (k + 1) / n, bz = Az + (Bz - Az) * (k + 1) / n;
        const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1e-9;
        const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach - x0) / res)), i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx) + reach - x0) / res));
        const j0 = Math.max(0, Math.floor((Math.min(az, bz) - reach - z0) / res)), j1 = Math.min(nz - 1, Math.ceil((Math.max(az, bz) + reach - z0) / res));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const x = x0 + (i + 0.5) * res, z = z0 + (j + 0.5) * res, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
          const d = Math.hypot(ax + t * dx - x, az + t * dz - z), c = j * nx + i;
          if (d < near[c] && d <= reach) { if (near[c] > 1e8) touched.push(c); near[c] = d; }
        }
      }
    }
    return touched;
  }

  /** One cell, `s` metres inside (or, if negative, outside) the shape being painted in class `value`. */
  #put(c, s, value) {
    if (s >= 0) {
      if (this.cls[c] === value) this.edge[c] = Math.max(this.edge[c], Math.min(s, EDGE_MAX));
      else { this.cls[c] = value; this.edge[c] = Math.min(s, EDGE_MAX); }
    } else if (this.cls[c] !== value && -s < this.edge[c]) this.edge[c] = -s;
  }

  /** Even-odd fill of one polygon given as rings of [x, z] in local metres. only: repaint just these classes. */
  fillPolygon(rings, value, only = null) {
    const { res, nx, nz } = this;
    let z0 = Infinity, z1 = -Infinity, x0 = Infinity, x1 = -Infinity;
    for (const r of rings) for (const [x, z] of r) { z0 = Math.min(z0, z); z1 = Math.max(z1, z); x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
    const j0 = Math.max(0, Math.floor((z0 - this.z0) / res - 0.5)), j1 = Math.min(nz - 1, Math.ceil((z1 - this.z0) / res - 0.5));
    if (j1 < j0 || x1 < this.x0 || x0 > this.x0 + nx * res) return;
    const rim = this.#distances(rings.map(r => [...r, r[0]]), EDGE_MAX), inside = new Set(), xs = [];
    for (let j = j0; j <= j1; j++) {
      const z = this.z0 + (j + 0.5) * res;
      xs.length = 0;
      for (const r of rings) for (let a = 0, b = r.length - 1; a < r.length; b = a++) {
        const [xa, za] = r[a], [xb, zb] = r[b];
        if ((za > z) !== (zb > z)) xs.push(xa + (z - za) / (zb - za) * (xb - xa));
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const i0 = Math.max(0, Math.ceil((xs[k] - this.x0) / res - 0.5)), i1 = Math.min(nx - 1, Math.floor((xs[k + 1] - this.x0) / res - 0.5));
        for (let c = j * nx + i0; c <= j * nx + i1; c++) {
          const rimmed = this.near[c] < 1e8;
          if (rimmed) inside.add(c);
          if (!only || only.has(this.cls[c])) this.#put(c, rimmed ? this.near[c] : EDGE_MAX, value);
        }
      }
    }
    for (const c of rim) { if (!only && !inside.has(c)) this.#put(c, -this.near[c], value); this.near[c] = 1e9; }
  }

  /** Paint a polyline buffered to width w. */
  strokeLine(pts, w, value) {
    const r = w / 2;
    for (const c of this.#distances([pts], r + EDGE_MAX)) { this.#put(c, r - this.near[c], value); this.near[c] = 1e9; }
  }

  /** Forget the edges that repainting left behind: where no other class is within reach, the distance is the maximum. */
  settle() {
    const { cls, edge, nx, nz } = this, R = Math.ceil(EDGE_MAX / this.res) + 1;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const c = j * nx + i, v = cls[c];
      if (edge[c] >= EDGE_MAX) continue;
      let alone = true;
      for (let b = Math.max(0, j - R); b <= Math.min(nz - 1, j + R) && alone; b++) for (let a = Math.max(0, i - R); a <= Math.min(nx - 1, i + R); a++) if (cls[b * nx + a] !== v) { alone = false; break; }
      if (alone) edge[c] = EDGE_MAX;
    }
  }

  /** The distances as bytes, EDGE_Q per metre. */
  edgeBytes() { return Uint8Array.from(this.edge, d => Math.round(Math.min(d, EDGE_MAX) * EDGE_Q)); }

  classAt(x, z) {
    const i = Math.floor((x - this.x0) / this.res), j = Math.floor((z - this.z0) / this.res);
    return this.cls[Math.min(this.nz - 1, Math.max(0, j)) * this.nx + Math.min(this.nx - 1, Math.max(0, i))];
  }

  /** Distance from x, z to the edge of the cover there (up to EDGE_MAX). */
  edgeAt(x, z) {
    const i = Math.floor((x - this.x0) / this.res), j = Math.floor((z - this.z0) / this.res);
    return this.edge[Math.min(this.nz - 1, Math.max(0, j)) * this.nx + Math.min(this.nx - 1, Math.max(0, i))];
  }

  histogram() {
    const h = new Array(CLASSES.length).fill(0);
    for (const v of this.cls) h[v]++;
    return Object.fromEntries(CLASSES.map((n, i) => [n, +(100 * h[i] / this.cls.length).toFixed(1)]));
  }
}

/** Read the ALKIS shapefile, keeping parcels that touch the raster. toLocal: (E, N) -> [x, z]. */
export async function paintAlkis(raster, shpPath, toLocal, utmBox) {
  const src = await shapefile.open(shpPath, shpPath.replace(/\.shp$/, '.dbf'), { encoding: 'utf-8' });
  let kept = 0;
  for (;;) {
    const r = await src.read();
    if (r.done) break;
    const f = r.value, g = f.geometry;
    if (!g) continue;
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    let e0 = Infinity, e1 = -Infinity, n0 = Infinity, n1 = -Infinity;
    for (const p of polys) for (const [e, n] of p[0]) { e0 = Math.min(e0, e); e1 = Math.max(e1, e); n0 = Math.min(n0, n); n1 = Math.max(n1, n); }
    if (e1 < utmBox.e0 || e0 > utmBox.e1 || n1 < utmBox.n0 || n0 > utmBox.n1) continue;
    const value = alkisClass(f.properties.nutzart, f.properties.bez);
    for (const p of polys) raster.fillPolygon(p.map(ring => ring.map(([e, n]) => toLocal(e, n))), value);
    kept++;
  }
  return kept;
}

/** The class a way is paved with. */
function surfaceOf(r) {
  const s = r.surface || '';
  if (r.red) return C.redpaver;                                        // seen on the aerial photo
  if (/^sett|cobblestone/.test(s)) return C.sett;
  if (/gravel|compacted|dirt|ground|earth|sand|pebble/.test(s)) return C.gravel;
  if (/grass/.test(s)) return C.lawn;
  if (VEHICLE.has(r.kind)) return /paving_stones/.test(s) ? C.slab : C.asphalt;
  return /asphalt/.test(s) ? C.path : C.slab;
}

/** Paint just the carriageways: into the ground raster, and into the two-class raster the kerbs are traced from. */
export function paintRoads(raster, roads, fillets, value = null) {
  for (const f of fillets) raster.fillPolygon([f], value ?? C.asphalt);
  for (const r of roads) if (!r.tunnel && VEHICLE.has(r.kind)) raster.strokeLine(r.pts, r.w, value ?? surfaceOf(r));
}

/**
 * @param fillets  polygons that round the corners of road junctions (roads.mjs)
 * @param gaps     polygons between a footway and the road right beside it (roads.mjs)
 */
export function paintOsm(raster, osm, { fillets = [], gaps = [] } = {}) {
  for (const kind of AREA_ORDER) for (const a of osm.areas) if (a.kind === kind) {
    let v = OSM_AREA[kind];
    const s = a.tags.surface || '';
    if (kind === 'pitch' && /tartan|acrylic|rubber|epdm|plastic/i.test(s)) v = C.tartan;
    if (kind === 'pitch' && /asphalt|concrete|paved/i.test(s)) v = C.asphalt;
    if (kind === 'pitch' && /sand|gravel|clay/i.test(s)) v = C.gravel;
    if (kind === 'paving' && /sett|cobble/.test(s)) v = C.sett;
    if (kind === 'paving' && /asphalt/.test(s)) v = C.path;
    if (a.red) v = C.redpaver;
    raster.fillPolygon(a.rings, v);
  }
  const isPath = r => !VEHICLE.has(r.kind) && !r.kind.startsWith('water_') && !r.kind.startsWith('rail_') && !r.kind.startsWith('barrier_');
  // streams before paths: where a path crosses one it is a bridge or a culvert, and water stops the player
  for (const r of osm.roads) if (!r.tunnel && r.kind.startsWith('water_') && r.kind !== 'water_ditch') raster.strokeLine(r.pts, r.w, C.water);
  for (const r of osm.roads) if (!r.tunnel && isPath(r)) raster.strokeLine(r.pts, r.w, surfaceOf(r));
  for (const r of osm.roads) if (!r.tunnel && r.kind.startsWith('rail_') && !/subway|abandoned|disused|platform/.test(r.kind)) raster.strokeLine(r.pts, 4, C.rail);
  for (const g of gaps) raster.fillPolygon([g.poly], surfaceOf(g.way));
  paintRoads(raster, osm.roads, fillets);
}

export function paintFootprints(raster, footprints) {
  for (const f of footprints) for (const poly of f) raster.fillPolygon(poly, C.building);
}

/** Canopies stand on posts, so the ground under them is open: paths and roads keep their surface, green becomes paving. */
export function paintUnderCanopies(raster, footprints) {
  const soft = new Set([C.field, C.lawn, C.meadow, C.wood, C.scrub, C.dirt]);
  for (const f of footprints) for (const poly of f) raster.fillPolygon(poly, C.paving, soft);
}
