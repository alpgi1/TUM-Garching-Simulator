// osm.mjs: one Overpass query at bake time (cached in data/cache/osm.json), turned into local-metre features.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { BOUNDS_WGS84, OVERPASS, USER_AGENT, latLonToWorld } from '../config.mjs';

const PAD = 0.0012; // ~100 m around the bounds so roads and lawns run off the edge
const bb = () => {
  const b = BOUNDS_WGS84;
  return `${b.south - PAD},${b.west - PAD * 1.5},${b.north + PAD},${b.east + PAD * 1.5}`;
};

// Several small queries rather than one big one: public Overpass servers are often busy, and a small query that
// fails is cheap to retry.
const PARTS = () => {
  const b = bb();
  return {
    buildings: `way["building"](${b}); relation["building"](${b}); way["building:part"](${b});`,
    highways: `way["highway"](${b}); way["area:highway"](${b});`,
    landuse: `way["landuse"](${b}); relation["landuse"](${b}); way["natural"](${b}); relation["natural"](${b});`,
    leisure: `way["leisure"](${b}); relation["leisure"](${b}); way["amenity"](${b}); relation["amenity"](${b}); way["tourism"](${b});`,
    lines: `way["waterway"](${b}); way["water"](${b}); way["man_made"](${b}); way["railway"](${b}); way["barrier"](${b});`,
    nodes: `node["name"](${b}); node["natural"="tree"](${b});
      node["amenity"~"^(bench|bicycle_parking|waste_basket|fountain|bicycle_rental|vending_machine|cafe|restaurant|fast_food|drinking_water|post_box|charging_station)$"](${b});
      node["highway"~"^(street_lamp|bus_stop)$"](${b}); node["railway"~"^(subway_entrance|station)$"](${b});
      node["entrance"](${b}); node["tourism"="artwork"](${b}); node["leisure"](${b});`,
  };
};

const broken = new Set(); // mirrors whose database is down for this run

async function overpass(body, label) {
  const started = Date.now();
  for (let attempt = 0; Date.now() - started < 25 * 60e3; attempt++) {
    const live = OVERPASS.filter(u => !broken.has(u));
    const url = live[attempt % live.length] || OVERPASS[0];
    try {
      const res = await fetch(url, { method: 'POST', body: new URLSearchParams({ data: `[out:json][timeout:120];(${body});out geom;` }), headers: { 'User-Agent': USER_AGENT } });
      const text = await res.text();
      if (!res.ok || text[0] !== '{') {
        const msg = text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
        const err = /Error: ([^]*)$/.exec(msg)?.[1] || msg;
        if (/open64|No such file/.test(err)) broken.add(url);
        throw new Error(`HTTP ${res.status}: ${err.slice(0, 100)}`);
      }
      const json = JSON.parse(text);
      if (json.remark && /error|timed out/i.test(json.remark)) throw new Error(json.remark.slice(0, 100));
      return json;
    } catch (e) {
      const wait = Math.min(90e3, 4000 * 1.6 ** attempt);
      console.warn(`  overpass ${label} @ ${new URL(url).host}: ${e.message}; retrying in ${(wait / 1000).toFixed(0)}s`);
      await new Promise(r => setTimeout(r, wait));
    }
  }
  throw new Error(`Overpass did not answer the ${label} query in 25 minutes; try again later (npm run bake)`);
}

export async function fetchOsm(cachePath, { refresh = false } = {}) {
  if (!refresh && existsSync(cachePath)) return JSON.parse(readFileSync(cachePath, 'utf8'));
  const seen = new Set(), elements = [];
  let base = null;
  for (const [label, body] of Object.entries(PARTS())) {
    const json = await overpass(body, label);
    base ??= json.osm3s;
    for (const el of json.elements) { const k = el.type + el.id; if (!seen.has(k)) { seen.add(k); elements.push(el); } }
    console.log(`  overpass ${label}: ${json.elements.length} elements`);
  }
  const all = { osm3s: base, elements };
  mkdirSync(dirname(cachePath), { recursive: true });
  writeFileSync(cachePath, JSON.stringify(all));
  return all;
}

const ringOf = geom => geom.map(p => latLonToWorld(p.lat, p.lon));
const closed = r => r.length > 3 && Math.hypot(r[0][0] - r.at(-1)[0], r[0][1] - r.at(-1)[1]) < 0.01;

/** Stitch open member ways into closed rings (multipolygon relations). */
function stitch(parts) {
  const ways = parts.filter(w => w.length > 1).map(w => [...w]);
  const rings = [];
  const same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05;
  while (ways.length) {
    let cur = ways.pop();
    let grew = true;
    while (!closed(cur) && grew) {
      grew = false;
      for (let i = 0; i < ways.length; i++) {
        const w = ways[i];
        if (same(w[0], cur.at(-1))) cur = cur.concat(w.slice(1));
        else if (same(w.at(-1), cur.at(-1))) cur = cur.concat(w.slice(0, -1).reverse());
        else if (same(w.at(-1), cur[0])) cur = w.slice(0, -1).concat(cur);
        else if (same(w[0], cur[0])) cur = w.slice(1).reverse().concat(cur);
        else continue;
        ways.splice(i, 1); grew = true; break;
      }
    }
    if (closed(cur)) rings.push(cur.slice(0, -1));
  }
  return rings;
}

