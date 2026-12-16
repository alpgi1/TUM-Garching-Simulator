// stations.js: the MyRadl stations on the campus, with a few rental bikes standing in each.
//
// Every Garching station is virtual: no docks, the bikes stand on their kickstands inside a small marked area. The five
// on the campus come from nextbike's GBFS feed for MyRadl (station_information, CC0; fetched 2026-12-14, see
// docs/plans/4b-myradl.md): the middle of each area, its long edge (a compass bearing) and size. They are a fixed list
// here rather than baked, because OSM (which tools/bake/map.mjs reads) does not have Campus Nord, and the feed's areas
// are where the bikes really stand; the map's station symbols are moved onto them as well (mapStations()).
//
// Each station is one mesh per level of detail: its bikes posed once and merged (src/world/bike.js, parkedGeometry), a
// white outline on the ground, and at the U-Bahn station the grey stele of an MVV mobility point. The bikes are
// solid for the walker and the bike (a box each).
import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { parkedGeometry, bikeMaterial, LOD_FAR, KIND } from './bike.js';

const DEG = Math.PI / 180;

// id, name, middle (world x, z), long edge (bearing in degrees, length and width in m), bikes standing there.
// (Lichtenbergstraße is two bays side by side.) The counts are what looks right: 2-6 a station, about what the feed
// showed one night (docs/plans/4b-myradl.md)
export const STATIONS = [
  { id: 95483, name: 'U-Bahnhof', x: 248.5, z: -200.7, along: 105, length: 7.2, width: 1.7, bikes: 3, stele: true },
  { id: 95484, name: 'Campus West', x: -217.35, z: -5.83, along: 19, length: 7.1, width: 3.6, bikes: 5 },
  { id: 95485, name: 'Lichtenbergstraße', x: 58.4, z: -544.0, along: 0, length: 4.4, width: 2.6, bikes: 3 },
  { id: 95485, name: 'Lichtenbergstraße', x: 65.5, z: -544.0, along: 0, length: 4.4, width: 2.6, bikes: 3, bay: 2 },
  { id: 95489, name: 'Campus Nord', x: 480.6, z: -414.2, along: 98, length: 4.9, width: 2.8, bikes: 2 },
  { id: 95482, name: 'Siemens/SAP', x: -496.65, z: -122.35, along: 100, length: 8.2, width: 3.0, bikes: 2 },
];
const GAP = 0.7;                                       // m between bikes standing side by side

/** The map's station symbols, put where the feed has the stations (and Campus Nord added): [{ name, x, z }]. */
export function mapStations(baked = []) {
  const out = [], seen = new Set();
  for (const s of STATIONS) {
    if (seen.has(s.id)) continue;
    seen.add(s.id);
    const bays = STATIONS.filter(t => t.id === s.id), x = bays.reduce((a, t) => a + t.x, 0) / bays.length, z = bays.reduce((a, t) => a + t.z, 0) / bays.length;
    const was = baked.find(b => Math.hypot(b.x - x, b.z - z) < 25);
    out.push({ ...(was ?? {}), name: s.name, x: +x.toFixed(1), z: +z.toFixed(1), gbfs: s.id });
  }
  for (const b of baked) if (!out.some(o => Math.hypot(b.x - o.x, b.z - o.z) < 25)) out.push(b);
  return out;
}

/** A tiny repeatable random number generator, so the bikes stand the same way every time. */
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/** A flat strip on the ground from a to b (x, z), w wide, following the terrain, as white paint. */
function strip(terrain, a, b, w) {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1)), pos = [];
  const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), sx = -dz / l * w / 2, sz = dx / l * w / 2;
  const at = t => [a[0] + dx * t, a[1] + dz * t];
  for (let i = 0; i < n; i++) {
    const [x0, z0] = at(i / n), [x1, z1] = at((i + 1) / n);
    const q = [[x0 - sx, z0 - sz], [x1 - sx, z1 - sz], [x1 + sx, z1 + sz], [x0 + sx, z0 + sz]].map(([x, z]) => [x, terrain.surfaceAt(x, z) + 0.012, z]);
    for (const k of [0, 2, 1, 0, 3, 2]) pos.push(...q[k]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return paint(g, '#e8e8e4', 0.7, 0);
}

/** Give plain geometry the bike material's attributes (colour, roughness, metalness, kind 0, no lettering). */
function paint(g, hex, rough, metal) {
  if (g.index) g = g.toNonIndexed();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.position.count, c = new THREE.Color(hex);
  g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3));
  g.setAttribute('aM', new THREE.BufferAttribute(Float32Array.from({ length: n * 4 }, (_, i) => [rough, metal, 0, 0][i % 4]), 4));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  g.setIndex(Array.from({ length: n }, (_, i) => i));          // (merged with the bikes, which are indexed)
  return g;
}

