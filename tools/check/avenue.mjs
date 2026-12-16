import { galFrame, galileo } from '../../src/autumn/galileo.js';
import { W } from '../../src/world/mensa.js';
import { dining } from '../../src/autumn/dining.js';
import { faculty } from '../../src/autumn/faculty.js';
import assert from 'node:assert/strict';
import { loadWorld } from './world.mjs';
import { Body } from '../../src/player/body.js';
import * as T from 'three/webgpu';

const { world } = loadWorld();
const scene = new T.Group();
faculty(scene, world, null, null);
const traveler = new Body(world);

function test(name, points) {
  const [x, z] = points[0];
  traveler.place(x, world.support(x, z, 7), z);
  const p = traveler.pos;
  let length = 0,
    headroom = Infinity;
  for (const [a, b, y] of points.slice(1)) {
    let budget = 60 + Math.hypot(a - p.x, b - p.z) * 23;
    while (true) {
      const dx = a - p.x,
        dz = b - p.z,
        l = Math.hypot(dx, dz);
      if (l < 0.09) break;
      const last = p.clone();
      traveler.update(1 / 60, { x: dx / l, z: dz / l, run: true, jump: false });
      length += last.distanceTo(p);
      assert.ok(--budget > 0, name + ' blocked at ' + p.toArray() + ' trying to reach ' + [a, b]);
      assert.ok(Math.abs(last.y - p.y) < 0.31, 'floor discontinuity ' + p.toArray());
      if (Math.floor(budget) % 6 === 0) {
        assert.ok(!world.indoors(p.x, p.y + 0.95, p.z), 'in roof at ' + p.toArray());
        headroom = Math.min(headroom, world.headroom(p.x, p.y + 0.1, p.z, 10) + 0.1);
      }
    }
    if (y !== undefined) assert.ok(Math.abs(p.y - y) < 0.05, 'wrong floor at ' + p.toArray());
  }
  assert.ok(headroom > 1.91);
  console.log(name, length.toFixed(1) + ' m, minimum clearance ' + (headroom === Infinity ? '>10' : headroom.toFixed(2)) + ' m');
}
test('MW east court to west footway and back', [
  [207, -275.55],
  [185, -275.55, 6.01],
  [175, -272.45],
  [-21, -272.45, 6.01],
  [-25, -273.86, 6.01],
  [-31, -273.75, 6.01],
  [-37, -273.67],
  [-51.6, -270.1],
  [-37, -273.67],
  [-31, -273.75, 6.01],
  [-25, -273.86, 6.01],
  [-21, -272.45, 6.01],
  [176, -272.45],
  [185, -275.55],
  [207, -275.55],
]);
test('MW work tables', [
  [204, -275.55],
  [192, -275.55],
  [188, -273, 6.01],
  [189, -275.55],
  [205, -275.55],
]);

dining(scene, world, null, false);
galileo(scene, world, null, false);
const g = (...pairs) => pairs.map(([u, v]) => galFrame.w(u, v));
const s = (...pairs) =>
  pairs.map(([u, v]) => {
    const a = (8.15 * Math.PI) / 180;
    return [143.45 + u * Math.cos(a) + v * Math.sin(a), -404.1 + u * Math.sin(a) - v * Math.cos(a)];
  });
for (const [name, path] of [
  ['StudiTUM covered terrace to west path', [...s([-22, -1.2], [-18.4, -1.2], [-18.4, -5.45], [-23, -5.45])]],
  ['Mensa north hall', [W(16, -1), W(16, 25.9), W(39, 25.9)]],
  ['Mensa south arcade', [W(26, 77), W(26, 61)]],
  ['Galileo west arcade', g([74.4, 2.1], [125, 2.1])],
  ['Galileo north colonnade', g([162, 1.9], [180, 1.9])],
  ['Galileo south passage', g([-1, 24], [19, 24])],
  ['Galileo east passage', g([27.5, 23], [27.5, 44])],
  ['Galileo centre passage', g([141, 20], [162, 20])],
  ['Galileo north passage', g([181, 24], [200, 24])],
  ['Galileo congress', g([134, 27], [134, 44])],
  ['Galileo Stellaris', g([23, -1], [23, 14])],
]) {
  test(name, [...path, ...path.slice(0, -1).reverse()]);
}

// Mapped centrelines in world metres. © OpenStreetMap contributors (ODbL).
for (const [id, path] of [
  [
    '983606064',
    [
      [323.88, -348.95],
      [322.82, -341.52],
      [321.91, -335.23],
      [321.75, -334.09],
    ],
  ],
  [
    '988708246',
    [
      [318.12, -310.33],
      [317.48, -305.83],
      [315.82, -294.48],
    ],
  ],
  [
    '988708248',
    [
      [305.48, -282.03],
      [299.46, -282.93],
      [296.25, -283.4],
      [295.76, -283.48],
      [292.24, -283.99],
      [289.65, -284.38],
    ],
  ],
  [
    '988708249',
    [
      [311.92, -325.09],
      [302.17, -326.54],
      [296.08, -327.44],
    ],
  ],
  [
    '988708250',
    [
      [323.2, -217.71],
      [317.67, -218.53],
      [307.34, -220.06],
    ],
  ],
  [
    '995228386',
    [
      [332.23, -278.1],
      [328.34, -278.68],
      [325.05, -279.09],
      [316.45, -280.44],
    ],
  ],
  [
    '1416810356',
    [
      [283.58, -227.1],
      [285.69, -226.78],
    ],
  ],
  [
    '1416810371',
    [
      [333.77, -288.5],
      [329.89, -289.07],
      [318.01, -290.83],
    ],
  ],
  [
    '1416810377',
    [
      [317.67, -218.53],
      [316.39, -209.89],
    ],
  ],
  [
    '1290354326',
    [
      [151.34, -410.73],
      [151.3, -410.38],
      [151.13, -409.26],
    ],
  ],
])
  test('OSM ' + id, [...path, ...path.slice(0, -1).reverse()]);
