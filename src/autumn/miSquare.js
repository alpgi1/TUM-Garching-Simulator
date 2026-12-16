// The grove and four flagpoles beside MI HS 1. See docs/buildings/mi.md.
import * as T from 'three/webgpu';
import { positionLocal, time, sin, vec3, uv } from 'three/tsl';
import { NF } from '../world/magistrale.js';
import { windUniforms } from '../look/wind.js';
import { fittings, printShop } from './fittings.js';
import { point as p } from './shapes.js';

function cloth() {
  const sail = new T.PlaneGeometry(1.54, 5.6, 12, 25);
  sail.translate(0.77, -2.8, 0);
  const a = sail.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i),
      y = a.getY(i);
    a.setZ(i, x * 0.093 * Math.cos(x * 7.7 + y * 0.34));
  }
  sail.computeVertexNormals();
  const mat = new T.MeshStandardNodeMaterial({ color: 0x0876b5, side: T.DoubleSide, roughness: 0.83 });
  const u = uv().x,
    v = uv().y;
  const phase = time.mul(windUniforms.speed).mul(0.86).sub(u.mul(6)).add(v.mul(4.7));
  const wave = sin(phase)
    .mul(0.131)
    .add(sin(phase.mul(0.46)).mul(0.176))
    .mul(u)
    .mul(windUniforms.strength);
  mat.positionNode = positionLocal.add(vec3(0, wave.mul(0.27), wave));
  return { sail, mat };
}

function doorSigns() {
  return printShop([
    [
      'campusMark',
      '#0065bd',
      c => {
        if (new URLSearchParams(location.search).get('marks') === '0') return;
        // White, interlocked geometric capitals on a TUM-blue panel.
        c.fillStyle = '#fff';
        c.translate(25, 32);
        for (const [x, y, w, h] of [
          [0, 0, 162, 36],
          [50, 32, 36, 148],
          [126, 32, 36, 148],
          [162, 144, 82, 36],
          [208, 0, 36, 144],
          [244, 0, 206, 36],
          [312, 32, 36, 148],
          [414, 32, 36, 148],
        ])
          c.fillRect(x, y, w, h);
      },
    ],
    [
      'mi',
      '#075887',
      (_, t) => {
        t('MI', 24, 87, 135);
        t('Mathematik', 193, 65, 48);
        t('Informatik', 193, 127, 48);
        t('Boltzmannstraße 3', 30, 206, 35, '#d7e9f2', 400);
      },
    ],
    [
      'slides',
      '#0c4e7a',
      (_, t) => {
        t('Magistrale', 23, 72, 76);
        t('↑    MI     ·     05 – 12', 26, 180, 51, '#def1ff', 400);
      },
    ],
    [
      'hs',
      '#223443',
      (_, t) => {
        t('MI  HS 1', 24, 82, 92);
        t('Friedrich L. Bauer', 27, 178, 44);
      },
    ],
    [
      'hours',
      '#e8e4de',
      (c, t) => {
        t('MI', 20, 38, 53, '#175179');
        c.fillStyle = '#787975';
        for (let j = 0; j < 5; j++) c.fillRect(22, 76 + 31 * j, 260 + (j % 3) * 78, 7);
      },
    ],
  ]);
}