/** The basic MVV mobility point stele: a grey panel 2.80 x 0.60 x 0.07 m on two feet with a two-sided rental identifier. */
function stele(terrain, x, z, yaw) {
  const y = terrain.surfaceAt(x, z), m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -yaw), new THREE.Vector3(1, 1, 1));
  const parts = [
    paint(new THREE.BoxGeometry(0.6, 2.62, 0.07).translate(0, 0.18 + 1.31, 0), '#8a8e93', 0.55, 0.2),
    paint(new THREE.BoxGeometry(0.5, 0.95, 0.002).translate(0, 1.15, 0.036), '#eef0f2', 0.5, 0),     // the map's white field
    paint(new THREE.BoxGeometry(0.5, 0.95, 0.002).translate(0, 1.15, -0.036), '#eef0f2', 0.5, 0),
    paint(new THREE.BoxGeometry(0.08, 0.2, 0.12).translate(-0.22, 0.1, 0), '#55585c', 0.6, 0.3),
    paint(new THREE.BoxGeometry(0.08, 0.2, 0.12).translate(0.22, 0.1, 0), '#55585c', 0.6, 0.3),
  ];
  // The repeated mark uses the same material and UV range as a rear panel.
  for (const d of [-1, 1]) {
    const plane = new THREE.PlaneGeometry(0.44, 0.126).toNonIndexed();
    const uv = plane.attributes.uv.clone();
    if (d < 0) plane.rotateY(Math.PI);
    const face = paint(plane.translate(0, 2.12, d * 0.042), '#ffffff', 0.45, 0);
    for (let i = 0; i < uv.count; i++) {
      face.attributes.aM.setZ(i, KIND.decal);
      uv.setY(i, uv.getY(i) * 0.5);
    }
    face.setAttribute('uv', uv);
    parts.push(face);
    parts.push(paint(new THREE.BoxGeometry(0.52, 0.19, 0.005).translate(0, 2.12, d * 0.038), '#1e0a8c', 0.46, 0));
  }
  return parts.map(g => g.applyMatrix4(m));
}

/**
 * The parked bikes, the ground markings and the stele: { group, update(camera), boxes: [{ x, z, yaw, y }] }.
 * fits(x, y, z, yaw), if given, turns down a slot where a bike would not stand (a post, a kerb).
 */
export function createStations(terrain, { fits = null, world = null } = {}) {
  const group = new THREE.Group();
  group.name = 'stations';
  const material = bikeMaterial({ fade: uniform(1), spin: uniform(0), stand: uniform(1) });
  const all = [], parked = [];
  for (const s of STATIONS) {
    const r = rng(s.id * 7 + (s.bay ?? 1)), a = s.along * DEG, ax = Math.sin(a), az = -Math.cos(a);    // along the long edge
    const bikes = [], near = [], far = [];
    // side by side along the long edge, each across it, the front wheels to one side; centred in the area
    const n = Math.min(s.bikes, Math.floor(s.length / GAP));
    for (let i = 0; i < n; i++) {
      const t = (i - (n - 1) / 2) * GAP + (r() - 0.5) * 0.12, side = (r() - 0.5) * 0.2;
      const x = s.x + ax * t + az * side, z = s.z + az * t - ax * side;
      const yaw = a + Math.PI / 2 + (r() - 0.5) * 0.16, y = terrain.surfaceAt(x, z);
      if (fits && !fits(x, y, z, yaw)) continue;
      const p = { x, y, z, yaw, lean: -8 * DEG, steer: -0.15 - r() * 0.25, crank: r() * Math.PI * 2, spinF: r() * 6, spinR: r() * 6 };
      bikes.push(p);
      near.push(parkedGeometry(false, p)); far.push(parkedGeometry(true, p));
    }
    // a white outline round the area
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [s.x + ax * u * s.length / 2 + az * v * s.width / 2, s.z + az * u * s.length / 2 - ax * v * s.width / 2]);
    const marks = c.map((p, i) => strip(terrain, p, c[(i + 1) % 4], 0.1));
    const extra = s.stele ? stele(terrain, s.x - ax * (s.length / 2 + 0.6), s.z - az * (s.length / 2 + 0.6), a) : [];
    const lods = [mergeGeometries([...near, ...marks, ...extra]), mergeGeometries([...far, ...marks, ...extra])].map((g, i) => {
      const mesh = new THREE.Mesh(g, material);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.name = `station-${s.name}-${i ? 'far' : 'near'}`;
      mesh.visible = !i;
      group.add(mesh);
      return mesh;
    });
    all.push({ station: s, lods, centre: new THREE.Vector3(s.x, terrain.surfaceAt(s.x, s.z), s.z), bikes, triangles: lods.map(m => m.geometry.index.count / 3) });
    parked.push(...bikes);
    if (world) for (const b of bikes) world.addBox({ x: b.x, z: b.z, yaw: b.yaw, hx: 0.88, hz: 0.24, y0: b.y, y1: b.y + 1.0 });
  }
  return {
    group, stations: all, parked,
    /** The near bikes within LOD_FAR of the camera (and a little more for the station's size), else the far ones. */
    update(camera) {
      for (const s of all) {
        const far = camera.position.distanceTo(s.centre) > LOD_FAR + s.station.length / 2;
        s.lods[0].visible = !far; s.lods[1].visible = far;
      }
    },
  };
}
