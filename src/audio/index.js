// index.js: the sounds put together (batch 4b.3; docs/plans/4b-sounds.md).
//
//   app.audio = createAudio(app, { trees, map, when });   once the player and the UI exist; ?sound=0 skips it
//
// It loads assets/sounds.json, hooks the avatar's footsteps, follows the settings (volumes, mute), lowers the ambience
// while the full map is open, and runs after app.update every frame: the state of the player, the camera and the clock
// goes to the director (director.js), its commands to the engine (engine.js).
//
//   app.audio.bike     the bike's inputs (bike.js has the interface): update(state), bump(v), crash(), bell(), kickstand();
//                      hookBike below feeds them from the player's bike (batch 4b.2)
//   app.audio.ui(name) a UI sound: open, close, select, toggle, go
//   app.audio.clock    { seconds, weekday }: the audio's clock (from ?d= and ?t=, running in real time)
import * as THREE from 'three/webgpu';
import { loadJson } from '../data/pack.js';
import { STYLE } from '../look/style.js';
import { windNow } from '../look/wind.js';
import { noiseTexture } from '../look/noise.js';
import { grassUniforms } from '../world/grass.js';
import { Probe } from './probe.js';
import { Director, gustAt } from './director.js';
import { AudioEngine } from './engine.js';
import { BikeInput } from './bike.js';
import { SlideInput } from './slide.js';

const EAR = 1.6;                                       // m above the feet

/** Civil date, seconds since local midnight and weekday, in Munich, of a Date. */
export function munichClock(date) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hourCycle: 'h23', weekday: 'short',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(date).map(p => [p.type, p.value]));
  return { date: [parts.year, parts.month, parts.day].join('-'),
    seconds: +parts.hour * 3600 + +parts.minute * 60 + +parts.second, weekday: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday) };
}

