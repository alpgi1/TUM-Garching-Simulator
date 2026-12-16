import { computerRoom } from './rechnerRoom.js';
import { rechnerDoors } from './rechnerDoors.js';
import { computerBanks } from './rechnerDesks.js';
import { coffee } from './miCoffee.js';
import { RECHNER } from '../world/rechner.js';
// See docs/buildings/mi.md for the two local frames and the photo key.
import * as T from 'three/webgpu';
import {
  slidePath,
  sampleAt,
  NF,
  SF,
  N_BACK,
  S_BACK,
  S_WEST,
  N_EAST,
  GE,
  GW,
  FLOOR as F,
  LEVELS,
  southV,
  uS,
} from '../world/magistrale.js';
import { point as p, random } from './shapes.js';
import { BISTRO, SOUTH_BAY } from '../world/miBistro.js';
import { foyer } from './miFoyer.js';
import { hallEnvelope } from './miEnvelope.js';
import { exhibition } from './ixQuadrat.js';
import { fittings } from './fittings.js';
import { positionWorld, vec2, vec3, dot } from 'three/tsl';
import { tnoise } from '../look/noise.js';

const steel = 0x7d8c96,
  ink = 0x243644,
  ivory = 0xf6f1dc,
  birch = 0xe7b273;

function grain(frame) {
  const m = new T.MeshStandardNodeMaterial({ roughness: 0.55 });
  const width = dot(positionWorld.xz, vec2(frame.c, frame.s));
  const length = dot(positionWorld.xz, vec2(-frame.s, frame.c));
  const q = vec2(width.add(positionWorld.y).mul(87), length.mul(2.4));
  const lines = tnoise(q, 2)
    .mul(0.17)
    .add(tnoise(q.mul(0.24), 1).mul(0.15));
  m.colorNode = vec3(lines.add(0.84));
  return m;
}
const northWood = grain(NF),
  southWood = grain(SF);

