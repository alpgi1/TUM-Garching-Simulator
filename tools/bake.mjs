// bake.mjs: turn the raw open data (data/raw, from fetch.mjs) into the small files the browser loads (data/pack).
//
//   npm run bake                   # uses the cached OSM answer in data/cache/osm.json if present
//   npm run bake -- --refresh-osm  # ask Overpass again
//
// Output (all gzipped, see tools/bake/pack.mjs): terrain heights, ground cover, trees, building chunks, building
// info and a manifest.json that lists them. Everything is in local metres around ORIGIN (see tools/config.mjs).
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import polygonClipping from 'polygon-clipping';
import { BOUNDS_UTM, CREDITS, ORIGIN, SOURCES, latLonToWorld, utmToWorld } from './config.mjs';
import { bakeCitySky } from './bake/city-sky.mjs';
import { parseLod2 } from './bake/lod2.mjs';
import { buildBuilding } from './bake/mesh.mjs';
import { buildCanopy, isCanopy } from './bake/canopy.mjs';
import { fetchOsm, parseOsm, pointIn, ringArea } from './bake/osm.mjs';
import { loadDgm, makeGrid } from './bake/terrain.mjs';
import { CLASSES, EDGE_Q, GroundRaster, paintAlkis, paintFootprints, paintOsm, paintUnderCanopies } from './bake/ground.mjs';
import { junctionFillets, loadPhoto, measureAreas, measureRoads, pavedGaps, traceKerbs } from './bake/roads.mjs';
import { bakeMarkings } from './bake/markings.mjs';
import { bakeModels } from './bake/models.mjs';
import { MODELS } from './models/index.mjs';
import { forecourt } from './sites/forecourt.mjs';
import { CROSSINGS } from './sites/campus.mjs';
import { readTrees } from './bake/trees.mjs';
import { encodePack, writeGz } from './bake/pack.mjs';
import { writeDetail } from './bake/detail.mjs';
import { bakeTreeModels } from './bake/treemodels.mjs';
import { bakeAlps } from './bake/alps.mjs';
import { bakeProps } from './bake/props.mjs';
import { bakeMap } from './bake/map.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RAW = join(ROOT, 'data', 'raw'), OUT = join(ROOT, 'data', 'pack'), CACHE = join(ROOT, 'data', 'cache');
const refreshOsm = process.argv.includes('--refresh-osm');
const t0 = performance.now();
const log = (...a) => console.log(`[${((performance.now() - t0) / 1000).toFixed(1)}s]`, ...a);

// The world is the four DGM1 tiles: E 697000-699000, N 5348000-5350000.
const WORLD = { x0: -1000, x1: 1000, z0: -1000, z1: 1000 };
const UTM_WORLD = { e0: ORIGIN.e + WORLD.x0, e1: ORIGIN.e + WORLD.x1, n0: ORIGIN.n - WORLD.z1, n1: ORIGIN.n - WORLD.z0 };
const CHUNK = 250, STEP = 1 / 64, FAC = 32;

const places = JSON.parse((await import('node:fs')).readFileSync(join(ROOT, 'data', 'places.json'), 'utf8')).places;
for (const p of places) [p.x, p.z] = latLonToWorld(p.lat, p.lon);

// ---------------------------------------------------------------- terrain
log('terrain: reading DGM1');
const dgm = await loadDgm(SOURCES.dgm1.files.map(f => join(RAW, 'dgm1', f)));
const pits = MODELS.flatMap(m => m.holes).map(({ poly }) => { const xs = poly.map(p => p[0]), zs = poly.map(p => p[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }; });
const grid = makeGrid(dgm, WORLD, 2, { flatten: pits, level: MODELS.flatMap(m => m.level) });
const heightAt = (x, z) => {
  const m = grid.meta;
  const fx = Math.min(Math.max((x - m.x0) / m.cell, 0), m.nx - 1.001), fz = Math.min(Math.max((z - m.z0) / m.cell, 0), m.nz - 1.001);
  const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * m.nx + i, h = grid.h;
  return (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + m.nx] * (1 - u) + h[k + m.nx + 1] * u) * v;
};
let edge = 0, edgeN = 0;
for (let i = 0; i < grid.meta.nx; i++) for (const j of [0, grid.meta.nz - 1]) { edge += grid.h[j * grid.meta.nx + i]; edgeN++; }
log(`terrain: ${grid.meta.nx}x${grid.meta.nz} @ ${grid.meta.cell} m, height ${grid.meta.min.toFixed(1)}..${grid.meta.max.toFixed(1)} m (local), ${grid.meta.holes} holes filled`);

