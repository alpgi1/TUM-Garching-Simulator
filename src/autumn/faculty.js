// HENN's 1997 faculty road. The eight bays use the same local fittings as the MI galleries.
// Heights and sight lines follow the model pack. See docs/buildings/mw.md for inferred details.
import { fittings, printShop } from './fittings.js';
import { point as p, random } from './shapes.js';

const F = 6.01,
  white = 0xecefe9,
  steel = 0x5c6e78,
  ink = 0x263e48,
  maple = 0xdeaa6e;
const levels = [10.08, 14.05, 18.02];
const centre = -272.45;

function drawings() {
  return printShop([
    [
      'road',
      '#005293',
      (_, text) => {
        text('MW', 20, 54, 76);
        text('Fakultätsstraße', 20, 132, 48);
        text('←   Institute', 20, 204, 36);
      },
    ],
    [
      'out',
      '#16684d',
      (_, text) => {
        text('Ausgang', 25, 78, 72);
        text('Boltzmannstraße  →', 25, 171, 45);
      },
    ],
    [
      'display',
      '#193746',
      (c, text) => {
        text('VERSUCH', 20, 48, 54);
        text('Technik im Foyer', 22, 201, 32);
        c.strokeStyle = '#edaf68';
        c.lineWidth = 4;
        for (let j = 0; j < 7; j++) {
          c.beginPath();
          for (let x = 0; x < 420; x++) c.lineTo(x + 26, 119 + 30 * Math.cos(0.039 * x + j * 0.27));
          c.stroke();
        }
      },
    ],
    [
      'pin',
      '#d5d4cb',
      (c, text) => {
        text('Aushang', 20, 29, 30, '#284052');
        for (let i = 0; i < 6; i++) {
          const x = 14 + i * 80,
            y = 59 + (i % 3) * 9;
          c.fillStyle = ['#ec6137', '#fcf8df', '#075792', '#ffb43f', '#37756e', '#f6f7fa'][i];
          c.fillRect(x, y, 71, 112);
          c.fillStyle = '#283542';
          c.fillRect(x + 6, y + 11, 55, 7);
          for (let k = 0; k < 7; k++) c.fillRect(x + 7, y + 44 + k * 8, 33 + ((k * 7) % 23), 2);
        }
      },
    ],
  ]);
}

// Suspended square frames with vertical stripes. No piece crosses the ground-level path.
function frame({ box, pole }, x, z, color) {
  for (const d of [-1, 1]) {
    pole(steel, p(x, 13.4, z + 1.94 * d), p(x, 22, z + 1.94 * d), 0.019);
    box(white, x, 11, z + 2.18 * d, 0.16, 4.84, 0.48);
    for (let i = 0; i < 3; i++) box(color, x, 11, z + 2.18 * d + 0.16 * (i - 1), 0.177, 4.85, 0.081);
    box(white, x, 11 + 2.18 * d, z, 0.16, 0.48, 3.9);
    for (let i = -12; i <= 12; i++) box(color, x, 11 + 2.18 * d, z + i * 0.16, 0.177, 0.49, 0.081);
  }
}

function bridges(k, x) {
  const { box, sign } = k;
  for (const y of [10.08, 14.05]) {
    for (const d of [-1, 1]) {
      const u = x + d * 1.11;
      box(steel, u, y + 0.69, centre, 0.058, 1.14, 8.35);
      box(0x263943, u + d * 0.039, y + 1.25, centre, 0.064, 0.06, 8.35);
      for (let j = -10; j <= 10; j++) box(0xa6b6bf, u + d * 0.034, y + 0.67, centre + j * 0.4, 0.043, 1.05, 0.026);
    }
  }
  for (const d of [-1, 1]) {
    box(ink, x + d * 1.17, 10.64, centre, 0.105, 1.04, 2.1);
    sign(d === 1 ? 'road' : 'out', x + d * 1.232, 10.64, centre, 2.05, 1, (d * Math.PI) / 2);
  }
}

