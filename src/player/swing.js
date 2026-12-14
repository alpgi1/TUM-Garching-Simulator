// swing.js: web swinging, a prototype behind ?swing.
//
// A web is a rope from the hand to a point high on a building: the top edge of a wall, a wall itself, or the underside of
// a roof. Held, it swings the player as a pendulum in Body's fixed steps; let go, the player flies on with the speed of
// the swing (Body.flying) until the feet find the ground again. When nothing is in reach, nothing happens.
//
//   find(eye, dir, body)   where a web shot now would stick: straight along the camera's aim, or else the best of a fan
//                          of rays from the hand, around the camera's heading and upwards
//   attach(body, anchor)   the web sticks; if it is longer than the swing has room for under the anchor, it reels in
//   step(body, want, H)    one fixed step of the swing (called by Body while a web is held)
//   release(body, jump)    let go: fly on, a little higher; with a jump, higher still and away from a wall
//
// The rope is a distance limit, not a spring: the hand may come closer to the anchor (the web goes slack) but never
// further than its length. The keys push the player across the rope (W along the swing pumps it), Shift reels in, and at
// the top of a reeled-in web on a roof edge, W or Shift climbs onto the roof.
import * as THREE from 'three';
import { HEIGHT, RADIUS, GRAVITY } from './body.js';

export const WEB = {
  range: 46,          // m, longest web from the hand: most campus buildings are 10-30 m high and stand 20-60 m apart
  rise: 2,            // m, the anchor must be at least this far above the hand, or there is nothing to swing from
  steep: 0.42,        // and at least this steep (sine, 25°): a flatter web drags the player along the ground
  grip: 2.0,          // m above the feet: the hand of the raised arm, where the rope pulls
  minLen: 2.4,        // m, the shortest rope (reeled all the way in, hanging under a roof edge)
  clear: 0.5,         // m, the feet stay this far above the ground under the anchor at the bottom of a swing
  reel: 11,           // m/s, how fast a web too long for the swing pulls in (the yank of a web shot from the ground),
  yank: 20,           // m/s, ...up to this when much too long
  reelHeld: 7,        // m/s, reeling in with Shift, or up a wall the swing ran into
  pump: 6,            // m/s², the keys push the player across the rope
  drag: 0.003,        // 1/m, air: v' = -drag |v| v (about 60 m/s at most in free fall)
  maxSpeed: 26,       // m/s
  letGo: 1.5,         // m/s up when letting go at speed: a flick of the wrist
  jumpUp: 4.5,        // m/s up when jumping off (Space)
  kickOff: 3,         // m/s away from a wall touched just before jumping off
  climb: 0.45,        // s, from the end of a reeled-in web onto the roof
};

const ELEVATIONS = [0.42, 0.66, 0.9, 1.15];             // rad above the horizon: the fan of assisting rays
const YAWS = [0, -0.2, 0.2, -0.42, 0.42];                // rad either side of the camera's heading
const _u = new THREE.Vector3(), _g = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Vector3();
const DOWN = new THREE.Vector3(0, -1, 0);
const angle = a => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI;
const smooth = t => t * t * (3 - 2 * t);

export class Swing {
  constructor(world) {
    this.world = world;
    this.on = false;                                   // a web is held
    this.anchor = new THREE.Vector3();
    this.normal = new THREE.Vector3();                 // of the surface the web sticks to, facing out
    this.kind = '';                                    // 'edge' (top of a wall), 'wall' or 'under' (a ceiling)
    this.len = 0;                                      // rope length now
    this.target = 0;                                   // what it reels in to by itself
    this.time = 0;                                     // since it stuck
    this.hand = 1;                                     // 1 right, -1 left: the hand on the anchor's side
    this.taut = false;
    this.touch = 0;                                    // how long the feet have been on the ground while swinging
    this.blocked = 0;                                  // how long something has been in the way of the rope
    this.wall = new THREE.Vector3();                   // the last wall touched, and how long ago
    this.wallAge = 9;
    this.climbing = null;                              // { from, to, t } while climbing onto a roof
    this.up = false;                                   // reeling up a wall towards a roof edge, to climb over it
    this.ended = '';                                   // why the last web ended: 'let go', 'jump', 'landed', 'cut', 'climbed'
    this.count = 0;                                    // webs shot (for checks)
  }