// ---------------------------------------------------------------- LoD2 buildings
const seen = new Set();
const recs = [];
for (const f of SOURCES.lod2.files) {
  let n = 0, dup = 0;
  await parseLod2(join(RAW, 'lod2', f), rec => {
    n++;
    if (seen.has(rec.id)) { dup++; return; }
    seen.add(rec.id);
    let sx = 0, sz = 0, c = 0;
    for (const p of rec.polys) for (const r of p.rings) for (let i = 0; i < r.length; i += 3) { sx += r[i]; sz += r[i + 1]; c++; }
    if (!c) return;
    const [x, z] = utmToWorld(sx / c, sz / c);
    if (x < WORLD.x0 + 15 || x > WORLD.x1 - 15 || z < WORLD.z0 + 15 || z > WORLD.z1 - 15) return;
    recs.push(rec);
  });
  log(`lod2: ${f}: ${n} buildings, ${dup} already seen`);
}

const unionOf = polys => { try { return polygonClipping.union(...polys.map(p => [p])); } catch { return polys.map(p => [p[0]]); } };
const multiArea = mp => mp.reduce((a, poly) => a + Math.abs(ringArea(poly[0])) - poly.slice(1).reduce((s, h) => s + Math.abs(ringArea(h)), 0), 0);
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296; };

const buildings = [];
const stats = { fn: {}, roofType: {}, tris: 0, flipped: 0, noFoot: 0 };
for (const rec of recs) {
  const g = buildBuilding(rec, heightAt);
  if (!g.idx.length) continue;
  const foot = g.footprint.length ? unionOf(g.footprint.map(rings => rings.map(r => r.map(([x, z]) => [x, z])))) : [];
  if (!foot.length) stats.noFoot++;
  let cx = 0, cz = 0, cn = 0;
  for (const poly of foot) for (const [x, z] of poly[0]) { cx += x; cz += z; cn++; }
  if (!cn) for (let i = 0; i < g.pos.length; i += 3) { cx += g.pos[i]; cz += g.pos[i + 2]; cn++; }
  const fn = +(rec.fn.split('_')[1] || 0);
  stats.fn[rec.fn] = (stats.fn[rec.fn] || 0) + 1;
  stats.roofType[rec.roofType] = (stats.roofType[rec.roofType] || 0) + 1;
  stats.tris += g.idx.length / 3; stats.flipped += g.stats.flipped; stats.parapets = (stats.parapets || 0) + g.stats.parapets; stats.gear = (stats.gear || 0) + g.stats.gear;
  buildings.push({ rec, g, foot, area: multiArea(foot), cx: cx / cn, cz: cz / cn, fn, variant: hash(rec.id), canopy: isCanopy(rec.fn), bridge: rec.fn === '53001_1800' });
}
log(`lod2: ${buildings.length} buildings in the world, ${stats.tris} triangles, ${stats.flipped} roofs flipped up, ${stats.parapets} parapet edges, ${stats.gear} rooftop units, ${stats.noFoot} without footprint`);

// ---------------------------------------------------------------- OSM and names
log('osm: loading');
const noOsm = process.argv.includes('--no-osm'); // for a quick test bake while Overpass is busy: no names, roads or lawns
const osmRaw = noOsm ? { elements: [] } : await fetchOsm(join(CACHE, 'osm.json'), { refresh: refreshOsm });
const osm = parseOsm(osmRaw);
// OSM walls that the forecourt or a model draws itself
const noWalls = [forecourt.noWalls, ...MODELS.flatMap(m => m.noWalls)];
osm.roads = osm.roads.filter(r => !(/^barrier_.*wall/.test(r.kind) && noWalls.some(poly => r.pts.every(p => pointIn(poly, p)))));
log(`osm: ${osm.buildings.length} building polygons, ${osm.roads.length} lines, ${osm.areas.length} areas, ${osm.points.length} points, ${osm.trees.length} trees`);

