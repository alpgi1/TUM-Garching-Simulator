// body.js: how the player moves: an upright capsule walked over the campus in fixed steps of 1/120 s.
//
// Fixed steps make a jump or a run come out the same at 30 and at 144 frames per second; what is drawn is blended
// between the last two steps. Directions are compass yaws: 0 looks north (-z), a quarter turn looks east (+x).
//
// A web (src/player/swing.js) may hold the body: its steps then move it instead, and after letting go the
// body flies on (flying) with the swing's speed, then runs it out on the ground (carry). Without a web neither happens.
import * as THREE from 'three';

export const HEIGHT = 1.84, RADIUS = 0.3;
const STEP = 1 / 120;
const WALK = 1.4, RUN = 4.0;                           // m/s, real ones
export const GRAVITY = 10.5;
const JUMP = 3.65;                                     // a hop of 0.63 m: onto a bench, not over a wall
const REACH = 0.35;                                    // highest kerb taken in stride
const DROP = 0.4;                                      // deepest step down that keeps the feet on the ground
const COYOTE = 0.1;                                    // a jump still counts this long after leaving an edge
const FEET = 0.18;                                     // it stands on the highest point under a disc this wide (radius)
const RING = Array.from({ length: 6 }, (_, i) => [Math.sin(i * Math.PI / 3) * FEET, Math.cos(i * Math.PI / 3) * FEET]);
const FLY = 2.5, DRAG = 0.003, TERMINAL = 40;          // after a swing: m/s² of steering, air drag (1/m), fastest fall
const SKID = 11;                                       // m/s², how fast a landing from a swing runs out

export class Body {
  constructor(world) {
    this.world = world;
    this.pos = new THREE.Vector3();                    // the feet
    this.prev = new THREE.Vector3();
    this.shown = new THREE.Vector3();                  // where to draw it: blended between steps, kerbs smoothed
    this.vel = new THREE.Vector3();
    this.yaw = 0;                                      // the way it faces
    this.turn = 0;                                     // and how fast that changes, rad/s
    this.grounded = true;
    this.airTime = 0;
    this.landed = 0;                                   // speed of the last touchdown, for the avatar to absorb
    this.left = 0;
    this.lift = 0;                                     // height of a kerb just taken, still to be shown
    this.web = null;                                   // the swing controller
    this.flying = false;                               // let go of a web: through the air with the swing's speed
    this.carry = false;                                // landed from that: the speed runs out on the ground
  }

  get speed() { return Math.hypot(this.vel.x, this.vel.z); }

  place(x, y, z, yaw = this.yaw) {
    this.pos.set(x, y, z);
    this.prev.copy(this.pos); this.shown.copy(this.pos);
    this.vel.set(0, 0, 0);
    this.yaw = yaw;
    this.turn = this.lift = this.left = this.airTime = 0;
    this.grounded = true;
    this.flying = this.carry = false;
    if (this.web) { this.web.on = false; this.web.climbing = null; }
  }

