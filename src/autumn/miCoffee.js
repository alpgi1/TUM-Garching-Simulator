// The walk-up coffee counter is east of wing 8. The glazed FMI Bistro farther
// west is a separate room. All positions are in the south wing frame.
import * as T from 'three/webgpu';
import { FLOOR as F } from '../world/magistrale.js';
import { point as p, random } from './shapes.js';

const black = 0x202327,
  steel = 0x68727a,
  nickel = 0xb6baba,
  milk = 0xfff3db,
  oak = 0xd99955;
const front = Math.PI,
  espresso = 0x3e2417;
const glass = new T.MeshStandardNodeMaterial({ transparent: true, opacity: 0.145, roughness: 0.19, depthWrite: false });

// These are original drawings. The menu categories and the takeaway artwork
// retain the visual hierarchy of the reference without transcribing prices.
function menu(c, t) {
  const cream = '#fff8e6',
    wheat = '#e8ca9e',
    rand = random(829);
  for (let i = 0; i < 3000; i++) {
    c.fillStyle = i % 2 ? '#fff5ce10' : '#15090120';
    c.fillRect(rand() * 500, rand() * 244, rand() * 2.9, 0.7);
  }
  for (const [x, heading, rows] of [
    [14, 'KAFFEE', ['Espresso', 'Doppio', 'Americano', 'Cappuccino', 'Caffè Latte', 'Milchkaffee']],
    [311, 'AUS DER BAR', ['Flat White', 'Latte Macchiato', 'Chai Latte', 'Schokolade', 'Tee', 'Eiskaffee']],
  ]) {
    t(heading, x, 24, 17, cream, 700);
    c.fillStyle = wheat;
    c.fillRect(x, 42, 174, 1);
    rows.forEach((s, i) => {
      const y = 63 + 30 * i;
      t(s, x, y, 15, cream, 500);
      // A tiny line drawing of the appropriate cup beside each drink.
      const h = i < 2 && x < 50 ? 6 : 11;
      c.strokeStyle = wheat;
      c.lineWidth = 1.2;
      c.strokeRect(x + 151, y + 5 - h, 13, h);
      c.beginPath();
      c.arc(x + 164, y + 3 - h * 0.52, 3, -Math.PI / 2, Math.PI / 2);
      c.stroke();
      c.fillRect(x + 147, y + 8, 22, 1);
    });
  }
  c.fillStyle = cream;
  c.fillRect(201, 15, 96, 129);
  c.fillStyle = '#252427';
  c.beginPath();
  c.arc(249, 72, 25, 0, Math.PI);
  c.fill();
  c.strokeStyle = '#252427';
  c.lineWidth = 4;
  c.beginPath();
  c.arc(274, 81, 8, -Math.PI / 2, Math.PI / 2);
  c.stroke();
  for (let i = 0; i < 3; i++) {
    const x = 238 + i * 11;
    c.beginPath();
    c.moveTo(x, 65);
    c.bezierCurveTo(x - 9, 51, x + 8, 44, x, 35);
    c.stroke();
  }
  c.fillRect(218, 100, 62, 3);
  t('ESPRESSO', 214, 121, 13, '#242226', 700);
  for (let i = 0; i < 3; i++) {
    c.save();
    c.translate(220 + i * 28, 183 + (i % 2) * 18);
    c.rotate(-0.8 + i * 1.1);
    c.strokeStyle = cream;
    c.lineWidth = 1.6;
    c.beginPath();
    c.ellipse(0, 0, 10, 16, 0, 0, 2 * Math.PI);
    c.moveTo(0, -16);
    c.bezierCurveTo(10, -6, -10, 7, 0, 16);
    c.stroke();
    c.restore();
  }
}

