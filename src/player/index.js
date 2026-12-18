// index.js: the player: input, body, avatar and camera, put together, and the MyRadl bike they ride.
//
// Click to hold the mouse, WASD or the arrows to walk, Shift to run, Space to jump, the wheel to stand closer or
// further back. With ?debug, F lets go of the player and flies (Space up, C down); F again drops the player there.
//
// The bike (batch 4b.2): there is one, and it stays where it was left. E near it, facing it, gets on (0.6 s); E while
// riding brakes and gets off to the left once slower than 1.5 m/s (0.5 s), and the bike stands on its kickstand. E
// anywhere else calls it: it dissolves and comes back beside the player, to the right (0.4 s). On it, W pedals (Shift
// harder), S brakes and then rolls back, A and D steer, Space hops, Q rings the bell. States: walk, mount, ride,
// dismount. While riding, `body` follows the saddle, so everything that follows the walker (the camera, the map, the
// unstuck trail, sim.where) follows the rider.
//
// The slides (batch 6, src/player/slide.js): `slide`, when set, gets E first (the mat table, the start platforms) and,
// while active, moves the body, the camera and the avatar in place of walking.
//
// Hooks: onPlace(fn) hears every teleport, unstuck and placing; onRide(fn) hears getting on and off (true, false);
// bike.on('bell' | 'crash' | 'land' | 'hop' | 'cover') for the sounds; unstuck(fits) takes a test for the spot.
import * as THREE from 'three';
import { Swing } from './swing.js';
import { Body, RADIUS } from './body.js';
import { FollowCamera, FreeCamera } from './camera.js';
import { Input } from './input.js';
import { SafeTrail, inPit } from './safe.js';
import { BikeBody, WHEELBASE } from './bike.js';
import { besideBike, getOffSpot, callSpot, sideOf, axisDistance, SADDLE, REACH_E } from './riding.js';
import { grip, steered, pedalSpots } from '../world/bike.js';

const DEG = Math.PI / 180;
const ON = 0.45;                                       // s: from standing beside the bike to the saddle
const OFF = 0.5;                                       // s: from the saddle to standing beside it
const CALL = 0.4;                                      // s: the dissolve, out and in again
const SLOW = 1.5;                                      // m/s: E brakes until this slow, then the rider gets off
const PARKED = { lean: -8 * DEG, steer: -0.22 };       // on the kickstand: leaning left, the bars turned a little
const FACING = 80 * DEG;                               // E gets on when the bike is within this of where the player looks
// the rider on the bike (model frame: x forward, y up, z right): hip joints, back, and where they stand on the pedals
const SEAT = new THREE.Vector3(-0.40, 0.985, 0), STAND = new THREE.Vector3(-0.27, 1.11, 0);
const HAND = new THREE.Vector3(-0.065, 0.045, 0);      // the wrist from the grip's middle
const smooth = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const wrap = a => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI;
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3();

export class Player {
  constructor({ camera, dom, world, avatar, bikeModel = null, debug = false }) {
    Object.assign(this, { world, avatar, bikeModel, debug, free: false });
    this.camera = camera;
    this.input = new Input(dom);
    this.body = new Body(world);
    this.web = this.body.web = new Swing(world);
    this.webAim = false;
    this.webHeld = false;
    this.aimClock = this.miss = 0;
    this.webDir = new THREE.Vector3();
    this.follow = new FollowCamera(camera, world);
    this.flight = new FreeCamera(camera, world.terrain);
    this.safe = new SafeTrail(world);
    this.placed = [];
    this.onPlace(() => { this.aim = null; this.aimClock = this.miss = 0; this.webHeld = this.input.web; });
    this.rides = [];

    // --- the bike
    this.bike = new BikeBody(world);
    this.state = 'walk';                               // walk | mount | ride | dismount
    this.anim = null;                                  // the running change of state: { t, ... }
    this.calling = null;                               // the dissolve: { t, to }
    this.leaving = false;                              // E pressed while riding: braking to get off
    this.on = 0;                                       // 0 walking .. 1 riding, eased (camera, map)
    this.look = { lean: PARKED.lean, steer: PARKED.steer, stand: 1, fade: 1, bell: 0, up: 0, rock: 0 };
    this.frame = new THREE.Matrix4();                  // the bike's frame in the world, as drawn
    this.grips = [new THREE.Vector3(), new THREE.Vector3()];
    this.pedals = [new THREE.Vector3(), new THREE.Vector3()];
    this.hips = new THREE.Vector3();
    this.bike.on('bell', () => { this.look.bell = 1e-3; });
    this.bike.on('crash', ({ lost }) => this.follow.knock(lost / 6));
  }

