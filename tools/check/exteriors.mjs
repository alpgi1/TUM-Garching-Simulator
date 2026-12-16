// Compile both Three.js shader dialects in Node. No window or GPU is required.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
const tile = pack(manifest.buildings.chunks[0]);
const city = chunkMesh(tile, buildingMaterial(buildingInfoTexture([]), manifest.buildings.facScale, facade));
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
for (const name of manifest.buildings.chunks) {
  const a = pack(name).arrays;
  assert.equal(a.sky.length, a.pos.length / 3);
  touched += a.sky.filter(x => x < 255).length;
  total += a.sky.length;
}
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
  for (const [name, obj] of Object.entries({ sky, land, city, hall, leaves, crown, grass: grass.children[0] })) {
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