const bbox = rings => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, z] of rings[0]) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } return [a, b, c, d]; };
for (const o of osm.buildings) { o.bb = bbox(o.rings); o.area = Math.abs(ringArea(o.rings[0])); }
for (const b of buildings) {
  if (!b.foot.length) continue;
  const bbs = b.foot.map(p => bbox(p));
  b.bb = [Math.min(...bbs.map(q => q[0])), Math.min(...bbs.map(q => q[1])), Math.max(...bbs.map(q => q[2])), Math.max(...bbs.map(q => q[3]))];
  let best = null, bestA = 0;
  for (const o of osm.buildings) {
    if (o.bb[0] > b.bb[2] || o.bb[2] < b.bb[0] || o.bb[1] > b.bb[3] || o.bb[3] < b.bb[1]) continue;
    let inter = 0;
    try { inter = multiArea(polygonClipping.intersection(b.foot, [o.rings])); } catch { continue; }
    if (inter / Math.max(1, Math.min(b.area, o.area)) >= 0.5 && inter > bestA) { best = o; bestA = inter; }
  }
  if (best) { b.osm = best.osm; b.osmName = best.name; b.osmTags = best.tags; b.osmArea = best.area; }
}

const inFoot = (b, x, z) => b.foot.some(poly => pointIn(poly[0], [x, z]) && !poly.slice(1).some(h => pointIn(h, [x, z])));
const distToFoot = (b, x, z) => {
  let d = Infinity;
  for (const poly of b.foot) for (const r of poly) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, az] = r[j], [bx, bz] = r[i], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    d = Math.min(d, Math.hypot(ax + t * dx - x, az + t * dz - z));
  }
  return d;
};
const unplaced = [];
// A place takes the buildings its point lies in (or the nearest within 35 m), and the buildings that share their OSM
// polygon. Canopies are left out of both: they carry the OSM id of the site they stand on, so a place would spread over
// every canopy of its site (the Atom-Ei over the FRM II canopies). A canopy only names a place nothing else can.
const nearest = (p, list) => list.filter(b => b.bb && Math.abs(b.cx - p.x) < 400 && Math.abs(b.cz - p.z) < 400)
  .map(b => [b, distToFoot(b, p.x, p.z)]).sort((a, c) => a[1] - c[1])[0];
for (const p of places) {
  p.bids = [];
  if (!p.building) continue;
  const inside = buildings.filter(b => b.foot.length && inFoot(b, p.x, p.z));
  let hit = inside.filter(b => !b.canopy);
  if (!hit.length) { const near = nearest(p, buildings.filter(b => !b.canopy)); if (near && near[1] < 35) hit = [near[0]]; }
  if (!hit.length) hit = inside;
  if (!hit.length) { const near = nearest(p, buildings); if (near && near[1] < 35) hit = [near[0]]; }
  if (!hit.length) { unplaced.push(p.id); continue; }
  const osmIds = new Set(hit.map(b => b.osm).filter(Boolean));
  for (const b of buildings) if (hit.includes(b) || (!b.canopy && b.osm && osmIds.has(b.osm))) {
    if (!b.place || p.tier < b.place.tier) b.place = p;
  }
}
// nor is a canopy named after an OSM polygon much larger than itself (the building or site it stands by)
for (const b of buildings) if (b.canopy && b.osmArea > 3 * b.area) b.osmName = null;
for (const b of buildings) if (b.place) b.place.bids.push(buildings.indexOf(b));
log(`names: ${buildings.filter(b => b.place).length} buildings carry a place, ${buildings.filter(b => b.osmName).length} have an OSM name; places without a building: ${unplaced.join(', ') || 'none'}`);

// ---------------------------------------------------------------- hand-made models in place of LoD2 buildings
// The building keeps its place in the list, its name and its data; its geometry and its footprint on the ground come
// from the model.
for (const m of MODELS) {
  const list = m.replaces.map(id => buildings.find(b => b.rec.id === id));
  m.replaces.forEach((id, i) => { if (!list[i]) console.warn(`models: ${m.id}: no building ${id}`); });
  list.filter(Boolean).forEach((b, i) => {
    b.modelled = m.id;
    b.walls = i ? [] : m.foot.map(r => [[...r, r[0]]]);
    Object.assign(b.g, { pos: [], nrm: [], fac: [], idx: [] });
  });
}
log(`models: ${MODELS.map(m => m.id).join(', ')} in place of ${buildings.filter(b => b.modelled).length} LoD2 buildings`);

