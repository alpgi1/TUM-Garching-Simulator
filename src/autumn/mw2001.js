// Rudolf-Diesel-Hörsaal. All metres are local to the isolated auditorium.
// Facing the chalkboards is -z. Sources, measured vs inferred features and
// limitations are in docs/buildings/mw2001.md.
import * as T from 'three/webgpu';
import { fittings } from './fittings.js';
import { point, random } from './shapes.js';
import { teachingWall, oakFloor } from './mw2001Stage.js';

const slope = 0.17,
  rake = Math.atan(slope),
  pitch = 0.875,
  front = -6.54,
  step = 0.15;
const middle = [15, 15, 15, 16, 17, 17, 18, 18, 19, 19, 20, 20, 21, 22, 22, 23, 23];
const wings = [8, 9, 10, 11, 12, 13, 14, 14, 14, 14, 14, 14, 13, 13, 12, 11, 10];
const upper = [
  [8, 12],
  [8, 14],
  [9, 14],
  [10, 14],
  [11, 16],
];
const landing = 2 * middle.length * step;
const aisle = (z) => 7.55 + slope * (z - 9.6);
export const lecturePlan = {
  entrance: { x: 7.55, y: landing, z: 9.6, yaw: -rake, pitch: -0.24 },
  goal: { x: 1.5, y: 0, z: -7.55 },
  seat: { x: 1.62, y: 1.54, z: -6, yaw: -0.21, pitch: 0.19 }, // seated eye, not feet
};

const steel = 0x343338,
  trim = 0xb9b9b3,
  sooty = 0x222029,
  beech = 0xd0985d;
const sides = [-1, 1];
const { sin, cos, PI } = Math;

// Local section with x along a bench, rail, stair nose or run of wall panels.
function section(k, x, z, t = 0) {
  const c = cos(t),
    s = sin(t);
  const pos = (u, y, v) => point(x + c * u + s * v, y, z - s * u + c * v);
  const piece = (fn) => (color, u, y, v, w, h, d, mat) =>
    fn(color, x + c * u + s * v, y, z - s * u + c * v, w, h, d, t, mat);
  return {
    pos,
    box: piece(k.box),
    lamp: piece(k.lamp),
    turn: t,
    solid: (u, v, w, d, y, h) => k.solid(x + c * u + s * v, z - s * u + c * v, w, d, y, h, t),
  };
}

