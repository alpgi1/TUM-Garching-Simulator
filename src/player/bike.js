// bike.js: how the bike moves, in the same fixed steps of 1/120 s as the walker's Body (src/player/body.js).
//
// A kinematic bicycle: the rear wheel rolls along the heading, the front wheel is steered, and the heading turns at
// v * tan(steer) / wheelbase. Speed comes from a rider's power against rolling resistance (by ground cover,
// src/world/surface.js) and air. It is pushed out of walls as three upright capsules along its length (rear wheel,
// rider, front wheel); when the front and the rear are pushed differently, the bike turns to follow the wall instead of
// sticking to it. Lean is only drawn (it does not change the path): atan(v * yawRate / g).
//
// Directions are compass yaws, as for the walker: 0 heads north (-z), a quarter turn heads east (+x). `pos` is the
// middle between the two contact points, on the ground. Design and numbers: docs/plans/4b.md, section 4.
//
// Hooks for the sounds (batch 4b.3): on('bell' | 'crash' | 'land' | 'hop' | 'cover', fn), and the state each step
// leaves behind: speed, cover (the ground class under the rear wheel), pedalling, braking, crank (radians).
import * as THREE from 'three';
import { surfaceOf } from '../world/surface.js';

export const STEP = 1 / 120;
export const WHEELBASE = 1.10, WHEEL = 0.33;          // m: the MyRadl Classic, 26 x 1.75 tyres (docs/plans/4b-myradl.md)
export const MASS = 95;                                // kg, rider and bike
const G = 9.81;
export const CRUISE = 5.5, SPRINT = 7.0;              // m/s the rider holds on asphalt (W, and W + Shift)
const EXTRA = 400;                                     // W on top of the steady power, until 1 m/s below the wanted speed
const EASE = 0.25;                                     // m/s², keys let go: the rider drags a little brake
const ACC = 1.6;                                       // m/s², the most pedalling gives (traction, and it feels right)
const AERO = 0.0035;                                   // 1/m: 0.5 * rho * CdA / m, for CdA 0.55 m², upright
export const BRAKE = 3.5;                              // m/s², S held; about 4.3 m from 5.5 m/s
const BACK = 0.8;                                      // m/s, pushing backwards with the feet, S held at a stop
const A_LAT = 4.5;                                     // m/s², sideways grip used for the steering limit
const STEER_MAX = 0.61;                                // rad (35 degrees), at walking pace
const STEER_RATE = 5;                                  // 1/s, how fast the bars follow the keys
export const REACH = 0.17;                             // highest edge rolled over (a lowered kerb, one low step)
const STEEP = 0.22;                                    // m the leading wheel may rise over the last 0.5 m
const RUN = 2.0, GRADE = 0.15;                         // and over the last 2 m, a kerb and a 15 % grade: a roof that comes
                                                       // down to the lawn (u6-b) is a 43 % ramp, which the 0.5 m rule lets by
const DROP = 0.5;                                      // deeper than this and it flies off the edge
const HOP = 2.0, GRAVITY = 10.5;                       // m/s: a bunny hop of 0.19 m
export const TOP = 1.85;                               // head of the rider on the bike
const PARTS = [[-0.55, 0.3], [0, 0.3], [0.55, 0.3]];   // capsules along the bike: offset from the middle (over each contact point), radius
const BONK = 2.5;                                      // m/s lost in one step: a crash into something, the bike stops
const TOE = 0.2, TOE_TOP = 0.32;                       // the toe probe: a step this far ahead of the leading wheel, higher than REACH and up to this, stops it
export const CRANK_TRAVEL = 5.8;                       // m ridden per turn of the cranks (a 3-speed hub's middle gear on 26")

const wrap = a => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI;

export class BikeBody {
  /** @param {import('./collision.js').CollisionWorld} world */
  constructor(world) {
    this.world = world;
    this.pos = new THREE.Vector3();                    // the middle between the two contact points, on the ground
    this.prev = new THREE.Vector3();
    this.shown = new THREE.Vector3();                  // where to draw it: blended between the last two steps
    this.yaw = 0; this.prevYaw = 0; this.shownYaw = 0;
    this.steer = 0; this.v = 0; this.vy = 0;
    this.rate = 0; this.lean = 0; this.pitch = 0;
    this.grounded = true; this.left = 0; this.airF = this.airR = 0;
    this.bonk = 0; this.landed = 0; this.stopped = null; this.hit = 0;
    this.crank = 0; this.spinF = 0; this.spinR = 0;    // radians: cranks (0 = level, right pedal forward), wheels
    this.liftF = 0; this.liftR = 0;                    // a kerb just taken by each wheel, still to be shown
    this.pedalling = false; this.braking = false; this.cover = 'asphalt';
    this.cls = world.ground.classes;
    this.holes = world.terrain.holes ?? [];
    this.listeners = new Map();
    this.place(0, 0, 0, 0);
  }

