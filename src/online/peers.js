// A full snapshot arrives about ten times a second. Only the local player's
// controller owns collision, plate actions, sounds and mission progress.
// Remote rigs have their own skeletons and never enter the collision world.
import * as T from 'three/webgpu';
import { uniform } from 'three/tsl';
import { student } from '../autumn/students.js';
import { outfit, fabrics } from '../autumn/outfits.js';
import { packMotion } from '../autumn/motion.js';
import { WebLine } from '../player/webline.js';
import { CRANK_TRAVEL } from '../player/bike.js';
import { bikeBones, bikeMaterial, poseBones, LOD_FAR, R_TYRE, grip, steered, pedalSpots } from '../world/bike.js';
import { computerPlace } from '../autumn/rechnerDesks.js';
import { NF } from '../world/magistrale.js';
import { lecturePlan } from '../autumn/mw2001.js';
import { auditoriumPosition } from '../autumn/lectureVisit.js';

const { clamp, smoothstep } = T.MathUtils;
const v = (x, y, z) => new T.Vector3(x, y, z);
const TAU = 2 * Math.PI;
const wrap = (a) => a - TAU * Math.round(a / TAU);
const [deskX, deskZ] = NF.w(computerPlace.u, computerPlace.v);
const front = auditoriumPosition(lecturePlan.goal);
// The single-player controller always stops at the same front-row
// checkpoint. Leave that chair for the local camera and place finishers
// on neighbouring seats. This is purely visual, unrelated to race timing.
const chairs = [-2, 2, -4, 4, -6, -8, -10, -1, 1, -3, 3, -5, -7, -9].map((offset) =>
  auditoriumPosition({ x: lecturePlan.seat.x + 0.54 * offset, y: 0.3, z: lecturePlan.seat.z }),
);
chairs.push(auditoriumPosition({ x: 0, y: 0.6, z: lecturePlan.seat.z + 0.875 }));

export function localPose(p) {
  const b = p.body;
  const layer = p.lecture?.inside ? 2 : p.station?.underground() ? 1 : 0;
  let mode = b.speed > 3 ? 'run' : b.speed > 0.12 ? 'walk' : 'idle';
  if (p.slide?.active) mode = 'slide';
  else if (p.riding) mode = 'bike';
  else if (p.lecture?.seated || p.study?.seated) mode = 'sit';
  else if (p.web?.on || b.flying) mode = 'swing';
  const bike = mode === 'bike' ? p.bike : null;
  const { x, y, z } = bike ? (bike.shown ?? bike.pos) : b.shown;
  const pose = { x, y, z, layer, mode, yaw: bike ? (bike.shownYaw ?? bike.yaw) : b.yaw };
  if (mode === 'swing' && p.web?.on) {
    const a = p.web.anchor;
    pose.anchor = [a.x, a.y, a.z];
  }
  // The actual walker stays clear of the chair while the camera is at the laptop.
  if (p.study?.seated) Object.assign(pose, { x: deskX, z: deskZ, yaw: computerPlace.yaw });
  return pose;
}

