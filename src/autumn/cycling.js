import { crowdSkin, crowdShadow } from './crowdMesh.js';
// Eight stretches of shared paths. Distances along the measured centre
// line trim the ends at turns, trees and parked bikes. Both directions
// keep to the right. All times and rider counts are illustrative.
import * as T from 'three/webgpu';
import { student } from './students.js';
import { fabric, outfit, instances, poseTexture } from './walkers.js';
import { bikeBones, bikeGeometry, poseBones, KIND, BikeModel, pedalSpots, steered, grip, R_TYRE } from '../world/bike.js';
import { point } from './shapes.js';

const tau = Math.PI * 2;
const stride = tau * R_TYRE * 2; // two wheel revolutions per turn of the crank
const lane = 0.46;
const clamp = T.MathUtils.clamp;
const ease = T.MathUtils.smoothstep;

// A Catmull-Rom span is cubic. Store its Newton differences once, with
// four equally spaced parameter samples per span to preserve the original
// curve. A metre table seeds the search in Three's original arc-length
// samples for the front, rear and centre.
function routeSampler(curve) {
  const spans = curve.points.length - 1,
    lengths = curve.getLengths();
  const buckets = new Uint16Array(Math.ceil(lengths.at(-1)) + 1);
  let lower = 0;
  for (let m = 0; m < buckets.length; m++) {
    while (lower < lengths.length - 2 && lengths[lower + 1] <= m) lower++;
    buckets[m] = lower;
  }
  const axes = ['x', 'z'];
  const curves = Array.from({ length: spans }, (_, i) => {
    const pts = [0, 1, 2, 3].map(k => curve.getPoint((i + k / 3) / spans));
    return axes.map(axis => {
      const [a, b, c, d] = pts.map(p => p[axis]);
      return [a, b - a, (c - 2 * b + a) / 2, (d - 3 * c + 3 * b - a) / 6];
    });
  });
  const value = (c, t) => c[0] + t * (c[1] + (t - 1) * (c[2] + (t - 2) * c[3]));
  return (s, p) => {
    let k = buckets[Math.floor(s)];
    while (k < lengths.length - 2 && lengths[k + 1] <= s) k++;
    const t = ((k + (s - lengths[k]) / (lengths[k + 1] - lengths[k])) / curve.arcLengthDivisions) * spans;
    const i = Math.min(Math.floor(t), spans - 1),
      local = 3 * (t - i);
    p.x = value(curves[i][0], local);
    p.z = value(curves[i][1], local);
  };
}

export function cycleRoute({ way, pts, from, to }) {
  const curve = new T.CatmullRomCurve3(pts.map(([x, z]) => point(x, 0, z)));
  curve.arcLengthDivisions = 1200;
  const len = to - from;
  const a = point(),
    b = point(),
    mid = point();
  const at = routeSampler(curve);
  function sample(s, dir, p) {
    const t = from + s;
    at(t - dir * 1.1, a);
    at(t + dir * 1.1, b);
    at(t, mid);
    const dx = b.x - a.x,
      dz = b.z - a.z;
    const d = Math.hypot(dx, dz);
    p.dx = dx / d;
    p.dz = dz / d;
    p.x = mid.x - p.dz * lane;
    p.z = mid.z + p.dx * lane;
    p.yaw = Math.atan2(dx, -dz);
    const k = (mid.x - a.x) * (b.z - mid.z) - (mid.z - a.z) * (b.x - mid.x);
    p.turn = clamp(k / 1.331, -0.15, 0.15);
    p.fade = ease(Math.min(s, len - s), 0.4, 6.5);
    return p;
  }
  return { way, len, sample };
}
export function cycleFlow(roads, { seconds, weekday }) {
  const h = (seconds / 3600) % 24,
    workday = weekday > 0 && weekday < 6;
  const amount = (workday ? 1 : 0.45) * ease(h, 6, 8) * (1 - ease(h, 17, 21));
  const routes = roads.map(cycleRoute),
    riders = [];
  for (const [j, r] of routes.entries()) {
    const count = Math.round((r.len / 113 + 0.34) * amount);
    for (const dir of [-1, 1])
      for (let k = 0; k < count; k++) {
        const progress = (k + (dir === 1 ? 0.34 : 0.65) + 0.108 * Math.sin(j * 2 + dir)) / count;
        const s = r.len * progress;
        const speed = 3.76 + 0.37 * Math.cos(2.672 * j + dir);
        const w = { route: r, dir, s, speed, pace: speed, phase: s, look: (riders.length + j) % 3, scale: 1 };
        riders.push(r.sample(s, dir, w));
      }
  }
  // Routes and directions are immutable. Only test actual lane mates.
  const mates = riders.map(w => riders.filter(q => q !== w && q.route === w.route && q.dir === w.dir));
  function advance(dt, player) {
    for (let i = 0; i < riders.length; i++) {
      const w = riders[i];
      const { route: r, dir } = w;
      let free = Infinity;
      function consider(p) {
        const x = p.x - w.x,
          z = p.z - w.z;
        const ahead = x * w.dx + z * w.dz;
        if (ahead > 0 && ahead < 9 && Math.abs(x * w.dz - z * w.dx) < 0.86) free = Math.min(free, ahead);
      }
      if (player) consider(player);
      for (const other of mates[i]) consider(other);
      const target = w.speed * ease(free, 2.5, 7.1);
      w.pace += clamp(target - w.pace, -dt * 4.5, dt * 1.2);
      const travel = Math.min(w.pace * dt, Math.max(0, free - 2.2));
      w.phase += travel;
      w.s = (w.s + dir * travel + r.len) % r.len;
      r.sample(w.s, dir, w);
    }
  }
  return { routes, riders, advance };
}

