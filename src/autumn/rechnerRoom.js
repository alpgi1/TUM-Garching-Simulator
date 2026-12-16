// Interior fittings of 00.05.011. The baked wall, openings, floor and window
// carry collision. Strips and tiled surfaces here follow the same NF metre grid.
import * as T from 'three/webgpu';
import { RECHNER } from '../world/rechner.js';
import { FLOOR as F } from '../world/magistrale.js';
import { point as p, random } from './shapes.js';

const { west, east, back, front, height } = RECHNER,
  top = F + height,
  mx = (west + east) / 2,
  mz = (front + back) / 2;
const steel = 0x9b9d9a,
  white = 0xe6e5df,
  edge = 0x6e7477,
  dark = 0x39464d;
const down = new T.Quaternion().setFromAxisAngle(p(1, 0, 0), Math.PI / 2);
const up = new T.Quaternion().setFromAxisAngle(p(1, 0, 0), -Math.PI / 2);
const plane = new T.PlaneGeometry();

// Warm patches under the fluorescent rails, diffuse daylight at the courtyard
// edge. A single texture per surface keeps the fixtures out of the global light list.
function sheet(k, x, y, z, w, h, turn, paint) {
  if (typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = h > 5 ? 1024 : 256;
  const c = canvas.getContext('2d');
  c.scale(canvas.width / w, canvas.height / h);
  paint(c, w, h);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new T.MeshBasicNodeMaterial({ map: texture });
  k.place(plane, 0xffffff, x, y, z, w, h, 1, turn, material);
}
function wash(c, x, z, w, h, rgb, opacity) {
  c.save();
  c.translate(x, z);
  c.scale(w, h);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, 'rgba(' + rgb + ',' + opacity + ')');
  g.addColorStop(1, 'rgba(' + rgb + ',0)');
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}
function perimeter(c, w, h, tone) {
  for (const [x, z, r, s] of [
    [0, 0, w, 0],
    [0, 0, 0, h],
  ]) {
    const g = c.createLinearGradient(x, z, r, s);
    for (const [t, a] of [
      [0, 0.35],
      [0.041, 0.09],
      [0.12, 0],
      [0.88, 0],
      [0.959, 0.09],
      [1, 0.35],
    ])
      g.addColorStop(t, 'rgba(' + tone + ',' + a + ')');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }
}
function finish(k) {
  sheet(k, mx, F + 0.008, mz, east - west, front - back, up, (c, w, h) => {
    const rand = random(5611);
    // Square access panels and a slight variation in vinyl colour.
    c.fillStyle = '#817e78';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 0.6)
      for (let j = 0; j < h; j += 0.6) {
        const a = 173 + Math.floor(rand() * 10);
        c.fillStyle = 'rgb(' + a + ',' + (a - 3) + ',' + (a - 10) + ')';
        c.fillRect(i + 0.005, j + 0.005, 0.591, 0.591);
      }
    wash(c, w * 0.48, 0, 16, 6, '208,231,251', 0.6);
    for (const u of [23.55, 28.65, 33.75]) {
      for (let j = 0; j < 9; j++) wash(c, u - west, 3.35 + j * 1.24, 2.38, 1.9, '27,28,30', 0.44);
    }
    perimeter(c, w, h, '45,38,27');
  });
  sheet(k, mx, top - 0.009, mz, east - west, front - back, down, (c, w, h) => {
    c.fillStyle = '#c2bdb2';
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) wash(c, 2 + i * 3.48, 1.7 + j * 2.83, 2.8, 1.7, '252,245,219', 0.34);
    perimeter(c, w, h, '60,55,48');
  });
  for (const side of [-1, 1]) {
    const x = side < 0 ? west : east;
    sheet(k, x - side * 0.012, F + height / 2, mz, front - back, height, side < 0 ? Math.PI / 2 : -Math.PI / 2, (c, w, h) => {
      c.fillStyle = '#ccc9c1';
      c.fillRect(0, 0, w, h);
      wash(c, side < 0 ? w : 0, 1.9, 5, 4, '183,216,243', 0.63);
      for (let i = 0; i < 6; i++) wash(c, 1.64 + i * 2.83, 1.34, 1.86, 2.1, '255,244,204', 0.7);
      perimeter(c, w, h, '72,67,61');
    });
    k.box(edge, x - side * 0.036, F + 0.058, mz, 0.055, 0.116, front - back);
    k.box(white, x - side * 0.17, F + 2.42, mz, 0.29, 0.145, front - back);
    k.box(steel, x - side * 0.17, F + 2.338, mz, 0.285, 0.022, front - back);
    for (let i = 0; i < 10; i++) k.box(steel, x - side * 0.023, F + 1.23, front - 0.65 - i * 1.8, 0.019, 2.27, 0.011);
  }
  for (const v of [-15.43, -20.71, -25.99]) {
    for (const u of [21.54, 26.06, 31.29, 35.86]) {
      k.box(0x858780, u, F + 0.015, v, 0.398, 0.006, 0.374);
      for (let j = -7; j <= 7; j++) k.box(0x4a4b49, u + 0.024 * j, F + 0.019, v, 0.008, 0.004, 0.317);
    }
  }
}