function nameTag() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 144;
  const g = c.getContext('2d');
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  // A depth-tested billboard is clipped by buildings, the platform and the
  // lecture hall itself. No HTML labels track classmates through walls.
  const sprite = new T.Sprite(new T.SpriteMaterial({ map, depthTest: true, depthWrite: false, toneMapped: false }));
  sprite.name = 'Online • name';
  let previous = '';
  function draw(data, distance, camera, pos) {
    const { name, emote, color, mode } = data;
    sprite.visible = distance < 44 && distance > 1.2;
    if (!sprite.visible) return;
    const key = name + '/' + emote + '/' + color;
    if (key !== previous) {
      previous = key;
      g.clearRect(0, 0, c.width, c.height);
      function pill(text, y, bg, fg, icon) {
        g.font = '700 38px DM, sans-serif';
        const w = Math.min(506, g.measureText(text).width + (icon ? 88 : 56));
        const l = (512 - w) / 2;
        g.fillStyle = bg;
        g.beginPath();
        g.roundRect(l, y, w, 62, 31);
        g.fill();
        if (icon) {
          g.beginPath();
          g.arc(l + 31, y + 31, 14, 0, TAU);
          g.fillStyle = '#' + fabrics.coat[color];
          g.fill();
          g.strokeStyle = '#fffbee';
          g.lineWidth = 3;
          g.stroke();
        }
        g.textAlign = 'center';
        g.fillStyle = fg;
        g.fillText(text, icon ? 272 : 256, y + 44, icon ? 418 : 450);
      }
      pill(name, 77, '#0b2a3dec', '#fff9ed', true);
      if (emote) pill(emote, 6, '#ffd077', '#0b2a3d', false);
      map.needsUpdate = true;
    }
    const size = clamp((1.25 * distance * Math.tan((camera.fov * Math.PI) / 360) * 90) / Math.max(450, innerHeight), 0.25, 2.85);
    sprite.scale.set((size * 512) / 144, size, 1);
    sprite.material.opacity = 1 - smoothstep(distance, 33, 44);
    sprite.position.copy(pos);
    sprite.position.y += (mode === 'sit' ? 1.64 : mode === 'slide' ? 1.27 : 2.04) + size * 0.5;
  }
  return {
    sprite,
    draw,
    dispose() {
      map.dispose();
      sprite.material.dispose();
    },
  };
}

// The bike meshes are expensive to tessellate. Reuse the two production
// geometries, giving each rider independent wheel, bar and pedal transforms.
function cycle(source) {
  const { root, rest, bones, inverses } = bikeBones();
  const skeleton = new T.Skeleton(bones, inverses);
  const u = { fade: uniform(1), spin: uniform(0), stand: uniform(0) };
  const paint = bikeMaterial(u);
  const group = new T.Group();
  group.name = 'Online • MyRadl';
  group.add(root);
  const meshes = source.lods.map(({ mesh }) => {
    const copy = new T.SkinnedMesh(mesh.geometry, paint);
    copy.bind(skeleton, new T.Matrix4());
    copy.boundingSphere = mesh.boundingSphere.clone();
    copy.castShadow = copy.receiveShadow = true;
    group.add(copy);
    return copy;
  });
  const grips = [v(), v()],
    pedals = [v(), v()];
  const hands = [-1, 1].map((s) => grip(s).add(v(-0.065, 0.045, 0)));
  const pose = { hips: v(-0.4, 0.985, 0), back: 0.21, grips, pedals, toe: [0, 0] };
  let spin = 0,
    crank = 0;
  function roll(metres, speed, distance, steer) {
    spin = (spin + metres / R_TYRE) % TAU;
    crank = (crank + (Math.max(0, metres) * TAU) / CRANK_TRAVEL) % TAU;
    meshes[1].visible = distance > LOD_FAR;
    meshes[0].visible = !meshes[1].visible;
    u.spin.value = smoothstep(speed, 2.5, 4);
    poseBones(bones, rest, { steer, spinF: spin, spinR: spin, crank });
    pedalSpots(crank, pedals);
    for (let i = 0; i < 2; i++) {
      steered(hands[i], steer, grips[i]);
      pose.toe[i] = 0.12 + 0.18 * Math.max(0, (i ? -1 : 1) * Math.sin(crank));
    }
    return pose;
  }
  return {
    group,
    roll,
    dispose() {
      skeleton.dispose();
      paint.dispose();
    },
  };
}

const pair = (x, y, z) => [v(x, y, -z), v(x, y, z)];
const seated = { hips: v(0, 0.555, 0), back: 0.21, pedals: pair(0.47, 0.061, 0.14), grips: pair(0.46, 0.812, 0.15) };
const sliding = {
  hips: v(0, 0.12, 0),
  back: -0.35,
  pedals: pair(0.88, 0.07, 0.11),
  grips: pair(0.02, 0.09, 0.26),
  toe: [-0.35, -0.35],
};
const unit = v(1, 1, 1);