export function miSquare(scene, world, person, printed = true) {
  const kit = fittings(scene, world, 'MI • Boltzmannstraße 3', NF, printed ? doorSigns() : null);
  const { box, pole, solid, sign, shadow } = kit;
  const ground = (u, v) => world.terrain.surfaceAt(...NF.w(u, v));
  const { sail, mat } = cloth();
  const zinc = 0x9ca9aa;
  for (let i = 0; i < 4; i++) {
    const u = 104.16,
      v = -20.92 - i * 6.86,
      y = ground(u, v);
    box(0xb5b3aa, u, y + 0.008, v, 1.36, 0.044, 1.36);
    box(0x60696d, u, y + 0.045, v, 0.35, 0.042, 0.35);
    for (const s of [-1, 1]) for (const k of [-1, 1]) box(zinc, u + 0.122 * s, y + 0.076, v + 0.122 * k, 0.038, 0.045, 0.038);
    pole(zinc, p(u, y, v), p(u, y + 10.92, v), 0.066);
    pole(0x4c555a, p(u + 0.061, y + 0.4, v), p(u + 0.061, y + 10.77, v), 0.012);
    const a = -0.28 - i * 0.09;
    pole(zinc, p(u, y + 10.63, v), p(u + 1.6 * Math.cos(a), y + 10.63, v - 1.6 * Math.sin(a)), 0.021);
    kit.place(sail, 0xffffff, u + 0.05, y + 10.61, v, 1, 1, 1, a, mat);
    solid(u, v, 0.155, 0.155, y, 10.94);
    shadow(u, y + 0.028, v, 0.98, 0.98);
  }

  // Low precast seats along the eastern edge of the grove.
  for (const [k, v] of [-38.4, -47.6, -56.6, -65.6].entries()) {
    const u = 88.98,
      y = ground(u, v);
    for (const half of [-1, 1]) {
      const z = v + half * 1.35;
      box(0xb1a993, u, y + 0.2, z, 0.632, 0.46, 2.677);
      box(0xd4cbb2, u, y + 0.439, z, 0.678, 0.057, 2.688);
      box(0x736e65, u, y + 0.074, z, 0.642, 0.09, 2.638);
      shadow(u, y, z, 1.8, 4.32);
      for (const d of [-1, 1]) box(0xa6a090, u + 0.324, y + 0.26, z + d * 0.97, 0.025, 0.34, 0.029);
    }
    solid(u, v, 0.68, 5.38, y, 0.468);
    if (k % 2 === 0) {
      person?.(kit, k + 2, u + 0.01, y + 0.007, v + 0.77, 0.024);
      person?.(kit, k + 4, u + 0.01, y + 0.007, v - 0.6, -0.13);
      box(0x604129, u, y + 0.66, v - 0.05, 0.22, 0.38, 0.29);
    }
  }

  // Keep the entire open slot in the north porch clear. There is already
  // a waste bin on each side in the OSM prop layer.
  box(0x722517, 57.8, 9.43, -17.77, 5.17, 0.145, 0.22);
  box(0x343b3c, 57.8, 9.32, -17.78, 4.94, 0.085, 0.23);
  kit.lamp(0xffefd0, 57.8, 9.26, -17.81, 3.8, 0.044, 0.18);
  for (const d of [-1, 1]) {
    const x = 57.8 + d * 1.536;
    box(zinc, x, 7.99, -17.726, 0.066, 2.9, 0.13);
    box(0x31393e, x, 6.69, -17.74, 0.078, 0.25, 0.157);
  }
  sign('campusMark', 58.796, 9.71, -17.82, 0.565, 0.272, Math.PI);
  sign('hours', 56, 8.17, -17.773, 0.43, 0.24, Math.PI);
  sign('mi', 59.82, 8.36, -17.767, 0.885, 0.538, Math.PI);
  box(0x163746, 57.8, 9.71, -17.769, 2.88, 0.386, 0.088);
  sign('slides', 57.8, 9.71, -17.819, 1.17, 0.38, Math.PI);
  for (let i = 0; i < 15; i++) box(i % 2 ? 0x4f5355 : 0x74736d, 57.8, 6.601, -17.53 - i * 0.052, 2.94, 0.017, 0.05);
  box(0x273b4b, 85.53, 10.47, 10.41, 0.132, 0.72, 2.36);
  sign('hs', 85.61, 10.47, 10.41, 2.31, 0.69, Math.PI / 2);
  // Low square planters frame the entrance without crossing the porch slot.
  // Position and finish are estimates from the MI exterior view.
  for (const [x, z] of [
    [53.54, -20.4],
    [65.42, -20.4],
  ]) {
    const h = ground(x, z);
    box(0x776b5a, x, h + 0.279, z, 1.08, 0.546, 1.08);
    box(0xbaa78c, x, h + 0.571, z, 1.146, 0.085, 1.146);
    box(0x493729, x, h + 0.616, z, 1.013, 0.034, 1.013);
    shadow(x, h, z, 2.1, 2.1);
    solid(x, z, 1.116, 1.116, h, 0.625);
    for (let i = 0; i < 13; i++) {
      const t = i * 2.4,
        r = 0.12 * Math.sqrt(i);
      const ox = Math.cos(t) * r,
        oz = Math.sin(t) * r;
      const H = 0.35 + (i % 3) * 0.14;
      kit.leaves([0x51672a, 0x849044, 0x9b692a][i % 3], x + ox, h + 0.67 + H * 0.2, z + oz, 0.176, H * 0.6, 0.187, t);
      pole(0xc69b59, p(x + ox, h + 0.63, z + oz), p(x + 1.25 * ox, h + 0.71 + H, z + 1.25 * oz), 0.012);
    }
  }
  // Drain grate and access cover by the curved cladding.
  const u = 100.25,
    v = -16.99,
    y = ground(u, v);
  pole(0x81796a, p(u, y - 0.016, v), p(u, y + 0.027, v), 0.396);
  pole(0x373c40, p(u, y + 0.025, v), p(u, y + 0.034, v), 0.35);
  for (let j = -5; j <= 5; j++) box(0x656566, u + 0.053 * j, y + 0.041, v, 0.034, 0.013, Math.sqrt(0.109 - (0.053 * j) ** 2) * 2);
  for (const [id, x, z, a] of [
    [7, 62.2, -21.2, 0.53],
    [10, 63.31, -21.8, 3.7],
    [9, 62.24, -22.46, -1.03],
    [12, 78.2, -28.3, -0.08],
    [11, 79.48, -28.22, 3.31],
    [8, 74.6, -41.14, 1.08],
    [9, 75, -42.33, -2.19],
    [7, 91.87, 8.51, 0.97],
    [10, 92.63, 7.35, -2.1],
    [8, 104.09, -35.21, -0.79],
    [9, 105.13, -34.07, 2.34],
  ])
    person?.(kit, id, x, ground(x, z), z, a, 0.91 + 0.017 * (id - 7));
  const group = kit.finish();
  return camera => {
    const [u, v] = NF.l(camera.position.x, camera.position.z);
    group.visible = Math.hypot(u - 82, v + 26) < 132 && camera.position.y < 90;
  };
}
