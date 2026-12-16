// The pole serves the passenger footway, not the vehicle stop point.
// Stop-area geometry, MVV feed version and historical plaque: photo-audit.md.
import { point as p } from './shapes.js';

const a = (8.4 * Math.PI) / 180;
export const departureBays = [
  {
    n: 1,
    x: 231.35,
    z: -177,
    routes: [
      ['690', 'Neufahrn / Eching'],
      ['X660', 'Freising'],
    ],
  },
  // Existing H post in tools/models/forecourt.mjs. Use its plate, not a second pole.
  {
    n: 2,
    x: 232.4 + 3 * Math.sin(a) + 0.6 * Math.cos(a),
    z: -196 - 3 * Math.cos(a) + 0.6 * Math.sin(a),
    routes: [['292', 'Oberschleißheim']],
  },
  {
    n: 3,
    x: 226.95,
    z: -149,
    routes: [
      ['230', 'Haar'],
      ['X201', 'Dachau Bahnhof'],
      ['X205', 'Arabellapark Nord'],
    ],
  },
];

export const guides = [
  ['A', 263.07, -266.26, Math.PI],
  ['B', 258.22, -183.36, 0],
  ['B', 274.02, -174.7, -Math.PI / 2],
  ['C', 219.83, -74.38, 0],
];

function bayPrint({ n, routes }) {
  return [
    'bay' + n,
    '#fbfbf4',
    (c, t) => {
      c.scale(1, n === 2 ? 0.32 : 0.27);
      const green = '#087053';
      const y = n === 2 ? 20 : 292;
      if (n !== 2) {
        c.beginPath();
        c.arc(250, 142, 113, 0, Math.PI * 2);
        c.fillStyle = '#ffda40';
        c.fill();
        c.lineWidth = 16;
        c.strokeStyle = green;
        c.stroke();
        t('H', 179, 151, 192, green);
      }
      t('Garching,', 17, y + 57, 69, green);
      t('Forschungszentrum', 17, y + 132, 52, green);
      c.fillStyle = green;
      c.fillRect(400, y, 91, 92);
      t(String(n), 427, y + 55, 74);
      const h = (244 / (n === 2 ? 0.32 : 0.27) - y - 185) / routes.length;
      routes.forEach(([line, to], i) => {
        const mid = y + 185 + (i + 0.5) * h;
        c.fillStyle = '#135199';
        c.fillRect(0, mid - h / 2, 500, h - 4);
        if (n === 2) {
          t(line, 72, mid - 40, 202);
          t(to, 24, mid + 143, 52);
        } else {
          t(line, 12, mid + 4, 62);
          t(to, 182, mid + 2, 37);
        }
      });
    },
  ];
}

export function terminalPrints() {
  return [
    ...departureBays.map(bayPrint),
    // A small original timeline in place of the archive photographs.
    [
      'history11',
      '#fffef7',
      (c, t) => {
        c.scale(1, 0.732);
        c.fillStyle = '#ca1033';
        c.fillRect(0, 0, 500, 40);
        t('Spuren der Garchinger Geschichte', 14, 22, 22);
        t('11', 444, 22, 30);
        t('HOCHSCHUL- UND', 15, 85, 36, '#222', 400);
        t('FORSCHUNGSZENTRUM', 15, 128, 36, '#222', 400);
        c.fillStyle = '#007164';
        c.fillRect(0, 164, 500, 174);
        for (const [i, [date, label]] of [
          ['1957', 'Forschungsreaktor'],
          ['1997', 'Hochschulstadt'],
          ['2006', 'U-Bahn-Linie 6'],
        ].entries()) {
          t(date, 13, 195 + 51 * i, 37);
          t(label, 137, 195 + 51 * i, 31, '#eef5ef', 400);
        }
      },
    ],
    [
      'guideU6',
      '#f0f3f0',
      (c, t) => {
        const navy = '#0a437b';
        t('Campus Garching', 16, 38, 44, navy);
        t('U6', 413, 38, 40, navy);
        c.fillStyle = navy;
        c.fillRect(0, 126, 500, 12);
        for (const [i, s] of ['Garching-', 'Garching', 'Garching-'].entries()) {
          const x = 75 + i * 175;
          c.fillStyle = '#f9fcff';
          c.beginPath();
          c.arc(x, 132, 14, 0, Math.PI * 2);
          c.fill();
          c.strokeStyle = navy;
          c.lineWidth = 6;
          c.stroke();
          t(s, x - 48, 178, 21, navy);
        }
        t('Forschungszentrum', 9, 210, 16, navy);
        t('Hochbrück', 374, 210, 21, navy);
      },
    ],
    [
      'snack',
      '#244044',
      (_, t) => {
        t('SmartFoodie', 22, 123, 83);
      },
    ],
  ];
}

