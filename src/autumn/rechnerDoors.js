// The two Magistrale doors of 00.05.011. The eastern one carries the hanging
// abacus. Positions of the bead groups follow the visitor's front-on photograph.
import * as T from 'three/webgpu';
import { NF, FLOOR as F, N_BACK as Z } from '../world/magistrale.js';
import { RECHNER } from '../world/rechner.js';
import { fittings } from './fittings.js';
import { batch, point as p } from './shapes.js';

const half = RECHNER.width / 2;
const steel = 0x58656a,
  seam = 0x263339,
  nickel = 0xb9c2c2,
  blueGrey = 0xe9f9ff;
const glass = new T.MeshStandardNodeMaterial({ transparent: true, opacity: 0.14, depthWrite: false, roughness: 0.12 });
const bead = new T.SphereGeometry(1, 16, 10);
// The gallery is in shade. Bake the soft overhead reflection into the wood
// so the individual beads keep their round profiles at the low lighting preset.
const wood = new T.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.48 });
const tones = [];
for (let i = 0; i < bead.attributes.normal.count; i++) {
  const normal = p(0, 0, 0).fromBufferAttribute(bead.attributes.normal, i);
  const dot = Math.max(0, -0.29 * normal.x + 0.49 * normal.y + 0.82 * normal.z);
  const shade = 0.41 + 0.85 * dot ** 2 + 0.55 * dot ** 14;
  tones.push(shade, shade, shade);
}
bead.setAttribute('color', new T.Float32BufferAttribute(tones, 3));

function abacus({ box, place, pole }, u) {
  const x = u + 0.027,
    y = F + 2.384,
    z = Z + 0.061;
  const oak = 0x935533;
  box(0x424044, x, y + 0.645, z, 1.305, 1.29, 0.046);
  for (const s of [-1, 1]) {
    const hanger = x + s * 0.39;
    pole(steel, p(hanger, y + 1.314, z + 0.08), p(hanger, F + 4.19, z + 0.08), 0.0045);
    box(nickel, hanger, y + 1.321, z + 0.08, 0.047, 0.032, 0.039);
    box(oak, x + s * 0.633, y + 0.652, z + 0.085, 0.042, 1.31, 0.214);
    box(0xba7b42, x + s * 0.619, y + 0.65, z + 0.195, 0.012, 1.3, 0.011);
  }
  for (const [h, width] of [
    [0.021, 0.042],
    [0.923, 0.028],
    [1.283, 0.042],
  ]) {
    box(oak, x, y + h, z + 0.086, 1.24, width, 0.213);
    box(0xd19356, x, y + h + width / 2 - 0.006, z + 0.198, 1.24, 0.009, 0.009);
  }
  // Each wire has one bead above the divider and four below it.
  const groups = [
    [1.143, 0.778, 0.479, 0.306, 0.133],
    [1.022, 0.819, 0.649, 0.478, 0.133],
    [1.143, 0.651, 0.479, 0.306, 0.133],
    [1.143, 0.651, 0.479, 0.306, 0.133],
  ];
  const hues = [0xc68242, 0xba7135, 0xbf7a3a, 0xb06a37];
  groups.forEach((levels, i) => {
    const a = x + (i - 1.5) * 0.251;
    pole(nickel, p(a, y + 0.042, z + 0.118), p(a, y + 1.278, z + 0.118), 0.011);
    levels.forEach((h, j) => {
      place(bead, 0x19191a, a + 0.012, y + h - 0.024, z + 0.024, 0.092, 0.09, 0.003);
      place(bead, hues[(i + 3 * j) % 4], a, y + h, z + 0.118, 0.083, 0.082, 0.083, 0, wood);
    });
  });
}