  /** fn({ x, y, z, yaw, why, riding }) after the player is put somewhere: why is 'place' (a teleport, the start) or 'unstuck'. */
  onPlace(fn) { this.placed.push(fn); }

  /** fn(riding) when the player gets on (true, as getting on starts) and off (false, once standing). */
  onRide(fn) { this.rides.push(fn); }

  get view() { return this.free ? this.flight : this.follow; }
  get riding() { return this.state === 'ride' || this.state === 'mount' || this.state === 'dismount'; }

  /** Put the player at the free spot nearest to x, z (not in a stair pit), looking along yaw (radians), the camera behind. */
  place(x, z, yaw = this.body.yaw, pitch) {
    this.#settle();
    if (this.state === 'ride') {                       // the bike comes along, if it has room there
      const s = this.bike.findSpot(x, z, yaw, 12);
      if (s) { this.safe.clear(); return this.#putRiding(s, pitch, 'place'); }
      this.#getOff(true);
    }
    const s = this.world.freeSpot(x, z, RADIUS, 1.8, (px, py, pz) => !inPit(this.world, px, pz));
    this.safe.clear();
    return this.put(s, yaw, pitch, 'place');
  }

  /** Put the player exactly at s { x, y, z } (on foot). */
  put(s, yaw = this.body.yaw, pitch, why = 'place') {
    this.#settle();
    if (this.riding) this.#getOff(true);
    this.free = false;
    this.body.place(s.x, s.y, s.z, yaw);
    this.follow.snap(this.body, yaw, pitch);
    this.avatar?.update(0, this.body, this.world);
    if (this.avatar) this.avatar.group.visible = true;
    for (const fn of this.placed) fn({ x: s.x, y: s.y, z: s.z, yaw, why, riding: false });
    return s;
  }

  /**
   * Out of a spot the player cannot leave: back along the trail of good spots, or to the nearest free one (safe.js).
   * fits(x, y, z, yaw), if given, must accept the spot as well; while riding, the bike must fit there. The camera keeps
   * its direction.
   */
  unstuck(fits = null) {
    if (this.lecture?.inside) return this.lecture.leave();
    this.#settle();
    if (this.state === 'ride') {
      // the trail holds the saddle's spot: the bike's middle is a third of a metre ahead of it
      const mid = (x, z, yaw) => [x - Math.sin(yaw) * SADDLE, z + Math.cos(yaw) * SADDLE];
      const ok = (x, y, z, yaw) => { const [mx, mz] = mid(x, z, yaw); return this.bike.fits(mx, y, mz, yaw) && (!fits || fits(x, y, z, yaw)); };
      const s = this.safe.unstuck(this.body, ok);
      const [mx, mz] = mid(s.x, s.z, s.yaw);
      if (this.bike.fits(mx, s.y, mz, s.yaw)) { this.#putRiding({ x: mx, y: s.y, z: mz, yaw: s.yaw }, this.follow.pitch, 'unstuck'); return s; }
      this.#getOff(true);
    }
    const s = this.safe.unstuck(this.body, fits);
    this.put(s, s.yaw, this.follow.pitch, 'unstuck');
    return s;
  }

  /** Let go of the player and hold the camera at a point. */
  fly(x, y, z, yaw = this.view.yaw, pitch = this.view.pitch) {
    if (this.lecture?.inside) this.lecture.leave();
    this.#settle();
    this.web.release(this.body);
    this.free = true;
    this.camera.position.set(x, y, z);
    this.flight.set(yaw, pitch);
  }

  // ---------------------------------------------------------------- the bike

  /** Stand the bike at the spot nearest to x, z that fits it, facing yaw; on its kickstand. Returns the spot or null. */
  parkBike(x, z, yaw = this.bike.yaw, far = 12) {
    if (this.riding) { this.#settle(); this.#getOff(true); }
    const s = this.bike.findSpot(x, z, yaw, far);
    if (!s) return null;
    this.bike.place(s.x, s.y, s.z, s.yaw);
    Object.assign(this.look, { lean: PARKED.lean, steer: PARKED.steer, stand: 1, fade: 1 });
    this.calling = null;
    this.#poseBike(0);
    return s;
  }

  /** Get on at once (no walking up to it), the camera back behind the rider: for the debug handles and screenshots. */
  mount() {
    this.#settle();
    if (this.state !== 'walk') return false;
    this.#startMount(true);
    this.#settle();
    if (this.free) this.#putRiding({ x: this.bike.pos.x, y: this.bike.pos.y, z: this.bike.pos.z, yaw: this.bike.yaw }, this.follow.pitch, 'place');
    return true;
  }

  /** E: get on, get off, or call the bike, as fits where the player is. */
  interact() {
    if (this.free || this.web.on || this.body.flying) return null;
    const room = this.lecture?.interact();
    if (room) return room;
    const desk = this.study?.interact();
    if (desk) return desk;
    const transfer = this.station?.interact();
    if (transfer) return transfer;
    const slid = this.slide?.interact();                // batch 6: the mats and the slides' platforms
    if (slid) return slid;
    if (this.state === 'ride') { this.leaving = true; return 'off'; }
    if (this.state !== 'walk' || this.calling) return null;
    if (this.#near()) { this.#startMount(false); return 'on'; }
    const to = callSpot(this.bike, this.body.pos, this.follow.yaw);
    if (!to) return null;
    this.calling = { t: 0, to, moved: false };
    return 'call';
  }

  /** Whether the walker is close to the bike and looking or facing towards it. */
  #near() {
    const b = this.bike.pos, p = this.body.pos, d = axisDistance(p.x, p.z, b, this.bike.yaw);
    if (d > REACH_E || Math.abs(this.bike.pos.y - p.y) > 1) return false;
    if (d < 0.9) return true;
    const to = Math.atan2(b.x - p.x, -(b.z - p.z));
    return Math.abs(wrap(to - this.follow.yaw)) < FACING || Math.abs(wrap(to - this.body.yaw)) < FACING;
  }

  #startMount(now) {
    const b = this.bike, p = this.body.pos, side = sideOf(b, p.x, p.z), spot = besideBike(b, side);
    const y = this.world.support(spot.x, spot.z, b.pos.y + 0.35);
    const d = Math.hypot(spot.x - p.x, spot.z - p.z);
    this.anim = { t: 0, walk: now ? 0 : Math.min(1.2, 0.15 + d / 2.4), side, from: { x: p.x, y: p.y, z: p.z, yaw: this.body.yaw }, spot: { x: spot.x, y, z: spot.z } };
    this.state = 'mount';
    this.calling = null;
    this.look.fade = 1;
    for (const fn of this.rides) fn(true);
  }

  #startDismount() {
    const b = this.bike;
    // where the bike will stop (it brakes through the half second), and which side the rider can step off on there
    const fx = Math.sin(b.yaw), fz = -Math.cos(b.yaw), ahead = b.v * b.v / (2 * 3.5);
    const keep = b.pos.clone();
    b.pos.x += fx * ahead; b.pos.z += fz * ahead;
    const spot = getOffSpot(this.world, b);
    b.pos.copy(keep);
    this.anim = { t: 0, side: spot?.side ?? 1 };
    this.state = 'dismount';
    this.leaving = false;
  }

  /** Off the bike: standing beside it (or at the nearest free spot), the bike on its stand. `now`: no animation. */
  #getOff(now = false) {
    const b = this.bike, prefer = this.anim?.side ?? 1;
    b.v = 0;
    let spot = getOffSpot(this.world, b);
    if (spot && spot.side !== prefer) {                // the side chosen when getting off began, if it is still free
      const s = besideBike(b, prefer), y = this.world.support(s.x, s.z, b.pos.y + 0.35);
      if (Math.abs(y - b.pos.y) <= 0.36 && !this.world.isWater(s.x, s.z) && this.#standable(s.x, y, s.z)) spot = { ...s, y };
    }
    spot ??= this.world.freeSpot(b.pos.x, b.pos.z, RADIUS, 1.8, (px, py, pz) => !inPit(this.world, px, pz));
    this.state = 'walk';
    this.anim = null;
    this.leaving = false;
    this.body.place(spot.x, spot.y, spot.z, b.yaw);
    Object.assign(this.look, { lean: PARKED.lean, steer: b.steer, stand: 1, up: 0, rock: 0 });
    if (now) this.on = 0;
    for (const fn of this.rides) fn(false);
  }

  #standable(x, y, z) {
    _p.set(x, y, z);
    return !inPit(this.world, x, z) && !this.world.indoors(x, y + 0.9, z) && this.world.pushOut(_p, RADIUS, y + 0.35, y + 1.84) < 0.01;
  }

