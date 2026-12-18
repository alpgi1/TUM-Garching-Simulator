// Additional 1080p camera unit. Keep the 44-v2 performance controller unchanged.
import * as T from 'three/webgpu';
import { director as original } from '../film/director.js';
import { stationFrame, floorY, trainAt, carPitch } from '../../src/world/platform.js';
import { theta } from '../../src/world/frames.js';

const v = (x, y, z) => new T.Vector3(x, y, z);
const platform = (u, h, w) => {
  const [x, z] = stationFrame.w(u, w);
  return v(x, floorY + h, z);
};
const lengths = {
  wait: 40,
  display: 20,
  portrait: 30,
  beam: 18,
  approach: 33,
  opening: 37,
  reveal: 36,
  horizon: 42,
  entry: 36,
  counter: 52,
  silence: 62,
};

// The one station in the game doubles for the origin of the journey.
// Redress just the departure board in the insert, then restore its tile.
function northbound(station) {
  const panel = station.getObjectByName('U6 • Garching-Forschungszentrum').getObjectByName('Printed panels');
  const texture = panel.material.map;
  const ctx = texture.image.getContext('2d');
  // 'info' is panel 10 in platformPrint, a 512 by 256 tile with a six-pixel bleed.
  const x = 2 * 512 + 6 + 131, y = 2 * 256 + 6 + 20;
  const original = ctx.getImageData(x, y, 349, 201);
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#203c91';
  ctx.fillRect(0, 0, 349, 201);
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 47px Arial, sans-serif';
  ctx.fillStyle = '#a5e1ff';
  ctx.fillText('U6', 16, 44);
  ctx.fillStyle = '#fff';
  ctx.fillText('Garching-', 102, 44, 230);
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.fillText('Forschungszentrum', 17, 107, 315);
  ctx.font = '26px Arial, sans-serif';
  ctx.fillStyle = '#e4ebfc';
  ctx.fillText('über Fröttmaning', 18, 166);
  ctx.restore();
  texture.needsUpdate = true;
  return () => {
    ctx.putImageData(original, x, y);
    texture.needsUpdate = true;
  };
}

