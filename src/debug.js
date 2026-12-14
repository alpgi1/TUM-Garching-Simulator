// debug.js: handles on window.sim for checking the world by hand or from an agent.
//
//   sim.go('mw')                    teleport to a place id (from the manifest), or sim.go([x, z]) / sim.go([x, y, z])
//   sim.go('u6-a', { h: 60 })       ...at 60 m above the ground
//   sim.look(yaw, pitch)            degrees; yaw 0 = north, 90 = east
//   sim.where()                     position, yaw, pitch, lat/lon-free world coordinates
//   sim.snap('name')                render one frame and save it to .snaps/name.png (dev server only)
//   sim.step(n)                     advance the simulation n fixed steps without rendering
//   sim.bench(frames)               GPU-synchronised render time, draw calls, triangles
//   sim.fps(seconds)                real frame rate through requestAnimationFrame
export function installDebug(app) {
  const { renderer, camera } = app;
  const sim = {
    app,
    go(target, { h = 1.7, yaw, pitch } = {}) {
      let x, z, y;
      if (typeof target === 'string') {
        const p = app.places.find(pl => pl.id === target);
        if (!p) throw new Error(`unknown place ${target}; try ${app.places.map(pl => pl.id).join(', ')}`);
        [x, z] = [p.x, p.z];
      } else [x, y, z] = target.length === 2 ? [target[0], undefined, target[1]] : target;
      app.player.teleport(x, z, y ?? app.terrain.heightAt(x, z) + h);
      if (yaw !== undefined) sim.look(yaw, pitch ?? 0);
      return sim.where();
    },
    look(yaw, pitch = 0) { app.player.setView(yaw * Math.PI / 180, pitch * Math.PI / 180); return sim.where(); },
    where() {
      const p = camera.position, pl = app.player;
      return { x: +p.x.toFixed(1), y: +p.y.toFixed(1), z: +p.z.toFixed(1), ground: +app.terrain.heightAt(p.x, p.z).toFixed(2),
        yaw: +(pl.yaw * 180 / Math.PI).toFixed(1), pitch: +(pl.pitch * 180 / Math.PI).toFixed(1) };
    },
    step(n = 1) { for (let i = 0; i < n; i++) app.update(1 / 60); return sim.where(); },
    async snap(name = `snap-${Date.now()}`) {
      app.render();
      const blob = await new Promise(r => renderer.domElement.toBlob(r, 'image/png'));
      const res = await fetch(`/__snap?name=${encodeURIComponent(name)}`, { method: 'POST', body: blob });
      return res.ok ? (await res.json()).saved : `snap failed: ${res.status}`;
    },
    bench(frames = 120) {
      const gl = renderer.getContext(), px = new Uint8Array(4);
      const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      for (let i = 0; i < 10; i++) app.render();
      sync();
      const times = [];
      for (let i = 0; i < frames; i++) {
        const t0 = performance.now();
        app.render(); sync();
        times.push(performance.now() - t0);
      }
      times.sort((a, b) => a - b);
      const info = renderer.info;
      const avg = times.reduce((a, b) => a + b, 0) / frames;
      return {
        ms: +avg.toFixed(2), p50: +times[frames >> 1].toFixed(2), p95: +times[Math.floor(frames * 0.95)].toFixed(2),
        fpsEquivalent: +(1000 / avg).toFixed(0), calls: info.render.calls, triangles: info.render.triangles,
        geometries: info.memory.geometries, textures: info.memory.textures,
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
