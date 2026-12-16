// MI 00.05.011. Inferred bench runs inside the surveyed room. Positive v
// points towards the hall. All heights except the exported eye offset are
// lifted by FLOOR on placement in the usual north-wing fittings kit.
import * as T from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { NF, FLOOR } from '../world/magistrale.js';
import { point, random } from './shapes.js';
import { desktopPrinting } from './rechnerDeskArt.js';

export { workstationPrints } from './rechnerDeskArt.js';

const runs = [23.55, 28.65, 33.75],
  front = -16.72,
  pitch = 1.3,
  length = 8 * pitch;
const halfTurn = Math.PI / 2;
const charcoal = 0x20232b,
  back = 0x171b22,
  steel = 0x676c70,
  trim = 0xbebdb2,
  vanilla = 0xf5eddb;
const round = new RoundedBoxGeometry(1, 1, 1, 1, 0.135);
const mouse = new T.IcosahedronGeometry(1, 1);
const cord = new T.CylinderGeometry(1, 1, 1, 4, 1, true);

export const computerPlace = {
  u: runs[2] + 1.17,
  v: front - pitch / 2,
  standU: 35.84,
  eye: 1.23,
  yaw: ((NF.deg - 90) * Math.PI) / 180,
  pitch: -0.471,
};

// Seat shell with rounded shoulders and the cut-out hand grip just below the top.
function seatBack() {
  const s = new T.Shape();
  s.moveTo(-0.17, 0);
  s.lineTo(0.17, 0);
  s.quadraticCurveTo(0.198, 0, 0.2, 0.058);
  s.lineTo(0.216, 0.413);
  s.quadraticCurveTo(0.216, 0.48, 0.149, 0.48);
  s.lineTo(-0.149, 0.48);
  s.quadraticCurveTo(-0.216, 0.48, -0.216, 0.413);
  s.lineTo(-0.2, 0.058);
  s.quadraticCurveTo(-0.198, 0, -0.17, 0);
  const cut = new T.Path();
  cut.moveTo(-0.053, 0.377);
  cut.lineTo(0.053, 0.377);
  cut.quadraticCurveTo(0.08, 0.401, 0.053, 0.425);
  cut.lineTo(-0.053, 0.425);
  cut.quadraticCurveTo(-0.08, 0.401, -0.053, 0.377);
  s.holes.push(cut);
  return new T.ExtrudeGeometry(s, { depth: 0.027, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -0.0135);
}
const shell = seatBack();

// Relative to the seated viewer, d is distance out from the shared spine
// and t is the offset to the right as they face the screen.
function station(k, u, v, side, printing) {
  const at = (d, h, t) => point(u + side * d, FLOOR + h, v - side * t);
  const turn = halfTurn * side;
  const block = (c, d, h, t, w, b, l, rot = turn) => k.box(c, u + side * d, FLOOR + h, v - side * t, w, b, l, rot);
  const shape = (g, c, d, h, t, w, b, l, rot = turn) => k.place(g, c, u + side * d, FLOOR + h, v - side * t, w, b, l, rot);
  const sign = (key, d, h, t, w, b) => k.sign(key, u + side * d, FLOOR + h, v - side * t, w, b, turn);
  const shade = (d, h, t, w, l) => k.shadow(u + side * d, FLOOR + h, v - side * t, l, w);
  const incline = angle => new T.Quaternion().setFromEuler(new T.Euler(-angle, turn, 0, 'YXZ'));
  function wire(...path) {
    const up = point(0, 1, 0);
    for (let i = 1; i < path.length; i++) {
      const delta = path[i].clone().sub(path[i - 1]);
      const mid = path[i - 1].clone().lerp(path[i], 0.5);
      k.place(
        cord,
        back,
        mid.x,
        mid.y,
        mid.z,
        0.0027,
        delta.length() + 0.002,
        0.0027,
        new T.Quaternion().setFromUnitVectors(up, delta.normalize()),
      );
    }
  }
  return { at, block, shape, sign, shade, incline, turn, side, k, u, v, wire, printing };
}

function chair({ k, shape, block, turn, shade, side, u, v }, d, colour, spin) {
  shape(round, colour, d, 0.456, 0, 0.442, 0.073, 0.433);
  block(back, d, 0.405, 0, 0.24, 0.046, 0.263);
  block(steel, d, 0.381, 0, 0.1, 0.036, 0.101);
  block(charcoal, d + 0.205, 0.478, 0, 0.123, 0.16, 0.031);
  const tilt = new T.Quaternion().setFromEuler(new T.Euler(0.085, turn, 0, 'YXZ'));
  shape(shell, colour, d + 0.2, 0.502, 0, 1, 1, 1, tilt);
  block(0x515459, d, 0.28, 0, 0.057, 0.168, 0.058);
  block(charcoal, d, 0.173, 0, 0.082, 0.141, 0.081);
  for (let i = 0; i < 5; i++) {
    const a = spin + (i * Math.PI * 2) / 5,
      x = Math.cos(a),
      z = -Math.sin(a);
    k.box(charcoal, u + side * d + x * 0.132, FLOOR + 0.091, v + z * 0.132, 0.276, 0.031, 0.041, a);
    k.box(0x13181d, u + side * d + x * 0.253, FLOOR + 0.042, v + z * 0.253, 0.067, 0.077, 0.045, a);
  }
  shade(d, 0, 0, 1.04, 0.93);
  k.solid(u + side * d, v, 0.55, 0.586, FLOOR, 1.016);
}

function power({ block, printing, side, at, wire }, row, j, offset) {
  // The raceway stops short of the column on the two outside banks.
  block(0xc4bdac, 0.083, 0.792, offset, 1.29 - 2 * Math.abs(offset), 0.096, 0.137);
  block(vanilla, 0.157, 0.797, offset, 1.29 - 2 * Math.abs(offset), 0.076, 0.012);
  const edge = (j < 4 ? -side : side) * 0.459;
  printing?.badge(at(0.165, 0.798, edge), side, row, j);
  for (const t of [0.205, 0.271, 0.337]) {
    const f = edge > 0 ? t : -t;
    block(0x928e84, 0.166, 0.797, f, 0.058, 0.056, 0.008);
    block(0x393e3d, 0.173, 0.797, f, 0.037, 0.036, 0.008);
  }
  const socket = Math.sign(edge);
  block(0x363a40, 0.195, 0.796, 0.205 * socket, 0.032, 0.035, 0.05);
  wire(at(0.208, 0.797, socket * 0.205), at(0.216, 0.854, socket * 0.135), at(0.168, 0.87, socket * 0.073), at(0.17, 1.043, 0));
  block(0xcbc8bf, 0.165, 0.798, edge + Math.sign(edge) * 0.09, 0.009, 0.071, 0.009);
}

function monitor(a, key) {
  const { block, at, k, turn, sign, wire, shade } = a;
  // VESA bracket, rotating column and recessed rear panel.
  block(charcoal, 0.277, 0.757, 0, 0.258, 0.021, 0.188);
  block(0x42454a, 0.196, 0.955, 0, 0.084, 0.397, 0.059);
  block(0x31343b, 0.199, 1.155, 0, 0.183, 0.165, 0.046);
  block(0x22262b, 0.22, 1.15, 0, 0.354, 0.269, 0.032);
  block(back, 0.248, 1.16, 0, 0.619, 0.37, 0.036);
  block(charcoal, 0.257, 0.985, 0, 0.618, 0.024, 0.036);
  block(0x0c131d, 0.27, 1.166, 0, 0.594, 0.336, 0.006);
  if (key) sign(key, 0.275, 1.166, 0, 0.592, 0.334);
  const led = at(0.278, 0.984, 0.278);
  k.lamp(key ? 0xbbebeb : 0xd29146, led.x, led.y, led.z, 0.005, 0.002, 0.003, turn);
  block(steel, 0.276, 0.985, -0.259, 0.046, 0.003, 0.002);
  block(0x8e8d81, 0.199, 1.176, 0.115, 0.042, 0.021, 0.01);
  shade(0.278, 0.738, 0, 0.518, 0.297);
}

// The student's laptop has its own angled glass, metal hinge, touchpad
// and matching projected artwork. The larger display behind it sleeps.
function laptop(a, exam) {
  const { block, at, side, printing, sign, shade, incline } = a;
  const t = exam ? 0 : -0.276;
  const metal = exam ? 0xb7bdc2 : 0x636e7b;
  block(metal, 0.655, 0.754, t, 0.38, 0.02, 0.248);
  block(0x303641, 0.539, 0.766, t, 0.355, 0.013, 0.012);
  block(charcoal, 0.618, 0.765, t, 0.345, 0.004, 0.119);
  printing?.keys(at(0.618, 0.768, t), side, 0.339, 0.115);
  block(0x798590, 0.723, 0.765, t, 0.119, 0.003, 0.067);
  block(metal, 0.723, 0.768, t, 0.115, 0.003, 0.063);
  shade(0.627, 0.738, t, 0.65, 0.37);
  if (exam) {
    const tilt = -computerPlace.pitch,
      rot = incline(tilt);
    block(metal, 0.472, 0.88, 0, 0.378, 0.251, 0.012, rot);
    block(back, 0.4776, 0.883, 0, 0.372, 0.244, 0.004, rot);
    printing?.display(at(0.481, 0.884, 0), side, tilt);
    const webcam = at(0.481 - 0.117 * Math.sin(tilt), 0.884 + 0.117 * Math.cos(tilt), 0);
    a.k.lamp(0xa6bdcc, webcam.x, webcam.y, webcam.z, 0.004, 0.002, 0.001, rot);
  } else {
    block(charcoal, 0.535, 0.882, t, 0.377, 0.241, 0.012);
    sign('poolEditor', 0.543, 0.882, t, 0.353, 0.217);
  }
}

function peripherals(a, exam, personal) {
  const { shape, block, side, at, wire, printing, shade } = a;
  if (!exam) {
    const t = personal ? 0.171 : 0;
    block(charcoal, 0.633, 0.758, t, 0.457, 0.024, 0.164);
    printing?.keys(at(0.633, 0.771, t), side, 0.448, 0.155);
    shade(0.633, 0.738, t, 0.708, 0.256);
    wire(at(0.55, 0.764, t + 0.1), at(0.501, 0.754, 0.101), at(0.399, 0.751, 0.173), at(0.268, 0.751, 0.116), at(0.171, 0.788, 0.129));
  }
  const m = personal ? 0.495 : 0.303;
  block(0x42484d, 0.628, 0.746, m, 0.197, 0.003, 0.246);
  shape(mouse, back, 0.639, 0.766, m, 0.033, 0.024, 0.054);
  block(0x727476, 0.615, 0.787, m, 0.004, 0.004, 0.02);
  wire(
    at(0.586, 0.767, m),
    at(0.517, 0.758, m - 0.022),
    at(0.429, 0.75, m + 0.003),
    at(0.383, 0.751, m - 0.064),
    at(0.253, 0.751, 0.219),
    at(0.168, 0.796, 0.205),
  );
  if (exam || personal) laptop(a, exam);
}

function satchel({ k, shape, block, shade, wire, at }, colour, t) {
  shape(round, colour, 1.13, 0.263, t, 0.336, 0.519, 0.211);
  shape(round, 0x293342, 1.248, 0.196, t, 0.276, 0.299, 0.077);
  block(0x9e7954, 1.291, 0.27, t, 0.063, 0.032, 0.009);
  for (const d of [-1, 1]) {
    wire(
      at(1.038, 0.412, t + d * 0.101),
      at(0.926, 0.309, t + d * 0.152),
      at(0.942, 0.178, t + d * 0.123),
      at(1.037, 0.11, t + d * 0.101),
    );
  }
  wire(at(1.13, 0.505, t - 0.058), at(1.13, 0.571, t - 0.042), at(1.13, 0.571, t + 0.042), at(1.13, 0.505, t + 0.058));
  shade(1.153, 0, t, 0.63, 0.52);
  const bag = at(1.153, 0, t);
  k.solid(bag.x, bag.z, 0.267, 0.34, FLOOR, 0.52);
}

function details(a, j, palette, end) {
  const { at, k, block, shade } = a;
  if (j % 2) {
    // Keep the number on the power strip legible past the bottle.
    const t = end ? -Math.sign(end) * a.side * 0.515 : -0.515;
    k.pole(palette, at(0.318, 0.747, t), at(0.318, 0.956, t), 0.039);
    k.pole(0x929595, at(0.318, 0.952, t), at(0.318, 0.977, t), 0.027);
    k.pole(0x262931, at(0.318, 0.976, t), at(0.318, 1.004, t), 0.031);
    shade(0.318, 0.738, t, 0.16, 0.16);
  } else {
    block(palette, 0.54, 0.754, -0.456, 0.275, 0.018, 0.198);
    block(0xfff5e1, 0.54, 0.766, -0.456, 0.262, 0.011, 0.197);
    block(0x216487, 0.489, 0.775, -0.474, 0.136, 0.007, 0.008);
  }
}
// The outside runs straddle columns at v = -21.92. A half-length panel
// fills the gap on either side while the aisle-facing edges remain straight.
function columnCut(u, j) {
  if (u === runs[1]) return 0;
  return j === 3 ? 0.19 : j === 4 ? -0.19 : 0;
}

function tables(k, u) {
  for (let j = 0; j < 8; j++) {
    const v = front - (j + 0.5) * pitch;
    const shift = columnCut(u, j);
    const w = shift ? 0.422 : 0.815;
    for (const d of [-1, 1]) {
      const x = u + d * (0.82 - w / 2);
      k.box(vanilla, x, FLOOR + 0.725, v, w, 0.038, pitch - 0.004);
      if (shift) k.box(vanilla, u + d * 0.199, FLOOR + 0.725, v + shift, 0.393, 0.038, pitch - 0.384);
      k.box(trim, u + d * 0.795, FLOOR + 0.685, v, 0.028, 0.052, pitch - 0.011);
      k.box(steel, u + d * 0.701, FLOOR + 0.685, v, 0.062, 0.047, pitch - 0.006);
    }
  }
  for (let j = 0; j <= 8; j++) {
    const v = front - j * pitch + (j === 0 ? -0.033 : j === 8 ? 0.033 : 0);
    for (const d of [-1, 1]) {
      k.box(trim, u + d * 0.705, FLOOR + 0.362, v, 0.05, 0.69, 0.041);
      k.box(steel, u + d * 0.705, FLOOR + 0.025, v, 0.055, 0.05, 0.052);
      k.box(trim, u + d * 0.405, FLOOR + 0.637, v, 0.649, 0.064, 0.043);
      k.shadow(u + d * 0.705, FLOOR, v, 0.32, 0.32);
    }
  }
  k.solid(u, front - length / 2, 1.64, length, FLOOR, 1.347);
  k.shadow(u, FLOOR, front - length / 2, 2.38, length * 1.35);
}

export function computerBanks(k, person) {
  const rand = random(5605011),
    print = desktopPrinting(k);
  const bagColours = [0x243343, 0x63373c, 0x6a5842, 0x29443c];
  const colours = [0x8ba9b3, 0xdaaa95, 0xf2e5ba, 0x526387, 0x353942];
  const screens = ['poolDay', 'poolEditor', 'poolGraph', 'poolEvening', 'poolEditor'];
  let occupied = 0;
  runs.forEach((u, bank) => {
    tables(k, u);
    for (const side of [-1, 1]) {
      const row = 2 * bank + (side > 0 ? 1 : 0);
      for (let j = 0; j < 8; j++) {
        const v = front - (j + 0.5) * pitch;
        const a = station(k, u, v, side, print);
        const exam = bank === 2 && side === 1 && j === 0;
        const full = person && !exam && rand() < 0.37;
        const personal = full && (j + row) % 3 === 0;
        const d = full ? 1.13 : exam ? 1.17 : 1 + rand() * 0.215;
        const end = columnCut(u, j);
        power(a, row, j, -side * end);
        monitor(a, !exam && (full || rand() < 0.18) ? screens[(j + row) % screens.length] : null);
        chair(a, d, j % 5 === 3 ? 0x303540 : 0x242528, rand() * Math.PI);
        peripherals(a, exam, personal);
        if (full) {
          person(k, 1 + (occupied++ % 6), u + side * d, FLOOR, v, side > 0 ? Math.PI : 0, 0.952);
          if ((row + j) % 4 !== 2) satchel(a, bagColours[(row + j) % 4], 0.451);
        }
        if (!personal && (full || exam || rand() < 0.27)) details(a, j + row, colours[(j + row) % 5], end);
      }
    }
  });
  print?.finish();
  k.group.userData.workstations = { desks: 2 * runs.length * 8, occupied };
}
