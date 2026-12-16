// Furniture at the three surface entrances. Keep the stair widths, landing
// heights and closed grilles from tools/models/u6.mjs.
import { fittings, printShop } from './fittings.js';
import { terminalFurniture, terminalPrints } from './transitFurniture.js';
import { streetPieces } from './streetPieces.js';
import { point as p } from './shapes.js';

const steel = 0x9ca5a5,
  edge = 0x4c565f,
  black = 0x192331;
export const stops = [
  { id: 'A', x: 259.2, end: 266.4, z: -256, dir: 1, machine: [267.14, -260.23], board: [262.67, -260.35], u: [254, -268.2] },
  { id: 'B', x: 241, end: 249, z: -178.5, dir: 1, machine: [237.36, -187.02], board: [245, -188.74], u: [239.2, -208] },
  { id: 'C', x: 218.3, end: 225.5, z: -81.8, dir: -1, machine: [226.31, -80.26], board: [223.68, -84.62], u: [235.4, -76] },
];

function prints() {
  return printShop([
    ...terminalPrints(),
    [
      'bolt',
      '#fffced',
      (c, t) => {
        // Tall board, letter proportions compensated for the panel's aspect ratio.
        c.save();
        c.scale(1, 0.32);
        c.fillStyle = '#ffda40';
        c.beginPath();
        c.arc(250, 128, 112, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#087053';
        c.lineWidth = 15;
        c.stroke();
        t('H', 179, 134, 191, '#087053');
        t('Boltzmann-', 42, 306, 81, '#087053');
        t('straße', 123, 392, 82, '#087053');
        c.fillStyle = '#135199';
        c.fillRect(0, 464, 500, 335);
        for (const [i, n] of [230, 292, 690].entries()) {
          const y = 514 + 104 * i;
          t(String(n), 16, y, 75);
          t('Garching,', 191, y - 18, 30);
          t('Forschungszentrum', 191, y + 18, 29);
          c.fillStyle = '#f7f5eb';
          c.fillRect(0, y + 48, 501, 3);
        }
        c.restore();
      },
    ],
    [
      'paper',
      '#f4e3cd',
      (c, t) => {
        t('ZEITUNG', 19, 43, 82, '#273b50');
        c.fillStyle = '#20344a';
        c.fillRect(18, 96, 454, 6);
        c.fillStyle = '#b14730';
        c.fillRect(18, 119, 164, 101);
        for (let j = 0; j < 7; j++) c.fillRect(203, 119 + j * 15, 251 - (j % 3) * 15, 7);
      },
    ],

    [
      'line',
      '#042b66',
      (c, t) => {
        c.fillStyle = '#105995';
        c.fillRect(10, 12, 148, 220);
        t('U6', 23, 129, 88);
        t('Garching', 170, 78, 59);
        t('Forschungszentrum', 169, 163, 43, '#fff', 500);
      },
    ],
    [
      'board',
      '#132334',
      (c, t) => {
        c.fillStyle = '#12619b';
        c.fillRect(12, 21, 89, 85);
        t('U6', 18, 66, 51);
        t('Klinikum', 117, 60, 59);
        t('Großhadern', 118, 128, 56);
        t('über Marienplatz', 119, 202, 37, '#a4d6ef', 400);
      },
    ],
    [
      'ticket',
      '#267c8d',
      (_, t) => {
        t('Fahrkarten', 23, 75, 78);
        t('Tickets', 22, 175, 69, '#d4e4e6', 400);
      },
    ],
    [
      'screen',
      '#afced4',
      (c, t) => {
        c.fillStyle = '#165b8f';
        c.fillRect(0, 0, 500, 49);
        t('München', 14, 26, 34);
        for (let j = 0; j < 4; j++) {
          c.fillStyle = j % 2 === 0 ? '#377396' : '#559796';
          c.fillRect(15 + 238 * (j % 2), 62 + 87 * (j >> 1), 229, 78);
          t(['Einzelfahrt', 'Tageskarte', 'Streifenkarte', 'Weitere'][j], 24 + 238 * (j % 2), 99 + 87 * (j >> 1), 31);
        }
      },
    ],
    [
      'news',
      '#a31d30',
      (_, t) => {
        t('MÜNCHEN', 28, 79, 99);
        t('ZEITUNG', 30, 176, 76, '#ffc6ad');
      },
    ],
    [
      'sheet',
      '#eee5d7',
      (c, t) => {
        t('Campus', 20, 49, 83, '#143340');
        c.fillStyle = '#304d55';
        for (let i = 0; i < 8; i++) c.fillRect(23, 110 + 16 * i, 295 + (i % 3) * 72, 7);
      },
    ],
    [
      'arrow',
      '#e2e4de',
      (_, t) => {
        t('U6', 15, 127, 162, '#14528d');
        t('↓', 327, 110, 184, '#175088');
      },
    ],
    [
      'map',
      '#dfebeb',
      (c, t) => {
        t('Netzplan', 14, 24, 30, '#13486f');
        for (let i = 0; i < 7; i++) {
          c.strokeStyle = ['#a44032', '#216394', '#63994f'][i % 3];
          c.lineWidth = 7;
          c.beginPath();
          c.moveTo(i * 71, 36);
          c.lineTo(271, i * 26 + 39);
          c.lineTo(500 - i * 76, 257);
          c.stroke();
        }
      },
    ],
  ]);
}

function machine(kit, world, a) {
  const { box, sign, pole, solid, shadow } = kit;
  const [x, z] = a.machine,
    f = -a.dir,
    y = world.terrain.surfaceAt(x, z),
    turn = f === 1 ? 0 : Math.PI;
  const panel = (name, u, h, d, w, height) => sign(name, x + u * f, y + h, z + d * f, w, height, turn);
  const piece = (c, u, h, d, w, height, depth) => box(c, x + u * f, y + h, z + d * f, w, height, depth);
  shadow(x, y, z, 1.51, 1.29);
  solid(x, z, 0.734, 0.57, y, 1.84);
  piece(edge, 0, 0.087, 0, 0.62, 0.224, 0.45);
  piece(steel, 0, 0.98, 0, 0.736, 1.716, 0.54);
  piece(0x20697a, 0, 0.963, 0.242, 0.685, 1.596, 0.084);
  piece(0x264f56, 0, 1.84, 0.014, 0.77, 0.081, 0.622);
  panel('ticket', 0, 1.579, 0.289, 0.582, 0.266);
  piece(black, -0.089, 1.208, 0.299, 0.435, 0.346, 0.07);
  panel('screen', -0.09, 1.217, 0.337, 0.385, 0.276);
  piece(steel, 0.226, 1.16, 0.306, 0.151, 0.453, 0.089);
  piece(black, 0.226, 1.32, 0.361, 0.13, 0.063, 0.029);
  piece(0x216876, 0.222, 1.175, 0.356, 0.072, 0.088, 0.027);
  for (let j = 0; j < 9; j++) piece(0x485453, 0.19 + 0.034 * (j % 3), 1.086 - 0.036 * Math.floor(j / 3), 0.363, 0.022, 0.021, 0.022);
  piece(black, -0.074, 0.909, 0.335, 0.373, 0.068, 0.122);
  piece(0x3c5960, 0, 0.762, 0.313, 0.704, 0.066, 0.136);
  piece(black, 0, 0.536, 0.3, 0.446, 0.173, 0.041);
  piece(steel, 0, 0.488, 0.328, 0.418, 0.053, 0.085);
  if (a.id === 'C') {
    for (let i = 0; i < 2; i++) {
      const u = 0.72 + i * 0.587,
        xx = x + u * f,
        h = i ? 1 : 1.518;
      const yy = world.terrain.surfaceAt(xx, z);
      for (const s of [-1, 1]) pole(steel, p(xx + s * 0.237, yy - 0.03, z + 0.145), p(xx + s * 0.237, y + h, z + 0.145), 0.02);
      piece(0xb3222e, u, h - 0.5, 0, 0.496, 0.986, 0.308);
      piece(0xe9ebde, u, h - 0.33, 0.161, 0.433, 0.53, 0.024);
      panel('news', u, h - 0.249, 0.18, 0.384, 0.191);
      panel('sheet', u, h - 0.46, 0.18, 0.398, 0.193);
      piece(black, u, h - 0.715, 0.183, 0.127, 0.053, 0.059);
      solid(xx, z, 0.51, 0.36, yy, h);
      shadow(xx, yy, z, 0.82, 0.86);
    }
  }
}

function stairs(kit, world, a) {
  const { box, sign, pole } = kit;
  const {
      x,
      end,
      z,
      dir,
      board: [bx, bz],
    } = a,
    f = -dir,
    turn = f > 0 ? 0 : Math.PI,
    mid = (x + end) / 2;
  const head = world.headroom(bx, 6, bz, 7);
  const y = Math.min(8.43, Number.isFinite(head) ? 6 + head - 0.66 : 8.19);
  pole(steel, p(bx, y, bz), p(bx, Number.isFinite(head) ? 6 + head + 0.09 : y + 0.98, bz), 0.048);
  box(black, bx, y, bz, 1.57, 0.71, 0.198);
  for (const s of [-1, 1]) sign('board', bx, y, bz + s * 0.105, 1.491, 0.639, s > 0 ? 0 : Math.PI);
  const [ux, uz] = a.u;
  box(steel, ux, 7.194, uz, 0.849, 0.29, 0.156);
  sign('arrow', ux, 7.194, uz + f * 0.08, 0.818, 0.269, turn);
  const endZ = z + dir * (5.22 + { A: 4.5, B: 6, C: 9 }[a.id]);
  sign('line', mid, 4.846, endZ + f * 0.266, 2.526, 0.254, turn);
  // Anti-slip combs, yellow nosings and the rounded ends of the four belts.
  for (const dx of [-2.25, -0.85]) {
    const u = end + dx;
    box(steel, u, 5.095, z + f * 0.31, 1, 0.031, 0.61);
    for (let j = -10; j <= 10; j++) box(edge, u + j * 0.045, 5.114, z + f * 0.31, 0.018, 0.009, 0.59);
    for (let i = 0; i < 18; i++) box(0xe7bd51, u, 5.08 - (i + 1) * 0.152 + 0.007, z + dir * (i * 0.29 + 0.255), 0.97, 0.012, 0.042);
  }
  for (const dx of [-2.925, -1.55, -0.175]) {
    const u = end + dx;
    box(steel, u, 5.487, z + f * 0.207, 0.234, 0.833, 0.498);
    let last = p(u, 6.09, z);
    for (let j = 1; j <= 9; j++) {
      const h = (Math.PI * j) / 9;
      const next = p(u, 5.683 + 0.407 * Math.cos(h), z + f * 0.522 * Math.sin(h));
      pole(black, last, next, 0.049);
      last = next;
    }
  }
  for (const x0 of [x + 0.132, end - 2.932]) {
    pole(steel, p(x0, 5.09, z + 0.63 * f), p(x0, 5.967, z + 0.63 * f), 0.034);
    pole(steel, p(x0, 5.967, z + 0.63 * f), p(x0, 6.038, z), 0.034);
  }
  for (const i of [0, 1, 16, 17]) {
    box(0xbcc1b2, (x + end - 2.85) / 2, 5.086 - (i + 1) * 0.152, z + dir * (i * 0.29 + 0.043), end - x - 3.42, 0.011, 0.061);
  }
  if (a.id === 'B') {
    box(steel, x, 6.52, z + dir * 2.35, 0.116, 1.72, 1.34);
    sign('map', x - 0.065, 6.52, z + dir * 2.35, 1.28, 1.62, -Math.PI / 2);
  }
}

// The stop position in the carriageway is distinct from the passenger platform.
// Use the latter and the recorded newspaper dispenser, see docs/buildings/photo-audit.md.
function busStop(scene, world, atlas) {
  const k = fittings(scene, world, 'Boltzmannstraße • 230', null, atlas);
  const x = 45.57,
    z = 232.08,
    y = world.terrain.surfaceAt(x, z),
    turn = Math.PI - 0.15;
  const { box, sign, pole, solid, shadow } = k;
  pole(0x69716f, p(x, y - 0.07, z), p(x, y + 2.69, z), 0.045);
  box(0x007254, x, y + 2.17, z, 0.648, 1.14, 0.097, turn);
  for (const d of [-1, 1])
    sign(
      'bolt',
      x + d * Math.sin(turn) * 0.052,
      y + 2.17,
      z + d * Math.cos(turn) * 0.052,
      0.602,
      1.095,
      d === 1 ? turn : turn + Math.PI,
    );
  solid(x, z, 0.108, 0.108, y, 2.64);
  shadow(x, y, z, 0.72, 0.69);
  const nx = 40.08,
    nz = 233.46,
    g = world.terrain.surfaceAt(nx, nz);
  box(0x44484a, nx, g + 0.145, nz, 0.39, 0.29, 0.315, turn);
  box(0xb5382d, nx, g + 0.742, nz, 0.57, 0.97, 0.427, turn);
  box(0x632923, nx, g + 1.24, nz, 0.62, 0.055, 0.46, turn);
  box(0x303438, nx + 0.034, g + 1.08, nz - 0.22, 0.39, 0.055, 0.063, turn);
  sign('paper', nx + 0.034, g + 0.783, nz - 0.226, 0.472, 0.399, turn);
  solid(nx, nz, 0.57, 0.44, g, 1.27, turn);
  shadow(nx, g, nz, 1.04, 0.87);
  return [k.finish(), { x, z }];
}

export function station(scene, world, person, printed = true) {
  const atlas = printed ? prints() : null;
  const updateStreet = streetPieces(scene, world, printed);
  const groups = [busStop(scene, world, atlas)];
  for (const stop of stops) {
    const kit = fittings(scene, world, 'U6 • entrance ' + stop.id, null, atlas);
    machine(kit, world, stop);
    terminalFurniture(kit, world, stop.id);
    stairs(kit, world, stop);
    const students = {
      A: [
        [7, 255.33, -264.85, -0.56],
        [8, 256.53, -264.34, 2.85],
        [12, 255.44, -263.43, 1.39],
        [11, 267.05, -261.02, -1.48],
        [9, 268.1, -266.7, 1.41],
        [10, 268.19, -267.91, -1.44],
      ],
      B: [
        [8, 244.33, -197.7, 0.3],
        [7, 245.53, -197.94, 3.04],
        [11, 245.05, -198.99, -1.26],
        [12, 249.12, -187.37, -1.87],
        [10, 239.77, -190.94, 0.04],
        [9, 240.92, -190.77, 3.3],
      ],
      C: [
        [11, 226.41, -79.2, 1.67],
        [9, 230.45, -77.04, 1.78],
        [12, 230.49, -78.16, -1.89],
        [8, 219.14, -78.5, 0.4],
        [10, 220.28, -78.89, 3.27],
      ],
    };
    for (const [id, x, z, a] of students[stop.id]) person?.(kit, id, x, world.terrain.surfaceAt(x, z), z, a, 0.94 + (id % 3) * 0.035);
    groups.push([kit.finish(), stop]);
  }
  return camera => {
    updateStreet(camera);
    for (const [o, a] of groups)
      o.visible = camera.position.y < 65 && Math.hypot(camera.position.x - a.x, camera.position.z - a.z) < 95;
  };
}