  /** @param {{ x: number, z: number, run: boolean, jump: boolean }} want  world direction (length 0..1) */
  update(dt, want) {
    this.left += Math.min(dt, 0.1);
    let jump = want.jump;
    while (this.left >= STEP) {
      this.left -= STEP;
      this.prev.copy(this.pos);
      // flying fast: smaller steps, so that no wall is passed through between two of them
      const n = this.flying ? Math.max(1, Math.ceil(this.vel.length() * STEP / 0.1)) : 1;
      for (let i = 0; i < n; i++) { this.#step(want, jump, STEP / n); jump = false; }
    }
    if (want.jump && jump) this.held = true;           // no step this frame: keep the jump for the next one
    const a = this.left / STEP;
    this.lift *= Math.exp(-14 * dt);
    this.shown.lerpVectors(this.prev, this.pos, a);
    this.shown.y -= this.lift;
  }

  #step(want, jump, H) {
    const { world, pos, vel } = this;
    if (this.held) { jump = true; this.held = false; }
    if (this.web?.step(this, want, H)) return;          // swinging

    // --- along the ground
    const top = want.run ? RUN : WALK, moving = want.x || want.z;
    if (this.flying) {
      // after a swing: the speed carries on, the keys steer a little, the air slows it
      const drag = Math.max(0, 1 - DRAG * vel.length() * H);
      vel.x = (vel.x + want.x * FLY * H) * drag; vel.z = (vel.z + want.z * FLY * H) * drag; vel.y *= drag;
    } else if (this.carry && this.grounded) {
      // landed from a swing: the speed runs out over a few metres instead of all at once
      let dx = want.x * top - vel.x, dz = want.z * top - vel.z;
      const dv = Math.hypot(dx, dz), most = SKID * H;
      if (dv > most) { dx *= most / dv; dz *= most / dv; }
      vel.x += dx; vel.z += dz;
      if (this.speed <= top + 0.1) this.carry = false;
    } else {
      const k = 1 - Math.exp(-(this.grounded ? (moving ? 8 : 12) : 1.6) * H);
      vel.x += (want.x * top - vel.x) * k;
      vel.z += (want.z * top - vel.z) * k;
    }
    const x0 = pos.x, z0 = pos.z, before = this.speed;
    let x = x0 + vel.x * H, z = z0 + vel.z * H;

    // water stops the feet, except under a bridge deck; along the bank they slide
    if (this.#wet(x, z) && !this.#wet(x0, z0)) {
      if (!this.#wet(x, z0)) z = z0; else if (!this.#wet(x0, z)) x = x0; else { x = x0; z = z0; }
    }
    pos.x = x; pos.z = z;
    const reach = this.grounded ? REACH : 0.3;
    world.pushOut(pos, RADIUS, pos.y + reach, pos.y + HEIGHT);
    const c = world.campus;
    pos.x = Math.min(Math.max(pos.x, c.x0), c.x1);
    pos.z = Math.min(Math.max(pos.z, c.z0), c.z1);
    // a roof that slopes down to the ground: stop where the head would go through
    const room = world.headroom(pos.x, pos.y + 1, pos.z, HEIGHT - 1);
    if (room < HEIGHT - 1 && this.grounded && world.headroom(x0, pos.y + 1, z0, HEIGHT - 1) >= HEIGHT - 1) { pos.x = x0; pos.z = z0; }
    if (this.#wet(pos.x, pos.z) && !this.#wet(x0, z0)) { pos.x = x0; pos.z = z0; }
    if (world.indoors(pos.x, pos.y + 0.9, pos.z) && !world.indoors(x0, pos.y + 0.9, z0)) { pos.x = x0; pos.z = z0; }

    // what was really covered is the new speed, so walking into a wall is standing still; being pushed adds none
    vel.x = (pos.x - x0) / H; vel.z = (pos.z - z0) / H;
    const now = this.speed;
    if (now > before && now > 1e-6) { vel.x *= before / now; vel.z *= before / now; }

    // --- up and down
    if (jump && (this.grounded || this.airTime < COYOTE) && vel.y <= 0) { vel.y = JUMP; this.grounded = false; this.airTime = COYOTE; }
    if (this.grounded) {
      const floor = this.floor(pos.x, pos.z, pos.y + REACH);
      const rise = floor - pos.y;
      if (rise < -DROP) { this.grounded = false; this.airTime = 0; vel.y = 0; if (this.carry) this.flying = true; }
      else { if (Math.abs(rise) > 0.04) this.lift += rise; pos.y = floor; }
    } else {
      this.airTime += H;
      const soaring = this.flying;
      vel.y -= GRAVITY * H;
      if (this.flying && vel.y < -TERMINAL) vel.y = -TERMINAL;
      if (vel.y > 0 && world.headroom(pos.x, pos.y + 1, pos.z, HEIGHT - 0.9) < HEIGHT - 0.95) vel.y = 0;
      pos.y += vel.y * H;
      const floor = this.floor(pos.x, pos.z, pos.y + (vel.y > 0 ? 0.02 : 0.3));
      if (vel.y > 0) pos.y = Math.max(pos.y, floor);          // jumping up a slope
      else if (pos.y <= floor) {
        if (floor - pos.y > 0.04) this.lift += floor - pos.y;
        pos.y = floor; this.landed = -vel.y; vel.y = 0; this.grounded = true; this.airTime = 0;
        if (this.flying) { this.flying = false; this.carry = this.speed > RUN; }
      }
      // falling fast past a thin ledge beside the body, or landing on one: out of the wall now, not one step later
      if (soaring) {
        const fx = pos.x, fz = pos.z;
        world.pushOut(pos, RADIUS, pos.y + 0.3, pos.y + HEIGHT);
        if (world.indoors(pos.x, pos.y + 0.9, pos.z)) { pos.x = fx; pos.z = fz; }
        // Clearing the wall can move both feet off a narrow sill. Do not start a
        // new walk in mid-air at the old contact height.
        if (this.grounded && (fx !== pos.x || fz !== pos.z) && this.floor(pos.x, pos.z, pos.y + 0.05) < pos.y - 0.3) {
          this.grounded = this.carry = false;
          this.flying = true;
          this.airTime = COYOTE;
          this.landed = 0;
        }
      }
    }

    // --- face the way it goes
    const was = this.yaw;
    if (this.flying && this.speed > 1) {                // through the air: the way it flies
      let d = Math.atan2(vel.x, -vel.z) - this.yaw;
      d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;
      this.yaw += d * (1 - Math.exp(-5 * H));
    } else if (moving && this.speed > 0.15) {
      let d = Math.atan2(want.x, -want.z) - this.yaw;
      d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;
      this.yaw += d * (1 - Math.exp(-(this.grounded ? 11 : 4) * H));
    }
    this.turn += ((this.yaw - was) / H - this.turn) * (1 - Math.exp(-10 * H));
  }

  /**
   * The floor under the feet: the highest support under a small disc, not only under the middle. Pushed off a wall onto
   * a low ledge beside it, or into a gap narrower than the body, the feet still find the edge they overlap.
   */
  floor(x, z, reach) {
    let y = this.world.support(x, z, reach);
    for (const [dx, dz] of RING) y = Math.max(y, this.world.support(x + dx, z + dz, reach));
    return y;
  }

  #wet(x, z) {
    const w = this.world;
    return w.isWater(x, z) && w.support(x, z, this.pos.y + REACH) - w.terrain.surfaceAt(x, z) < 0.25;
  }
}
