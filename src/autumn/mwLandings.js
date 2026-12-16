// HENN 0112, long view with the green frame. The existing model has
// continuous gallery slabs, so the open stringers run alongside their edges.
import * as T from 'three/webgpu';

const steel = 0x60727e,
  rail = 0x344653,
  rim = 0x91a1a7,
  F = 6.01,
  z = -275.07,
  rad = 1.41;
export const landings = [10.24, 14.21, 18.18];
// East-going runs from OSM 1474166511, 1474165150 and 1474137871.
// Keep their x extents. See docs/buildings/mw.md for the lateral adjustment.
export const stairs = [
  [130.93, 133.8],
  [75.24, 78.12],
  [19.14, 22.01],
];

const shelf = new T.CylinderGeometry(rad, rad, 0.145, 12, 1, false, 0, Math.PI);
const ring = new T.TorusGeometry(rad - 0.028, 0.019, 5, 16, Math.PI).rotateZ(-Math.PI / 2).rotateX(Math.PI / 2);
const lip = new T.TorusGeometry(rad - 0.028, 0.037, 6, 16, Math.PI).rotateZ(-Math.PI / 2).rotateX(Math.PI / 2);

function flight({ box }, from, to, start, end, lane) {
  const turn = Math.atan((end - start) / (to - from));
  const tilt = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), turn);
  const x = (from + to) / 2,
    y = (start + end) / 2,
    width = Math.hypot(end - start, to - from);
  for (let j = 0; j < 11; j++) {
    const u = (j + 0.5) / 11;
    box(rim, from + (to - from) * u, start + (end - start) * u, lane, 0.285, 0.053, 1.27);
  }
  for (const sign of [-1, 1]) {
    const side = lane + sign * 0.65;
    box(steel, x, y - 0.047, side, width, 0.176, 0.065, tilt);
    for (const f of [0, 0.5, 1])
      box(steel, from + f * (to - from), start + f * (end - start) + 0.485, side, 0.037, 1.075, 0.036);
    for (const h of [0.24, 0.44, 0.64, 0.84, 1.02])
      box(rail, x, y + h, side, width, 0.027, h > 1 ? 0.059 : 0.026, tilt);
  }
}

export function stairTower(k, [a, b]) {
  const { box, place, solid, shadow } = k;
  for (const [j, y] of landings.entries()) {
    const prev = landings[j - 1] ?? F,
      mid = (prev + y) / 2;
    flight(k, a, b, prev, mid, z - 0.699);
    flight(k, b, a, mid, y, z + 0.699);
    place(shelf, steel, b, mid - 0.073, z, 1, 1, 1);
    for (let t = -3; t <= 3; t++) {
      const angle = (t * Math.PI) / 6;
      box(
        steel,
        b + (rad - 0.028) * Math.cos(angle),
        mid + 0.51,
        z + (rad - 0.028) * Math.sin(angle),
        0.044,
        1.03,
        0.044,
      );
    }
    for (let n = 1; n <= 6; n++) place(n === 6 ? lip : ring, n === 6 ? rail : rim, b, mid + n * 0.17, z, 1, 1, 1);
    // Straight landing against the gallery, with the stairs open on its east edge.
    box(steel, a - 0.704, y - 0.086, z - 0.079, 1.41, 0.172, 2.98);
    for (const side of [-1, 1]) box(rail, a - 1.386, y + 0.51, z + side * 1.37, 0.042, 1.02, 0.04);
    box(rail, a, y + 0.51, z + 1.37, 0.04, 1.02, 0.04);
    for (let n = 1; n <= 6; n++) {
      box(rail, a - 1.386, y + n * 0.17, z, 0.036, 0.027, 2.78);
      box(rail, a - 0.694, y + n * 0.17, z + 1.37, 1.39, 0.027, 0.036);
    }
  }
  // The upstairs rooms are closed. A strap at the foot marks the blocked route.
  box(0xc25635, a - 0.04, F + 0.85, z - 0.699, 0.022, 0.065, 1.35);
  solid((a + b) / 2, z, b - a, 2.81, F, 3.9);
  // Approximate the half-disc in three slices, preserving the curve along the walking line.
  for (let j = 0; j < 3; j++) {
    const r = rad / 3;
    solid(b + r * (j + 0.5), z, r, 2 * Math.sqrt(rad * rad - (r * (j + 0.35)) ** 2), F, 3.9);
  }
  shadow((a + b) / 2, F, z, 6.9, 4.65);
  shadow(a + 0.3, F, z - 0.69, 2.9, 2.28);
}
