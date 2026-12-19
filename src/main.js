// main.js: load the baked campus and show it.
import { campus } from './online/campus.js';
import { mensa } from './autumn/mensa.js';
import { ersti } from './autumn/ersti.js';
import { studentLife } from './autumn/life.js';
import { connected } from './autumn/connected.js';
import { updateWallDissolve } from './look/wallDissolve.js';
import { delivery } from './data/stream.js';
import { lightWalks } from './look/evening.js';
import { castsFar, shapeCascades } from './look/shadowcast.js';
import * as THREE from 'three/webgpu';
import { STYLE, graphics, preset, touchPlay } from './look/style.js';
import { loadJson, loadPack } from './data/pack.js';
import { Terrain, groundTexture, outerRing } from './world/terrain.js';
import { detailCity } from './autumn/cityDetails.js';
import { chunkMesh } from './world/buildings.js';
import { Forest } from './world/trees.js';
import { buildingInfoTexture, buildingMaterial } from './look/materials.js';
import { groundMaterial, fieldsMaterial } from './look/ground.js';
import { loadTextureSet } from './look/texarray.js';
import { createSky } from './look/sky.js';
import { createPipeline, gradeUniforms } from './look/post.js';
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
import { swingView } from './player/webline.js';
import { Player } from './player/index.js';
import { FOV, RUN_FOV, RIDE_FOV_MAX } from './player/camera.js';
import { BikeModel } from './world/bike.js';
import { Tracks } from './world/tracks.js';
import { createStations, mapStations } from './world/stations.js';
import { installDebug } from './debug.js';
import { MapData } from './ui/map/vectors.js';
import { createPainter } from './ui/map/paint.js';
import { BaseTiles } from './ui/map/tiles.js';
import { touchControls } from './ui/touch.js';
import { arrive } from './ui/arrival.js';
import { createUI } from './ui/index.js';
import { createAudio } from './audio/index.js';
import { MAKET, MAKET_OPT, maketScene, maketUniforms, paintRamp, RAMPS } from './look/maket.js';
import { fetchOcclusion, matchOcclusion } from './world/occlusion.js';
import { buildVariation, variationUniforms } from './look/variation.js';
import { TONE, TONE_NAME } from './look/tones.js';
import { linkSunClouds, cloudUniforms, skyPaint } from './look/clouds.js';
import { windUniforms } from './look/wind.js';
import { createSlides } from './world/slides.js';
import { Slide } from './player/slide.js';
import { createSlideUI } from './ui/slide.js';
import { loadDecalAtlas, createDecals } from './world/decals.js';
import { createLeaves } from './world/leaves.js';
import { detailMaskTexture, detailFunctions, groundDetail } from './look/grounddetail.js';

const DATA = './data/pack/', TEXTURES = './assets/textures/';
const params = new URLSearchParams(location.search);
const autumn = STYLE.autumn;
const ui = {
  loading: document.getElementById('loading'),
  bar: document.querySelector('#loading .bar > i'),
  status: document.querySelector('#loading .status'),
  hint: document.getElementById('hint'),
  hud: document.getElementById('hud'),
};
const progress = (f, text) => { ui.bar.style.width = `${(100 * f).toFixed(1)}%`; if (text) ui.status.textContent = text; };

