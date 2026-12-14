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
import { buildStreet } from './world/street.js';
import { buildModels } from './world/models.js';
import { createProps } from './world/props.js';
import { createGrass } from './world/grass.js';
import { AutoQuality } from './look/quality.js';
import { CSMShadowNode } from 'three/addons/csm/CSMShadowNode.js';
import { munichTime, sunPosition } from './look/sun.js';
import { GROUND } from './look/palette.js';
import { CollisionWorld } from './player/collision.js';
import { Avatar } from './player/avatar.js';
import { Player } from './player/index.js';
import { FOV, RUN_FOV, SWING_FOV } from './player/camera.js';
import { WebLine, AimMarks } from './player/webline.js';
import { installDebug } from './debug.js';

const DATA = './data/pack/', TEXTURES = './assets/textures/';
const params = new URLSearchParams(location.search);
const swing = params.has('swing');                    // the web-swinging prototype (src/player/swing.js)
const ui = {
  loading: document.getElementById('loading'),
  bar: document.querySelector('#loading .bar > i'),
  status: document.querySelector('#loading .status'),
  hint: document.getElementById('hint'),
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
  renderer.toneMappingExposure = +(params.get('exp') || 1.3);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  document.getElementById('app').appendChild(renderer.domElement);
  await renderer.init();

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, innerWidth / innerHeight, 0.2, 9000);

  // --- data
  progress(0, 'Reading the campus index');
  const manifest = await loadJson(DATA + 'manifest.json');
  const total = manifest.files.reduce((a, f) => a + f.bytes, 0);
  let got = 0;
  const onBytes = n => { got += n; progress(Math.min(got / total, 1), `Loading the campus · ${(got / 1e6).toFixed(1)} of ${(total / 1e6).toFixed(1)} MB`); };
  const [avatar, groundSet, facadeSet, alpsPack, propsPack, heights, ground, streetPack, modelPack, treePack, treeModels, info, ...chunks] = await Promise.all([
    Avatar.load(),
    loadTextureSet(TEXTURES, 'ground'),
    loadTextureSet(TEXTURES, 'facade'),
    loadPack(DATA + manifest.alps, onBytes),
    loadPack(DATA + manifest.props, onBytes),
    loadPack(DATA + manifest.terrain, onBytes),
    loadPack(DATA + manifest.ground, onBytes),
    loadPack(DATA + manifest.street, onBytes),
    loadPack(DATA + manifest.models, onBytes),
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
  // New classes are appended at the end, so a pack baked before one was added still matches the palette's start.
  console.assert((GROUND.map(g => g[0]).join() + ',').startsWith(ground.meta.classes.join() + ','), 'ground classes differ between bake and palette');
  const groundMat = groundMaterial(groundTex, groundSet);
  const models = buildModels(modelPack, facadeSet, groundSet);          // hand-made buildings, see tools/models
  const holes = models.holes.map(({ poly, floor }) => { const xs = poly.map(p => p[0]), zs = poly.map(p => p[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), floor }; });
  scene.add(terrain.buildMeshes(groundMat, { step: 2, chunks: 4, holes }));
  scene.add(models.group);
  scene.add(buildStreet(streetPack, terrain, groundMat));

  scene.add(outerRing(terrain, fieldsMaterial(groundSet)));

  const bmat = buildingMaterial(buildingInfoTexture(info.buildings), manifest.buildings.facScale, facadeSet);
  const buildings = new THREE.Group();
  buildings.name = 'buildings';
  for (const c of chunks) buildings.add(chunkMesh(c, bmat));
  scene.add(buildings);

  progress(1, 'Growing the trees');
  const forest = await Forest.create(renderer, treeModels, treePack);
  scene.add(forest.group);

  // --- light: a clear October morning, the sun in the south-east
  const when = munichTime(params.get('d') || '2026-10-15', params.get('t') || '11:00');
  const sunDir = new THREE.Vector3(...sunPosition(when).dir);
  const skyRig = createSky(renderer, scene, manifest.origin.h);
  const sky = skyRig.dome;
  scene.add(sky);
  skyRig.update(sunDir);
  const alps = createAlps(alpsPack, manifest.origin.h);
  scene.add(alps);
  const props = createProps(propsPack, facadeSet);
  scene.add(props);
  const grass = createGrass(terrain, groundTex);
  if (params.get('grass') !== '0') scene.add(grass);
  scene.environmentIntensity = +(params.get('env') || 1.0);
  const hemi = null;
  const sun = new THREE.DirectionalLight(skyRig.uniforms.sunColor.value, +(params.get('sun') || 3.2));
  const centre = new THREE.Vector3((manifest.bounds.x0 + manifest.bounds.x1) / 2, 10, (manifest.bounds.z0 + manifest.bounds.z1) / 2);
  sun.position.copy(centre).addScaledVector(sunDir, 2000);
  sun.target.position.copy(centre);
  // Cascaded shadows: the first cascade is for the player and what stands around them (about 3 cm per texel), the last
  // still covers distant buildings from the air.
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 5000;
  const csm = new CSMShadowNode(sun, {
    cascades: 4, maxFar: 1800, lightMargin: 400, mode: 'custom',
    customSplitsCallback: (n, near, far, breaks) => breaks.push(22 / far, 90 / far, 380 / far, 1),
  });
  csm.fade = true;
  sun.shadow.shadowNode = csm;
  scene.add(sun, sun.target);
  // The cascades are cut to the camera's view. Running widens it, so they are cut for the widest view once (and again
  // when the window changes shape) instead of on every frame of a sprint.
  const fitShadows = () => {
    if (!csm.camera) return;
    const fov = camera.fov;
    camera.fov = swing ? SWING_FOV : RUN_FOV; camera.updateProjectionMatrix();
    csm.updateFrustums();
    camera.fov = fov; camera.updateProjectionMatrix();
    // Each cascade is biased by its own texel size: one bias for all would cut the feet off the player's shadow.
    for (const { shadow } of csm.lights) {
      const c = shadow.camera, texel = (c.right - c.left) / shadow.mapSize.x;
      shadow.normalBias = texel * 1.6;
      shadow.bias = -texel * 0.6 / (c.far - c.near);
    }
  };

  // --- post
  const post = createPipeline(renderer, scene, camera, {
    ao: params.get('ao') !== '0', aa: params.get('aa') || 'traa', bloom: params.get('bloom') !== '0',
  });

  // --- player
  const places = manifest.places;
  const world = new CollisionWorld({ terrain, ground: groundTex, chunks: [...buildings.children, ...models.solids], props: propsPack, forest, campus: manifest.campus });
  scene.add(avatar.group);
  const player = new Player({ camera, dom: renderer.domElement, world, avatar, debug: params.has('debug'), swing });
  let webLine = null, marks = null;
  const hand = new THREE.Vector3();
  if (swing) {
    webLine = new WebLine();
    scene.add(webLine.mesh);
    marks = new AimMarks();
    ui.hint.textContent = 'WASD to walk · E or right mouse: hold to swing on a web, let go to fly · Space jumps off · Shift reels in';
  }
  const app = {
    renderer, scene, camera, terrain, places, manifest, player, world, avatar, sun, hemi, sky, buildings, info, post, forest, groundTex, grass, props, models: models.group,
    webLine, frozen: false,
    update(dt) {
      player.update(dt);
      if (webLine) {
        webLine.update(dt, avatar.hand(player.web.hand, hand), player.web, camera);
        marks.update(player.aim, player.miss > 0, camera, !player.free);
      }
    },
    render() { sky.position.copy(camera.position); alps.position.copy(camera.position); forest.update(camera); grass.update(camera); props.update(camera); post.pipeline.render(); },
  };
  const sim = installDebug(app);
  const at = params.get('at')?.split(',').map(Number);
  if (at?.length > 4) sim.go([at[0], at[1]], { yaw: at[2], pitch: at[3], h: at[4] });        // a height: the free camera
  else if (at?.length >= 2) sim.play([at[0], at[1]], { yaw: at[2] ?? 0, pitch: at[3] });
  else sim.play(manifest.spawn.at, { yaw: manifest.spawn.yaw });

  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    fitShadows();
  });

  const quality = new AutoQuality(renderer, { maxDpr, enabled: params.get('quality') !== 'fixed' });
  app.quality = quality;

  let last = performance.now(), frames = 0, acc = 0;
  renderer.setAnimationLoop(now => {
    const real = (now - last) / 1000, dt = Math.min(Math.max(real, 0), 0.1);   // the first frame's stamp can be early
    last = now;
    if (!app.frozen) app.update(dt);                     // frozen: held still for a screenshot (sim.freeze)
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
  requestAnimationFrame(() => requestAnimationFrame(fitShadows));       // the cascades exist after the first frame
  ui.loading.classList.add('done');
  setTimeout(() => ui.loading.remove(), 800);
  const walked = () => {                                                 // the controls are explained until they are used
    const { x, y } = player.input.move;
    if (!x && !y) return;
    removeEventListener('keydown', walked);
    setTimeout(() => ui.hint.classList.add('done'), 2500);
  };
  addEventListener('keydown', walked);
}

main().catch(err => {
  console.error(err);
  progress(0, `Could not load the campus: ${err.message}`);
  ui.loading.classList.add('error');
});