function galleries(kit, north) {
  const { box, sign, lamp } = kit;
  const dir = north ? 1 : -1,
    wall = north ? N_BACK : S_BACK;
  const v = d => wall + dir * d;
  const start = north ? N_EAST : S_WEST,
    end = north ? GW : uS(GE, S_BACK);
  const mid = (start + end) / 2,
    len = Math.abs(start - end);
  const face = north ? 0 : Math.PI;
  const bays = north
    ? [
        [40.3, 5],
        [5.8, 7],
        [-28.6, 9],
        [-63.1, 11],
      ]
    : [
        [56.6, 6],
        [24.6, 8],
        [-7.45, 10],
        [-39.4, 12],
      ];
  for (const [floor, y] of [F, ...LEVELS].entries()) {
    const top = (LEVELS[floor] ?? 22.02) - 0.32;
    // Stop the original skirting at the two new jambs.
    if (north && !floor) {
      for (const [a, b] of [
        [end, RECHNER.west],
        [RECHNER.east, start],
      ])
        box(steel, (a + b) / 2, y + 0.068, v(0.022), b - a, 0.136, 0.04);
    } else if (floor) box(steel, mid, y + 0.068, v(0.022), len, 0.136, 0.04);
    else
      for (const [a, b] of [
        [start, BISTRO.west],
        [BISTRO.east, end],
      ])
        box(steel, (a + b) / 2, y + 0.068, v(0.022), b - a, 0.136, 0.04);
    if (!north && floor) {
      // Front cladding behind the mapped 2.9 m central gallery.
      const { west: a, east: b, wall: w } = SOUTH_BAY;
      const h = top - y;
      box(0xe4e9e9, (a + b) / 2, y + h / 2, (w + wall) / 2, b - a, h, wall - w);
      kit.solid((a + b) / 2, (w + wall) / 2, b - a, wall - w, y, h);
      const doors = floor === 3 ? [-8.98, -6.96, -1.85, 0.71, 4.54, 13.32] : [-12.55, -6.96, 0.71, 6.35, 13.32];
      for (const x of doors) {
        box(steel, x, y + 1.106, w - 0.02, 1.127, 2.212, 0.055);
        box(0xd0d6d5, x, y + 1.08, w - 0.056, 1.048, 2.16, 0.037);
        box(ink, x + 0.38, y + 1.13, w - 0.106, 0.179, 0.033, 0.081);
      }
      for (const x of [floor === 3 ? -11.68 : -10.86, -4.5, 2.58, 9.78]) {
        box(steel, x, y + 1.64, w - 0.046, 1.71, 1.21, 0.09);
        sign('news' + (floor % 3), x, y + 1.64, w - 0.096, 1.62, 1.1, face);
        lamp(0xffefcd, x, top - 0.128, w - 0.37, 1.28, 0.074, 0.29);
      }
    }
    box(0xe4e9e9, mid, top - 0.062, v(0.13), len, 0.124, 0.24);
    for (let i = 0, q = 1.5; q + 6 < len; q += 7.2, i++) {
      const u = start - dir * (q + 0.55),
        w = u - dir * 3.25;
      if (north && !floor && (u > -38 || (u > -51.9 && w < -41.26) || Math.abs(w + 59.41) < 2)) continue;
      if (!north && !floor && u > 14 && u < 34) continue; // espresso counter and wing 8
      if (!north && ((floor && u > -17 && u < 16) || (!floor && u > -21 && u < 11.6))) continue;
      // Match the exact openings emitted by the model bake. The inset glass
      // remains visible around the pinboard and across the transom.
      for (const s of [-1, 1]) box(steel, u + s * 0.56, y + 1.11, v(0.016), 0.058, 2.22, 0.058);
      box(steel, u, y + 2.21, v(0.016), 1.18, 0.063, 0.058);
      box(0xd0d6d5, u, y + 1.04, v(0.014), 1.04, 2.06, 0.025);
      box(0x9ca5ab, u - dir * 0.42, y + 1.06, v(0.065), 0.057, 0.23, 0.055);
      box(0x4e5e66, u - dir * 0.36, y + 1.1, v(0.108), 0.18, 0.034, 0.042);
      box(0x384950, u + dir * 0.82, y + 1.52, v(0.035), 0.32, 0.19, 0.062);
      box(ivory, u + dir * 0.82, y + 1.52, v(0.069), 0.27, 0.13, 0.012);
      if ((floor + i) % 4 !== 2 && (north || floor || w < 1 || w > 10)) {
        box(steel, w, y + 1.66, v(0.05), 2.28, 1.22, 0.1);
        const key = (floor + i) % 5 === 0 ? 'study' : 'news' + ((i + floor) % 3);
        sign(key, w, y + 1.66, v(0.102), 2.18, 1.11, face);
      }
      box(steel, w, top - 0.19, v(0.34), 1.18, 0.12, 0.4);
      lamp(0xffefcd, w, top - 0.214, v(0.354), 1.11, 0.1, 0.414);
      if (!floor && i % 4 === 0) sign('exit', u, y + 2.51, v(0.025), 0.72, 0.35, face);
    }
    for (const [u, id] of bays) {
      if (!floor && ((north && id !== 11) || id === 8)) continue;
      const col = id % 3 === 0 ? 0xdfaa2b : 0x146e9c;
      // The room directory places the wing, the baked openings fix the
      // nearest door. Never draw a second door over a window.
      const bay = Math.round(((start - u) * dir - 2.05) / 7.2);
      // Wing 10 has a mapped double leaf below and narrower gallery doors
      // above. Its trim must sit on the new face, clear of the old wall.
      const door = id === 10 ? (floor ? -6.96 : -6.88) : start - dir * (2.05 + bay * 7.2);
      const panel = d => (id === 10 ? (floor ? SOUTH_BAY.wall - 0.05 : 6.43) - d : v(d));
      const half = id === 10 && !floor ? 0.93 : 0.63;
      box(col, door, y + 2.55, panel(0.01), 2 * half + 0.08, 0.64, 0.025);
      for (const s of [-1, 1]) box(col, door + half * s, y + 1.12, panel(0.027), 0.08, 2.24, 0.066);
      if (floor) {
        const flag = !north && u > SOUTH_BAY.west && u < SOUTH_BAY.east ? SOUTH_BAY.rail + 0.04 : v(1.95);
        // A numbered flag viewed along the gallery in either direction.
        box(col, u, y + 1.96, flag, 0.038, 1.62, 1.03);
        box(steel, u, y + 3.01, flag, 0.027, 0.49, 0.032);
        box(steel, u, y + 1.052, flag, 0.027, 0.2, 0.032);
        for (const s of [-1, 1]) sign('bay' + id, u + 0.021 * s, y + 1.53, flag, 1.028, 0.77, (s * Math.PI) / 2);
      }
    }
  }
  // Blue and orange lengths of fabric tied to the top rail. One group on
  // each side of the slides. Kept off bridges and clear of every landing.
  for (const [i, tint] of [0x005899, 0x489dd0, 0xec6939].entries()) {
    const u = (north ? -11.9 : 12.6) + i * 1.35;
    const h = [9.56, 7.86, 8.9][i];
    const edge = north ? v(2.16) : SOUTH_BAY.rail - 0.16;
    box(tint, u, 19.36 - h / 2, edge, 0.92, h, 0.04);
    box(new T.Color(tint).multiplyScalar(0.73), u - 0.413, 19.36 - h / 2, edge + dir * 0.03, 0.062, h, 0.018);
    box(steel, u, 19.36, edge - dir * 0.09, 1.05, 0.05, 0.27);
  }
}