function specials(c, t) {
  c.fillStyle = '#cc3743';
  c.fillRect(0, 0, 226, 244);
  c.fillStyle = '#ffae55';
  c.beginPath();
  c.arc(104, 131, 84, 0, 2 * Math.PI);
  c.fill();
  c.save();
  c.translate(105, 119);
  c.rotate(-0.23);
  c.fillStyle = '#9ae3c1';
  c.fillRect(5, -105, 10, 85);
  c.fillStyle = '#ffe2ad';
  c.beginPath();
  c.moveTo(-44, -43);
  c.lineTo(44, -43);
  c.lineTo(32, 74);
  c.lineTo(-32, 74);
  c.fill();
  c.fillStyle = '#8c4532';
  c.fillRect(-32, -32, 64, 68);
  c.fillStyle = '#fbede0';
  for (let i = 0; i < 3; i++) c.fillRect(-27 + 20 * i, -29 + (i % 2) * 19, 16, 15);
  c.fillRect(-49, -45, 98, 9);
  c.restore();
  t('KAFFEEPAUSE', 248, 47, 26, '#c7e9d8');
  t('Eiskaffee', 247, 98, 43, '#fff2d6');
  t('Espresso', 251, 162, 20);
  t('Vanilleeis', 251, 194, 20);
  for (let i = 0; i < 8; i++) {
    c.fillStyle = '#fad59c';
    c.fillRect(252 + i * 25, 131, 17, 3);
  }
}

export const coffeePrints = [
  ['espressoMenu', '#252326', menu],
  ['espressoSpecials', '#16484b', specials],
];

function wingEight({ box, sign, solid, lamp, shadow }) {
  // Wall steps back behind the serving bay. Its return covers the previous
  // repeating doors and glazing beneath the first-floor gallery.
  box(0xe9ebe6, 22.95, F + 2.1, 6.83, 9.9, 4.2, 0.69);
  solid(22.95, 6.83, 9.9, 0.69, F, 4.2);
  box(steel, 22.95, F + 0.056, 6.47, 9.9, 0.112, 0.036);
  for (const [x, w] of [
    [24.6, 1.58],
    [26.88, 0.97],
  ]) {
    box(steel, x, F + 1.12, 6.454, w + 0.105, 2.24, 0.088);
    const count = x === 24.6 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const u = x + ((i - 0.5 * (count - 1)) * w) / count;
      box(0xcedade, u, F + 1.1, 6.416, w / count - 0.015, 2.2, 0.045);
      box(0x344351, u + (w / count) * 0.5 - 0.093, F + 1.045, 6.379, 0.041, 0.203, 0.043);
      box(nickel, u + (w / count) * 0.5 - 0.143, F + 1.09, 6.347, 0.157, 0.028, 0.034);
    }
    box(steel, x + w / 2 + 0.24, F + 1.61, 6.466, 0.232, 0.124, 0.048);
    box(milk, x + w / 2 + 0.24, F + 1.61, 6.435, 0.183, 0.081, 0.017);
  }
  box(0x0b4375, 24.6, F + 3.173, 6.446, 1.68, 1.861, 0.105);
  sign('bay8', 24.6, F + 3.18, 6.389, 0.71, 0.414, front);
  box(0x185144, 24.6, F + 2.482, 6.366, 0.421, 0.189, 0.164);
  sign('exit', 24.6, F + 2.483, 6.277, 0.383, 0.172, front);
  // Wall-mounted split menu screen and a pair of white recycling cabinets.
  box(black, 26.42, F + 3.32, 6.351, 1.461, 0.787, 0.124);
  sign('espressoSpecials', 26.42, F + 3.32, 6.281, 1.395, 0.723, front);
  for (const [i, tint] of [0xe8a737, 0x538ab7].entries()) {
    const x = 25.73 + i * 0.392,
      tilt = new T.Quaternion().setFromAxisAngle(p(1, 0, 0), -0.66);
    box(0xdee3e1, x, F + 0.54, 6.186, 0.376, 0.924, 0.496);
    box(steel, x, F + 0.056, 6.186, 0.328, 0.112, 0.449);
    box(0xcfd4d5, x, F + 1.078, 6.3, 0.376, 0.19, 0.25);
    box(0xeff1eb, x, F + 1.071, 6.062, 0.376, 0.041, 0.327, tilt);
    box(tint, x, F + 1.086, 6.049, 0.276, 0.014, 0.235, tilt);
  }
  solid(25.926, 6.186, 0.778, 0.51, F, 1.18);
  shadow(25.926, F, 6.186, 1.38, 1.24);
  // Shallow, warm-lit shelving behind the shopfront next to the doorway.
  box(0x32424b, 20.572, F + 1.91, 6.413, 4.657, 3.82, 0.122);
  const rng = random(838);
  for (let i = 0; i < 4; i++) {
    const u = 18.891 + i * 1.112;
    box(0xc5ac84, u, F + 1.883, 6.347, 1.052, 3.658, 0.02);
    box(0x32424b, u + 0.555, F + 1.878, 6.205, 0.067, 3.756, 0.303);
    for (const y of [0.508, 1.037, 1.566, 2.095, 3.12]) {
      box(0x414044, u, F + y, 6.23, 1.055, 0.046, 0.258);
      lamp(0xffe6af, u, F + y - 0.032, 6.157, 1.032, 0.018, 0.048);
      if (i === 3 || y > 1.6) continue;
      for (let j = 0; j < 5; j++) {
        if (rng() < 0.135) continue;
        const x = u + (j - 2) * 0.193,
          h = 0.17 + 0.216 * rng();
        box([0xab5532, 0xceab75, 0x446156, 0x6a483d][(i + j) % 4], x, F + y + 0.025 + h / 2, 6.242, 0.16, h, 0.154);
        box(milk, x, F + y + 0.029 + h * 0.525, 6.16, 0.114, h * 0.423, 0.013);
      }
    }
    box(0x8eb5bb, u, F + 1.875, 6.089, 1.05, 3.687, 0.018, 0, glass);
  }
  box(0x32424b, 18.336, F + 1.878, 6.205, 0.067, 3.756, 0.303);
  box(steel, 22.586, F + 1.08, 6.035, 0.046, 0.68, 0.106);
  solid(20.572, 6.276, 4.657, 0.426, F, 3.82);
}