// Original campus posters and a stylised reflection of the opposing gallery.
function notices(right) {
  return [
    right ? 'rechMath' : 'rechStudy',
    '#838782',
    (c, t) => {
      c.save();
      c.scale(1, 0.75);
      c.fillStyle = '#cacbc2';
      c.fillRect(0, 0, 500, 325);
      const poster = (x, y, w, h, bg, title, ink, size) => {
        c.fillStyle = '#666862';
        c.fillRect(x + 3, y + 4, w, h);
        c.fillStyle = bg;
        c.fillRect(x, y, w, h);
        t(title, x + 6, y + size * 0.76, size, ink, 700);
        c.fillStyle = ink;
        for (let j = 0; j < 4; j++) c.fillRect(x + 6, y + h - 22 + j * 4, (w - 12) * (0.53 + 0.145 * (j % 3)), 2);
      };
      if (right) {
        poster(6, 115, 131, 176, '#b82f54', 'Mathe', '#f7e2bb', 28);
        poster(138, 109, 119, 178, '#4fc3c0', 'Code', '#b1203c', 35);
        t('mit', 145, 181, 31, '#b1203c');
        t('uns!', 145, 217, 33, '#b1203c');
        poster(386, 119, 107, 149, '#ba3441', 'MI', '#fff3d4', 25);
        t('π', 406, 198, 66, '#fff3d4');
        for (let i = 0; i < 5; i++) {
          c.beginPath();
          c.ellipse(70, 206, 47, 19, i * 0.7, 0, Math.PI * 2);
          c.strokeStyle = '#ffa0a1';
          c.lineWidth = 2;
          c.stroke();
        }
        for (const [x, w] of [
          [36, 67],
          [112, 61],
          [384, 85],
        ])
          poster(x, 15, w, 80, '#e6e9dc', 'MI', '#2f5266', 17);
      } else {
        poster(147, 114, 114, 177, '#f1f1e7', 'Erste Hilfe', '#228568', 16);
        c.fillStyle = '#228568';
        c.fillRect(171, 152, 64, 61);
        c.fillStyle = '#fff';
        c.fillRect(196, 161, 13, 44);
        c.fillRect(181, 176, 43, 13);
        poster(264, 117, 127, 171, '#faf9f2', 'PGdP', '#246498', 32);
        poster(395, 121, 99, 162, '#f4e3bf', 'CAMPUS', '#8a3135', 18);
        for (const x of [266, 398])
          for (let i = 0; i < 7; i++) {
            c.fillStyle = i % 2 ? '#818388' : '#556e7a';
            c.fillRect(x + 6, 172 + i * 8, 68 - (i % 3) * 7, 3);
          }
      }
      const reflection = c.createLinearGradient(0, 0, 0, 264);
      reflection.addColorStop(0, 'rgba(40,52,61,.38)');
      reflection.addColorStop(0.4, 'rgba(230,239,236,.31)');
      reflection.addColorStop(1, 'rgba(128,156,160,.08)');
      c.fillStyle = reflection;
      c.fillRect(0, 0, 500, 325);
      c.fillStyle = 'rgba(255,251,213,.29)';
      for (let i = 0; i < 7; i++) c.fillRect(8 + i * 78, 57, 65, 57);
      c.fillStyle = 'rgba(52,70,76,.32)';
      for (const y of [114, 219]) c.fillRect(0, y, 500, 5);
      c.restore();
    },
  ];
}

export const doorPrints = [
  notices(false),
  notices(true),
  [
    'rechName',
    '#cedce1',
    (c, t) => {
      c.save();
      c.scale(1, 2.7);
      c.fillStyle = '#154c73';
      c.fillRect(2, 7, 64, 69);
      c.fillStyle = '#eff6fa';
      c.fillRect(12, 21, 44, 28);
      c.fillRect(26, 51, 16, 6);
      c.fillRect(20, 57, 28, 5);
      t('RECHNERHALLE', 86, 44, 50, '#182933', 700);
      c.restore();
    },
  ],
  [
    'rechFiles',
    '#e9ede7',
    (c, t) => {
      t('00.05.011', 21, 33, 40, '#203847');
      t('PGdP', 363, 33, 35, '#0d537e');
      for (let i = 0; i < 10; i++)
        for (let j = 0; j < 3; j++) {
          c.fillStyle = i ? '#757477' : '#37546a';
          c.fillRect(23 + j * 159, 65 + i * 16, 116 - ((i * j) % 4) * 8, 5);
        }
    },
  ],
];

