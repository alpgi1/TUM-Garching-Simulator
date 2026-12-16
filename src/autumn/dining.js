// The dining room follows the architect's drawing. Seat locations on the
// existing courtyard furniture come from the very same arrays as the bake.
import * as T from 'three/webgpu';
import { canteen, floor, upper, bay, ROUND, LONG } from '../world/mensa.js';
import { fittings, printShop } from './fittings.js';
import { batch, point as p, random } from './shapes.js';

function kitchenSigns() {
  return printShop([
    [
      'mensa',
      '#291f22',
      (c, t) => {
        t('MENSA', 18, 126, 126);
        t('»', 400, 116, 140, '#ff5532');
      },
    ],
    [
      'cafe',
      '#291f22',
      (c, t) => {
        t('«', 10, 118, 108, '#ff5532');
        t('CAFETERIA', 101, 124, 99);
      },
    ],
    [
      'stairs',
      '#2e353c',
      (_, t) => {
        t('↑', 19, 120, 168, '#f9d836');
        t('Speisesaal', 147, 77, 76);
        t('1. Obergeschoss', 149, 179, 43, '#dfdfd7', 400);
      },
    ],
    [
      'exit',
      '#35766a',
      (_, t) => {
        t('↓', 23, 115, 171);
        t('Ausgang', 153, 124, 84);
      },
    ],
    ...['Tagesgericht', 'Pasta', 'Gemüse', 'Salat'].map((name, i) => [
      'menu' + i,
      '#29353b',
      (c, t) => {
        t('0' + (i + 1), 17, 64, 78, '#f3d54c');
        t(name, 141, 64, 63);
        c.fillStyle = '#98a7a5';
        c.fillRect(22, 120, 456, 3);
        t(['Kürbis · Risotto', 'Tomate · Basilikum', 'Pilze · Kartoffeln', 'Frisch vom Markt'][i], 19, 181, 42, '#e1e9e9', 400);
      },
    ]),
    [
      'return',
      '#3a4244',
      (_, t) => {
        t('Geschirr', 19, 75, 82);
        t('Rückgabe   →', 20, 174, 63, '#e5d95a');
      },
    ],
  ]);
}

// Pressed shell, curved back, thin legs and rubber tips. Faces +X.
function chair() {
  const b = batch(),
    lemon = 0xe7d829;
  b.box(lemon, 0, 0.439, 0, 0.432, 0.034, 0.45);
  for (const s of [-1, 1])
    for (const d of [-1, 1]) {
      b.rod(0xdbc823, p(0.203 * s, 0.015, 0.201 * d), p(0.171 * s, 0.43, 0.183 * d), 0.013, 0.018, 6);
      b.box(0x383735, 0.203 * s, 0.011, 0.201 * d, 0.031, 0.023, 0.032);
    }
  for (const d of [-1, 1]) b.rod(lemon, p(-0.192, 0.43, d * 0.18), p(-0.244, 0.769, d * 0.19), 0.015);
  for (let i = -2; i <= 2; i++) {
    const t = i * 0.146;
    b.add(new T.BoxGeometry(0.029, 0.207, 0.094).rotateZ(0.132), lemon, -0.259 + 0.611 * (1 - Math.cos(t)), 0.734, i * 0.091, t);
  }
  return b.mesh('Moulded chair', new T.Group());
}

