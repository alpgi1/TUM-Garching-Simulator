// Public-facing portion of the north wing. Survey controls and photographic
// references in docs/buildings/mi.md. Closed rooms keep the existing boundary.
import * as T from 'three/webgpu';
import { FLOOR as F, N_BACK } from '../world/magistrale.js';
import { point as p } from './shapes.js';

const graphite = 0x30414d,
  porcelain = 0xf2eee2,
  aluminium = 0x97a4ad,
  green = 0x238260;
const pane = new T.MeshStandardNodeMaterial({ transparent: true, opacity: 0.18, roughness: 0.16, depthWrite: false });

function meeting({ box, lamp, pole, sign, solid }) {
  // 00.07.024 projects into the hall. Preserve the opening's location
  // and stop at the dark inner wall, about a metre behind the glass.
  const west = 12.17,
    east = 18.51,
    mid = (west + east) / 2,
    face = -11.26;
  const centre = (face + N_BACK) / 2;
  box(0x41545c, mid, F + 2.09, N_BACK + 0.098, east - west, 4.18, 0.042);
  solid(mid, centre, east - west, face - N_BACK + 0.13, F, 4.18);
  for (const x of [west, east]) {
    box(green, x, F + 2.09, centre, 0.078, 4.18, face - N_BACK);
    for (const y of [0.23, 2.38, 4.11]) box(aluminium, x, F + y, centre, 0.085, 0.051, face - N_BACK + 0.05);
  }
  for (const x of [west, 13.43, 14.67, 15.43, 16.19, 17.35, east]) box(green, x, F + 2.09, face, 0.073, 4.18, 0.103);
  for (const y of [0.11, 2.36, 3.98]) box(green, mid, F + y, face, east - west, 0.103, 0.106);
  box(0x285e50, mid, F + 3.17, face - 0.034, east - west, 1.56, 0.034);
  box(0xabc8ce, mid, F + 1.23, face - 0.06, east - west, 2.27, 0.018, 0, pane);
  sign('room7024', 15.43, F + 3.108, face + 0.08, 2.12, 1.036);
  for (const side of [-1, 1]) {
    const x = 15.43 + side * 0.113;
    box(aluminium, x, F + 1.141, face + 0.084, 0.038, 0.61, 0.039);
    for (const y of [0.88, 1.39]) box(aluminium, x, F + y, face + 0.042, 0.04, 0.034, 0.097);
    // Whiteboard with a dry-erase tray and slim marker pens.
    const desk = side < 0 ? 13.46 : 17.27;
    box(0xe0e2d9, desk, F + 1.64, N_BACK + 0.135, 1.746, 0.927, 0.031);
    box(aluminium, desk, F + 1.17, N_BACK + 0.163, 1.81, 0.041, 0.092);
    for (let i = 0; i < 3; i++)
      box([0x2479a9, 0xc5463f, graphite][i], desk - 0.47 + i * 0.158, F + 1.2, N_BACK + 0.181, 0.124, 0.021, 0.022);
    lamp(0xffedc8, desk, F + 2.51, centre, 1.59, 0.05, 0.145);
    box(0xd0b690, desk, F + 0.75, centre, 1.81, 0.058, 0.64);
    for (const offset of [-0.68, 0.68]) {
      box(graphite, desk + offset, F + 0.358, centre, 0.052, 0.717, 0.502);
      box(0x364c55, desk + offset, F + 0.895, face - 0.182, 0.438, 0.357, 0.048);
      for (const d of [-0.154, 0.154])
        pole(graphite, p(desk + offset + d, F, face - 0.2), p(desk + offset + d, F + 0.83, face - 0.2), 0.014);
    }
    box(0xced0ce, desk, F + 0.791, centre, 0.434, 0.022, 0.28);
    box(graphite, desk, F + 1.06, centre, 0.043, 0.526, 0.039);
    box(0x263336, desk, F + 1.22, centre, 0.664, 0.408, 0.054);
    lamp(0x8cadb7, desk, F + 1.226, centre + 0.034, 0.61, 0.356, 0.008);
  }
}

function recycling(kit, u, v, side) {
  const { box, solid, shadow } = kit;
  // Three adjacent pale cabinets with sloped colour-coded flaps.
  for (const [j, lid] of [0xe3aa38, 0x6799ba, 0x384651].entries()) {
    const x = u + side * (j - 1) * 0.392;
    box(0xdfded5, x, F + 0.526, v, 0.376, 0.897, 0.495);
    box(graphite, x, F + 0.062, v, 0.319, 0.123, 0.436);
    box(0xd8d9d4, x, F + 1.056, v - side * 0.122, 0.376, 0.19, 0.251);
    const turn = new T.Quaternion().setFromAxisAngle(p(1, 0, 0), side * 0.655);
    box(0xeff1eb, x, F + 1.06, v + side * 0.121, 0.376, 0.041, 0.327, turn);
    box(lid, x, F + 1.084, v + side * 0.142, 0.297, 0.014, 0.235, turn);
    box(graphite, x, F + 0.806, v + side * 0.252, 0.028, 0.115, 0.014);
  }
  solid(u, v, 1.164, 0.522, F, 1.171);
  shadow(u, F, v, 2.04, 1.13);
}