// ---------------------------------------------------------------- facade style per building
for (const b of buildings) {
  const g = b.g, rec = b.rec, eave = Math.max(2.5, g.eave - g.ground), v = b.variant;
  const storeys = rec.storeys || +(b.osmTags?.['building:levels'] || 0);
  // AdV function codes: 31001_xxxx are buildings (1xxx homes, 2xxx business, 3xxx public); 51009 / 53001 are other
  // structures such as canopies and bridges.
  const building = rec.fn.startsWith('31001_');
  const residential = building && b.fn >= 1000 && b.fn < 2000 || /^(house|residential|detached|apartments|semidetached_house)$/.test(b.osmTags?.building || '');
  const flat = rec.roofType === 1000 || !rec.roofType;
  let style, roof;
  if (b.bridge) { style = 3; roof = 0; b.variant = 0.8; }                 // concrete, the deck in bitumen
  else if (!building) { style = 3; roof = 3; }
  else if (residential) { style = 5; roof = flat ? 0 : 2; }
  else if (eave < 3.6 && b.area < 120) { style = 3; roof = flat ? 0 : 3; }
  else if ((b.fn >= 2000 && b.fn < 3000 || /industrial|warehouse|hangar|shed/.test(b.osmTags?.building || '')) && eave < 14 && b.area > 600) { style = 4; roof = flat ? 3 : 3; }
  else {
    style = v < 0.33 ? 0 : v < 0.52 ? 1 : v < 0.72 ? 2 : 3;
    roof = !flat ? 3 : hash(rec.id + 'r') < 0.22 ? 1 : 0;
  }
  const storey = storeys ? Math.min(6, Math.max(2.6, eave / storeys)) : residential ? 2.9 : eave > 30 ? 4 : 3.7;
  Object.assign(b, { style, roof, eave, storey });
}

// ---------------------------------------------------------------- ground cover
log('ground: ALKIS land use');
const raster = new GroundRaster({ x0: WORLD.x0, z0: WORLD.z0, res: 0.5, nx: (WORLD.x1 - WORLD.x0) * 2, nz: (WORLD.z1 - WORLD.z0) * 2 });
const parcels = await paintAlkis(raster, join(RAW, 'landuse', 'tn', 'Nutzung.shp'), utmToWorld, UTM_WORLD);
const photo = await loadPhoto(join(RAW, 'dop20'), WORLD);
if (photo) log(`roads: ${measureRoads(osm.roads, photo, WORLD)}, ${measureAreas(osm.areas, photo)} squares in red paving`);
else console.warn('roads: no aerial photo (run npm run fetch); using standard widths');
log(`ground: ${parcels} parcels; painting OSM and footprints`);
const fillets = junctionFillets(osm.roads, WORLD);
paintOsm(raster, osm, { fillets, gaps: pavedGaps(osm.roads, WORLD) });
// places drawn by hand, over everything else
const SITES = [forecourt], CLS = Object.fromEntries(CLASSES.map((n, i) => [n, i]));
for (const s of SITES) {
  for (const r of s.retint ?? []) raster.fillPolygon([r.poly], CLS[r.cls], new Set(r.from.map(c => CLS[c])));
  for (const poly of s.clear) raster.fillPolygon([poly], CLS.path, new Set([CLS.asphalt, CLS.parking]));
  for (const p of s.paint) p.poly ? raster.fillPolygon([p.poly], CLS[p.cls]) : raster.strokeLine(p.line, p.w, CLS[p.cls]);
  for (const poly of s.carriageway) raster.fillPolygon([poly], CLS.asphalt);
  for (const poly of s.strips) raster.fillPolygon([poly], CLS.lawn);
}
for (const m of MODELS) for (const p of m.ground) raster.fillPolygon([p.poly], CLS[p.cls]);
const clsAt = (x, z) => raster.classAt(x, z);

// ---------------------------------------------------------------- canopies: a roof on posts instead of a closed block
// (after the roads are painted, so no post stands in one)
const canopies = buildings.filter(b => b.canopy), solid = buildings.filter(b => !b.canopy && b.bb && !b.modelled);
const ROADWAY = new Set([CLASSES.indexOf('asphalt'), CLASSES.indexOf('water')]);
let posts = 0;
for (const b of canopies) if (!b.modelled) {
  const near = solid.filter(o => o.bb[0] < b.bb[2] + 3 && o.bb[2] > b.bb[0] - 3 && o.bb[1] < b.bb[3] + 3 && o.bb[3] > b.bb[1] - 3);
  b.g = buildCanopy(b.rec, {
    heightAt, keepFree: (x, z) => ROADWAY.has(clsAt(x, z)),
    distToBuilding: (x, z) => Math.min(Infinity, ...near.map(o => inFoot(o, x, z) ? 0 : distToFoot(o, x, z))),
  });
  posts += b.g.stats.posts;
}

