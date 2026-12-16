// Bake campus walks from the same cached OSM data, surface classes and
// collision models as the game. Optional input is a smaller Overpass "out
// geom" export of highways. No path finding or mesh queries on the GPU.
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as T from 'three/webgpu';
import { decodePack } from '../../src/data/pack.js';
import { parseOsm } from './osm.mjs';
import { loadWorld } from '../check/world.mjs';
import { GROUND } from '../../src/look/palette.js';
import { miSquare } from '../../src/autumn/miSquare.js';
import { station } from '../../src/autumn/station.js';
import { galileo } from '../../src/autumn/galileo.js';
import { parkedCars } from '../../src/autumn/parked.js';
import { styles } from '../../src/autumn/carBody.js';
import { parkedBikes } from '../../src/autumn/parking.js';

const source = JSON.parse(readFileSync(process.argv[2] ?? 'data/cache/osm.json', 'utf8'));
const roads = parseOsm(source).roads;
const pack = name => decodePack(Uint8Array.from(gunzipSync(readFileSync('data/pack/' + name))).buffer);
const { world, terrain, manifest, models, holes } = loadWorld();
const trees = pack(manifest.trees).arrays;
for (let i = 0; i < trees.h.length; i++) {
  const [x, y, z] = trees.xyz.subarray(i * 3, i * 3 + 3);
  world.addBox({ x, z, yaw: 0, hx: 0.195, hz: 0.195, y0: y, y1: y + trees.h[i] * 0.5 });
}
const scene = new T.Group();
const avoid = (_, id, x, y, z) => {
  if (id > 6) world.addBox({ x, z, yaw: 0, hx: 0.24, hz: 0.24, y0: y, y1: y + 1.62 });
};
miSquare(scene, world, null, false);
galileo(scene, world, null, false);
station(scene, world, avoid, false);
parkedBikes(scene, world, pack(manifest.props), models);
// Buffer parked cars before routing, including the stalls next to the
// western research access road. The morning peak contains the evening fleet.
const parking = JSON.parse(readFileSync('assets/autumn/parking-rows.json'));
for (const { x, y, z, id, heading } of parkedCars(scene, world, parking, { weekday: 4, seconds: 39600 }).cars) {
  const [, length, width] = styles[id];
  world.addBox({ x, z, hx: length / 2 + 0.75, hz: width / 2 + 0.75, yaw: Math.PI / 2 - heading, y0: y, y1: y + 2 });
}
// Reserve the rack and planters of the MW entrance and space around the waiting groups.
for (const [x, z, r] of [
  [221.35, -277.05, 1],
  [231.1, -277.05, 1],
  [235.4, -267.3, 1],
  [212.48, -266.9, 0.7],
  [221.2, -267.8, 1],
  [205.9, -278.06, 0.7],
]) {
  world.addBox({ x, z, yaw: 0, hx: r, hz: r, y0: 5, y1: 8 });
}
world.addBox({ x: 216.5, z: -267.4, yaw: 1.75, hx: 4, hz: 0.89, y0: 5, y1: 8 });
// Cost field at 0.75 m. Favour the centre of mapped pedestrian paths and
// paved forecourts. Motor lanes are expensive, lawns only a short fallback.
const step = 0.75,
  x0 = -551,
  z0 = -778,
  nx = 1610,
  nz = 1360,
  size = nx * nz;
const lane = new Uint8Array(size);
const key = (x, z) => Math.round((x - x0) / step) + nx * Math.round((z - z0) / step);
const xy = i => [x0 + (i % nx) * step, z0 + Math.floor(i / nx) * step];
for (const { kind, pts, w, tunnel } of roads) {
  const foot = ['footway', 'pedestrian', 'path', 'cycleway', 'living_street'].includes(kind);
  if (tunnel || (!foot && !['service', 'residential', 'tertiary', 'unclassified', 'secondary'].includes(kind))) continue;
  for (let j = 1; j < pts.length; j++) {
    const [x, z] = pts[j - 1],
      dx = pts[j][0] - x,
      dz = pts[j][1] - z;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.6));
    const r = foot ? Math.min(1.63, w * 0.57) : w * 0.48,
      k = Math.ceil(r / step);
    for (let i = 0; i <= steps; i++) {
      const a = x + (dx * i) / steps,
        b = z + (dz * i) / steps;
      if (a < x0 || a > x0 + nx * step || b < z0 || b > z0 + nz * step) continue;
      for (let p = -k; p <= k; p++)
        for (let q = -k; q <= k; q++) {
          const idx = key(a, b) + p + q * nx,
            [x1, z1] = xy(idx);
          const d = Math.hypot(a - x1, b - z1);
          if (d <= r) lane[idx] = Math.max(lane[idx], foot ? (d < 0.73 ? 3 : 2) : 1);
        }
    }
  }
}
const point = new T.Vector3(),
  costs = new Float32Array(size);
