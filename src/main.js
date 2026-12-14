// main.js: load the baked campus and show it.
import * as THREE from 'three/webgpu';
import { loadJson, loadPack } from './data/pack.js';
import { Terrain, groundTexture, outerRing } from './world/terrain.js';
import { chunkMesh } from './world/buildings.js';
import { Forest } from './world/trees.js';
import { buildingInfoTexture, buildingMaterial } from './look/materials.js';
import { groundMaterial, fieldsMaterial } from './look/ground.js';
import { loadTextureSet } from './look/texarray.js';
import { createSky } from './look/sky.js';
import { createPipeline } from './look/post.js';
import { createAlps } from './look/alps.js';
import { createProps } from './world/props.js';
import { createGrass } from './world/grass.js';
import { AutoQuality } from './look/quality.js';
import { CSMShadowNode } from 'three/addons/csm/CSMShadowNode.js';
import { munichTime, sunPosition } from './look/sun.js';
import { GROUND } from './look/palette.js';
import { Walker } from './player/walker.js';
import { installDebug } from './debug.js';

const DATA = './data/pack/', TEXTURES = './assets/textures/';
const params = new URLSearchParams(location.search);
const ui = {
  loading: document.getElementById('loading'),
  bar: document.querySelector('#loading .bar > i'),
  status: document.querySelector('#loading .status'),
  hud: document.getElementById('hud'),
};
const progress = (f, text) => { ui.bar.style.width = `${(100 * f).toFixed(1)}%`; if (text) ui.status.textContent = text; };