function headlamps(consist) {
  const canvas = document.createElement('canvas');
  canvas.height = canvas.width = 256;
  const ctx = canvas.getContext('2d'),
    glow = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [t, alpha] of [
    [0, 1],
    [0.055, 0.95],
    [0.12, 0.46],
    [0.28, 0.15],
    [0.58, 0.036],
    [1, 0],
  ])
    glow.addColorStop(t, 'rgba(255,239,205,' + alpha + ')');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 256, 256);
  const texture = new T.CanvasTexture(canvas);
  const mat = new T.SpriteMaterial({
    map: texture,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const lights = [];
  for (const sign of [-1, 1]) {
    const lamp = new T.Sprite(mat);
    lamp.scale.set(2.35, 2.4, 1);
    lamp.position.set(sign * 1.157, 0.458, -3 * carPitch - 0.1);
    lamp.layers.set(1);
    consist.add(lamp);
    lights.push(lamp);
  }
  return () => {
    consist.remove(...lights);
    mat.dispose();
    texture.dispose();
  };
}
export async function director(sim, id) {
  // The simulator integrates at 120 Hz, even through the launch speed ramp.
  const reuse = {
    sprint: ['swing', (n) => (n <= 24 ? (n * 28) / 24 : 28 + 1.23 * (n - 24) + 0.02 * (n - 24) ** 2)],
    race: ['bike', (n) => 52 + n * 1.45],
    atrium: ['hall', (n) => 5 + 2.55 * n],
    tube: ['slide', (n) => 0.4 + 1.41 * n],
    abacus: ['door', (n) => (n * 27) / 21],
    desks: ['lab', (n) => (n * 47) / 31],
  };
  if (id in reuse) {
    const [shot, frameOf] = reuse[id],
      take = await original(sim, shot);
    return { clear: () => take.clear(), capture: (n) => take.capture(frameOf(n)) };
  }
  if (!(id in lengths)) throw new Error('Unknown shot ' + id);
  const a = sim.app,
    { player: p, camera: c, renderer: r } = a;
  await r.setAnimationLoop(null);
  p.input.held.clear();
  p.input.override = null;
  p.input.block(false);
  a.ui.panels.closeAll();
  c.near = 0.08;
  const frame = (eye, aim, fov, roll = 0) => {
    c.position.copy(eye);
    c.lookAt(aim);
    c.rotateZ(roll);
    c.fov = fov;
    c.updateProjectionMatrix();
  };
  let elapsed = 0,
    set,
    clear = () => {};
  const step = (t) => {
    while (elapsed < Math.round(120 * t)) {
      a.update(1 / 120);
      elapsed++;
    }
  };
  if (['wait', 'display', 'portrait', 'beam', 'approach', 'opening'].includes(id)) {
    const station = a.scene.getObjectByName('U6 • platform');
    const cars = a.scene.getObjectByName('U6 • six cars');
    const disconnect = headlamps(cars);
    const restoreSign = id === 'display' || id === 'wait' ? northbound(station) : () => {};
    const home = platform(2.51, 0, 17.33);
    p.slide.carrying = false;
    p.put(home, theta + Math.PI - 0.46, 0);
    p.safe.clear();
    const rim = new T.PointLight(0xffcc88, 22, 6);
    rim.position.copy(platform(3.84, 2.47, 18.9));
    rim.layers.set(1);
    station.add(rim);
    clear = () => {
      station.remove(rim);
      disconnect();
      restoreSign();
      station.visible = false;
      c.layers.set(0);
    };
    set = (q, t) => {
      step(t + 0.17);
      station.visible = cars.visible = true;
      c.layers.set(1);
      const clock = {
        wait: 31 + 0.71 * q,
        display: 32.3,
        portrait: 33 + 0.82 * q,
        beam: 34.5 + 1.62 * q,
        approach: 36.1 + 3.8 * q,
        opening: 43.71 + 1.79 * q,
      }[id];
      const state = trainAt(39600 + clock);
      cars.position.z = state.z;
      for (const side of [-1, 1]) cars.getObjectByName('U6 • doors ' + side).position.z = side * 0.693 * state.doors;
      cars.getObjectByName('U6 • door strips').visible = state.doors > 0.04;
      const front = state.z - carPitch * 3;
      const shot = (eye, target, fov, roll) => frame(platform(...eye), platform(...target), fov, roll);
      if (id === 'wait')
        shot(
          [1.13 + 0.59 * q, 0.37 + 0.23 * q, 13.41 + 1.27 * q],
          [2.95, 1.08 + 0.22 * q, 17.92],
          40 - 4 * q,
          -0.017 + 0.019 * q,
        );
      if (id === 'display')
        shot([2.41 - 0.33 * q, 2.35 + 0.19 * q, 13.21 + 0.34 * q], [1.27, 3.04, 15.95], 24 - 2 * q, -0.033 + 0.025 * q);
      if (id === 'portrait')
        shot([1.39 + 0.16 * q, 1.38 + 0.078 * q, 18.03 + 0.34 * q], [2.54, 1.59, 17.49], 36 - 6 * q, 0.013 * (1 - q));
      if (id === 'beam') shot([4.32, 0.42, 14.23 + 1.58 * q], [5.19, 0.82, front], 8.9 + 2.68 * q, -0.017);
      if (id === 'approach')
        shot(
          [3.06 - 0.22 * q, 0.37 + 0.26 * q, 15.4 - 0.81 * q],
          [4.99, 1.08, front + 1.65],
          28 + 32 * q,
          -0.027 + 0.031 * q,
        );
      if (id === 'opening')
        shot([1.02 + 1.93 * q, 1.22 + 0.16 * q, 20.43 + 0.64 * q], [4.76, 1.33, 21.08], 50 + 14 * q, 0);
    };
  }
  if (id === 'reveal' || id === 'horizon') {
    set = (q, t) => {
      let eye, target, fov;
      if (id === 'reveal') {
        eye = v(273 + 14 * q, 34 + 42 * q, -185 + 61 * q);
        target = v(202 - 17 * q, 12 + 6 * q, -256 - 44 * q);
        fov = 59 - 7 * q;
      } else {
        eye = v(47 - 50 * q, 116 + 25 * q, 149 - 76 * q);
        target = v(100 + 34 * q, 8, -153 - 20 * q);
        fov = 56 - 4 * q;
      }
      const d = target.clone().sub(eye);
      sim.go(eye.toArray(), {
        yaw: (Math.atan2(d.x, -d.z) * 180) / Math.PI,
        pitch: (Math.asin(d.y / d.length()) * 180) / Math.PI,
        fov,
      });
      step(t + 0.1);
      frame(eye, target, fov, 0.021 * (1 - q));
    };
  }
  if (['counter', 'entry', 'silence'].includes(id)) {
    const { auditoriumPosition: at, lobby } = await import('../../src/autumn/lectureVisit.js');
    const point = (x, y, z) => at({ x, y, z });
    p.put(lobby, lobby.yaw, 0);
    if (!a.connected.visit()) throw new Error('MW 2001 unavailable');
    let done = false;
    set = (q, t) => {
      step(t + 0.05);
      if (id === 'counter' && t >= 22 / 24 && !done) {
        if (a.connected.submit('return Math.max(0, seats - students);')?.error) throw new Error('Submission failed');
        done = true;
        a.connected.update(0);
      }
      if (id === 'entry')
        frame(
          point(-2.2 + 3.5 * q, 5.75 - 2.23 * q, 1.6 - 7.9 * q),
          point(1.3 + 4.1 * q, 3.6, -12.33),
          54 - 8 * q,
          -0.041 + 0.029 * q,
        );
      if (id === 'counter')
        frame(
          point(4.66 + 0.78 * q, 4.14 - 0.09 * q, -8.78 - 0.64 * q),
          point(5.85, 4.39, -12.61),
          52 - 3 * q,
          0.009 * (1 - q),
        );
      if (id === 'silence')
        frame(point(0.17 - 0.34 * q, 3.81 + 0.54 * q, -9.86 - 0.75 * q), point(0, 4.02, 4.3), 67 + 5 * q);
    };
    clear = () => p.lecture.leave();
  }
  return {
    clear,
    capture(n) {
      set(n / (lengths[id] - 1), n / 24);
      r.info.reset();
      r._nodes.nodeFrame.update();
      r.info.frame = r._nodes.nodeFrame.frameId;
      a.render();
      const canvas = r.domElement;
      if (canvas.width !== 1920 || canvas.height !== 1080)
        throw new Error('Capture size ' + canvas.width + 'x' + canvas.height);
      return [
        [p.body.pos.toArray().map((n) => n.toFixed(1)), r.info.render.drawCalls],
        canvas.toDataURL('image/jpeg', 0.98).split(',')[1],
      ];
    },
  };
}
