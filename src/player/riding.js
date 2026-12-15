// riding.js: where the rider stands to get on and off the bike, and where a called bike appears. Pure functions on the
// collision world and the bike's body, shared by the player (src/player/index.js) and tools/check/ride.mjs.
import { RADIUS } from './body.js';
import { standable } from './safe.js';
import { WHEELBASE } from './bike.js';

export const SADDLE = -0.33;                          // m: the saddle's middle, from the bike's middle along the heading
export const SIDE = 0.58;                             // m: where the rider stands beside the bike, from its axis
export const REACH_E = 2.5;                           // m: E gets on within this distance of the bike, else calls it

/** The walker's spot beside the bike: side 1 is the bike's left, -1 its right, 0 behind it. */
export function besideBike(bike, side, at = bike.pos, yaw = bike.yaw) {
  const fx = Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = Math.sin(yaw);
  if (side === 0) { const d = WHEELBASE / 2 + 0.33 + RADIUS + 0.12; return { x: at.x - fx * d, z: at.z - fz * d, side }; }
  return { x: at.x + fx * SADDLE - rx * SIDE * side, z: at.z + fz * SADDLE - rz * SIDE * side, side };
}

/**
 * Where the rider gets off: the first of the bike's left, right and behind that the walker can stand on (dry, outdoors,
 * out of the pits, touching nothing, on ground within a kerb of the bike's). { x, y, z, side } or null.
 */
export function getOffSpot(world, bike) {
  for (const side of [1, -1, 0]) {
    const s = besideBike(bike, side);
    if (world.isWater(s.x, s.z)) continue;
    const y = world.support(s.x, s.z, bike.pos.y + 0.35);
    if (Math.abs(y - bike.pos.y) > 0.36 || !standable(world, s.x, y, s.z)) continue;
    return { x: s.x, y, z: s.z, side };
  }
  return null;
}

/** Distance from a point to the bike's long axis (between the ends of its tyres). */
export function axisDistance(x, z, b, yaw = b.yaw) {
  const fx = Math.sin(yaw), fz = -Math.cos(yaw), half = WHEELBASE / 2 + 0.33;
  const t = Math.max(-half, Math.min(half, (x - b.x) * fx + (z - b.z) * fz));
  return Math.hypot(x - (b.x + fx * t), z - (b.z + fz * t));
}

/**
 * Where a called bike appears: to the walker's right, facing the camera's yaw, if it fits there; else the nearest
 * spot that fits and keeps clear of the walker. { x, y, z, yaw } or null.
 */
export function callSpot(bike, at, yaw) {
  const rx = Math.cos(yaw), rz = Math.sin(yaw);
  const clear = (x, z, h) => axisDistance(at.x, at.z, { x, z }, h) > RADIUS + 0.3;
  return bike.findSpot(at.x + rx * 0.9, at.z + rz * 0.9, yaw, 12, clear);
}

/** The side of the bike the walker stands on: 1 left, -1 right. */
export function sideOf(bike, x, z) {
  const rx = Math.cos(bike.yaw), rz = Math.sin(bike.yaw);
  return (x - bike.pos.x) * rx + (z - bike.pos.z) * rz > 0 ? -1 : 1;
}
