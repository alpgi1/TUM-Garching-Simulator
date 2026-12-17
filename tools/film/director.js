// Cinematic camera paths run on the native campus scene. Not loaded by the game.
import * as T from 'three/webgpu';
import { NF, FLOOR } from '../../src/world/magistrale.js';
import { computerPlace } from '../../src/autumn/rechnerDesks.js';
import { createRings } from '../../src/online/rings.js';
import { createPeers, localPose } from '../../src/online/peers.js';

const fps = 24;
const { sin, cos, PI } = Math;
const v = (x, y, z) => new T.Vector3(x, y, z);
const smooth = (a, b, t) => T.MathUtils.smoothstep(t, a, b);
const lerp = (a, b, f) => a + (b - a) * f;
function shoot(c, eye, aim, fov, roll = 0) {
  c.position.copy(eye);
  c.lookAt(aim);
  c.rotateZ(roll);
  c.fov = fov;
  c.updateProjectionMatrix();
}
export async function director(sim, id) {
  const a = sim.app,
    { player: p, camera: c, renderer: r } = a;
  c.near = 0.2;
  let elapsed = 0,
    cleanup = () => {},
    t = 0,
    angle,
    update;
  p.input.block(false);
  await r.setAnimationLoop(null);
  p.input.held.clear();
  p.input.override = null;
  a.ui.panels.closeAll();
  function step(target) {
    for (; elapsed < Math.round(target * 120); elapsed++) {
      update?.(elapsed / 120);
      a.update(1 / 120);
    }
  }
  if (id === 'swing') {
    p.slide.carrying = false;
    p.put(a.world.freeSpot(230, -273.3, 0.33, 1.8), (-99 * PI) / 180, PI / 180);
    p.safe.clear();
    if (!p.canSwing) throw new Error('Cannot swing in ' + p.state);
    p.follow.yaw = (-99 * PI) / 180;
    p.follow.pitch = PI / 180;
    p.input.held.add('ShiftLeft');
    p.input.held.add('KeyW');
    let jump = false;
    update = (time) => {
      if (time >= 0.65) {
        p.input.held.delete('ShiftLeft');
        p.input.held.delete('KeyW');
        if (time < 1.78) p.input.held.add('KeyX');
        else if (!jump) {
          jump = true;
          p.input.press('jump');
          p.input.held.delete('KeyX');
        }
      }
    };
    angle = () => {
      step(Math.min(0.65, t) + Math.max(0, t - 0.65) * 0.4185 - Math.max(0, t - 3.35) * 0.098);
      if (t > 0.85 && t < 3.12 && !p.web.on) throw new Error('Swing anchor missed');
      const f = t / 5,
        pan = smooth(0.08, 0.92, f);
      const pos = p.body.shown,
        u = smooth(0.3, 1.9, t);
      const a0 = -1.1 - 0.68 * pan;
      const radius = 3.15 + 1.01 * u;
      // Follow just outside the canopy as the bag skims past the maple.
      c.near = 0.2 + 2.69 * (smooth(34, 41, t * fps) - smooth(50, 62, t * fps));
      const eye = pos.clone().add(v(radius * cos(a0), 0.55 + 0.84 * pan, radius * sin(a0)));
      shoot(c, eye, pos.clone().add(v(-0.53, 0.91 + 0.18 * u, 0)), 44 + 6 * sin(PI * f), -0.055 * sin(f * PI * 2));
    };
  }
  if (id === 'lab') {
    const point = (u, h, w) => {
      const [x, z] = NF.w(u, w);
      return v(x, FLOOR + h, z);
    };
    const end = point(34.231, 0.884, computerPlace.v);
    angle = () => {
      const f = (t * 24) / 47,
        q = smooth(-0.21, 1, f);
      const eye = point(
        lerp(36.82, 34.92, q),
        lerp(1.76, computerPlace.eye, q),
        lerp(-13.65, computerPlace.v, smooth(-0.19, 0.97, f)),
      );
      const aim = point(32.4, 1.56, -18.68).lerp(end, smooth(-0.06, 0.9, f));
      const delta = aim.clone().sub(eye);
      const fov = lerp(64, 17.8, smooth(0.05, 1, f));
      const yaw = (Math.atan2(delta.x, -delta.z) * 180) / PI;
      const pitch = (Math.asin(delta.y / delta.length()) * 180) / PI;
      sim.go(eye.toArray(), { yaw, pitch, fov });
      step(t + 0.05);
      shoot(c, eye, aim, fov, 0.044 * (1 - q));
    };
  }
  if (id === 'slide') {
    sim.slide(0, { at: 0, view: 'chase' });
    angle = () => {
      p.slide.mode = t > 2.42 && t < 4.05 ? 'inside' : 'chase';
      step(t);
      if (t <= 2.42) {
        c.fov = 52 + (19 * t) / 2.42;
        c.updateProjectionMatrix();
      }
      if (t >= 4.05) {
        a.slides.cut(null);
        const { x, y, z } = p.slide.seat,
          f = smooth(3.75, 5.6, t);
        shoot(
          c,
          v(x + 4.4 - 3.8 * f, y + 1.92 - 0.95 * f, z - 2.42 - 0.8 * f),
          v(x, y + 0.51, z),
          45 + 0.5 * f,
          -0.035 * (1 - f),
        );
      }
    };
  }
  if (id === 'bike') {
    const { loadPack } = await import('../../src/data/pack.js');
    const friends = createPeers(a, await loadPack('./assets/character/student.bin.gz'));
    const rings = createRings(a);
    p.slide.carrying = false;
    if (!rings.stage('bike', 0)) throw new Error('Bike staging failed');
    p.input.held.add('KeyW');
    p.input.held.add('ShiftLeft');
    const yaw = (-171.45 * PI) / 180;
    const fwd = v(sin(yaw), 0, -cos(yaw)),
      right = v(cos(yaw), 0, sin(yaw));
    // Ride up to the last five seconds of the actual course on the controller.
    for (let i = 0; i < 1900; i++) {
      p.update(1 / 60);
      if (p.riding && p.bike.pos.z >= -217.355 - 5.06 * p.bike.speed * fwd.z) break;
    }
    if (!p.riding || p.bike.speed < 4) throw new Error('Bike did not reach sprint speed');
    function pack(time) {
      const base = localPose(p);
      const rider = (id, name, color, across, lead) => {
        const pt = v(base.x, base.y, base.z)
          .addScaledVector(right, across)
          .addScaledVector(fwd, lead + 0.58);
        const y = a.world.support(pt.x, pt.z, pt.y + 0.35);
        return { ...base, id, name, color, emote: '', x: pt.x, y: Math.abs(y - base.y) < 0.22 ? y : base.y, z: pt.z };
      };
      friends.sync([
        rider('a', 'Ember 13', 1, 1.52, 2.34 - 0.72 * time),
        rider('b', 'Isar 24', 4, -1.47, -1.36 + 1.12 * sin(time * 0.78)),
      ]);
      friends.update(1 / 120);
    }
    update = pack;
    for (let i = 0; i < 3; i++) pack(0);
    const paths = a.scene.getObjectByName('Campus • footways');
    const cars = a.scene.getObjectByName('Campus • road traffic');
    cleanup = () => {
      friends.clear();
      rings.clear();
      paths.visible = cars.visible = true;
    };
    angle = () => {
      step(t);
      const { x, y, z } = localPose(p);
      const mark = (along, across, h) =>
        v(x, y + h, z)
          .addScaledVector(right, across)
          .addScaledVector(fwd, along);
      if (t < 2.1) {
        const drift = smooth(-0.3, 2.5, t);
        shoot(
          c,
          mark(-3.82 - drift * 2.1, 0.44 - 1.32 * drift, 0.65 + 1.38 * drift),
          mark(0.7, 0, 1.03),
          54 - 8 * drift,
          0.042 * (1 - drift),
        );
      } else if (t < 4) {
        const drift = smooth(1.7, 4.4, t);
        shoot(
          c,
          mark(4.6 - drift * 2.7, -3.3 - 0.85 * drift, 0.85 + drift * 0.93),
          mark(0.15, 0, 1.04),
          39 + 9 * drift,
          -0.045,
        );
      } else {
        const drift = (t - 4) / 1.5;
        shoot(c, mark(-6.48, 0.35 + 3.24 * drift, 2.7 + 3.55 * drift), mark(1.25, 0, 1.26), 52, -0.048 * drift);
      }
      rings.show('bike', 4);
      paths.visible = cars.visible = false;
      a.scene.traverse((o) => {
        if (o.visible && o.name === 'Campus race • checkpoint') {
          o.children[1].position.x = -2.21;
          o.children[1].scale.setScalar(1.02);
        }
        if (o.name === 'Campus race • direction' || (t >= 2.1 && t < 4 && o.name === 'Online • name'))
          o.visible = false;
      });
    };
  }
  if (!angle) throw new Error('No shot ' + id);
  return {
    clear() {
      p.input.block(false);
      p.input.override = null;
      cleanup();
    },
    capture(n) {
      t = n / fps;
      angle();
      r.info.reset();
      r._nodes.nodeFrame.update();
      r.info.frame = r._nodes.nodeFrame.frameId;
      a.render();
      const pos = p.body.pos
        .toArray()
        .map((q) => q.toFixed(1))
        .join(',');
      return [
        [pos, p.web.on ? 'web' : p.body.flying ? 'fly' : p.state, r.info.render.drawCalls, r.info.render.triangles],
        r.domElement.toDataURL('image/jpeg', 0.964).split(',')[1],
      ];
    },
  };
}
