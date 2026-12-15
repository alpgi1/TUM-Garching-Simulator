// debug.js: handles on window.sim for checking the world by hand or from an agent.
//
//   sim.play('mw', { yaw })         put the player at the free spot nearest to a place id or [x, z], camera behind
//   sim.drive(seconds, { x, y, run }, { jump })   hold the controls for a while in simulated time (no rendering)
//   sim.go('mw')                    fly the free camera to a place id (from the manifest), or sim.go([x, z]) / sim.go([x, y, z])
//   sim.go('u6-a', { h: 60 })       ...at 60 m above the ground; { fov } sets the vertical field of view (default 62)
//   sim.look(yaw, pitch)            degrees; yaw 0 = north, 90 = east
//   sim.where()                     position, yaw, pitch, lat/lon-free world coordinates
//   sim.snap('name')                render one frame and save it to .snaps/name.png (dev server only)
//   sim.step(n)                     advance the simulation n fixed steps without rendering
//   await sim.bench(frames)         GPU ms per frame (timestamp queries; needs ?debug), submit-to-done ms, draw calls
//   sim.fps(seconds)                real frame rate through requestAnimationFrame
//
// The bike (src/player/index.js, src/world/bike.js):
//   sim.bike('mw' | [x, z], { yaw })   stand the bike at the spot nearest to it (on its kickstand); no target: where it is
//   sim.mount()                     get on at once, wherever the bike is
//   sim.ride(seconds, { push, steer, run }, { hop })   ride for a while in simulated time: push 1 pedal, -1 brake;
//                                   steer -1 left .. 1 right (gets on first if walking)
//   sim.interact()                  as E: get on, get off or call the bike; returns what it did
//   sim.bell()                      as Q
//   sim.freeze(true)                the world stands still (the frames are still drawn, so the screen settles)
//   sim.bikeView(dist, yaw, h)      the free camera at dist metres from the bike, looking at it (yaw: compass, degrees)
//
// The map and the rest of the UI (src/ui):
//   sim.map(open = true)            open or close the full map; returns its view
//   sim.mapView(cx, cz, ppm)        move the full map's view (centre in world metres, pixels per metre)
//   sim.search('mensa')             open the map and type into its search
//   sim.choose('mensa')             choose a place on the open map: its outline, door pin and "Go here" card
//   sim.teleport('mensa' | [x, z])  go to a place's door spot, or to a spot, as the map does
//   sim.unstuck()                   as holding R for a second
//   sim.card('mensa')               show a place's card (no id: the place the player is in; false: hide it); it stays
//   sim.north(true)                 the minimap north up (false: heading up)
//   sim.hold(0.6)                   show the unstuck ring at 60 % (null: back to the R key)
//   sim.credits()                   open the credits
//   sim.link()                      the share link for where the player is
//   sim.minimap(n)                  draw the minimap n times while walking and turning: CPU ms per draw
//
// The slides in the MI building's Magistrale (batch 6, src/player/slide.js; u, v: the hall's frame, src/world/magistrale.js):
//   sim.hall(u, v, { level, yaw, pitch })   put the player in the hall: level 0 the floor, 1..3 the galleries and bridges
//   sim.mat(true)                   give the player a mat (false: take it away)
//   sim.slide(i, { at, view, controls, hard })   get into slide i (0 west, 1 east) and ride for `at` seconds of simulated
//                                   time (at < 0: sit ready at the top); controls { back, brake, lean } held all the way;
//                                   view 'chase' | 'inside'. Returns the ride's state; sim.freeze() then keeps the frame
//   sim.slideView(mode)             'chase' or 'inside'
//   sim.records(clear)              the local records (clear: forget them)
//
// The sounds: sim.sound, sim.voices, sim.fakeRide, sim.clock, sim.unlock (src/audio/debug.js).
import { FOV } from './player/camera.js';
import { NF, LEVELS, FLOOR, SLIDES, platformSpot } from './world/magistrale.js';
import { installSoundDebug } from './audio/debug.js';