function tree(kit, u, v, seed) {
  const rng = random(seed),
    { box, pole, leaves } = kit;
  kit.shadow(u, F, v, 1.85, 1.85);
  box(0x595c5c, u, F + 0.31, v, 0.74, 0.62, 0.74);
  box(0x8c8781, u, F + 0.609, v, 0.79, 0.095, 0.79);
  box(0x35271c, u, F + 0.661, v, 0.72, 0.022, 0.72);
  pole(0x725336, p(u, F + 0.65, v), p(u + 0.04, F + 2.3, v + 0.12), 0.046);
  for (let i = 0; i < 15; i++) {
    const a = 2.4 * i,
      r = 0.34 + rng() * 0.49;
    const x = u + Math.cos(a) * r,
      y = F + 1.56 + i * 0.108,
      z = v + Math.sin(a) * r;
    pole(0x776044, p(u, F + 1 + i * 0.086, v), p(x, y, z), 0.014);
    for (let j = 0; j < 20; j++) {
      const d = rng() * 6.28,
        k = rng() * 0.38;
      leaves(
        [0x45652c, 0x527a39, 0x859d46, 0x274c2c][j % 4],
        x + Math.sin(d) * k,
        y + rng() * 0.49,
        z + Math.cos(d) * k,
        0.083,
        0.15,
        0.046,
        new T.Quaternion().setFromEuler(new T.Euler(rng() * 2, d, rng() * 2)),
      );
    }
  }
  kit.solid(u, v, 0.76, 0.76, F, 1.28);
}

