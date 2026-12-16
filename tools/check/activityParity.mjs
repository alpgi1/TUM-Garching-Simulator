// Compare the optional crowd solve to the unchanged full rig on actual clips,
// and the cached lane sampler to Three's original Catmull-Rom parameterisation.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as T from 'three/webgpu';
import { decodePack } from '../../src/data/pack.js';
import { student, students } from '../../src/autumn/students.js';
import { crowdSkin } from '../../src/autumn/crowdMesh.js';
import { cycleRoute } from '../../src/autumn/cycling.js';
import { walkers } from '../../src/autumn/walkers.js';
import { streetFlow } from '../../src/autumn/trafficFlow.js';

const pack = decodePack(Uint8Array.from(gunzipSync(readFileSync('assets/character/student.bin.gz'))).buffer);
const avatar = id => student(pack, id).avatar;
assert.ok(!avatar(0).crowdPose);
const floor = { support: (x, z) => 0.054 * Math.sin(x * 2) + 0.037 * Math.sin(z * 1.35) };
floor.terrain = { surfaceAt: floor.support };
let worst = 0,
  poses = 0;
for (const [id, scale, rate] of [
  [1, 0.89, 30],
  [7, 1, 60],
  [11, 1.02, 144],
]) {
  const full = crowdSkin(avatar(id)),
    fast = crowdSkin(avatar(id));
  fast.crowdPose = true;
  const dt = 1 / rate,
    pos = new T.Vector3();
  const body = { pos, shown: pos, speed: 0, yaw: 0, turn: 0, grounded: true, landed: 0 };
  for (const a of [full, fast]) a.group.scale.setScalar(scale);
  for (let i = 0; i < 5 * rate; i++) {
    const t = i * dt;
    body.yaw = t * 1.38;
    body.turn = 1.38;
    body.speed = t < 1 ? 0 : t < 3 ? 1.35 : t < 4 ? 3.5 : 0.6;
    pos.x += dt * body.speed * Math.sin(body.yaw);
    pos.z -= dt * body.speed * Math.cos(body.yaw);
    pos.y = floor.support(pos.x, pos.z);
    for (const a of [full, fast]) {
      a.update(i === 0 ? 0 : dt, body, floor);
      a.group.updateMatrixWorld(true);
    }
    assert.equal(fast.phase, full.phase);
    for (let b = 0; b < fast.bones.length; b++) {
      const m = full.bones[b].matrixWorld.elements,
        n = fast.bones[b].matrixWorld.elements;
      for (let j = 0; j < 16; j++) worst = Math.max(worst, Math.abs(m[j] - n[j]));
    }
    poses++;
  }
}
assert.ok(worst < 1e-10, 'Bone matrix error ' + worst);
console.log(poses, 'poses at three frame rates, largest transform error', worst);

const routes = JSON.parse(readFileSync('assets/autumn/cycleways.json'));
let error = 0,
  samples = 0;
for (const source of routes) {
  const route = cycleRoute(source);
  const curve = new T.CatmullRomCurve3(source.pts.map(([x, z]) => new T.Vector3(x, 0, z)));
  curve.arcLengthDivisions = 1200;
  const length = curve.getLength(),
    p = {};
  const at = s => curve.getPointAt(s / length);
  for (const dir of [-1, 1])
    for (let s = 0; s < route.len; s += 0.07) {
      route.sample(s, dir, p);
      const t = source.from + s;
      const a = at(t - dir * 1.1),
        b = at(t + dir * 1.1),
        mid = at(t);
      const dx = b.x - a.x,
        dz = b.z - a.z,
        d = Math.hypot(dx, dz);
      const k = (mid.x - a.x) * (b.z - mid.z) - (mid.z - a.z) * (b.x - mid.x);
      const turn = T.MathUtils.clamp(k / 1.331, -0.15, 0.15);
      error = Math.max(
        error,
        Math.abs(p.x - (mid.x - (dz / d) * 0.46)),
        Math.abs(p.z - (mid.z + (dx / d) * 0.46)),
        Math.abs(p.turn - turn),
      );
      samples++;
    }
}
assert.ok(error < 1e-9, 'Cycling lane interpolation drift ' + error);
console.log(samples, 'cycle lane positions and curvatures, largest error', error);

// Animation throttling must never freeze a walking root, even across a
// camera cut from a distant view. The nearest pose returns immediately.
const camera = new T.PerspectiveCamera();
const people = [],
  pos = new T.Vector3();
const update = students(new T.Group(), pack, floor, { free: true, body: { pos, shown: pos } }, camera, people);
camera.position.set(260, 5, -270);
for (let f = 0; f < 120; f++) {
  update(1 / 60);
  for (const a of people) {
    assert.equal(a.group.position.x, a.neighbour.x);
    assert.equal(a.group.position.z, a.neighbour.z);
  }
}
const hero = people[0];
camera.position.copy(hero.group.position);
update(1 / 60);
assert.ok(Math.abs(hero.time - 121 / 60) < 1e-9);
console.log('Continuous walking roots and near pose catch-up passed');

// A person behind the eye remains animated and casts a shadow via the
// instanced batch. Turn around and reclaim the close rig on that frame.
const network = JSON.parse(readFileSync('assets/autumn/paths.json'));
const clock = { seconds: 43202, weekday: 4 },
  cast = [],
  scene = new T.Group();
const pedestrians = walkers(
  scene,
  pack,
  { ...floor, pushOut: () => 0 },
  camera,
  { free: true, body: { pos, shown: pos } },
  cast,
  network,
  clock,
);
const [w] = pedestrians.flow.people;
pedestrians.flow.people.splice(1);
camera.position.set(w.x - 6, 1.8, w.z);
camera.lookAt(w.x - 16, 1.8, w.z);
pedestrians.update(0);
assert.equal(cast[w.look - 1].group.visible, false);
const middle = scene.getObjectsByProperty('name', 'Paths • students');
assert.equal(
  middle.reduce((n, m) => n + m.geometry.instanceCount, 0),
  1,
);
assert.ok(middle.every(m => m.castShadow));
camera.lookAt(w.x, 1, w.z);
pedestrians.update(0);
assert.equal(cast[w.look - 1].group.visible, true);
assert.equal(
  middle.reduce((n, m) => n + m.geometry.instanceCount, 0),
  0,
);
console.log('Behind-camera animated shadows and immediate turn-around passed');

// A pedestrian or cyclist 2.3 m ahead straddles either sign of the spatial
// grid on both axes. Moving them away again must empty the old cell.
for (const sign of [-1, 1])
  for (const kind of ['walker', 'rider']) {
    const flow = streetFlow(clock),
      car = flow.cars[0];
    flow.cars.splice(1);
    const start = sign * 48;
    const reset = () => Object.assign(car, { x: start - 0.05, z: start - 0.05, dx: Math.SQRT1_2, dz: Math.SQRT1_2, s: 40, speed: 5 });
    const visitor = { x: start + 1.6, z: start + 1.6, dx: 0, dz: 0, pace: 0 };
    reset();
    flow.advance(0.05, null, kind === 'walker' ? [visitor] : [], kind === 'rider' ? [visitor] : []);
    assert.equal(car.blocked, true);
    assert.equal(car.speed, 0);
    reset();
    flow.advance(0.05, null);
    assert.equal(car.blocked, false);
    assert.ok(car.speed > 0);
  }
console.log('Cross-cell pedestrian and cyclist yielding on both sides of the origin passed');
