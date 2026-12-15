// slide.js: the slide record (batch 6): riding the MI building's Parabelrutschen on a mat, timed. docs/plans/6-slide.md.
//
//   SlideRide   the ride itself, pure (Node runs it in tools/check/slide.mjs): the mat slides along the tube's lowest
//               line under gravity, with Coulomb friction on the wall's push and a little air drag; the rider swings
//               up the wall in the curves, where the push of the wall and gravity have their sum
//   Slide       the player's side of it: the mat (taken from and put back on the table by the run-outs), getting in on
//               a platform, the push off, the ride with its camera, the slide out over the floor, standing up; the
//               clock and the records go to the UI (src/ui/slide.js), the speed to the sounds (src/audio/slide.js)
//
// Keys, on foot: E at the table takes a mat or puts it back; E on a platform with a mat gets in. In the tube: W or Space
// pushes off; then W lies back (a little faster), S brakes with hands and heels, A and D lean; V changes the view
// (behind, the tube opened round the rider; or inside it); E before the push climbs out again. E elsewhere stays the
// bike's: it cannot come into the hall (the hall is a building on the ground raster, where it is never called to).
import * as THREE from 'three';
import { slidePath, sampleAt, platformSpot, SLIDES, MATS, NF, TUBE_R, FLOOR } from '../world/magistrale.js';

export const G = 9.81;
export const MU = 0.3;                                 // mat on polished steel (docs/plans/6-slide.md: 4.9 s, as filmed)
export const MU_BACK = 0.27;                           // lying back: the mat lies flat, the weight spread
export const MU_BRAKE = 0.75;                          // hands and heels on the wall
export const MU_FLOOR = 0.45;                          // the mat on the hall's stone floor
export const DRAG = 0.004, DRAG_BACK = 0.0025;         // air, per metre (a k v^2 with k = rho Cd A / 2m)
export const PUSH = 1.0, PUSH_HARD = 1.4;              // m/s: the push off, gentle or with both hands (Shift)
export const CREEP = 0.35;                             // m/s: stopped in the tube, the rider shuffles on
const SEAT = 0.03;                                     // the mat's thickness: the rider sits this far in from the wall

/** One ride down one slide, in its own steps; nothing of the world but the path. */
export class SlideRide {
  constructor(path) { this.p = path; this.q = {}; this.reset(); }

  reset() {
    Object.assign(this, { s: 0.15, v: 0, t: 0, roll: 0, rollV: 0, phase: 'ready', time: null, out: 0, n: 0, g: 1, braking: 0 });
    return this;
  }

  /** Push off: the clock starts. */
  push(hard = false) { this.v = hard ? PUSH_HARD : PUSH; this.phase = 'tube'; this.t = 0; }

  /**
   * @param {number} dt
   * @param {{ back?: boolean, brake?: boolean, lean?: number }} c  lean -1 (left) .. 1 (right)
   * phases: ready, tube, trough, floor (out of the trough: on the floor, time set), stop
   */
  step(dt, { back = false, brake = false, lean = 0 } = {}) {
    const { p, q } = this;
    if (this.phase === 'ready' || this.phase === 'stop') return this;
    this.t += dt;
    this.braking = brake ? 1 : 0;
    if (this.phase === 'floor') {
      this.v = Math.max(0, this.v - (MU_FLOOR * G + DRAG * this.v * this.v) * dt);
      this.out += this.v * dt;
      this.roll *= Math.exp(-6 * dt); this.rollV = 0;
      if (this.v <= 0) this.phase = 'stop';
      return this;
    }
    sampleAt(p, this.s, q);
    // gravity along the line, and across it; what the wall must push (per kg) to keep the mat on the line
    const v = this.v, gT = -G * q.ty;
    const gx = G * q.ty * q.tx, gy = -G + G * q.ty * q.ty, gz = G * q.ty * q.tz;   // g minus its part along the line
    const ex = gx - v * v * q.cx, ey = gy - v * v * q.cy, ez = gz - v * v * q.cz;   // what the rider feels across the line
    const N = Math.hypot(ex, ey, ez);
    this.n = N; this.g = N / G;
    const mu = brake ? MU_BRAKE : back ? MU_BACK : MU, drag = back ? DRAG_BACK : DRAG;
    this.v = Math.max(0, v + (gT - mu * N - drag * v * v) * dt);
    if (this.v < CREEP && this.phase !== 'floor') this.v = CREEP;
    this.s += this.v * dt;
    // where round the tube that pull points: 0 at the bottom, positive up the right-hand wall
    const sx = q.ty * q.uz - q.tz * q.uy, sy = q.tz * q.ux - q.tx * q.uz, sz = q.tx * q.uy - q.ty * q.ux, sl = Math.hypot(sx, sy, sz) || 1;
    const across = (ex * sx + ey * sy + ez * sz) / sl, down = -(ex * q.ux + ey * q.uy + ez * q.uz);
    let want = Math.atan2(across, Math.max(down, 1e-3)) + lean * 0.22;
    if (this.phase === 'trough') want = Math.max(-0.9, Math.min(0.9, want));
    // a damped swing towards it (the mat does not jump to the new bottom at once)
    this.rollV += (36 * (want - this.roll) - 8 * this.rollV) * dt;
    this.roll += this.rollV * dt;
    if (this.phase === 'tube' && this.s >= p.mouth) this.phase = 'trough';
    if (this.s >= p.end) { this.time = this.t - (this.s - p.end) / Math.max(this.v, 1e-3); this.out = this.s - p.end; this.s = p.end; this.phase = 'floor'; }   // the moment it crossed
    return this;
  }
}

