// avatar.js: the student on screen (see tools/character.mjs for where the model comes from).
//
// Three sampled clips (idle, walk, run) are mixed by speed. A walk or run does not play at its own pace: its phase
// follows the distance covered, so a foot on the ground stays where it is. On top of that the legs are solved again
// each frame so the feet meet kerbs and slopes, and the body sinks a little when it lands.
//
// On a web (?swing) the figure hangs along the rope, the arm on the anchor's side reaching up it and the knees drawn
// up; the web itself starts at that hand (hand()).
//
// The whole figure is one skinned mesh. A part number per vertex picks its surface; the hoodie's seams, ribbing and
// prints are placed in the model's own rest pose, so they move with the cloth.
import * as THREE from 'three/webgpu';
import {
  attribute, positionGeometry, normalGeometry, texture, uniformArray, int, float, vec2, vec3, abs, max, mix, clamp, smoothstep, step,
  sin, atan, length, dot, select, varying,
} from 'three/tsl';
import { loadPack } from '../data/pack.js';
import { tnoise } from '../look/noise.js';

const PALETTE = {                  // [colour, roughness]
  sole: ['#e6e3da', 0.75], shoe: ['#27313c', 0.8], hoodie: ['#1d5483', 0.93], hood: ['#1d5483', 0.93], cord: ['#16263a', 0.8], skin: ['#c99b79', 0.6],
  shorts: ['#2c3440', 0.9], brows: ['#2f2118', 0.9], eyes: ['#1a1310', 0.35], hair: ['#3b2619', 0.62],
};
const CHEST = { w: 0.23, y: 1.345 }, BACK = { w: 0.222, y: 1.265 };       // prints: width and middle height in metres, in the rest pose
const PRINT = new THREE.Color('#eef1f2');

const smooth = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

// ---------------------------------------------------------------- surface

function material(parts, prints) {
  const m = new THREE.MeshStandardNodeMaterial();
  const colours = uniformArray(parts.map(p => new THREE.Color(PALETTE[p][0])), 'color'), rough = uniformArray(parts.map(p => PALETTE[p][1]), 'float');
  const part = varying(attribute('aPart', 'float')).add(0.5).floor(), id = int(part);
  const is = name => part.equal(parts.indexOf(name));
  const p = positionGeometry, n = normalGeometry, ax = abs(p.x);

  // a stitched line from a to b on the cloth, 1 on the line and 0 a few millimetres away
  const seam = (q, a, b, w = 0.004) => {
    const A = vec2(...a), ab = vec2(b[0] - a[0], b[1] - a[1]), t = clamp(dot(q.sub(A), ab).div(dot(ab, ab)), 0, 1);
    return float(1).sub(smoothstep(w * 0.4, w, length(q.sub(A).sub(ab.mul(t)))));
  };
  const q = vec2(ax, p.y), front = step(0.02, n.z), back = step(0.02, n.z.negate());
  let seams = max(seam(q, [0.062, 1.535], [0.185, 1.375]), float(0));                                              // raglan sleeves, front and back
  seams = max(seams, max(max(seam(q, [0, 1.165], [0.075, 1.165]), seam(q, [0.075, 1.165], [0.118, 1.085])), seam(q, [0.118, 1.085], [0.118, 1.05])).mul(front));   // pocket
  const round = atan(p.x, p.z.sub(0.06)), hem = float(1).sub(smoothstep(1.043, 1.05, p.y)), cuff = smoothstep(0.545, 0.55, ax);
  const rib = max(sin(round.mul(150)).mul(hem), sin(atan(p.y.sub(1.47), p.z).mul(46)).mul(cuff)).mul(0.5).add(0.5).mul(max(hem, cuff));
  const cloth = tnoise(p.xy.mul(9).add(p.z.mul(5)), 0).mul(0.16).add(0.9).mul(tnoise(p.xy.mul(70).add(p.z.mul(41)), 1).mul(0.14).add(0.93));

  const decal = (x, d, left) => {
    const uv = vec2(x.div(d.w).add(0.5), p.y.sub(d.y).div(d.w).add(0.5));
    const inside = step(0.01, uv.x).mul(step(uv.x, 0.99)).mul(step(0.01, uv.y)).mul(step(uv.y, 0.99));
    return texture(prints, vec2(uv.x.mul(0.5).add(left ? 0 : 0.5), uv.y)).r.mul(inside);
  };
  const print = max(decal(p.x, CHEST, true).mul(front), decal(p.x.negate(), BACK, false).mul(back));

  const base = colours.element(id), cord = new THREE.Color(PALETTE.cord[0]);
  const cords = seam(q, [0.04, 1.54], [0.033, 1.415], 0.0055).mul(front);
  const hoodie = mix(base.mul(cloth).mul(seams.mul(-0.4).add(1)).mul(rib.mul(-0.3).add(1)), vec3(PRINT.r, PRINT.g, PRINT.b).mul(cloth), print);
  const laced = mix(hoodie, vec3(cord.r, cord.g, cord.b), cords);
  // a little blood in the skin where it is thin, strands in the hair
  const hair = base.mul(tnoise(vec2(p.x.mul(60), p.y.mul(6).add(p.z.mul(9))), 2).mul(0.7).add(0.65));
  m.colorNode = select(is('hoodie'), laced, select(is('hair'), hair, select(is('shorts').or(is('hood')), base.mul(cloth), base)));
  m.roughnessNode = select(is('hoodie'), mix(rough.element(id), float(0.6), print), rough.element(id));
  m.metalnessNode = float(0);
  return m;
}