// One shared meal in three colourways, with an enamel plate, roast
// vegetables, a side salad, cutlery and a tumbler. The tray faces +X.
function meal(i) {
  const b = batch();
  b.box(0x9ca5a2, 0, 0.011, 0, 0.326, 0.022, 0.456);
  for (const s of [-1, 1]) b.box(0xc0c7c1, 0.156 * s, 0.026, 0, 0.014, 0.025, 0.456);
  b.rod(0xf7f5de, p(0, 0.026, -0.058), p(0, 0.059, -0.058), 0.099, 0.129, 20);
  b.rod([0xc46b28, 0xeca748, 0xe2c177][i], p(0, 0.06, -0.058), p(0, 0.072, -0.058), 0.105, 0.098, 18);
  for (let j = 0; j < 7; j++) {
    const a = 2.4 * j;
    b.add(
      new T.IcosahedronGeometry(0.023),
      [0xe98e36, 0x819128, 0xb4371d, 0xecd687][(j + i) % 4],
      0.066 * Math.cos(a),
      0.079,
      -0.058 + 0.061 * Math.sin(a),
    );
  }
  b.rod(0xe9e9e2, p(0.046, 0.025, 0.143), p(0.046, 0.071, 0.143), 0.045, 0.066, 12);
  for (let j = 0; j < 5; j++)
    b.add(
      new T.IcosahedronGeometry(0.024),
      j % 2 ? 0x789037 : 0x9dba3d,
      0.046 + 0.032 * Math.sin(5 * j),
      0.078,
      0.143 + 0.029 * Math.cos(5 * j),
    );
  b.rod(0xe1eee9, p(-0.091, 0.028, 0.157), p(-0.091, 0.127, 0.157), 0.03, 0.04, 10);
  b.rod(0x9eb7b4, p(-0.091, 0.127, 0.157), p(-0.091, 0.128, 0.157), 0.035, 0.035, 10);
  for (const z of [0.085, -0.196]) {
    b.box(0xe4e5e2, -0.028, 0.028, z, 0.172, 0.009, 0.009);
    b.box(0xe4e5e2, 0.07, 0.029, z, 0.055, 0.009, 0.021);
  }
  return b.mesh('Lunch', new T.Group());
}