const rates = GROUND.map(
  ([name]) =>
    ({
      lawn: 7,
      meadow: 9,
      field: 9,
      path: 1.22,
      water: Infinity,
      building: Infinity,
      asphalt: 2.1,
      wood: Infinity,
      scrub: Infinity,
      gravel: 2.6,
      rail: Infinity,
      parking: 3.1,
      pitch: 9,
      tartan: 10,
    })[name] ?? 1.36,
);
function open(x, z, r) {
  if (world.isInside(x, z) || world.isWater(x, z)) return false;
  if (holes.some(h => x > h.x0 - r && x < h.x1 + r && z > h.z0 - r && z < h.z1 + r)) return false;
  const y = terrain.surfaceAt(x, z);
  point.set(x, y, z);
  return world.pushOut(point, r, y + 0.26, y + 1.79) < 0.005;
}
function cost(i) {
  if (i < 0 || i >= size || i % nx === 0 || i % nx === nx - 1) return Infinity;
  if (costs[i]) return costs[i];
  const [x, z] = xy(i),
    rate = rates[world.classAt(x, z)];
  if (!Number.isFinite(rate) || !open(x, z, 0.71)) return (costs[i] = Infinity);
  return (costs[i] = lane[i] === 3 ? 1 : lane[i] === 2 ? 1.13 : lane[i] === 1 ? 5 : rate);
}
function nearest(x, z) {
  for (let d = 0; d < 51; d++) {
    let best = Infinity,
      idx = null;
    for (let j = -d; j <= d; j++)
      for (let k = -d; k <= d; k++) {
        if (Math.abs(j) !== d && Math.abs(k) !== d) continue;
        const i = key(x, z) + k + j * nx;
        if (cost(i) < best && cost(i) < 4) {
          best = cost(i);
          idx = i;
        }
      }
    if (idx !== null) return idx;
  }
  throw Error('No walkable surface near ' + [x, z]);
}
function path(first, last) {
  const [tx, tz] = xy(last),
    heap = [],
    g = new Float64Array(size).fill(Infinity),
    prev = new Int32Array(size);
  function push(i, d) {
    g[i] = d;
    const [x, z] = xy(i),
      score = d + 1.13 * Math.hypot(tx - x, tz - z);
    let k = heap.length;
    while (k) {
      const p = (k - 1) >> 1;
      if (heap[p][0] <= score) break;
      heap[k] = heap[p];
      k = p;
    }
    heap[k] = [score, i, d];
  }
  function pop() {
    const first = heap[0],
      last = heap.pop();
    if (heap.length) {
      let k = 0;
      while (2 * k + 1 < heap.length) {
        let j = 2 * k + 1;
        if (j + 1 < heap.length && heap[j + 1][0] < heap[j][0]) j++;
        if (heap[j][0] >= last[0]) break;
        heap[k] = heap[j];
        k = j;
      }
      heap[k] = last;
    }
    return first;
  }
  push(first, 0);
  const offsets = [1, -1, nx, -nx, nx + 1, nx - 1, 1 - nx, -nx - 1];
  while (heap.length) {
    const [, i, d] = pop();
    if (i === last) {
      const route = [last];
      while (route.at(-1) !== first) route.push(prev[route.at(-1)]);
      return route.reverse().map(xy);
    }
    if (d > g[i]) continue;
    for (let k = 0; k < 8; k++) {
      const n = i + offsets[k];
      if (n < 0 || n >= size || d >= g[n]) continue;
      const next = d + (cost(n) + cost(i)) * 0.5 * step * (k < 4 ? 1 : Math.SQRT2);
      if (next >= g[n]) continue;
      if (k >= 4 && (!Number.isFinite(cost(i + Math.sign(offsets[k]) * nx)) || !Number.isFinite(cost(n - Math.sign(offsets[k]) * nx))))
        continue;
      prev[n] = i;
      push(n, next);
    }
  }
  throw Error('Unreachable route ' + xy(first) + ' -> ' + xy(last));
}
// String pulling is confined to the corridor selected by A*. Recheck
// head and body clearance at intervals shorter than a foot.
function clear([x, z], [a, b], r) {
  const n = Math.max(1, Math.ceil(Math.hypot(x - a, z - b) / 0.23));
  let prev = terrain.surfaceAt(x, z);
  for (let i = 0; i <= n; i++) {
    const u = x + ((a - x) * i) / n,
      v = z + ((b - z) * i) / n,
      y = terrain.surfaceAt(u, v);
    if (!open(u, v, r) || Math.abs(y - prev) > 0.18) return false;
    prev = y;
  }
  return true;
}
function smooth(path) {
  const pts = [path[0]];
  for (let i = 0; i < path.length - 1; ) {
    let j = Math.min(i + 24, path.length - 1);
    const [x, z] = path[i];
    while (j > i + 1) {
      const [a, b] = path[j];
      let deviation = 0;
      for (let k = i + 1; k < j; k++) {
        const [u, v] = path[k];
        deviation = Math.max(deviation, Math.abs((u - x) * (b - z) - (v - z) * (a - x)));
      }
      if (deviation <= 1.05 * Math.hypot(a - x, b - z) && clear(path[i], path[j], 0.55)) break;
      j--;
    }
    if (!clear(path[i], path[j], 0.37)) throw Error('Insufficient clearance ' + path[i] + ' ' + path[j]);
    pts.push(path[j]);
    i = j;
  }
  return pts;
}
const core = {
  mi: [63, 61],
  drum: [93, 97],
  grove: [115, 42],
  sports: [36, -20],
  lecture: [105, -35],
  msb: [133, -67],
  south: [222, -78],
  bus: [235, -133],
  rental: [243, -200],
  mid: [244, -185],
  north: [261, -260],
  lobby: [279, -220],
  congress: [285, -260],
  mw: [212, -272],
  terrace: [295, -375],
  ias: [266, -418],
  mensa: [277, -520],
  court: [259, -525],
  east: [317, -566],
  studi: [168, -397],
  tent: [231, -344],
  west: [-210, -7],
  park: [195, 27],
  westEnd: [-92, 89],
  bikes: [67, -540],
  front: [249, -283],
};
const anchors = {
  ...core,
  // West footway, research entrances and public approaches. Keep the
  // pedestrian graph outside controlled labs and the reactor enclosure.
  westGate: [-51.6, -270.1],
  westCourt: [-140, -281],
  signal: [-180, -286],
  founders: [-79, -454],
  sportsWest: [-72, -155],
  enterprise: [-194, -491],
  electric: [-381, -233],
  energy: [-21, -461],
  chemistry: [45, -536],
  biology: [362, -489],
  physics: [472, -418],
  northLab: [550, -572],
  schottky: [554, -608],
};
const links = [
  'drum-mi',
  'mi-grove',
  'mi-sports',
  'grove-lecture',
  'lecture-msb',
  'msb-south',
  'grove-south',
  'grove-park',
  'park-south',
  'south-bus',
  'bus-mid',
  'mid-rental',
  'rental-north',
  'north-mw',
  'north-front',
  'north-congress',
  'rental-lobby',
  'lobby-congress',
  'south-lobby',
  'rental-mw',
  'mw-front',
  'front-tent',
  'tent-ias',
  'tent-studi',
  'front-terrace',
  'terrace-ias',
  'ias-court',
  'court-mensa',
  'mensa-east',
  'ias-studi',
  'studi-bikes',
  'bikes-court',
  'sports-west',
  'sports-westEnd',
  'sports-lecture',
  'west-westCourt',
  'westCourt-westGate',
  'westGate-energy',
  'westCourt-signal',
  'signal-electric',
  'signal-founders',
  'founders-enterprise',
  'founders-energy',
  'westGate-sportsWest',
  'energy-chemistry',
  'chemistry-bikes',
  'east-biology',
  'biology-physics',
  'physics-northLab',
  'northLab-schottky',
];
const points = Object.fromEntries(Object.entries(anchors).map(([id, [x, z]]) => [id, nearest(x, z)]));
const routes = [];
for (const link of links) {
  const [a, b] = link.split('-');
  const pts = smooth(path(points[a], points[b]));
  console.log(link, pts.length, pts[0], pts.at(-1));
  routes.push(a in core && b in core ? { a, b, pts } : { a, b, pts, density: 0.24 });
}
writeFileSync(process.argv[3] ?? 'assets/autumn/paths.json', JSON.stringify({ date: source.osm3s?.timestamp_osm_base, routes }));
