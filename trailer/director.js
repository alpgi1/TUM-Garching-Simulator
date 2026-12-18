// Off-line camera unit. Delegate simulation, the door rig, train and safety checks
// to the existing directors. Install the lens only for the duration of a frame.
import * as T from 'three/webgpu';
import { director as prior } from '../tools/ontime/director.js';
import { director as gameplay } from '../tools/film/director.js';
import { stationFrame, floorY } from '../src/world/platform.js';
import { NF, FLOOR } from '../src/world/magistrale.js';
import { computerPlace } from '../src/autumn/rechnerDesks.js';
const v = (...xyz) => new T.Vector3(...xyz);
const local = (frame, y0) => (u, h, w) => {
  const [x, z] = frame.w(u, w);
  return v(x, y0 + h, z);
};
const M = local(stationFrame, floorY),
  F = local(NF, FLOOR);
const ease = (x) => T.MathUtils.smoothstep(x, 0, 1);

export async function director(sim, id) {
  const a = sim.app,
    { player: p, camera: c } = a;
  const frame = (eye, aim, fov, roll = 0) => {
    c.position.copy(eye);
    c.lookAt(aim);
    c.rotateZ(roll);
    c.fov = fov;
    c.updateProjectionMatrix();
  };
  if (id === 'descent') return gameplay(sim, 'slide');
  if (id === 'air') {
    const take = await gameplay(sim, 'swing');
    return { clear: () => take.clear(), capture: (n) => take.capture(n < 87 ? n : 87 + ((n - 87) * 51) / 82) };
  }
  let lens,
    take,
    idx = (n) => n;
  const clean = [];
  if (
    ['laces', 'float', 'bag', 'gaze', 'reverse', 'board', 'tile', 'face', 'hero', 'lamps', 'tunnel'].includes(id)
  ) {
    const kind =
      { board: 'display', face: 'portrait', hero: 'wait', lamps: 'beam', tunnel: 'approach' }[id] || 'wait';
    take = await prior(sim, kind);
    // The original platform doubles for a stop south of Garching.
    const map = a.scene.getObjectByName('U6 • Garching-Forschungszentrum').getObjectByName('Printed panels')
      .material.map;
    const ctx = map.image.getContext('2d'),
      old = ctx.getImageData(0, 0, 2048, 1024);
    for (let i = 0; i < 8; i++) {
      const x = 6 + (i % 4) * 512,
        y = 6 + Math.floor(i / 4) * 256;
      ctx.drawImage(map.image, x, y + 202, 500, 6, x, y + 213, 500, 16);
    }
    for (const [i, color, line, sub] of [
      [9, '#182431', 'Studentenstadt', 'U6    München'],
      [11, '#161e29', 'U6  Garching', 'Forschungszentrum'],
      [12, '#172431', '↑   Ausgang', 'Studentenstadt'],
    ]) {
      const x = 6 + (i % 4) * 512,
        y = 6 + Math.floor(i / 4) * 256;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 500, 244);
      ctx.fillStyle = i === 11 ? '#ffae46' : '#e9e9dc';
      ctx.font = 'bold 61px Arial';
      ctx.fillText(line, x + 23, y + 104, 449);
      ctx.font = 'bold 38px Arial';
      ctx.fillText(sub, x + 23, y + 175, 447);
    }
    map.needsUpdate = true;
    clean.push(() => {
      ctx.putImageData(old, 0, 0);
      map.needsUpdate = true;
    });
    idx = (n) => (id === 'lamps' ? n : id === 'tunnel' ? 3 + 0.6 * n : n * 0.83);
    lens = (n) => {
      const k = n / 23,
        g = p.avatar.group;
      const high = ease((k - 0.1) / 0.9);
      if (id === 'float') g.position.y += 0.42 * high ** 2 + 1.2 * k ** 12;
      if (id === 'laces' || id === 'float')
        frame(
          M(1.53 - 0.27 * k, 0.147, 16.8 + 0.5 * k),
          M(2.51, 0.166 + (id === 'float' ? 0.24 * high ** 2 : 0), 17.36),
          29 - 5 * k,
          -0.02 + 0.018 * k,
        );
      if (id === 'bag')
        frame(M(2.14 + 0.43 * k, 1.02, 16.01 + 0.26 * k), M(2.42, 1.235, 17.31), 32 - 6 * k, 0.034 - 0.033 * k);
      if (id === 'tile')
        frame(M(1.92 - 0.56 * k, 0.115, 15.28 + 0.87 * k), M(2.66, 0.008, 17.34), 23 - 8 * k, 0.035);
      if (id === 'reverse')
        frame(M(2.07 - 0.24 * k, 1.68, 16.56 - 0.44 * k), M(3.21, 1.79, 19.11), 48 - 6 * k, 0.013);
      if (id === 'gaze') {
        const up = ease((n - 8) / 22);
        const neck = p.avatar.spine.neck;
        const head = p.avatar.spine.head;
        const q0 = neck.quaternion.clone(),
          q1 = head.quaternion.clone();
        neck.rotateX(-0.21 * up);
        head.rotateX(-0.25 * up);
        frame(
          M(1.47 + 0.3 * k, 1.39 - 0.09 * k, 18.64),
          M(2.53, 1.58 + 0.077 * up, 17.43),
          35 - 4 * k,
          -0.013 + 0.01 * k,
        );
        return () => {
          neck.quaternion.copy(q0);
          head.quaternion.copy(q1);
        };
      }
      if (id === 'board') frame(M(1.25, 2.84, 12.5), M(1.32, 3.06, 15.95), 23);
    };
  } else if (id === 'approachLab') {
    take = await gameplay(sim, 'door');
    const far = c.far;
    clean.push(() => {
      c.far = far;
      c.updateProjectionMatrix();
    });
    idx = (n) => (n * 27) / 51;
    const yaw = ((NF.deg + 9) * Math.PI) / 180;
    lens = (n) => {
      const k = n / 51;
      const home = F(30.62 + 0.39 * k, 0, -7.62 - 2.68 * k);
      p.avatar.group.visible = true;
      // Use the student's actual walk clip at a steady stride during this dolly.
      p.avatar.update(1 / 24, { shown: home, pos: home, speed: 1.26, grounded: true, turn: 0, yaw }, a.world);
      c.far = 29;
      frame(
        F(31.45 + 0.4 * k, 1.47 + 0.23 * k, -5.4 - 3.14 * k),
        F(31.9, 1.87 - 0.17 * k, -12.18),
        49 - 9 * k,
        0.014 - 0.025 * k,
      );
    };
  } else if (id === 'vigil') {
    take = await gameplay(sim, 'lab');
    const far = c.far;
    clean.push(() => {
      c.far = far;
      c.updateProjectionMatrix();
    });
    idx = (n) => (47 * Math.min(n, 80)) / 80;
    const room = a.scene.getObjectByName('MI • Rechnerhalle');
    room.traverse((o) => {
      if (o.material?.userData?.seatedOrStanding || o.name === 'Printed panels') {
        const visible = o.visible;
        o.visible = false;
        clean.push(() => (o.visible = visible));
      }
    });
    const glow = new T.PointLight(0x8ad9ff, 0.75, 1.3);
    glow.position.copy(F(34.44, 1.04, computerPlace.v));
    a.scene.add(glow);
    clean.push(() => a.scene.remove(glow));
    lens = (n) => {
      const k = Math.min(1, n / 80),
        d = ease((k - 0.03) / 1.05),
        tension = Math.max(0, n - 80) / 36;
      const u = 36.96 - 2.04 * d;
      const eye = F(u, 1.52 - 0.27 * d, -14.32 - 3.05 * d);
      c.far = 34;
      frame(
        eye,
        F(34.231, 0.884 + 0.2 * (1 - d), computerPlace.v),
        59 - 39 * k - 3.6 * tension,
        -0.015 * (1 - k) - 0.016 * tension,
      );
    };
  } else if (id === 'wing' || id === 'blast') {
    take = await gameplay(sim, 'swing');
    idx = (n) => (id === 'blast' ? 31 + n * 1.83 : 52 + n);
    lens = (n) => {
      const k = n / (id === 'blast' ? 14 : 34);
      const center = p.body.shown.clone().add(v(0, 1, 0));
      const eye =
        id === 'blast'
          ? v(2.2 + 3 * k, -0.47 - 0.2 * k, -1 - 2 * k)
          : v(2.34 + 0.79 * k, 0.11 + 0.85 * k, 1.51 - 3.6 * k);
      const dist = eye.length();
      if (a.world.raycast(center, eye.clone().normalize(), dist)) throw new Error('Blocked lateral take at ' + n);
      frame(
        eye.add(center),
        center.clone().add(v(0, 0.26, 0.45 - 0.25 * k)),
        id === 'blast' ? 51 + 9 * k : 51 - 7 * k,
        0.064 - 0.13 * k,
      );
    };
  } else if (id === 'stationExit' || id === 'facade' || id === 'plaza') {
    take = await prior(sim, 'reveal');
    idx = (n) => n;
    lens = (n) => {
      const k = n / 21;
      const [eye, target] = {
        stationExit: [v(264 - 3.8 * k, 7.8 + 0.8 * k, -271 + 2.2 * k), v(261.8, 7.9, -249)],
        facade: [F(122 - 8 * k, 18 + 6 * k, 10 - 9 * k), F(73, 7, -3)],
        plaza: [v(118 - 6 * k, 8.19 + 0.5 * k, 61 + 3 * k), v(90, 10, 69)],
      }[id];
      frame(eye, target, 58 - 5 * k, -0.021 + 0.029 * k);
    };
  } else if (id === 'empty') {
    take = await prior(sim, 'silence');
    lens = () => {
      c.fov = 76;
      c.updateProjectionMatrix();
    };
    idx = () => 30.5;
  } else return prior(sim, id);
  const render = a.render;
  return {
    clear() {
      for (const f of clean) f();
      take.clear();
    },
    capture(n) {
      a.render = function () {
        const restore = lens(n);
        try {
          return render.call(a);
        } finally {
          restore?.();
        }
      };
      try {
        return take.capture(idx(n));
      } finally {
        a.render = render;
      }
    },
  };
}