function station(k, x, person, i) {
  const { box, shadow, solid, pole, leaves } = k;
  const z = -277.89;
  shadow(x, F, z, 4.8, 2.45);
  solid(x, z + 0.24, 3.66, 1.43, F, 0.78);
  box(maple, x, F + 0.744, z, 3.67, 0.074, 0.83);
  for (const d of [-1, 1]) {
    box(steel, x + d * 1.58, F + 0.352, z, 0.061, 0.705, 0.69);
    const a = x + d * 0.84;
    box(0x94613c, a, F + 0.441, z + 0.73, 0.48, 0.053, 0.49);
    for (const s of [-1, 1]) box(ink, a + s * 0.195, F + 0.221, z + 0.73, 0.029, 0.44, 0.385);
    box(0xd0d5ce, a, F + 0.79, z + 0.06, 0.43, 0.024, 0.293);
    box(ink, a, F + 0.926, z - 0.09, 0.43, 0.29, 0.026);
    box(0x718e97, a, F + 0.926, z - 0.07, 0.4, 0.256, 0.013);
    pole(d === 1 ? 0xab5432 : white, p(a + 0.33, F + 0.78, z), p(a + 0.33, F + 0.92, z), 0.053);
    if ((i + d + 3) % 3) person?.(k, (i + d + 4) % 7, a, F, z + 0.79, Math.PI / 2, 0.96);
  }
  box(0xe4c36e, x, F + 0.8, z + 0.13, 0.34, 0.047, 0.245, 0.31);
  box(white, x, F + 0.81, z + 0.13, 0.332, 0.031, 0.236, 0.31);
  const v = x + 2.35;
  shadow(v, F, z, 1.45, 1.4);
  pole(0x9e7561, p(v, F, z), p(v, F + 0.55, z), 0.29);
  solid(v, z, 0.55, 0.55, F, 0.57);
  for (let j = 0; j < 9; j++) {
    const t = j * 2.39;
    const a = v + 0.24 * Math.cos(t),
      b = z + 0.24 * Math.sin(t);
    pole(0x5a7246, p(v, F + 0.54, z), p(a, F + 0.96 + j * 0.077, b), 0.016);
    leaves(j % 2 ? 0x659449 : 0x426953, a, F + 1 + j * 0.077, b, 0.23, 0.35, 0.15, t);
  }
}

// A display inspired by the documented glass and metal experimental apparatus.
function display(k, x) {
  const { box, solid, shadow, pole, sign } = k,
    z = -271.43;
  solid(x, z, 3.52, 1.03, F, 2.17);
  shadow(x, F, z, 5.6, 2.4);
  box(ink, x, F + 0.24, z, 3.53, 0.48, 1);
  for (const d of [-1, 1]) {
    box(steel, x + d * 1.69, F + 1.32, z, 0.07, 1.7, 0.76);
    pole(0xc8873c, p(x + d * 0.66, F + 0.51, z), p(x + d * 0.66, F + 1.65, z), 0.3);
    for (const h of [0.61, 1.28, 1.63]) pole(white, p(x + d * 0.66, F + h, z), p(x + d * 0.66, F + h + 0.052, z), 0.33);
    pole(0xb59667, p(x + d * 0.66, F + 1.63, z), p(x + d * 0.66, F + 1.93, z), 0.054);
  }
  pole(0xb59667, p(x - 0.66, F + 1.93, z), p(x + 0.66, F + 1.93, z), 0.054);
  box(ink, x, F + 2.18, z, 3.49, 0.14, 0.95);
  k.lamp(0xffde9d, x, F + 2.09, z, 3.15, 0.048, 0.8);
  sign('display', x, F + 0.24, z - 0.51, 0.94, 0.46, Math.PI);
}

// Windfang West. Thin visual trims follow the solid portals in the pack.
function westPortal({ box, lamp, sign }) {
  for (const [x, z] of [
    [-29.98, -273.75],
    [-25.9, -273.86],
  ]) {
    for (const side of [-1, 1]) {
      box(steel, x, F + 1.23, z + side * 1.04, 0.138, 2.46, 0.06);
      box(white, x, F + 1.16, z + side * 1.24, 0.104, 0.056, 0.39);
    }
    box(ink, x, F + 2.49, z, 0.165, 0.075, 2.13);
  }
  box(ink, -30.07, F + 2.76, -273.75, 0.074, 0.47, 0.964);
  sign('road', -30.113, F + 2.76, -273.75, 0.92, 0.45, -Math.PI / 2);
  lamp(0xffedc9, -27.9, F + 2.986, -273.8, 2.72, 0.055, 0.18);
  box(0x424746, -27.9, F + 0.009, -273.8, 3.54, 0.018, 2.12);
  for (let i = -16; i <= 16; i++) box(steel, -27.9 + i * 0.105, F + 0.021, -273.8, 0.028, 0.007, 2.1);
  // Guide the last bay around the offset between the street and vestibule.
  box(0x535655, -14.5, F + 0.005, centre, 13, 0.008, 0.075);
  box(0x535655, -23.45, F + 0.005, -273.155, Math.hypot(4.9, 1.41), 0.008, 0.075, -Math.atan2(1.41, 4.9));
}

