// bike.mjs (prototype for batch 4b.1): how the bike moves, in the same fixed 1/120 s steps as the walker's Body.
//
// A kinematic bicycle: the rear wheel rolls along the heading, the front wheel is steered, and the heading turns at
// v * tan(steer) / wheelbase. Speed comes from a rider's power against rolling resistance (by ground cover) and air.
// It is pushed out of walls as three upright capsules along its length (rear wheel, rider, front wheel); when the
// front and the rear are pushed differently, the bike turns to follow the wall instead of sticking to it.
// Lean is only drawn (it does not change the path): atan(v * yawRate / g).
//
// The prototype for the design in ../design.md. Not repository code; the real one would be src/player/bike.js.
import * as THREE from 'three';

export const STEP = 1 / 120;
export const WHEELBASE = 1.10, WHEEL = 0.35;          // m: a 28" town bike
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
const REACH = 0.17;                                    // highest edge rolled over (a lowered kerb, one low step)
const STEEP = 0.22;                                    // m the leading wheel may rise over the last 0.5 m
const DROP = 0.5;                                      // deeper than this and it flies off the edge
const HOP = 2.0, GRAVITY = 10.5;                       // m/s: a bunny hop of 0.19 m
const TOP = 1.85;                                      // head of the rider on the bike
const PARTS = [[-0.55, 0.3], [0, 0.3], [0.55, 0.3]];   // capsules along the bike: offset from the middle (over each contact point), radius; ±0.85 m long
const BONK = 2.5;                                      // m/s lost in one step: a crash into something, the bike stops

/**
 * By ground cover (class name): rolling resistance, for coasting and the steady power, and the share of the wanted
 * speed the rider holds on it. Anything not listed rides like `lawn`. (The shares are what a fixed power gives on each.)
 */
export const SURFACE = {
  asphalt: [0.006, 1], parking: [0.007, 0.99], paving: [0.008, 0.98], slab: [0.008, 0.98], redpaver: [0.008, 0.98],
  darkpaver: [0.008, 0.98], tartan: [0.010, 0.97], path: [0.012, 0.95], sett: [0.016, 0.88], pitch: [0.020, 0.85],
  gravel: [0.022, 0.8], dirt: [0.025, 0.8], rail: [0.03, 0.6], lawn: [0.045, 0.7], meadow: [0.06, 0.62],
  wood: [0.06, 0.6], field: [0.07, 0.55], scrub: [0.08, 0.5],
};
export const CRR = Object.fromEntries(Object.entries(SURFACE).map(([k, v]) => [k, v[0]]));

export class BikeBody {
  constructor(world) {
    this.world = world;
    this.pos = new THREE.Vector3();                    // the middle between the two contact points, on the ground
    this.prev = new THREE.Vector3();
    this.yaw = 0; this.steer = 0; this.v = 0; this.vy = 0;
    this.rate = 0; this.lean = 0; this.pitch = 0;
    this.grounded = true; this.left = 0; this.bonk = 0; this.crank = 0;
    this.cls = this.world.ground.classes;
    this.holes = world.terrain.holes ?? [];
  }

  get speed() { return Math.abs(this.v); }

  /** The two contact points [x, y, z]: front, rear. */
  get wheels() {
    const hx = Math.sin(this.yaw) * WHEELBASE / 2, hz = -Math.cos(this.yaw) * WHEELBASE / 2, p = this.pos;
    return [[p.x + hx, this.yf, p.z + hz], [p.x - hx, this.yr, p.z - hz]];
  }

  place(x, y, z, yaw = this.yaw) {
    this.pos.set(x, y, z); this.prev.copy(this.pos);
    this.yaw = yaw; this.steer = this.v = this.vy = this.rate = this.lean = 0; this.grounded = true; this.left = 0;
    this.yf = this.yr = y; this.trail = []; this.odo = 0; this.dir = 0;
  }

