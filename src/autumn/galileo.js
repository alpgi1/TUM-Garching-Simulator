// Public areas on both ends of Galileo. See docs/buildings/galileo.md.
// u points north along the facade. v points east into the arcades.
import * as T from 'three/webgpu';
import { fittings, printShop } from './fittings.js';
import { random, point as p } from './shapes.js';
import { leafLibrary } from './canopy.js';

const deg = -81.58,
  c = Math.cos((deg * Math.PI) / 180),
  s = Math.sin((deg * Math.PI) / 180);
export const galFrame = {
  deg,
  w: (u, v) => [270.9 + u * c - v * s, -156.1 + u * s + v * c],
  l: (x, z) => [c * (x - 270.9) + s * (z + 156.1), -s * (x - 270.9) + c * (z + 156.1)],
};
const tau = 2 * Math.PI;
const zinc = 0x9ea5a4,
  iron = 0x32383e,
  ivory = 0xfff9e9;

function signs() {
  // A 500 × 244 print area stretched over a long lintel. Shape the
  // inscription in metres so condensed and wide signs share the same type.
  const fascia = (title, width, height, weight) => c => {
    c.translate(250, 122);
    c.scale(1, (244 * width) / (500 * height));
    c.font = weight + ' 38px Arial, sans-serif';
    c.textAlign = 'center';
    c.fillStyle = '#fff9ee';
    const scale = Math.min(456 / c.measureText(title).width, (390 * height) / (38 * width));
    c.scale(scale, scale);
    c.fillText(title, 0, 0);
  };
  return printShop([
    ['inn', '#283747', fascia('Apartment Hotel', 6.4, 0.603, 500)],
    ['hotel', '#2f343b', fascia('BY MARRIOTT', 4.27, 0.45, 600)],
    ['centre', '#253343', fascia('SCIENCE CONGRESS CENTER', 13.43, 0.67, 550)],
    [
      'way',
      '#ecece6',
      (c, t) => {
        t('GALILEO', 24, 35, 47, '#152c3a');
        t('Walther-von-Dyck-Straße', 25, 78, 27, '#405367', 400);
        for (let j = 0; j < 7; j++) {
          c.fillStyle = j % 3 === 0 ? '#0068a3' : '#909ba6';
          c.fillRect(23 + j * 61, 102, 52, 61 - 10 * (j % 3));
        }
        t('↑    U6       Mensa       MW', 23, 201, 32, '#223b4a');
      },
    ],
    [
      'lobby',
      '#2a3c4a',
      (_, t) => {
        t('Foyer', 18, 81, 91);
        t('Eingang   →', 18, 181, 54, '#efe5c3');
      },
    ],
    [
      'terrace',
      '#213530',
      (c, t) => {
        t('Terrasse', 27, 46, 74, '#eee7c2');
        c.fillStyle = '#daebd8';
        c.fillRect(19, 100, 461, 2);
        t('Mittagskarte', 24, 140, 51, '#f2ede1', 400);
        t('11 – 14 Uhr', 26, 211, 38, '#f5e3b2', 400);
      },
    ],
    [
      'menu',
      '#344942',
      (c, t) => {
        t('Suppe', 26, 33, 49, '#fff5b1', 400);
        for (let j = 0; j < 3; j++) {
          c.fillStyle = '#d5dad7';
          c.fillRect(30, 71 + j * 18, 382 - (j % 2) * 152, 4);
        }
        t('Salate', 27, 158, 51, '#fff5b1', 400);
        c.fillStyle = '#d5dad7';
        c.fillRect(30, 203, 410, 4);
      },
    ],
  ]);
}

// Freestanding metal letters. Each path is an original centre line on a
// six-by-eight grid, read from the street facing the building (-v).
const strokes = {
  A: '00 38 60/12 52',
  C: '67 48 18 07 01 10 50 61',
  D: '00 08 48 67 61 40 00',
  E: '68 08 00 60/04 44',
  G: '67 48 18 07 01 10 50 61 64 34',
  I: '30 38',
  L: '08 00 60',
  N: '00 08 60 68',
  O: '18 07 01 10 50 61 67 58 18',
  R: '00 08 58 67 65 54 04/24 60',
  S: '67 58 18 07 05 14 54 63 61 50 10 01',
  T: '08 68/38 30',
  U: '08 01 10 50 61 68',
  Y: '08 34 68/34 30',
};
function lettering(kit, word, u, y, v, w, h) {
  const pitch = w / (word.length - 0.24);
  for (const [j, key] of Array.from(word).entries()) {
    if (key === ' ') continue;
    for (const stroke of strokes[key].split('/')) {
      let prev;
      for (const pair of stroke.split(' ')) {
        const x = u + w * 0.5 - (j + Number(pair[0]) * 0.126) * pitch,
          py = y + (h * Number(pair[1])) / 8;
        if (prev) {
          const dx = x - prev[0],
            dy = py - prev[1];
          const q = new T.Quaternion().setFromAxisAngle(p(0, 0, 1), Math.atan2(dy, dx));
          kit.box(ivory, (prev[0] + x) / 2, (prev[1] + py) / 2, v, Math.hypot(dx, dy) + h * 0.057, h * 0.089, h * 0.108, q);
        }
        prev = [x, py];
      }
    }
  }
  for (const j of [0.22, 0.83]) kit.box(0x42484e, u, y + j * h, v + 0.085, w + 0.18, 0.034, 0.045);
}