function desk(kit, u, v, index, person, wood = southWood) {
  const { box, shadow, pole } = kit;
  // Table and matching benches are inverted U's of thick laminated board.
  for (const side of [-1, 0, 1]) {
    const x = u + side * 0.682,
      w = side ? 0.36 : 0.85,
      h = side ? 0.458 : 0.758;
    box(0xbb8353, x, F + h - 0.047, v, w, 0.024, 2.52);
    box(birch, x, F + h - 0.021, v, w, 0.042, 2.52, 0, wood);
    for (const s of [-1, 1]) {
      const z = v + s * 1.224;
      box(0xcc9356, x, F + h / 2 - 0.022, z, w, h - 0.044, 0.071, 0, wood);
      box(0x705038, x, F + 0.02, z, w - 0.025, 0.04, 0.063);
      shadow(x, F, z, w + 0.49, 0.43);
    }
    shadow(x, F, v, w * 2.35, 4.2);
  }
  kit.solid(u, v, 1.715, 2.52, F, 0.46);
  kit.solid(u, v, 0.85, 2.52, F + 0.46, 0.298);
  const rng = random(173 + index);
  for (const s of [-1, 1]) {
    const z = v + (s === 1 ? 0.57 : -0.48) + rng() * 0.23;
    const used = index % 5 !== 1 && (s === 1 || index % 3 !== 0);
    if (!used) continue;
    const id = 1 + ((index + (s > 0 ? 0 : 3)) % 6);
    person?.(kit, id, u + 0.678 * s, F, z, s > 0 ? Math.PI : 0);
    if (id % 3 === 0) {
      box(0x794b31, u + s * 0.205, F + 0.785, z, 0.29, 0.05, 0.34);
      box(0xfff5dc, u + s * 0.205, F + 0.813, z, 0.28, 0.009, 0.32);
      box(ink, u + s * 0.253, F + 0.824, z, 0.014, 0.014, 0.14, -0.27);
    } else {
      box(0x87919b, u + s * 0.207, F + 0.77, z, 0.219, 0.023, 0.34);
      box(ink, u + s * 0.182, F + 0.784, z, 0.126, 0.007, 0.312);
      const tilt = new T.Quaternion().setFromAxisAngle(p(0, 0, 1), s * 0.21);
      box(0x42505b, u + s * 0.076, F + 0.88, z, 0.015, 0.21, 0.342, tilt);
      kit.lamp(id % 2 ? 0xb7d8ed : 0xefdfd4, u + s * 0.086, F + 0.882, z, 0.003, 0.185, 0.315, tilt);
    }
    box(ivory, u + s * 0.22, F + 0.766, z + s * 0.384, 0.27, 0.013, 0.307, 0.19);
    pole(0x975f46, p(u + s * 0.28, F + 0.765, z - s * 0.34), p(u + s * 0.28, F + 0.892, z - s * 0.34), 0.043);
    pole(ink, p(u + s * 0.28, F + 0.89, z - s * 0.34), p(u + s * 0.28, F + 0.908, z - s * 0.34), 0.047);
    if (id % 2) {
      box(0x273342, u + s * 0.66, F + 0.642, z - 0.45, 0.22, 0.38, 0.31, 0.16);
      box(0x704830, u + s * 0.66, F + 0.505, z - 0.45, 0.224, 0.082, 0.326, 0.16);
    }
  }
}