function doors(kit) {
  const { box, sign, lamp } = kit,
    z = N_BACK + 0.077;
  const left = -38,
    right = 46.72,
    mid = (left + right) / 2;
  box(0xe5e6e1, mid, F + 2.099, N_BACK + 0.021, right - left, 4.198, 0.053);
  box(0x475358, mid, F + 0.069, N_BACK + 0.065, right - left, 0.138, 0.049);
  // All u coordinates are door nodes on the ground-floor corridor in OSM.
  const corridors = [-28.41, 6.29, 40.63];
  for (const x of [-33.52, -28.41, -26.44, -20.08, -11.01, -1.95, 1.17, 6.29, 8.34, 22.79, 31.82, 38.62, 40.63, 42.94, 45.75]) {
    const passage = corridors.includes(x);
    const double = passage || x === 22.79 || x === 31.82;
    const width = double ? 1.67 : 1.034;
    box(graphite, x, F + 1.126, z, width + 0.089, 2.252, 0.103);
    for (const d of double ? [-1, 1] : [0]) {
      const leaf = x + d * width * 0.25;
      const half = double ? width * 0.25 : width * 0.5;
      box(passage ? 0x547386 : 0xc2cbce, leaf, F + 1.106, z + 0.072, 2 * half - 0.018, 2.212, 0.049);
      box(graphite, leaf + (d === 1 ? -1 : 1) * (half - 0.16), F + 1.073, z + 0.131, 0.18, 0.033, 0.062);
      if (passage) box(0x324952, leaf, F + 1.649, z + 0.107, 0.45, 0.687, 0.021);
    }
    if (passage) {
      box(0x195d82, x, F + 2.537, z + 0.057, width + 0.072, 0.548, 0.067);
      box(0x1e6d54, x, F + 2.925, z + 0.141, 0.37, 0.143, 0.204);
      lamp(0xc9f9cb, x, F + 2.923, z + 0.246, 0.292, 0.092, 0.008);
    } else {
      box(graphite, x + width / 2 + 0.24, F + 1.535, z, 0.287, 0.144, 0.075);
      box(porcelain, x + width / 2 + 0.24, F + 1.535, z + 0.041, 0.239, 0.088, 0.012);
    }
  }
  for (const [x, key] of [
    [-20.08, 'room9022'],
    [-11.01, 'room7014'],
    [22.79, 'room5011'],
    [31.82, 'room5011'],
  ]) {
    box(graphite, x, F + 2.575, z, 1.176, 0.593, 0.1);
    sign(key, x, F + 2.573, z + 0.057, 1.105, 0.539);
  }
  for (const [i, x] of [-36.3, -23.48, -17.57, -13.68, -7.39, -4.36, 3.58, 10.72, 20.36, 25.68, 29.06, 34.65, 44.38].entries()) {
    const width = x === 44.38 ? 0.854 : 1.99;
    box(aluminium, x, F + 1.704, z, width + 0.13, 1.196, 0.213);
    box(graphite, x, F + 1.706, z + 0.114, width + 0.055, 1.087, 0.034);
    sign('news' + (i % 3), x, F + 1.702, z + 0.138, width, width * 0.488);
    box(0x687777, x, F + 3.994, z + 0.466, 1.475, 0.152, 0.39);
    lamp(0xffedce, x, F + 3.91, z + 0.466, 1.398, 0.024, 0.313);
  }
}

export function foyer(n, s) {
  doors(n);
  meeting(n);
  for (const x of [-30.67, -9.36, 9.97, 27.32, 36.64]) recycling(n, x, -11.789, 1);
  for (const x of [-19.99, 13.66, 27.2]) recycling(s, x, 6.78, -1);
}

export const foyerPrints = [
  ['room7024', '00.07.024', 'Besprechungsraum', '#215645'],
  ['room7014', '00.07.014', 'Übungsraum', '#2a4352'],
  ['room9022', '00.09.022', 'Übungsraum', '#2a4352'],
  ['room5011', '00.05.011', 'Große Rechnerhalle', '#155783'],
].map(([key, id, name, bg]) => [
  key,
  bg,
  (c, t) => {
    t(id, 28, 76, 71);
    t(name, 29, 157, 39, '#e1ecef', 400);
    c.fillStyle = '#98cfc3';
    c.fillRect(30, 209, 111, 6);
  },
]);
