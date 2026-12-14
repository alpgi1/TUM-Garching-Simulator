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
// With ?swing (src/player/swing.js):
//   sim.swing({ yaw, pitch, hold, move, jump, after, release })   aim (degrees, optional), shoot a web, hold it for `hold`
//                                   seconds with the keys in `move`, then let go (jumping off if asked) and fly on for
//                                   `after` seconds; release: false keeps holding it (the next call goes on swinging)
//   sim.aim()                       where a web would stick now, or null
//   sim.freeze(on)                  hold the simulation still while frames go on being drawn (for screenshots)
import { FOV } from './player/camera.js';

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
    drive(seconds, move = { y: 1 }, { jump = false, fps = 60, web = false } = {}) {
      const { input } = app.player;
      input.override = { ...move, web };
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
        ...(!free && { facing: +(body.yaw / DEG).toFixed(1), speed: +body.speed.toFixed(2), grounded: body.grounded, camera: +view.dist.toFixed(2) }) };
    },
    step(n = 1) { for (let i = 0; i < n; i++) app.update(1 / 60); return sim.where(); },
    swing({ yaw, pitch = 10, hold = 1.5, move = { y: 1 }, jump = false, after = 0, release = true } = {}) {
      const { player } = app;
      if (!player.web) throw new Error('no web: open the page with ?swing');
      if (yaw !== undefined) sim.look(yaw, pitch);
      sim.drive(hold, move, { web: true });
      if (release) {
        if (jump) app.player.input.press('jump'); else sim.drive(1 / 60, move);       // let go: one frame without the web
        if (jump) sim.drive(1 / 60, move, { web: true });                            // jump off while still holding
        sim.drive(after, move);
        player.input.override = null;
      } else player.input.override = { ...move, web: true };                         // still held until the next call
      const w = player.web;
      return { ...sim.where(), web: { on: w.on, kind: w.kind, anchor: w.anchor.toArray().map(v => +v.toFixed(2)), len: +w.len.toFixed(2), ended: w.ended, flying: player.body.flying } };
    },
    aim() {
      const { player } = app;
      if (!player.web) return null;
      const a = player.web.find(camera.position, new camera.position.constructor(0, 0, -1).applyQuaternion(camera.quaternion), player.body);
      return a && { kind: a.kind, point: a.point.toArray().map(v => +v.toFixed(2)), dist: +a.dist.toFixed(1), assisted: a.assisted };
    },
    freeze(on = true) { app.frozen = on; return on; },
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
    fps(seconds = 3) {
      return new Promise(resolve => {
        let n = 0; const t0 = performance.now();
        const tick = () => { n++; if (performance.now() - t0 < seconds * 1000) requestAnimationFrame(tick); else resolve(+(n / ((performance.now() - t0) / 1000)).toFixed(1)); };
        requestAnimationFrame(tick);
      });
    },
  };
  window.sim = sim;
  return sim;
}
