// OSM centres and way outlines, December 2026. Units and projection match
// tools/config.mjs latLonToWorld. Keep OSM IDs to audit against newer surveys.
import { fitCampusBoards, campusPrints } from './campusBoards.js';
import { fittings } from './fittings.js';
import { point as p } from './shapes.js';

export const bollards = [
  [307870184, 485.09, -527.32, 'removable', ''],
  [337831508, -12.22, -646.16, 'fixed', ''],
  [2104013224, 89.15, 163.35, 'removable', ''],
  [2105456478, 76.37, 221.86, 'removable', ''],
  [2105456486, 139.71, 63.38, 'post', ''],
  [2105456507, 171.19, -35.71, 'fixed', ''],
  [2105456524, 136.21, 77.4, 'post', ''],
  [2105456525, 175.2, -34.9, 'removable', ''],
  [2105456530, 145.31, 69.74, 'removable', ''],
  [2105456539, -149.51, 176.72, 'rising', ''],
  [2105456568, 138.28, 68.21, 'removable', ''],
  [2105456582, 137.26, 73.21, 'post', ''],
  [2105600131, 166.36, 69.3, 'removable', ''],
  [2105841265, -143.52, 139.97, 'rising', ''],
  [12582412980, 87.14, 172.36, 'removable', ''],
  [12618714065, 177.99, 239.9, 'removable', 'red'],
  [12585377929, -196.23, -558.86, 'removable', ''],
  [12585377930, -199.54, -535.13, 'removable', ''],
  [12585391585, -343.09, -494.07, 'fixed', ''],
  [12585616108, -234.32, -513.43, 'removable', 'grey'],
  [12585616109, -231.63, -530.59, 'removable', 'grey'],
  [12585616110, -237.3, -494.37, 'removable', 'grey'],
  [12585616111, -317.2, -516.42, 'removable', 'grey'],
  [12600998226, -298.2, -384.18, 'removable', ''],
  [12601261514, -187.28, -474.87, 'fixed', ''],
  [12601271190, -192.97, -475.6, 'fixed', ''],
  [12604057729, -341.53, -440.56, 'removable', ''],
  [12604057905, -332.34, -439.29, 'foldable', ''],
  [12604062357, -344.55, -421.54, 'foldable', ''],
  [12635950405, -296.27, -562.81, 'removable', ''],
  [12652538639, -235.57, -481.64, 'removable', ''],
  [9094361464, -23.26, -647, 'fixed', ''],
  [12598874299, 75.83, -434.22, 'removable', ''],
  [12917480743, 368.65, -678.26, 'removable', ''],
  [8927576249, -129.14, -280.65, 'fixed', ''],
  [8927576251, -116.98, -279.29, 'fixed', ''],
];

// Covered stands in the point pack, excluding racks already below a structure.
// Way, centre, roof length and depth, plan angle (radians).
export const shelters = [
  [294716192, 259.05, 230.39, 3.18, 2.52, 0.342],
  [1359378161, -458.25, -156.9, 7.06, 3.56, 1.425],
  // Only cover the modelled row of racks inside the larger surveyed compound.
  [1289405436, 313.82, -504.06, 18.16, 3.16, -0.14],
];

export function bollard(k, t, x, z, kind, colour) {
  const y = t.surfaceAt(x, z),
    retract = kind === 'rising';
  const h = retract ? 0.65 : 0.91,
    r = retract ? 0.117 : 0.047;
  function sleeve(c, b, e, radius) {
    k.pole(c, p(x, y + b, z), p(x, y + e, z), radius);
  }
  sleeve(0x505957, -0.048, 0.047, r * 1.72);
  sleeve(colour === 'red' ? 0xae3934 : 0x9ca5a5, 0.04, h, r);
  sleeve(0x535f64, h, h + 0.026, r);
  if (colour !== 'grey') {
    sleeve(0xf5ebd6, h - 0.218, h - 0.039, r + 0.001);
    sleeve(0xb3352b, h - 0.174, h - 0.081, r + 0.002);
  }
  if (kind === 'foldable' || kind === 'removable') k.box(0x495457, x, y + 0.134, z + r, 0.049, 0.079, 0.031);
  k.shadow(x, y, z, 0.54, 0.54);
  k.solid(x, z, r * 2, r * 2, y, h);
}

