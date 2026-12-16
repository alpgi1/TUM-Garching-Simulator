// Subterranean island at Garching-Forschungszentrum. Reference dimensions,
// pictures, and estimates are described in docs/buildings/u6.md.
import * as T from 'three/webgpu';
import { abs, cos, cameraPosition, vec3, texture, mix, positionWorld, smoothstep, normalWorldGeometry } from 'three/tsl';
import { floorY, stationFrame, below, trainAt, lowerFlight, fromEnd } from '../world/platform.js';
import { fittings } from './fittings.js';
import { point } from './shapes.js';
import { platformPrint } from './platformPrint.js';
import { metro } from './metro.js';

const metal = 0x9d9b91,
  tile = 0xaba69d,
  ceramic = 0xe4e0d7,
  blue = 0x146e9e;
const pi = Math.PI;
const stars = [11, 21.5, 32, 42.5, 61, 70.5, 80, 89.5, 99, 108.5, 118, 127.5];

// Modulate indirect light at the spacing of the ceiling fixtures. This costs
// no per-light passes. A single real fill also catches the moving traveller.
function ceilingWash() {
  const m = new T.MeshBasicNodeMaterial();
  const x = positionWorld.x.sub(258.325),
    z = positionWorld.z.add(237.53);
  const v = z.mul(0.9768).sub(x.mul(0.2142));
  const u = abs(x.mul(0.9768).add(z.mul(0.2142)));
  const n = normalWorldGeometry;
  const band = mix(cos(v.sub(11).mul((Math.PI * 2) / 10.5)), cos(v.sub(61).mul((Math.PI * 2) / 9.5)), smoothstep(44, 58, v));
  const well = smoothstep(0, 7, abs(v.sub(52))).oneMinus();
  const up = n.y.mul(0.12).add(0.88);
  const bounce = band
    .mul(0.18)
    .add(0.62)
    .add(well.mul(0.6))
    .mul(mix(1, 0.64, smoothstep(1, 6, u)))
    .mul(up);
  m.colorNode = vec3(1.02, 0.976, 0.91)
    .mul(bounce)
    .add(vec3(0.012, 0.018, 0.034));
  return m;
}
// Terrazzo specks are filtered with mipmaps. Project the camera ray down
// to the virtual lamp centres in the floor to give the tiles a soft sheen.
function terrazzo() {
  const grain = new Uint8Array(256 * 256);
  let seed = 3012;
  for (let i = 0; i < grain.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    grain[i] = seed >>> 24;
  }
  const grit = new T.DataTexture(grain, 256, 256, T.RedFormat);
  grit.magFilter = T.LinearFilter;
  grit.minFilter = T.LinearMipmapLinearFilter;
  grit.generateMipmaps = true;
  grit.wrapS = grit.wrapT = T.RepeatWrapping;
  grit.needsUpdate = true;
  const m = ceilingWash();
  const speck = texture(grit, positionWorld.xz.mul(0.38)).r;
  const ray = positionWorld.sub(cameraPosition);
  const reach = ray.xz.mul(3.61).div(ray.y.negate().max(0.07));
  const hit = positionWorld.xz.add(reach);
  const x = hit.x.sub(258.325),
    z = hit.y.add(237.53);
  const v = z.mul(0.9768).sub(x.mul(0.2142));
  const u = abs(x.mul(0.9768).add(z.mul(0.2142)));
  const fall = smoothstep(4, 45, reach.length()).oneMinus();
  const row = smoothstep(0, 4, u).oneMinus();
  const star = mix(cos(v.sub(11).mul((Math.PI * 2) / 10.5)), cos(v.sub(61).mul((Math.PI * 2) / 9.5)), smoothstep(44, 58, v));
  const shine = row
    .mul(star.mul(0.17).add(0.28))
    .mul(fall)
    .mul(smoothstep(-1, 8, v))
    .mul(smoothstep(128, 139, v).oneMinus());
  m.colorNode = m.colorNode.mul(0.88).add(shine).mul(speck.mul(0.39).add(0.805));
  return m;
}
function architecture(kit, person) {
  const stone = terrazzo();
  const { box, sign, shadow, lamp, pole, solid } = kit;
  const barrier = (x, z, w, d, h = 2.1) => solid(x, z, w, d, floorY - 0.12, h + 0.12);
  // Central island, coping and two narrow strips of tactile paving.
  box(0x655f58, 0, -0.567, 69, 7.5, 1.105, 138);
  for (let i = 0; i < 138; i++) {
    for (let j = -3; j <= 3; j++) box((i + j * 5) % 7 ? tile : 0xb2afa8, j * 0.905, -0.053, i + 0.5, 0.898, 0.106, 0.992, 0, stone);
  }
  for (const d of [-1, 1]) {
    box(0xc1bbae, d * 3.459, -0.045, 69, 0.582, 0.09, 138);
    box(0x33363a, d * 3.121, 0.004, 69, 0.34, 0.009, 138);
    box(0xe5b739, d * 3.306, 0.009, 69, 0.103, 0.013, 138);
    for (let i = -3; i <= 3; i++) box(0x545352, d * 3.104 + i * 0.04, 0.011, 69, 0.016, 0.008, 138);
    barrier(d * 3.74, 69, 0.066, 138, 3.52);
    // Track bed, sleepers, rail head and polished wall below the picture panels.
    box(0x333133, d * 5.5, -1.372, 69, 3.52, 0.2, 182);
    for (let i = -24; i < 233; i++) box(0x514e4a, d * 5.29, -1.212, i * 0.63, 2.64, 0.13, 0.225);
    for (const side of [-1, 1]) {
      box(0x4a4847, d * 5.303 + side * 0.72, -1.087, 69, 0.104, 0.19, 179);
      box(0x86817c, d * 5.303 + side * 0.72, -0.994, 69, 0.079, 0.048, 179);
    }
    box(0x55585b, d * 7.104, 1.375, 69, 0.37, 5.59, 144);
    for (let i = 0; i < 138; i++) box(i % 4 === 1 ? 0x53595c : 0x484b4e, d * 6.901, 1.975, i + 0.5, 0.09, 4.18, 0.986);
    // 13 four-part panels per wall, with an independent diagram in each bay.
    for (let j = 0; j < 13; j++) {
      const v = 9 + j * 10;
      box(0x171d22, d * 6.823, 1.92, v, 0.22, 2.92, 8.32);
      sign('poster' + ((j + 3 * d + 8) % 8), d * 6.699, 1.92, v, 8.2, 2.8, (-d * pi) / 2);
      lamp(0xfff4da, d * 6.683, 3.44, v, 0.056, 0.032, 8.21);
    }
    for (const z of [-8, 146]) box(0x090d14, d * 5.39, 1.28, z, 3.7, 5.4, 1);
  }
  // Ribbed steel follows the undulating relief along the walls.
  box(0x73716b, 0, 4.48, 69, 15, 0.34, 146);
  for (const d of [-1, 1]) {
    for (let i = 0; i < 699; i++) {
      const v = i * 0.2;
      box(0x4d5053, d * 4.72, 4.174 - 0.082 * Math.sin(v * 0.208), v, 4.67, 0.215, 0.166);
    }
  }
  for (let i = 0; i < 70; i++) {
    const z = 1 + i * 2;
    if (z > 46 && z < 58) continue;
    box(0xb4b1a9, 0, 4.186, z, 4.75, 0.18, 1.993);
  }
  // The characteristic twelve radial luminaires hang on single stems.
  for (const z of stars) {
    pole(metal, point(0, 3.65, z), point(0, 4.125, z), 0.049);
    pole(0x63696b, point(0, 3.58, z), point(0, 3.75, z), 0.277);
    for (let i = 0; i < 12; i++) {
      const angle = ((i + 0.5) * pi) / 6,
        x = Math.cos(angle),
        v = -Math.sin(angle);
      box(0x6b6e70, 0.956 * x, 3.66, z + 0.956 * v, 1.47, 0.099, 0.077, angle);
      lamp(0xfff6dc, 0.956 * x, 3.603, z + 0.956 * v, 1.41, 0.042, 0.053, angle);
    }
  }
  // Main light well and the steel/glass lift at exit B. The opening uses a
  // pale screen under the real street mesh so other layers cannot leak in.
  box(0x7899aa, 0, 4.279, 52, 4.81, 0.072, 10.23);
  for (const d of [-1, 1]) {
    box(0x96acb4, 2.15 * d, 3.99, 52, 0.31, 0.59, 10.071);
    lamp(0xf9f9e8, 2.01 * d, 3.702, 52, 0.102, 0.071, 9.98);
  }
  for (let i = 0; i < 8; i++) box(0x424f5a, 0, 4.21, 47.14 + 1.38 * i, 4.784, 0.052, 0.057);
  box(0x3a6472, 0, 2.06, 52, 2.207, 4.12, 3.75);
  for (const d of [-1, 1]) {
    for (let i = 0; i <= 4; i++) box(metal, 1.12 * d, 2.06, 50.11 + i * 0.945, 0.061, 4.17, 0.077);
    for (let i = 0; i < 3; i++) box(metal, d * 1.136, 1.53 * i + 0.114, 52, 0.061, 0.089, 3.84);
    for (let i = -2; i <= 2; i++) box(metal, i * 0.546, 2.09, 52 + 1.913 * d, 0.044, 4.12, 0.09);
    box(0x89a1a8, 0, 1.041, 52 + 1.936 * d, 1.059, 2.082, 0.053);
    box(0x445357, 0, 1.041, 52 + 1.969 * d, 0.022, 2.081, 0.013);
    box(0x525c61, 0, 2.318, 52 + 1.959 * d, 2.161, 0.493, 0.144);
    sign('lift', 0, 2.312, 52 + 2.034 * d, 0.776, 0.359, d === 1 ? 0 : pi);
  }
  barrier(0, 52, 2.34, 4.04, 3.46);
  shadow(0, 0, 52, 3.99, 6.92);
  for (const d of [1, -1]) {
    const Z = n => fromEnd(d, n);
    const { steps, rise, tread, foot, width } = lowerFlight;
    const top = steps * rise,
      pad = foot - (steps - 1) * tread;

    // The upper landing is a real platform with the transfer to the street
    // directly behind it. The two end bays retain their full track barriers.
    box(0x666763, 0, 1.96, Z(0), 7.49, 4.42, 0.43);
    box(0x232e32, 0, 1.76, Z(0.247), 4.92, 3.52, 0.16);
    barrier(0, Z(0.162), 7.49, 0.33, 4.12);
    box(tile, 0, top / 2, Z(pad / 2), width, top, pad);
    barrier(0, Z(pad / 2), width, pad + 0.001, top);

    // Every visible nosing corresponds to a solid tread. The tiny overlap
    // prevents the centre of a foot from sampling a numerical seam.
    for (let i = 0; i < steps; i++) {
      const h = (i + 1) * rise,
        edge = foot - i * tread;
      if (i < steps - 1) {
        const v = Z(edge - tread / 2);
        box(tile, 0, h / 2, v, width, h, tread);
        barrier(0, v, width, tread + 0.001, h);
      }
      box(i === 0 || i === steps - 1 ? 0xe4d9af : 0x626567, 0, h + 0.003, Z(edge - 0.032), width - 0.15, 0.008, 0.061);
    }
    for (const side of [-1, 1]) {
      box(ceramic, side * 2.05, 1.375, Z(foot / 2), 0.361, 2.75, foot);
      barrier(side * 2.8, Z(foot / 2), 1.846, foot, 3.8);
      const hand = (h, v) => point(side * 1.77, h, Z(v));
      pole(metal, hand(0.957, foot + 0.22), hand(top + 0.957, pad), 0.042);
      pole(metal, hand(top + 0.957, pad), hand(top + 0.957, 0.36), 0.042);
      pole(metal, hand(0.957, foot + 0.22), hand(0.04, foot + 0.22), 0.036);
      pole(metal, hand(top + 0.957, pad - 0.08), hand(top, pad - 0.08), 0.036);
      box(0x505768, side * 2.64, 1.114, Z(7.18), 0.93, 2.228, 0.71);
      box(blue, side * 2.64, 1.23, Z(7.574), 0.868, 1.963, 0.11);
      const a = d === 1 ? 0 : pi;
      sign('pay', side * 2.64, 1.907, Z(7.638), 0.777, 0.357, a);
      sign('network', side * 2.64, 1.387, Z(7.638), 0.64, 0.402, a);
      barrier(side * 2.64, Z(7.18), 0.976, 0.846);
    }
    // Keep the hanging exit strip above the sightline to the arriving cab.
    for (const side of [-1, 1]) pole(metal, point(side * 0.89, 3.83, Z(6.21)), point(side * 0.89, 4.14, Z(6.21)), 0.028);
    box(0x25262b, 0, 3.65, Z(6.21), 2.384, 0.572, 0.13);
    sign('go', 0, 3.65, Z(6.29), 2.362, 0.556, d === 1 ? 0 : pi);
  }
  for (const z of [16, 38, 64, 97, 120]) {
    for (const x of [-1.28, 1.28]) {
      box(0x12161c, x, 3.053, z, 2.376, 0.733, 0.125);
      for (const a of [0, pi]) sign('info', x, 3.053, z + 0.067 * Math.cos(a), 2.303, 0.689, a);
      box(metal, x, 3.711, z, 0.066, 0.804, 0.067);
    }
  }
  for (const z of [24, 45, 75, 103, 114]) {
    const f = z === 45 ? -1 : 1;
    for (let i = -2; i <= 2; i++) {
      const v = z + i * 0.582;
      box(0xa0a39e, 0, 0.43, v, 0.54, 0.061, 0.542);
      box(0x858b89, -f * 0.271, 0.72, v, 0.054, 0.58, 0.544);
      for (let k = 0; k < 5; k++) box(0x596165, -f * 0.236, 0.552 + 0.091 * k, v, 0.025, 0.027, 0.473);
      if (i % 2 === 0) box(metal, 0, 0.229, v, 0.198, 0.42, 0.088);
    }
    barrier(0, z, 0.562, 2.994, 1.015);
    shadow(0, 0, z, 1.621, 5.32);
    for (const k of [-1, 1]) {
      pole(metal, point(0, 0, z + 1.68 * k), point(0, 4.133, z + 1.68 * k), 0.042);
      barrier(0, z + 1.68 * k, 0.12, 0.12, 3.53);
    }
    box(0x343939, 0, 2.324, z, 0.093, 0.872, 3.411);
    for (const d of [-1, 1]) sign('name', d * 0.055, 2.324, z, 3.385, 0.837, (d * pi) / 2);
    person?.(kit, 1 + (z % 6), 0, -0.016, z + 0.584, f === 1 ? 0 : pi);
    person?.(kit, 1 + ((z + 2) % 6), 0, -0.016, z - 0.584, f === 1 ? 0 : pi);
  }
  for (const z of [19, 34, 85, 110]) {
    shadow(0, 0, z, 1.26, 1.354);
    for (const d of [-1, 1]) {
      sign('sos', 0, 2.1, z + d * 0.193, 0.389, 0.318, d === 1 ? 0 : pi);
      for (let i = 0; i < 7; i++) box(0x822424, 0, 1.782 - i * 0.021, z + d * 0.19, 0.207, 0.011, 0.018);
      for (let i = 0; i < 3; i++) box(i === 1 ? 0xece9c1 : 0x882020, 0, 1.42 - 0.141 * i, z + d * 0.19, 0.081, 0.079, 0.022);
    }
    box(0xb8322c, 0, 1.16, z, 0.407, 2.32, 0.364);
    box(0xc2c1bc, 0, 0.479, z, 0.431, 0.95, 0.401);
    barrier(0, z, 0.44, 0.391, 2.24);
    for (const d of [-1, 1]) box(0x17242c, 0.211 * d, 1.614, z, 0.04, 0.326, 0.274);
  }
  for (let i = 0; i < 12; i++) {
    const d = i % 3 === 1 ? -1 : 1;
    person?.(kit, 7 + (i % 6), d * (2.37 + 0.14 * Math.sin(i)), 0, 13.2 + i * 9.51, d > 0 ? 0.072 : pi + 0.12);
  }
}
export function concourse(scene, world, person, clock, printed = true) {
  const root = new T.Group();
  root.name = 'U6 • platform';
  scene.add(root);
  const atlas = printed ? platformPrint() : null;
  const kit = fittings(root, world, 'U6 • Garching-Forschungszentrum', stationFrame, atlas);
  kit.group.position.y = floorY;
  architecture(kit, person);
  kit.finish();
  const wash = ceilingWash();
  for (const o of kit.group.children)
    if (o.isInstancedMesh && o.material.isMeshStandardNodeMaterial && !o.material.vertexColors) o.material = wash;
  const daylight = new T.HemisphereLight(0xfff4e1, 0xb1bdc5, 1.53);
  root.add(daylight);
  const train = metro(kit.group, world, atlas, person);
  // This level is enclosed. Skip the surface city and its shadow casters.
  root.traverse(o => o.layers.set(1));
  world.lower = { contains: below, floor: floorY, train: null };
  let seconds = clock.seconds;
  root.visible = false;
  return function update(dt, camera) {
    seconds += dt;
    const { x, y, z } = camera.position;
    root.visible = below(x, y, z);
    camera.layers?.set(root.visible ? 1 : 0);
    world.lower.train = root.visible ? trainAt(seconds) : null;
    if (root.visible) train(world.lower.train);
  };
}