function actor(app, pack, data) {
  const root = new T.Group();
  root.name = 'Online • ' + data.id;
  const i = data.color;
  const suit = outfit({
    coat: i,
    head: i % 4,
    jacket: i % 3,
    jeans: (i + 1) % 8,
    scarf: (i + 2) % 8,
    gear: (i + 3) % 4,
    bag: (i + 5) % 8,
  });
  const { avatar, bag } = student(pack, 0, suit);
  const moveBag = packMotion(avatar, bag);
  avatar.time = i * 0.43;
  avatar.crowdPose = true;
  const tag = nameTag();
  root.add(avatar.group, tag.sprite);
  const web = { anchor: v(), hand: 1, len: 0, on: false };
  const body = { grounded: true, web };
  const floor = { support: () => body.pos.y };
  const turn = new T.Euler(),
    q = new T.Quaternion(),
    frame = new T.Matrix4(),
    hand = v();
  let bike,
    line,
    layer = -1,
    lastMode,
    acc = 0,
    walked = 0;
  let lean = 0,
    steer = 0,
    pitch = 0;
  function render(track, dt, distance, dx, dy, dz, delta) {
    const { data: info, pos, yaw } = track,
      { mode } = info;
    const reset = track.snap || !root.visible;
    if (reset) {
      walked = acc = lean = steer = pitch = 0;
      track.snap = false;
    }
    root.visible = true;
    const mount = mode === 'bike',
      sit = mode === 'sit',
      slide = mode === 'slide';
    const metres = Math.hypot(dx, dz);
    if (mount && !bike) {
      bike = cycle(app.bikeModel);
      root.add(bike.group);
    }
    if (mode === 'swing' && info.anchor && !line) {
      line = new WebLine();
      root.add(line.mesh);
    }
    if (
      layer !== info.layer ||
      (bike && !bike.group.layers.isEnabled(info.layer)) ||
      (line && !line.mesh.layers.isEnabled(info.layer))
    ) {
      layer = info.layer;
      root.traverse((o) => o.layers.set(layer));
    }
    const rate = dt ? clamp(delta / dt, -4, 4) : 0;
    const blend = 1 - Math.exp(-10 * dt);
    if (mount || slide) {
      if (metres > 0.001) pitch += (clamp(Math.atan2(dy, metres), -1.05, 0.42) - pitch) * blend;
      lean += (clamp(((rate * metres) / (dt || 1)) * 0.07, -0.33, 0.33) - lean) * blend;
      steer += (clamp(rate * 0.13, -0.38, 0.38) - steer) * blend;
    } else lean = steer = pitch = 0;
    const place = track.chair ?? pos;
    tag.draw(info, distance, app.camera, place);
    if (bike) bike.group.visible = mount;
    if (line && (mode !== 'swing' || !info.anchor)) {
      line.mesh.visible = false;
      line.shot = 0;
    }
    // Move the roots at display rate. Only throttle costly skeletal solves.
    acc += dt;
    walked += metres;
    const skip = !reset && mode === lastMode && distance > 20 && acc < (distance > 42 ? 1 / 12 : 1 / 24);
    if (skip) {
      avatar.group.position.add(hand.set(dx, dy, dz));
      bike?.group.position.copy(pos);
      return;
    }
    const speed = acc ? Math.min(30, walked / acc) : 0;
    const seconds = acc;
    const travel = walked;
    walked = acc = 0;
    lastMode = mode;
    if (mount || sit || slide) {
      q.setFromEuler(turn.set(lean, Math.PI / 2 - yaw, pitch, 'YZX'));
      frame.compose(place, q, unit);
      let props = sit ? seated : sliding;
      if (mount) {
        bike.group.position.copy(place);
        bike.group.quaternion.copy(q);
        props = bike.roll(travel * (dx * Math.sin(yaw) - dz * Math.cos(yaw) < 0 ? -1 : 1), speed, distance, steer);
      }
      avatar.ride(seconds, { frame, blend: 1, side: 1, stand: { ...place, yaw }, bell: 0, ...props });
      bag.visible = mount;
      return;
    }
    const flying = mode === 'swing';
    web.on = flying && !!info.anchor;
    if (web.on) {
      web.anchor.fromArray(info.anchor);
      web.len = Math.max(0, web.anchor.distanceTo(pos) - 2);
    }
    Object.assign(body, { pos, shown: pos, yaw, turn: rate, speed: mode === 'idle' ? 0 : speed, grounded: !flying, flying });
    avatar.update(seconds, body, layer ? floor : app.world);
    moveBag(seconds, body, false);
    if (web.on) line.update(seconds, avatar.hand(web.hand, hand), web, app.camera);
  }
  function dispose() {
    root.removeFromParent();
    tag.dispose();
    avatar.mesh.skeleton.dispose();
    avatar.group.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      if (o !== avatar.mesh) o.material.dispose(); // Base cloth is shared with the local player.
    });
    bike?.dispose();
    if (line) {
      line.mesh.material.dispose();
      line.mesh.geometry.dispose();
    }
  }
  return { root, render, dispose };
}