export function cycleRoof(k, t, x, z, length, depth, a) {
  const y = t.surfaceAt(x, z) + 2.53;
  const offset = (u, v) => [x + Math.cos(a) * u + Math.sin(a) * v, z - Math.sin(a) * u + Math.cos(a) * v];
  const bays = Math.ceil(length / 4.5);
  for (let i = 0; i <= bays; i++) {
    const u = (length - 0.46) * (i / bays - 0.5);
    for (const d of [-1, 1]) {
      const [px, pz] = offset(u, d * (depth / 2 - 0.17)),
        ground = t.surfaceAt(px, pz);
      k.pole(0x6a7778, p(px, ground - 0.05, pz), p(px, y, pz), 0.047);
      k.solid(px, pz, 0.105, 0.105, ground, y - ground);
      k.shadow(px, ground, pz, 0.61, 0.61);
    }
    const [px, pz] = offset(u, 0);
    k.box(0x617073, px, y - 0.081, pz, 0.077, 0.103, depth, a);
  }
  k.box(0x879594, x, y, z, length, 0.074, depth, a);
  k.solid(x, z, length, depth, y - 0.12, 0.17, a);
  for (const d of [-1, 1]) {
    const [px, pz] = offset(0, (depth / 2) * d);
    k.box(0x647373, px, y, pz, length, 0.17, 0.067, a);
  }
  const ribs = Math.ceil(length / 0.75);
  for (let i = 0; i <= ribs; i++) {
    const [px, pz] = offset((length - 0.06) * (i / ribs - 0.5), 0);
    k.box(0xacb9b8, px, y + 0.047, pz, 0.038, 0.024, depth, a);
  }
}

export function stone(k, t, x, z) {
  const y = t.surfaceAt(x, z);
  k.leaves(0x938776, x, y + 0.63, z, 0.58, 0.95, 0.46, -0.51);
  k.shadow(x, y, z, 1.81, 1.51);
  k.solid(x, z, 0.88, 0.68, y, 1.47, -0.51);
}

export function flagpole(k, t, x, z, h = 9.6) {
  const y = t.surfaceAt(x, z);
  k.pole(0xa6abad, p(x, y - 0.14, z), p(x, y + h, z), 0.057);
  k.pole(0x707c80, p(x, y - 0.02, z), p(x, y + 0.36, z), 0.102);
  k.pole(0xd0b96f, p(x, y + h, z), p(x, y + h + 0.099, z), 0.082);
  k.box(0x8e9694, x, y + 1.29, z + 0.08, 0.045, 0.15, 0.099);
  k.pole(0xd4cab3, p(x, y + 1.29, z + 0.115), p(x, y + h - 0.06, z + 0.079), 0.009);
  k.shadow(x, y, z, 0.79, 0.79);
  k.solid(x, z, 0.17, 0.17, y, h);
}

export function streetPieces(scene, world, printed = true) {
  const atlas = printed ? campusPrints() : null;
  const groups = new Map(),
    t = world.terrain;
  function batch(x, z) {
    const ix = Math.floor(x / 96),
      iz = Math.floor(z / 96),
      key = ix + '/' + iz;
    if (!groups.has(key))
      groups.set(key, { kit: fittings(scene, world, 'Street details ' + key, null, atlas), x: 96 * ix + 48, z: 96 * iz + 48 });
    return groups.get(key).kit;
  }
  for (const [, x, z, kind, colour] of bollards) bollard(batch(x, z), t, x, z, kind, colour);
  for (const [, x, z, w, d, a] of shelters) cycleRoof(batch(x, z), t, x, z, w, d, a);
  // Stone artworks 2104752093, 7826902589. Approximate volumes only.
  for (const [x, z] of [
    [-130.91, -98.04],
    [-78.65, -168.6],
  ])
    stone(batch(x, z), t, x, z);
  // OSM 12585584851–53. Leave the halyards bare until a dated photo confirms display.
  for (const [x, z] of [
    [-216.48, -479.69],
    [-220.75, -480.2],
    [-224.3, -480.81],
  ])
    flagpole(batch(x, z), t, x, z);
  fitCampusBoards(batch, t);
  const chunks = [...groups.values()].map(({ kit, x, z }) => [kit.finish(), x, z]);
  return ({ position: p }) => {
    for (const [group, x, z] of chunks) group.visible = p.y < 90 && Math.hypot(p.x - x, p.z - z) < 157;
  };
}
