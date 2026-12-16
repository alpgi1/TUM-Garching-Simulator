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
function roundTrip(name, path) {
  test(name, [...path, ...path.slice(0, -1).reverse()]);
}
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
  roundTrip(name, path);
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
  [
    '988708251',
    [
      [273.4, -175.72],
      [289.22, -173.39],
    ],
  ],
  [
    '994971695',
    [
      [301.28, -179.59],
      [317.15, -177.24],
    ],
  ],
  [
    '995228381',
    [
      [296.7, -168.12],
      [296.45, -166.44],
      [294.48, -153.33],
    ],
  ],
  [
    '805139527',
    [
      [251.46, -539.77],
      [249.55, -527.09],
    ],
  ],
  [
    '867520608',
    [
      [275.33, -565.64],
      [276.59, -574.04],
      [257.05, -577.05],
    ],
  ],
  [
    '998471932',
    [
      [276.59, -574.04],
      [280.1, -573.49],
    ],
  ],
  [
    '1366331128',
    [
      [-324.4, -517.47],
      [-339.61, -519.69],
    ],
  ],
  [
    '42703308',
    [
      [547.12, -518.44],
      [551.34, -517.79],
    ],
  ],
])
  roundTrip('OSM ' + id, path);

// Start on the open side of each door approach. A footprint endpoint on
// the glazing is not a valid place for the centre of a player's capsule.
// 1416810385 terminates beyond the modelled north colonnade by 1.26 m.
// The last two spurs serve exits. Never cross the threshold in either direction.
for (const [id, door, ...path] of [
  [1416810365, [299.25, -166.03], [296.45, -166.44]],
  [1416810368, [296.6, -289.27], [295.76, -283.48]],
  [1416810369, [330.37, -292.33], [329.89, -289.07], [328.34, -278.68]],
  [1416810373, [324.59, -334.85], [321.91, -335.23]],
  [1416810374, [320.07, -342.41], [322.82, -341.52]],
  [1416810375, [320.19, -305.43], [317.48, -305.83]],
  [1416810379, [312.05, -210.54], [316.39, -209.89], [321.9, -209.08]],
  [1416810383, [286.5, -231.02], [284.23, -231.37], [281.78, -231.73]],
  [1416810384, [287.09, -234.97], [284.83, -235.31], [282.37, -235.67]],
  [1416810385, [303.67, -336.76], [302.17, -326.54]],
  [1530926057, [295.78, -280.26], [296.25, -283.4]],
  [1530926058, [298.99, -279.78], [299.46, -282.93]],
  [1530926059, [324.6, -276], [325.05, -279.09]],
]) {
  const dx = path[0][0] - door[0],
    dz = path[0][1] - door[1];
  const t = (id === 1416810385 ? 1.84 : 0.67) / Math.hypot(dx, dz);
  assert.ok(t < 1);
  roundTrip('Galileo outdoor approach ' + id, [...path.reverse(), [door[0] + t * dx, door[1] + t * dz]]);
}

// 1416810367 begins inside the glazed lobby. Stay on the street until
// u=74.6, then keep the mapped line through the arcade and both courtyards.
// The closed 1416810356 spur cannot legitimately be reached from this route.
roundTrip(
  'Galileo west arcade to northern colonnade',
  g(
    [68.61, -2.5],
    [68.61, -0.94],
    [72.09, -0.94],
    [74.6, -0.94],
    [74.6, 2.1],
    [129.64, 2.38],
    [129.64, 24.17],
    [143.47, 24.17],
    [159.48, 24.13],
    [173.17, 24.17],
    [173.17, -0.18],
  ),
);
roundTrip(
  'Galileo north entrance to west arcade',
  g(
    [199, 24.17],
    [183.52, 24.17],
    [173.17, 24.17],
    [159.48, 24.13],
    [143.47, 24.17],
    [129.64, 24.17],
    [129.64, 2.38],
    [129.64, -0.24],
  ),
);
roundTrip('Galileo congress east to west', g([129.67, 46.6], [129.67, 24.17], [129.64, 15.77], [129.64, -0.24]));
roundTrip('Galileo hotel east courtyard to glass', g([68.6, 42.71], [68.61, 37.12], [68.61, 26.68], [68.61, 16.45]));
roundTrip('Stellaris south to east', g([-0.3, 23.76], [15.67, 23.76], [27.69, 23.76], [27.69, 43.2]));
roundTrip('Stellaris south to west', g([-0.3, 23.76], [15.67, 23.76], [19.79, 23.76], [19.79, 15.59], [20.96, 12.7], [20.96, -0.3]));