function windows(k) {
  const { box, sign, pole } = k,
    z = back + 0.049;
  const left = west + 0.53,
    w = 13.4;
  for (let i = 0; i <= 12; i++) {
    const u = left + (i * w) / 12;
    box(dark, u, F + 1.81, z, i % 3 === 0 ? 0.139 : 0.055, 3.4, 0.136);
    box(steel, u, F + 1.81, z + 0.072, 0.018, 3.37, 0.009);
    if (i === 12) continue;
    if (i % 3) box(0x344953, u + w / 24, F + 2.37, z, w / 12, 0.058, 0.116);
    if (i % 3 === 0 || i === 11) {
      // Partly drawn horizontal blinds. The other windows overlook the real courtyard.
      for (let j = 0; j < 14; j++) box(0x869198, u + w / 24, top - 0.266 - j * 0.042, z + 0.055, w / 12 - 0.07, 0.023, 0.05);
      box(steel, u + w / 24, top - 0.921, z + 0.068, w / 12 - 0.07, 0.061, 0.04);
    }
  }
  for (const y of [0.15, 3.415]) box(dark, left + w / 2, F + y, z, w + 0.14, 0.129, 0.19);
  for (const u of [west + 0.33, west + 3.89, west + 7.26, west + 10.62, west + 14.2]) {
    box(white, u, F + 1.828, z + 0.133, 0.33, 3.65, 0.298);
    box(edge, u, F + 0.095, z + 0.136, 0.338, 0.19, 0.3);
  }
  // Emergency exit in the courtyard glazing. Public access uses the two hall doors.
  const exit = left + (8.5 * w) / 12;
  for (const dx of [-0.5, 0.5]) box(dark, exit + dx, F + 1.16, z + 0.084, 0.066, 2.24, 0.104);
  box(dark, exit, F + 2.27, z + 0.084, 1.031, 0.109, 0.106);
  box(steel, exit, F + 1.01, z + 0.139, 0.938, 0.075, 0.081);
  box(0x206850, exit, F + 2.52, z + 0.107, 0.44, 0.199, 0.077);
  sign('exit', exit, F + 2.52, z + 0.15, 0.396, 0.186);
  // Riser pipes beside the blind at the far end of the glazing.
  for (let i = 0; i < 5; i++) {
    const x = west + 0.7 + 0.089 * i;
    pole(white, p(x, F, z + 0.24), p(x, top, z + 0.24), 0.036);
  }
  box(0xb2b4ae, 35.86, F + 1.19, z, 3.36, 2.35, 0.118);
  for (let i = 0; i < 4; i++) {
    const x = 34.659 + i * 0.8;
    box(white, x, F + 1.22, z + 0.081, 0.785, 2.26, 0.056);
    box(steel, x + 0.281, F + 0.978, z + 0.143, 0.027, 0.221, 0.053);
  }
}
function ceiling(k) {
  const { box, lamp, pole } = k;
  const pipe = (x, y, z, u, h, v, r = 0.012, col = steel) => pole(col, p(x, y, z), p(u, h, v), r);
  // A folded sheet-metal supply trunk over the left aisle and thinner returns.
  for (const [x, w, h] of [
    [24.78, 0.65, 0.32],
    [32.4, 0.38, 0.195],
  ]) {
    const y = top - h / 2 - 0.053;
    box(0xb1b1a9, x, y, mz, w, h, front - back);
    for (let i = 0; i < 15; i++) {
      const v = front - 0.27 - i * 1.185;
      box(0x888a86, x, y, v, w + 0.039, h + 0.043, 0.042);
      box(0xc3c1b6, x, y, v + 0.019, w + 0.053, h + 0.057, 0.01);
      if (i % 3 === 1) {
        box(0x526067, x, y - h / 2 - 0.012, v - 0.426, w * 0.62, 0.034, 0.56);
        for (let j = 0; j < 11; j++) box(0xbec3bf, x, y - h / 2 - 0.039, v - 0.666 + j * 0.047, w * 0.62, 0.025, 0.02);
      }
    }
  }
  for (const v of [-14.04, -18.54, -23.02, -27.53]) {
    pipe(west, top - 0.082, v, east, top - 0.082, v, 0.021);
    pipe(west, top - 0.152, v, east, top - 0.152, v, 0.013);
    for (let j = 0; j < 10; j++) box(steel, 20.23 + j * 1.84, top - 0.103, v, 0.04, 0.203, 0.069);
  }
  for (const x of [21.48, 23.47, 26.36, 28.66, 31.28, 33.73, 36.03]) {
    // Twin tubes behind narrow reflector vanes on a suspended rail.
    const y = top - 0.443;
    box(0xcac8bf, x, y + 0.095, mz, 0.086, 0.102, front - back);
    for (let i = 0; i < 6; i++) {
      const z = front - 1.621 - i * 2.83;
      for (const d of [-0.51, 0.51]) pipe(x, y + 0.13, z + d, x, top - 0.02, z + d, 0.007);
      box(0xe4e1d6, x, y, z, 0.265, 0.112, 1.48);
      box(0x767a7b, x, y - 0.061, z, 0.22, 0.022, 1.412);
      for (const d of [-0.054, 0.054]) lamp(0xfff9e3, x + d, y - 0.082, z, 0.076, 0.02, 1.388);
      for (let j = 0; j <= 11; j++) box(0xcbcdc9, x, y - 0.082, z - 0.694 + j * 0.126, 0.243, 0.027, 0.014);
    }
  }
  for (const [x, v] of [
    [23.55, -21.92],
    [33.75, -21.92],
    [20.15, -19.95],
    [37.25, -25.93],
  ]) {
    const r = x > 21 && x < 36 ? 0.243 : 0.196;
    pipe(x, F, v, x, top, v, r, 0xf1efe3);
    pipe(x, F, v, x, F + 0.083, v, r + 0.004, edge);
    k.solid(x, v, r * 2, r * 2, F, height);
    k.shadow(x, F + 0.008, v, 1.47, 1.47);
  }
  // Three-lug mount, signal cable, grille, lens and status LED.
  const x = 28.65,
    v = -19.12,
    y = top - 0.82;
  pipe(x, y, v, x, top, v, 0.034, 0x646469);
  pipe(x + 0.036, y, v, x + 0.041, top - 0.11, v, 0.009, dark);
  pipe(x + 0.041, top - 0.11, v, x + 0.041, top - 0.09, -18.54, 0.009, dark);
  box(steel, x, top - 0.048, v, 0.21, 0.076, 0.23);
  box(0xe4e2d5, x, y, v, 0.354, 0.162, 0.407);
  box(0x262f36, x + 0.176, y, v + 0.064, 0.01, 0.111, 0.139);
  pipe(x + 0.165, y, v + 0.064, x + 0.211, y, v + 0.064, 0.057, dark);
  pipe(x + 0.211, y, v + 0.064, x + 0.213, y, v + 0.064, 0.039, 0x325379);
  for (let i = 0; i < 8; i++) box(dark, x + 0.179, y, v - 0.168 + 0.014 * i, 0.011, 0.085, 0.007);
  lamp(0x81d0a6, x + 0.132, y + 0.026, v + 0.206, 0.011, 0.009, 0.006);
}
function returns(k) {
  const { box, sign } = k;
  // Partition and a glazed inner service door on the west wall.
  const u = west + 0.066;
  for (const z of [-17.2, -22.18, -25.74]) {
    const w = z === -22.18 ? 2.45 : 1.75;
    box(edge, u, F + 1.174, z, 0.072, 2.348, w);
    for (const s of [-1, 1]) {
      const v = z + s * w * 0.25;
      box(0xd0cec6, u + 0.042, F + 1.146, v, 0.041, 2.268, w * 0.5 - 0.034);
      box(steel, u + 0.074, F + 1.049, z + s * 0.082, 0.042, 0.183, 0.034);
      if (w > 2 || s === 1) {
        const width = w > 2 ? 0.958 : 0.51;
        box(edge, u + 0.078, F + 1.741, v, 0.029, 0.681, width + 0.045);
        box(w > 2 ? 0x66848f : 0x849292, u + 0.098, F + 1.741, v, 0.02, 0.618, width);
      }
    }
  }
  sign('exit', u + 0.177, F + 2.43, -22.18, 0.426, 0.201, Math.PI / 2);
  box(white, u + 0.162, F + 0.43, -15.63, 0.37, 0.86, 0.46);
  box(edge, u + 0.24, F + 0.872, -15.63, 0.16, 0.042, 0.324);
  sign('news1', u + 0.048, F + 1.55, -27.44, 1.34, 0.73, Math.PI / 2);
  // Roller screen at the presentation end.
  const r = east - 0.07;
  box(0x707877, r, F + 2.145, -21.45, 0.094, 2.344, 4.264);
  box(0xe3e4de, r - 0.054, F + 2.15, -21.45, 0.019, 2.297, 4.197);
  box(0xe3e2dd, r - 0.075, F + 3.36, -21.45, 0.165, 0.14, 4.41);
  box(0x52565b, r - 0.062, F + 0.98, -21.45, 0.024, 0.044, 4.26);
  for (const v of [-15.63, -25.11]) sign('news0', r - 0.02, F + 1.583, v, 1.48, 0.78, -Math.PI / 2);
  for (const [a, b] of [
    [west, 21.73],
    [23.852, 30.77],
    [32.89, east],
  ])
    box(edge, (a + b) / 2, F + 0.06, front - 0.035, b - a, 0.118, 0.053);
}
export function computerRoom(k) {
  finish(k);
  windows(k);
  ceiling(k);
  returns(k);
}