// The outer shell, door and glazing belong to the collision bake. The
// counter and loose fittings here are a reconstruction inside that shell.
function cafeteria(k, person) {
  const { box, lamp, sign, pole, solid, shadow } = k;
  const { west, east, front, back, door, clear, side } = BISTRO;
  const dark = 0x20323a,
    copper = 0xab6739;
  for (const [a, b, count] of [
    [west, door - clear / 2, 4],
    [door + clear / 2, east, 3],
  ]) {
    for (let i = 0; i <= count; i++) box(dark, a + ((b - a) * i) / count, F + 1.53, front, 0.076, 3.06, 0.105);
    for (const h of [0.43, 2.37, 3.02]) box(dark, (a + b) / 2, F + h, front, b - a, 0.062, 0.105);
    box(birch, (a + b) / 2, F + 1.07, front + 0.17, b - a, 0.054, 0.39);
    solid((a + b) / 2, front + 0.18, b - a, 0.36, F, 1.1);
  }
  for (const x of [west, east]) box(0xe4e9e9, x, F + 2.06, 6.85, 0.13, 4.12, 0.7);
  box(dark, door, F + 2.7, front, clear, 0.69, 0.1);
  box(dark, door, F + 3.46, front - 0.069, 4.22, 0.74, 0.1);
  sign('cafeteria', door, F + 3.46, front - 0.128, 4.1, 0.64, Math.PI);
  box(ink, door + 1.35, F + 1.78, front - 0.062, 0.73, 0.36, 0.06);
  sign('cafePlate', door + 1.35, F + 1.78, front - 0.098, 0.69, 0.335, Math.PI);
  box(0x52646b, east - 0.019, F + 1.1, side, 0.024, 2.2, 1.03);
  box(steel, east - 0.06, F + 1.05, side - 0.36, 0.077, 0.034, 0.18);
  for (const x of [1.32, 5.34, 9.36]) {
    lamp(0xffebbe, x, F + 3.98, 9.17, 3.54, 0.044, 0.18);
    box(steel, x, F + 4.04, 9.17, 3.59, 0.094, 0.21);
  }
  // Facing the entrance, a continuous serving ledge and staggered trays.
  const centre = 4.05;
  box(0x534038, centre, F + 0.49, 9.71, 8.35, 0.98, 0.85);
  for (let i = 0; i < 36; i++) box(i % 2 ? 0xb67e48 : 0xcb975e, centre - 4.025 + i * 0.23, F + 0.55, 9.27, 0.214, 0.88, 0.065);
  box(ivory, centre, F + 1.01, 9.71, 8.55, 0.09, 1.1);
  solid(centre, 9.71, 8.55, 1.1, F, 1.06);
  shadow(centre, F, 9.71, 9.3, 1.52);
  box(steel, centre, F + 0.84, 9.065, 8.52, 0.045, 0.24);
  for (let i = 0; i < 5; i++) {
    const x = 0.55 + i * 1.23;
    box(steel, x, F + 1.074, 9.64, 1.15, 0.048, 0.647);
    for (const d of [-1, 1]) {
      const u = x + d * 0.265;
      box(0x455158, u, F + 1.106, 9.63, 0.476, 0.017, 0.527);
      box([0xddb14c, 0x6a8b4e, 0xb35a34][(i + (d === 1 ? 1 : 0)) % 3], u, F + 1.119, 9.63, 0.44, 0.022, 0.49);
    }
    lamp(0xffedb5, x, F + 1.659, 9.52, 1.14, 0.043, 0.115);
    pole(dark, p(x - 0.58, F + 1.05, 9.39), p(x - 0.58, F + 1.69, 9.39), 0.015);
  }
  box(dark, 3.01, F + 1.706, 9.47, 6.18, 0.065, 0.37);
  box(dark, 7.44, F + 1.25, 9.54, 0.076, 0.422, 0.1);
  box(dark, 7.44, F + 1.42, 9.54, 0.45, 0.28, 0.036);
  box(0x55666a, 3.84, F + 0.54, back - 0.28, 9.27, 1.08, 0.54);
  for (let i = 0; i < 4; i++) {
    const u = 0.65 + i * 1.99;
    box(dark, u, F + 2.38, back - 0.08, 1.86, 1.13, 0.084);
    lamp(0xffd69a, u, F + 2.76, back - 0.132, 1.34, 0.067, 0.012);
    for (let j = 0; j < 4; j++) box(ivory, u - 0.15, F + 2.52 - j * 0.15, back - 0.133, 1 + 0.12 * Math.sin(i + j), 0.034, 0.012);
  }
  for (let i = 0; i < 7; i++)
    pole(ivory, p(8.82 + i * 0.258, F + 1.07, front + 0.17), p(8.82 + i * 0.258, F + 1.22, front + 0.17), 0.058);
  person?.(k, 10, 3.58, F, 8.54, -1.49, 0.96);
  person?.(k, 7, 5.27, F, 10.8, 1.55, 0.95);
  box(dark, 54.1, F + 1.86, 7.004, 2.41, 1.17, 0.08);
  sign('scripts', 54.1, F + 1.86, 6.956, 2.35, 1.12, Math.PI);
}