  // ------------------------------------------------------------------ aiming

  /**
   * Where a web shot now would stick, or null. eye and dir: the camera and its unit forward vector.
   * @returns {{ point: THREE.Vector3, normal: THREE.Vector3, kind: string, dist: number, safe: number, assisted: boolean } | null}
   */
  find(eye, dir, body) {
    const grip = _g.copy(body.pos); grip.y += WEB.grip;
    // straight along the crosshair, from where the camera's ray passes the player
    const from = _p.copy(eye).addScaledVector(dir, Math.max(0, _d.subVectors(grip, eye).dot(dir)));
    const hit = this.world.raycast(from, dir, WEB.range + 20);
    const direct = hit && this.#valid(this.#place(hit.point, hit.normal, grip), grip);
    if (direct) return { ...direct, assisted: false };

    // assisted: a fan of rays from the hand, around the camera's heading and from low to steep. The likeliest first, so
    // that the costlier tests (line of sight, room below) are only made for a candidate that could still win.
    const heading = Math.atan2(dir.x, -dir.z), pitch = Math.asin(THREE.MathUtils.clamp(dir.y, -1, 1));
    let best = null, bestScore = -Infinity;
    const els = pitch > ELEVATIONS[0] ? [pitch, ...ELEVATIONS] : ELEVATIONS;
    for (const dy of YAWS) for (const el of els) {
      const a = heading + dy, c = Math.cos(el);
      _u.set(Math.sin(a) * c, Math.sin(el), -Math.cos(a) * c);
      const h = this.world.raycast(grip.clone(), _u, WEB.range);
      const cand = h && this.#place(h.point, h.normal, grip);
      if (!cand) continue;
      const dx = cand.point.x - grip.x, dz = cand.point.z - grip.z;
      const off = Math.abs(angle(Math.atan2(dx, -dz) - heading)), rise = Math.atan2(cand.point.y - grip.y, Math.hypot(dx, dz));
      // near the aim, a steep but not vertical web, not too long or too short; a roof edge is the best hold
      const score = -1.6 * off - 0.9 * Math.abs(rise - 0.85) - 0.012 * Math.abs(cand.dist - 22) + (cand.kind === 'edge' ? 0.12 : 0);
      if (score > bestScore && this.#valid(cand, grip)) { bestScore = score; best = cand; }
    }
    return best && { ...best, assisted: true };
  }

  /** A surface point as a place for the web, or null: moved up to the top of a wall when that is near. */
  #place(point, normal, grip) {
    if (normal.y > 0.6) return null;                    // a floor, or a roof seen from above: nothing to hang from
    const p = point.clone(), n = normal.clone();
    let kind = n.y < -0.5 ? 'under' : 'wall';
    if (kind === 'wall') {
      // the top of the wall, if it is within a few metres: look down from above, just inside the wall
      const h = Math.hypot(n.x, n.z) || 1;
      _q.set(p.x - n.x / h * 0.3, p.y + 4, p.z - n.z / h * 0.3);
      const top = this.world.raycast(_q, DOWN, 4.2);
      if (top && top.normal.y > 0.7 && top.point.y > p.y + 0.05) { p.y = top.point.y; kind = 'edge'; }
      n.y = 0; n.normalize();
    }
    p.addScaledVector(n, 0.05);
    const dist = p.distanceTo(grip);
    if (dist > WEB.range || dist < WEB.minLen + 0.6 || p.y < grip.y + WEB.rise || p.y - grip.y < dist * WEB.steep) return null;
    return { point: p, normal: n, kind, dist, safe: 0 };
  }