// A single shared pressed seat shell, curved in both directions. The second
// instance at each place is the spring-loaded tipped-up seat or its open pan.
function seatShell() {
  const verts = [],
    indices = [];
  const pointIndex = (a, j, i) => a * 21 + j * 7 + i;
  const quad = (a, b, c, d) => indices.push(a, b, d, b, c, d);
  for (let a = 0; a < 2; a++)
    for (let j = 0; j <= 2; j++)
      for (let i = 0; i <= 6; i++) {
        const u = (i - 3) / 3,
          v = j / 2;
        verts.push(u * (0.246 - 0.012 * j), (v - 0.5) * (0.46 - 0.065 * u * u), 0.045 * v - 0.035 * u * u + 0.025 * a);
        const n = pointIndex(a, j, i);
        if (i < 6 && j < 2) a ? quad(n, n + 1, n + 8, n + 7) : quad(n, n + 7, n + 8, n + 1);
        if (a === 0) {
          if (i < 6 && j === 0) quad(n, n + 1, n + 22, n + 21);
          if (i < 6 && j === 2) quad(n, n + 21, n + 22, n + 1);
          if (i === 0 && j < 2) quad(n, n + 21, n + 28, n + 7);
          if (i === 6 && j < 2) quad(n, n + 7, n + 28, n + 21);
        }
      }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function banks(k, oak, person) {
  const shell = seatShell(),
    rng = random(55102001);
  const colours = [0x675e56, 0x848078, 0xaaa49c, 0x8c8580, 0x627082, 0x645f5a, 0x9d9793, 0x586579];
  const count = { lower: 0, gallery: 0, occupied: 0 };
  function row(b, y, n, level, j, side) {
    const length = 0.54 * n,
      a = b.turn;
    b.box(steel, 0, y + 0.34, 0, length, 0.08, 0.105);
    b.box(0x28272a, 0, y + 0.703, -0.402, length, 0.067, 0.254);
    b.box(0xc9beb1, 0, y + 0.746, -0.402, length, 0.032, 0.282);
    b.box(0x5c5753, 0, y + 0.57, -0.519, length, 0.225, 0.028);
    const open = new T.Quaternion().setFromEuler(new T.Euler(-PI / 2, a, 0, 'YXZ'));
    const folded = new T.Quaternion().setFromEuler(new T.Euler(-0.18, a, 0, 'YXZ'));
    for (let i = 0; i < n; i++) {
      count[level]++;
      const u = (i - (n - 1) / 2) * 0.54,
        color = colours[Math.floor(rng() * colours.length)];
      const target = level === 'lower' && !side && j === 0 && i === 10;
      const full = person && level === 'lower' && i > 0 && i < n - 1 && j > 0 && j < 15 && rng() < 0.043;
      const back = b.pos(u, y + 0.684, 0.186),
        pan = b.pos(u, y + (full || target ? 0.446 : 0.53), full || target ? -0.051 : -0.002);
      k.place(shell, color, back.x, back.y, back.z, 1, 1, 1, a);
      k.place(shell, color, pan.x, pan.y, pan.z, 0.946, 0.83, 1, full || target ? open : folded);
      b.box(steel, u - 0.259, y + 0.32, 0.026, 0.034, 0.63, 0.094);
      b.box(steel, u - 0.259, y + 0.505, -0.302, 0.027, 0.421, 0.042);
      b.box(0x24242b, u - 0.259, y + 0.646, 0.009, 0.043, 0.027, 0.31);
      b.box(i % 4 === 0 ? 0x8c9b8a : trim, u, y + 0.809, 0.258, 0.047, 0.021, 0.009);
      if (i === n - 1) b.box(steel, u + 0.259, y + 0.32, 0.026, 0.034, 0.63, 0.094);
      if (target || full) {
        const pos = b.pos(u, y, 0);
        if (full) {
          person(k, 1 + (count.occupied++ % 6), pos.x, y, pos.z, a + PI / 2, 0.958);
          if (count.occupied % 3 === 0) b.box(0x31343b, u, y + 0.889, -0.52, 0.343, 0.241, 0.015);
        }
        b.box(target ? 0x236b9a : 0x765040, u, y + 0.769, -0.39, 0.312, 0.014, 0.219);
        b.box(0xffefd4, u, y + 0.78, -0.392, 0.295, 0.008, 0.207);
        b.box(0x35384b, u + 0.097, y + 0.791, -0.398, 0.009, 0.008, 0.134);
      }
    }
  }
  // Principal stalls. The two stairways have their own half-treads. Their
  // centre lines pass exactly through the entry landing and the footway below.
  for (let j = 0; j < middle.length; j++) {
    const z = front + (j + 0.62) * pitch,
      y = (j + 1) * 2 * step,
      half = aisle(z) - 0.77;
    const c = section(k, 0, z);
    c.box(0x735445, 0, y / 2 - 0.025, -0.105, 2 * half, y, 0.875);
    c.box(0x9c7560, 0, y - 0.025, -0.105, 2 * half, 0.05, 0.875, oak);
    c.solid(0, -0.105, 2 * half, 0.875, -0.1, y + 1.23);
    row(c, y, middle[j], 'lower', j, 0);
    if (!j) k.shadow(0, 0, z - 0.548, 2.4 * half, 0.717);
    for (const s of sides) {
      const t = s * 0.38,
        length = wings[j] * 0.54;
      const b = section(k, s * (aisle(z) + 0.88 + (cos(t) * length) / 2), z - (sin(0.38) * length) / 2, t);
      const depth = pitch * (cos(0.38) + slope * sin(0.38));
      const tread = (16.25 - aisle(z) - 0.88) / cos(0.38),
        edge = (s * (tread - length)) / 2;
      b.box(0x5f4636, edge, y / 2 - 0.025, -0.105, tread, y, depth + 0.002);
      b.box(0xbb9069, edge, y - 0.025, -0.105, tread, 0.05, depth, oak);
      b.solid(edge, -0.105, tread, depth + 0.002, -0.1, y + 0.1);
      b.solid(0, -0.105, length, depth, -0.1, y + 1.23);
      row(b, y, wings[j], 'lower', j, s);
      if (!j) {
        const shadow = b.pos(0, 0, -0.55);
        k.shadow(shadow.x, 0, shadow.z, length * 1.41, 0.63, b.turn);
      }
    }
  }
  for (const s of sides) {
    const d = pitch / 2 / cos(rake);
    for (let i = 0; i < middle.length * 2; i++) {
      const z = front + ((i + 0.5) * pitch) / 2,
        y = (i + 1) * step,
        r = section(k, s * aisle(z), z, s * rake);
      r.box(0x452a24, 0, y / 2 - 0.024, 0, 1.805, y, d);
      r.box(0xffdaae, 0, y - 0.025, 0, 1.805, 0.05, d, oak);
      r.solid(0, 0, 1.805, d + 0.003, -0.1, y + 0.1);
      r.box(0x35251f, 0, y + 0.001, -d / 2 + 0.033, 1.758, 0.003, 0.021);
      r.box(steel, 0, y - 0.094, -d / 2, 0.169, 0.054, 0.012);
      for (const u of [-0.045, 0, 0.045]) r.lamp(0xd0efff, u, y - 0.094, -d / 2 - 0.01, 0.031, 0.02, 0.005);
    }
    const lastZ = front + pitch * middle.length;
    const under = section(k, s * (aisle(lastZ) + 0.81), lastZ, s * 0.38);
    // Two returns of the elevated landing, behind the outer banks.
    under.box(0xd7b184, s * 6, landing - 0.028, 4.96, 12, 0.052, 10, oak);
    under.solid(s * 6, 4.96, 12, 10, 0, landing);
  }
  const landingZ = front + pitch * middle.length + 3.46;
  k.box(0xead8b5, 0, landing - 0.025, landingZ, 32, 0.05, 7, 0, oak);
  k.solid(0, landingZ, 32, 7, 0, landing);

  // The upper circle has a separate rake, two gaps for stairs, and no
  // connection to the player's floor. The front parapet follows the curve.
  const polar = (r, a) => section(k, r * sin(a), r * cos(a), a);
  for (let j = 0; j < upper.length; j++) {
    const [wing, center] = upper[j],
      r = 9.18 + j * 0.91,
      y = 8.94 + j * 0.306;
    for (const s of [-1, 0, 1]) {
      const n = s ? wing : center;
      const a = s * (Math.atan((center * 0.27 + 0.605) / r) + Math.atan((wing * 0.27 + 0.605) / r));
      row(polar(r, a), y, n, 'gallery', j, s);
    }
    for (let i = -9; i <= 9; i++) {
      const b = polar(r, i * 0.098);
      b.box(0x826650, 0, (y + 8.54) / 2, 0, (r + 0.55) * 0.101, y - 8.54, 0.966);
    }
  }
  for (let i = -9; i <= 9; i++) {
    const a = i * 0.098;
    const b = polar(8.43, a);
    b.box(0xd3c6b6, 0, 8.492, 0.06, 0.837, 0.594, 0.255);
    b.box(0x6a6561, 0, 8.84, 0, 0.844, 0.062, 0.27);
    b.box(0x777d84, 0, 9.045, 0.033, 0.831, 0.348, 0.052);
    b.box(beech, 0, 9.27, 0.033, 0.841, 0.071, 0.07);
    b.box(trim, -0.409, 8.84, 0.033, 0.038, 0.86, 0.077);
    if (i % 3 === 0)
      for (const u of [-0.19, 0, 0.19]) {
        b.box(steel, u, 8.525, -0.29, 0.156, 0.13, 0.31);
        b.lamp(0xfff1de, u, 8.5, -0.453, 0.139, 0.085, 0.022);
      }
  }
  k.group.userData.seats = count;
}

// Smoothed lower-level survey. Short runs have been joined for the leaves
// of the two rear doors. The projection booth cuts into the wall at centre.
const plan = [
  [1.59, 8.93],
  [1.56, 11.83],
  [5.73, 11.27, 'entry'],
  [9.46, 10.18],
  [10.64, 11.83],
  [11.41, 10.87],
  [13.05, 9.11],
  [14.29, 7.16, 'light'],
  [15.27, 4.36],
  [15.93, 0.48, 'light'],
  [15.86, -2.34],
  [15.23, -4.83, 'light'],
  [14.1, -7.5],
  [11.39, -11.23, 'exit'],
  [8.22, -13.91],
  [7.67, -13.12, 'stage'],
  [-8.22, -13.11],
  [-8.56, -13.72, 'exit'],
  [-11.04, -11.67],
  [-12.77, -9.63],
  [-14.26, -7.13, 'light'],
  [-15.04, -5.19],
  [-15.6, -2.99, 'light'],
  [-16.03, 0.21],
  [-15.81, 2.35],
  [-15.33, 4.26, 'light'],
  [-14.3, 7.04],
  [-13.11, 9.12],
  [-11.61, 11.13],
  [-10.82, 11.76],
  [-9.85, 10.44, 'entry'],
  [-5.33, 11.57],
  [-1.39, 11.93],
  [-1.36, 8.9, 'booth'],
];
function envelope(k, oak) {
  function doorway(b, y, u) {
    b.box(0x48331f, u, y + 1.462, 0.146, 2.64, 2.924, 0.148);
    for (const s of sides) {
      b.box(0xefbd8c, u + s * 0.626, y + 1.44, 0.221, 1.238, 2.87, 0.08, oak);
      b.box(0x908679, u + s * 0.086, y + 1.44, 0.265, 0.123, 2.87, 0.014);
      b.box(trim, u + s * 0.11, y + 1.03, 0.301, 0.175, 0.03, 0.063);
      b.box(steel, u + s * 0.1, y + 0.94, 0.279, 0.019, 0.041, 0.013);
      b.box(trim, u + s * 0.67, y + 0.12, 0.265, 1.124, 0.225, 0.012);
      for (const top of [0.273, 1.31, 2.55]) b.box(trim, u + s * 1.25, y + top, 0.27, 0.038, 0.159, 0.033);
    }
    b.box(steel, u, y + 3.038, 0.246, 0.465, 0.215, 0.178);
    b.lamp(0x138e78, u, y + 3.038, 0.339, 0.426, 0.184, 0.023);
    b.lamp(0xe4ffff, u - 0.121, y + 3.038, 0.36, 0.069, 0.136, 0.01);
    b.lamp(0xe4ffff, u + 0.054, y + 3.035, 0.36, 0.162, 0.026, 0.01);
    for (const s of sides) b.lamp(0xe4ffff, u - 0.018, y + 3.035 + s * 0.027, 0.36, 0.029, 0.03, 0.01);
    b.box(0xb5382b, u + 1.42, y + 1.828, 0.131, 0.134, 0.17, 0.015);
    b.box(0xeee7d9, u + 1.42, y + 1.828, 0.141, 0.081, 0.087, 0.015);
  }
  for (let i = 0; i < plan.length; i++) {
    const [x, z, id] = plan[i],
      [u, v] = plan[(i + 1) % plan.length],
      w = Math.hypot(u - x, v - z);
    const b = section(k, (x + u) / 2, (z + v) / 2, Math.atan2(z - v, u - x) + PI);
    const high = id === 'stage' || z < -0.5 || v < -0.5 ? 13.72 : 8.53;
    b.solid(0, 0, w + 0.12, 0.351, -0.21, high + 0.21);
    b.box(id === 'stage' ? 0xeae3da : 0x756f69, 0, high / 2, 0, w + 0.08, high, 0.21);
    if (id === 'stage') continue;
    const cols = Math.ceil(w / 1.82);
    for (let j = 0; j <= cols; j++) {
      const col = w * (j / cols - 0.5);
      b.box(0x373638, col, 4.1, 0.111, 0.038, 8.2, 0.027);
      b.box(0xb4a89d, col + 0.01, 4.1, 0.129, 0.012, 8.2, 0.012);
    }
    for (const y of [0.137, 2.735, 5.15, 7.395]) {
      b.box(0x373536, 0, y, 0.118, w, 0.04, 0.019);
      b.box(0xaca89f, 0, y + 0.021, 0.122, w, 0.012, 0.021);
    }
    b.box(0xddd4c6, 0, 8.49, 0.242, w + 0.135, 0.684, 0.32);
    if (id === 'entry' || id === 'exit') {
      // Door centres at the measured OSM nodes on the two rear chords.
      const offset = id === 'exit' ? 0 : x > 0 ? -0.112 : -0.127;
      doorway(b, id === 'entry' ? landing : 0, offset);
    }
    if (id === 'light') {
      b.box(0xa77853, 0, 6.544, 0.155, 1.608, 2.73, 0.11);
      b.box(sooty, 0, 6.544, 0.218, 1.444, 2.614, 0.025);
      for (let j = 0; j < 3; j++)
        b.lamp([0x8e9da2, 0xb6c1be, 0xc3cfce][j], 0, 5.715 + 0.846 * j, 0.234, 1.335, 0.781, 0.013);
      b.box(steel, -0.274, 6.544, 0.24, 0.048, 2.61, 0.046);
    }
    if (id === 'booth') {
      b.box(0x252327, 0, 6.48, 0.13, 2.829, 2.71, 0.132);
      for (const u of [-0.9, 0, 0.9]) {
        b.box(0x5c6366, u, 6.55, 0.241, 0.834, 2.24, 0.104);
        b.box(0x43403d, u, 5.679, 0.328, 0.849, 0.655, 0.167);
        b.box(steel, u, 7.592, 0.427, 0.58, 0.101, 0.592);
        b.box(sooty, u, 7.38, 0.438, 0.52, 0.169, 0.527);
        b.lamp(0xd0eee6, u, 7.386, 0.708, 0.128, 0.077, 0.025);
        b.box(steel, u, 7.506, 0.431, 0.046, 0.2, 0.043);
      }
    }
  }
  // Daylight band and the upper ring of capped concrete columns.
  for (let i = -16; i <= 16; i++) {
    const a = (PI * i) / 32,
      b = section(k, 15.78 * sin(a), 15.78 * cos(a), a);
    b.box(0x2a2a2f, 0, 11.008, 0, 1.579, 5.421, 0.187);
    b.lamp(i % 4 === 0 ? 0x9acaec : 0x91bde5, 0, 10.239, -0.107, 1.438, 2.323, 0.065);
    b.box(0x44484c, 0, 11.49, -0.18, 1.577, 0.111, 0.269);
    for (let j = 0; j < 6; j++) b.box(0x36393e, 0, 11.61 + 0.139 * j, -0.124, 1.515, 0.097, 0.083);
    if (i % 3 === 0) k.pole(0xb4ada4, b.pos(0, 8.201, -0.32), b.pos(0, 13.69, -0.32), 0.153);
  }
  // A continuous surface under the gallery avoids skylight leaks at the
  // junction of its semicircular edge and the angled door recesses.
  const soffit = new T.RingGeometry(8.35, 16.3, 42, 1, PI / 2 - 0.936, 1.872).rotateX(PI / 2);
  k.place(soffit, 0xf2d6c6, 0, 8.212, 0, 1, 1, 1);
  for (const s of sides) {
    const a = s * 0.936;
    k.box(0xc9bbad, 12.05 * sin(a), 8.47, 12.05 * cos(a), 0.25, 0.515, 7.796, a);
  }
  for (const r of [8.98, 10.8, 12.25])
    for (let i = -7; i <= 7; i++) {
      const x = r * sin(i * 0.119),
        z = r * cos(i * 0.119);
      k.pole(trim, point(x, 8.16, z), point(x, 8.224, z), 0.119);
      k.pole(0xffeed9, point(x, 8.155, z), point(x, 8.173, z), 0.096, false);
    }
}

function acousticCeiling(k) {
  k.box(0x1d1c21, 0, 13.93, 0, 36, 0.55, 36);
  k.solid(0, 0, 36, 36, 13.655, 0.55);
  const tilt = new T.Quaternion(),
    plates = new T.CylinderGeometry(0.104, 0.198, 0.087, 10);
  for (let i = -4; i <= 4; i++) {
    const x = i * 2.841;
    const span = Math.sqrt(14.55 ** 2 - x * x);
    for (const s of sides) {
      k.box(steel, x + s * 0.065, 12.37, 0, 0.053, 0.138, span * 1.78);
      k.box(0x43444b, x + s * 0.065, 12.47, 0, 0.096, 0.051, span * 1.78);
    }
    for (let j = -2; j <= 2; j++) {
      const z = 4.37 * j;
      if (Math.abs(z) > span * 0.93) continue;
      k.pole(steel, point(x, 11.943, z), point(x, 13.72, z), 0.049);
      k.box(steel, x, 12.019, z, 0.921, 0.117, 0.473);
      for (const s of sides)
        for (const d of sides) {
          const lx = x + 0.269 * s,
            lz = z + 0.19 * d;
          k.place(plates, 0xaba9a4, lx, 11.955, lz, 1, 1, 1);
          k.pole(0xfff9ea, point(lx, 11.908, lz), point(lx, 11.916, lz), 0.159, false);
        }
      if (Math.abs(z + 2.18) < span * 0.79) k.lamp(0xfff8ee, x, 12.258, z + 2.18, 0.067, 0.067, 2.38);
    }
  }
  // Broad off-white acoustic reflectors hung below the dark roof.
  for (let i = -4; i < 4; i++)
    for (let j = -2; j <= 2; j++) {
      const x = (i + 0.5) * 2.841,
        z = j * 4.37 + 1.42;
      if (Math.hypot(x, z) > 13.129) continue;
      tilt.setFromEuler(new T.Euler(-j * 0.064, 0, -x * 0.018));
      k.box(j % 2 ? 0xe7dcd3 : 0xf6ede4, x, 12.62 - 0.021 * Math.abs(x), z, 2.589, 0.067, 4.135, tilt);
    }
}

export function buildAuditorium(parent, world, person) {
  const k = fittings(parent, world, 'MW 2001 • Rudolf-Diesel-Hörsaal');
  const oak = oakFloor();
  envelope(k, oak);
  banks(k, oak, person);
  const setProjection = teachingWall(k, oak);
  if (person) {
    person(k, 10, -0.08, 0, -10.22, -PI / 2, 1.017);
    k.solid(-0.08, -10.22, 0.444, 0.361, 0, 1.757);
  }
  acousticCeiling(k);
  const group = k.finish();
  group.setProjection = setProjection;
  const key = new T.DirectionalLight(0xffeedb, 1.55);
  key.position.set(-4, 9, 4);
  group.add(key, key.target, new T.HemisphereLight(0xfff9ec, 0xdac5bb, 1.45));
  for (const [x, y, z, colour, intensity, reach] of [
    [0, 5.3, -8.4, 0xffebce, 38, 12],
    [0, 10.62, 1.5, 0xe2efff, 57, 15],
    [6.8, 7.73, 9.18, 0xffdfbc, 8, 7],
    [-6.8, 7.73, 9.18, 0xffdfbc, 8, 7],
  ]) {
    const lamp = new T.PointLight(colour, intensity, reach);
    lamp.position.set(x, y, z);
    group.add(lamp);
  }
  return group;
}