  /** Riding, put down at s { x, y, z, yaw } (the bike's middle). */
  #putRiding(s, pitch, why) {
    this.free = false;
    this.bike.place(s.x, s.y, s.z, s.yaw);
    Object.assign(this.look, { lean: 0, steer: 0, stand: 0, fade: 1 });
    this.#follow();
    this.follow.snap(this.body, s.yaw, pitch, { on: 1, rate: 0 });
    this.#poseBike(0);
    this.#poseRider(0);
    for (const fn of this.placed) fn({ x: this.body.pos.x, y: this.body.pos.y, z: this.body.pos.z, yaw: s.yaw, why, riding: true });
    return { x: this.body.pos.x, y: this.body.pos.y, z: this.body.pos.z };
  }

  /** Finish a change of state at once (before a teleport, a fly, unstuck). */
  #settle() {
    this.slide?.cancel();                              // batch 6: off the slide
    if (this.calling) { const { to } = this.calling; this.bike.place(to.x, to.y, to.z, to.yaw); this.calling = null; this.look.fade = 1; this.look.lean = PARKED.lean; }
    if (this.state === 'mount') { this.state = 'ride'; this.anim = null; this.on = 1; Object.assign(this.look, { lean: 0, stand: 0 }); this.#follow(); }
    if (this.state === 'dismount') this.#getOff(true);
  }

  /** The walker's body on the saddle's spot, moving with the bike. */
  #follow() {
    const b = this.bike, body = this.body, fx = Math.sin(b.yaw), fz = -Math.cos(b.yaw);
    const sx = Math.sin(b.shownYaw), sz = -Math.cos(b.shownYaw);
    body.pos.set(b.pos.x + fx * SADDLE, b.pos.y, b.pos.z + fz * SADDLE);
    body.prev.copy(body.pos);
    body.shown.set(b.shown.x + sx * SADDLE, b.shown.y, b.shown.z + sz * SADDLE);
    body.vel.set(fx * b.v, 0, fz * b.v);
    body.yaw = b.yaw; body.turn = b.rate; body.grounded = b.grounded;
  }

  // ---------------------------------------------------------------- every frame

  update(dt) {
    const { input, body } = this;
    if (input.pressed('camera') && this.debug) {
      const p = this.camera.position;
      if (this.free) this.place(p.x, p.z, this.flight.yaw); else this.fly(p.x, p.y, p.z);
    }
    // Even a frame that compiles a new scene can take longer than the
    // short jump buffer. Keep E until this update, unless focus was lost.
    if (input.pressed('interact', Infinity)) this.interact();
    if (this.lecture?.inside) return this.lecture.walk(dt);
    if (input.pressed('bell') && this.riding && !this.free) this.bike.emit('bell');
    const look = this.free ? null : input.takeLook(), zoom = this.free ? 0 : input.takeZoom();
    const sliding = !this.free && !!this.slide?.active;   // batch 6: the slide moves the body, the camera and the avatar

    if (this.free) {
      this.flight.update(dt, input);
      if (this.state === 'walk') body.update(dt, { x: 0, z: 0, run: false, jump: false });
    } else if (sliding) {
      this.slide.update(dt, look);
    } else if (this.state === 'walk') {
      const m = input.move, sy = Math.sin(this.follow.yaw), cy = Math.cos(this.follow.yaw);
      body.update(dt, { x: sy * m.y + cy * m.x, z: -cy * m.y + sy * m.x, run: input.run, jump: this.#swing(dt, input.pressed('jump')) });
      this.safe.update(dt, body);
    } else {
      this.#rideStep(dt);
    }
    this.on += ((this.riding ? 1 : 0) - this.on) * (1 - Math.exp(-(this.riding ? 5 : 3) * dt));
    if (Math.abs(this.on - (this.riding ? 1 : 0)) < 1e-3) this.on = this.riding ? 1 : 0;
    if (!this.free && !(sliding && this.slide.active)) this.follow.update(dt, body, sliding ? { x: 0, y: 0 } : look, zoom, this.on > 0 ? { on: this.on, rate: this.bike.rate } : null);

    this.#call(dt);
    this.#poseBike(dt);
    if (this.avatar) {
      const posed = sliding && this.slide.active;
      if (posed) { /* posed on the mat by the slide */ } else if (this.state === 'walk') this.avatar.update(dt, body, this.world);
      else this.#poseRider(dt);
      this.avatar.group.visible = this.free || (posed ? this.slide.avatarVisible !== false : this.follow.dist > 0.55);   // not from inside the head
    }
    this.slide?.after(dt);
  }

  get canSwing() {
    return !this.lecture?.inside && !this.free && this.state === 'walk' && !this.input.blocked && !this.input.override &&
      !this.slide?.active && !this.slide?.carrying && !this.station?.underground();
  }

  #swing(dt, jump) {
    const { web, body, input, camera } = this;
    const held = input.web, enabled = this.canSwing;
    const start = held && !this.webHeld;
    this.webHeld = held;
    this.miss = Math.max(0, this.miss - dt);
    this.aimClock -= dt;
    if (!enabled || !held) web.release(body);
    if (enabled && !web.on && (start || (this.webAim && this.aimClock <= 0))) {
      this.aim = web.find(camera.position, camera.getWorldDirection(this.webDir), body);
      this.aimClock = 1 / 12;
      if (start) {
        if (this.aim) web.attach(body, this.aim);
        else this.miss = 0.8;
      }
    }
    if (!this.webAim || web.on || !enabled) this.aim = null;
    if (jump && web.on) { web.release(body, true); return false; }
    return jump;
  }

  /** One frame of riding, getting on or getting off. */
  #rideStep(dt) {
    const { input, bike } = this, a = this.anim;
    if (this.state === 'mount') {
      a.t += dt;
      if (a.t >= a.walk + ON) { this.state = 'ride'; this.anim = null; }
      this.#follow();
      return;
    }
    let push = 0, steer = 0, run = false, hop = false;
    if (this.state === 'ride') {
      const m = input.move, k = !input.override && !input.touch && m.x && m.y ? Math.SQRT2 : 1;   // a diagonal on the keys is full on both
      push = Math.max(-1, Math.min(1, m.y * k)); steer = Math.max(-1, Math.min(1, m.x * k));
      run = input.run; hop = input.pressed('jump');
      if (this.leaving) { push = -1; if (bike.speed < SLOW && bike.grounded) this.#startDismount(); }
    } else push = -1;                                  // getting off: braking to a stop
    bike.update(dt, { push, steer, run, hop });
    if (this.state === 'dismount') {
      this.anim.t += dt;
      if (this.anim.t >= OFF) { this.#getOff(); return; }
    }
    this.#follow();
    this.safe.update(dt, this.body);
  }

  /** The dissolve: out where the bike is, in where it is called to. */
  #call(dt) {
    const c = this.calling;
    if (!c) return;
    c.t += dt;
    if (!c.moved && c.t >= CALL / 2) {
      c.moved = true;
      this.bike.place(c.to.x, c.to.y, c.to.z, c.to.yaw);
      Object.assign(this.look, { lean: PARKED.lean, steer: PARKED.steer, stand: 1 });
    }
    this.look.fade = Math.min(1, Math.abs(c.t - CALL / 2) / (CALL / 2));
    if (c.t >= CALL) { this.calling = null; this.look.fade = 1; }
  }

  /** The bike as drawn: from the body, leaning on its stand when parked, upright when ridden. */
  #poseBike(dt) {
    const b = this.bike, L = this.look, k = r => (dt ? 1 - Math.exp(-r * dt) : 1);
    // 0 parked .. 1 ridden: through getting on (the rider lifts it off the stand) and off (it goes back onto it)
    let ridden = 0;
    if (this.state === 'ride') ridden = 1;
    else if (this.state === 'mount') ridden = smooth(this.anim.walk, this.anim.walk + ON * 0.7, this.anim.t);
    else if (this.state === 'dismount') ridden = 1 - smooth(OFF * 0.45, OFF, this.anim.t);
    const sprint = this.state === 'ride' && this.input.run && b.pedalling && b.speed < 4.2 ? 1 : 0;
    L.up += (sprint - L.up) * k(4);
    L.rock = Math.sin(b.crank) * 0.07 * L.up;
    L.lean = PARKED.lean * (1 - ridden) + (b.lean + L.rock) * ridden;
    L.steer += ((ridden > 0 ? b.steer : PARKED.steer) - L.steer) * k(ridden > 0 ? 30 : 6);
    L.stand = 1 - smooth(0.6, 1, ridden);
    if (L.bell > 0) { L.bell += dt / 0.25; if (L.bell >= 1) L.bell = 0; }
    const [yf, yr] = b.shownWheels;
    const pitch = Math.atan2(yf - yr, WHEELBASE), y = (yf + yr) / 2;
    this.frame.compose(_p.set(b.shown.x, y, b.shown.z), _q.setFromEuler(_e.set(L.lean, Math.PI / 2 - b.shownYaw, pitch, 'YZX')), _s);
    const m = this.bikeModel;
    if (!m) return;
    m.pose({ x: b.shown.x, y, z: b.shown.z, yaw: b.shownYaw, pitch, lean: L.lean, steer: L.steer, spinF: b.spinF, spinR: b.spinR, crank: b.crank });
    m.u.fade.value = L.fade;
    m.u.stand.value = L.stand;
    m.speed = b.speed;
  }

  /** The rider on the bike, or between the walker's spot and the saddle while getting on and off. */
  #poseRider(dt) {
    const { avatar, bike, anim } = this, L = this.look;
    if (this.state === 'mount' && anim.t < anim.walk) {
      // walking up to the bike's side: the walker's pose, moved along a line, turning to face the way the bike does
      const t = anim.t / anim.walk, e = smooth(0, 1, t), f = anim.from, s = anim.spot;
      const yaw = f.yaw + wrap(bike.yaw - f.yaw) * smooth(0.3, 1, t), speed = Math.hypot(s.x - f.x, s.z - f.z) / anim.walk * (1 - smooth(0.7, 1, t));
      const proxy = this.proxy ??= { pos: new THREE.Vector3(), shown: new THREE.Vector3(), yaw: 0, turn: 0, grounded: true, landed: 0, speed: 0 };
      proxy.pos.set(f.x + (s.x - f.x) * e, f.y + (s.y - f.y) * e, f.z + (s.z - f.z) * e);
      proxy.shown.copy(proxy.pos); proxy.yaw = yaw; proxy.speed = speed;
      avatar.update(dt, proxy, this.world);
      return;
    }
    let blend = 1, side = 1, stand = null;
    if (this.state === 'mount') { blend = smooth(0, 1, (anim.t - anim.walk) / ON); side = anim.side; stand = { ...anim.spot, yaw: bike.yaw }; }
    else if (this.state === 'dismount') { blend = 1 - smooth(0, 1, anim.t / OFF); side = anim.side; }
    if (!stand) { const s = besideBike(bike, side); stand = { x: s.x, y: this.world.support(s.x, s.z, bike.pos.y + 0.35), z: s.z, yaw: bike.yaw }; }
    // pedalling: seated, the back bent 12 degrees (20 at a sprint); out of the saddle when sprinting slowly
    const up = L.up, sprint = this.input.run && bike.pedalling ? 1 : 0;
    this.lean ??= 0;
    this.lean += ((12 + 8 * sprint) * DEG - this.lean) * (dt ? 1 - Math.exp(-4 * dt) : 1);
    this.hips.lerpVectors(SEAT, STAND, up);
    pedalSpots(bike.crank, this.pedals);
    for (let i = 0; i < 2; i++) steered(grip(i ? 1 : -1).add(HAND), L.steer, this.grips[i]);
    const toe = this.toe ??= [0, 0];
    toe[0] = 0.12 + 0.18 * Math.max(0, Math.sin(bike.crank)); toe[1] = 0.12 + 0.18 * Math.max(0, -Math.sin(bike.crank));
    avatar.ride(dt, { frame: this.frame, blend, side, stand, hips: this.hips, back: this.lean + 0.3 * up, pedals: this.pedals, grips: this.grips, toe, bell: L.bell });
  }
}