function information(k) {
  const { box, sign, solid, lamp, shadow } = k;
  // Information 00.10.013 and its hinged hall door. The adjacent wing
  // houses a lift and a corridor, as shown on the ground-floor map.
  box(0xe9ebe6, -17.2, F + 2.07, 6.84, 3.96, 4.14, 0.656);
  solid(-17.2, 6.84, 3.96, 0.656, F, 4.14);
  box(steel, -18.48, F + 1.0625, 6.497, 1.01, 2.125, 0.05);
  box(ink, -18.85, F + 1.09, 6.435, 0.165, 0.04, 0.113);
  box(0x294552, -16.65, F + 1.62, 6.46, 2.34, 1.28, 0.116);
  box(birch, -16.65, F + 1.048, 6.248, 2.5, 0.096, 0.65);
  box(0x436166, -16.65, F + 0.5, 6.344, 2.42, 1, 0.432);
  solid(-16.65, 6.248, 2.5, 0.65, F, 1.1);
  lamp(0xffedc4, -16.65, F + 2.284, 6.371, 2.3, 0.046, 0.16);
  box(0x153844, -16.65, F + 2.81, 6.47, 1.82, 0.9, 0.09);
  sign('miInfo', -16.65, F + 2.81, 6.414, 1.76, 0.849, Math.PI);

  box(0xe7ede9, -6.84, F + 2.085, 6.862, 11.86, 4.17, 0.715);
  solid(-6.84, 6.862, 11.86, 0.715, F, 4.17);
  for (const [x, w] of [
    [-8.83, 1.46],
    [-6.88, 1.78],
    [-1.77, 1.01],
  ]) {
    box(0x36434a, x, F + 1.13, 6.48, w, 2.26, 0.094);
    const lift = x === -8.83;
    for (const d of [-1, 1]) box(lift ? 0x9ca9ad : 0x506770, x + d * w * 0.242, F + 1.1, 6.425, w * 0.468, 2.2, 0.038);
    if (lift) {
      box(ink, x, F + 2.43, 6.478, 0.39, 0.166, 0.117);
      lamp(0x87e8ae, x, F + 2.43, 6.406, 0.12, 0.086, 0.02);
      box(steel, x - 0.83, F + 1.18, 6.423, 0.128, 0.39, 0.07);
    } else box(ivory, x, F + 1.51, 6.38, 0.29, 0.145, 0.05);
  }
  box(steel, -4.24, F + 1.63, 6.45, 2.51, 1.32, 0.137);
  sign('news1', -4.24, F + 1.63, 6.375, 2.36, 1.22, Math.PI);

  // The mapped pair of food dispensers stands between the bistro and wing 8.
  for (const [i, x] of [16.36, 16.98].entries()) {
    const hue = i ? 0x203743 : 0x668779;
    box(hue, x, F + 1.01, 6.78, 0.601, 2.02, 0.755);
    box(0x19323d, x, F + 1.2, 6.379, 0.518, 1.3, 0.058);
    for (let row = 0; row < 5; row++) {
      const y = F + 0.615 + row * 0.239;
      lamp(0xccedec, x, y, 6.346, 0.483, 0.025, 0.023);
      for (let j = 0; j < 4; j++)
        box([0xd69859, 0x84a568, 0x9abdbf, ivory][(i + j + row) % 4], x - 0.179 + j * 0.118, y + 0.088, 6.329, 0.087, 0.134, 0.061);
    }
    box(ink, x, F + 0.298, 6.383, 0.464, 0.186, 0.06);
    solid(x, 6.748, 0.61, 0.89, F, 2.02);
    shadow(x, F, 6.67, 1.32, 1.57);
  }
}

function palms(kit) {
  const { box, leaves, pole } = kit;
  for (let i = 0; i < 38; i++) box(0xa98257, 38, F + 0.009, i * 0.079 + 0.31, 2.1, 0.017, 0.068);
  for (const s of [-1, 1]) {
    const x = 38 + s * 0.267,
      z = 1.74 + s * 0.82,
      y = F + 4.12 + s * 0.62;
    pole(0x413528, p(x, F, z), p(x, F + 0.03, z), 0.307);
    pole(0x866045, p(x, F, z), p(x + 0.09, y, z), 0.098);
    kit.shadow(x, F + 0.026, z, 1.27, 1.27);
    kit.solid(x, z, 0.22, 0.22, F, y - F);
    for (let k = 0; k < 19; k++) {
      const a = k * 2.4,
        r = 0.83 + (k % 4) * 0.23;
      const point = t => p(x + 0.09 + Math.cos(a) * r * t, y + (0.42 + k * 0.083) * t - 1.6 * t * t, z + Math.sin(a) * r * t);
      for (let j = 1; j <= 9; j++) {
        const v = point(j / 9);
        pole(0x5d6336, point((j - 1) / 9), v, 0.012);
        for (const d of [-1, 1]) {
          const ang = new T.Quaternion().setFromEuler(new T.Euler(0, -a, d * 0.73, 'YXZ'));
          leaves(
            [0x38582b, 0x466733, 0x73893b][k % 3],
            v.x + 0.11 * Math.cos(a) - d * 0.056 * Math.sin(a),
            v.y - 0.131,
            v.z + 0.11 * Math.sin(a) + d * 0.056 * Math.cos(a),
            0.04,
            0.264,
            0.063,
            ang,
          );
        }
      }
    }
  }
}

