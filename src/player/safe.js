// safe.js: getting unstuck. Every half second, a spot where the player stood well (on the ground, out of buildings, water
// and stair pits, touching nothing) goes into a ring of the last 32; unstuck() goes back to the newest of them that is at
// least 3 m away and still fine, or else to the nearest free spot.
//
// Both the browser (src/ui: hold R, the button on the map) and tools/check/map.mjs use it.
import * as THREE from 'three';
import { HEIGHT, RADIUS } from './body.js';

const EVERY = 0.5, KEEP = 32, MOVED = 1, AWAY = 3;
const _p = new THREE.Vector3();

/** Whether x, z lies in one of the hand-made models' stair pits (world.terrain.holes). */
export const inPit = (world, x, z) => (world.terrain.holes ?? []).some(o => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1);

/**
 * What is wrong with the body where it stands, or null: indoors, in water, below the ground, inside a solid part or on
 * air (the same tests as tools/check/walk.mjs).
 */
export function wrongSpot(world, b) {
  const { x, y, z } = b.pos, t = world.terrain;
  const onIsland = world.lower?.contains(x, y, z);
  if (onIsland && y < world.lower.floor - 0.05) return 'below the platform';
  if (world.indoors(x, y + 0.9, z)) return 'indoors';
  if (!onIsland && b.grounded && world.isWater(x, z) && y - t.surfaceAt(x, z) < 0.25) return 'in water';
  const pit = (t.holes ?? []).find(o => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1);
  if (!onIsland && pit && y < pit.floor - 0.05) return 'below the landing';
  if (!onIsland && !pit && y < t.surfaceAt(x, z) - 0.15) return 'below the ground';
  const up = world.headroom(x, y + 0.05, z, 0.6);
  if (b.grounded && up > 0.1 && up < 0.6 && world.hitNormal.y > 0) return 'inside a solid part';
  if (b.grounded && b.floor(x, z, y + 0.05) < y - 0.3) return 'standing on air';
  return null;
}

/** Whether a standing spot is a good one to come back to (or to get off the bike at). */
export function standable(world, x, y, z) {
  if (inPit(world, x, z) || world.isWater(x, z) || world.indoors(x, y + 0.9, z)) return false;
  _p.set(x, y, z);
  if (world.pushOut(_p, RADIUS, y + 0.35, y + HEIGHT) > 0.01) return false;
  return world.headroom(x, y + 0.4, z, HEIGHT) >= HEIGHT - 0.4;
}

export class SafeTrail {
  /** @param {CollisionWorld} world */
  constructor(world) {
    this.world = world;
    this.ring = [];
    this.t = 0;
  }

  /** Call every frame with the walker's body (or anything with pos, yaw, grounded). */
  update(dt, body) {
    this.t += dt;
    if (this.t < EVERY) return;
    this.t = 0;
    const { x, y, z } = body.pos, last = this.ring.at(-1);
    if (!body.grounded || (last && Math.hypot(x - last.x, z - last.z) < MOVED) || !standable(this.world, x, y, z)) return;
    this.ring.push({ x, y, z, yaw: body.yaw });
    if (this.ring.length > KEEP) this.ring.shift();
  }

  /** Forget the trail (after a teleport: the old spots are far away and mean nothing here). */
  clear() { this.ring.length = 0; this.t = 0; }

  /**
   * Where to go from the body's place: { x, y, z, yaw, from: 'trail' | 'free' }.
   * fits(x, y, z, yaw), if given, must also accept the spot (the bike checks its own room there).
   */
  unstuck(body, fits = null) {
    const { x, z } = body.pos;
    for (let i = this.ring.length - 1; i >= 0; i--) {
      const s = this.ring[i];
      if (Math.hypot(s.x - x, s.z - z) < AWAY || !standable(this.world, s.x, s.y, s.z) || (fits && !fits(s.x, s.y, s.z, s.yaw))) continue;
      this.ring.length = i + 1;                        // what came after it led here
      return { ...s, from: 'trail' };
    }
    const s = this.world.freeSpot(x, z, RADIUS, 1.8, (px, py, pz) => !inPit(this.world, px, pz) && (!fits || fits(px, py, pz, body.yaw)));
    return { ...s, yaw: body.yaw, from: 'free' };
  }
}
