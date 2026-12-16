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
    box(steel, mid, y + 0.068, v(0.022), len, 0.136, 0.04);
    box(0xe4e9e9, mid, top - 0.062, v(0.13), len, 0.124, 0.24);
    for (let i = 0, q = 1.5; q + 6 < len; q += 7.2, i++) {
      const u = start - dir * (q + 0.55),
        w = u - dir * 3.25;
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
      const col = id % 3 === 0 ? 0xdfaa2b : 0x146e9c;
      // The room directory places the wing, the baked openings fix the
      // nearest door. Never draw a second door over a window.
      const bay = Math.round(((start - u) * dir - 2.05) / 7.2);
      const door = start - dir * (2.05 + bay * 7.2);
      box(col, door, y + 2.55, v(0.01), 1.34, 0.64, 0.025);
      for (const s of [-1, 1]) box(col, door + 0.63 * s, y + 1.12, v(0.027), 0.08, 2.24, 0.066);
      if (floor) {
        // A numbered flag viewed along the gallery in either direction.
        box(col, u, y + 1.96, v(1.95), 0.038, 1.62, 1.03);
        box(steel, u, y + 3.01, v(1.95), 0.027, 0.49, 0.032);
        box(steel, u, y + 1.052, v(1.95), 0.027, 0.2, 0.032);
        for (const s of [-1, 1]) sign('bay' + id, u + 0.021 * s, y + 1.53, v(1.95), 1.028, 0.77, (s * Math.PI) / 2);
      }
    }
  }
  // Blue and orange lengths of fabric tied to the top rail. One group on
  // each side of the slides. Kept off bridges and clear of every landing.
  for (const [i, tint] of [0x005899, 0x489dd0, 0xec6939].entries()) {
    const u = (north ? -11.9 : 12.6) + i * 1.35;
    const h = [9.56, 7.86, 8.9][i];
    box(tint, u, 19.36 - h / 2, v(2.16), 0.92, h, 0.04);
    box(new T.Color(tint).multiplyScalar(0.73), u - 0.413, 19.36 - h / 2, v(2.19), 0.062, h, 0.018);
    box(steel, u, 19.36, v(2.07), 1.05, 0.05, 0.27);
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

// Room points from NavigaTUM projected into SF. The serving window and
// furniture fit the public side of the facade. See docs/buildings/mi.md.
function cafeteria(k, person) {
  const { box, lamp, sign, pole, solid, shadow } = k,
    x = 5.35;
  const black = 0x20323a,
    copper = 0xb17347;
  box(black, x, F + 1.96, 6.91, 8.48, 3.92, 0.17);
  for (let i = 0; i < 6; i++) {
    const a = x - 3.5 + i * 1.4;
    box(i % 2 ? 0x52757b : 0x416067, a, F + 3.46, 6.795, 1.31, 0.8, 0.075);
    box(steel, a - 0.67, F + 2.09, 6.74, 0.07, 3.84, 0.065);
    if (i === 5) {
      box(0x3c5962, a, F + 1.46, 6.78, 1.26, 2.77, 0.065);
      box(steel, a - 0.45, F + 1.22, 6.68, 0.041, 0.65, 0.08);
      continue;
    }
    for (let j = 0; j < 7; j++) box(j % 2 ? 0xbd8452 : 0xb17444, a - 0.61 + j * 0.2, F + 0.54, 6.05, 0.184, 1.08, 0.12);
    box(0x293d44, a, F + 1.77, 6.766, 1.33, 1.5, 0.085);
    if (i < 3) {
      for (let j = 0; j < 4; j++) {
        const u = a - 0.49 + j * 0.323;
        box(mapleColor(j + i), u, F + 1.55, 6.59, 0.195, 0.34, 0.18, 0.08 * (j - 1));
        box(ivory, u, F + 1.55, 6.483, 0.115, 0.11, 0.015);
      }
      box(copper, a, F + 1.35, 6.5, 1.34, 0.062, 0.36);
    } else {
      box(steel, a, F + 1.45, 6.33, 1.05, 0.58, 0.47);
      box(black, a, F + 1.42, 6.073, 0.92, 0.35, 0.08);
      for (const d of [-1, 1]) pole(ivory, p(a + d * 0.22, F + 1.19, 6.01), p(a + d * 0.22, F + 1.34, 6.01), 0.059);
    }
    lamp(0xffe6b2, a, F + 2.46, 6.52, 1.32, 0.049, 0.23);
  }
  function mapleColor(j) {
    return [0xc48652, 0xe5bd8a, 0x92745a, 0x709690][j % 4];
  }
  box(birch, x - 0.7, F + 1.105, 6.286, 7.23, 0.106, 0.977);
  solid(x - 0.7, 6.425, 7.24, 1.27, F, 1.16);
  shadow(x - 0.7, F, 6.2, 9, 1.64);
  sign('cafeteria', x - 0.7, F + 2.817, 6.64, 4.1, 0.64, Math.PI);
  sign('cafePlate', x + 3.5, F + 1.78, 6.672, 0.69, 0.335, Math.PI);
  // A wayfinding panel at the entrance to wing 6. The room itself is further south.
  box(black, 54.1, F + 1.86, 7.004, 2.41, 1.17, 0.08);
  sign('scripts', 54.1, F + 1.86, 6.956, 2.35, 1.12, Math.PI);
  person?.(k, 10, x - 2.6, F, 5.25, -1.49, 0.96);
}

function information(kit) {
  const { box, sign, lamp } = kit;
  const u = -17.2;
  box(0x0f3641, u, F + 1.7, 7.01, 6.1, 3.4, 0.24);
  for (let i = -2; i <= 2; i++) {
    box(0x446366, u + i * 1.16, F + 1.83, 6.879, 1.09, 2.82, 0.024);
    box(steel, u + i * 1.16, F + 1.86, 6.856, 1.1, 0.08, 0.04);
  }
  box(0x4a6166, u, F + 0.51, 6.49, 5.86, 1.02, 0.76);
  box(birch, u, F + 1.05, 6.47, 6.03, 0.095, 0.89);
  box(0x183039, u, F + 1.32, 6.41, 0.63, 0.391, 0.05);
  box(0x373f43, u, F + 1.16, 6.42, 0.09, 0.19, 0.06);
  lamp(0xffedc4, u, F + 2.91, 6.81, 5.9, 0.046, 0.16);
  sign('miInfo', u, F + 2.29, 6.82, 1.76, 0.849, Math.PI);
  kit.solid(u, 6.59, 6.02, 1.16, F, 1.1);
  box(0x929e9d, 17.05, F + 1.612, 7.056, 3.64, 1.84, 0.17);
  sign('board', 17.05, F + 1.612, 6.968, 3.54, 1.73, Math.PI);
  // Glazed frontage by wing 10, with transoms, a run of shelves and
  // warm lights. Keep the tenant and the contents anonymous.
  box(0x192a34, -6.8, F + 1.98, 6.88, 12.61, 3.96, 0.07);
  const rng = random(308);
  for (let i = 0; i < 9; i++) {
    const x = -12.4 + i * 1.4;
    box(0x375261, x, F + 3.31, 6.81, 1.35, 1.09, 0.07);
    box(0x486367, x, F + 1.28, 6.81, 1.34, 2.52, 0.07);
    box(0x25363d, x + 0.68, F + 1.99, 6.67, 0.074, 3.98, 0.2);
    if (i === 3 || i === 4) {
      box(steel, x, F + 1.1, 6.53, 1.27, 0.065, 0.09);
      box(0x273b4a, x, F + 0.41, 6.73, 1.33, 0.82, 0.08);
      continue;
    }
    for (let j = 0; j < 3; j++) {
      const y = F + 0.53 + 0.459 * j;
      box(0x504139, x, y, 6.63, 1.34, 0.04, 0.32);
      for (let k = 0; k < 11; k++) {
        const h = 0.202 + rng() * 0.16;
        box(
          [0x864531, 0xb49256, 0x263346, 0x4f6162, 0xacb5a4][Math.floor(rng() * 5)],
          x - 0.57 + k * 0.114,
          y + 0.02 + h / 2,
          6.663,
          0.106,
          h,
          0.14,
        );
      }
    }
    lamp(0xffdfae, x, F + 2.55, 6.68, 1.08, 0.025, 0.048);
  }
  for (const y of [0.123, 2.69, 3.93]) box(0x243235, -6.8, F + y, 6.524, 12.56, 0.101, 0.12);
  box(0xe3e6e2, -0.02, F + 1.99, 6.958, 1, 3.98, 0.36);
  kit.solid(-6.8, 6.83, 12.61, 0.74, F, 3.94);
  kit.solid(-0.02, 6.958, 1, 0.36, F, 3.98);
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

// Suspended struts in the west bay. The photograph establishes the envelope,
// the pattern of the tension cables is a simplified interpretation.
function suspension({ pole }) {
  const centre = p(-54.1, 17.4, -5.14);
  const nodes = [];
  for (let i = 0; i < 42; i++) {
    const h = 1 - (i + 0.5) / 21,
      r = Math.sqrt(1 - h * h);
    nodes.push(
      p(Math.cos(i * 2.4) * r, h, Math.sin(i * 2.4) * r)
        .multiplyScalar(2.46)
        .add(centre),
    );
  }
  nodes.forEach((v, i) => {
    if (i < 3) pole(steel, v, p(v.x, 22.94, v.z), 0.012);
    pole(ink, v, nodes[(i + 7) % nodes.length], 0.031);
    for (let j = 0; j < i; j++) if (v.distanceTo(nodes[j]) < 1.6) pole(steel, v, nodes[j], 0.009);
  });
}

// A small Node test can construct the same layout without the texture sheet or actors.
export function buildMagistrale(scene, world, atlas, person) {
  const hall = new T.Group();
  hall.name = 'MI • Magistrale';
  scene.add(hall);
  const n = fittings(hall, world, 'MI • north', NF, atlas),
    s = fittings(hall, world, 'MI • south', SF, atlas);
  galleries(n, true);
  galleries(s, false);
  information(s);
  cafeteria(s, person);
  suspension(n);
  // Keep the entire walk north of the mats, both stairs and all three portals open.
  let index = 0;
  for (const x of [-14, -11, -8, -5, -2, 3, 6, 9, 12, 15, 20, 23, 26, 29, 32, 35]) desk(s, x, 2.58, index++, person);
  for (const x of [-39, -36, -33, -30, -24, -21, -18, -15]) desk(n, x, -5.43, index++, person, northWood);
  for (const x of [40, 43, 46, 49, 52]) desk(s, x, -1.23, index++, person);
  tree(n, -27, -5.35, 94);
  tree(s, 18, 3.06, 22);
  tree(s, -19, 4.9, 14);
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
    n.shadow(x(-2.6, 0), F, z(-2.6, 0), 10.6, 1.84, -a);
  }
  n.sign('exit', 57.8, F + 3.26, -12.24, 1.02, 0.49);
  n.sign('exit', -75.68, F + 3.02, -6.65, 1.05, 0.51, Math.PI / 2);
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
  return camera => {
    const [u, v] = NF.l(camera.position.x, camera.position.z);
    hall.visible = Math.abs(u) < 154 && Math.abs(v) < 76 && camera.position.y < 68;
  };
}
