// October understory. The bake owns spacing and routes. A separate seed
// per plant keeps its crown unchanged when a neighbouring plot is edited.
import { fittings } from './fittings.js';
import { point as p, random } from './shapes.js';

const foliage = [
  [0x424f30, 0x687d3b, 0x8b9b48],
  [0x544731, 0x9a5832, 0xbc743c],
  [0x314635, 0x49654c, 0x698559],
  [0x736538, 0xa39252, 0xc0ad66],
];
const flowers = [0xc77631, 0xb56577, 0xe6d7bc];

function understory(k, [type, x, y, z, r, id], seed) {
  const rng = random(seed ^ id ^ Math.round(100 * x + 7300 * z));
  const pot = type === 'pot',
    bed = type === 'bed' || pot;
  const species = Math.floor(rng() * 4),
    colors = foliage[species];
  const scale = type === 'scrub' ? 0.93 : r,
    height = bed ? 0.32 : (0.7 + 0.66 * rng()) * scale;
  const count = pot ? 18 : bed ? 6 : 11;
  k.shadow(x, y, z, scale * 2.7, scale * 2.4);
  if (pot) {
    k.solid(x, z, r * 1.74, r * 1.74, y, 0.45);
    const rim = id % 2 ? 0xa9a396 : 0x9e6248;
    for (const [a, b, size, c] of [
      [-0.08, 0.4, 0.96, rim],
      [0.4, 0.46, 1, rim],
      [0.46, 0.47, 0.89, 0x51402c],
    ])
      k.pole(c, p(x, y + a, z), p(x, y + b, z), r * size);
    y += 0.47;
  }
  const mark = flowers[id % 3];
  for (let i = 0; i < count; i++) {
    const angle = i * 2.4 + rng() * 0.16;
    const d = scale * (pot ? 0.62 + 0.13 * rng() : 0.64 * Math.sqrt(i / count));
    const u = x + d * Math.cos(angle),
      v = z + d * Math.sin(angle);
    const h = height * (0.84 + 0.25 * rng() - (0.39 * i) / count);
    if (bed) {
      k.leaves(i % 2 ? 0x68783c : 0x586633, u, y + h * 0.45, v, 0.142, h * 0.73, 0.109, angle);
      if (i % 3) k.leaves(mark, u, y + h, v, 0.085, 0.057, 0.079, angle);
    } else {
      const w = scale * (0.29 + rng() * 0.18),
        t = species === 2 ? 0.79 : 0.54;
      k.leaves(colors[i % 2], u, y + h * 0.45, v, w, h * t, w * 0.8, angle);
      k.leaves(colors[1 + (i % 2)], u, y + h * (t + 0.25), v, w * 0.67, h * 0.31, w * 0.71, angle + 0.7);
    }
  }
}

// The east rotunda of building 5701 has wires on curved stanchions and
// deciduous climbers. Its plant species is unknown. See the two photo records.
function trellis(k, seed) {
  const rng = random(seed),
    steel = 0x46575a;
  const at = (a, h, r = 8.36) => p(161.45 + r * Math.cos(a), 10.18 + h, -88.52 + r * Math.sin(a));
  for (let i = 0; i < 13; i++) {
    const a = -1.38 + i * 0.24;
    k.pole(steel, at(a, 0), at(a, 2.38), 0.048);
    k.pole(steel, at(a, 2.38), at(a, 2.66, 8.17), 0.046);
    k.pole(steel, at(a, 2.66, 8.17), at(a, 2.73, 7.88), 0.045);
    if (i === 12) break;
    for (const h of [1.01, 1.51, 2.01, 2.36]) k.pole(steel, at(a, h), at(a + 0.24, h), 0.014);
    if (i === 3 || i === 7) continue;
    let last = at(a, 0);
    for (let j = 0; j < 20; j++) {
      const t = j / 19,
        h = Math.min(2.42, t * 4.25) + 0.12 * Math.sin(13 * t);
      const q = at(a + 0.15 * t * t + 0.029 * Math.sin(15 * t), h, 8.42 + 0.06 * Math.sin(17 * t));
      k.pole(0x584638, last, q, 0.033);
      if (rng() < 0.8) k.leaves(foliage[i % 3][1 + (j % 2)], q.x, q.y, q.z, 0.23, 0.21, 0.27, t);
      if (j % 4 === 0) {
        const end = at(a + 0.09 + 0.14 * t * t, h - 0.25, 8.49);
        k.pole(0x584638, q, end, 0.018);
        k.leaves(0x878b45, end.x, end.y, end.z, 0.17, 0.24, 0.14, t);
      }
      last = q;
    }
  }
}

export function planting(scene, world, data) {
  const tiles = new Map(),
    cell = 88;
  function tile(x, z) {
    const a = Math.floor(x / cell),
      b = Math.floor(z / cell),
      key = a + ':' + b;
    if (!tiles.has(key))
      tiles.set(key, { x: (a + 0.5) * cell, z: (b + 0.5) * cell, k: fittings(scene, world, 'October garden ' + key, null, null) });
    return tiles.get(key).k;
  }
  for (const item of data.items) understory(tile(item[1], item[3]), item, data.seed);
  // Reuse the base hedge's elevation and leave its existing collider alone.
  for (const [x, z, a, b, y, h, height] of data.hedges) {
    const n = Math.ceil(Math.hypot(a - x, b - z) / 0.64),
      rng = random(data.seed ^ Math.floor(x * 103 + z * 79));
    const colors = foliage[rng() < 0.4 ? 1 : 0];
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        u = x + (a - x) * t,
        v = z + (b - z) * t;
      tile(u, v).leaves(
        colors[1 + (i % 2)],
        u,
        Math.min(y, h) + height - 0.095 + rng() * 0.071,
        v,
        0.42,
        0.18,
        0.352,
        Math.atan2(z - b, a - x),
      );
    }
  }
  trellis(tile(167, -89), data.seed);
  for (const t of tiles.values()) {
    t.group = t.k.finish();
    delete t.k;
  }
  return ({ position: { x, y, z } }) => {
    for (const t of tiles.values()) {
      const dx = Math.max(0, Math.abs(x - t.x) - cell / 2),
        dz = Math.max(0, Math.abs(z - t.z) - cell / 2);
      t.group.visible = dx * dx + dz * dz + (y - 6) ** 2 < 120 ** 2;
    }
  };
}
