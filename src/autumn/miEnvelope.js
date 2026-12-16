// The glass in mi-hall has a clear inner face. Give that face its own framing,
// jambs and reveals in the local coordinates used by tools/models/mi.mjs.
import * as T from 'three/webgpu';
import { BRIDGES, FLOOR, GE, GW, LEVELS, N_EAST, N_EDGE, S_EDGE, S_WEST, uS, southV } from '../world/magistrale.js';
import { SOUTH_BAY } from '../world/miBistro.js';
import { point as p } from './shapes.js';

const steel = 0x87969f,
  silver = 0xb9c2c7,
  rubber = 0x3b4e56,
  white = 0xe9ebea;
const up = p(0, 1, 0);
const eave = v => 22.75 + 0.142 * (v + 10);

// Keep all frame sections in the existing instancing batches.
function bar({ box }, a, b, width, colour = steel) {
  const d = b.clone().sub(a),
    length = d.length();
  if (length < 0.001) return;
  const centre = a.clone().lerp(b, 0.5);
  box(
    colour,
    centre.x,
    centre.y,
    centre.z,
    width,
    length + width * 0.35,
    width,
    new T.Quaternion().setFromUnitVectors(up, d.normalize()),
  );
}

// A sloped head, mullions and transoms in each local curtain wall. The two
// intervals flanking a portal stop at the jambs, leaving the full door clear.
function screen(kit, at, left, right, base, top, count, door = null) {
  const spans = door
    ? [
        [left, door[0]],
        [door[1], right],
      ]
    : [[left, right]];
  for (let i = 0; i <= count; i++) {
    const u = left + ((right - left) * i) / count;
    if (door && u > door[0] - 0.13 && u < door[1] + 0.13) continue;
    bar(kit, at(u, base), at(u, top(u)), i === 0 || i === count ? 0.145 : 0.084);
  }
  bar(kit, at(left, top(left)), at(right, top(right)), 0.23, rubber);
  for (const [a, b] of spans) {
    bar(kit, at(a, base + 0.048), at(b, base + 0.048), 0.182);
    if (base === FLOOR) {
      bar(kit, at(a, base + 0.24), at(b, base + 0.24), 0.135, rubber);
      for (const dy of [1.01, 1.08]) bar(kit, at(a, base + dy), at(b, base + dy), 0.036, silver);
    }
  }
  for (let y = base + 1.3; y < Math.max(top(left), top(right)) - 0.14; y += 1.3) {
    for (let [a, b] of door && y < 9.0 ? spans : [[left, right]]) {
      const ya = top(a),
        yb = top(b);
      if (Math.max(ya, yb) < y) continue;
      if (Math.min(ya, yb) < y) {
        const cut = a + ((b - a) * (y - ya)) / (yb - ya);
        if (ya < y) a = cut;
        else b = cut;
      }
      bar(kit, at(a, y), at(b, y), 0.062);
    }
  }
  if (!door) return;
  for (const u of door) bar(kit, at(u, FLOOR), at(u, top(u)), 0.121, rubber);
  bar(kit, at(door[0], 9.1), at(door[1], 9.1), 0.177, rubber);
  bar(kit, at(door[0], 9.24), at(door[1], 9.24), 0.088, silver);
}

function glassEnds(n, s) {
  // North porch. The façade leans out 1.7 m at its foot. The final bay
  // starts on the elliptical lecture hall roof, above its solid wall.
  const north = (u, y) => p(u, y, -12.53 + ((y - 6.6) * 1.7) / 16);
  const stop = 72.6,
    topN = eave(-10.9) - 0.16;
  screen(n, north, N_EAST, stop, FLOOR, () => topN, 10, [56.22, 59.38]);
  screen(n, north, stop, GE, 13.43, () => topN, 2);
  // Inside edge of the two glazed joints immediately above the opening.
  for (const x of [56.3, 59.3]) bar(n, north(x, 9.23), north(x, topN), 0.073, steel);
  bar(n, north(N_EAST, FLOOR), north(N_EAST, topN), 0.232);
  bar(n, north(stop, 13.36), north(GE, 13.36), 0.284);
  // Visible from the east gallery over the recessed roof gravel.
  n.box(steel, (stop + GE) / 2, 13.155, -11.85, GE - stop, 0.559, 0.188);
  // The straight glass ends at the intersection on the drum roof. At
  // floor level that ellipse recedes to u 73.22, leaving a tapered opening.
  const rake = new T.Quaternion().setFromAxisAngle(p(1, 0, 0), Math.atan(1.7 / 16));
  n.box(steel, 72.93, 9.986, -12.17, 0.798, 6.96, 0.124, rake);
  // Close the wedge between the leaning glass and the upright gable.
  bar(n, north(GE - 0.07, 13.34), north(GE - 0.07, topN), 0.26);
  for (const x of [55.44, 60.16]) {
    n.box(0x9e3b32, x, 8.15, -12.275, 0.2, 3.2, 0.43);
    n.box(silver, x, 7.53, -12.038, 0.169, 0.061, 0.092);
  }
  n.box(0x983f34, 57.8, 9.655, -12.26, 4.92, 0.427, 0.394);
  n.lamp(0xfff2d1, 57.8, 9.424, -12.27, 2.77, 0.039, 0.212);
  n.box(0x3c4748, 57.8, FLOOR + 0.009, -13.82, 2.9, 0.015, 1.93);
  for (let i = 0; i < 18; i++) n.box(steel, 57.8, FLOOR + 0.022, -14.67 + i * 0.1, 2.86, 0.009, 0.021);

  // The actual east door is only the middle 2.4 m of the bay under the canopy.
  const east = (v, y) => p(GE - 0.064, y, v),
    drum = 7.532,
    limit = southV(GE),
    mid = (drum + limit) / 2;
  const top = v => eave(v) - 0.16;
  screen(n, east, -10.9, drum, 13.45, top, 7);
  screen(n, east, drum, limit, FLOOR, top, 2, [mid - 1.28, mid + 1.28]);
  bar(n, east(-10.9, 13.43), east(drum, 13.43), 0.295);
  bar(n, east(-10.89, top(-10.89)), east(limit, top(limit)), 0.24);
  for (const z of [mid - 1.64, mid + 1.64]) {
    n.box(steel, GE - 0.156, 7.78, z, 0.062, 0.61, 0.039);
    for (const dy of [-0.265, 0.265]) n.box(steel, GE - 0.114, 7.78 + dy, z, 0.094, 0.035, 0.038);
  }

  // West portal and the library above its stone return. The clear face
  // of the gable starts at the library parapet rather than at floor level.
  const west = (v, y) => p(GW + 0.07, y, v);
  screen(n, west, -9.3, -2.7, FLOOR, top, 3, [-7.78, -5.52]);
  screen(n, west, -2.7, southV(GW), 16.6, top, 1);
  n.box(silver, GW + 0.065, 22.26, -10.38, 0.197, 0.62, 2.25);
  n.box(rubber, GW + 0.053, 21.98, -11.78, 0.184, 0.41, 1.28);
  n.box(0xa64138, -75.746, 9.49, -6.65, 0.132, 0.734, 3.24);
  for (const z of [-8.08, -5.22]) n.box(0xa64138, -75.74, 8.02, z, 0.136, 2.94, 0.352);

  // West-facing view of the southern return. The glass rises above the
  // library at u = -62, alongside the red (closed) south porch.
  const westTop = u => eave(southV(u)) - 0.16;
  const leaning = (u, y) => p(uS(u), y, S_EDGE + 0.148 * (westTop(u) - y) - 0.054);
  screen(s, leaning, GW, -62, 16.56, westTop, 6);
  screen(s, leaning, -62, -46.13, FLOOR, westTop, 6);
  bar(s, leaning(-46.13, FLOOR), leaning(-46.13, westTop(-46.13)), 0.26);
  bar(s, leaning(-62, 16.59), leaning(GW, 16.59), 0.31);
  // The small glazed strip above the south offices follows the roof slope.
  screen(s, (u, y) => p(uS(u), y, S_EDGE - 0.049), -46.13, GE, 22.28, westTop, 47);
}