function ficus({ box, pole, leaves, shadow, solid }) {
  const u = 33.326,
    v = 4.225,
    rng = random(840);
  shadow(u, F, v, 1.62, 1.53);
  solid(u, v, 0.62, 0.62, F, 1.96);
  for (const [h, w, color] of [
    [0.06, 0.53, black],
    [0.104, 0.562, 0x984630],
    [0.146, 0.588, 0xc96d52],
    [0.348, 0.66, 0xe68c69],
  ]) {
    box(color, u, F + h, v, w, h === 0.146 ? 0.176 : 0.061, w);
  }
  box(0xc96d52, u, F + 0.257, v, 0.615, 0.169, 0.615);
  box(espresso, u, F + 0.38, v, 0.581, 0.015, 0.581);
  for (let i = 0; i < 6; i++) {
    const base = p(u, F + 0.32, v),
      branch = p(u + 0.13 * (rng() - 0.5), F + 0.91 + rng() * 0.48, v + 0.13 * (rng() - 0.5));
    pole(0x664332, base, branch, 0.022);
    for (let j = 0; j < 4; j++) {
      const a = i * 2.39 + j * 0.68,
        r = 0.17 + rng() * 0.405;
      const tip = p(u + Math.cos(a) * r, F + 1.21 + j * 0.235 + rng() * 0.145, v + Math.sin(a) * r);
      pole(0x63533c, branch, tip, 0.008);
      for (let m = 0; m < 10; m++) {
        const d = a + m * 0.65,
          col = [0x304628, 0x587238, 0x739449, 0x425931, 0x98b355][Math.floor(rng() * 5)];
        leaves(
          col,
          tip.x + Math.cos(d) * 0.132,
          tip.y + 0.217 * rng() - 0.1,
          tip.z + Math.sin(d) * 0.132,
          0.089,
          0.147,
          0.05,
          new T.Quaternion().setFromEuler(new T.Euler(0.58, -d, 1.3 * rng() - 0.65)),
        );
      }
    }
  }
}