function directory(kit, u, g, v, a) {
  kit.box(0xd7d8d1, u, g + 1.24, v, 0.955, 2.52, 0.164, a);
  kit.box(0x606265, u, g + 0.078, v, 0.997, 0.182, 0.193, a);
  const front = 0.088;
  kit.sign('way', u + front * Math.sin(a), g + 1.76, v + front * Math.cos(a), 0.857, 1.19, a);
  const off = d => [u + d * Math.cos(a) + front * Math.sin(a), v - d * Math.sin(a) + front * Math.cos(a)];
  for (let i = 0; i < 32; i++) {
    const [x, z] = off(i % 2 ? 0.202 : -0.201);
    kit.box(i % 8 === 0 ? 0x326771 : 0x72787a, x, g + 0.997 - 0.042 * (i >> 1), z, 0.31 - 0.023 * (i % 4), 0.011, 0.009, a);
  }
  kit.shadow(u, g, v, 1.77, 0.68, a);
  kit.solid(u, v, 0.97, 0.18, g, 2.52, a);
}

function arcade(kit, world, person) {
  const { box, sign, pole, lamp, shadow } = kit;
  const ground = (u, v) => world.terrain.surfaceAt(...galFrame.w(u, v));
  lettering(kit, 'STELLARIS', 23.5, 10.43, 1.63, 9.94, 0.76);
  lettering(kit, 'COURTYARD', 68.7, 11.02, -0.38, 8.94, 0.673);
  lettering(kit, 'SCIENCE CONGRESS CENTER', 99.2, 11.33, -0.28, 24.76, 0.827);
  for (const [key, u, y, v, w, h] of [
    ['inn', 21.97, 9.91, 1.674, 6.4, 0.603],
    ['hotel', 67.2, 10.45, -0.33, 4.27, 0.45],
    ['centre', 99.15, 8.393, 4.008, 13.43, 0.67],
    ['lobby', 83.9, 6.81, 4.11, 1.61, 0.91],
  ]) {
    box(iron, u, y, v, w + 0.074, h + 0.063, 0.096);
    sign(key, u, y, v - 0.052, w, h, Math.PI);
  }
  for (const [l, r, v] of [
    [15.8, 31.2, 1.74],
    [63.9, 73.6, -0.21],
    [73.8, 126.4, -0.17],
  ]) {
    for (let i = l + 0.41; i < r; i += 2.76) pole(0x606868, p(i, 10.87, v), p(i, 12.87, v), 0.023);
  }
  for (const [start, end, v] of [
    [16.83, 31, 6.13],
    [16.83, 31, 12.4],
    [75, 135, 2.24],
    [160, 182, 2.18],
    [160, 182, 11.6],
  ]) {
    for (let u = start; u < end; u += 3.07) {
      const cross = start === 75;
      box(0x485153, u, 12.78, v, cross ? 0.14 : 2.63, 0.149, cross ? 2.63 : 0.14);
      lamp(0xfff1d0, u, 12.69, v, cross ? 0.097 : 2.51, 0.031, cross ? 2.51 : 0.097);
    }
  }
  for (const u of [77.8, 92.6, 109.7, 119.7]) {
    box(0x202c3a, u, 8.093, 4.117, 3.54, 0.133, 0.583);
    lamp(0xffe6bf, u, 8.012, 4.097, 3.4, 0.03, 0.171);
    for (const d of [-1, 1]) {
      box(zinc, u + 1.511 * d, 6.522, 4.28, 0.074, 2.98, 0.11);
      box(zinc, u + 0.192 * d, 6.385, 4.25, 0.04, 1.16, 0.045);
    }
    for (let j = 0; j <= 16; j++) {
      const v = 4.369 - 0.061 * j;
      box(j % 2 ? 0x485056 : 0x343b40, u, ground(u, v) + 0.008, v, 2.93, 0.017, 0.056);
    }
  }
  for (const [u, v] of [
    [13.97, -4.75],
    [123.9, 1.08],
    [185.64, -2.16],
  ])
    directory(kit, u, ground(u, v), v, Math.PI + 0.07);
  for (const [u, v] of [
    [17.22, 5.16],
    [29.24, 5.44],
    [84.36, 3.61],
    [113.85, 3.67],
    [161.2, 7.74],
    [180.93, 8.89],
  ]) {
    const y = ground(u, v);
    const length = u < 31.4 || u > 160 ? 2.36 : 3.37;
    for (const k of [-1, 1]) {
      box(iron, u + k * 0.38 * length, y + 0.188, v, 0.144, 0.412, 0.493);
      box(0x50534f, u + k * 0.38 * length, y + 0.038, v, 0.242, 0.067, 0.577);
    }
    for (let i = -2; i <= 2; i++) box(i % 2 ? 0xa57547 : 0xb78353, u, y + 0.42, v + i * 0.099, length, 0.077, 0.089);
    shadow(u, y, v, 1.59 * length, 1.31);
    kit.solid(u, v, length, 0.529, y, 0.46);
    if (u < 180) {
      person?.(kit, 1 + (Math.floor(u) % 6), u - 0.49, y, v, Math.PI / 2 + 0.103);
      if (u !== 29.24) person?.(kit, 1 + (Math.floor(u + 3) % 6), u + 0.44, y, v, Math.PI / 2 - 0.133);
    }
  }
  for (const [u, v] of [
    [17.72, 2.98],
    [25.91, 3.62],
    [70.53, -2.49],
    [94.72, 0.418],
    [115.26, 1.48],
    [163.91, 13.44],
    [169.28, 4.15],
  ]) {
    person?.(kit, 7 + (Math.floor(v + 3) % 6), u, ground(u, v), v, 0.39, 0.961);
    person?.(kit, 7 + (Math.floor(u) % 6), u + 1.1, ground(u + 1.1, v - 0.27), v - 0.27, -2.81);
  }
}