  /** @param {{ push: number, steer: number, run: boolean, hop: boolean }} want  push 1 pedal, -1 brake; steer -1 left .. 1 right */
  update(dt, want) {
    this.left += Math.min(dt, 0.1);
    let hop = want.hop;
    while (this.left >= STEP) { this.left -= STEP; this.prev.copy(this.pos); this.#step(want, hop); hop = false; }
  }

  surface(x, z) { return this.cls[this.world.classAt(x, z)] ?? 'lawn'; }
  #ground(x, z) { return SURFACE[this.surface(x, z)] ?? SURFACE.lawn; }
  #pit(x, z) { return this.holes.some(o => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1); }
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

  /** Whether the bike can stand here facing yaw: dry, out of stair pits, touching nothing. */
  fits(x, y, z, yaw) {
    if (this.#blocked(x, z, yaw)) return false;
    for (const k of [-1, 0, 1]) {                       // nothing solid right above a wheel: it would stand inside it
      const px = x + Math.sin(yaw) * 0.55 * k, pz = z - Math.cos(yaw) * 0.55 * k;
      const up = this.world.headroom(px, y + 0.05, pz, 1.9);
      if (up < 1.9) return false;
    }
    const keep = [this.pos.clone(), this.yaw, this.yf, this.yr];
    this.pos.set(x, y, z); this.yaw = yaw; this.yf = this.yr = y;
    const moved = this.#resolve(REACH, 1);
    [this.pos, this.yaw, this.yf, this.yr] = [keep[0], keep[1], keep[2], keep[3]];
    return moved < 1e-3;
  }

  #blocked(x, z, yaw) {
    const hx = Math.sin(yaw) * 0.6, hz = -Math.cos(yaw) * 0.6;
    for (const k of [-1, 0, 1]) { const px = x + hx * k, pz = z + hz * k; if (this.#wet(px, pz) || this.#pit(px, pz)) return true; }
    return false;
  }
  #wet(x, z) { const w = this.world; return w.isWater(x, z) && w.support(x, z, this.pos.y + REACH) - w.terrain.surfaceAt(x, z) < 0.25; }

  #step(want, hop) {
    const { world, pos } = this, H = STEP;
    const fx = Math.sin(this.yaw), fz = -Math.cos(this.yaw);

    // --- speed along the heading
    const [crr, pace] = this.#ground(pos.x + fx * 0.55, pos.z + fz * 0.55);
    const resist = (G * crr + AERO * this.v * this.v) * Math.sign(this.v);
    let a = -resist;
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
    let x = nrx + nfx * WHEELBASE / 2, z = nrz + nfz * WHEELBASE / 2;

    // walls and things: three capsules, one after the other (Gauss-Seidel). Each push moves the whole bike: along the
    // heading fully, sideways half by moving and half by turning about the middle, so it swings along a wall it grazes
    pos.x = x; pos.z = z;
    this.hit = this.#resolve(this.grounded ? REACH : 0.3);
    const c = world.campus;
    pos.x = Math.min(Math.max(pos.x, c.x0), c.x1); pos.z = Math.min(Math.max(pos.z, c.z0), c.z1);
    // water and stair pits stop it where it was (the bike does not take stairs): tested at both wheels and the middle,
    // after the walls have had their say, so a push cannot shove it in either
    if (this.#blocked(pos.x, pos.z, this.yaw) && !this.#blocked(x0, z0, yaw0)) { pos.x = x0; pos.z = z0; this.yaw = yaw0; this.bonk = this.v; this.v = 0; this.stopped = 'water or pit'; }
    if (world.headroom(pos.x, pos.y + 1, pos.z, TOP - 1) < TOP - 1 && world.headroom(x0, pos.y + 1, z0, TOP - 1) >= TOP - 1) { pos.x = x0; pos.z = z0; this.yaw = yaw0; this.stopped = 'roof'; }
    if (world.indoors(pos.x, pos.y + 0.9, pos.z) && !world.indoors(x0, pos.y + 0.9, z0)) { pos.x = x0; pos.z = z0; this.yaw = yaw0; this.stopped = 'indoors'; }

    // what was really covered along the heading is the new speed; a sudden loss is a crash
    const hx = Math.sin(this.yaw), hz = -Math.cos(this.yaw);
    const along = ((pos.x - x0) * hx + (pos.z - z0) * hz) / H;
    if (Math.abs(this.v) > 0.3 && along * Math.sign(this.v) < Math.abs(this.v)) {
      const kept = Math.max(0, along * Math.sign(this.v)), lost = Math.abs(this.v) - kept;
      this.v = kept * Math.sign(this.v);
      if (lost > BONK) this.bonk = lost;
    }

    // --- up and down: each wheel finds its own support; the bike sits between them
    const fy = (px, pz, r) => world.support(px, pz, r);
    const hx2 = hx * WHEELBASE / 2, hz2 = hz * WHEELBASE / 2;
    if (hop && this.grounded) { this.vy = HOP; this.grounded = false; }
    if (this.grounded) {
      // each wheel climbs from its own height, so it rolls up a ramp; but over the last half metre the leading wheel
      // may rise by no more than a kerb and a gentle grade: steeper (a roof that comes down to the ground, a flight
      // of steps, a bank) stops it like a wall
      const yf = fy(pos.x + hx2, pos.z + hz2, this.yf + REACH), yr = fy(pos.x - hx2, pos.z - hz2, this.yr + REACH);
      const dir = Math.sign(this.v), lead = dir < 0 ? yr : yf;
      if (dir !== this.dir) { this.trail.length = 0; this.dir = dir; }
      this.odo += Math.hypot(pos.x - x0, pos.z - z0);
      while (this.trail.length && this.trail[0][0] < this.odo - 0.5) this.trail.shift();
      const low = this.trail.reduce((m, e) => Math.min(m, e[1]), lead);
      if (lead - low > STEEP) { pos.x = x0; pos.z = z0; this.yaw = yaw0; this.bonk = this.v; this.v = 0; this.stopped = 'too steep'; }
      else {
        this.trail.push([this.odo, lead]);
        const floor = (yf + yr) / 2;
        if (floor - pos.y < -DROP) { this.grounded = false; this.vy = 0; }
        else { pos.y = floor; this.pitch = Math.atan2(yf - yr, WHEELBASE); this.yf = yf; this.yr = yr; }
      }
    } else {
      this.vy -= GRAVITY * H;
      pos.y += this.vy * H;
      const floor = Math.max(fy(pos.x + hx2, pos.z + hz2, pos.y + (this.vy > 0 ? 0.02 : 0.3)), fy(pos.x - hx2, pos.z - hz2, pos.y + (this.vy > 0 ? 0.02 : 0.3)));
      if (this.vy > 0) pos.y = Math.max(pos.y, floor);
      else if (pos.y <= floor) { this.landed = -this.vy; pos.y = floor; this.vy = 0; this.grounded = true; }
      this.yf = this.yr = pos.y;
    }

    // --- what is drawn: yaw rate, lean into the turn, crank angle (gear 2.6 m per crank turn at 44/16 on 28")
    this.rate += ((this.yaw - yaw0) / H - this.rate) * (1 - Math.exp(-10 * H));
    const lean = Math.atan(this.v * this.rate / G);
    this.lean += (Math.max(-0.6, Math.min(0.6, lean)) - this.lean) * (1 - Math.exp(-8 * H));
    if (want.push > 0 && this.v > 0) this.crank += this.v * H / 5.8 * Math.PI * 2;  // 5.8 m per crank turn
  }
}