// ---------------------------------------------------------------- figure

const _q = new THREE.Quaternion(), _pq = new THREE.Quaternion();
const _H = new THREE.Vector3(), _K = new THREE.Vector3(), _A = new THREE.Vector3(), _D = new THREE.Vector3(), _P = new THREE.Vector3(), _K2 = new THREE.Vector3();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _hq = new THREE.Quaternion(), _q0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);
const GRIP = 2.0;                                      // where the rope pulls, above the feet (swing.js WEB.grip)
const TUCK = [[0.1, 0.36, -0.3], [-0.1, 0.44, -0.22]];  // ankles on a web, in the figure's own frame (it faces +z), left and right
const SPREAD = [[0.16, 0.42, -0.12], [-0.14, 0.12, -0.42]];  // ankles flying from a web: one knee drawn up, one leg trailing

/** Turn a bone by the world rotation that takes dir0 to dir1 (both changed). */
function turn(bone, dir0, dir1) {
  _q.setFromUnitVectors(dir0.normalize(), dir1.normalize());
  bone.parent.getWorldQuaternion(_pq);
  bone.quaternion.premultiply(_pq).premultiply(_q).premultiply(_pq.invert());
  bone.updateWorldMatrix(false, true);
}

export class Avatar {
  static async load(base = './assets/character/') {
    const [pack, prints] = await Promise.all([loadPack(`${base}student.bin.gz`), new THREE.TextureLoader().loadAsync(`${base}hoodie.png`)]);
    prints.colorSpace = THREE.NoColorSpace;
    prints.anisotropy = 8;
    return new Avatar(pack, prints);
  }

  constructor({ meta, arrays }, prints) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(arrays.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(arrays.nrm, v => v / 127), 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(Uint16Array.from(arrays.skin), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(Float32Array.from(arrays.weight, v => v / 255), 4));
    g.setAttribute('aPart', new THREE.BufferAttribute(Float32Array.from(arrays.part), 1));
    g.setIndex(new THREE.BufferAttribute(arrays.idx, 1));

    this.bones = meta.bones.map(b => { const o = new THREE.Bone(); o.name = b.name; o.position.fromArray(b.t); o.quaternion.fromArray(b.r); return o; });
    meta.bones.forEach((b, i) => { if (b.parent >= 0) this.bones[b.parent].add(this.bones[i]); });
    const inverse = meta.joints.map((_, j) => new THREE.Matrix4().fromArray(arrays.inverse, j * 16));
    this.mesh = new THREE.SkinnedMesh(g, material(meta.parts, prints));
    this.mesh.bind(new THREE.Skeleton(meta.joints.map(i => this.bones[i]), inverse), new THREE.Matrix4());
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;                   // its bounds are those of the rest pose
    this.mesh.name = 'student';
    this.group = new THREE.Group();
    this.group.name = 'player';
    this.group.add(this.bones[0], this.mesh);

    this.clips = {};
    for (const [id, c] of Object.entries(meta.clips)) this.clips[id] = { ...c, rot: Float32Array.from(arrays[`${id}.rot`], v => v / 32767), pos: arrays[`${id}.pos`] };
    const n = this.bones.length;
    this.rot = new Float32Array(n * 4);
    this.pos = new Float32Array(n * 3);
    const bone = name => this.bones[meta.bones.findIndex(b => b.name === name)];
    this.hips = bone('Body');
    this.legs = ['L', 'R'].map(s => ({ upper: bone(`UpperLeg.${s}`), lower: bone(`LowerLeg.${s}`), end: bone(`LowerLeg.${s}_end`), foot: bone(`Foot.${s}`), to: new THREE.Vector3(), lift: 0 }));
    this.arms = { 1: 'R', [-1]: 'L' };
    for (const k of [1, -1]) { const s = this.arms[k]; this.arms[k] = { upper: bone(`UpperArm.${s}`), lower: bone(`LowerArm.${s}`), wrist: bone(`Wrist.${s}`) }; }
    this.hang = 0;                                     // 0..1: how far into the pose on a web
    this.soar = 0;                                     // 0..1: the same for flying through the air after one
    this.time = 0; this.phase = 0; this.pace = 0; this.air = 0; this.dip = 0; this.dipSpeed = 0; this.sink = 0; this.lean = 0; this.bank = 0;
    this.onStep = null;                                // called with the side (0 left, 1 right) when a foot lands
  }