function terrace(kit, person) {
  const { box, pole, solid, shadow } = kit;
  const g = 0.6;
  // The concrete planter walls are present in the pack. Add their copings.
  for (const [u, v, w, d] of [
    [210.7, 8.5, 11.58, 0.326],
    [216.48, 13.96, 0.29, 11.31],
    [210.68, 19.4, 11.62, 0.314],
    [205, 5.94, 0.32, 5.12],
    [205, 20.18, 0.32, 1.59],
  ]) {
    box(0xb9b4a3, u, 1.044, v, w, 0.132, d);
    for (let i = 0; i < Math.max(w, d) - 1; i += 1.36)
      box(
        0x77766c,
        w > d ? u - w / 2 + i + 0.84 : u,
        1.114,
        w > d ? v : v - d / 2 + i + 0.84,
        w > d ? 0.015 : w,
        0.015,
        w > d ? d : 0.015,
      );
  }
  // Light strip and fine steel grating on the eastern edge of the sunken court.
  for (let i = 0; i < 82; i++) box(zinc, 198.8 + i * 0.286, 5.91, 20.794, 0.037, 0.047, 0.911);
  for (const v of [20.39, 20.82, 21.19]) box(0x697478, 210.41, 5.897, v, 23.61, 0.096, 0.043);
  for (const v of [0.309, 2.793]) {
    let prev = p(222.6, 5.81, v);
    for (const [u, y] of [
      [220.4, 3.91],
      [218.4, 3.91],
      [216.5, 3.11],
      [214.5, 3.11],
      [212.8, 2.29],
      [211, 2.29],
      [209.2, 1.48],
      [207, 1.48],
      [205, 0.6],
    ]) {
      const q = p(u, y + 0.936, v);
      if (v < 1) pole(zinc, prev, q, 0.031);
      pole(zinc, q, p(u, y + 0.767, v < 1 ? 0.15 : 2.923), 0.025);
      prev = q;
    }
  }
  // Square slatted tables with bent steel frames and reddish timber chairs.
  for (const [i, [u, v]] of [
    [202.02, 6.03],
    [202.02, 10.44],
    [202.02, 14.48],
    [206.82, 10.41],
    [210.32, 10.41],
    [214.12, 10.41],
    [214.12, 14.01],
    [214.12, 17.4],
    [210.32, 17.4],
    [206.82, 17.4],
  ].entries()) {
    for (let k = -6; k <= 6; k++) box(0x31383a, u + 0.075 * k, g + 0.747, v, 0.071, 0.047, 0.826);
    for (const d of [-1, 1])
      for (const e of [-1, 1]) pole(iron, p(u + d * 0.417, g, v + e * 0.339), p(u + d * 0.417, g + 0.731, v + e * 0.339), 0.028);
    shadow(u, g, v, 1.99, 2.5);
    solid(u, v, 1, 2.15, g, 0.841);
    for (const d of [-1, 1]) {
      const z = v + 0.759 * d;
      for (const e of [-1, 1]) {
        for (const t of [-1, 1]) {
          pole(iron, p(u + 0.211 * e, g, z + 0.2 * t), p(u + 0.211 * e, g + 0.418, z + 0.168 * t), 0.021);
        }
        pole(iron, p(u + 0.206 * e, g + 0.417, z + 0.17 * d), p(u + 0.206 * e, g + 0.848, z + 0.266 * d), 0.019);
      }
      for (let j = -2; j <= 2; j++) box(0xa15432, u, g + 0.435, z + 0.077 * j, 0.433, 0.041, 0.067);
      for (let j = 0; j < 4; j++)
        box(j % 2 ? 0xa35731 : 0xb76a38, u, g + 0.57 + j * 0.079, z + d * (0.203 + 0.017 * j), 0.449, 0.061, 0.041);
      if (i % 3 !== 1) {
        person?.(kit, 1 + ((i + d + 7) % 6), u, g - 0.003, z, (d * Math.PI) / 2);
        pole(0xf7edd7, p(u + 0.129 * d, g + 0.771, v + 0.221 * d), p(u + 0.129 * d, g + 0.899, v + 0.221 * d), 0.048);
        pole(0x704132, p(u + 0.129 * d, g + 0.898, v + 0.221 * d), p(u + 0.129 * d, g + 0.903, v + 0.221 * d), 0.04);
      }
    }
  }
  const canopy = new T.CylinderGeometry(0.104, 1, 1, 8, 2);
  for (const [u, v, open] of [
    [202, 8.23, true],
    [212.22, 10.38, false],
    [212.27, 17.41, false],
  ]) {
    box(iron, u, g + 0.05, v, 0.694, 0.099, 0.694);
    pole(iron, p(u, g, v), p(u, g + 3.16, v), 0.053);
    solid(u, v, 0.415, 0.415, g, 3);
    if (open) {
      kit.place(canopy, 0x283034, u, g + 2.781, v, 1.761, 0.604, 1.761, Math.PI / 8);
      for (let j = 0; j < 8; j++) {
        const a = (tau * (j + 0.5)) / 8;
        pole(iron, p(u, g + 2.152, v), p(u + 1.226 * Math.sin(a), g + 2.613, v + 1.226 * Math.cos(a)), 0.018);
      }
    } else {
      kit.place(canopy, 0x283034, u, g + 2.403, v, 0.256, 1.55, 0.256);
      kit.place(canopy, 0x222830, u, g + 1.334, v, 0.347, 0.704, 0.347);
    }
    shadow(u, g, v, 1.677, 1.677);
  }
  const a = -Math.PI * 0.5,
    u = 224.32,
    v = 4.29;
  box(0x855536, u, 5.547, v, 0.898, 1.382, 0.089, a);
  for (const d of [-1, 1]) box(0x6a462e, u, 4.99, v + d * 0.39, 0.062, 0.46, 0.106, a);
  kit.sign('terrace', u + 0.054, 5.872, v, 0.816, 0.609, -a);
  kit.sign('menu', u + 0.054, 5.249, v, 0.816, 0.61, -a);
  solid(u, v, 0.926, 0.174, 4.85, 1.42, a);
}