function joinery({ box, sign, pole, solid, shadow, lamp }) {
  // Perimeter return, deep charcoal frame and oak counter with cross-braced panels.
  box(0xe6e1d4, 30.95, F + 2.08, 7.128, 6.1, 4.16, 0.107);
  box(0xe6e1d4, 33.625, F + 2.08, 5.935, 0.75, 4.16, 2.381);
  solid(33.625, 5.935, 0.75, 2.381, F, 4.16);
  box(0xf1eddf, 30.58, F + 3.85, 5.92, 5.89, 0.534, 2.59);
  box(0xf0f0eb, 30.58, F + 3.45, 4.729, 5.89, 0.508, 0.26);
  for (let i = 0; i < 3; i++) {
    const u = 28.619 + 1.92 * i;
    box(0xb9b7ab, u, F + 3.534, 5.795, 1.611, 0.09, 0.187);
    lamp(0xfff2d5, u, F + 3.481, 5.795, 1.564, 0.035, 0.119);
  }
  box(black, 29.925, F + 0.526, 5.233, 5.203, 1.001, 0.749);
  solid(29.925, 5.93, 5.22, 2.312, F, 1.067);
  shadow(29.925, F, 5.147, 6.99, 1.973);
  for (let i = 0; i < 4; i++) {
    const u = 28.03 + i * 1.271;
    box(i % 2 ? 0x686967 : 0x797671, u, F + 0.528, 4.853, 1.224, 0.848, 0.049);
    for (const s of [-1, 1]) pole(0x222833, p(u - 0.61, F + 0.53 + s * 0.427, 4.806), p(u + 0.61, F + 0.53 - s * 0.427, 4.806), 0.017);
    box(steel, u, F + 0.529, 4.795, 0.069, 0.069, 0.023);
  }
  box(oak, 29.925, F + 1.028, 5.189, 5.313, 0.087, 0.838);
  box(0xe9b976, 29.925, F + 1.061, 4.768, 5.308, 0.017, 0.007);
  box(steel, 29.987, F + 0.51, 6.862, 5.021, 1.02, 0.446);
  box(nickel, 29.987, F + 1.041, 6.835, 5.075, 0.064, 0.48);
  box(0x55585a, 32.87, F + 0.579, 5.91, 0.775, 1.158, 2.295);
  solid(32.886, 5.911, 0.743, 2.3, F, 1.162);
  box(0x40464b, 33.18, F + 1.815, 5.817, 0.181, 1.317, 1.929);
  box(steel, 33.144, F + 1.839, 4.885, 0.262, 1.362, 0.067);
  box(0x525755, 33.14, F + 2.55, 5.82, 0.249, 0.06, 1.945);
  // A three-piece menu, with two angled wings partly enclosing the back bar.
  box(black, 30.794, F + 2.054, 6.553, 3.695, 1.786, 0.085);
  sign('espressoMenu', 30.794, F + 2.054, 6.506, 3.609, 1.73, front);
  for (const s of [-1, 1]) {
    const a = s * 0.713,
      x = 30.794 + s * 2.099;
    box(black, x, F + 2.054, 6.33, 0.69, 1.786, 0.086, a);
    for (let i = 0; i < 9; i++) {
      const hue = i === 0 ? 0xf9dfaa : 0x817e75;
      const w = i === 0 ? 0.37 : 0.261 - 0.032 * (i % 3);
      box(hue, x - 0.075 * s, F + 2.676 - 0.147 * i, 6.318, w, 0.024, 0.021, a);
    }
  }
  // Slim waste bin against the counter end with a bright blue opening.
  const x = 32.29,
    z = 4.542;
  box(black, x, F + 0.438, z, 0.36, 0.83, 0.337);
  box(0x0081bc, x, F + 0.793, z, 0.379, 0.189, 0.365);
  box(black, x, F + 0.789, z - 0.176, 0.27, 0.078, 0.038);
  box(steel, x, F + 0.901, z, 0.39, 0.042, 0.38);
  box(0x0b1c2a, x, F + 0.925, z, 0.285, 0.012, 0.191);
  solid(x, z, 0.39, 0.389, F, 0.93);
  shadow(x, F, z, 0.82, 0.87);
}