// ---------------------------------------------------------------- bridges: open where a road runs onto them
const cross = (a, b, c, d) => {
  const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0;
};
const lanes = osm.roads.filter(r => !r.tunnel && !/^(water|rail|barrier)_/.test(r.kind)).map(r => r.pts);
let openings = 0;
for (const b of buildings) if (b.bridge) {
  const near = lanes.filter(p => p.some(([x, z]) => Math.abs(x - b.cx) < 150 && Math.abs(z - b.cz) < 150));
  b.g = buildBuilding(b.rec, heightAt, (p, q) => {
    const hit = near.some(l => l.some((c, i) => i > 0 && cross([p[0], p[2]], [q[0], q[2]], l[i - 1], c)));
    openings += hit;
    return hit;
  });
}
log(`bridges: ${buildings.filter(b => b.bridge).length} with ${openings} open ends`);
stats.tris = buildings.reduce((a, b) => a + b.g.idx.length / 3, 0);
log(`canopies: ${canopies.length} on ${posts} posts`);
const underCanopy = (x, z) => canopies.some(b => x > b.bb[0] && x < b.bb[2] && z > b.bb[1] && z < b.bb[3] && inFoot(b, x, z));
paintFootprints(raster, buildings.filter(b => !b.canopy).map(b => b.walls ?? b.foot));
paintUnderCanopies(raster, canopies.filter(b => !b.modelled).map(b => b.foot));
raster.settle();

// ---------------------------------------------------------------- kerbs and road markings
const CAMPUS = { x0: BOUNDS_UTM.e0 - ORIGIN.e, x1: BOUNDS_UTM.e1 - ORIGIN.e, z0: ORIGIN.n - BOUNDS_UTM.n1, z1: ORIGIN.n - BOUNDS_UTM.n0 };
const refine = (l, d) => l.flatMap((p, i) => { if (!i) return [p]; const q = l[i - 1], n = Math.max(1, Math.round(Math.hypot(p[0] - q[0], p[1] - q[1]) / d)); return Array.from({ length: n }, (_, k) => [q[0] + (p[0] - q[0]) * (k + 1) / n, q[1] + (p[1] - q[1]) * (k + 1) / n]); });
const within = polys => (x, z) => polys.some(p => pointIn(p, [x, z]));
const kerbs = traceKerbs({
  roads: osm.roads, fillets, box: CAMPUS, classAt: clsAt, skip: within(SITES.flatMap(s => s.noKerb)),
  kerbed: new Set(['path', 'paving', 'slab', 'sett', 'redpaver', 'darkpaver', 'greypaver', 'lawn'].map(n => CLS[n])),
  carve: R => { for (const s of SITES) { for (const p of s.clear) R.fillPolygon([p], 0); for (const p of s.carriageway) R.fillPolygon([p], 1); } },
});
for (const s of SITES) {                             // a high kerb at the bus stop; steps are kerbs too, their back uphill
  kerbs.push(s.busKerb.map(([x, z]) => [x, z, 0.16]));
  for (const l of s.steps) { const q = refine(l, 0.8).reverse(); kerbs.push(q.map(([x, z], i) => [x, z, i && i < q.length - 1 ? 0.13 : 0.02])); }
}
const markings = bakeMarkings({ sites: SITES, crossings: CROSSINGS, roads: osm.roads });
const lengthOf = l => l.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0);
log(`kerbs: ${kerbs.length} lines, ${Math.round(kerbs.reduce((a, l) => a + lengthOf(l), 0))} m, ${kerbs.reduce((a, l) => a + l.length, 0)} points; markings: ${markings.count} strokes`);
log('ground: cover (% of world)', raster.histogram());