// IAS. Reach the 7.50 m plinth from street level instead of spawning in it.
// Shift 1209056335 away from the recessed glass line at local v=18.9.
function ias(u, v) {
  const a = (8.1 * Math.PI) / 180;
  return [266.8 + u * Math.cos(a) - v * Math.sin(a), -431.5 + u * Math.sin(a) + v * Math.cos(a), 7.5];
}
roundTrip('IAS street steps to main door', [
  [273.22, -404.62],
  [273.89, -409.64],
  ias(10.08, 19.65),
  ias(16.14, 19.65),
  ias(16.16, 19.47),
]);
roundTrip('IAS east stair over terrace to west plaza', [
  [306.14, -424.62],
  ias(39.9, 10),
  [303.88, -408.74, 7.5],
  [303.14, -403.63, 7.5],
  [285.29, -406.31, 7.5],
  [284.14, -408.07, 7.5],
  ias(19.15, 19.65),
  ias(16.14, 19.65),
  ias(10.08, 19.65),
  ias(0, 19.65),
  [259.97, -413.42],
  [245.79, -415.54],
]);

// Follow the architectural plan through the Mensa's north bays and pass
// east of the row of picnic benches on the way to its south entrance.
roundTrip('Mensa north passage to south arcade', [
  [260.87, -609.23],
  W(16, -1),
  W(16, 25.9),
  [257.05, -577.05],
  [255.78, -568.55],
  W(19.1, 34.4),
  W(19.1, 61.5),
  [251.46, -539.77],
  [249.55, -527.09],
]);
roundTrip('Mensa north passage to hall', [
  [260.87, -609.23],
  W(16, -1),
  W(16, 25.9),
  [257.05, -577.05],
  [276.59, -574.04],
  [275.33, -565.64],
]);
roundTrip('Eastern footbridge underpass', [
  [523.77, -522.01],
  [547.12, -518.44],
  [551.34, -517.79],
  [572.08, -516.12],
]);
roundTrip('Metallinnung southern approach to east path', [
  [-341.61, -505.8],
  [-340.22, -515.55],
  [-339.61, -519.69],
  [-324.4, -517.47],
  [-317.2, -516.42],
]);
roundTrip('Metallinnung south facade', [
  [-340.22, -515.55],
  [-339.61, -519.69],
  [-339.51, -520.37],
]);
roundTrip('Metallinnung north facade', [
  [-333.66, -562.66],
  [-335.13, -553.2],
  [-335.64, -549.9],
]);

// StudiTUM. Follow the main recess from the east and the street. Stay west
// of the fixed screen around the escape stairs. Exit spurs stop outside.
roundTrip('StudiTUM entrance steps', [
  [151.48, -411.61],
  [151.39, -411.05],
  [151.34, -410.73],
  [151.3, -410.38],
  [151.13, -409.26],
]);
roundTrip('StudiTUM east path to entrance', [
  [170.1, -408.94],
  [164.19, -409.8],
  [161.53, -410.18],
  [161.41, -409.35],
  [153.7, -410.4],
  [151.34, -410.73],
  [151.3, -410.38],
  [151.13, -409.26],
]);
roundTrip('StudiTUM west path to terrace', [
  [122.77, -415.72],
  [121.81, -409.42],
  [121.45, -407.05],
  [120.52, -401.42],
  [122.21, -401.15],
]);
roundTrip('StudiTUM west screen to exterior landing', [
  [122.77, -415.72],
  [121.81, -409.42],
  [121.45, -407.05],
  [125.21, -406.5],
]);
roundTrip('StudiTUM east yard northern exit', [
  [170.1, -408.94],
  [164.19, -409.8],
  [163.56, -405.87],
  [161.64, -406.19],
]);
roundTrip('StudiTUM east yard southern exit', [
  [170.1, -408.94],
  [164.19, -409.8],
  [163.56, -405.87],
  [162.98, -401.77],
  [161.13, -402.06],
]);