function cases({ box, sign, pole, solid }, u) {
  for (const i of [0, 1]) {
    const x = u - 3.99 + i * 1.83,
      y = F + 1.601;
    box(steel, x, y, Z + 0.103, 1.82, 1.238, 0.182);
    box(seam, x, y, Z + 0.195, 1.767, 1.164, 0.018);
    sign(i ? 'rechMath' : 'rechStudy', x, y, Z + 0.208, 1.733, 1.115);
    for (const side of [-1, 1]) {
      box(steel, x + side * 0.89, y, Z + 0.211, 0.036, 1.216, 0.099);
      box(steel, x, y + side * 0.588, Z + 0.211, 1.813, 0.052, 0.098);
      box(nickel, x, y + side * 0.588 + 0.019, Z + 0.261, 1.813, 0.008, 0.006);
      box(0xa6c8c9, x + side * 0.432, y, Z + 0.229, 0.86, 1.122, 0.008, 0, glass);
      for (const h of [-0.495, 0.491]) {
        const a = p(x + side * 0.348, y + h, Z + 0.234);
        pole(seam, a, p(a.x, a.y, Z + 0.248), 0.018);
      }
    }
    box(nickel, x, y, Z + 0.237, 0.008, 1.119, 0.007);
    solid(x, Z + 0.13, 1.82, 0.26, F + 0.981, 1.24);
  }
}

// The label and handle on each moving leaf rotate about the hinge with it.
function leaf(parent, atlas, side, height) {
  const b = batch(),
    dir = -side;
  const pivot = new T.Group();
  parent.add(pivot);
  pivot.position.set(side * half, 0, 0);
  const mid = (dir * half) / 2;
  b.box(seam, mid, height / 2, 0, half, height, 0.044);
  // Overlap the centre joint from the room side. Two exactly flush planes
  // can leave a bright line at the seam once the world transform is applied.
  if (side === 1) b.box(seam, -half, height / 2, -0.031, 0.025, height, 0.008);
  const signs = [];
  for (const face of [-1, 1]) {
    b.box(blueGrey, mid, height / 2, face * 0.024, half - 0.015, height - 0.026, 0.008);
    const x = dir * (half - 0.111);
    if (side === 1) {
      b.box(steel, x, 1.057, face * 0.036, 0.055, 0.253, 0.021, 0, 0.009);
      b.rod(0x434a46, p(x, 1.092, face * 0.04), p(x, 1.092, face * 0.104), 0.022);
      b.rod(nickel, p(x - 0.01, 1.092, face * 0.103), p(x + 0.139, 1.092, face * 0.106), 0.016);
      b.rod(seam, p(x, 0.988, face * 0.049), p(x, 0.988, face * 0.055), 0.012);
    } else {
      b.box(steel, x, 1.055, face * 0.039, 0.034, 0.176, 0.022, 0, 0.008);
    }
    for (const y of [0.265, 1.033, height - 0.257]) b.rod(nickel, p(0, y - 0.037, face * 0.016), p(0, y + 0.045, face * 0.016), 0.021);
  }
  signs.push(
    side === 1
      ? { key: 'rechName', x: mid - 0.012, y: 1.662, z: 0.03, w: 0.949, h: 0.17, turn: 0 }
      : { key: 'rechFiles', x: dir * (half - 0.256), y: 1.612, z: 0.03, w: 0.426, h: 0.291, turn: 0 },
  );
  b.mesh('00.05.011 • door leaf', pivot);
  if (atlas) pivot.add(atlas.panels(signs));
  return pivot;
}