function roof(n) {
  // The outer shell already carries the primary 5.2 m girders. Fit the
  // narrower glazing grid underneath and cap both long roof junctions.
  n.box(silver, (GW + GE) * 0.5, 22.35, -10.908, GE - GW, 0.507, 0.206);
  for (let i = 0; i < 29; i++) {
    const x = GW + 2.6 + i * 5.2;
    for (const step of [1, 2]) {
      const u = x + (step * 5.2) / 3;
      const v = southV(u);
      bar(n, p(u, eave(-10.9) - 0.191, -10.9), p(u, eave(v) - 0.191, v), 0.048, rubber);
    }
    const south = southV(x);
    for (const v of [-10.84, south - 0.107]) {
      n.box(steel, x, eave(v) - 0.628, v, 0.331, 0.546, 0.253);
      n.box(rubber, x, eave(v) - 0.902, v, 0.438, 0.046, 0.33);
    }
  }
  for (let v = -10; v < southV(GE) - 0.15; v += 1.25) {
    const from = Math.max(GW, GW + ((v - southV(GW)) * (GE - GW)) / (southV(GE) - southV(GW)));
    n.box(rubber, (from + GE) / 2, eave(v) - 0.196, v, GE - from, 0.06, 0.044);
  }
}

function gallery(kit, north) {
  const bays = north
    ? [[GW, N_EAST, N_EDGE]]
    : [
        [S_WEST, SOUTH_BAY.west, S_EDGE],
        [SOUTH_BAY.west, SOUTH_BAY.east, SOUTH_BAY.rail],
        [SOUTH_BAY.east, uS(GE), S_EDGE],
      ];
  for (const [left, right, z] of bays) {
    const sign = north ? 1 : -1;
    const steps = Math.round((right - left) / 1.6);
    // Finish the top coffer above the hangers, including the wider central bay.
    const back = north ? -10.94 : S_EDGE + 0.05;
    kit.box(white, (left + right) / 2, 21.91, (z + back) / 2, right - left, 0.2, Math.abs(z - back) + 0.14);
    kit.box(steel, (left + right) / 2, 22.017, z, right - left, 0.026, 0.13);
    for (const [level, y] of LEVELS.entries()) {
      // The white fascia and narrow metal lips continue under each crossing.
      const centre = (left + right) * 0.5;
      kit.box(white, centre, y - 0.194, z + sign * 0.014, right - left, 0.28, 0.05);
      kit.box(steel, centre, y - 0.044, z + sign * 0.021, right - left, 0.077, 0.064);
      kit.box(rubber, centre, y - 0.337, z + sign * 0.017, right - left, 0.026, 0.057);
      const top = (LEVELS[level + 1] ?? 22.16) - 0.35;
      for (let j = 1; j < steps; j++) {
        const x = left + ((right - left) * j) / steps;
        if (BRIDGES.some(b => b.level === level && Math.abs((north ? b.u : uS(b.u)) - x) < b.w / 2 + 0.24)) continue;
        kit.box(steel, x, (top + y) / 2, z, 0.046, top - y, 0.068);
        kit.box(silver, x, y + 0.094, z, 0.084, 0.173, 0.091);
      }
    }
  }
}

export function hallEnvelope(n, s) {
  glassEnds(n, s);
  roof(n);
  gallery(n, true);
  gallery(s, false);
}