/** Polygons of a way or multipolygon relation: [[outer, ...holes], ...] in local metres. */
function polygonsOf(el) {
  if (el.type === 'way' && el.geometry) {
    const r = ringOf(el.geometry);
    return closed(r) ? [[r.slice(0, -1)]] : [];
  }
  if (el.type === 'relation' && el.members) {
    const outer = stitch(el.members.filter(m => m.type === 'way' && m.role !== 'inner' && m.geometry).map(m => ringOf(m.geometry)));
    const inner = stitch(el.members.filter(m => m.type === 'way' && m.role === 'inner' && m.geometry).map(m => ringOf(m.geometry)));
    return outer.map(o => [o, ...inner.filter(h => pointIn(o, h[0]))]);
  }
  return [];
}

export function pointIn(ring, [x, z]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

export function ringArea(r) {
  let a = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]);
  return a / 2;
}

const ROAD_WIDTH = { motorway: 14, trunk: 12, primary: 10, secondary: 9, tertiary: 7.5, unclassified: 6, residential: 6.5,
  service: 4.5, living_street: 5, pedestrian: 5, footway: 2.5, path: 2, cycleway: 2.5, track: 3, steps: 2.5, bridleway: 2, corridor: 0 };

function areaKind(t) {
  const lu = t.landuse, le = t.leisure, na = t.natural, am = t.amenity;
  if (na === 'water' || t.water || lu === 'basin' || lu === 'reservoir') return 'water';
  if (na === 'wood' || lu === 'forest' || na === 'scrub') return 'wood';
  if (le === 'pitch' || le === 'track') return 'pitch';
  if (le === 'playground') return 'playground';
  if (lu === 'grass' || lu === 'meadow' || lu === 'village_green' || na === 'grassland' || le === 'park' || le === 'garden') return 'grass';
  if (lu === 'farmland' || lu === 'farmyard') return 'farmland';
  if (am === 'parking' || t.parking) return 'parking';
  if (t.highway === 'pedestrian' || t['area:highway'] || t.place === 'square' || am === 'bicycle_parking') return 'paving';
  if (lu === 'construction') return 'construction';
  if (am === 'university' || am === 'research_institute' || am === 'college') return 'campus';
  return null;
}

/** Turn the Overpass answer into buildings (for naming), roads, areas and points. */
export function parseOsm(osm) {
  const buildings = [], roads = [], areas = [], points = [], trees = [];
  for (const el of osm.elements) {
    const t = el.tags || {};
    if (el.type === 'node') {
      const [x, z] = latLonToWorld(el.lat, el.lon);
      if (t.natural === 'tree') { trees.push({ x, z, h: parseFloat(t.height) || 0, osm: el.id }); continue; }
      points.push({ x, z, osm: el.id, tags: t });
      continue;
    }
    if (t.building || t['building:part']) {
      for (const poly of polygonsOf(el)) buildings.push({ osm: `${el.type[0]}${el.id}`, name: t.name || null, tags: t, rings: poly });
      continue;
    }
    const kind = areaKind(t);
    if (kind && (el.type === 'relation' || (el.geometry && closed(ringOf(el.geometry))))) {
      for (const poly of polygonsOf(el)) areas.push({ kind, name: t.name || null, osm: `${el.type[0]}${el.id}`, tags: pick(t), rings: poly });
      if (t.highway !== 'pedestrian') continue;
    }
    if (t.highway && el.type === 'way' && el.geometry && t.area !== 'yes') {
      const w = parseFloat(t.width) || ROAD_WIDTH[t.highway] || 3;
      if (!w || t.highway === 'corridor' || t.indoor === 'yes' || t.level && +t.level < 0) continue;
      roads.push({ kind: t.highway, w, surface: t.surface || null, name: t.name || null, bridge: !!t.bridge, tunnel: !!t.tunnel, layer: +t.layer || 0, pts: ringOf(el.geometry) });
      continue;
    }
    if ((t.waterway || t.railway || t.barrier) && el.type === 'way' && el.geometry) {
      roads.push({ kind: t.waterway ? `water_${t.waterway}` : t.railway ? `rail_${t.railway}` : `barrier_${t.barrier}`, w: t.waterway ? (parseFloat(t.width) || 3) : 1, pts: ringOf(el.geometry), tunnel: !!t.tunnel, layer: +t.layer || 0 });
    }
  }
  return { buildings, roads, areas, points, trees };
}

const KEEP = ['name', 'sport', 'surface', 'leisure', 'landuse', 'amenity', 'natural', 'highway', 'parking'];
function pick(t) { const o = {}; for (const k of KEEP) if (t[k]) o[k] = t[k]; return o; }