// OSM 13692205035 locates the hanging sphere in plan. Silver struts
// are skewed along the 30 edges of an icosahedron, joined by fine cables.
// The photograph gives the outline, not the exact tension network.
function suspension({ pole }) {
  const centre = p(-51, 17.4, -5.4);
  const sphere = new T.IcosahedronGeometry(1),
    edges = new T.EdgesGeometry(sphere);
  const positions = edges.attributes.position,
    nodes = [];
  for (let i = 0; i < positions.count; i += 2) {
    const a = p(0, 0, 0).fromBufferAttribute(positions, i);
    const b = p(0, 0, 0).fromBufferAttribute(positions, i + 1);
    const radial = a.clone().add(b).normalize();
    const tangent = b
      .sub(a)
      .normalize()
      .applyAxisAngle(radial, Math.PI / 6);
    const middle = centre.clone().addScaledVector(radial, 2.09);
    const ends = [-1, 1].map(side => middle.clone().addScaledVector(tangent, side * 1.29));
    nodes.push(...ends);
    pole(i % 4 === 0 ? 0xbfcbd0 : 0x8799a6, ends[0], ends[1], 0.039);
  }
  edges.dispose();
  sphere.dispose();
  const links = new Set();
  nodes.forEach((v, i) => {
    const near = nodes.map((w, j) => ({ j, d: v.distanceToSquared(w) })).sort((a, b) => a.d - b.d);
    for (const { j } of near.slice(1, 4)) {
      const key = Math.min(i, j) * nodes.length + Math.max(i, j);
      if (links.has(key)) continue;
      pole(ink, v, nodes[j], 0.009);
      links.add(key);
    }
  });
  // Carry the top nodes to the two neighbouring roof girders.
  for (const [x, z] of [
    [-54.1, -5.4],
    [-48.9, -6.9],
    [-48.9, -3.9],
  ]) {
    const top = p(x, 22.75 + 0.142 * (z + 10) - 0.75, z);
    const nearest = nodes.reduce((a, b) => (top.distanceToSquared(a) < top.distanceToSquared(b) ? a : b));
    pole(steel, nearest, top, 0.013);
  }
}

// Site map between the western bays. Schematic of MI's two five-finger wings.
function hallMap({ box, shadow, solid }) {
  const u = -59.41;
  box(ink, u, F + 1.56, -12.28, 1.66, 1.24, 0.14);
  box(ivory, u, F + 1.56, -12.196, 1.59, 1.17, 0.03);
  box(0x155f8f, u, F + 2.044, -12.172, 1.59, 0.188, 0.021);
  for (const side of [-1, 1]) {
    box(steel, u, F + 1.47 + 0.108 * side, -12.17, 1.28, 0.074, 0.022);
    for (let i = -2; i <= 2; i++) box(steel, u + 0.292 * i, F + 1.47 + 0.253 * side, -12.17, 0.112, 0.234, 0.022);
  }
  box(0xd44421, u - 0.517, F + 1.47, -12.148, 0.057, 0.057, 0.022);
  shadow(u, F, -12.166, 2.01, 0.7);
  solid(u, -12.249, 1.66, 0.196, F + 0.94, 1.24);
}

