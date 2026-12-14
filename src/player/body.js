// body.js: how the player moves: an upright capsule walked over the campus in fixed steps of 1/120 s.
//
// Fixed steps make a jump or a run come out the same at 30 and at 144 frames per second; what is drawn is blended
// between the last two steps. Directions are compass yaws: 0 looks north (-z), a quarter turn looks east (+x).
import * as THREE from 'three';

export const HEIGHT = 1.84, RADIUS = 0.3;
const STEP = 1 / 120;
const WALK = 1.4, RUN = 4.0;                           // m/s, real ones
const GRAVITY = 10.5, JUMP = 3.65;                     // a hop of 0.63 m: onto a bench, not over a wall
const REACH = 0.35;                                    // highest kerb taken in stride
const DROP = 0.4;                                      // deepest step down that keeps the feet on the ground
const COYOTE = 0.1;                                    // a jump still counts this long after leaving an edge
const FEET = 0.18;                                     // it stands on the highest point under a disc this wide (radius)
const RING = Array.from({ length: 6 }, (_, i) => [Math.sin(i * Math.PI / 3) * FEET, Math.cos(i * Math.PI / 3) * FEET]);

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
  }

  get speed() { return Math.hypot(this.vel.x, this.vel.z); }

  place(x, y, z, yaw = this.yaw) {
    this.pos.set(x, y, z);
    this.prev.copy(this.pos); this.shown.copy(this.pos);
    this.vel.set(0, 0, 0);
    this.yaw = yaw;
    this.turn = this.lift = this.left = this.airTime = 0;
    this.grounded = true;
  }

  /** @param {{ x: number, z: number, run: boolean, jump: boolean }} want  world direction (length 0..1) */
  update(dt, want) {
    this.left += Math.min(dt, 0.1);
    let jump = want.jump;
    while (this.left >= STEP) {
      this.left -= STEP;
      this.prev.copy(this.pos);
      this.#step(want, jump);
      jump = false;
    }
    if (want.jump && jump) this.held = true;           // no step this frame: keep the jump for the next one
    const a = this.left / STEP;
    this.lift *= Math.exp(-14 * dt);
    this.shown.lerpVectors(this.prev, this.pos, a);
    this.shown.y -= this.lift;
  }

  #step(want, jump) {
    const { world, pos, vel } = this, H = STEP;
    if (this.held) { jump = true; this.held = false; }

    // --- along the ground
    const top = want.run ? RUN : WALK, moving = want.x || want.z;
    const k = 1 - Math.exp(-(this.grounded ? (moving ? 8 : 12) : 1.6) * H);
    vel.x += (want.x * top - vel.x) * k;
    vel.z += (want.z * top - vel.z) * k;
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
      if (rise < -DROP) { this.grounded = false; this.airTime = 0; vel.y = 0; }
      else { if (Math.abs(rise) > 0.04) this.lift += rise; pos.y = floor; }
    } else {
      this.airTime += H;
      vel.y -= GRAVITY * H;
      if (vel.y > 0 && world.headroom(pos.x, pos.y + 1, pos.z, HEIGHT - 0.9) < HEIGHT - 0.95) vel.y = 0;
      pos.y += vel.y * H;
      const floor = this.floor(pos.x, pos.z, pos.y + (vel.y > 0 ? 0.02 : 0.3));
      if (vel.y > 0) pos.y = Math.max(pos.y, floor);          // jumping up a slope
      else if (pos.y <= floor) {
        if (floor - pos.y > 0.04) this.lift += floor - pos.y;
        pos.y = floor; this.landed = -vel.y; vel.y = 0; this.grounded = true; this.airTime = 0;
      }
    }

    // --- face the way it goes
    const was = this.yaw;
    if (moving && this.speed > 0.15) {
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