  /** The place, if nothing is in the way from the hand and there is room under it for a swing; null if not. */
  #valid(c, grip) {
    if (!c) return null;
    const w = this.world, { point: p, normal: n, dist } = c;
    _d.subVectors(p, grip).divideScalar(dist);
    if (w.raycast(grip.clone(), _d, dist - 0.35)) return null;
    // room under the anchor: the highest surface below it, a metre out from the wall
    const below = w.support(p.x + n.x, p.z + n.z, p.y - 0.4);
    c.safe = p.y - below - WEB.grip - WEB.clear;
    return c.safe < WEB.minLen ? null : c;
  }

  // ------------------------------------------------------------------ the web

  attach(body, a) {
    this.on = true;
    this.anchor.copy(a.point); this.normal.copy(a.normal); this.kind = a.kind;
    const grip = _g.copy(body.pos); grip.y += WEB.grip;
    this.len = grip.distanceTo(this.anchor);
    this.target = Math.min(this.len, a.safe);
    this.time = 0; this.touch = 0; this.blocked = 0; this.wallAge = 9; this.hang = 0; this.climbing = null; this.up = false; this.ended = '';
    this.count++;
    // the hand on the anchor's side of the body
    const fx = Math.sin(body.yaw), fz = -Math.cos(body.yaw);
    this.hand = (this.anchor.x - body.pos.x) * -fz + (this.anchor.z - body.pos.z) * fx >= 0 ? 1 : -1;
    if (body.grounded) { body.vel.y = Math.max(body.vel.y, 2.5); body.grounded = false; }   // off the ground with the yank
    body.flying = false; body.carry = false; body.lift = 0;
  }

  /** Let go (unless already climbing over a roof edge, which finishes by itself). */
  release(body, jump = false) {
    if (!this.on || this.climbing) return;
    this.on = false;
    this.ended = jump ? 'jump' : 'let go';
    const v = body.vel;
    if (jump) {
      v.x *= 1.05; v.z *= 1.05;
      v.y = Math.max(v.y, 0) + WEB.jumpUp;
      if (this.wallAge < 0.25) v.addScaledVector(this.wall, WEB.kickOff);
    } else if (v.length() > 4) v.y += WEB.letGo;
    body.grounded = false; body.flying = true; body.airTime = 1;
  }

  /** One fixed step while the web is held. Returns false when there is no web (Body then walks as usual). */
  step(b, want, H) {
    if (!this.on) return false;
    const w = this.world, { pos, vel } = b;
    this.time += H; this.wallAge += H;
    if (this.climbing) { this.#climb(b, H); return true; }

    // --- forces: gravity, the keys across the rope, air
    vel.y -= GRAVITY * H;
    const grip = _g.copy(pos); grip.y += WEB.grip;
    const u = _u.subVectors(this.anchor, grip), d = u.length();
    u.divideScalar(d || 1);
    if (this.up) vel.copy(u).multiplyScalar(WEB.reelHeld);          // up the wall: the web winches, hand over hand
    else if (want.x || want.z) {
      const along = want.x * u.x + want.z * u.z;
      vel.x += (want.x - u.x * along) * WEB.pump * H;
      vel.y += -u.y * along * WEB.pump * H;
      vel.z += (want.z - u.z * along) * WEB.pump * H;
    }
    let s = vel.length();
    vel.multiplyScalar(Math.max(0, 1 - WEB.drag * s * H));
    s = vel.length();
    if (s > WEB.maxSpeed) vel.multiplyScalar(WEB.maxSpeed / s);
    const before = Math.min(s, WEB.maxSpeed);

    // --- reel: down to the room under the anchor by itself (fast while much too long, building up over a moment),
    // further with Shift or up a wall
    const floor = want.run || this.up ? WEB.minLen : this.target, extra = this.len - this.target;
    const yank = THREE.MathUtils.clamp(extra * 2.5, WEB.reel, WEB.yank) * Math.min(1, 0.3 + this.time / 0.3);
    const rate = extra > 0.01 ? yank : want.run || this.up ? WEB.reelHeld : 0;
    const reel = this.len > floor ? Math.min(rate, (this.len - floor) / H) : 0;
    this.len -= reel * H;

    // --- move in small pieces: the rope, walls, ceilings, the ground
    const n = Math.max(1, Math.ceil(vel.length() * H / 0.1)), h = H / n;
    let ground = false;
    for (let i = 0; i < n; i++) {
      const x0 = pos.x, y0 = pos.y, z0 = pos.z;
      pos.addScaledVector(vel, h);
      // a taut rope keeps the hand on its sphere and takes the speed outwards (while reeling: pulls in at that rate)
      grip.copy(pos).y += WEB.grip;
      const r = _d.subVectors(grip, this.anchor), dist = r.length();
      this.taut = dist >= this.len - 0.02;
      if (dist > this.len && dist > 1e-6) {
        r.divideScalar(dist);
        pos.addScaledVector(r, this.len - dist);
        const out = vel.dot(r);
        if (out > -reel) vel.addScaledVector(r, -(out + reel));
      }
      // walls: pushed out sideways, the speed into the wall is lost, along it kept
      const px = pos.x, pz = pos.z;
      if (w.pushOut(pos, RADIUS, pos.y + 0.3, pos.y + HEIGHT) > 1e-5) {
        let nx = pos.x - px, nz = pos.z - pz;
        const l = Math.hypot(nx, nz); nx /= l; nz /= l;
        const into = vel.x * nx + vel.z * nz;
        if (into < 0) { vel.x -= nx * into; vel.z -= nz * into; }
        this.wall.set(nx, 0, nz); this.wallAge = 0;
        // hanging against the wall under the roof edge the web is on (not sliding along it): run up the web, over the edge
        const along = Math.hypot(vel.x, vel.z);
        if (this.kind === 'edge' && nx * this.normal.x + nz * this.normal.z > 0.7 && along < 3) this.hang += h; else this.hang = 0;
        if (this.hang > 0.15) this.up = true;
      }
      // a ceiling stops the way up
      if (vel.y > 0 && w.headroom(pos.x, pos.y + 1, pos.z, HEIGHT - 0.9) < HEIGHT - 0.95) { pos.y = Math.min(pos.y, y0); vel.y = 0; }
      // the ground, or a roof: the feet stand on it, sliding
      const under = b.floor(pos.x, pos.z, pos.y + 0.3);
      if (pos.y <= under) {
        const rose = under - pos.y > 1e-4;
        pos.y = under; ground = true;
        if (vel.y < 0) { b.landed = Math.max(b.landed, -vel.y); vel.y = 0; }
        const f = Math.exp(-3 * h); vel.x *= f; vel.z *= f;
        // lifted onto a ledge in a facade (a sill, a fin): clear of the wall above it too, which may stand out further
        if (rose) w.pushOut(pos, RADIUS, pos.y + 0.3, pos.y + HEIGHT);
      }
      const c = w.campus;
      pos.x = Math.min(Math.max(pos.x, c.x0), c.x1); pos.z = Math.min(Math.max(pos.z, c.z0), c.z1);
      // never into a building through a gap: back to where it was, the speed gone
      if (w.indoors(pos.x, pos.y + 0.9, pos.z) && !w.indoors(x0, y0 + 0.9, z0)) { pos.set(x0, y0, z0); vel.set(0, Math.min(vel.y, 0), 0); }
    }
    // a reel pulls in, but does not wind a swing up faster than the reel itself (a skater's pirouette, in a web)
    const after = vel.length(), most = Math.max(before, reel);
    if (reel && !this.up && after > most) vel.multiplyScalar(most / after);

    // --- face the way it swings
    const was = b.yaw, hs = Math.hypot(vel.x, vel.z);
    if (hs > 1) b.yaw += angle(Math.atan2(vel.x, -vel.z) - b.yaw) * (1 - Math.exp(-5 * H));
    b.turn += ((b.yaw - was) / H - b.turn) * (1 - Math.exp(-10 * H));
    b.grounded = false; b.airTime = 1;

    // --- when the web ends by itself
    grip.copy(pos).y += WEB.grip;
    const dist = grip.distanceTo(this.anchor);
    this.touch = ground ? this.touch + H : 0;
    // feet down with a slack web, or barely moving: walking again
    if (this.touch > 0.08 && this.time > 0.3 && (dist < this.len - 0.15 || vel.length() < 1.2)) return this.#end(b, 'landed'), true;
    // something came between the hand and the anchor, or the swing went over the top
    if ((Math.round(this.time / H) & 7) === 0 && dist > 3) {
      _d.subVectors(this.anchor, grip).divideScalar(dist);
      this.blocked = w.raycast(grip.clone(), _d, dist - Math.max(1, dist * 0.08)) ? this.blocked + 8 * H : 0;
    }
    if (this.blocked > 0.25 || grip.y > this.anchor.y + 0.6) { this.release(b); this.ended = 'cut'; return true; }
    // at the top of a reeled-in web on a roof edge: over it, if run up the wall, or with W towards the wall or Shift
    if (this.kind === 'edge' && this.len <= WEB.minLen + 0.3 && dist < this.len + 0.4) {
      const towards = want.x * -this.normal.x + want.z * -this.normal.z;
      if (this.up || towards > 0.3 || want.run) this.#startClimb(b);
    }
    return true;
  }

  #end(b, why) {
    this.on = false; this.climbing = null; this.ended = why;
    b.grounded = true; b.flying = false; b.airTime = 0;
    b.carry = b.speed > 4;
  }

  /** Over the edge onto the roof: straight up beside the wall, then in. Only if the way is clear and there is room. */
  #startClimb(b) {
    const w = this.world, n = this.normal, from = b.pos, to = new THREE.Vector3(this.anchor.x - n.x * 0.75, 0, this.anchor.z - n.z * 0.75);
    to.y = w.support(to.x, to.z, this.anchor.y + 0.6);
    if (to.y < this.anchor.y - 1.2) return;            // the roof is far below the edge (a parapet before a deep drop)
    const top = Math.max(to.y, this.anchor.y) + 0.15;
    if (w.headroom(from.x, from.y + 1, from.z, top + HEIGHT - from.y - 0.9) < Infinity) return;      // a ceiling over the way up
    const p = new THREE.Vector3();
    for (let i = 0; i <= 4; i++) {
      p.lerpVectors(from, to, i / 4); p.y = i < 4 ? top : to.y;
      const x = p.x, z = p.z;
      if (w.pushOut(p, RADIUS - 0.05, p.y + 0.05, p.y + HEIGHT) > 0.02 || w.headroom(x, p.y + 0.3, z, HEIGHT - 0.3) < HEIGHT - 0.35 || w.indoors(x, p.y + 0.9, z)) return;
    }
    this.climbing = { from: from.clone(), to, top, t: 0 };
    b.vel.set(0, 0, 0);
  }

  #climb(b, H) {
    const c = this.climbing;
    c.t = Math.min(1, c.t + H / WEB.climb);
    const up = smooth(Math.min(1, c.t / 0.6)), over = smooth(Math.max(0, (c.t - 0.6) / 0.4));
    b.pos.set(c.from.x + (c.to.x - c.from.x) * over, c.from.y + (c.top - c.from.y) * up + (c.to.y - c.top) * over, c.from.z + (c.to.z - c.from.z) * over);
    if (c.t >= 1) { b.pos.copy(c.to); this.#end(b, 'climbed'); b.vel.set(-this.normal.x * 1.2, 0, -this.normal.z * 1.2); b.carry = false; }
  }
}
