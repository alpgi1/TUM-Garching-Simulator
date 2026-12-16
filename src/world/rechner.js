// 00.05.011, local north frame. Mapped outline, fitted to the Magistrale wall.
// Door centres, clear sizes and height from OSM way 106374207 and its door nodes.
import { N_BACK, FLOOR, NF } from './magistrale.js';

export const RECHNER = {
  west: 19.74,
  east: 37.62,
  front: N_BACK,
  back: -29.92,
  height: 3.64,
  width: 2.01,
  doors: [
    { u: 22.79, height: 2.22 },
    { u: 31.82, height: 2.125 },
  ],
};

export function inRechner(p) {
  const [u, v] = NF.l(p.x, p.z);
  const r = RECHNER;
  return u >= r.west && u <= r.east && v >= r.back && v < r.front && p.y >= FLOOR - 0.15 && p.y < FLOOR + r.height;
}