const smooth = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const ENTER = 0.9, RISE = 0.7, CLIMB = 0.6;           // s: getting in, standing up after, climbing out before the push
const NEAR_TABLE = 1.6, NEAR_START = 1.3;              // m
const CARD = 9;                                        // s of game time the record card stays up
const _m = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _v = new THREE.Vector3();
const _w = new THREE.Vector3(), _q = new THREE.Quaternion();

/**
 * The player's slides. Plugs into Player (src/player/index.js: player.slide): interact() before the bike's E, update()
 * in place of walking while active, after() once the avatar is posed.
 * meshes: src/world/slides.js; ui: src/ui/slide.js (prompt, clock, card); sound: app.audio.slide (src/audio/slide.js).
 */
export class Slide {
  constructor({ player, meshes = null, ui = null, mode = 'chase' }) {
    Object.assign(this, { player, meshes, ui, mode, sound: null });
    this.paths = SLIDES.map((_, i) => slidePath(i, 0.05));
    this.rides = this.paths.map(p => new SlideRide(p));
    this.state = 'off';                                // off | enter | ready | climb | ride | rise
    this.i = 0;                                        // which slide
    this.t = 0;                                        // time in the state
    this.carrying = false;                             // the walker holds a mat
    this.stack = 8;                                    // mats on the table
    this.frame = new THREE.Matrix4();                  // the rider's frame (x forward, y up, z right), for the avatar
    this.stand = { x: 0, y: 0, z: 0, yaw: 0 };         // where the rider stood or will stand
    this.cam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), yaw: 0, pitch: 0, idle: 9, fov: 64, init: false };
    this.viewKey = false;
    this.last = null;                                  // the last finished run: { slide, time }
    this.cardAge = null;                               // s the record card has been up
    const [tx, tz] = NF.w(...MATS.at);
    this.table = { x: tx, y: MATS.top, z: tz };
  }

  get active() { return this.state !== 'off'; }
  get ride() { return this.rides[this.i]; }
  get riding() { return this.state === 'ride'; }

  /** Which slide's platform the walker stands on (within reach of the start), or -1. */
  platformAt(p) {
    for (let i = 0; i < SLIDES.length; i++) {
      const s = platformSpot(i);
      if (Math.hypot(p.x - s.x, p.z - s.z) < NEAR_START && Math.abs(p.y - s.y) < 0.5) return i;
    }
    return -1;
  }
  nearTable(p) { return Math.hypot(p.x - this.table.x, p.z - this.table.z) < NEAR_TABLE && Math.abs(p.y - FLOOR) < 0.6; }

  /** E. Returns what it did ('mat', 'in', 'out', 'need-mat') or null when it is not the slides' (then the bike's). */
  interact() {
    const pl = this.player;
    if (pl.free) return null;
    if (this.state === 'ready') { this.#climbOut(); return 'out'; }
    if (this.active || pl.state !== 'walk') return null;
    const p = pl.body.pos;
    if (this.nearTable(p)) {
      // the bike, if it stands nearer, keeps its E
      const b = pl.bike?.pos;
      if (b && Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(this.table.x - p.x, this.table.z - p.z) - 0.2) return null;
      if (this.carrying) { this.carrying = false; this.stack++; } else if (this.stack > 0) { this.carrying = true; this.stack--; }
      this.meshes?.setStack(this.stack);
      return 'mat';
    }
    const i = this.platformAt(p);
    if (i < 0) return null;
    if (!this.carrying) { this.ui?.flash('Take a mat from the table by the run-outs first'); return 'need-mat'; }
    this.start(i);
    return 'in';
  }

  /** Get into slide i at once from where the walker stands (the debug handles call it from anywhere). */
  start(i) {
    const pl = this.player, b = pl.body;
    this.i = i;
    this.ride.reset();
    this.carrying = true;
    Object.assign(this.stand, { x: b.pos.x, y: b.pos.y, z: b.pos.z, yaw: b.yaw });
    this.state = 'enter'; this.t = 0;
    this.cam.init = false; this.cam.yaw = 0; this.cam.pitch = 0;
    this.#pose(0);
  }

  /** Away at once (a teleport, unstuck, the free camera): the ride is lost, the mat stays in hand. */
  cancel() {
    if (!this.active) return;
    this.state = 'off';
    this.meshes?.ride(null);
    this.meshes?.cut(null);
    this.ui?.clock(null);
    this.sound?.update(null);
    this.avatarVisible = true;
  }

  #climbOut() { this.state = 'climb'; this.t = 0; }

  /** One frame while active: the controls, the ride, the body, the camera. */
  update(dt, look = { x: 0, y: 0 }) {
    const pl = this.player, input = pl.input, r = this.ride;
    this.t += dt;
    const m = input.move, v = input.has?.('KeyV') ?? false;
    if (v && !this.viewKey) this.mode = this.mode === 'chase' ? 'inside' : 'chase';
    this.viewKey = v;
    if (this.state === 'enter' && this.t >= ENTER) { this.state = 'ready'; this.t = 0; }
    else if (this.state === 'ready' && (m.y > 0.5 || input.pressed('jump'))) {
      r.push(input.run);
      this.state = 'ride'; this.t = 0;
      this.sound?.push();
    } else if (this.state === 'climb' && this.t >= CLIMB) {
      this.state = 'off';
      this.meshes?.ride(null);
      this.meshes?.cut(null);
      this.ui?.clock(null);
      this.avatarVisible = true;
      pl.put(this.stand, this.stand.yaw, -0.2);
      return;
    }
    if (this.state === 'ride') {
      const was = r.phase;
      r.step(dt, { back: m.y > 0.5, brake: m.y < -0.5, lean: m.x });
      if (was !== 'floor' && r.phase === 'floor') this.#finish();
      if (r.phase === 'floor' && this.#blocked()) { r.v = 0; r.phase = 'stop'; }
      if (r.phase === 'stop') { this.state = 'rise'; this.t = 0; this.#standSpot(); this.sound?.stop(); }
    } else if (this.state === 'rise' && this.t >= RISE) {
      this.state = 'off';
      this.meshes?.ride(null);
      this.meshes?.cut(null);
      this.ui?.clock(null);
      this.sound?.update(null);
      this.avatarVisible = true;
      pl.put(this.stand, this.stand.yaw, -0.25);
      pl.follow.yaw = this.cam.yawWorld ?? this.stand.yaw;
      return;
    }
    this.ui?.clock(this.state === 'ride' && r.phase !== 'floor' ? r.t : this.state === 'ride' || this.state === 'rise' ? r.time : null, r.time != null);
    this.#pose(dt);
    this.#camera(dt, look);
    this.sound?.update(this.state === 'ride' ? { speed: r.v, inTube: r.phase === 'tube', braking: r.braking, phase: r.phase, g: r.g } : null);
  }

  /** The run is over the line at the trough's end: the time is kept. */
  #finish() {
    const r = this.ride;
    this.last = { slide: SLIDES[this.i].id, time: r.time };
    this.ui?.finish(SLIDES[this.i].id, r.time);
    this.cardAge = 0;
    this.sound?.land(r.v);
  }

  /** On the floor after the trough: something in the way stops the mat. */
  #blocked() {
    const b = this.player.body, w = this.player.world;
    _v.copy(b.pos);
    return w.pushOut(_v, 0.3, b.pos.y + 0.35, b.pos.y + 1.2) > 0.02;
  }

  #standSpot() {
    const b = this.player.body;
    Object.assign(this.stand, { x: b.pos.x, y: this.player.world.support(b.pos.x, b.pos.z, b.pos.y + 0.3), z: b.pos.z, yaw: b.yaw });
  }

  /** The rider's frame on the mat, the body (for the map, the ears, sim.where) and the avatar's pose. */
  #pose(dt) {
    const pl = this.player, r = this.ride, p = r.p, q = {};
    const s = this.state === 'enter' || this.state === 'ready' || this.state === 'climb' ? 0.15 : r.s;
    sampleAt(p, Math.min(s, p.end), q);
    _x.set(q.tx, q.ty, q.tz);
    const up = _y.set(q.ux, q.uy, q.uz), side = _z.crossVectors(_x, up).normalize();
    const roll = r.roll, out = this.state === 'ride' && r.phase === 'floor' || this.state === 'rise' && r.phase !== 'ready';
    // the contact point on the wall, and the rider's up: towards the tube's middle
    const R = TUBE_R - SEAT;
    const cx = q.x + q.ux * TUBE_R, cy = q.y + q.uy * TUBE_R, cz = q.z + q.uz * TUBE_R;
    const px = cx + R * (Math.sin(roll) * side.x - Math.cos(roll) * up.x), py = cy + R * (Math.sin(roll) * side.y - Math.cos(roll) * up.y), pz = cz + R * (Math.sin(roll) * side.z - Math.cos(roll) * up.z);
    _w.set(Math.cos(roll) * up.x - Math.sin(roll) * side.x, Math.cos(roll) * up.y - Math.sin(roll) * side.y, Math.cos(roll) * up.z - Math.sin(roll) * side.z);
    let X = px, Y = py, Z = pz;
    if (out) {                                         // out on the floor: straight on from the trough's end, level
      const h = Math.hypot(q.tx, q.tz) || 1;
      _x.set(q.tx / h, 0, q.tz / h); _w.set(0, 1, 0);
      X = q.x + _x.x * r.out; Z = q.z + _x.z * r.out;
      Y = pl.world.support(X, Z, q.y + 0.3) + 0.01;
    }
    _z.crossVectors(_x, _w).normalize();
    _y.crossVectors(_z, _x).normalize();
    this.frame.makeBasis(_x, _y, _z).setPosition(X, Y, Z);
    this.seat = { x: X, y: Y, z: Z, up: _y.clone(), fwd: _x.clone() };
    // the body: at the seat (the map, the minimap, the ears)
    const b = pl.body, yaw = Math.atan2(_x.x, -_x.z);
    b.prev.copy(b.pos);
    b.pos.set(X, Y, Z); b.shown.copy(b.pos);
    const speed = this.state === 'ride' ? r.v : 0;
    b.vel.set(_x.x * speed, _x.y * speed, _x.z * speed);
    b.yaw = yaw; b.grounded = true; b.turn = 0;
    // the avatar: in from the platform, on the mat, up again on the floor
    let blend = 1;
    if (this.state === 'enter') blend = smooth(0, ENTER, this.t);
    else if (this.state === 'climb') blend = 1 - smooth(0, CLIMB, this.t);
    else if (this.state === 'rise') blend = 1 - smooth(0.1, RISE, this.t);
    const stand = this.state === 'rise' ? { ...this.stand, yaw } : this.stand;
    const lean = this.state === 'ride' ? (pl.input.move.y > 0.5 ? -0.75 : pl.input.move.y < -0.5 ? 0.15 : -0.35) : this.state === 'ready' ? 0 : -0.2;
    this.back = (this.back ?? lean) + (lean - (this.back ?? lean)) * (dt ? 1 - Math.exp(-5 * dt) : 1);
    const braking = this.state === 'ride' && r.braking;
    if (pl.avatar) {
      pl.avatar.ride(dt, {
        frame: this.frame, blend, side: 1, stand, hips: HIPS, back: this.back,
        pedals: braking ? FEET_BRAKE : FEET, grips: braking ? HANDS_BRAKE : HANDS, toe: TOE, bell: 0,
      });
    }
    this.meshes?.ride({ frame: this.frame, i: this.i, s: r.s, show: this.state !== 'enter' || this.t > ENTER * 0.4 });
  }

  /** The camera: behind and above the rider (the tube opened round them), or inside the tube. */
  #camera(dt, look) {
    const pl = this.player, c = this.cam, r = this.ride, p = r.p, q = {}, k = rate => (dt ? 1 - Math.exp(-rate * dt) : 1);
    const st = this.seat, inside = this.mode === 'inside' && (this.state === 'ride' && r.phase !== 'floor' || this.state === 'ready');
    if (look.x || look.y) c.idle = 0; else c.idle += dt;
    c.yaw += look.x; c.pitch = Math.max(-0.9, Math.min(0.9, c.pitch + look.y));
    if (c.idle > 1.2) { c.yaw *= 1 - k(1.5); c.pitch *= 1 - k(1.5); }
    const speed = this.state === 'ride' ? r.v : 0, fast = smooth(1.5, 10, speed);
    let want, aim, fov;
    if (inside) {
      // just behind the head, in the tube's middle, looking down the line a few metres ahead; it rolls with the rider
      want = _v.set(st.x, st.y, st.z).addScaledVector(st.up, 0.62).addScaledVector(st.fwd, -0.15);
      sampleAt(p, Math.min(r.s + 4, p.end), q);
      aim = _w.set(q.x + q.ux * TUBE_R * 0.9, q.y + q.uy * TUBE_R * 0.9, q.z + q.uz * TUBE_R * 0.9);
      fov = 74 + 22 * fast;
    } else {
      // 3.2 m back along the tube (before the start: back along its first direction) and 1.1 m up
      const back = 3.4, sb = r.s - back;
      sampleAt(p, Math.max(sb, 0), q);
      want = _v.set(q.x + q.ux * TUBE_R, q.y + q.uy * TUBE_R, q.z + q.uz * TUBE_R);
      if (sb < 0) want.addScaledVector(_x.set(q.tx, q.ty, q.tz), sb);
      if (this.state === 'enter' || this.state === 'climb' || this.state === 'ready') want.y += 0.3;
      want.y += 1.15;
      if (r.phase === 'floor' || this.state === 'rise') {
        // out on the floor: the camera stays where the trough ended, turning to watch
        sampleAt(p, p.end - 2.5, q);
        want.set(q.x, q.y + 2.0, q.z);
      }
      aim = _w.set(st.x, st.y, st.z).addScaledVector(st.up, 0.55).addScaledVector(st.fwd, 2.2);
      fov = 64 + 16 * fast;
    }
    if (!c.init || inside !== c.inside) { c.pos.copy(want); c.look.copy(aim); c.init = true; c.inside = inside; }
    c.pos.lerp(want, inside ? 1 : k(9));
    c.look.lerp(aim, inside ? 1 : k(12));
    // the mouse turns the view about the camera (yaw, pitch on top of the aim)
    const cam = pl.camera, d = _y.subVectors(c.look, c.pos).normalize();
    let yaw = Math.atan2(d.x, -d.z) + c.yaw, pitch = Math.asin(Math.max(-1, Math.min(1, d.y))) + c.pitch;
    pitch = Math.max(-1.45, Math.min(1.45, pitch));
    cam.position.copy(c.pos);
    if (inside) {
      // roll with the rider: the up of the rider's frame
      _z.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
      _m.lookAt(cam.position, _x.copy(cam.position).add(_z), _y.copy(st.up).lerp(_v.set(0, 1, 0), 0.35).normalize());
      cam.quaternion.setFromRotationMatrix(_m);
    } else cam.rotation.set(pitch, -yaw, 0, 'YXZ');
    // a few millimetres of rumble at speed, over the tube's seams
    if (this.state === 'ride' && r.phase !== 'floor' && speed > 3) {
      const a = 0.004 * fast, t = r.t * 37;
      _q.setFromAxisAngle(_x.set(0, 0, 1), Math.sin(t) * a * 2);
      cam.quaternion.multiply(_q);
      cam.position.y += Math.sin(t * 1.7) * a * 2;
    }
    c.fov += (fov - c.fov) * k(4);
    if (Math.abs(cam.fov - c.fov) > 0.01) { cam.fov = c.fov; cam.updateProjectionMatrix(); }
    c.yawWorld = yaw;
    // the tube opens round the line from the camera to the rider (not from inside; not once the camera is past the mouth)
    const open = !inside && (this.state !== 'ride' && this.state !== 'rise' || r.phase !== 'floor' && r.s - 3.4 < p.mouth + 0.5);
    this.meshes?.cut(open ? cam.position : null, _w.set(st.x, st.y, st.z).addScaledVector(st.up, 0.45));
    this.avatarVisible = !inside;
  }

  /** After the avatar is posed (walking too): the mat in the walker's hand, the line that says what E does, the card. */
  after(dt = 0) {
    this.ui?.prompt(this.prompt());
    if (this.cardAge !== null && (this.cardAge += dt) > CARD) { this.cardAge = null; this.ui?.hideCard(); }
    if (!this.meshes) return;
    const pl = this.player;
    if (this.carrying && !this.active && !pl.riding && !pl.free && pl.avatar) this.meshes.carry(pl.avatar);
    else this.meshes.carry(null);
  }

  /** The line under the screen: what E does here. */
  prompt() {
    const pl = this.player;
    if (pl.free) return null;
    if (this.state === 'ready') return [['W', 'Space'], 'push off', ['S'], 'brake on the way', ['V'], 'view', ['E'], 'climb out'];
    if (this.state === 'ride') return null;
    if (this.active || pl.state !== 'walk') return null;
    const p = pl.body.pos;
    if (this.nearTable(p)) return this.carrying ? [['E'], 'put the mat back'] : this.stack ? [['E'], 'take a mat'] : ['No mats left'];
    const i = this.platformAt(p);
    if (i >= 0) return this.carrying ? [['E'], `get into the ${SLIDES[i].id} slide`] : ['Take a mat from the table by the run-outs first'];
    return null;
  }
}

