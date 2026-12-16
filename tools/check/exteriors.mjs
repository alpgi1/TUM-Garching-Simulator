// Compile both Three.js shader dialects in Node. No window or GPU is required.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { MeshBVH } from 'three-mesh-bvh';
import * as T from 'three/webgpu';
import { lights, positionWorld } from 'three/tsl';
import { pack } from '../web/split.mjs';
globalThis.location = { search: '?look=autumn' };
const modules = await Promise.all(
  [
    'look/ground',
    'look/grounddetail',
    'look/materials',
    'look/clouds',
    'world/models',
    'world/buildings',
    'world/terrain',
    'world/grass',
    'world/leaves',
    'autumn/canopy',
    'look/cloudField',
  ].map(f => import('../../src/' + f + '.js')),
);
const [
  { groundMaterial },
  { groundDetail, detailMaskTexture },
  { buildingMaterial, buildingInfoTexture },
  { linkSunClouds, skyClouds },
  { buildModels },
  { chunkMesh },
  { Terrain, groundTexture },
  { createGrass },
  { createLeaves },
  { foliage },
  { paintClouds },
] = modules;
const read = path => JSON.parse(readFileSync(path));
function surface(name) {
  const meta = read('assets/textures/' + name + '.json');
  const tex = () => new T.DataArrayTexture();
  return { meta, index: s => meta.layers.findIndex(l => l.name === s), color: tex(), normal: tex(), orm: tex() };
}
const ground = surface('ground'),
  facade = surface('facade'),
  atlas = { meta: read('assets/textures/decals.json'), color: new T.Texture(), litter: new T.Texture() };
const manifest = read('data/pack/manifest.json'),
  terrain = new Terrain(pack(manifest.terrain));
const detail = pack(manifest.detail),
  mask = detailMaskTexture(detail),
  r = detail.meta.runtime;
const cl = groundTexture(pack(manifest.ground));
const land = new T.Mesh(new T.PlaneGeometry(), groundMaterial(cl, ground, { detail: groundDetail(mask, r, atlas) }));
const models = buildModels(pack(manifest.models), facade, ground, null, { terrain });
const hall = models.group.getObjectByName('model_mw');
const { detailCity } = await import('../../src/autumn/cityDetails.js');
const { buildings } = JSON.parse(gunzipSync(readFileSync('data/pack/buildings.json.gz')));
const entrances = pack(manifest.props).arrays.entrances;
const tile = pack(manifest.buildings.chunks[0]);
const city = chunkMesh(tile, buildingMaterial(buildingInfoTexture(buildings), manifest.buildings.facScale, facade));
const leaves = createLeaves(terrain, cl, mask, r, atlas),
  grass = createGrass(terrain, cl);
const branch = foliage(new T.Texture());
branch.leaf(0, 8, 1, 0.3, 0.2, 0.3, 0xffcc88, 0.8);
const crown = branch.finish(new T.Group(), 'canopy');
const sky = new T.Mesh(new T.SphereGeometry(), new T.MeshBasicNodeMaterial());
sky.material.colorNode = skyClouds(positionWorld.normalize()).rgb;
const painted = paintClouds().image.data;
assert.deepEqual(painted, paintClouds().image.data);
const profile = painted.filter((_, k) => k % 4 === 0);
assert.ok(profile.includes(0) && profile.includes(255));
const attr = hall.geometry.attributes.aWeather;
assert.equal(attr.count, hall.geometry.attributes.position.count);
const edges = attr.array.filter((_, k) => k % 4 === 0);
assert.ok(edges.some(x => x < 64) && edges.some(x => x > 192));
let touched = 0,
  total = 0;
let trim,
  vapor,
  tower,
  triangles = 0,
  stacks = 0;
