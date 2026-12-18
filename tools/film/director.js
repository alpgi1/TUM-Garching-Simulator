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
    // Keep steering down the lane while aiming a web at the drum to the right.
    const facing = (167 * PI) / 180,
      target = (209 * PI) / 180;
    p.slide.carrying = false;
    p.put(a.world.freeSpot(232, -275, 0.33, 1.8), facing, 0);
    p.safe.clear();
    const footways = a.scene.getObjectByName('Campus • footways');
    // Keep the crossing clear for the take. Nearby extras have skeletons,
    // the rest share a mesh. The crowd controller refreshes both each tick.
    const crossing = (x, z) => Math.hypot(x - 232, z + 273) < 6.5;
    function clearRunUp() {
      for (const actor of footways.children) {
        const starts = actor.geometry?.getAttribute('aStart');
        if (starts) {
          for (let i = 0; i < actor.geometry.instanceCount; i++) {
            if (crossing(starts.getX(i), starts.getZ(i))) starts.setY(i, -100);
          }
          starts.needsUpdate = true;
        } else if (crossing(actor.position.x, actor.position.z)) actor.visible = false;
      }
    }
    if (!p.canSwing) throw new Error('Empty hands required');
    p.input.held.add('ShiftLeft');
    p.input.held.add('KeyW');
    let nearest = Infinity,
      landed = false;
    const fire = 100,
      release = fire + 120;
    update = () => {
      const k = elapsed;
      p.follow.yaw = k < fire ? facing : (135 * PI) / 180;
      if (k === fire) {
        const hand = p.body.pos.clone().add(v(0, 1.55, 0));
        shoot(c, hand, hand.clone().add(v(sin(target), 0, -cos(target))), 59);
        p.input.held.add('KeyX');
      }
      if (k === release) p.input.press('jump');
      if (k === release + 1) p.input.held.delete('KeyX');
      if (k > fire) {
        const { x, z } = p.web.anchor;
        nearest = Math.min(nearest, Math.hypot(x - p.body.pos.x, z - p.body.pos.z));
        if (nearest < 3 || p.web.wallAge < 0.12 || p.web.up || (k < release && !p.web.on))
          throw new Error('Off route at step ' + k);
        if (k > release && p.body.grounded) landed = true;
      }
    };
    angle = () => {
      const u = Math.max(0, t - 1.15);
      // Ease into slow motion at launch, then accelerate towards the landing.
      step((Math.min(t / 1.15, 1) * fire) / 120 + 0.46 * u + 0.024 * u * u);
      clearRunUp();
      const ascent = smooth(0.82, 2, t),
        sail = smooth(2, 4.7, t),
        drop = smooth(4.2, 5.92, t);
      const pos = p.body.shown;
      const yaw = ((186 + 20 * ascent - 16 * sail - 10 * drop) * PI) / 180;
      const d = v(sin(yaw), 0, -cos(yaw)),
        right = v(cos(yaw), 0, sin(yaw));
      const radius = 3.63 + 1.71 * ascent - 0.68 * sail + 0.43 * drop;
      const eye = pos
        .clone()
        .addScaledVector(d, -radius)
        .addScaledVector(right, -0.64 + 0.57 * sail);
      eye.y += 1.2 - 0.81 * ascent + 3.72 * sail - 2.36 * drop;
      const aim = pos.clone().addScaledVector(d, 0.73).addScaledVector(right, 0.15);
      aim.y += 1.07 + 0.78 * ascent - 0.88 * sail;
      // A playable trajectory can still hide the student behind the curved wall.
      const centre = pos.clone().add(v(0, 1, 0));
      const ray = eye.clone().sub(centre),
        distance = ray.length();
      if (a.world.raycast(centre, ray.normalize(), distance + 0.25)) throw new Error('Blocked camera at ' + t);
      if (u > 0 && !landed && a.world.raycast(centre, v(-1, 0, 0), 1.65))
        throw new Error('Too close to the facade at ' + t);
      shoot(c, eye, aim, 50 + 9 * ascent + 3 * sail - 5 * drop, -0.055 * sin(PI * ascent) + 0.032 * sin(PI * sail));
      if (t > 5.85 && !landed) throw new Error('Missing landing');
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
  const fly = (eye, aim, fov, roll = 0) => {
    const d = aim.clone().sub(eye);
    sim.go(eye.toArray(), {
      yaw: (Math.atan2(d.x, -d.z) * 180) / PI,
      pitch: (Math.asin(d.y / d.length()) * 180) / PI,
      fov,
    });
    step(t + 0.1);
    shoot(c, eye, aim, fov, roll);
  };
  if (id === 'coffee')
    angle = () => {
      const f = t / 3,
        a = (13.3 * PI) / 180;
      const world = (u, h, w) => v(u * cos(a) - w * sin(a), h + FLOOR, 80 + u * sin(a) + w * cos(a));
      fly(world(37 - 5 * f, 1.77 - 0.35 * f, -0.2), world(29, 2.52 - 0.64 * f, 6.12), 56 - 11 * f, -0.03 + 0.03 * f);
    };
  if (id === 'metro') {
    const { stationFrame, floorY, trainAt } = await import('../../src/world/platform.js');
    const station = (u, y, w) => {
      const [x, z] = stationFrame.w(u, w);
      return v(x, y + floorY, z);
    };
    const consist = a.scene.getObjectByName('U6 • six cars');
    cleanup = () => {
      c.layers.set(0);
      a.scene.getObjectByName('U6 • platform').visible = false;
    };
    angle = () => {
      const f = t / 2.375;
      if (f < 1)
        fly(
          station(1.11 + 0.42 * f, 1.27 - 0.44 * f, 9.1 - 1.6 * f),
          station(4.5, 1.19, 22.3 - 10.1 * f),
          47 + 12 * f,
          0.017 * f,
        );
      else {
        const d = smooth(0.82, 2.1, f);
        fly(station(0.59 + 2.68 * d, 1.41 + 0.09 * d, 18.42 + 2.66 * d), station(4.25, 1.32, 21.08), 59 + 5 * d);
      }
      const state = trainAt(39600 + (f < 1 ? 37.9 + t * 1.6 : 43.32 + t - 2.375));
      a.scene.getObjectByName('U6 • platform').visible = true;
      c.layers.set(1);
      consist.visible = true;
      consist.position.z = state.z;
      for (const side of [-1, 1]) consist.getObjectByName('U6 • doors ' + side).position.z = side * 0.693 * state.doors;
      consist.getObjectByName('U6 • door strips').visible = state.doors > 0.04;
    };
  }
  if (id === 'auditorium') {
    const { auditoriumPosition: at, lobby } = await import('../../src/autumn/lectureVisit.js');
    const point = (x, y, z) => at({ x, y, z });
    p.put(lobby, lobby.yaw, 0);
    if (!a.connected.visit()) throw new Error('Lecture hall unavailable');
    const solved = 'return Math.max(0, seats - students);';
    let submitted = false;
    angle = () => {
      step(t + 0.05);
      if (t >= 0.61 && !submitted) {
        if (a.connected.submit(solved)?.error) throw new Error('Java submission failed');
        submitted = true;
        a.connected.update(0);
      }

      if (t < 1.78) {
        const q = smooth(-0.2, 2.1, t);
        shoot(
          c,
          point(5.71 - 2.75 * q, 4.29 - 1.28 * q, -9.29 + 2.72 * q),
          point(5.79 - 2.45 * q * q, 4.52 - 0.4 * q, -12.64),
          51 + 5 * q,
          0.021 * (1 - q),
        );
      } else {
        const q = (t - 1.78) / 2.42;
        shoot(c, point(3.21 - 6 * q, 2.2 + 2.7 * q, -10.65 + 3.26 * q), point(-0.3, 3.98, 4.3), 59, -0.046 + 0.065 * q);
      }
    };
    cleanup = () => p.lecture.leave();
  }
  if (id === 'hall' || id === 'door')
    angle = () => {
      const world = (u, h, w) => {
        const [x, z] = NF.w(u, w);
        return v(x, FLOOR + h, z);
      };
      if (id === 'door') {
        const f = t / 1.125;
        fly(
          world(28.3 + 2.25 * f, 1.56, -5.27 - 3.1 * f),
          world(30.53, 2.77 - 0.91 * f, -12.39),
          53 - 7 * f,
          0.02 - 0.024 * f,
        );
      } else {
        const f = t / 2.375;
        fly(
          world(18 - 6 * f, 4.32 - 2.37 * f, -3.3 + 1.6 * f),
          world(2.8 - 8 * f, 5.06 - 0.81 * f, -2.14),
          68 - 7 * f,
          -0.035 + 0.058 * f,
        );
      }
    };
  if (id === 'sky')
    angle = () => {
      const f = t / 4.99;
      fly(
        v(271 + 14 * f, 19 + 66 * f, -183 + 101 * f),
        v(200 - 42 * f, 13 + 7 * f, -251 - 66 * f),
        58 - 10 * f,
        0.032 * (1 - f),
      );
    };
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