export function createPeers(app, pack) {
  const root = new T.Group();
  root.name = 'Online • students';
  const tracks = new Map();
  function sync(list) {
    const seen = new Set();
    for (const data of list) {
      const { id, x, y, z, yaw, color, layer } = data;
      if (
        ![x, y, z, yaw].every(Number.isFinite) ||
        ![0, 1, 2].includes(layer) ||
        !Number.isInteger(color) ||
        color < 0 ||
        color > 7
      )
        continue;
      seen.add(id);
      let t = tracks.get(id);
      if (t && t.data.color !== color) {
        t.actor?.dispose();
        t = null;
      }
      if (!t) {
        t = { data, pos: v(x, y, z), yaw };
        tracks.set(id, t);
      }
      // Never interpolate through a floor, a tunnel or a fast-travel cut.
      if (layer !== t.data.layer || t.pos.distanceToSquared(data) > 64) {
        t.pos.set(x, y, z);
        t.yaw = yaw;
        t.snap = true;
      }
      if (layer !== 2 || data.mode !== 'sit' || front.distanceToSquared(data) > 0.12) t.chair = null;
      t.data = data;
      t.remaining = 0.1;
    }
    for (const [id, t] of tracks) {
      if (seen.has(id)) continue;
      t.actor?.dispose();
      tracks.delete(id);
    }
    const occupied = new Set([...tracks.values()].map((t) => t.chair));
    for (const t of tracks.values()) {
      if (!t.chair && t.data.layer === 2 && t.data.mode === 'sit' && front.distanceToSquared(t.data) <= 0.12) {
        t.chair = chairs.find((seat) => !occupied.has(seat));
        occupied.add(t.chair);
      }
    }
    if (!tracks.size) root.removeFromParent();
    else if (!root.parent) app.scene.add(root);
  }
  function update(dt) {
    // Dressing a student creates tailored meshes. Stagger this work when
    // entering a busy room so all 15 rigs are not built in the same frame.
    let budget = 8;
    for (const t of tracks.values()) {
      const { data, pos } = t;
      const fraction = t.remaining > 0 ? Math.min(1, dt / t.remaining) : 1;
      t.remaining = Math.max(0, t.remaining - dt);
      const dx = (data.x - pos.x) * fraction,
        dy = (data.y - pos.y) * fraction,
        dz = (data.z - pos.z) * fraction;
      const delta = wrap(data.yaw - t.yaw) * fraction;
      pos.x += dx;
      pos.y += dy;
      pos.z += dz;
      t.yaw = wrap(t.yaw + delta);
      const here = t.chair ?? pos,
        eye = app.camera.position;
      const distance = here.distanceTo(eye);
      const nearLens = Math.hypot(eye.x - here.x, eye.z - here.z) < 0.4 && eye.y > here.y && eye.y < here.y + 2.1;
      if (!app.camera.layers.isEnabled(data.layer) || distance > 110 || distance < 0.7 || nearLens) {
        if (t.actor) t.actor.root.visible = false;
        continue;
      }
      if (!t.actor) {
        if (budget <= 0) continue;
        const start = performance.now();
        t.actor = actor(app, pack, data);
        root.add(t.actor.root);
        budget -= performance.now() - start;
      }
      t.actor.render(t, dt, distance, dx, dy, dz, delta);
    }
  }
  return { sync, update, clear: () => sync([]) };
}