// the rider on the mat (frame: x forward, y up, z right): hips just over the mat, legs out ahead, hands beside the hips
// (on the walls when braking)
const HIPS = new THREE.Vector3(0.0, 0.12, 0);
const FEET = [new THREE.Vector3(0.88, 0.07, -0.11), new THREE.Vector3(0.88, 0.07, 0.11)];
const FEET_BRAKE = [new THREE.Vector3(0.7, 0.12, -0.3), new THREE.Vector3(0.7, 0.12, 0.3)];
const HANDS = [new THREE.Vector3(0.02, 0.09, -0.26), new THREE.Vector3(0.02, 0.09, 0.26)];
const HANDS_BRAKE = [new THREE.Vector3(0.15, 0.3, -0.42), new THREE.Vector3(0.15, 0.3, 0.42)];
const TOE = [-0.35, -0.35];

/** A tidy object for the checks: the time a ride takes with the given controls held all the way (no frames, no world). */
export function rideTime(i, controls = {}, { push = false, dt = 1 / 120, path = slidePath(i, 0.05) } = {}) {
  const r = new SlideRide(path);
  r.push(push);
  let vmax = 0, gmax = 0, mouth = null, guard = 0;
  while (r.phase !== 'floor' && r.phase !== 'stop' && guard++ < 1e5) {
    r.step(dt, controls);
    vmax = Math.max(vmax, r.v); gmax = Math.max(gmax, r.g);
    if (mouth === null && r.phase === 'trough') mouth = { t: r.t, v: r.v };
  }
  const end = { time: r.time, v: r.v };
  while (r.phase === 'floor' && guard++ < 2e5) r.step(dt, controls);
  return { time: end.time, endSpeed: end.v, mouth, vmax, gmax, slideOut: r.out };
}
