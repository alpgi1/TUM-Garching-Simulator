// ground.mjs: ground cover as one class per square metre.
//
// Layers, each painted over the last: ALKIS land use (complete, coarse) -> OSM areas (lawns, parking, pitches,
// plazas) -> OSM paths and roads (buffered by width) -> LoD2 building footprints (canopies only pave the green under them).
import * as shapefile from 'shapefile';

// Keep in step with src/look/palette.js GROUND.
export const CLASSES = ['field', 'lawn', 'meadow', 'wood', 'paving', 'asphalt', 'path', 'parking',
  'pitch', 'water', 'gravel', 'building', 'rail', 'tartan', 'dirt', 'scrub'];
const C = Object.fromEntries(CLASSES.map((n, i) => [n, i]));

/** ALKIS 'Tatsächliche Nutzung' (nutzart, bez) -> class. */
function alkisClass(nutzart, bez) {
  switch (nutzart) {
    case 'Wald': return C.wood;
    case 'Gehölz': return C.scrub;
    case 'Landwirtschaft': return bez === 'Ackerland' ? C.field : C.meadow;
    case 'Heide': case 'Moor': case 'Sumpf': case 'Flugverkehr': return C.meadow;
    case 'Unland/Vegetationslose Fläche': return C.gravel;
    case 'Straßenverkehr': return C.asphalt;
    case 'Weg': return C.path;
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
const VEHICLE = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'service',
  'living_street', 'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link', 'road', 'busway']);

export class GroundRaster {
  constructor({ x0, z0, res, nx, nz }) {
    Object.assign(this, { x0, z0, res, nx, nz, cls: new Uint8Array(nx * nz).fill(C.field) });
  }

  /** Even-odd scanline fill of one polygon given as rings of [x, z] in local metres. only: repaint just these classes. */
  fillPolygon(rings, value, only = null) {
    let z0 = Infinity, z1 = -Infinity, x0 = Infinity, x1 = -Infinity;
    for (const r of rings) for (const [x, z] of r) { z0 = Math.min(z0, z); z1 = Math.max(z1, z); x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
    const j0 = Math.max(0, Math.floor((z0 - this.z0) / this.res - 0.5)), j1 = Math.min(this.nz - 1, Math.ceil((z1 - this.z0) / this.res - 0.5));
    if (j1 < j0 || x1 < this.x0 || x0 > this.x0 + this.nx * this.res) return;
    const xs = [];
    for (let j = j0; j <= j1; j++) {
      const z = this.z0 + (j + 0.5) * this.res;
      xs.length = 0;
      for (const r of rings) for (let a = 0, b = r.length - 1; a < r.length; b = a++) {
        const [xa, za] = r[a], [xb, zb] = r[b];
        if ((za > z) !== (zb > z)) xs.push(xa + (z - za) / (zb - za) * (xb - xa));
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const i0 = Math.max(0, Math.ceil((xs[k] - this.x0) / this.res - 0.5)), i1 = Math.min(this.nx - 1, Math.floor((xs[k + 1] - this.x0) / this.res - 0.5));
        if (i1 < i0) continue;
        const a = j * this.nx + i0, b = j * this.nx + i1 + 1;
        if (!only) this.cls.fill(value, a, b);
        else for (let c = a; c < b; c++) if (only.has(this.cls[c])) this.cls[c] = value;
      }
    }
  }

  /** Paint a polyline buffered to width w. */
  strokeLine(pts, w, value) {
    const r = w / 2, r2 = r * r;
    for (let s = 0; s + 1 < pts.length; s++) {
      const [ax, az] = pts[s], [bx, bz] = pts[s + 1];
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1e-9;
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - r - this.x0) / this.res)), i1 = Math.min(this.nx - 1, Math.ceil((Math.max(ax, bx) + r - this.x0) / this.res));
      const j0 = Math.max(0, Math.floor((Math.min(az, bz) - r - this.z0) / this.res)), j1 = Math.min(this.nz - 1, Math.ceil((Math.max(az, bz) + r - this.z0) / this.res));
      for (let j = j0; j <= j1; j++) {
        const z = this.z0 + (j + 0.5) * this.res;
        for (let i = i0; i <= i1; i++) {
          const x = this.x0 + (i + 0.5) * this.res;
          const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
          const ex = ax + t * dx - x, ez = az + t * dz - z;
          if (ex * ex + ez * ez <= r2) this.cls[j * this.nx + i] = value;
        }
      }
    }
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

export function paintOsm(raster, osm) {
  for (const kind of AREA_ORDER) for (const a of osm.areas) if (a.kind === kind) {
    let v = OSM_AREA[kind];
    if (kind === 'pitch' && /tartan|acrylic|rubber|epdm|plastic/i.test(a.tags.surface || '')) v = C.tartan;
    if (kind === 'pitch' && /asphalt|concrete|paved/i.test(a.tags.surface || '')) v = C.asphalt;
    if (kind === 'pitch' && /sand|gravel|clay/i.test(a.tags.surface || '')) v = C.gravel;
    raster.fillPolygon(a.rings, v);
  }
  const isPath = r => !VEHICLE.has(r.kind) && !r.kind.startsWith('water_') && !r.kind.startsWith('rail_') && !r.kind.startsWith('barrier_');
  const asphalt = r => /asphalt|concrete/.test(r.surface || '');
  // streams before paths: where a path crosses one it is a bridge or a culvert, and water stops the player
  for (const r of osm.roads) if (!r.tunnel && r.kind.startsWith('water_') && r.kind !== 'water_ditch') raster.strokeLine(r.pts, r.w, C.water);
  for (const r of osm.roads) if (!r.tunnel && isPath(r)) raster.strokeLine(r.pts, r.w, asphalt(r) && r.kind !== 'footway' ? C.asphalt : /gravel|fine_gravel|compacted|dirt|ground/.test(r.surface || '') ? C.gravel : C.path);
  for (const r of osm.roads) if (!r.tunnel && r.kind.startsWith('rail_') && !/subway|abandoned|disused/.test(r.kind)) raster.strokeLine(r.pts, 4, C.rail);
  for (const r of osm.roads) if (!r.tunnel && VEHICLE.has(r.kind)) raster.strokeLine(r.pts, r.w, C.asphalt);
}

export function paintFootprints(raster, footprints) {
  for (const f of footprints) for (const poly of f) raster.fillPolygon(poly, C.building);
}

/** Canopies stand on posts, so the ground under them is open: paths and roads keep their surface, green becomes paving. */
export function paintUnderCanopies(raster, footprints) {
  const soft = new Set([C.field, C.lawn, C.meadow, C.wood, C.scrub, C.dirt]);
  for (const f of footprints) for (const poly of f) raster.fillPolygon(poly, C.paving, soft);
}