function posture() {
  const frame = new T.Matrix4().makeRotationY(-Math.PI / 2);
  const hips = point(-0.4, 0.985, 0),
    pedals = pedalSpots(0),
    grips = [point(), point()];
  const stand = { x: 0, y: 0, z: 0, yaw: Math.PI };
  const wrist = point(-0.065, 0.045, 0);
  return { frame, hips, pedals, grips, stand, wrist, blend: 1, back: 0.209, toe: [0, 0], side: 1, bell: 0 };
}
function sit(a, r, crank, steer, dt) {
  pedalSpots(crank, r.pedals);
  for (let i = 0; i < 2; i++) {
    steered(grip(i ? 1 : -1).add(r.wrist), steer, r.grips[i]);
    r.toe[i] = 0.12 + 0.18 * Math.max(0, Math.sin(crank) * (i ? -1 : 1));
  }
  a.ride(dt, r);
  a.group.updateMatrixWorld(true);
}
// Use the same seven moving joints as the player's bike. The extra
// matrices follow the student's bones on each line of the texture.
export function pedalTexture(a) {
  const rig = bikeBones(),
    pose = posture();
  const skeleton = new T.Skeleton(rig.bones, rig.inverses);
  rig.root.rotation.y = -Math.PI / 2;
  return poseTexture([a.mesh.skeleton, skeleton], phase => {
    const crank = tau * phase;
    sit(a, pose, crank, 0, 0);
    poseBones(rig.bones, rig.rest, { crank, spinF: crank * 2, spinR: crank * 2 });
    rig.root.updateMatrixWorld(true);
  });
}
function wheels(offset) {
  const g = bikeGeometry(true);
  const { aM, skinIndex, position } = g.attributes;
  const joint = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    joint[i * 3] = joint[i * 3 + 1] = offset + skinIndex.getX(i);
    joint[i * 3 + 2] = 1;
  }
  const idx = [];
  for (let i = 0; i < g.index.count; i += 3) {
    const k = g.index.getX(i),
      kind = Math.round(aM.getZ(k));
    if (kind !== KIND.standDown && kind !== KIND.disc) idx.push(k, g.index.getX(i + 1), g.index.getX(i + 2));
  }
  g.setIndex(idx);
  for (const key of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(key)) g.deleteAttribute(key);
  g.setAttribute('aJoint', new T.BufferAttribute(joint, 3));
  return g;
}

export function cycling(scene, pack, world, roads, clock, player) {
  const flow = cycleFlow(roads, clock);
  if (!flow.riders.length) return null;
  const root = new T.Group();
  root.name = 'Campus • cyclists';
  scene.add(root);
  const cast = [3, 6, 10].map(i => student(pack, i).avatar);
  const clothes = cast.map(outfit);
  const skin = fabric(pedalTexture(cast[0]));
  const paint = instances(wheels(cast[0].mesh.skeleton.bones.length), skin, root, false);
  const riders = clothes.map(g => instances(g, skin, root, false));
  for (const a of cast) {
    crowdSkin(a);
    crowdShadow(a.mesh);
    a.group.visible = false;
    root.add(a.group);
  }
  const close = new BikeModel();
  close.u.stand.value = 0;
  root.add(close.group);
  const r = posture(),
    at = point(),
    ray = point(),
    axis = point();
  function update(dt, camera) {
    const body = player.free ? null : player.body.pos;
    flow.advance(dt, body);
    const eye = camera.position;
    if (body) axis.subVectors(body, eye).normalize();
    paint.reset();
    for (const g of riders) g.reset();
    for (const a of cast) a.group.visible = false;
    close.group.visible = false;
    let live = null,
      nearest = 15;
    for (const w of flow.riders) {
      w.active = false;
      if (w.fade <= 0 || Math.abs(w.x - eye.x) > 86 || Math.abs(w.z - eye.z) > 86) continue;
      const surface = s => world.terrain.surfaceAt(w.x + s * w.dx, w.z + s * w.dz);
      const back = surface(-0.55),
        front = surface(0.55);
      w.y = (back + front) * 0.5;
      w.pitch = Math.atan2(front - back, 1.1);
      ray.subVectors(at.set(w.x, w.y + 0.91, w.z), eye);
      const d = ray.length();
      if (
        d > 86 ||
        d < 1.74 ||
        (body && d < eye.distanceTo(body) + 0.65 && ray.addScaledVector(axis, -ray.dot(axis)).lengthSq() < 0.68)
      )
        continue;
      w.active = true;
      w.alpha = w.fade * ease(86 - d, 0, 14);
      if (w.alpha === 1 && d < nearest) {
        live = w;
        nearest = d;
      }
    }
    for (const w of flow.riders)
      if (w.active) {
        if (w !== live) {
          riders[w.look].add(w, w.y, stride, w.alpha);
          paint.add(w, w.y, stride, w.alpha);
          continue;
        }
        const crank = tau * ((w.phase / stride) % 1);
        const lean = clamp((w.turn * w.pace * w.pace) / 9.81, -0.168, 0.168),
          steer = Math.atan(1.1 * w.turn);
        close.group.visible = true;
        close.pose({ ...w, crank, lean, steer, spinF: crank * 2, spinR: crank * 2 });
        close.update(camera, w.pace);
        close.group.updateMatrix();
        r.frame.copy(close.group.matrix);
        const a = cast[w.look];
        a.group.visible = true;
        sit(a, r, crank, steer, dt);
      }
    paint.finish();
    for (const g of riders) g.finish();
  }
  return { flow, update };
}