// ---------------------------------------------------------------- trees
const treePath = join(RAW, 'trees', SOURCES.trees.file);
if (!existsSync(treePath)) console.warn(`trees: ${treePath} is missing (run npm run fetch); only OSM trees are used`);
else log('trees: reading Einzelbäume');
const treeSrc = existsSync(treePath) ? readTrees(treePath, UTM_WORLD) : { tables: [], trees: [] };
const hs = treeSrc.trees.map(t => t.height).sort((a, b) => a - b);
const absolute = hs[hs.length >> 1] > 200; // heights above sea level rather than above ground
const treeList = [], inSite = within([...SITES.flatMap(s => s.treesClear), ...MODELS.flatMap(m => m.ground.map(p => p.poly))]);
for (const s of SITES) for (const [x, z] of s.trees) treeList.push({ x, z, y: heightAt(x, z), h: 8.2 + 1.8 * hash(`${x},${z}`), kind: 2 });
for (const t of treeSrc.trees) {
  const [x, z] = utmToWorld(t.e, t.n);
  const h = absolute ? t.height - t.ground : t.height;
  if (!(h >= 2 && h <= 45)) continue;
  const c = clsAt(x, z);
  if (c === CLS.building || c === CLS.water || underCanopy(x, z) || inSite(x, z)) continue;
  if (c === CLS.asphalt && raster.edgeAt(x, z) > 0.4) continue;       // a lamp post or a crane, not a tree
  const r = hash(`${t.e.toFixed(1)},${t.n.toFixed(1)}`);
  const set = MODELS.flatMap(m => m.trees).find(k => Math.hypot(k.at[0] - x, k.at[1] - z) < (k.r ?? 3));   // known from photos
  const conifer = set ? set.kind === 'conifer' : c === CLASSES.indexOf('wood') ? r < 0.55 : r < 0.08;
  treeList.push({ x, z, y: heightAt(x, z), h, kind: conifer ? 1 : 0 });
}
const cellKey = (x, z) => `${Math.floor(x / 4)},${Math.floor(z / 4)}`;
const occupied = new Set(treeList.map(t => cellKey(t.x, t.z)));
let osmAdded = 0;
for (const t of osm.trees) {
  if (t.x < WORLD.x0 || t.x > WORLD.x1 || t.z < WORLD.z0 || t.z > WORLD.z1) continue;
  if (inSite(t.x, t.z)) continue;
  let near = false;
  for (let a = -1; a <= 1 && !near; a++) for (let b = -1; b <= 1; b++) if (occupied.has(`${Math.floor(t.x / 4) + a},${Math.floor(t.z / 4) + b}`)) { near = true; break; }
  if (near) continue;
  treeList.push({ x: t.x, z: t.z, y: heightAt(t.x, t.z), h: t.h > 2 && t.h < 40 ? t.h : 9, kind: 0 });
  osmAdded++;
}
log(`trees: tables ${treeSrc.tables.join(" ")}, heights ${absolute ? 'absolute' : 'above ground'}, ${treeSrc.trees.length} in the world, ${treeList.length} kept (${osmAdded} from OSM)`);

// ---------------------------------------------------------------- write
mkdirSync(OUT, { recursive: true });
for (const f of readdirSync(OUT)) rmSync(join(OUT, f));
const files = [];
const out = (name, data) => { const bytes = writeGz(join(OUT, name), data); files.push({ path: name, bytes }); return name; };

const terrainFile = out('terrain.bin.gz', encodePack({ h: grid.cm }, grid.meta));
const groundFile = out('ground.bin.gz', encodePack({ cls: raster.cls, edge: raster.edgeBytes() }, { x0: raster.x0, z0: raster.z0, res: raster.res, nx: raster.nx, nz: raster.nz, edgeQ: EDGE_Q, classes: CLASSES }));
const streetFile = out('street.bin.gz', encodePack({ kerbs: Float32Array.from(kerbs.flat(2)), kerbLens: Uint16Array.from(kerbs.map(l => l.length)), marks: markings.quads }, { count: kerbs.length }));
const T = treeList.length, txyz = new Float32Array(T * 3), th = new Float32Array(T), tk = new Uint8Array(T);
treeList.forEach((t, i) => { txyz.set([t.x, t.y, t.z], i * 3); th[i] = t.h; tk[i] = t.kind; });
const treesFile = out('trees.bin.gz', encodePack({ xyz: txyz, h: th, kind: tk }, { count: T }));
const models = bakeModels();
const modelsFile = out('models.bin.gz', encodePack(models.arrays, models.meta));
log(`models: ${models.summary}`);
const treeModels = await bakeTreeModels(join(ROOT, 'assets', 'trees'));
const treeModelsFile = out('treemodels.bin.gz', encodePack(treeModels.arrays, treeModels.meta));
const alps = await bakeAlps(join(RAW, 'alps'), ORIGIN.h + 12);
const alpsFile = out('alps.bin.gz', encodePack(alps.arrays, alps.meta));
const props = bakeProps({ osm, buildings: buildings.filter(b => !b.canopy).map(b => b.walls ? { ...b, foot: b.walls } : b), heightAt, clsAt, underCanopy, CLASSES, WORLD, hash, holes: MODELS.flatMap(m => m.holes) });
const propsFile = out('props.bin.gz', encodePack(props.arrays, props.meta));
log(`props: ${props.summary}`);
log(`alps: ${alps.summary}`);
log(`tree models: ${treeModels.meta.archetypes.map(a => `${a.id} ${a.lods.map(l => l.branchTris + l.leafTris).join('/')}`).join(', ')} triangles`);