  /** Add clip `c` at time t (0..1 of its length) to the pose, weighted. */
  #mix(c, t, w) {
    if (w < 1e-3) return;
    const n = this.bones.length, f = (t - Math.floor(t)) * c.frames, i = Math.floor(f) % c.frames, j = (i + 1) % c.frames, u = f - Math.floor(f);
    const { rot, pos } = this, A = i * n, B = j * n;
    for (let b = 0; b < n; b++) {
      const a4 = (A + b) * 4, b4 = (B + b) * 4, o = b * 4, R = c.rot;
      const s = R[a4] * R[b4] + R[a4 + 1] * R[b4 + 1] + R[a4 + 2] * R[b4 + 2] + R[a4 + 3] * R[b4 + 3] < 0 ? -1 : 1;
      const x = R[a4] * (1 - u) + R[b4] * u * s, y = R[a4 + 1] * (1 - u) + R[b4 + 1] * u * s, z = R[a4 + 2] * (1 - u) + R[b4 + 2] * u * s, v = R[a4 + 3] * (1 - u) + R[b4 + 3] * u * s;
      const k = rot[o] * x + rot[o + 1] * y + rot[o + 2] * z + rot[o + 3] * v < 0 ? -w : w;      // same half of the sphere as what is there
      rot[o] += x * k; rot[o + 1] += y * k; rot[o + 2] += z * k; rot[o + 3] += v * k;
      const a3 = (A + b) * 3, b3 = (B + b) * 3, o3 = b * 3;
      for (let e = 0; e < 3; e++) pos[o3 + e] += (c.pos[a3 + e] * (1 - u) + c.pos[b3 + e] * u) * w;
    }
  }

  /** Bend a leg so its ankle meets `to` (world), the knee staying on the side it is on. */
  #leg({ upper, lower, end }, to) {
    upper.updateWorldMatrix(true, false); lower.updateWorldMatrix(false, false); end.updateWorldMatrix(false, false);
    _H.setFromMatrixPosition(upper.matrixWorld); _K.setFromMatrixPosition(lower.matrixWorld); _A.setFromMatrixPosition(end.matrixWorld);
    const l1 = _H.distanceTo(_K), l2 = _K.distanceTo(_A);
    _D.subVectors(to, _H);
    const d = Math.min(Math.max(_D.length(), Math.abs(l1 - l2) + 0.01), (l1 + l2) * 0.9995);
    _D.normalize();
    _P.subVectors(_K, _H); _P.addScaledVector(_D, -_P.dot(_D));
    if (_P.lengthSq() < 1e-6) _P.set(Math.sin(this.group.rotation.y), 0, Math.cos(this.group.rotation.y));
    _P.normalize();
    const c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), s = Math.sqrt(Math.max(0, 1 - c * c));
    _K2.copy(_H).addScaledVector(_D, l1 * c).addScaledVector(_P, l1 * s);
    turn(upper, _a.subVectors(_K, _H), _b.subVectors(_K2, _H));
    _K.setFromMatrixPosition(lower.matrixWorld); _A.setFromMatrixPosition(end.matrixWorld);
    _b.copy(_H).addScaledVector(_D, d).sub(_K);
    turn(lower, _a.subVectors(_A, _K), _b);
  }

  update(dt, body, world) {
    const { clips, group } = this;
    this.time += dt;
    const speed = body.speed;
    this.pace = dt ? this.pace + (speed - this.pace) * ease(12, dt) : speed;
    const pace = this.pace, going = smooth(0.08, 0.95, pace), run = smooth(1.8, 3.5, pace);

    // --- the phase of the step follows the ground covered
    const stride = clips.walk.stride * (1 - run) + clips.run.stride * run, was = this.phase;
    if (body.grounded) this.phase += speed * dt / stride;
    if (this.onStep && body.grounded && going > 0.5) for (const side of [0, 1]) if (Math.floor(this.phase - side / 2) > Math.floor(was - side / 2)) this.onStep(side);

    // --- mix the clips
    this.air += ((body.grounded ? 0 : 1) - this.air) * ease(body.grounded ? 16 : 10, dt);
    const air = this.air, leap = smooth(0.4, 2.5, pace) * 0.35 + 0.6, ground = 1 - air * leap;
    this.rot.fill(0); this.pos.fill(0);
    this.#mix(clips.idle, this.time / clips.idle.duration * 0.6, ground * (1 - going));
    this.#mix(clips.walk, this.phase + clips.walk.lands, ground * going * (1 - run));
    this.#mix(clips.run, this.phase + clips.run.lands, ground * going * run);
    this.#mix(clips.run, clips.run.lands - 0.07, air * leap);                    // both feet off the ground, one knee up
    const { bones, rot, pos } = this;
    for (let b = 0; b < bones.length; b++) {
      bones[b].quaternion.set(rot[b * 4], rot[b * 4 + 1], rot[b * 4 + 2], rot[b * 4 + 3]).normalize();
      bones[b].position.set(pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]);
    }

    // --- stand, turn and lean
    this.lean += (0.07 * run + 0.015 * going - this.lean) * ease(6, dt);
    this.bank += (Math.max(-0.16, Math.min(0.16, body.turn * pace * 0.018)) - this.bank) * ease(7, dt);
    group.position.copy(body.shown);
    group.rotation.set(this.lean, Math.PI - body.yaw, this.bank, 'YXZ');
    // on a web: hang along the rope, turned about the hand rather than the feet
    const web = body.web, on = !!(web?.on && !web.climbing);
    this.hang = dt ? this.hang + ((on ? 1 : 0) - this.hang) * ease(on ? 9 : 4, dt) : +on;
    if (this.hang > 0.01) {
      _c.copy(body.shown); _c.y += GRIP;
      _a.subVectors(web.anchor, _c).normalize();
      _hq.setFromUnitVectors(UP, _a);                  // along the rope, but never more than about 40 degrees over
      const tilt = 2 * Math.acos(Math.min(1, _hq.w));
      _hq.slerpQuaternions(_q0.identity(), _hq, this.hang * Math.min(0.8, 0.7 / Math.max(tilt, 1e-3)));
      group.quaternion.premultiply(_hq);
      group.position.copy(_c).sub(_b.set(0, GRIP, 0).applyQuaternion(_hq));
    }

    // --- land softly: a spring pushed down by the speed of the fall
    if (body.landed) { this.dipSpeed += Math.min(body.landed, 7) * 1.5; body.landed = 0; }
    for (let t = dt; t > 0; t -= 1 / 120) { const h = Math.min(t, 1 / 120); this.dipSpeed += (-190 * this.dip - 22 * this.dipSpeed) * h; this.dip += this.dipSpeed * h; }

    // --- feet on the ground they are over, the hips low enough for both legs to reach
    group.updateMatrixWorld(true);
    let low = 0;
    for (const leg of this.legs) {
      leg.foot.getWorldPosition(_a);
      const want = body.grounded ? Math.max(-0.3, Math.min(0.3, world.support(_a.x, _a.z, body.pos.y + 0.35) - body.shown.y)) : 0;
      leg.lift = dt ? leg.lift + (want - leg.lift) * ease(16, dt) : want;
      low = Math.min(low, leg.lift);
    }
    this.sink = dt ? this.sink + (low - this.sink) * ease(12, dt) : low;
    const down = this.sink - Math.max(-0.05, Math.min(this.dip, 0.3));
    if (Math.abs(down) >= 0.002 || this.legs.some(l => Math.abs(l.lift) >= 0.002)) {
      for (const leg of this.legs) this.#shift(leg.foot, leg.lift);
      this.#shift(this.hips, down);
      for (const leg of this.legs) this.#leg(leg, leg.foot.getWorldPosition(leg.to));
    }
    if (this.hang > 0.01) this.#hangPose(web, this.hang);
    const soar = !!(body.flying && !on);
    this.soar = dt ? this.soar + ((soar ? 1 : 0) - this.soar) * ease(soar ? 5 : 10, dt) : +soar;
    if (this.soar > 0.01 && this.hang < 0.99) this.#soarPose(this.soar * (1 - this.hang));
  }

  /** Flying after a web: arms spread wide, one knee drawn up and the other leg trailing. */
  #soarPose(k) {
    const { group } = this;
    this.legs.forEach((leg, i) => {
      const [x, y, z] = SPREAD[i];
      group.localToWorld(_c.set(x, y, z));
      leg.foot.getWorldPosition(_a);
      this.#move(leg.foot, _b.subVectors(_c, _a).multiplyScalar(k));
      this.#leg(leg, leg.foot.getWorldPosition(leg.to));
    });
    for (const side of [1, -1]) this.#reach(this.arms[side], group.localToWorld(_c.set(-side * 1.1, 1.62, -0.1)), k * 0.85);
  }

  /** On a web: knees drawn up, one arm straight up the rope, the other out for balance. k: 0..1 into the pose. */
  #hangPose(web, k) {
    const { group } = this, wave = Math.sin(this.time * 2.4) * 0.05;
    this.legs.forEach((leg, i) => {
      const [x, y, z] = TUCK[i];
      group.localToWorld(_c.set(x, y + (i ? -wave : wave), z));
      leg.foot.getWorldPosition(_a);
      this.#move(leg.foot, _b.subVectors(_c, _a).multiplyScalar(k));
      this.#leg(leg, leg.foot.getWorldPosition(leg.to));
    });
    const hand = web.hand;
    this.#reach(this.arms[hand], web.anchor, k);
    // the other arm: out to the side and down a little
    group.localToWorld(_c.set(hand * 0.9, 0.9, 0.25));
    this.#reach(this.arms[-hand], _c, k * 0.7);
  }

  /** Straighten an arm and point it at a world position, k of the way from the pose of the clips. */
  #reach({ upper, lower, wrist }, to, k) {
    _q0.copy(upper.quaternion); _q1.copy(lower.quaternion);
    const l = lower.quaternion, n = Math.hypot(l.y, l.w) || 1;
    l.set(0, l.y / n, 0, l.w / n);                    // straight at the elbow, keeping its twist
    upper.updateWorldMatrix(true, true);
    _H.setFromMatrixPosition(upper.matrixWorld); _A.setFromMatrixPosition(wrist.matrixWorld);
    turn(upper, _a.subVectors(_A, _H), _b.subVectors(to, _H));
    upper.quaternion.copy(_q0.slerp(upper.quaternion, k));
    lower.quaternion.copy(_q1.slerp(lower.quaternion, k));
    upper.updateWorldMatrix(false, true);
  }

  /** Where the web leaves the hand on side 1 (right) or -1 (left): a little beyond the wrist, along the forearm. */
  hand(side, target) {
    const { lower, wrist } = this.arms[side];
    wrist.getWorldPosition(target);
    lower.getWorldPosition(_a);
    return target.addScaledVector(_a.subVectors(target, _a).normalize(), 0.08);
  }

  /** Move a bone by a world offset. */
  #move(bone, d) {
    bone.parent.getWorldQuaternion(_pq).invert();
    _a.copy(d).applyQuaternion(_pq);
    bone.parent.getWorldScale(_c);
    bone.position.add(_a.divide(_c));
    bone.updateWorldMatrix(false, true);
  }

  /** Move a bone up by dy metres in the world. */
  #shift(bone, dy) {
    _a.set(0, dy, 0).applyQuaternion(bone.parent.getWorldQuaternion(_pq).invert());
    bone.position.add(_a);
    bone.updateWorldMatrix(false, true);
  }
}