function post(kit, x, y, z, h) {
  kit.pole(0x858f91, p(x, y - 0.09, z), p(x, y + h, z), 0.041);
  kit.box(0x586165, x, y + 0.046, z, 0.19, 0.092, 0.19);
  kit.shadow(x, y, z, 0.7, 0.69);
}

export function stopPlate(kit, terrain, { n, x, z }, turn = -Math.PI / 2 - a) {
  if (n === 2) {
    for (const d of [-1, 1]) kit.sign('bay2', x + d * 0.044, 6.5, z, 0.48, 0.73, (d * Math.PI) / 2);
    return;
  }
  const y = terrain.surfaceAt(x, z);
  post(kit, x, y, z, 2.64);
  kit.solid(x, z, 0.13, 0.13, y, 2.64);
  kit.box(0x007254, x, y + 2.1, z, 0.648, 1.14, 0.097, turn);
  for (const d of [-1, 1])
    kit.sign(
      'bay' + n,
      x + d * Math.sin(turn) * 0.052,
      y + 2.1,
      z + d * Math.cos(turn) * 0.052,
      0.602,
      1.095,
      d === 1 ? turn : turn + Math.PI,
    );
}

export function directory(kit, terrain, x, z, turn, archive = false) {
  const y = terrain.surfaceAt(x, z),
    w = archive ? 0.6 : 1.28,
    h = archive ? 0.4 : 0.625;
  const sn = Math.sin(turn),
    cs = Math.cos(turn);
  for (const d of [-1, 1]) post(kit, x + d * 0.38 * w * cs, y, z - d * 0.38 * w * sn, 1.52);
  kit.box(0x4c6165, x, y + 1.48, z, w + 0.042, h + 0.042, 0.11, turn);
  kit.solid(x, z, w + 0.042, 0.12, y, 1.48 + h / 2, turn);
  kit.sign(archive ? 'history11' : 'guideU6', x + 0.059 * sn, y + 1.48, z + 0.059 * cs, w, h, turn);
}

export function vending(kit, terrain, x = 274.65, z = -254.29) {
  const y = terrain.surfaceAt(x, z);
  const piece = (color, u, v, d, w, h, b) => kit.box(color, x - d, y + v, z + u, w, h, b, -Math.PI / 2);
  piece(0x213437, 0, 0.92, 0, 1.03, 1.84, 0.78);
  piece(0x39675e, 0, 1.22, 0.39, 0.99, 1.21, 0.045);
  piece(0x202c32, -0.107, 1.22, 0.418, 0.735, 1.142, 0.032);
  for (let i = 0; i < 5; i++) {
    const v = 0.735 + 0.218 * i;
    piece(0x92a6a6, -0.107, v - 0.043, 0.443, 0.734, 0.024, 0.027);
    for (let j = 0; j < 5; j++)
      piece([0xd4a23a, 0xeedec9, 0x538c88, 0xc45c44, 0xdac382][(i + j) % 5], -0.39 + j * 0.14, v + 0.025, 0.45, 0.109, 0.105, 0.033);
  }
  piece(0xa6cacf, 0.376, 1.44, 0.428, 0.16, 0.211, 0.052);
  piece(0x1b2c31, 0.375, 1.16, 0.422, 0.162, 0.103, 0.054);
  piece(0x18272e, -0.108, 0.461, 0.403, 0.683, 0.155, 0.044);
  piece(0x67807d, -0.107, 0.389, 0.425, 0.684, 0.028, 0.09);
  kit.sign('snack', x - 0.394, y + 0.206, z, 0.76, 0.225, -Math.PI / 2);
  kit.solid(x, z, 0.87, 1.03, y, 1.84);
  kit.shadow(x, y, z, 1.54, 1.6);
}

export function terminalFurniture(kit, world, id) {
  for (const [entry, x, z, turn] of guides) if (id === entry) directory(kit, world.terrain, x, z, turn);
  if (id === 'A') vending(kit, world.terrain);
  if (id === 'B') {
    for (const bay of departureBays) stopPlate(kit, world.terrain, bay);
    directory(kit, world.terrain, 239.99, -193.33, (-95 * Math.PI) / 180, true);
  }
}