function entrance(kit, atlas, { u, height }) {
  const { box, sign, shadow } = kit;
  for (const side of [-1, 1]) {
    box(steel, u + side * (half + 0.038), F + height / 2, Z, 0.076, height, 0.189);
    box(0x899193, u + side * (half + 0.066), F + height / 2, Z + 0.098, 0.012, height, 0.009);
  }
  box(steel, u, F + height + 0.037, Z, RECHNER.width + 0.151, 0.074, 0.189);
  box(0x39464d, u, F + 0.006, Z, RECHNER.width, 0.012, 0.199);
  shadow(u, F, Z + 0.11, 2.96, 0.72);
  // Room plaque on the interior above each opening.
  sign('room5011', u, F + height + 0.39, Z - 0.122, 1.151, 0.562, Math.PI);
  box(steel, u + 1.246, F + 1.633, Z + 0.082, 0.216, 0.121, 0.038);
  box(0xe4e7e1, u + 1.246, F + 1.61, Z + 0.11, 0.189, 0.055, 0.022);
  box(nickel, u + 1.32, F + 1.38, Z + 0.059, 0.356, 0.264, 0.07);
  sign('rechFiles', u + 1.32, F + 1.38, Z + 0.097, 0.323, 0.224);
  const frame = new T.Group();
  frame.position.set(u, F, Z);
  kit.group.add(frame);
  const left = leaf(frame, atlas, -1, height),
    right = leaf(frame, atlas, 1, height);

  let progress = 0;
  return (x, z, cameraX, cameraZ, dt, withinFloor) => {
    const d = Math.hypot(x - u, z - Z);
    // Keep the doorway clear while the camera is still on the opposite side
    // or passing the open leaves. A camera on its own cannot trigger a door.
    const crossing = (z - Z) * (cameraZ - Z) < 0 && Math.abs(x + ((cameraX - x) * (Z - z)) / (cameraZ - z) - u) < half + 0.16;
    const nearLeaf = progress > 0 && Math.abs(cameraX - u) < half + 0.24 && cameraZ > Z - 1.28 && cameraZ < Z + 0.26;
    const open = withinFloor && (d < (progress > 0 ? 2.54 : 2.33) || (progress > 0 && crossing) || nearLeaf);
    // A teleport onto the sill needs immediate clearance.
    const t = open ? Math.min(1, progress + dt / 0.29) : Math.max(0, progress - dt / 0.55);
    progress = open ? Math.max(t, T.MathUtils.smoothstep(2.33 - d, 0.17, 1.23)) : t;
    const turn = (T.MathUtils.smoothstep(progress, 0, 1) * Math.PI) / 2;
    left.rotation.y = turn;
    right.rotation.y = -turn;
    return progress > 0;
  };
}

export function rechnerDoors(parent, world, atlas) {
  const kit = fittings(parent, world, 'MI • Rechnerhalle entrances', NF, atlas);
  const [west, east] = RECHNER.doors;
  let start = 19.3;
  for (const end of [west.u - half, east.u - half, 37.9]) {
    kit.box(0x42494e, (start + end) / 2, F + 0.056, Z + 0.045, end - start, 0.112, 0.09);
    start = end + 2 * half;
  }
  for (const x of [26.56, 36.16]) {
    kit.pole(0xf1eee6, p(x, F, Z - 0.011), p(x, F + 4.179, Z - 0.011), 0.181);
    kit.pole(steel, p(x, F, Z - 0.011), p(x, F + 0.105, Z - 0.011), 0.188);
    kit.solid(x, Z + 0.08, 0.369, 0.181, F, 4.18);
  }
  cases(kit, east.u);
  abacus(kit, east.u);
  const shutters = RECHNER.doors.map(d => entrance(kit, atlas, d));
  const group = kit.finish();
  function update(camera, dt = 0, player) {
    const point = player?.body?.pos ?? camera.position;
    const [x, z] = NF.l(point.x, point.z);
    const [cameraX, cameraZ] = NF.l(camera.position.x, camera.position.z);
    const onFloor = !!player?.body && !player.free && point.y >= F - 0.5 && point.y < F + RECHNER.height;
    let open = false;
    for (const move of shutters) if (move(x, z, cameraX, cameraZ, dt, onFloor)) open = true;
    return open;
  }
  return { group, update };
}