// A small Node test can construct the same layout without the texture sheet or actors.
export function buildMagistrale(scene, world, atlas, person, fullCast = person) {
  const hall = new T.Group();
  hall.name = 'MI • Magistrale';
  scene.add(hall);
  const n = fittings(hall, world, 'MI • north', NF, atlas),
    s = fittings(hall, world, 'MI • south', SF, atlas);
  hallEnvelope(n, s);
  foyer(n, s);
  galleries(n, true);
  galleries(s, false);
  exhibition(n);
  hallMap(n);
  information(s);
  cafeteria(s, person);
  coffee(s, fullCast);
  const doors = rechnerDoors(hall, world, atlas);
  const computers = fittings(hall, world, 'MI • Rechnerhalle', NF, atlas);
  computerRoom(computers);
  computerBanks(computers, fullCast);
  const lab = computers.finish();
  suspension(n);
  // Keep the entire walk north of the mats, both stairs and all three portals open.
  let index = 0;
  for (const x of [-14, -11, -8, -5, -2, 3, 9, 12, 15, 20, 23, 36]) desk(s, x, 2.58, index++, person);
  for (const x of [-39, -36, -33, -30, -24, -21, -18, -15]) desk(n, x, -5.43, index++, person, northWood);
  for (const x of [40, 43, 46, 49, 52]) desk(s, x, -1.23, index++, person);
  // Two rows seen under the north gallery in the reverse slide view.
  // Stop short of the through aisle at NF v = -10.6.
  for (const x of [-24, -21, -18, -15]) desk(n, x, -8.18, index++, person, northWood);
  tree(n, -27, -5.35, 94);
  tree(s, 18, 3.06, 22);
  tree(s, -20.1, 4.9, 14);
  palms(s);
  tree(s, 60, 4.26, 4);
  for (let i = 0; i < 27; i++) {
    const u = GW + 7.8 + i * 5.2;
    const v = (southV(u) - 10.35) / 2;
    const top = 22.75 + 0.142 * (v + 10);
    n.pole(steel, p(u, top - 2.52, v), p(u, top - 0.33, v), 0.018);
    n.pole(steel, p(u, top - 2.66, v), p(u, top - 2.45, v), 0.278);
    n.pole(0xfff8db, p(u, top - 2.705, v), p(u, top - 2.65, v), 0.252, false);
  }
  // The guide marks continue along the measured last tangent, on both
  // sides of the actual rolled rim. Use the same samples as the ride.
  for (let i = 0; i < 2; i++) {
    const path = slidePath(i, 0.05),
      tip = sampleAt(path, path.end, {});
    const [u, v] = NF.l(tip.x, tip.z);
    const a = Math.atan2(-NF.s * tip.tx + NF.c * tip.tz, NF.c * tip.tx + NF.s * tip.tz);
    const x = (s, d) => u + s * Math.cos(a) - d * Math.sin(a),
      z = (s, d) => v + s * Math.sin(a) + d * Math.cos(a);
    for (const d of [-0.54, 0.54]) n.box(0xdcd2af, x(2.1, d), F + 0.008, z(2.1, d), 4.19, 0.006, 0.026, -a);
    // A cross line and smaller divisions alongside the two run-out rails.
    // These are visual markings. They do not change landing or scoring.
    n.box(0xdcd2af, x(0.028, 0.014), F + 0.009, z(0.028, 0.014), 0.023, 0.007, 1.076, -a);
    for (let j = 1; j <= 16; j++) {
      const d = i ? 0.54 : -0.54;
      const len = j % 4 === 0 ? 0.164 : j % 2 === 0 ? 0.097 : 0.056;
      const off = d + (Math.sign(d) * len) / 2;
      n.box(0xdcd2af, x(j * 0.25, off), F + 0.009, z(j * 0.25, off), 0.016, 0.006, len, -a);
    }
    n.shadow(x(-2.6, 0), F, z(-2.6, 0), 10.6, 1.84, -a);
  }
  n.sign('exit', 57.8, 9.655, -12.039, 0.815, 0.396);
  n.sign('exit', -75.648, 9.49, -6.65, 1.05, 0.51, Math.PI / 2);
  n.sign('hs1', 69.32, F + 1.83, -5.98, 2.18, 1.06, -Math.PI / 2);
  for (const [id, x, z, a] of [
    [7, 54, 1.52, 0.25],
    [9, 55.06, 1.29, 3.17],
    [8, -13.6, -7.2, 0.3],
    [10, -12.5, -7.28, 3.05],
    [11, 21, -4.21, 0.06],
    [12, 22.26, -4.1, 3.11],
    [10, -44, -10.9, -1.5],
  ])
    person?.(n, id, x, F, z, a, 0.912 + 0.012 * (id - 7));
  for (const [i, y] of LEVELS.entries()) {
    person?.(s, 7 + i, -2 + 5 * i, y, 6.13, 1.5, 0.95);
    person?.(n, 10 + i, 18 - 6 * i, y, -11.15, -1.38, 0.98);
  }
  n.finish();
  s.finish();
  return (camera, dt = 0, player) => {
    const [u, v] = NF.l(camera.position.x, camera.position.z);
    hall.visible = Math.abs(u) < 154 && Math.abs(v) < 76 && camera.position.y < 68;
    if (!hall.visible) return;
    doors.group.visible = Math.abs(u - 28.7) < 75 && Math.abs(v + 12) < 55;
    const open = doors.group.visible && doors.update(camera, dt, player);
    lab.visible = Math.abs(u - 28.7) < 37 && (open || v < N_BACK + 0.2) && v > -62 && camera.position.y < 19;
  };
}