export function faculty(scene, world, person, atlas = drawings()) {
  const bays = [],
    rng = random(9712);
  for (let i = 0; i < 8; i++) {
    const x = 187 - 30 * i;
    const k = fittings(scene, world, 'MW • Faculty Street ' + (i + 1), null, atlas);
    const { box, pole, lamp, sign, shadow, solid } = k;
    const z0 = i === 0 ? -270.71 : -266.2;
    for (const d of [-1, 1]) {
      const z = d === 1 ? -278.7 : z0;
      const mid = x,
        len = i === 7 ? 27.7 : 29.98;
      for (const y of levels) {
        if (i === 0 && d === -1) continue;
        box(steel, mid, y + 0.705, z + d * 2.07, len, 0.043, 0.039);
        box(ink, mid, y + 1.23, z + d * 2.07, len, 0.074, 0.07);
        for (let j = 0; j < 42; j++) box(steel, mid - len / 2 + ((j + 0.5) * len) / 42, y + 0.705, z + d * 2.07, 0.037, 1.12, 0.04);
      }
      for (let j = -2; j <= 2; j++) {
        const a = mid + j * 6;
        if (i === 7 && j === -2) continue;
        if (i === 0 && d === -1 && a < 187) continue;
        for (let l = 0; l < 4; l++) {
          const y = F + l * 3.97;
          const col = [0x304453, 0x4a6977, 0x516e72, 0x304055][Math.floor(rng() * 4)];
          const depth = z + d * 0.127;
          box(col, a, y + 1.74, depth, 5.13, 2.92, 0.116);
          for (let m = -2; m <= 2; m++) box(white, a + m * 1.275, y + 1.74, depth + d * 0.066, 0.078, 3, 0.064);
          box(white, a, y + 2.59, depth + d * 0.067, 5.18, 0.088, 0.08);
          box(white, a, y + 0.24, depth + d * 0.066, 5.18, 0.12, 0.08);
          if (l === 0) {
            box(steel, a - 1.91, y + 1.34, depth + d * 0.125, 1.19, 2.48, 0.06);
            box(white, a - 1.49, y + 1.12, depth + d * 0.177, 0.058, 0.49, 0.091);
          }
        }
        const u = a + 2.88;
        box(white, u, 13.99, z + d * 1.71, 0.31, 16, 0.33);
        solid(u, z + d * 1.71, 0.31, 0.33, F, 15);
        shadow(u, F, z + d * 1.71, 1.1, 1.12);
        lamp(0xfff0ce, a, 9.86, z + d * 1.14, 3.64, 0.071, 0.165);
        if (j === 0) sign('pin', a + 0.4, 7.63, z + d * 0.33, 2.85, 1.38, d === 1 ? 0 : Math.PI);
      }
    }
    for (let j = 0; j < 6; j++) {
      const a = x - 12.5 + j * 5;
      box(white, a, 21.73, centre, 0.105, 0.148, 12.41);
      for (const d of [-1, 1]) {
        const z = centre + 5.88 * d;
        pole(white, p(a, 21.73, centre), p(a, 24.27, z), 0.051);
        pole(white, p(a, 21.73, z), p(a, 23.64, centre), 0.043);
        lamp(0xe3f4ff, a, 21.48, z - d * 0.47, 4.94, 0.3, 0.76);
      }
    }
    if (i === 7) westPortal(k);
    else box(0x535655, x, F + 0.005, i ? centre : -275.55, 29.99, 0.008, 0.075);
    frame(k, i === 7 ? x + 3 : x - 3, i ? centre : -274.75, i % 3 === 2 ? 0x126550 : 0xd1262c);
    if (i === 0) display(k, 192.95);
    if (i % 2 === 1) bridges(k, 165 - (i - 1) * 27.5);
    station(k, x + 6, person, i);
    station(k, x - 6, person, i + 2);
    if (i > 0) {
      for (let j = 0; j < 2; j++) {
        const a = x + 4 + j * 1.35;
        person?.(k, 7 + ((i + j) % 5), a, F, -269.74, j ? Math.PI - 0.4 : 0.3, 0.96);
      }
    }
    bays.push({ x, group: k.finish() });
  }
  return ({ position: { x, y, z } }) => {
    for (const b of bays) b.group.visible = y < 32 && x < 236 && z > -292 && z < -256 && Math.abs(b.x - x) < 112;
  };
}