export function dining(scene, world, person, printed = true) {
  const signs = printed ? kitchenSigns() : null,
    regions = [];
  const rng = random(0x450);
  const seat = chair(),
    trays = [0, 1, 2].map(meal);
  function open(zone) {
    const kit = fittings(scene, world, 'Mensa • ' + zone, canteen, signs);
    regions.push(kit.group);
    return kit;
  }
  let count = 0;
  function diner(kit, u, v, g, a, table, reach) {
    if (!person) return;
    const c = Math.cos(a),
      s = Math.sin(a);
    const id = 1 + Math.floor(rng() * 6);
    person(kit, id, u, g, v, a + 0.12 * (rng() - 0.5));
    const tray = trays[count++ % 3];
    kit.place(tray.geometry, 0xffffff, u + reach * c, table + 0.001, v - reach * s, 1, 1, 1, a + 0.18 * (rng() - 0.5), tray.material);
    kit.shadow(u + reach * c, table, v - reach * s, 0.65, 0.79, a);
  }
  const yard = open('Courtyard');
  for (const [i, [u, v, g]] of ROUND.entries()) {
    if ([1, 4, 7, 10].includes(i)) continue;
    for (const k of i % 2 ? [0.07, 0.91] : [0.06, 1.08, 1.94]) {
      const a = ((((i * 47) % 120) + 120 * k) * Math.PI) / 180;
      diner(yard, u + 1.207 * Math.cos(a), v + 1.207 * Math.sin(a), g + 0.003, Math.PI - a, g + 0.76, 0.596);
    }
    yard.shadow(u, g, v, 3, 3);
  }
  for (const [i, [v, g]] of LONG.entries()) {
    if (i % 3 === 0) continue;
    for (const [u, s] of [
      [15, -1],
      [15.18, 1],
      [16.27, 1],
      [17.31, -1],
    ].slice(0, 2 + (i % 3))) {
      diner(yard, u, v + s * 0.69, g - 0.008, (s * Math.PI) / 2, g + 0.74, 0.495);
    }
  }
  // Existing LED panel positions along the dark wall of the passage.
  for (const [key, u, w] of [
    ['cafe', 16 * bay - 20.7, 4.01],
    ['mensa', 16 * bay - 10.3, 2.81],
  ]) {
    yard.box(0x271f23, u, 6.625, 9 * bay + 0.077, w, 0.385, 0.066);
    yard.sign(key, u, 6.625, 9 * bay + 0.114, w - 0.09, 0.35);
  }
  yard.finish();

  const hall = open('Lower hall');
  // Recessed downlights in the arcade, east lobby and undercroft.
  for (let u = 1.5; u < 20; u += 2)
    for (let v = 9.6; v < 29; v += 1.65) {
      if ((u > 5 && u < 16 && v >= 13 && v < 24) || (u >= 18 && v >= 13 && v < 20) || (u < 5 && v > 24)) continue;
      hall.pole(0x666867, p(u * bay, 7.36, v * bay), p(u * bay, 7.399, v * bay), 0.151);
      hall.pole(0xffefd0, p(u * bay, 7.348, v * bay), p(u * bay, 7.36, v * bay), 0.119, false);
    }
  for (const [key, u, v, y, w, h, a] of [
    ['stairs', 52.068, 54.41, 6.46, 1.94, 0.53, -Math.PI / 2],
    ['exit', 46.92, 75.34, 7.06, 1.44, 0.419, Math.PI],
    ['cafe', 9.87, 23.64, 6.72, 3.54, 0.414, 0],
  ]) {
    hall.box(0x303437, u, y, v, w + 0.06, h + 0.06, 0.117, a);
    hall.sign(key, u + 0.063 * Math.sin(a), y, v + 0.063 * Math.cos(a), w, h, a);
  }
  for (const [id, u, v, a] of [
    [8, 44.86, 60.09, -1.1],
    [7, 45.52, 61.14, 2.1],
    [11, 44.84, 27.56, 0.52],
    [9, 45.95, 27.63, 3.21],
    [10, 49.57, 57.22, 1.1],
  ]) {
    person?.(hall, id, u, floor, v, a);
  }
  function table(kit, x, z, y, turn, full) {
    const c = Math.cos(turn),
      s = Math.sin(turn),
      at = (u, v) => [x + u * c + v * s, z - u * s + v * c];
    const part = (col, u, h, v, w, b, d) => {
      const [px, pz] = at(u, v);
      kit.box(col, px, y + h, pz, w, b, d, turn);
    };
    part(0xf5f2e7, 0, 0.736, 0, 3.52, 0.053, 0.818);
    for (const u of [-1.59, 1.59]) {
      part(0xb1b5b4, u, 0.681, 0, 0.055, 0.063, 0.73);
      for (const v of [-0.333, 0.333]) part(0x737779, u, 0.346, v, 0.052, 0.69, 0.052);
    }
    kit.solid(x, z, 3.55, 1.881, y, 0.803, turn);
    kit.shadow(x, y, z, 5.49, 3.12, turn);
    const side = rng() < 0.5 ? 1 : -1;
    for (const d of [-1, 1]) {
      const group = full && d === side;
      for (let i = 0; i < 5; i++) {
        const occupied = group ? i === 1 || i === 2 : full && i === 2;
        const [u, v] = at((i - 2) * 0.696, d * (occupied ? 0.733 : 0.648 + 0.072 * rng()));
        const a = turn + (d * Math.PI) / 2;
        kit.place(seat.geometry, 0xffffff, u, y, v, 1, 1, 1, a + 0.104 * (rng() - 0.5), seat.material);
        if (occupied) diner(kit, u, v, y, a, y + 0.763, 0.528);
      }
    }
  }
  // Ground floor cafe and a small service counter on its north wall.
  for (const x of [3.91, 9.12])
    for (const v of [13, 14, 15, 16, 18, 19, 20, 21]) {
      table(hall, x, v * bay, floor, 0, v % 5 === 0);
    }
  hall.box(0xebe6d3, 4.02, floor + 0.51, 27.83, 6.87, 1.02, 1.07);
  hall.solid(4.02, 27.83, 6.87, 1.07, floor, 1.02);
  hall.box(0x66615a, 4.02, floor + 1.05, 27.83, 6.96, 0.072, 1.17);
  for (let i = 0; i < 6; i++) hall.box(0xbab9af, 1.42 + 1.04 * i, 6.22, 24.51, 0.91, 1.57, 0.82);
  hall.finish();

  const high = open('Coffered roof');
  // The concrete waffle slab spans the full upper room. The coffers
  // continue above the serving area and stop at the edge of the open sky.
  const beam = 0xa9a6a0;
  for (let j = 0; j <= 29; j++) {
    const t = j * bay;
    const h = (a, b) => high.box(beam, (a + b) * 0.5 * bay, 14.01, t, (b - a) * bay, 0.862, 0.224);
    const v = (a, b) => high.box(beam, t, 14.012, (a + b) * 0.5 * bay, 0.225, 0.858, (b - a) * bay);
    if (j > 13 && j < 24) {
      h(0, 5);
      h(16, 29);
    } else h(0, 29);
    if (j > 5 && j < 16) {
      v(0, 13);
      v(24, 29);
    } else v(0, 29);
  }
  for (let u = 0.5; u < 29; u += 1)
    for (let v = 0.5; v < 29; v += 1) {
      if ((v < 9 && (u < 5 || u > 20)) || (v > 13 && v < 24 && u > 5 && u < 16)) continue;
      const x = u * bay,
        z = v * bay;
      if ((u + 0.5) % 2 !== 0 && (v + 0.5) % 2 !== 0) continue;
      high.pole(0x535655, p(x, 13.89, z), p(x, 14.45, z), 0.027);
      high.pole(0xccc6b7, p(x, 13.81, z), p(x, 13.94, z), 0.156);
      high.pole(0xfff9e3, p(x, 13.804, z), p(x, 13.813, z), 0.132, false);
    }
  high.finish();
  const diningRoom = open('Dining room');
  for (const [i, u] of [1.5, 3.5, 21.5, 23.5, 25.5, 27.5].entries()) {
    for (let j = 13; j <= 23; j++)
      table(diningRoom, u * bay, (j + 0.51) * bay, upper, 0, (j * 7 + i * 2) % 9 === 3 || (j === 17 && i === 1));
  }
  for (let j = 6; j <= 22; j++) table(diningRoom, j * bay, 26.67 * bay, upper, Math.PI / 2, j % 5 === 3);
  diningRoom.finish();
  const serving = open('Servery');
  counter(serving, person);
  serving.finish();
  return camera => {
    const [u, v] = canteen.l(camera.position.x, camera.position.z);
    const dist = Math.hypot(u - 37.8, v - 37.8);
    for (const g of regions) g.visible = dist < 119 && camera.position.y < 44;
  };
}