function counter(k) {
  const { box, pole, shadow, lamp } = k;
  const drum = (col, x, y, z, h, r) => pole(col, p(x, F + y, z), p(x, F + y + h, z), r);
  // Twin grinders and a raised espresso machine. Porcelain stacks sit on a drying rack.
  const base = 1.073;
  box(black, 31.056, F + 1.293, 5.109, 1.13, 0.442, 0.492);
  box(steel, 31.056, F + 1.497, 5.109, 1.132, 0.042, 0.53);
  box(0x851f1e, 31.056, F + 1.391, 4.848, 1.012, 0.024, 0.042);
  for (const s of [-1, 1]) {
    box(nickel, 31.056 + s * 0.534, F + 1.321, 4.85, 0.024, 0.33, 0.041);
    pole(nickel, p(30.53, F + 1.572, 5.109 + s * 0.19), p(31.58, F + 1.572, 5.109 + s * 0.19), 0.013);
    for (const x of [30.59, 31.52]) drum(nickel, x, 1.519, 5.109 + s * 0.19, 0.053, 0.013);
    const x = 31.814 + (s + 1) * 0.142;
    drum(steel, x, base, 5.289, 0.342, 0.114);
    drum(nickel, x, base + 0.3, 5.289, 0.129, 0.135);
    drum(espresso, x, base + 0.43, 5.289, 0.213, 0.109);
    drum(black, x, base + 0.64, 5.289, 0.036, 0.128);
    pole(nickel, p(x - 0.07, F + 1.43, 5.185), p(x - 0.075, F + 1.263, 5.111), 0.023);
  }
  for (let i = 0; i < 6; i++) {
    const x = 30.697 + i * 0.141;
    for (let j = 0; j < 2 + ((i * 3) % 4); j++) {
      const y = 1.518 + j * 0.051;
      const col = [milk, 0xdae4dc, 0x8e9ba3][i % 3];
      drum(col, x, y, 5.127, 0.075, 0.05);
      drum(nickel, x, y + 0.002, 5.127, 0.01, 0.054);
      drum(col, x + 0.061, y + 0.015, 5.127, 0.036, 0.014);
    }
  }
  // Two cream and red cups at the pickup point.
  for (const [x, z, col] of [
    [31.693, 4.852, 0xcf3526],
    [31.906, 4.861, milk],
  ]) {
    drum(col, x, base, z, 0.086, 0.047);
    drum(col, x, base + 0.069, z, 0.079, 0.053);
    drum(0xede6d7, x, base + 0.142, z, 0.021, 0.058);
    drum(black, x, base + 0.164, z, 0.002, 0.025);
    shadow(x, F + base, z, 0.247, 0.257);
  }
  // Pastry display and point of sale.
  box(steel, 29.423, F + 1.101, 5.209, 1.256, 0.055, 0.601);
  box(0xb2d4d7, 29.423, F + 1.316, 4.912, 1.243, 0.422, 0.011, 0, glass);
  box(0xb2d4d7, 29.423, F + 1.517, 5.197, 1.243, 0.017, 0.579, 0, glass);
  for (const s of [-1, 1]) {
    const x = 29.423 + s * 0.608;
    box(0xafcdd2, x, F + 1.316, 5.197, 0.012, 0.406, 0.573, 0, glass);
    box(nickel, x, F + 1.316, 4.915, 0.026, 0.441, 0.024);
  }
  box(steel, 29.423, F + 1.534, 4.918, 1.264, 0.055, 0.053);
  lamp(0xffe5ab, 29.423, F + 1.501, 4.953, 1.224, 0.013, 0.047);
  for (let i = 0; i < 6; i++) {
    const u = 28.982 + (i % 3) * 0.417,
      v = 5.057 + Math.floor(i / 3) * 0.25;
    for (let d = -2; d <= 2; d++) {
      const j = Math.abs(d);
      drum(j === 1 ? 0xc47733 : 0xd99249, u + d * 0.046, 1.131, v - 0.019 * d * d, 0.081 - 0.014 * j, 0.066 - 0.013 * j);
    }
  }
  box(black, 27.975, F + 1.081, 5.245, 0.31, 0.017, 0.24);
  box(steel, 27.975, F + 1.237, 5.245, 0.05, 0.303, 0.063);
  box(black, 27.975, F + 1.397, 5.245, 0.423, 0.271, 0.063, -0.11);
  box(0x526061, 27.975, F + 1.421, 5.206, 0.154, 0.034, 0.027, -0.11);
  box(black, 28.28, F + 1.112, 5.017, 0.108, 0.073, 0.193, 0.18);
  lamp(0x7abcd4, 28.28, F + 1.153, 5.017, 0.083, 0.01, 0.086, 0.18);
}

export function coffee(k, person) {
  wingEight(k);
  joinery(k);
  counter(k);
  ficus(k);
  // Two staff and a short, staggered queue. Keep the through aisle clear
  // and leave both pickup cups reachable from the front.
  if (!person) return;
  for (const [id, u, v, turn, scale] of [
    [8, 30.526, 5.986, 1.16, 1.04],
    [10, 28.248, 5.999, 1.716, 0.981],
    [7, 29.768, 4.217, -1.778, 0.959],
    [10, 28.128, 4.189, -1.41, 0.94],
    [9, 27.246, 3.823, -0.798, 1.005],
    [8, 26.437, 3.453, -0.261, 0.94],
    [7, 25.506, 3.218, -0.389, 0.977],
  ]) {
    person(k, id, u, F, v, turn, scale);
    if (v < 4.75) k.solid(u, v, 0.39, 0.39, F, 1.69 * scale);
  }
}