async function main() {
  // --- renderer, scene, camera
  const renderer = new THREE.WebGPURenderer({
    antialias: false, powerPreference: 'high-performance',
    forceWebGL: params.has('webgl'), trackTimestamp: params.has('debug') && !params.has('webgl'),
  });
  const maxDpr = Math.min(devicePixelRatio, +(params.get('dpr') || 1.5));
  renderer.setPixelRatio(maxDpr);
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = { agx: THREE.AgXToneMapping, aces: THREE.ACESFilmicToneMapping }[params.get('tm')] ?? THREE.NeutralToneMapping;
  renderer.toneMappingExposure = +(params.get('exp') || 1.0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  document.getElementById('app').appendChild(renderer.domElement);
  await renderer.init();

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.3, 9000);

  // --- data
  progress(0, 'Reading the campus index');
  const manifest = await loadJson(DATA + 'manifest.json');
  const total = manifest.files.reduce((a, f) => a + f.bytes, 0);
  let got = 0;
  const onBytes = n => { got += n; progress(Math.min(got / total, 1), `Loading the campus · ${(got / 1e6).toFixed(1)} of ${(total / 1e6).toFixed(1)} MB`); };
  const [groundSet, facadeSet, alpsPack, propsPack, heights, ground, treePack, treeModels, info, ...chunks] = await Promise.all([
    loadTextureSet(TEXTURES, 'ground'),
    loadTextureSet(TEXTURES, 'facade'),
    loadPack(DATA + manifest.alps, onBytes),
    loadPack(DATA + manifest.props, onBytes),
    loadPack(DATA + manifest.terrain, onBytes),
    loadPack(DATA + manifest.ground, onBytes),
    loadPack(DATA + manifest.trees, onBytes),
    loadPack(DATA + manifest.treeModels, onBytes),
    loadJson(DATA + manifest.buildings.info, onBytes),
    ...manifest.buildings.chunks.map(c => loadPack(DATA + c, onBytes)),
  ]);
  progress(1, 'Building the world');
  await new Promise(r => setTimeout(r, 0));

  // --- world
  const terrain = new Terrain(heights);
  const groundTex = groundTexture(ground);
  console.assert(ground.meta.classes.join() === GROUND.map(g => g[0]).join(), 'ground classes differ between bake and palette');
  scene.add(terrain.buildMeshes(groundMaterial(groundTex, groundSet), { step: 2, chunks: 4 }));

  scene.add(outerRing(terrain, fieldsMaterial(groundSet)));

  const bmat = buildingMaterial(buildingInfoTexture(info.buildings), manifest.buildings.facScale, facadeSet);
  const buildings = new THREE.Group();
  buildings.name = 'buildings';
  for (const c of chunks) buildings.add(chunkMesh(c, bmat));
  scene.add(buildings);

  progress(1, 'Growing the trees');
  const forest = await Forest.create(renderer, treeModels, treePack);
  scene.add(forest.group);

  // --- light (batch 1: sun + sky hemisphere; batch 2 brings the two-tone model)
  const when = munichTime(params.get('d') || '2026-10-15', params.get('t') || '14:30');
  const sunDir = new THREE.Vector3(...sunPosition(when).dir);
  const skyRig = createSky(renderer, scene, manifest.origin.h);
  const sky = skyRig.dome;
  scene.add(sky);
  skyRig.update(sunDir);
  const alps = createAlps(alpsPack, manifest.origin.h);
  scene.add(alps);
  const props = createProps(propsPack);
  scene.add(props);
  const grass = createGrass(terrain, groundTex);
  if (params.get('grass') !== '0') scene.add(grass);
  scene.environmentIntensity = +(params.get('env') || 1.0);
  const hemi = null;
  const sun = new THREE.DirectionalLight(skyRig.uniforms.sunColor.value, +(params.get('sun') || 3.2));
  const centre = new THREE.Vector3((manifest.bounds.x0 + manifest.bounds.x1) / 2, 10, (manifest.bounds.z0 + manifest.bounds.z1) / 2);
  sun.position.copy(centre).addScaledVector(sunDir, 2000);
  sun.target.position.copy(centre);
  // Cascaded shadows: crisp near the player (trees, props, the player), still covering distant buildings from the air.
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 5000;
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.25;
  const csm = new CSMShadowNode(sun, { cascades: 4, maxFar: 1800, mode: 'practical', lightMargin: 400 });
  csm.fade = true;
  sun.shadow.shadowNode = csm;
  scene.add(sun, sun.target);

  // --- post
  const post = createPipeline(renderer, scene, camera, {
    ao: params.get('ao') !== '0', aa: params.get('aa') || 'traa', bloom: params.get('bloom') !== '0',
  });

  // --- player
  const player = new Walker(camera, terrain, renderer.domElement);
  const places = manifest.places;
  const app = {
    renderer, scene, camera, terrain, places, manifest, player, sun, hemi, sky, buildings, info, post, forest, groundTex, grass, props,
    update(dt) { player.update(dt); },
    render() { sky.position.copy(camera.position); alps.position.copy(camera.position); forest.update(camera); grass.update(camera); post.pipeline.render(); },
  };
  const sim = installDebug(app);
  const at = params.get('at')?.split(',').map(Number);
  if (at?.length >= 2) sim.go([at[0], at[1]], { yaw: at[2] ?? 0, pitch: at[3] ?? 0, h: at[4] ?? 1.7 });
  else sim.go(manifest.spawn.place, { yaw: manifest.spawn.yaw, pitch: manifest.spawn.pitch ?? 0 });

  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  const quality = new AutoQuality(renderer, { maxDpr, enabled: params.get('quality') !== 'fixed' });
  app.quality = quality;

  let last = performance.now(), frames = 0, acc = 0;
  renderer.setAnimationLoop(now => {
    const real = (now - last) / 1000, dt = Math.min(real, 0.1);
    last = now;
    app.update(dt);
    app.render();
    quality.frame(real);
    if (params.has('debug')) {
      frames++; acc += dt;
      if (acc > 0.5) {
        ui.hud.textContent = `${(frames / acc).toFixed(0)} fps · ${renderer.info.render.drawCalls} draws · ` +
          `${(renderer.info.render.triangles / 1e3).toFixed(0)}k tris · ×${renderer.getPixelRatio().toFixed(2)}`;
        frames = 0; acc = 0;
      }
    }
  });
  ui.loading.classList.add('done');
  setTimeout(() => ui.loading.remove(), 800);
}

main().catch(err => {
  console.error(err);
  progress(0, `Could not load the campus: ${err.message}`);
  ui.loading.classList.add('error');
});