export function installDebug(app) {
  const { renderer, camera } = app;
  // One whole frame by hand, as the animation loop would do it. The render pipeline's passes redraw only when the
  // frame id moves on, so plain repeated renders would measure (and settle) nothing. Works while the page is hidden.
  const frame = () => {
    const nf = renderer._nodes.nodeFrame;
    if (renderer.info.autoReset) renderer.info.reset();
    nf.update();
    renderer.info.frame = nf.frameId;
    app.render();
  };
  const paused = async fn => {
    const loop = renderer.getAnimationLoop();
    renderer.setAnimationLoop(null);
    try { return await fn(); } finally { renderer.setAnimationLoop(loop); }
  };
  const DEG = Math.PI / 180;
  const spot = target => {
    if (typeof target !== 'string') return target.length === 2 ? [target[0], undefined, target[1]] : target;
    const p = app.places.find(pl => pl.id === target);
    if (!p) throw new Error(`unknown place ${target}; try ${app.places.map(pl => pl.id).join(', ')}`);
    return [p.x, undefined, p.z];
  };
  const sim = {
    app,
    go(target, { h = 1.7, yaw, pitch, fov = FOV } = {}) {
      const [x, y, z] = spot(target);
      app.player.flight.fov = fov;
      app.player.fly(x, y ?? app.terrain.heightAt(x, z) + h, z, yaw === undefined ? undefined : yaw * DEG, yaw === undefined ? undefined : (pitch ?? 0) * DEG);
      return sim.where();
    },
    play(target = app.manifest.spawn.place, { yaw, pitch } = {}) {
      const [x, , z] = spot(target);
      app.player.place(x, z, yaw === undefined ? undefined : yaw * DEG, pitch === undefined ? undefined : pitch * DEG);
      return sim.where();
    },
    drive(seconds, move = { y: 1 }, { jump = false, fps = 60 } = {}) {
      const { input } = app.player;
      input.override = move;
      if (jump) input.press('jump');
      for (let i = 0; i < Math.round(seconds * fps); i++) app.update(1 / fps);
      input.override = null;
      return sim.where();
    },
    look(yaw, pitch = 0) {
      const v = app.player.view;
      if (app.player.free) v.set(yaw * DEG, pitch * DEG); else { v.yaw = yaw * DEG; v.pitch = pitch * DEG; v.idle = 0; }
      return sim.where();
    },
    where() {
      const { free, view, body } = app.player, p = free ? camera.position : body.pos;
      return { x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), ground: +app.terrain.surfaceAt(p.x, p.z).toFixed(2),
        yaw: +(view.yaw / DEG).toFixed(1), pitch: +(view.pitch / DEG).toFixed(1),
        ...(!free && { facing: +(body.yaw / DEG).toFixed(1), speed: +body.speed.toFixed(2), grounded: body.grounded, camera: +view.dist.toFixed(2), state: app.player.state }) };
    },
    bike(target, { yaw } = {}) {
      const b = app.player.bike;
      if (target !== undefined) {
        const [x, , z] = spot(target);
        app.player.parkBike(x, z, yaw === undefined ? b.yaw : yaw * DEG);
      }
      return { x: +b.pos.x.toFixed(2), y: +b.pos.y.toFixed(2), z: +b.pos.z.toFixed(2), yaw: +(b.yaw / DEG).toFixed(1), speed: +b.speed.toFixed(2),
        steer: +(b.steer / DEG).toFixed(1), lean: +(b.lean / DEG).toFixed(1), cover: b.cover, state: app.player.state };
    },
    mount() { app.player.mount(); return sim.bike(); },
    ride(seconds, { push = 1, steer = 0, run = false } = {}, { hop = false, fps = 60 } = {}) {
      const { input } = app.player;
      if (app.player.state === 'walk') app.player.mount();
      input.override = { x: steer, y: push, run };
      if (hop) input.press('jump');
      for (let i = 0; i < Math.round(seconds * fps); i++) app.update(1 / fps);
      input.override = null;
      return sim.bike();
    },
    interact() { return app.player.interact(); },
    bell() { app.player.bike.emit('bell'); return true; },
    freeze(on = true) { app.frozen = on; return on; },
    bikeView(dist = 3, yaw = 90, h = 1.0, pitch = -6, fov = 50) {
      const b = app.player.bike.pos, a = yaw * DEG;
      return sim.go([b.x - Math.sin(a) * dist, b.y + h, b.z + Math.cos(a) * dist], { yaw, pitch, fov });
    },
    step(n = 1) { for (let i = 0; i < n; i++) app.update(1 / 60); return sim.where(); },
    async snap(name = `snap-${Date.now()}`) {
      // let the temporal passes (TRAA, GTAO) settle, then draw and read in one task: a WebGPU canvas can only be read
      // in the task that drew it
      const blob = await paused(async () => {
        for (let i = 0; i < 24; i++) frame();
        await renderer.backend.device?.queue.onSubmittedWorkDone();
        return new Promise(r => { frame(); renderer.domElement.toBlob(r, 'image/png'); });
      });
      const res = await fetch(`/__snap?name=${encodeURIComponent(name)}`, { method: 'POST', body: blob });
      return res.ok ? (await res.json()).saved : `snap failed: ${res.status}`;
    },
    /**
     * Cost of one frame, frames driven by hand (so it also works with the page hidden). gpuMs: GPU time from timestamp
     * queries (needs ?debug and WebGPU); wallMs: from submit until the GPU is done, which includes CPU work.
     */
    async bench(frames = 60) {
      const ts = renderer.backend.trackTimestamp === true, device = renderer.backend.device;
      const gpu = [], wall = [];
      let calls = 0, triangles = 0;
      await paused(async () => {
        for (let i = 0; i < frames + 8; i++) {
          const t0 = performance.now();
          frame();
          calls = renderer.info.render.drawCalls; triangles = renderer.info.render.triangles; // per frame (render.calls is a running total)
          if (device) await device.queue.onSubmittedWorkDone();
          const t1 = performance.now();
          if (i >= 8) wall.push(t1 - t0);
          if (ts) { const d = await renderer.resolveTimestampsAsync('render'); if (i >= 8 && d > 0) gpu.push(d); }
        }
      });
      const stat = a => {
        a = a.filter(Number.isFinite).sort((x, y) => x - y);
        if (!a.length) return null;
        const avg = a.reduce((x, y) => x + y, 0) / a.length;
        return { avg: +avg.toFixed(2), p50: +a[a.length >> 1].toFixed(2), p95: +a[Math.floor(a.length * 0.95)].toFixed(2) };
      };
      return {
        backend: renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl2', gpuMs: stat(gpu), wallMs: stat(wall), calls, triangles,
        size: `${renderer.domElement.width}x${renderer.domElement.height}`, pixelRatio: renderer.getPixelRatio(),
      };
    },
    map(open = true) {
      const f = app.ui.fullmap;
      if (open) f.open(); else app.ui.panels.closeAll();
      return { open: f.isOpen, cx: +f.cx.toFixed(1), cz: +f.cz.toFixed(1), ppm: +f.ppm.toFixed(2) };
    },
    mapView(cx, cz, ppm) { const f = app.ui.fullmap; f.open(); f.look(cx, cz, ppm); return sim.map(true); },
    search(text) {
      const f = app.ui.fullmap;
      f.open();
      f.search.value = text;
      f.search.dispatchEvent(new Event('input'));
      return f.results.map(p => p.id);
    },
    choose(id) { const f = app.ui.fullmap; f.open(); f.choose(app.ui.byId(id)); return f.target && { x: f.target.x, z: f.target.z, place: id }; },
    teleport(target) {
      app.ui.panels.closeAll();
      if (typeof target === 'string') app.ui.goPlace(target); else app.ui.go({ x: target[0], z: target[1] });
      return sim.where();
    },
    unstuck() { const s = app.ui.unstuck(); return { from: s.from, ...sim.where() }; },
    card(id) {
      if (id === false) { app.ui.cards.hide(); return null; }
      const p = id ? app.ui.byId(id) : app.ui.place;
      if (p) app.ui.cards.arrive(p, { stay: true });
      return p?.id ?? null;
    },
    north(on = true) { app.ui.settings.set('north', on); return on; },
    hold(f = 0.6) { app.ui.holdShown = f; app.ui.update(0); return f; },
    credits() { app.ui.credits.open(); return true; },
    link() { return app.ui.link(); },
    minimap(n = 120) {
      const m = app.ui.minimap, b = app.player.body.pos, yaw0 = app.player.view.yaw, north = app.ui.settings.get('north');
      const name = app.ui.place?.name ?? null, ms = [];
      for (let i = 0; i < n; i++) {
        const yaw = yaw0 + i * DEG, at = { x: b.x + Math.sin(yaw) * i * 0.1, z: b.z - Math.cos(yaw) * i * 0.1, yaw };
        const t0 = performance.now();
        m.draw(at, north ? 0 : -yaw, 176 / m.span, name);
        ms.push(performance.now() - t0);
      }
      m.last = null;
      const s = [...ms].sort((x, y) => x - y), avg = ms.reduce((x, y) => x + y, 0) / n;
      return { n, first: +ms[0].toFixed(2), avg: +avg.toFixed(2), p50: +s[n >> 1].toFixed(2), p95: +s[Math.floor(n * 0.95)].toFixed(2),
        live: { redraws: m.redraws.n, avg: +(m.redraws.ms / Math.max(1, m.redraws.n)).toFixed(2) }, dpr: devicePixelRatio, tilesMB: +app.ui.tiles.megabytes.toFixed(1) };
    },
    // ---------------------------------------------------------------- the slides (batch 6)
    hall(u, v, { level = 0, yaw = 0, pitch } = {}) {
      const [x, z] = NF.w(u, v), y = app.world.support(x, z, (level ? LEVELS[level - 1] : FLOOR) + 0.3);
      app.player.put({ x, y, z }, yaw * DEG, pitch === undefined ? undefined : pitch * DEG);
      return sim.where();
    },
    mat(on = true) { const s = app.player.slide; if (!s) return null; s.carrying = on; return on; },
    slide(i = 0, { at = 0, view, controls = {}, hard = false, fps = 120 } = {}) {
      const s = app.player.slide;
      if (!s) return null;
      if (view) s.mode = view;
      const p = platformSpot(i);
      app.player.put({ x: p.x, y: p.y, z: p.z }, p.yaw, -0.2);
      s.carrying = true;
      s.start(i);
      const { input } = app.player;
      for (let k = 0; k < 2 * fps; k++) { app.update(1 / fps); if (s.state === 'ready') break; }
      if (at >= 0) {
        input.override = { x: 0, y: 1, run: hard };
        app.update(1 / fps);
        input.override = { x: controls.lean ?? 0, y: controls.brake ? -1 : controls.back ? 1 : 0 };
        for (let k = 0; k < Math.round(at * fps) && s.active; k++) app.update(1 / fps);
        input.override = null;
      }
      return sim.slideState();
    },
    slideView(mode = 'chase') { if (app.player.slide) app.player.slide.mode = mode; return mode; },
    slideState() {
      const s = app.player.slide;
      if (!s) return null;
      const r = s.ride;
      return { ...sim.where(), state: s.state, slide: SLIDES[s.i].id, phase: r.phase, t: +r.t.toFixed(2), s: +r.s.toFixed(2), v: +r.v.toFixed(2),
        roll: +(r.roll / DEG).toFixed(1), g: +r.g.toFixed(2), time: r.time == null ? null : +r.time.toFixed(3), mode: s.mode, carrying: s.carrying, stack: s.stack };
    },
    records(clear = false) { const r = app.player.slide?.ui?.records; if (!r) return null; if (clear) r.clear(); return r.data; },
    fps(seconds = 3) {
      return new Promise(resolve => {
        let n = 0; const t0 = performance.now();
        const tick = () => { n++; if (performance.now() - t0 < seconds * 1000) requestAnimationFrame(tick); else resolve(+(n / ((performance.now() - t0) / 1000)).toFixed(1)); };
        requestAnimationFrame(tick);
      });
    },
  };
  installSoundDebug(sim, app);
  window.sim = sim;
  return sim;
}