// Four serving islands and illuminated steel hoods in the northern bay.
// The menus are illustrative, independent of any real day's service.
function counter(kit, person) {
  const { box, solid, sign, shadow, lamp, pole } = kit;
  for (const [i, u] of [17.81, 26.99, 37.31, 46.94].entries()) {
    const v = 19.2;
    box(0xc3c6c1, u, upper + 0.489, v, 6.45, 0.978, 2.1);
    box(0x858786, u, upper + 0.15, v, 6.51, 0.19, 2.13);
    box(0xf6f3eb, u, upper + 1.013, v, 6.56, 0.092, 2.33);
    box(0x696b6b, u, upper + 1.067, v + 0.1, 6.12, 0.025, 1.35);
    shadow(u, upper, v, 9.81, 4.27);
    solid(u, v, 6.54, 2.32, upper, 1.13);
    for (const z of [-0.677, 0.9])
      for (const x of [-2.95, 2.95]) {
        pole(0xcad3d6, p(u + x, upper + 1.074, v + z), p(u + x, upper + 1.603, v + z), 0.027);
      }
    for (let j = 0; j < 7; j++) {
      const x = u + (j - 3) * 0.827;
      box(0xc2cacc, x, upper + 1.111, v + 0.48, 0.784, 0.091, 0.55);
      box([0xd59333, 0x9dba4a, 0xd4662b, 0xb6b873][(i + j) % 4], x, upper + 1.161, v + 0.48, 0.723, 0.013, 0.489);
    }
    box(0xf8f8f2, u, upper + 1.606, v + 0.083, 6.172, 0.057, 1.697);
    box(0xd0d5d4, u, upper + 3.066, v, 6.91, 0.37, 2.988);
    lamp(0xfff9e3, u, upper + 2.873, v, 6.91, 0.046, 2.99);
    for (const d of [-1, 1]) pole(0x888e91, p(u + d * 2.7, upper + 3.2, v), p(u + d * 2.7, 14.4, v), 0.036);
    box(0x28373d, u, upper + 2.546, v + 1.16, 1.98, 0.823, 0.096);
    sign('menu' + i, u, upper + 2.546, v + 1.212, 1.91, 0.761);
    const h = upper + 0.92;
    for (const x of [-2.25, 2.25]) {
      const centre = u + x;
      box(0x626666, centre, upper + 0.056, 26.46, 1.44, 0.113, 2.08);
      box(0xbfc6bf, centre, upper + 0.516, 26.46, 1.5, 0.82, 2.16);
      box(0x829799, centre, h + 0.05, 26.43, 1.56, 0.144, 2.27);
      shadow(centre, upper, 26.46, 3.64, 4.36);
      for (const d of [-1, 1]) {
        const edge = centre + d * 0.63;
        // Twin runners for trays and recessed joints between panels.
        for (const offset of [-0.071, 0.071]) {
          pole(0xc0caca, p(edge + offset, h + 0.135, 25.35), p(edge + offset, h + 0.135, 27.5), 0.014);
        }
        box(0xa6a7a5, centre + d * 0.751, upper + 0.519, 26.46, 0.007, 0.805, 0.015);
        box(0x42545b, centre, h - 0.023, 26.46 + d * 1.084, 1.48, 0.026, 0.013);
      }
      box(0x32424b, centre, h + 0.143, 26.58, 0.334, 0.042, 0.266);
      pole(0x42505a, p(centre, h + 0.14, 26.57), p(centre, h + 0.453, 26.57), 0.039);
      box(0x293941, centre, h + 0.457, 26.6, 0.486, 0.311, 0.048);
      lamp(0x799aa4, centre, h + 0.457, 26.627, 0.434, 0.254, 0.009);
      lamp(0x154668, centre, h + 0.546, 26.632, 0.434, 0.062, 0.003);
      for (let j = 0; j < 3; j++) lamp(0xd0e4e6, centre - 0.027, h + 0.475 - j * 0.048, 26.633, 0.311, 0.019, 0.003);
      box(0x29434b, centre + 0.316, h + 0.161, 27.22, 0.134, 0.076, 0.207);
      lamp(0x90d6b7, centre + 0.316, h + 0.201, 27.2, 0.095, 0.006, 0.112);
      solid(centre, 26.46, 1.56, 2.27, upper, 1.54);
    }
    for (const [k, s] of [
      [7, 1],
      [9, 2.2],
      [11, 3.8],
    ].slice(i % 2)) {
      person?.(kit, k, u + 0.38 * Math.cos(k + i), upper, v + 1.34 + s, 1.57 + (s - 2.2) * 0.1);
    }
  }
  for (const v of [3.8, 7.36, 10.92]) {
    box(0xe4dfd5, 32.19, upper + 0.58, v, 32, 1.16, 1.46);
    solid(32.19, v, 32, 1.46, upper, 1.16);
  }
  for (const x of [10.47, 66.54]) {
    box(0x7d807b, x, upper + 1.14, 69.28, 4.31, 2.28, 5.04);
    solid(x, 69.28, 4.31, 5.04, upper, 2.28);
    for (const d of [-1, 1]) {
      box(0x33393e, x, upper + 1.209, 69.28 + d * 2.54, 3.69, 0.756, 0.072);
      sign('return', x, upper + 1.97, 69.28 + d * 2.54, 1.53, 0.552, d > 0 ? 0 : Math.PI);
      box(0xd2cfc0, x, upper + 0.813, 69.28 + d * 2.64, 3.93, 0.074, 0.346);
    }
  }
}