const chunks = new Map();
buildings.forEach((b, bid) => {
  const ci = Math.floor((b.cx - WORLD.x0) / CHUNK), cj = Math.floor((b.cz - WORLD.z0) / CHUNK), key = `${ci}_${cj}`;
  if (!chunks.has(key)) chunks.set(key, { key, ci, cj, list: [] });
  chunks.get(key).list.push(bid);
});
const chunkFiles = [];
let maxQ = 0;
for (const c of [...chunks.values()].sort((a, b) => a.cj - b.cj || a.ci - b.ci)) {
  const ox = WORLD.x0 + (c.ci + 0.5) * CHUNK, oz = WORLD.z0 + (c.cj + 0.5) * CHUNK;
  const oy = Math.floor(Math.min(...c.list.map(i => buildings[i].g.ground)) - 2);
  let nv = 0, ni = 0;
  for (const i of c.list) { nv += buildings[i].g.pos.length / 3; ni += buildings[i].g.idx.length; }
  const pos = new Int16Array(nv * 3), nrm = new Int8Array(nv * 3), fac = new Int16Array(nv * 4), bidA = new Uint16Array(nv);
  const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let v = 0, k = 0;
  const q = (val, s) => { const r = Math.round(val / s); maxQ = Math.max(maxQ, Math.abs(r)); if (Math.abs(r) > 32767) throw new Error(`quantisation overflow in chunk ${c.key}`); return r; };
  for (const bid of c.list) {
    const g = buildings[bid].g, n = g.pos.length / 3;
    for (const t of g.idx) idx[k++] = t + v;
    for (let i = 0; i < n; i++, v++) {
      pos[v * 3] = q(g.pos[i * 3] - ox, STEP); pos[v * 3 + 1] = q(g.pos[i * 3 + 1] - oy, STEP); pos[v * 3 + 2] = q(g.pos[i * 3 + 2] - oz, STEP);
      for (let a = 0; a < 3; a++) nrm[v * 3 + a] = Math.round(g.nrm[i * 3 + a] * 127);
      fac[v * 4] = q(g.fac[i * 4], 1 / FAC); fac[v * 4 + 1] = q(g.fac[i * 4 + 1], 1 / FAC); fac[v * 4 + 2] = q(g.fac[i * 4 + 2], 1 / FAC); fac[v * 4 + 3] = g.fac[i * 4 + 3];
      bidA[v] = bid;
    }
  }
  chunkFiles.push(out(`bld_${c.key}.bin.gz`, encodePack({ pos, nrm, fac, bid: bidA, idx, sky: bakeCitySky(pos, nrm, idx, STEP) }, { key: c.key, ox, oy, oz, step: STEP, buildings: c.list.length, verts: nv, tris: ni / 3 })));
}

const simplify = (pts, tol) => { // Douglas-Peucker
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(); let best = -1, bd = tol;
    for (let i = a + 1; i < b; i++) {
      const [x, z] = pts[i], [ax, az] = pts[a], [bx, bz] = pts[b], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1;
      const d = Math.abs(dx * (az - z) - (ax - x) * dz) / L;
      if (d > bd) { bd = d; best = i; }
    }
    if (best > 0) { keep[best] = 1; stack.push([a, best], [best, b]); }
  }
  return pts.filter((_, i) => keep[i]);
};
/** A closed ring (first point = last) simplified: split at the point farthest from the first, or every point would lie
 *  on the zero-length line between its ends. Returns the ring open, without the repeated point. */
const simplifyRing = (ring, tol) => {
  const pts = ring.slice(0, Math.hypot(ring[0][0] - ring.at(-1)[0], ring[0][1] - ring.at(-1)[1]) < 1e-6 ? -1 : undefined);
  if (pts.length < 5) return pts;
  let far = 0, best = 0;
  pts.forEach(([x, z], i) => { const d = Math.hypot(x - pts[0][0], z - pts[0][1]); if (d > best) { best = d; far = i; } });
  return [...simplify(pts.slice(0, far + 1), tol).slice(0, -1), ...simplify([...pts.slice(far), pts[0]], tol).slice(0, -1)];
};
const r1 = x => Math.round(x * 10) / 10;
const infoFile = out('buildings.json.gz', JSON.stringify({
  buildings: buildings.map(b => ({
    gml: b.rec.id, name: b.place?.name || b.osmName || null, place: b.place?.id || null, osm: b.osm || null,
    fn: b.rec.fn, roofType: b.rec.roofType, height: r1(b.g.height), ground: r1(b.g.ground), eave: r1(b.eave), storey: r1(b.storey),
    style: b.style, roof: b.roof, variant: +b.variant.toFixed(3), cx: r1(b.cx), cz: r1(b.cz), area: Math.round(b.area),
    ...(b.canopy && { canopy: true }),
    // polygons of [outer ring, ...courtyards], rings left open
    foot: b.foot.map(poly => poly.map(ring => simplifyRing(ring, 0.4).map(([x, z]) => [r1(x), r1(z)])).filter(ring => ring.length > 2)),
  })),
}));