  get speed() { return Math.abs(this.v); }

  /** fn(detail) on 'bell', 'crash' ({ lost }), 'land' ({ speed }), 'hop', 'cover' ({ from, to }). */
  on(name, fn) { if (!this.listeners.has(name)) this.listeners.set(name, []); this.listeners.get(name).push(fn); }
  emit(name, detail = {}) { for (const fn of this.listeners.get(name) ?? []) fn(detail); }

  /** The two contact points [x, y, z]: front, rear. */
  get wheels() {
    const hx = Math.sin(this.yaw) * WHEELBASE / 2, hz = -Math.cos(this.yaw) * WHEELBASE / 2, p = this.pos;
    return [[p.x + hx, this.yf, p.z + hz], [p.x - hx, this.yr, p.z - hz]];
  }

  /** Stand it at x, z (y: the middle's height) facing yaw, at rest; each wheel on the ground under it. */
  place(x, y, z, yaw = this.yaw) {
    this.pos.set(x, y, z); this.prev.copy(this.pos); this.shown.copy(this.pos);
    this.yaw = this.prevYaw = this.shownYaw = yaw;
    this.steer = this.v = this.vy = this.rate = this.lean = this.pitch = 0;
    this.grounded = true; this.left = 0; this.bonk = this.landed = 0; this.stopped = null; this.held = false;
    this.liftF = this.liftR = 0;
    this.trail = []; this.odo = 0; this.dir = 0;
    const [yf, yr] = this.#contacts(x, y, z, yaw);
    this.yf = this.prevYf = yf; this.yr = this.prevYr = yr;
    this.pitch = Math.atan2(yf - yr, WHEELBASE);
    if (this.world.ground) this.cover = this.surface(x - Math.sin(yaw) * WHEELBASE / 2, z + Math.cos(yaw) * WHEELBASE / 2);
  }

  /**
   * @param {number} dt
   * @param {{ push: number, steer: number, run: boolean, hop: boolean }} want  push 1 pedal, -1 brake; steer -1 left .. 1 right
   */
  update(dt, want) {
    this.left += Math.min(dt, 0.1);
    this.bonk = 0;                                     // the hardest stop of this frame's steps
    let hop = want.hop || this.held;
    this.held = false;
    // (the small allowance keeps the steps on the same frames at 30, 60 and 144 frames per second, for determinism)
    while (this.left >= STEP - 1e-9) {
      this.left -= STEP;
      this.prev.copy(this.pos); this.prevYaw = this.yaw; this.prevYf = this.yf; this.prevYr = this.yr;
      this.#step(want, hop);
      hop = false;
    }
    if (hop) this.held = true;                         // no step this frame: keep the hop for the next one
    const a = Math.max(0, this.left) / STEP;
    this.shown.lerpVectors(this.prev, this.pos, a);
    this.shownYaw = this.prevYaw + wrap(this.yaw - this.prevYaw) * a;
    const k = Math.exp(-(12 + 7 * this.speed) * dt);
    this.liftF *= k; this.liftR *= k;
  }

  /** Drawn heights of the two contact points (blended between steps, kerbs eased): [front, rear]. */
  get shownWheels() {
    const a = Math.max(0, this.left) / STEP;
    return [this.prevYf + (this.yf - this.prevYf) * a - this.liftF, this.prevYr + (this.yr - this.prevYr) * a - this.liftR];
  }

  surface(x, z) { return this.cls[this.world.classAt(x, z)] ?? 'lawn'; }
  #pit(x, z) { return this.holes.some(o => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1); }
  #wet(x, z) { const w = this.world; return w.isWater(x, z) && w.support(x, z, this.pos.y + REACH) - w.terrain.surfaceAt(x, z) < 0.25; }

