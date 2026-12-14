// main.js: load the baked campus and show it.
import * as THREE from 'three';
import { loadJson, loadPack } from './data/pack.js';
import { Terrain, groundTexture, outerRing } from './world/terrain.js';
import { chunkMesh } from './world/buildings.js';
import { treeMeshes } from './world/trees.js';
import { buildingInfoTexture, buildingMaterial, groundMaterial, treeMaterial } from './look/materials.js';
import { skyDome } from './look/sky.js';
import { munichTime, sunPosition } from './look/sun.js';
import { GROUND, PALETTE } from './look/palette.js';
import { Walker } from './player/walker.js';
import { installDebug } from './debug.js';

const DATA = './data/pack/';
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
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, +(params.get('dpr') || 1.5)));
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // the campus does not move: render the shadow map once
  document.getElementById('app').appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.3, 9000);
  scene.fog = new THREE.Fog(new THREE.Color(PALETTE.skyHorizon), 500, 7000);

  // --- data
  progress(0, 'Reading the campus index');
  const manifest = await loadJson(DATA + 'manifest.json');
  const total = manifest.files.reduce((a, f) => a + f.bytes, 0);
  let got = 0;
  const onBytes = n => { got += n; progress(Math.min(got / total, 1), `Loading the campus · ${(got / 1e6).toFixed(1)} of ${(total / 1e6).toFixed(1)} MB`); };
  const [heights, ground, treePack, info, ...chunks] = await Promise.all([
    loadPack(DATA + manifest.terrain, onBytes),
    loadPack(DATA + manifest.ground, onBytes),
    loadPack(DATA + manifest.trees, onBytes),
    loadJson(DATA + manifest.buildings.info, onBytes),
    ...manifest.buildings.chunks.map(c => loadPack(DATA + c, onBytes)),
  ]);
  progress(1, 'Building the world');
  await new Promise(r => setTimeout(r, 0));

  // --- world
  const terrain = new Terrain(heights);
  const groundTex = groundTexture(ground);
  console.assert(ground.meta.classes.join() === GROUND.map(g => g[0]).join(), 'ground classes differ between bake and palette');
  scene.add(terrain.buildMeshes(groundMaterial(groundTex), { step: 2, chunks: 4 }));

  scene.add(outerRing(terrain, new THREE.MeshLambertMaterial({ color: new THREE.Color(GROUND[0][1]).multiplyScalar(0.92) })));

  const bmat = buildingMaterial(buildingInfoTexture(info.buildings), manifest.buildings.facScale);
  const buildings = new THREE.Group();
  buildings.name = 'buildings';
  for (const c of chunks) buildings.add(chunkMesh(c, bmat));
  scene.add(buildings);

  scene.add(treeMeshes(treePack, treeMaterial()));

  // --- light (batch 1: sun + sky hemisphere; batch 2 brings the two-tone model)
  const when = munichTime(params.get('d') || '2026-10-15', params.get('t') || '14:30');
  const sunDir = new THREE.Vector3(...sunPosition(when).dir);
  const sky = skyDome(sunDir);
  scene.add(sky);
  const hemi = new THREE.HemisphereLight(new THREE.Color('#a3bfe3'), new THREE.Color('#8c8370'), 1.45);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(new THREE.Color('#fff2dc'), 3.0);
  const centre = new THREE.Vector3((manifest.bounds.x0 + manifest.bounds.x1) / 2, 10, (manifest.bounds.z0 + manifest.bounds.z1) / 2);
  sun.position.copy(centre).addScaledVector(sunDir, 2000);
  sun.target.position.copy(centre);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -880, right: 880, top: 880, bottom: -880, near: 100, far: 4000 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.5;
  scene.add(sun, sun.target);
  renderer.shadowMap.needsUpdate = true;

  // --- player
  const player = new Walker(camera, terrain, renderer.domElement);
  const places = manifest.places;
  const app = {
    renderer, scene, camera, terrain, places, manifest, player, sun, hemi, sky, buildings, info,
    update(dt) { player.update(dt); },
    render() { sky.position.copy(camera.position); renderer.render(scene, camera); },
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

  let last = performance.now(), frames = 0, acc = 0;
  renderer.setAnimationLoop(now => {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    app.update(dt);
    app.render();
    if (params.has('debug')) {
      frames++; acc += dt;
      if (acc > 0.5) { ui.hud.textContent = `${(frames / acc).toFixed(0)} fps · ${renderer.info.render.calls} calls · ${(renderer.info.render.triangles / 1e3).toFixed(0)}k tris`; frames = 0; acc = 0; }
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
