// Garching-Forschungszentrum. Coordinates in metres, x across the platform
// to the east and z increasing towards Garching. See docs/buildings/u6.md.
import { ARRIVE_AT, DEPART_AT, ubahnSlot } from '../audio/director.js';
export const floorY = -1.94;
const theta = Math.atan2(29.56, 134.78);
const c = Math.cos(theta),
  s = Math.sin(theta);
export const stationFrame = {
  deg: (theta * 180) / Math.PI,
  w: (x, z) => [258.325 + x * c - z * s, -237.53 + x * s + z * c],
  l: (x, z) => [c * (x - 258.325) + s * (z + 237.53), c * (z + 237.53) - s * (x - 258.325)],
};
export const gates = [
  { id: 'A', x: 261.34, z: -248.51, dir: 1, point: [0.25, 8.6] },
  { id: 'B', x: 243.23, z: -170.47, dir: 1, point: [-1.85, 57.49] },
  { id: 'C', x: 220.64, z: -89.6, dir: -1, point: [-0.26, 129.31] },
];
// The final visible runs at A and C share an estimated riser height
// (7.02 m total drop / 45 OSM steps). The intermediate link is an E
// transfer. The top pad keeps an upright visitor and camera under the roof.
export const lowerFlight = {
  steps: 11,
  rise: (5.08 - floorY) / 45,
  tread: 0.331,
  foot: 6.126,
  width: 3.84,
};
export function fromEnd(dir, distance) {
  return dir === 1 ? distance : 138 - distance;
}

export function below(x, y, z) {
  if (y >= 2.07 || x < 209 || x > 279 || z < -255 || z > -88) return false;
  const [u, v] = stationFrame.l(x, z);
  return Math.abs(u) < 10.5 && v > -8 && v < 146;
}
export function passage(p) {
  const inside = below(p.x, p.y, p.z);
  if (inside) {
    const [u, v] = stationFrame.l(p.x, p.z);
    if (v < 10.65) return gates[0];
    if (v > 127.45) return gates[2];
    if (v > 48 && v < 59.65 && Math.abs(u) < 3.2) return gates[1];
  } else if (Math.abs(p.y - 2.344) < 0.24) {
    return gates.find(g => Math.abs(p.x - g.x) < 2.13 && Math.abs(p.z - g.z) < 1.61);
  }
  return null;
}

export function destination(gate, inward) {
  if (inward) {
    const [x, z] = stationFrame.w(...gate.point);
    return { x, z, y: floorY, yaw: (gate.dir === 1 ? -Math.PI : 0) + theta, pitch: 0.02 };
  }
  return { x: gate.x, y: 2.344, z: gate.z, yaw: gate.dir === 1 ? 0 : Math.PI, pitch: 0.06 };
}

// Surface visitors enter on the lower stair landing. Guide visits and the
// middle lift transfer still use the flat island destinations above.
export function lowerLanding(gate) {
  if (gate.id === 'B') return destination(gate, true);
  const { dir } = gate;
  const [x, z] = stationFrame.w(-dir * 0.68, fromEnd(dir, 1.7));
  return { x, z, y: floorY + lowerFlight.steps * lowerFlight.rise, yaw: theta + (dir === 1 ? -Math.PI : 0), pitch: -0.21 };
}

// A terminal working, tied to the same service slot as the audio. An
// approximate braking curve brings the six cars to rest along the island.
export const carPitch = 115 / 6;
export const doorOffsets = [-5.91, 0, 5.91];
export const carDoors = Array.from({ length: 6 }, (_, i) => {
  const centre = 69 + (i - 2.5) * carPitch;
  return doorOffsets.map(d => ({ car: i, centre, v: centre + d }));
}).flat();

export function openDoor(p, train) {
  if (!train?.boarding || !below(p.x, p.y, p.z) || Math.abs(p.y - floorY) > 0.12) return null;
  const [u, v] = stationFrame.l(p.x, p.z);
  if (u < 2.38 || u > 3.61) return null;
  return carDoors.find(door => Math.abs(door.v - v) < 0.83) ?? null;
}

export function trainAt(seconds) {
  const slot = ubahnSlot(seconds);
  if (!slot) return null;
  const { phase: t } = slot;
  const arrival = ARRIVE_AT + 13,
    early = arrival - t;
  const late = t - DEPART_AT;
  if (early > 24 || late > 24) return null;
  const offset = 0.445 * Math.max(0, early, late) ** 2;
  const open = Math.min(1, Math.max(0, Math.min(-early - 0.9, -late - 2.5) / 1.6));
  // Stop boarding before door movement. The simulation covers the terminus only.
  const boarding = open === 1 && late < -6;
  return { boarding, z: 69 + offset, doors: open * open * (3 - 2 * open), id: slot.n };
}