const counts = { buildings: 0, pipes: 0, lamps: 0, plant: 0, collectors: 0, surveyedVertices: 0 };
const fronts = new Map();
for (const name of manifest.buildings.chunks) {
  const block = pack(name);
  const a = block.arrays,
    copy = a.pos.slice(),
    facCopy = a.fac.slice();
  const mesh = chunkMesh(block, city.material);
  const result = detailCity(mesh, buildings, terrain, entrances);
  for (const key of Object.keys(counts)) counts[key] += result.stats[key];
  if (result.trim) trim = result.trim;
  if (result.steam) {
    vapor = result.steam;
    stacks += vapor.geometry.getAttribute('position').count / 28;
  }
  assert.deepEqual(copy, a.pos);
  assert.deepEqual(facCopy, a.fac);
  const fac = mesh.geometry.getAttribute('aFac');
  // Keep the flag on complete triangles, including where the original survey
  // split a photographed wall across two or more CityGML faces.
  let marked = 0;
  for (let i = 0; i < fac.count; i++) {
    if (fac.getZ(i) >= 0) continue;
    const id = buildings[a.bid[i]].gml;
    if (!fronts.has(id)) fronts.set(id, new Set());
    fronts.get(id).add(-fac.getZ(i) / manifest.buildings.facScale);
    assert.ok(fac.getX(i) >= 0 && fac.getX(i) <= -fac.getZ(i));
    assert.equal(fac.getW(i) % 4, 1);
    marked++;
  }
  assert.equal(marked, result.stats.surveyedVertices);
  for (let k = 0; k < a.idx.length; k += 3) {
    const n = [0, 1, 2].filter(j => fac.getZ(a.idx[k + j]) < 0).length;
    assert.ok(n === 0 || n === 3);
  }

  mesh.updateMatrixWorld(true);
  for (const m of mesh.children.flatMap(c => (c.isLOD ? [c.levels[0].object] : [c]))) {
    assert.ok(m.geometry.getAttribute('position').array.every(Number.isFinite));
    triangles += m.geometry.index.count / 3;
  }
  if (mesh.getObjectByName('city-weather-tower')) {
    tower = mesh.getObjectByName('city-weather-tower');
    const bvh = new MeshBVH(mesh.geometry.clone());
    const origin = new T.Vector3(-288.8, 100, 223.8).sub(mesh.position).divideScalar(mesh.scale.x);
    const hit = bvh.raycastFirst(new T.Ray(origin, new T.Vector3(0, -1, 0)), T.DoubleSide);
    assert.ok(hit && 100 - hit.distance * mesh.scale.x > 51);
  }
  assert.equal(a.sky.length, a.pos.length / 3);
  touched += a.sky.filter(x => x < 255).length;
  total += a.sky.length;
}
console.log('LoD2 trim', counts, { stacks, triangles });
assert.ok(tower && trim && vapor);
assert.ok(counts.collectors > 20 && counts.plant > 200);
assert.ok(counts.lamps > 50 && counts.pipes > 1200);
assert.ok(triangles < 50000);
for (const [id, width] of [
  [52738490, 28.24],
  [108858948, 71.73],
  [108698296, 60.6],
]) {
  const widths = fronts.get('DEBY_LOD2_' + id);
  assert.ok(widths && [...widths].every(n => Math.abs(n - width) < 0.12));
}
assert.ok(fronts.has('DEBY_LOD2_5284430'));
assert.ok(touched > 0 && touched < total);
console.log('LoD2 sky masks', touched, 'occluded of', total, 'vertices');
const sun = new T.DirectionalLight();
linkSunClouds(sun);
for (const webgl of [true, false]) {
  const renderer = new T.WebGPURenderer({ canvas: { width: 720, height: 450 }, forceWebGL: webgl });
  // Build shader source only. No device or live binding cache in this test.
  renderer._bindings = undefined;
  renderer.hasFeature = () => false;
  renderer.hasCompatibility = () => true;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera();
  for (const [name, obj] of Object.entries({ sky, land, city, hall, trim, vapor, leaves, crown, grass: grass.children[0] })) {
    console.log(webgl ? 'GLSL' : 'WGSL', name);
    const b = renderer.backend.createNodeBuilder(obj, renderer);
    b.camera = camera;
    b.scene = scene;
    b.lightsNode = lights([sun]);
    b.build();
    assert.ok(b.fragmentShader.length > 200);
    if (name === 'land') {
      const first = b.fragmentShader.indexOf('gndLeafShare = 0.0');
      const cover = b.fragmentShader.indexOf('gndLeafShare = ', first + 1);
      const use = b.fragmentShader.indexOf('1.0 - gndLeafShare');
      assert.ok(first > 0 && first < cover && cover < use);
    }
    if (name === 'city') assert.match(b.vertexShader, /aSky/);
    if (name === 'hall') assert.match(b.vertexShader, /aWeather/);
  }
}