// the in-app map: roads, U6 entrances, rental bikes, place zones and door spots (tools/bake/map.mjs)
const MAP_BOX = { x0: CAMPUS.x0 - 130, x1: CAMPUS.x1 + 130, z0: CAMPUS.z0 - 130, z1: CAMPUS.z1 + 130 };
const mapData = bakeMap({ osm, raw: osmRaw, places, buildings, models: MODELS, box: MAP_BOX, toWorld: latLonToWorld, heightAt });
const mapFile = out('map.json.gz', JSON.stringify(mapData.map));
log(`map: ${mapData.summary}`);
for (const n of mapData.notes) console.warn(`map: ${n}`);
const placeOut = places.map(p => ({ id: p.id, name: p.name, de: p.de || null, kind: p.kind, tier: p.tier, banner: !!p.banner,
  x: r1(p.x), z: r1(p.z), y: r1(heightAt(p.x, p.z)), building: !!p.building, bids: p.bids, door: mapData.doors[p.id] }));
const SPAWN = [261.5, -267], LOOK = [214, -278];                        // at the edge of the U6 roof, facing the forecourt
const manifest = {
  version: 1,
  generated: new Date().toISOString(),
  origin: { epsg: 25832, heights: 'DHHN2016', ...ORIGIN, axes: 'x = E - origin.e, y = H - origin.h, z = -(N - origin.n)' },
  credits: CREDITS,
  bounds: { x0: WORLD.x0, x1: WORLD.x1, z0: WORLD.z0, z1: WORLD.z1 },
  // where the player can go (the data reaches a little further on most sides)
  campus: { x0: BOUNDS_UTM.e0 - ORIGIN.e, x1: BOUNDS_UTM.e1 - ORIGIN.e, z0: ORIGIN.n - BOUNDS_UTM.n1, z1: ORIGIN.n - BOUNDS_UTM.n0 },
  terrain: terrainFile, ground: groundFile, street: streetFile, models: modelsFile, trees: treesFile, treeModels: treeModelsFile, alps: alpsFile, props: propsFile, map: mapFile,
  terrainEdgeHeight: +(edge / edgeN).toFixed(2),
  buildings: { info: infoFile, chunks: chunkFiles, facScale: FAC, count: buildings.length, triangles: stats.tris },
  places: placeOut,
  spawn: { place: 'u6-a', at: SPAWN, yaw: +(Math.atan2(LOOK[0] - SPAWN[0], SPAWN[1] - LOOK[1]) * 180 / Math.PI).toFixed(1), pitch: 2 },
  files,
};
writeFileSync(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1));

// batch 6: the small ground detail (decals, fallen leaves, worn grass), from the packs just written; adds itself to
// the manifest (tools/bake/detail.mjs, also run alone by npm run bake:detail)
{
  const d = await writeDetail(OUT, noOsm ? null : osmRaw);
  if (d) { files.push({ path: 'detail.bin.gz', bytes: d.bytes }); log(`detail: ${d.summary}`); }
}

const total = files.reduce((a, f) => a + f.bytes, 0);
log(`pack: ${files.length} files, ${(total / 1e6).toFixed(2)} MB gzipped (largest quantised value ${maxQ})`);
for (const f of files.filter(f => !f.path.startsWith('bld_'))) log(`  ${f.path} ${(f.bytes / 1e3).toFixed(0)} kB`);
log(`  ${chunkFiles.length} building chunks, ${(files.filter(f => f.path.startsWith('bld_')).reduce((a, f) => a + f.bytes, 0) / 1e6).toFixed(2)} MB`);
log('function codes', Object.entries(stats.fn).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, n]) => `${k}:${n}`).join(' '));
log('roof types', Object.entries(stats.roofType).map(([k, n]) => `${k}:${n}`).join(' '));
if (!existsSync(join(ROOT, 'data', 'pack', 'manifest.json'))) process.exit(1);
