// HENN's 1997 faculty road. The eight bays use the same local fittings as the MI galleries.
// Heights and sight lines follow the model pack. See docs/buildings/mw.md for inferred details.
import { fittings, printShop } from './fittings.js';
import { point as p } from './shapes.js';
import { night } from '../look/evening.js';
import { exhibit } from './mwExhibit.js';
import { landings, stairTower, stairs } from './mwLandings.js';

const F = 6.01,
  white = 0xecefe9,
  steel = 0x5c6e78,
  ink = 0x263e48,
  maple = 0xdeaa6e;
const centre = -272.45;

export function facultyPrint() {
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
      'readout',
      '#cccbbd',
      (c, text) => {
        text('INFORMATION', 58, 38, 51, '#263648');
        c.fillStyle = '#075792';
        for (const x of [30, 387]) {
          c.fillRect(x, 84, 83, 85);
          text('i', x + 34, 128, 62);
          c.fillStyle = '#075792';
        }
        c.fillStyle = '#faffff';
        c.fillRect(150, 84, 198, 85);
        text('START', 173, 211, 43, '#263648');
      },
    ],
    [
      'council',
      '#025f77',
      (c, text) => {
        text('0101', 18, 56, 88);
        text('Fachschaft', 21, 136, 58);
        text('Maschinenbau', 21, 201, 60);
      },
    ],
    [
      'eastExit',
      '#146048',
      (c, text) => {
        text('Ausgang', 28, 71, 79);
        text('Boltzmannstraße', 29, 173, 49);
      },
    ],
    [
      'studio',
      '#f4e3bf',
      (c, text) => {
        text('Maschinenbau', 17, 44, 49, '#162d40');
        text('Konstruktion', 18, 85, 30, '#aa492c');
        for (let j = 0; j < 5; j++) {
          c.strokeStyle = j % 2 ? '#0c4856' : '#be452a';
          c.lineWidth = 6;
          c.beginPath();
          for (let n = 0; n <= 80; n++) {
            const t = (n * Math.PI) / 40;
            const radius = n % 4 < 2 ? 52 : 42;
            c.lineTo(48 + j * 98 + radius * Math.sin(t), (j % 2 ? 216 : 164) + radius * Math.cos(t));
          }
          c.stroke();
          c.beginPath();
          c.arc(48 + j * 98, j % 2 ? 216 : 164, 12, 0, Math.PI * 2);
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
      for (let j = -2; j <= 2; j++) box(steel, u, y + 0.72, centre + j * 2.042, 0.045, 1.13, 0.038);
      for (let j = 1; j <= 7; j++)
        box(j === 7 ? ink : steel, u, y + 0.16 + j * 0.16, centre, j === 7 ? 0.059 : 0.031, 0.03, 8.29);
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
  // Library study carrels (HENN 0112_n1063). The shelf rises on small
  // cylindrical spacers, with a folded silver task light above each seat.
  const blue = 0x215784,
    chrome = 0xa2adb2;
  box(0xeedabb, x, F + 0.768, z, 3.65, 0.021, 0.81);
  box(maple, x, F + 1.016, z - 0.248, 3.64, 0.043, 0.282);
  box(0xf4e1c3, x, F + 1.041, z - 0.248, 3.62, 0.009, 0.268);
  for (const a of [x - 1.74, x, x + 1.74]) pole(chrome, p(a, F + 0.78, z - 0.24), p(a, F + 1, z - 0.24), 0.033);
  for (const d of [-1, 1]) {
    const a = x + d * 0.84,
      side = a + d * 0.482;
    for (const s of [-1, 1]) {
      box(chrome, x + d * 1.68, F + 0.365, z + s * 0.34, 0.058, 0.73, 0.058);
      box(ink, a + s * 0.193, F + 0.023, z + 0.735, 0.025, 0.03, 0.433);
      box(ink, a + s * 0.193, F + 0.22, z + 0.522, 0.025, 0.43, 0.023);
      box(ink, a + s * 0.193, F + 0.618, z + 0.979, 0.025, 0.36, 0.023);
    }
    box(blue, a, F + 0.438, z + 0.726, 0.471, 0.045, 0.501);
    box(blue, a, F + 0.78, z + 0.986, 0.476, 0.23, 0.035);
    pole(chrome, p(side, F + 1.045, z - 0.213), p(side, F + 1.414, z - 0.213), 0.019);
    pole(chrome, p(side, F + 1.414, z - 0.213), p(side, F + 1.414, z + 0.116), 0.019);
    box(chrome, side - d * 0.212, F + 1.417, z + 0.118, 0.502, 0.068, 0.117);
    k.lamp(0xffedc4, side - d * 0.212, F + 1.376, z + 0.118, 0.46, 0.018, 0.094);
    if ((i + d + 2) % 3) {
      box(0xd0d5ce, a, F + 0.79, z + 0.121, 0.43, 0.024, 0.293);
      box(ink, a, F + 0.926, z - 0.031, 0.43, 0.29, 0.026);
      k.lamp(0x73949e, a, F + 0.926, z - 0.013, 0.398, 0.253, 0.013);
    } else {
      box(0x994330, a, F + 0.798, z + 0.12, 0.531, 0.031, 0.309, 0.09);
      for (const s of [-1, 1]) box(0xfff4e3, a + s * 0.126, F + 0.823, z + 0.12 - 0.011 * s, 0.248, 0.025, 0.292, 0.09);
    }
    for (let b = 0; b < (i + d + 3) % 4; b++) {
      const by = F + 1.071 + 0.052 * b;
      box([0x4f706b, 0xb24528, 0x253d55][b], a, by, z - 0.24, 0.277, 0.051, 0.215, b * 0.13);
      box(0xffedcd, a, by, z - 0.233, 0.27, 0.036, 0.209, b * 0.13);
    }
    pole(d === 1 ? 0xab5432 : white, p(a + 0.33, F + 0.78, z + 0.115), p(a + 0.33, F + 0.92, z + 0.115), 0.053);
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

// The long ledge seats at the white atrium wall in HENN 0112_n1068.
function bench(k, x, person, i) {
  const { box, solid, shadow } = k,
    z = -268.54;
  for (let j = -2; j <= 2; j++) {
    box(maple, x, F + 0.432, z + 0.112 * j, 4.29, 0.066, 0.1);
    box(0xb67848, x, F + 0.652 + 0.104 * j, z + 0.289, 4.29, 0.091, 0.052);
  }
  for (const d of [-1, 0, 1]) {
    box(steel, x + d * 1.82, F + 0.208, z, 0.096, 0.406, 0.437);
    box(steel, x + d * 1.82, F + 0.58, z + 0.328, 0.064, 0.649, 0.047);
  }
  shadow(x, F, z, 6, 1.79);
  solid(x, z, 4.29, 0.68, F, 0.89);
  person?.(k, i % 7, x + 0.944, F, z, Math.PI / 2, 0.96);
  if (i % 3 === 0) person?.(k, (i + 2) % 7, x + 0.119, F, z, Math.PI / 2, 0.96);
}

// The last 15 m of the south gallery stop at the drum. Keep the two
// returns independent of the regular module, especially at ground level.
function returns(k) {
  const { box, lamp, sign } = k;
  for (const [x, z, width, rot] of [
    [194.5, -270.83, 15, Math.PI],
    [186.86, -268.49, 4.65, -Math.PI / 2],
  ]) {
    const d = Math.sin(rot),
      c = Math.cos(rot);
    const panel = (color, along, depth, y, w, h, t) =>
      box(color, x + along * c + d * depth, y, z - along * d + c * depth, w, h, t, rot);
    // White box overhanging a blue-grey base. Breaks on the reveal match
    // the horizontal cladding seams visible behind the green frame in view 7.
    panel(0xcdcec6, 0, 0, 15.74, width, 11.46, 0.045);
    for (let j = 0; j < 10; j++) panel(white, 0, 0.103, 10.588 + j * 1.142, width, 1.126, 0.173);
    for (let n = 1; n < width / 4; n++) panel(0xc8cdcd, -width / 2 + n * 4, 0.198, 15.73, 0.017, 11.42, 0.019);
    panel(0xacc0ca, 0, 0, F + 1.98, width, 3.96, 0.05);
    panel(steel, 0, 0.033, F + 0.08, width, 0.16, 0.04);
    panel(steel, 0, 0.043, 9.91, width, 0.2, 0.194);
  }
  // Cover the corner between perpendicular reveals.
  box(0xacc0ca, 186.93, F + 1.98, -270.83, 0.162, 3.96, 0.052);
  box(white, 186.93, 15.73, -270.93, 0.242, 11.45, 0.24);
  // Readable through the glass. The open centre remains free of extra posts.
  for (let j = 0; j < 6; j++) box(steel, 202 - 0.2 - j * 0.322, F + 0.017, -275.55, 0.048, 0.009, 1.785);
  box(0x454947, 201, F + 0.009, -275.55, 1.942, 0.014, 1.819);
  box(ink, 201.905, 8.86, -275.55, 0.108, 0.781, 1.594);
  sign('eastExit', 201.845, 8.86, -275.55, 1.554, 0.744, -Math.PI / 2);
  lamp(0xffedce, 201.88, 8.436, -275.55, 0.112, 0.053, 1.741);
  // Technical display against the closed end, clear of the teaching-room door.
  exhibit(k, 194.5, -271.47);
}

const crossings = [165, 110, 55, 0];
function gallery(k, i, x, d) {
  const { box, lamp, sign, solid, shadow } = k;
  const start = i === 7 ? -36.9 : x - 15,
    end = i === 0 && d === -1 ? 187 : x + 15,
    middle = (start + end) / 2,
    len = end - start,
    z = d === 1 ? -278.7 : -266.2,
    fence = z + d * 2.062;
  // Daylight band beneath the roof, with mullions on the room side.
  lamp(night > 0.5 ? 0x283f52 : 0xb9cbd2, middle, 23.016, z + d * 0.076, len, 2.587, 0.073);
  box(white, middle, 21.64, z + d * 0.153, len, 0.264, 0.223);
  for (let j = start; j < end - 0.01; j += 2.5) box(white, j, 23.086, z + d * 0.181, 0.08, 2.74, 0.14);
  for (const y of landings) {
    // At upper levels bridges and stairs actually meet the gallery,
    // instead of running into a solid railing.
    const gaps = [];
    if (y < 18) for (const a of crossings) gaps.push([a - 1.07, a + 1.07]);
    if (d === 1) for (const [a] of stairs) gaps.push([a - 1.41, a]);
    gaps.sort(([a], [b]) => a - b);
    const fenceLine = (a, b) => {
      if (b <= a) return;
      const n = Math.ceil((b - a) / 2.11);
      for (let m = 0; m <= n; m++) box(steel, a + ((b - a) * m) / n, y + 0.517, fence, 0.046, 1.045, 0.042);
      for (let j = 1; j <= 6; j++)
        box(j === 6 ? ink : steel, (a + b) / 2, y + j * 0.172, fence, b - a, j === 6 ? 0.048 : 0.021, 0.043);
    };
    let cursor = start;
    for (const [a, b] of gaps) {
      if (a >= end || b <= start) continue;
      fenceLine(cursor, a);
      cursor = b;
    }
    fenceLine(cursor, end);
    box(white, middle, y - 0.15, fence + 0.049 * d, len, 0.344, 0.058);
    box(0xacb8bd, middle, y - 0.33, fence + 0.04 * d, len, 0.048, 0.084);
  }
  for (let j = -2; j <= 2; j++) {
    const a = x + j * 6;
    if (a - 2.58 < start || a + 2.58 > end) continue;
    const depth = z + d * 0.14;
    const doorway = a === 169 && d === -1;
    for (let l = 0; l < 4; l++) {
      const y = l ? landings[l - 1] : F;
      const col = [0x6e8791, 0x879eaa, 0x405f70, 0x89a1a4][(i + j + l + 2) % 4];
      box(col, a, y + 1.718, depth, 5.13, 2.915, 0.112);
      for (let m = -2; m <= 2; m++) box(white, a + m * 1.275, y + 1.74, depth + d * 0.066, 0.078, 3, 0.064);
      box(white, a, y + 2.59, depth + d * 0.067, 5.18, 0.088, 0.08);
      box(white, a, y + 0.24, depth + d * 0.066, 5.18, 0.12, 0.08);
      // Illuminated transom and vertical blinds in alternate rooms.
      if ((j + i + l) % 3 === 0) {
        lamp(0xf0dfbb, a + 1.275, y + 2.89, depth + d * 0.06, 2.45, 0.498, 0.018);
        for (let b = 0; b < 6; b++)
          box(0xc4cccc, a + 1.38 + b * 0.201, y + 1.41, depth + d * 0.084, 0.144, 2.168, 0.021);
      }
      if (l === 0) {
        box(steel, a - 1.91, y + 1.34, depth + d * 0.125, 1.19, 2.48, 0.06);
        box(white, a - 1.49, y + 1.12, depth + d * 0.177, 0.058, 0.49, 0.091);
        if (doorway) {
          box(ink, a - 1.5, y + 2.9, depth - 0.212, 1.91, 0.91, 0.193);
          sign('council', a - 1.5, y + 2.9, depth - 0.314, 1.847, 0.869, Math.PI);
        }
      }
    }
    const u = a + 2.88;
    box(white, u, 13.99, z + d * 1.71, 0.31, 16, 0.33);
    solid(u, z + d * 1.71, 0.31, 0.33, F, 15);
    shadow(u, F, z + d * 1.71, 1.1, 1.12);
    lamp(0xfff0ce, a, 9.86, z + d * 1.14, 3.64, 0.071, 0.165);
    if (j === 0 || doorway) {
      box(ink, a + 0.4, 7.63, z + d * 0.293, 2.921, 1.45, 0.062);
      sign((i + d) % 2 ? 'pin' : 'studio', a + 0.4, 7.63, z + d * 0.33, 2.85, 1.38, d === 1 ? 0 : Math.PI);
    }
  }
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

export function faculty(scene, world, person, atlas = facultyPrint()) {
  const bays = [];
  for (let i = 0; i < 8; i++) {
    const x = 187 - 30 * i;
    const k = fittings(scene, world, 'MW • Faculty Street ' + (i + 1), null, atlas);
    const { box, pole, lamp } = k;
    for (const d of [-1, 1]) gallery(k, i, x, d);
    for (const flight of stairs) if (Math.abs(flight[0] - x) < 15) stairTower(k, flight);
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
    else if (!i) {
      returns(k);
      box(0x535655, 193.5, F + 0.005, -275.55, 17, 0.008, 0.075);
      box(0x535655, 180, F + 0.005, -274, Math.hypot(10, 3.1), 0.008, 0.075, Math.atan2(3.1, 10));
      box(0x535655, 173.5, F + 0.005, centre, 3, 0.008, 0.075);
    } else box(0x535655, x, F + 0.005, centre, 30, 0.008, 0.075);
    frame(k, i === 7 ? x + 3 : x - 3, i ? centre : -274.75, i % 3 === 2 ? 0x126550 : 0xd1262c);
    if (i % 2 === 1) bridges(k, 165 - (i - 1) * 27.5);
    if (i % 2 === 0) bench(k, x - 9, person, i);
    if (i > 0 && i < 7)
      person?.(k, 7 + (i % 5), x + 1.345, landings[i % 2], -277.24, i % 2 ? Math.PI - 0.26 : -0.13, 0.98);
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
