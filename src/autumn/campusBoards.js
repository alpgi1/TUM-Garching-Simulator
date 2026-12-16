// Insets on the existing model, from the photographs and pose checks in
// docs/buildings/photo-audit.md. Positions are metres. Positive yaw turns
// the panel's outward normal from south towards the east.
import { printPanels } from './fittings.js';
import { point as p } from './shapes.js';

const rad = Math.PI / 180;
function grid(x, z, deg) {
  const c = Math.cos(deg * rad),
    s = Math.sin(deg * rad);
  return (u, v) => [x + c * u - s * v, z + s * u + c * v];
}
const chemistry = grid(53.8, -708.8, 8.118);
const physics = grid(489.9, -438.4, Math.atan2(21.2, 149.3) / rad);
const lab = grid(710.8, -635.6, 8.1);
const cos = grid(347.16, -488.22, 8.13);

const board = (key, [x, z], y, deg, w, h, tile, background, lines) => ({
  key,
  x,
  y,
  z,
  turn: deg * rad,
  w,
  h,
  tile,
  background,
  lines,
});

// Each type line stores text, then the left, centre height and width as
// fractions of the photographed face. The final value sets the font size
// as a fraction of face height. The controls deliberately vary by site.
export const campusBoards = [
  board('cos5132', cos(-0.109, 0), 5.3, -98.13, 0.844, 2.392, [6, 6, 303, 880], '#003476', [
    ['5132', 0.065, 0.221, 0.257, 0.058],
    ['Boltzmannstraße 12', 0.065, 0.264, 0.501, 0.022],
    ['Center for Organoid Systems and', 0.065, 0.357, 0.861, 0.022],
    ['Tissue Engineering', 0.065, 0.383, 0.485, 0.022],
  ]),
  board('delivery6', [-140.95, -467.2], 6.614, 90, 1.1, 2.994, [323, 6, 314, 880], '#e8e9e9', [
    ['Entrepreneurship', 0.072, 0.184, 0.81, 0.037],
    ['Center', 0.072, 0.225, 0.32, 0.037],
    ['Lichtenbergstraße 6', 0.072, 0.27, 0.707, 0.028],
    ['Anlieferung / Parkplätze', 0.072, 0.45, 0.8, 0.027],
    ['TUM', 0.072, 0.515, 0.16, 0.027],
    ['UnternehmerTUM', 0.072, 0.546, 0.61, 0.027],
    ['MakerSpace', 0.072, 0.578, 0.446, 0.027],
  ]),
  board('chem5400', chemistry(36.74, 152.802), 7.657, -8.118, 0.565, 0.73, [653, 6, 362, 475], '#0053a1', [
    ['Department Chemie', 0.036, 0.32, 0.732, 0.073],
    ['5400', 0.037, 0.843, 0.189, 0.069],
    ['Lichtenbergstraße 4', 0.037, 0.921, 0.511, 0.047],
  ]),
  board('labCanopy', lab(-2.208, 18.175), 6.675, -98.1, 3.142, 0.246, [6, 919, 1012, 80], '#a4a8aa', [
    ['BESCHLEUNIGERLABORATORIUM', 0.094, 0.52, 0.789, 0.62],
  ]),
  board('labPlate', lab(-0.032, 15.48), 7.071, -98.1, 0.636, 0.258, [653, 500, 362, 147], '#b83440', [
    ['BMZ', 0.281, 0.54, 0.43, 0.405],
  ]),
  board('physicsI', physics(50.2, 0.089), 10.1, -Math.atan2(21.2, 149.3) / rad, 2.294, 0.844, [653, 668, 362, 135], '#f4f4f0', [
    ['Fakultät für Physik', 0.049, 0.259, 0.877, 0.245],
    ['Technische Universität München', 0.052, 0.535, 0.82, 0.136],
  ]),
];

export function tumMark(c, x, y, w, h, ink = '#fff') {
  if (new URLSearchParams(globalThis.location?.search ?? '').get('marks') === '0') return;
  c.save();
  c.translate(x, y);
  c.scale(w / 450, h / 180);
  c.fillStyle = ink;
  for (const [a, b, width, height] of [
    [0, 0, 162, 36],
    [50, 32, 36, 148],
    [126, 32, 36, 148],
    [162, 144, 82, 36],
    [208, 0, 36, 144],
    [244, 0, 206, 36],
    [312, 32, 36, 148],
    [414, 32, 36, 148],
  ])
    c.fillRect(a, b, width, height);
  c.restore();
}