  /** Ground under each wheel for a bike standing at x, y, z: [front, rear]. */
  #contacts(x, y, z, yaw) {
    const w = this.world;
    if (!w.support) return [y, y];
    const hx = Math.sin(yaw) * WHEELBASE / 2, hz = -Math.cos(yaw) * WHEELBASE / 2;
    return [w.support(x + hx, z + hz, y + REACH), w.support(x - hx, z - hz, y + REACH)];
  }

  #resolve(reach, passes = 3) {
    const { world, pos } = this, p = new THREE.Vector3();
    let total = 0;
    for (let pass = 0; pass < passes; pass++) {
      let moved = 0;
      for (const [off, r] of PARTS) {
        const hx = Math.sin(this.yaw), hz = -Math.cos(this.yaw);
        const base = off > 0 ? this.yf : off < 0 ? this.yr : pos.y;      // each part from the ground under it
        p.set(pos.x + hx * off, pos.y, pos.z + hz * off);
        const d = world.pushOut(p, r, base + reach, base + TOP);
        if (d < 1e-5) continue;
        moved += d;
        const dx = p.x - (pos.x + hx * off), dz = p.z - (pos.z + hz * off);
        const along = dx * hx + dz * hz, side = dx * -hz + dz * hx;         // right is (cos yaw, sin yaw) = (-hz, hx)
        const turn = off ? Math.max(-0.03, Math.min(0.03, side * 0.5 / off)) : 0;
        const keep = off ? 0.5 : 1;
        pos.x += hx * along + -hz * side * keep; pos.z += hz * along + hx * side * keep;
        this.yaw += turn;
      }
      total += moved;
      if (moved < 1e-4) break;
    }
    return total;
  }

  /** Whether a wheel standing at x, y, z is inside something: right above it is the top of a solid part. */
  #inside(x, y, z) {
    const up = this.world.headroom(x, y + 0.05, z, 0.6);
    return up > 0.1 && up < 0.6 && this.world.hitNormal.y > 0;
  }

  #blocked(x, z, yaw) {
    // the middle, both contact points, and a little beyond each (the cells are 0.5 m: a narrow strip of water between)
    const hx = Math.sin(yaw), hz = -Math.cos(yaw);
    for (const k of [0, -0.55, 0.55, -0.62, 0.62]) { const px = x + hx * k, pz = z + hz * k; if (this.#wet(px, pz) || this.#pit(px, pz)) return true; }
    return false;
  }

  /**
   * Whether the bike can stand at x, y, z facing yaw: dry, out of stair pits, both wheels on ground within a kerb of the
   * middle, nothing solid right above either wheel, touching nothing. Leaves the bike as it was.
   */
  fits(x, y, z, yaw) {
    const c = this.world.campus;
    if (x < c.x0 + 1 || x > c.x1 - 1 || z < c.z0 + 1 || z > c.z1 - 1) return false;
    if (this.#blocked(x, z, yaw)) return false;
    const [yf, yr] = this.#contacts(x, y, z, yaw);
    if (Math.abs(yf - yr) > REACH || Math.abs((yf + yr) / 2 - y) > REACH) return false;
    const hx = Math.sin(yaw) * WHEELBASE / 2, hz = -Math.cos(yaw) * WHEELBASE / 2;
    if (this.#inside(x + hx, yf, z + hz) || this.#inside(x - hx, yr, z - hz)) return false;
    for (const k of [-1, 0, 1]) {                       // nothing solid right above a wheel: it would stand inside it
      const px = x + Math.sin(yaw) * 0.55 * k, pz = z - Math.cos(yaw) * 0.55 * k;
      const up = this.world.headroom(px, y + 0.05, pz, 1.9);
      if (up < 1.9) return false;
    }
    if (this.world.indoors(x, y + 0.9, z)) return false;
    const keep = [this.pos.clone(), this.yaw, this.yf, this.yr];
    this.pos.set(x, y, z); this.yaw = yaw; this.yf = yf; this.yr = yr;
    const moved = this.#resolve(REACH, 1);
    [this.pos, this.yaw, this.yf, this.yr] = keep;
    return moved < 1e-3;
  }

  /**
   * A spot for the bike near x, z: facing yaw if it fits there, else the nearest of 16 headings, else rings further out
   * (up to `far` metres). ok(x, z, yaw), if given, can turn a spot down. Returns { x, y, z, yaw } or null.
   */
  findSpot(x, z, yaw, far = 12, ok = null) {
    const w = this.world;
    for (let ring = 0; ring * 0.5 <= far; ring++) {
      const n = ring ? Math.ceil(ring * 5) : 1;
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2, px = x + Math.sin(a) * ring * 0.5, pz = z - Math.cos(a) * ring * 0.5;
        if (w.isWater(px, pz) || w.isInside(px, pz)) continue;
        const y = w.support(px, pz, w.terrain.surfaceAt(px, pz) + REACH);
        for (let k = 0; k < 16; k++) {
          const h = yaw + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8;
          if ((!ok || ok(px, pz, h)) && this.fits(px, y, pz, h)) return { x: px, y, z: pz, yaw: wrap(h) };
        }
      }
    }
    return null;
  }

  /** A sudden loss of speed: the hardest of the frame is kept in bonk; more than BONK is a crash. */
  #stop(lost) {
    if (lost > this.bonk) this.bonk = lost;
    if (lost > BONK) this.emit('crash', { lost });
  }

  #step(want, hop) {
    const { world, pos } = this, H = STEP;
    const fx = Math.sin(this.yaw), fz = -Math.cos(this.yaw);

    // --- speed along the heading
    const rear = this.surface(pos.x - fx * WHEELBASE / 2, pos.z - fz * WHEELBASE / 2);
    if (rear !== this.cover) { this.emit('cover', { from: this.cover, to: rear }); this.cover = rear; }
    const { crr, pace } = surfaceOf(this.surface(pos.x + fx * 0.55, pos.z + fz * 0.55));
    const resist = (G * crr + AERO * this.v * this.v) * Math.sign(this.v);
    let a = -resist;
    this.pedalling = this.grounded && want.push > 0 && this.v >= -0.05;
    this.braking = this.grounded && want.push < 0 && this.v > 0.05;
    if (this.grounded && want.push > 0 && this.v < -0.05) a = BRAKE - resist;   // pedalling while rolling back: stop first
    else if (this.grounded && want.push > 0) {
      const target = (want.run ? SPRINT : CRUISE) * pace;
      const steady = target * MASS * (G * crr + AERO * target * target);
      const power = steady + EXTRA * Math.min(1, Math.max(0, target - this.v));
      a += Math.min(ACC, power / (MASS * Math.max(this.v, 0.8)));
    } else if (this.grounded && !want.push && this.v > 0.05) {
      a -= EASE;
    } else if (this.grounded && want.push < 0) {
      if (this.v > 0.05) a = -BRAKE - resist;
      else { this.v += (-BACK - this.v) * (1 - Math.exp(-4 * H)); a = 0; }
    } else if (this.grounded && Math.abs(this.v) < 0.05 && Math.abs(a) * H >= Math.abs(this.v)) { this.v = 0; a = 0; }
    const before = this.v;
    this.v += a * H;
    if (before > 0 && this.v < 0 && want.push >= 0) this.v = 0;   // resistance stops it, never turns it back
    if (before < 0 && this.v > 0 && want.push <= 0) this.v = 0;

    // --- steering: limited by speed so the sideways acceleration stays within grip
    const s = Math.abs(this.v);
    const limit = Math.min(STEER_MAX, Math.atan(WHEELBASE * A_LAT / Math.max(s * s, 1e-3)));
    this.steer += (want.steer * limit - this.steer) * (1 - Math.exp(-STEER_RATE * H));
    this.steer = Math.max(-limit, Math.min(limit, this.steer));

    // --- move: the rear wheel rolls along the heading, the heading turns about it
    const x0 = pos.x, z0 = pos.z, yaw0 = this.yaw;
    this.stopped = null;
    const rx = pos.x - fx * WHEELBASE / 2, rz = pos.z - fz * WHEELBASE / 2;
    const dyaw = this.grounded ? this.v * Math.tan(this.steer) / WHEELBASE * H : 0;
    this.yaw += dyaw;
    const nfx = Math.sin(this.yaw), nfz = -Math.cos(this.yaw);
    const nrx = rx + nfx * this.v * H, nrz = rz + nfz * this.v * H;
    const x = nrx + nfx * WHEELBASE / 2, z = nrz + nfz * WHEELBASE / 2;

    // walls and things: three capsules, one after the other (Gauss-Seidel). Each push moves the whole bike: along the
    // heading fully, sideways half by moving and half by turning about the middle, so it swings along a wall it grazes
    pos.x = x; pos.z = z;
    this.hit = this.#resolve(REACH);                   // (in the air too: a hop clears a kerb, it does not land on a bench)
    const c = world.campus;
    pos.x = Math.min(Math.max(pos.x, c.x0), c.x1); pos.z = Math.min(Math.max(pos.z, c.z0), c.z1);
    const back = why => { pos.x = x0; pos.z = z0; this.yaw = yaw0; this.stopped = why; };
    // water and stair pits stop it where it was (the bike does not take stairs): tested at both wheels and the middle,
    // after the walls have had their say, so a push cannot shove it in either
    if (this.#blocked(pos.x, pos.z, this.yaw) && !this.#blocked(x0, z0, yaw0)) { back('water or pit'); this.#stop(Math.abs(this.v)); this.v = 0; }
    if (world.headroom(pos.x, pos.y + 1, pos.z, TOP - 1) < TOP - 1 && world.headroom(x0, pos.y + 1, z0, TOP - 1) >= TOP - 1) back('roof');
    if (world.indoors(pos.x, pos.y + 0.9, pos.z) && !world.indoors(x0, pos.y + 0.9, z0)) back('indoors');
    // the toe: a step ahead of the leading wheel that is too high to roll over but low enough to slip under the round
    // bottom of the capsules (0.17-0.32 m) stops the bike like a wall, before the wheel can end up inside it
    if (this.grounded && Math.abs(this.v) > 1e-3 && !this.stopped) {
      const dir = Math.sign(this.v), hx = Math.sin(this.yaw), hz = -Math.cos(this.yaw), lead = dir > 0 ? this.yf : this.yr;
      const reach = WHEELBASE / 2 + TOE, px = pos.x + hx * dir * reach, pz = pos.z + hz * dir * reach;
      if (world.support(px, pz, lead + TOE_TOP) - lead > REACH + 0.005) { back('step'); this.#stop(Math.abs(this.v)); this.v = 0; }
    }
    // last, the wheels themselves: a wheel on ground that lies under the top of something (a ledge, a step's tread) is
    // inside it. The capsules keep the wheels out nearly always; where they cannot settle in three passes (wedged
    // between two things) this does
    let ground = null;
    if (this.grounded && !this.stopped) {
      const hx = Math.sin(this.yaw) * WHEELBASE / 2, hz = -Math.cos(this.yaw) * WHEELBASE / 2;
      const yf = world.support(pos.x + hx, pos.z + hz, this.yf + REACH), yr = world.support(pos.x - hx, pos.z - hz, this.yr + REACH);
      if (this.#inside(pos.x + hx, yf, pos.z + hz) || this.#inside(pos.x - hx, yr, pos.z - hz)) { back('inside'); this.#stop(Math.abs(this.v)); this.v = 0; }
      else ground = [yf, yr];
    } else if (!this.grounded && !this.stopped) {
      // in the air the capsules start a kerb above the wheels, so a ledge's top can be right over one; moving in under it
      // is refused (falling straight down past it is not a move)
      const hx = Math.sin(this.yaw) * WHEELBASE / 2, hz = -Math.cos(this.yaw) * WHEELBASE / 2;
      const into = (px, pz, qx, qz, y) => this.#inside(px, y, pz) && !this.#inside(qx, y, qz);
      if (into(pos.x + hx, pos.z + hz, x0 + Math.sin(yaw0) * WHEELBASE / 2, z0 - Math.cos(yaw0) * WHEELBASE / 2, this.yf) ||
        into(pos.x - hx, pos.z - hz, x0 - Math.sin(yaw0) * WHEELBASE / 2, z0 + Math.cos(yaw0) * WHEELBASE / 2, this.yr)) { back('inside'); this.#stop(Math.abs(this.v)); this.v = 0; }
    }

    // what was really covered along the heading is the new speed; a sudden loss is a crash
    const hx = Math.sin(this.yaw), hz = -Math.cos(this.yaw);
    const along = ((pos.x - x0) * hx + (pos.z - z0) * hz) / H;
    if (Math.abs(this.v) > 0.3 && along * Math.sign(this.v) < Math.abs(this.v)) {
      const kept = Math.max(0, along * Math.sign(this.v)), lost = Math.abs(this.v) - kept;
      this.v = kept * Math.sign(this.v);
      this.#stop(lost);
    }

    // --- up and down: each wheel finds its own support; the bike sits between them
    const fy = (px, pz, r) => world.support(px, pz, r);
    const hx2 = hx * WHEELBASE / 2, hz2 = hz * WHEELBASE / 2;
    // off the ground, each wheel keeps its height above the bike's: a bike with its front wheel up on a ledge stays
    // pitched, so a hop does not drop that wheel into the ledge
    const takeOff = () => { this.grounded = false; this.airF = this.yf - pos.y; this.airR = this.yr - pos.y; };
    if (hop && this.grounded) { takeOff(); this.vy = HOP; this.emit('hop'); }
    if (this.grounded) {
      // each wheel climbs from its own height, so it rolls up a ramp; but over the last half metre the leading wheel
      // may rise by no more than a kerb and a gentle grade: steeper (a roof that comes down to the ground, a flight
      // of steps, a bank) stops it like a wall
      const [yf, yr] = ground ?? [fy(pos.x + hx2, pos.z + hz2, this.yf + REACH), fy(pos.x - hx2, pos.z - hz2, this.yr + REACH)];
      const dir = Math.sign(this.v), lead = dir < 0 ? yr : yf;
      if (dir !== this.dir) { this.trail.length = 0; this.dir = dir; }
      this.odo += Math.hypot(pos.x - x0, pos.z - z0);
      while (this.trail.length && this.trail[0][0] < this.odo - RUN) this.trail.shift();
      let low = lead, far = lead;
      for (const [o, y] of this.trail) { far = Math.min(far, y); if (o >= this.odo - 0.5) low = Math.min(low, y); }
      if (lead - low > STEEP || lead - far > REACH + GRADE * RUN) { back('too steep'); this.#stop(Math.abs(this.v)); this.v = 0; }
      else {
        this.trail.push([this.odo, lead]);
        const floor = (yf + yr) / 2;
        if (floor - pos.y < -DROP) { takeOff(); this.vy = 0; }
        else {
          if (Math.abs(yf - this.yf) > 0.04) this.liftF += yf - this.yf;
          if (Math.abs(yr - this.yr) > 0.04) this.liftR += yr - this.yr;
          pos.y = floor; this.pitch = Math.atan2(yf - yr, WHEELBASE); this.yf = yf; this.yr = yr;
        }
      }
    } else {
      this.vy -= GRAVITY * H;
      pos.y += this.vy * H;
      // each wheel looks for ground under itself, or a top it has moved in under (no higher than a kerb above it: the
      // capsules start there); rising, the bike is lifted onto it; falling, it lands on it
      const slack = Math.max(REACH, -this.vy * H * 2), wf = pos.y + this.airF, wr = pos.y + this.airR;
      const gf = fy(pos.x + hx2, pos.z + hz2, wf + slack), gr = fy(pos.x - hx2, pos.z - hz2, wr + slack);
      const under = Math.max(gf - wf, gr - wr);                       // how far the lower-lying wheel is below its ground
      if (this.vy > 0) pos.y += Math.max(0, under);
      else if (under >= 0) {
        this.landed = -this.vy; this.emit('land', { speed: this.landed });
        pos.y += under; this.vy = 0; this.grounded = true;
        // each wheel back on the ground under it (the one that touched, on what it touched: a kerb, a ledge)
        this.yf = fy(pos.x + hx2, pos.z + hz2, pos.y + this.airF + 0.02); this.yr = fy(pos.x - hx2, pos.z - hz2, pos.y + this.airR + 0.02);
        pos.y = (this.yf + this.yr) / 2; this.trail.length = 0;
      }
      if (!this.grounded) { this.yf = pos.y + this.airF; this.yr = pos.y + this.airR; }
    }

    // --- what is drawn: yaw rate, lean into the turn, crank and wheel angles
    this.rate += (wrap(this.yaw - yaw0) / H - this.rate) * (1 - Math.exp(-10 * H));
    const lean = Math.atan(this.v * this.rate / G);
    this.lean += (Math.max(-0.6, Math.min(0.6, lean)) - this.lean) * (1 - Math.exp(-8 * H));
    const moved = ((pos.x - x0) * hx + (pos.z - z0) * hz);
    this.spinR += moved / WHEEL;
    this.spinF += moved / WHEEL / Math.max(0.5, Math.cos(this.steer));
    if (this.pedalling && this.v > 0) this.crank += this.v * H / CRANK_TRAVEL * Math.PI * 2;
    else {                                              // coasting: the rider holds the pedals level
      const level = Math.round(this.crank / Math.PI) * Math.PI;
      this.crank += (level - this.crank) * (1 - Math.exp(-5 * H));
    }
  }
}