export function createAudio(app, { trees, map, when = new Date(), base = 'assets/' }) {
  const { player, camera, avatar } = app;
  const sys = {
    engine: null, director: null, probe: null, ready: false,
    bike: new BikeInput(),
    slide: new SlideInput(),                           // batch 6: the slides (src/player/slide.js writes it)
    clock: munichClock(when),
    last: null,                                        // the last state and frame, for sim.voices()
    cost: { frames: 0, ms: 0, max: 0 },                // main-thread time of the sounds per frame (sim.voices())
    steps: [],
    ui(name, gain = 0.5) { if (sys.engine) sys.engine.play({ sound: `ui.${name}`, bus: 'ui', gain }); },
  };

  // --- footsteps: the avatar says when a foot lands and where
  const before = avatar.onStep;
  avatar.onStep = (side, foot) => {
    before?.(side, foot);
    const p = foot ?? player.body.pos;
    sys.steps.push({ side, x: p.x, y: foot ? Math.min(p.y, player.body.pos.y + 0.3) : p.y, z: p.z });
  };

  // --- landings: the fastest fall seen while in the air (the avatar takes body.landed for itself)
  let falling = 0, wasGrounded = true;
  const _f = new THREE.Vector3(), _u = new THREE.Vector3(), _ear = new THREE.Vector3();

  const update = dt => {
    sys.clock.seconds += dt;
    if (!sys.ready) { sys.steps.length = 0; return; }
    const t0 = performance.now(), body = player.body, free = player.free;
    let landed = 0;
    if (!body.grounded) falling = Math.max(falling, -body.vel.y);
    else if (!wasGrounded) { landed = falling; falling = 0; }
    wasGrounded = body.grounded;
    // the listener stands at the player's head and looks where the camera looks (in free flight: at the camera)
    if (free) _ear.copy(camera.position); else _ear.set(body.pos.x, body.pos.y + EAR, body.pos.z);
    camera.getWorldDirection(_f);
    _u.set(0, 1, 0).applyQuaternion(camera.quaternion);
    sys.engine.listen(_ear, _f, _u);
    const wind = STYLE.autumn || STYLE.maket ? windNow() : null;
    const shaderTime = app.renderer?._nodes?.nodeFrame?.time ?? performance.now() / 1000;
    if (sys.bikeState && !sys.faking) sys.bike.update(sys.bikeState());   // the real bike, unless sim.fakeRide plays
    const state = {
      t: sys.engine.now,
      ear: { x: _ear.x, y: _ear.y, z: _ear.z },
      player: free ? null : { x: body.pos.x, y: body.pos.y, z: body.pos.z, speed: body.speed, grounded: body.grounded, running: player.input.run },
      steps: free ? [] : sys.steps.splice(0),
      landed: free ? 0 : landed,
      clock: sys.clock,
      lecture: !!player.lecture?.inside,
      platform: !free && !!player.station?.underground(),
      gust: gustAt(noiseTexture.image.data, _ear.x, _ear.z, shaderTime, wind),
      windStrength: (wind?.strength ?? 1) * grassUniforms.wind.value,
      bike: { state: sys.bike.state, events: sys.bike.take() },
      slide: { state: sys.slide.state, events: sys.slide.take() },
    };
    sys.steps.length = 0;
    const frame = sys.director.update(dt, state);
    sys.engine.frame(frame);
    sys.last = { state, frame };
    const ms = performance.now() - t0, c = sys.cost;
    c.frames++; c.ms += ms; c.max = Math.max(c.max, ms);
  };

  // run after everything else of the frame (the bike moves in player.update)
  const appUpdate = app.update;
  app.update = dt => { appUpdate(dt); update(dt); };

  // the first click or key unlocks the audio and starts loading the beds. Listened for at once, so that a click while
  // sounds.json is still on its way counts; the context is resumed in the gesture itself when it exists (Safari wants
  // that), else as soon as it does. The listeners stay until the context runs.
  let gestured;
  const gesture = new Promise(res => { gestured = res; });
  sys.unlock = () => {
    gestured();
    const ctx = sys.engine?.ctx;
    if (!ctx || ctx.state === 'closed') return Promise.resolve(ctx?.state ?? 'none');
    return ctx.resume().then(() => {
      if (ctx.state === 'running') { removeEventListener('pointerdown', sys.unlock, true); removeEventListener('keydown', sys.unlock, true); }
      return ctx.state;
    });
  };
  addEventListener('pointerdown', sys.unlock, true); addEventListener('keydown', sys.unlock, true);
  sys.gesture = gesture;

  sys.loaded = loadJson(base + 'sounds.json').then(manifest => {
    const engine = sys.engine = new AudioEngine(manifest, { base: base + 'sounds/' });
    sys.probe = new Probe({ world: app.world, trees, map });
    sys.director = new Director({ manifest, probe: sys.probe });
    sys.manifest = manifest;
    // the beds load after the first gesture; a gesture that came before the context existed resumes it now
    engine.stage(gesture);
    gesture.then(() => { if (!document.hidden) sys.unlock(); });
    document.addEventListener('visibilitychange', () => {
      if (engine.ctx.state === 'closed') return;
      if (document.hidden) engine.ctx.suspend(); else gesture.then(() => engine.ctx.resume());
    });
    // the settings: volumes and mute
    const settings = app.ui?.settings;
    const apply = () => engine.volumes(settings?.get('volume') ?? undefined, settings?.get('muted') ?? false);
    apply();
    settings?.on(k => { if (k === 'volume' || k === 'muted') apply(); });
    // the full map open: the 3D frames stop, the ambience goes down
    let paused = false;
    setInterval(() => { if (!!app.paused !== paused) { paused = !!app.paused; engine.ducked(paused); } }, 200);
    sys.ready = true;
    return sys;
  }).catch(err => { console.warn('Sounds are off:', err.message); return null; });

  hookUI(app, sys);
  hookBike(app, sys);
  return sys;
}

/** UI sounds: panels opening and closing, buttons and checkboxes in them, teleports. */
function hookUI(app, sys) {
  const ui = app.ui;
  if (ui) {
    const change = ui.panels.onChange;
    let open = 0;
    ui.panels.onChange = stack => {
      change(stack);
      if (stack.length !== open) sys.ui(stack.length > open ? 'open' : 'close');
      open = stack.length;
    };
  }
  addEventListener('change', e => { if (e.target.matches?.('.overlay input[type=checkbox]')) sys.ui('toggle', 0.4); });
  addEventListener('click', e => { if (e.target.closest?.('.overlay button:not(.close)')) sys.ui('select', 0.4); }, true);
  app.player.onPlace(({ why }) => { if (why === 'place' || why === 'unstuck') sys.ui('go', 0.5); });
}

/** The bike (batch 4b.2): its state each frame (read in update) and its events. Riding means on it and moving under
 *  the rider's control; getting on and off rings the kickstand. */
function hookBike(app, sys) {
  const player = app.player, bike = player?.bike;
  if (!bike?.on) return;
  bike.on('bell', () => sys.bike.bell());
  bike.on('crash', () => sys.bike.crash());
  bike.on('land', ({ speed }) => sys.bike.bump(speed));
  player.onRide(() => sys.bike.kickstand());
  sys.bikeState = () => ({
    riding: player.state === 'ride' || player.state === 'dismount', speed: bike.speed, pedalling: bike.pedalling,
    crank: bike.crank, cover: bike.cover, braking: bike.braking ? 1 : 0, airborne: !bike.grounded,
  });
}