// Portrait plates get the vertical pixels they need. The long overhead
// inscription fits below them on a single 1024-square sheet.
export function campusPrints(paper = document.createElement('canvas')) {
  paper.width = paper.height = 1024;
  const c = paper.getContext('2d'),
    areas = new Map();
  for (const {
    key,
    tile: [x, y, w, h],
    background,
    lines,
  } of campusBoards) {
    c.save();
    c.translate(x, y);
    c.fillStyle = background;
    c.fillRect(-6, -6, w + 12, h + 12);
    let ink = '#fafaf4';
    if (key === 'labPlate') {
      c.fillStyle = '#fffcf4';
      c.fillRect(w * 0.042, h * 0.111, w * 0.916, h * 0.779);
      ink = '#293244';
    }
    if (key === 'cos5132') tumMark(c, w * 0.799, h * 0.021, w * 0.137, h * 0.026);
    if (key === 'chem5400') tumMark(c, w * 0.795, h * 0.067, w * 0.155, h * 0.057);
    if (key === 'physicsI') {
      ink = '#0065a9';
      tumMark(c, w * 0.051, h * 0.701, w * 0.134, h * 0.167, ink);
    }
    if (key === 'delivery6') {
      ink = '#202b36';
      c.strokeStyle = ink;
      c.lineWidth = w * 0.018;
      c.beginPath();
      c.moveTo(w * 0.074, h * 0.383);
      c.lineTo(w * 0.198, h * 0.383);
      c.moveTo(w * 0.14, h * 0.36);
      c.lineTo(w * 0.202, h * 0.383);
      c.lineTo(w * 0.14, h * 0.406);
      c.stroke();
    }
    c.textBaseline = 'middle';
    for (const [line, left, mid, width, em] of lines) {
      c.save();
      c.font = (key === 'delivery6' || key === 'physicsI' ? 500 : 600) + ' ' + h * em + 'px Arial, sans-serif';
      c.translate(left * w, mid * h);
      c.scale((width * w) / c.measureText(line).width, 1);
      if (key === 'labCanopy') {
        c.fillStyle = '#535859';
        c.fillText(line, 0, 3);
      }
      c.fillStyle = ink;
      c.fillText(line, 0, 0);
      c.restore();
    }
    c.restore();
    areas.set(key, [x / 1024, 1 - (y + h) / 1024, w / 1024, h / 1024]);
  }
  return printPanels(paper, areas);
}

// The metal bin next to the window and the rack in the arcade are distinct
// from the OSM furniture. Check their footprints with the baked world.
function entryBin(k, t) {
  const [x, z] = chemistry(37.05, 153.16),
    y = t.surfaceAt(x, z);
  const section = (color, h0, h1, r) => k.pole(color, p(x, y + h0, z), p(x, y + h1, z), r);
  section(0x505553, -0.05, 0.055, 0.169);
  section(0x9ca5a6, 0.055, 0.631, 0.174);
  section(0x434945, 0.631, 0.716, 0.169);
  section(0x9ca5a6, 0.716, 0.755, 0.184);
  section(0x363732, 0.754, 0.757, 0.136);
  for (let i = 0; i < 18; i++) {
    const a = (2 * Math.PI * i) / 18;
    k.box(0x9aa3a3, x + Math.sin(a) * 0.17, y + 0.674, z + Math.cos(a) * 0.17, 0.022, 0.09, 0.017, a);
  }
  k.solid(x, z, 0.354, 0.354, y, 0.76);
  k.shadow(x, y, z, 0.78, 0.78);
}
function arcade(k, t) {
  const [x, z] = lab(0.94, 13.43),
    y = t.surfaceAt(x, z);
  k.pole(0x50514c, p(x, y, z), p(x, y + 0.57, z), 0.234);
  k.pole(0x302a1b, p(x, y + 0.57, z), p(x, y + 0.58, z), 0.21);
  for (let i = 0; i < 6; i++) {
    const a = 2.4 * i;
    const end = p(x + 0.205 * Math.cos(a), y + 1.15 + 0.093 * i, z + 0.199 * Math.sin(a));
    k.pole(0x735640, p(x, y + 0.55, z), end, 0.012);
    k.leaves(i % 2 ? 0x5c7738 : 0x486136, end.x, end.y, end.z, 0.183, 0.374, 0.188, a);
  }
  k.shadow(x, y, z, 0.91, 0.91);
  k.solid(x, z, 0.45, 0.45, y, 1.42);
  const [rx, rz] = lab(0.06, 14.71);
  for (const side of [-1, 1]) {
    const [a, b] = lab(0.06 + 0.153 * side, 14.71);
    k.box(0x797f7c, a, y + 0.03, b, 1.965, 0.052, 0.041, -98.1 * rad);
  }
  for (let i = 0; i < 5; i++) {
    let last;
    for (let j = 0; j <= 6; j++) {
      const a = (j * Math.PI) / 6;
      const [u, v] = lab(0.06 + 0.16 * Math.cos(a), 13.93 + i * 0.39);
      const next = p(u, y + 0.034 + 0.305 * Math.sin(a), v);
      if (last) k.pole(0xa6aeae, last, next, 0.014);
      last = next;
    }
  }
  k.solid(rx, rz, 1.97, 0.36, y, 0.34, -98.1 * rad);
  k.shadow(rx, y, rz, 2.49, 0.73, -98.1 * rad);
}
export function fitCampusBoards(batch, terrain) {
  for (const { key, x, y, z, w, h, turn } of campusBoards) {
    const kit = batch(x, z);
    kit.sign(key, x, y, z, w, h, turn);
    if (key === 'delivery6') {
      const g = terrain.surfaceAt(x, z);
      kit.box(0xe1e4e6, x - 0.058, y, z, w, h, 0.104, turn);
      kit.solid(x - 0.058, z, 0.104, w, g, h);
      kit.shadow(x, g, z, 0.87, 1.82);
    }
    if (key === 'chem5400') {
      kit.box(0x244466, x + 0.003, y, z - 0.021, w + 0.012, h + 0.012, 0.037, turn);
      // A plain facing hides the old diagram on the wrong side of the recess.
      const [a, b] = chemistry(30.7, 154.029);
      kit.box(0xcbc8bf, a, 7.55, b, 3.385, 2.87, 0.054, turn);
      entryBin(kit, terrain);
    }
    if (key === 'labPlate') {
      kit.box(0x7d8383, x + 0.018, y, z + 0.003, w, h, 0.029, turn);
      arcade(kit, terrain);
    }
  }
}