function garden(kit, trees, world, street) {
  const rng = random(street ? 16531 : 3244);
  const { pole, solid, box } = kit;
  // Build wind-driven leaves in map space to share wind with MW.
  function leaf(set, u, y, v, a, r, t, col, l) {
    if (!set) return;
    const [x, z] = galFrame.w(u, v);
    set.leaf(x, y, z, a, r, t, col, l);
  }
  function plant(u, v, y, h, r, colour) {
    const base = p(u, y, v),
      end = p(u + 0.13, y + 0.69 * h, v - 0.124);
    pole(0x67503b, base, end, 0.025 * h);
    solid(u, v, 0.192, 0.192, y, h * 0.66);
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4,
        frac = i / 13,
        branch = base.clone().lerp(end, 0.46 + 0.53 * frac);
      const w = r * (0.71 + 0.28 * rng()) * (1 - 0.5 * frac);
      const tip = p(u + w * Math.sin(a), y + h * (0.48 + 0.52 * frac), v + w * Math.cos(a));
      const elbow = branch.clone().lerp(tip, 0.46);
      elbow.y += 0.21;
      pole(0x5c4832, branch, elbow, h * 0.0084);
      pole(0x59402a, elbow, tip, h * 0.0041);
      for (let j = 0; j < 7; j++) {
        const f = 0.23 + 0.768 * rng(),
          twig = elbow.clone().lerp(tip, f),
          ang = a + (rng() - 0.5) * 3.29;
        const to = twig.clone().add(p(0.38 * Math.sin(ang), 0.46 * rng(), 0.38 * Math.cos(ang)));
        pole(0x78593d, twig, to, 0.011);
        for (let k = 0; k < 23; k++) {
          const dir = rng() * tau,
            d = 0.126 + 0.31 * rng();
          leaf(
            trees?.crown,
            to.x + d * Math.cos(dir),
            to.y + (rng() - 0.49) * 0.63,
            to.z + d * Math.sin(dir),
            dir,
            0.128 + 0.067 * rng(),
            1.7 * rng() - 0.91,
            colour,
            0.48 + rng() * 0.68 + frac * 0.32,
          );
        }
      }
    }
  }
  if (street) {
    for (const [u, v] of [
      [17.1, -0.82],
      [29.21, -0.97],
      [57.21, -0.94],
      [60.1, -0.94],
      [62.31, -0.94],
    ]) {
      const y = world.terrain.surfaceAt(...galFrame.w(u, v));
      const w = 0.874;
      box(0x646869, u, y + 0.24, v, w, 0.514, w);
      box(0x39362b, u, y + 0.502, v, w - 0.055, 0.035, w - 0.055);
      solid(u, v, w, w, y, 0.51);
      plant(u, v, y + 0.5, 3.98 + rng() * 0.55, 0.524, u < 30 ? 0x9b9627 : 0x51673a);
    }
    return;
  }
  for (const [u, v, h, r, col] of [
    [209.3, 5.51, 4.87, 1.31, 0xb9a444],
    [215.96, 5.55, 5.46, 1.916, 0x768134],
    [219.23, 9.42, 5.83, 1.261, 0xa07b23],
    [219.18, 17.41, 4.7, 1.56, 0x637b32],
    [206.6, 20.23, 4.28, 0.97, 0x829333],
  ]) {
    plant(u, v, 1.045, h, r, col);
  }
  // Mixed evergreen ground cover and low rusty seed heads.
  for (const [l, t, w, d] of [
    [205.29, 3.69, 16.67, 4.46],
    [216.99, 8.52, 4.81, 11.86],
    [205.43, 19.71, 11.04, 0.91],
  ]) {
    box(0x544333, l + w / 2, 1.064, t + d / 2, w, 0.026, d);
    for (let j = 0; j < w * d * 3.94; j++) {
      const x = l + w * rng(),
        z = t + d * rng(),
        y = 1.092 + 0.18 * rng();
      const tone = [0x43652d, 0x737337, 0x596728, 0x52532e, 0x4f6335][j % 5];
      kit.leaves(tone, x, y, z, 0.191, 0.183, 0.21, rng() * tau);
      for (let k = 0; k < 14; k++) {
        const a = tau * rng(),
          r = 0.14 + 0.127 * rng();
        leaf(
          trees?.shrub,
          x + r * Math.cos(a),
          y + 0.08 + 0.24 * rng(),
          z + r * Math.sin(a),
          a,
          0.091,
          1.52 * rng() - 0.33,
          tone,
          0.62 + 0.64 * rng(),
        );
      }
    }
  }
}
export function galileo(scene, world, person, printed = true) {
  const atlas = printed ? signs() : null,
    regions = [];
  for (const street of [true, false]) {
    const name = street ? 'Galileo • arcades' : 'Galileo • north terrace';
    const kit = fittings(scene, world, name, galFrame, atlas);
    if (street) arcade(kit, world, person);
    else terrace(kit, person);
    const trees = printed ? leafLibrary() : null;
    garden(kit, trees, world, street);
    const region = new T.Group();
    scene.add(region);
    region.add(kit.finish());
    if (trees) {
      trees.crown.finish(region, name + ' • trees');
      if (!street) trees.shrub.finish(region, name + ' • shrubs');
    }
    regions.push(region);
  }
  return camera => {
    const [u, v] = galFrame.l(camera.position.x, camera.position.z);
    const near = camera.position.y < 65;
    regions[0].visible = near && u > -95 && u < 296 && Math.abs(v) < 110;
    regions[1].visible = near && Math.hypot(u - 210, v - 10) < 89;
  };
}