async function main() {
  if (autumn && params.has('suite') && !params.has('suiteStep')) {
    const { suiteURL } = await import('./autumn/suite.js');
    const href = suiteURL(location.href, 0, params.get('suite') === 'quick');
    if (href !== location.href) return location.replace(href);
  }
  // --- ?sounds: the audition page (every sound with its loudness and licence) instead of the campus
  if (params.has('sounds')) return (await import('./audio/audition.js')).audition(ui);

  // --- renderer, scene, camera
  const renderer = new THREE.WebGPURenderer({
    antialias: false, powerPreference: 'high-performance',
    forceWebGL: touchPlay || params.has('webgl'), trackTimestamp: params.has('debug') && !params.has('webgl'),
  });
  const maxDpr = Math.min(devicePixelRatio, touchPlay ? 1 : Infinity, +(params.get('dpr') || graphics.dpr));
  renderer.setPixelRatio(maxDpr);
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = { agx: THREE.AgXToneMapping, aces: THREE.ACESFilmicToneMapping }[params.get('tm')] ?? THREE.NeutralToneMapping;
  renderer.toneMappingExposure = +(params.get('exp') || 1.3);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  document.getElementById('app').appendChild(renderer.domElement);
  if (touchPlay) {
    renderer.debug.onShaderError = () => dispatchEvent(new Event('campus-failed'));
    renderer.domElement.addEventListener('webglcontextlost', () => {
      renderer.setAnimationLoop(null);
      dispatchEvent(new Event('campus-failed'));
    }, { once: true });
  }
  await renderer.init();
  if (touchPlay) {
    const gl = renderer.backend.gl;
    if (!gl?.getExtension('EXT_color_buffer_float') && !gl?.getExtension('EXT_color_buffer_half_float'))
      throw Error('Floating-point render targets unavailable');
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, innerWidth / innerHeight, 0.2, 9000);

  // --- data
  progress(0, 'Reading the campus index');
  const manifest = await loadJson(DATA + 'manifest.json');
  const total = delivery?.fast ? manifest.bootBytes : manifest.files.reduce((a, f) => a + f.bytes, 0);
  let got = 0;
  const onBytes = n => { got += n; progress(Math.min(got / total, 1) * 0.63, `Loading the campus · ${(got / 1e6).toFixed(1)} of ${(total / 1e6).toFixed(1)} MB`); };
  const autumnModule = autumn ? import('./autumn/index.js').then(m => m.loadAutumn()) : null;
  const sites = delivery?.prepare(manifest, onBytes);
  const aoPack = sites ? sites.then(s => s.ao) : (MAKET && MAKET_OPT.bakedAO) || autumn ? fetchOcclusion(DATA + 'ao.bin.gz') : null;   // baked occlusion
  // batch 6, the small ground detail (decals, fallen leaves, worn grass): ?detail=0 turns all of it off, ?decals=0 the
  // decals and the aged road paint, ?leaves=0 the litter and the leaf cards, ?wear=0 the worn grass
  const off = k => touchPlay || params.get(k) === '0' || params.get('detail') === '0';
  const want = { decals: !off('decals'), leaves: !off('leaves'), wear: !off('wear') };
  const withDetail = manifest.detail && (want.decals || want.leaves || want.wear);
  const [avatar, groundSet, facadeSet, alpsPack, propsPack, heights, ground, streetPack, modelPack, treePack, treeModels, info, mapJson, detailPack, decalAtlas, ...chunks] = await Promise.all([
    autumn ? autumnModule.then(m => m.avatar) : Avatar.load(),
    loadTextureSet(TEXTURES, 'ground'),
    loadTextureSet(TEXTURES, 'facade'),
    loadPack(DATA + manifest.alps, onBytes),
    loadPack(DATA + manifest.props, onBytes),
    loadPack(DATA + manifest.terrain, onBytes),
    delivery ? delivery.surface(onBytes) : loadPack(DATA + manifest.ground, onBytes),
    loadPack(DATA + manifest.street, onBytes),
    sites ? sites.then(s => s.models) : loadPack(DATA + manifest.models, onBytes),
    loadPack(DATA + manifest.trees, onBytes),
    delivery ? delivery.grove(onBytes) : loadPack(DATA + manifest.treeModels, onBytes),
    loadJson(DATA + manifest.buildings.info, onBytes),
    manifest.map ? loadJson(DATA + manifest.map, onBytes) : null,             // the map's roads, zones, symbols (tools/bake/map.mjs)
    withDetail ? loadPack(DATA + manifest.detail, onBytes) : null,           // decals and the leaf and wear masks (tools/bake/detail.mjs)
    withDetail ? loadDecalAtlas(TEXTURES) : null,
    ...(sites ? [] : manifest.buildings.chunks.map(c => loadPack(DATA + c, onBytes))),
  ]);
  progress(0.65, 'Building the world');
  await new Promise(r => setTimeout(r, 0));

  // --- world
  const terrain = new Terrain(heights);
  const groundTex = groundTexture(ground);
  // New classes are appended at the end, so a pack baked before one was added still matches the palette's start.
  console.assert((GROUND.map(g => g[0]).join() + ',').startsWith(ground.meta.classes.join() + ','), 'ground classes differ between bake and palette');
  if (MAKET) buildVariation(groundTex, treePack);                     // look A: damp and dry patches on the green
  const detailMask = detailPack && (want.leaves || want.wear) ? detailMaskTexture(detailPack) : null;
  if (autumn) lightWalks(propsPack.arrays.points);
  const groundMat = groundMaterial(groundTex, groundSet, {
    detail: detailMask && groundDetail(detailMask, detailPack.meta.runtime, decalAtlas, { leaves: want.leaves, wear: want.wear }),
  });
  const models = buildModels(modelPack, facadeSet, groundSet, matchOcclusion(await aoPack, modelPack), { terrain });   // hand-made buildings, see tools/models
  const survey = manifest.survey ?? modelPack.meta.models;
  const holes = survey.flatMap(m => m.holes).map(({ poly, floor }) => { const xs = poly.map(p => p[0]), zs = poly.map(p => p[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), floor }; });
  scene.add(terrain.buildMeshes(groundMat, { step: 2, chunks: 4, holes }));
  castsFar(models.group.children);
  scene.add(models.group);
  scene.add(buildStreet(streetPack, terrain, groundMat, { aged: !!detailPack && want.decals }));
  const decals = detailPack && want.decals ? createDecals(detailPack, decalAtlas, terrain) : null;
  if (decals) scene.add(decals);

  scene.add(outerRing(terrain, fieldsMaterial(groundSet)));

  const bmat = buildingMaterial(buildingInfoTexture(info.buildings), manifest.buildings.facScale, facadeSet);
  const buildings = new THREE.Group();
  buildings.name = 'buildings';
  if (sites) chunks.push(...(await sites).chunks);
  const cityMesh = pack => {
    const mesh = chunkMesh(pack, bmat);
    castsFar([mesh]);
    if (autumn) detailCity(mesh, info.buildings, terrain, propsPack.arrays.entrances);
    return mesh;
  };
  for (const c of chunks) buildings.add(cityMesh(c));
  scene.add(buildings);

  progress(0.75, 'Growing the trees');
  const forest = await Forest.create(renderer, treeModels, treePack);
  scene.add(forest.group);

  // --- the map: its base painted once at 1 px/m from the ground raster and the trees, the rest drawn live (src/ui/map)
  let mapData = null, tiles = null;
  if (mapJson) {
    progress(0.8, 'Painting the map');
    mapData = new MapData({ manifest, buildings: info.buildings, map: { ...mapJson, bikes: mapStations(mapJson.bikes) } });
    // the painter reads the ground texture's own raster, so the pack's separate class and edge arrays can go
    tiles = new BaseTiles(createPainter({ meta: ground.meta, arrays: { rg: groundTex.image.data } }, treePack), mapJson.box);
    await tiles.prepare(f => progress(0.8 + f * 0.14));
  } else console.warn('no map in this pack: run npm run bake');
  // the raster lives on in groundTex: free the pack's 30 MB buffer now instead of when the collector gets to it
  ground.arrays.cls.buffer.transfer?.(0);
  ground.arrays = null;

  // --- light: a clear October morning, the sun in the south-east
  const when = munichTime(params.get('d') || '2026-10-15', params.get('t') || '11:00');
  const sunDir = new THREE.Vector3(...sunPosition(when).dir);
  // The preview uses a raking key across the north-facing arc. An explicit clock restores the astronomical sun.
  if (autumn && !params.has('t') && !params.has('d')) sunDir.set(1, 0.66, -0.39).normalize();
  const skyRig = createSky(renderer, scene, manifest.origin.h);
  const sky = skyRig.dome;
  scene.add(sky);
  skyRig.update(sunDir);
  const alps = createAlps(alpsPack, manifest.origin.h);
  scene.add(alps);
  const props = createProps(propsPack, facadeSet);
  scene.add(props);
  const detailFns = detailMask && detailFunctions(detailMask, detailPack.meta.runtime);
  const grass = touchPlay ? null : createGrass(terrain, groundTex, { wear: detailFns && want.wear ? detailFns.grassWear : null });
  if (grass && params.get('grass') !== '0') scene.add(grass);
  const leaves = detailMask && want.leaves ? createLeaves(terrain, groundTex, detailMask, detailPack.meta.runtime, decalAtlas) : null;
  if (leaves) scene.add(leaves);
  scene.environmentIntensity = +(params.get('env') || 1.0);
  const hemi = null;
  const sun = new THREE.DirectionalLight(skyRig.uniforms.sunColor.value, +(params.get('sun') || 3.2));
  const centre = new THREE.Vector3((manifest.bounds.x0 + manifest.bounds.x1) / 2, 10, (manifest.bounds.z0 + manifest.bounds.z1) / 2);
  sun.position.copy(centre).addScaledVector(sunDir, 2000);
  sun.target.position.copy(centre);
  // Cascaded shadows: the first cascade is for the player and what stands around them (about 3 cm per texel), the last
  // still covers distant buildings from the air.
  if (autumn) linkSunClouds(sun);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(graphics.shadow);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 5000;
  // Keep the near split (contact shadows) detailed on every profile. On low
  // the city beyond the last split uses its baked shading and daylight.
  const ranges = autumn && preset === 'low' ? [24, 195] : autumn && preset === 'medium' ? [22, 90, 490] : [22, 90, 380, 1800];
  const csm = new CSMShadowNode(sun, {
    cascades: ranges.length, maxFar: ranges.at(-1), lightMargin: 400, mode: 'custom',
    customSplitsCallback: (n, near, far, breaks) => breaks.push(...ranges.slice(0, -1).map(d => d / far), 1),
  });
  csm.fade = true;
  const farShadows = shapeCascades(csm, preset === 'low' ? 1 : 2);
  sun.shadow.shadowNode = csm;
  scene.add(sun, sun.target);
  // The cascades are cut to the camera's view. Running widens it, so they are cut for the widest view once (and again
  // when the window changes shape) instead of on every frame of a sprint; on the bike, for its widest view (getting on
  // and off cut them again).
  let shadowFov = RUN_FOV;
  const fitShadows = (wide = shadowFov) => {
    shadowFov = wide;
    if (!csm.camera) return;
    const fov = camera.fov;
    camera.fov = wide; camera.updateProjectionMatrix();
    csm.updateFrustums();
    farShadows.invalidate();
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
    // look A leaves GTAO out (its occlusion is baked and painted; &ao=1 brings the pass back)
    ao: MAKET ? params.get('ao') === '1' : (params.has('ao') ? params.get('ao') !== '0' : graphics.ao),
    aa: params.get('aa') || graphics.aa, bloom: params.has('bloom') ? params.get('bloom') !== '0' : graphics.bloom,
  });

  // --- player
  const places = manifest.places;
  // batch 6: ?hall=0 leaves out the inside of the MI building's Magistrale (drawn and solid) and with it the slides
  const hall = params.get('hall') !== '0', inHall = o => o.name.startsWith('model_mi-magistrale');
  if (!hall) for (const o of models.group.children) if (inHall(o)) o.visible = false;
  const world = new CollisionWorld({ terrain, ground: groundTex, chunks: [...buildings.children, ...models.solids.filter(o => hall || !inHall(o))], props: propsPack, forest, campus: manifest.campus });
  scene.add(avatar.group);
  // the bike (one, the player's), the rental bikes at the stations, the tyre tracks
  const bikeModel = new BikeModel();
  scene.add(bikeModel.group);
  const player = new Player({ camera, dom: renderer.domElement, world, avatar, bikeModel, debug: params.has('debug') });
  const swing = swingView(player, scene, camera, params);
  const stations = createStations(terrain, { world, fits: (x, y, z, yaw) => player.bike.fits(x, y, z, yaw) });
  scene.add(stations.group);
  const tracks = new Tracks();
  scene.add(tracks.mesh);
  player.onRide(on => fitShadows(on ? RIDE_FOV_MAX : RUN_FOV));
  player.onPlace(() => tracks.break());
  // --- the slide record (batch 6): the slides in the MI building's Magistrale, the mats, the clock and the records.
  // ?slide=0 keeps the slides to look at but nobody rides them; ?slidecam=inside starts with the view inside the tube
  let slides = null, sliding = false;
  if (hall) {
    slides = createSlides();
    scene.add(slides.group);
    if (params.get('slide') !== '0') {
      player.slide = new Slide({ player, meshes: slides, ui: createSlideUI(), mode: params.get('slidecam') === 'inside' ? 'inside' : 'chase' });
    }
  }
  const courtyard = autumn && (await autumnModule).install({
    scene, models, world, player, camera, sun, renderer, gradeUniforms, params, propsPack, forest, when, survey,
  });
  const app = {
    delivery, renderer, scene, camera, terrain, places, manifest, player, world, avatar, sun, hemi, sky, buildings, info, post, forest, groundTex, grass, props, models: models.group,
    activity: courtyard?.activity, fitShadows, swing, bikeModel, stations, tracks, slides, decals, leaves,
    paused: false,                                                       // a panel that stops the 3D view is open (the full map)
    frozen: false,                                                       // sim.freeze(): the world stands still, frames still drawn
    update(dt) {
      if (app.frozen) return;
      if (courtyard) courtyard.guide(dt);
      if (!app.online?.locked) player.update(dt);
      swing.update(dt);
      if (courtyard) courtyard.update(dt);
      if (!!player.slide?.active !== sliding) { sliding = !sliding; fitShadows(sliding ? 96 : RUN_FOV); }   // the slide's widest view
      if (player.state === 'ride' || player.state === 'dismount') {
        const cls = groundTex.userData.classes;
        player.bike.wheels.forEach(([x, y, z], i) => { if (player.bike.grounded) tracks.mark(i, x, y, z, cls[world.classAt(x, z)]); else tracks.break(); });
      }
      tracks.update(dt);
      app.ui?.update(dt);
      app.passport?.update(dt);
      app.activities?.update(dt);
      app.connected?.update(dt);
      app.ersti?.update(dt);
      app.online?.update(dt);
      app.shelf?.update();
      app.touch?.update();
    },
    render() {
      sky.position.copy(camera.position); alps.position.copy(camera.position); forest.update(camera); grass?.update(camera); props.update(camera); leaves?.update(camera);
      bikeModel.update(camera, player.bike.speed); stations.update(camera);
      if (autumn) updateWallDissolve(player, camera);
      if (courtyard) courtyard.render();
      post.pipeline.render();
    },
  };
  // look A (?look=maket, src/look/maket.js): every lit material not switched where it is made gets the default options
  if (MAKET) {
    gradeUniforms.saturation.value = TONE.grade.saturation;            // the tone preset's grade
    gradeUniforms.vignette.value = TONE.grade.vignette;
    // objects get a rim of sky light along their outline; everything else the default options
    const objects = [avatar.group, bikeModel.group, stations.group, props].reduce((n, o) => n + maketScene(o, { rim: 1, glint: 1 }), 0);
    app.maket = { tone: TONE_NAME, uniforms: maketUniforms, clouds: cloudUniforms, sky: skyPaint, wind: windUniforms, variation: variationUniforms, paintRamp, RAMPS, switched: objects + maketScene(scene) };
  }
  app.ui = mapData ? createUI(app, { data: mapData, tiles }) : null;
  // --- sound (batch 4b.3, src/audio/): footsteps, ambience, the bike's generators; ?sound=0 turns it off
  if (params.get('sound') !== '0') app.audio = createAudio(app, { trees: treePack, map: mapJson, when });
  if (app.audio && player.slide) player.slide.sound = app.audio.slide;
  if (app.ui && courtyard) {
    app.guide = courtyard.campusGuide(app);
    app.photo = courtyard.photoMode(app);
    app.studio = courtyard.studio(app);
    app.passport = courtyard.passport(app);
    app.activities = courtyard.afterClass(app);
    app.connected = connected(app);
    app.ersti = ersti(app, courtyard.fullCast);
    app.mensa = mensa(app);
    app.life = studentLife(app);
    app.online = campus(app, courtyard.pack);
  }
  if (params.has('warehouse')) app.warehouse = (await import('./autumn/warehouse.js')).warehouse(app, params, facadeSet);
  const sim = installDebug(app);
  // where to start: ?at=x,z,yaw,pitch (a shared spot), ?p=<place> (a shared place: its door), or the spawn
  const at = params.get('at')?.split(',').map(Number), shared = params.get('p');
  if (app.warehouse && !at && !shared) app.warehouse.show();
  else if (at?.length > 4) sim.go([at[0], at[1]], { yaw: at[2], pitch: at[3], h: at[4] });        // a height: the free camera
  else if (at?.length >= 2) sim.play([at[0], at[1]], { yaw: at[2] ?? 0, pitch: at[3] });
  else if (shared && app.ui?.byId(shared)) app.ui.goPlace(shared, { card: false });
  else if (autumn) {
    const visit = params.get('visit');
    if (app.activities?.study && ['pgdp', 'coffee', 'rechnerhalle'].includes(visit)) app.activities.start(visit);
    else if (visit === 'mw2001' && player.lecture) {
      sim.play([189.75, -273.05], { yaw: 180 });
      player.lecture.enter();
    } else if (!app.guide && params.get('visit') === 'platform' && player.station) player.station.arrive();
    else if (!app.guide?.visit(params.get('visit'))) sim.play([222.1, -271.35], { yaw: -99, pitch: 1 });
  }
  else sim.play(manifest.spawn.at, { yaw: manifest.spawn.yaw });
  // the bike stands a few metres ahead and to the right, side on, where it is seen at once
  {
    const p = player.body.pos, yaw = player.follow.yaw;
    if (autumn && !at && !shared) player.parkBike(217, -266.6, -0.7, 4);
    else player.parkBike(p.x + Math.sin(yaw) * 4.2 + Math.cos(yaw) * 1.6, p.z - Math.cos(yaw) * 4.2 + Math.sin(yaw) * 1.6, yaw + 1.2, 8);
  }

  if (courtyard) courtyard.update(0);

  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    fitShadows();
  });

  const quality = new AutoQuality(renderer, { maxDpr, enabled: params.get('quality') !== 'fixed' });
  app.quality = quality;

  const performanceFrame = courtyard && courtyard.performancePanel(app, preset);
  if (app.ui && courtyard) app.shelf = courtyard.shelf(app, ui.hint);
  if (touchPlay) app.touch = touchControls(app);
  let last = performance.now(), frames = 0, acc = 0;
  renderer.setAnimationLoop(now => {
    if (touchPlay && (innerWidth <= innerHeight || document.documentElement.classList.contains('phone-failed'))) {
      last = now;
      return;
    }
    const real = (now - last) / 1000, dt = Math.min(Math.max(real, 0), 0.1);   // the first frame's time can come before `last`
    last = now;
    if (app.paused) performanceFrame && performanceFrame(0);
    if (app.paused) { app.photo?.frame(); return; }
    if (delivery?.blocked(player.body.pos)) return;
    app.update(dt);
    app.render();
    if (performanceFrame) performanceFrame(real);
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
  requestAnimationFrame(() => requestAnimationFrame(() => fitShadows()));   // the cascades exist after the first frame
  progress(0.97, 'Lighting the campus');
  arrive(app, ui.loading, params, autumn);
  if (app.online?.invited) app.online.open();
  else if (params.has('meet')) app.mensa?.open();
  else if (params.has('quiz')) app.life?.quiz();
  else if (params.has('life')) app.life?.open();
  if (delivery?.fast) {
    // Let the first interactive frame reach the display before starting refinements.
    requestAnimationFrame(() => requestAnimationFrame(() => delivery.start({
      where: () => player.body.pos, groundTex, forest, upload: texture => renderer.initTexture(texture),
      install(tile, pack) {
        if (!tile.model) {
          const mesh = cityMesh(pack);
          world.addMeshes([mesh]);
          buildings.add(mesh);
          farShadows.invalidate();
          return;
        }
        const stamp = pack.meta.shade;
        const shading = stamp && matchOcclusion({ meta: { models: [stamp] }, arrays: { [stamp.id]: pack.arrays.shade } }, pack);
        const batch = buildModels(pack, facadeSet, groundSet, shading, models.materials);
        if (!hall) for (const o of batch.group.children) if (inHall(o)) o.visible = false;
        world.addMeshes(batch.solids.filter(o => hall || !inHall(o)));
        castsFar(batch.group.children);
        models.group.add(...batch.group.children);
        farShadows.invalidate();
      },
    })));
  }
  if (params.has('suite') && courtyard) {
    const { showSuite } = await import('./autumn/suite.js');
    await showSuite(app, preset);
  } else if (params.has('benchmark') && courtyard) {
    const { showBenchmark } = await import('./autumn/benchmark.js');
    await showBenchmark(app, preset, params.get('benchmark') === 'quick');
  }
  const walked = () => {                                                 // the controls are explained until they are used
    const { x, y } = player.input.move;
    if (!x && !y) return;
    removeEventListener('keydown', walked);
    setTimeout(() => ui.hint.classList.add('done'), 2500);
  };
  if (!app.shelf) addEventListener('keydown', walked);
}

main().catch(err => {
  console.error(err);
  if (touchPlay) return dispatchEvent(new Event('campus-failed'));
  progress(0, `Could not load the campus: ${err.message}`);
  ui.loading.classList.add('error');
});
