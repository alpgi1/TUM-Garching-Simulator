import * as T from 'three/webgpu';
import { graphics } from '../look/style.js';
import { bend, leafLibrary, drift } from './canopy.js';
import { uniform, positionLocal, smoothstep } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { parkedGeometry, bikeMaterial } from '../world/bike.js';
import { batch, point, random } from './shapes.js';

function bikeRack(parent, world, kit) {
  const row = [],
    rng = random(171);
  for (let i = 0; i < 8; i++) {
    const x = 213.74 + 0.805 * i,
      z = -266.77 - 0.18 * i,
      yaw = 2.24 + rng() * 0.32;
    const y = world.terrain.surfaceAt(x, z);
    const g = parkedGeometry(false, { x, y, z, yaw, lean: -0.125, steer: 0.22 - rng() * 0.45, crank: rng() * 5 });
    const color = new T.Color([0x365364, 0xa14827, 0xd1beb1, 0x263344, 0x805034, 0x35665a, 0x84392c, 0x293b4b][i]);
    const c = g.attributes.color;
    for (let j = 0; j < c.count; j++) {
      if (c.getZ(j) > c.getX(j) * 2 && c.getZ(j) > 0.2) c.setXYZ(j, color.r, color.g, color.b);
    }
    row.push(g);
    world.addBox({ x, z, yaw, hx: 0.89, hz: 0.24, y0: y, y1: y + 1.04 });
    if (i % 2 === 0) {
      const a = point(x + 0.14, y + 0.7, z - 0.5),
        b = point(x + 0.72, y + 0.7, z + 0.22);
      for (const p of [a, b]) kit.rod(0x5b6468, p.clone().setY(y - 0.07), p, 0.026);
      kit.rod(0x5b6468, a, b, 0.027);
    }
  }
  const rack = new T.Mesh(mergeGeometries(row), bikeMaterial({ fade: uniform(1), spin: uniform(0), stand: uniform(1) }));
  rack.name = 'MW • bike parking';
  rack.castShadow = rack.receiveShadow = true;
  parent.add(rack);
}

export function buildCourt(parent, world, withLeaves) {
  const kit = batch(),
    rng = random(1321),
    foliageRng = random(5348),
    { maple, crown, shrub, fallen } = leafLibrary(),
    trees = [],
    bark = 0x5a4130;
  const autumn = [0xc9631d, 0xeca42d, 0xe68c24, 0xce5718, 0xfabe44, 0x8c3918];
  bikeRack(parent, world, kit);
  function planter(x, z, h, spread) {
    const y = world.terrain.surfaceAt(x, z),
      big = h > 3,
      w = big ? 1.86 : 1.26;
    world.addBox({ x, z, yaw: 0, hx: w / 2, hz: w / 2, y0: y, y1: y + (big ? h : 1.26) });
    kit.box(0x736359, x, y + 0.18, z, w - 0.13, 0.4, w - 0.13);
    kit.box(0xb9a894, x, y + 0.39, z, w, 0.495, w, 0, 0.04);
    kit.box(0x463123, x, y + 0.639, z, w - 0.17, 0.01, w - 0.17);
    for (let i = 0; i < 42; i++) {
      const a = i * 2.4,
        r = rng() * w * 0.43,
        px = x + Math.sin(a) * r,
        pz = z + Math.cos(a) * r;
      const top = y + 0.8 + rng() * (big ? 0.31 : 0.68);
      kit.rod(0x4d4729, point(px, y + 0.63, pz), point(px, top, pz), 0.012, 0.002, 4);
      for (let j = 0; j < 24; j++) {
        const d = rng() * 6.28,
          h = rng();
        shrub.leaf(
          px + 0.13 * Math.cos(d),
          top - 0.22 * h,
          pz + 0.13 * Math.sin(d),
          d,
          0.115,
          0.9 - h * 1.4,
          rng() < 0.5 ? 0x536333 : 0x9b962e,
          0.54 + rng() * 0.54,
        );
      }
    }
    // Fountain grasses and copper seed heads outside the woody centre of the planters.
    for (let i = 0; i < 15; i++) {
      const side = i % 4,
        u = (rng() - 0.5) * (w - 0.25),
        edge = w * 0.5 - 0.164;
      const root = point(x + (side < 2 ? u : side === 2 ? edge : -edge), y + 0.63, z + (side >= 2 ? u : side === 0 ? edge : -edge));
      for (let j = 0; j < 12; j++) {
        const a = j * 2.4,
          r = rng() * 0.23 + 0.065,
          top = root.clone().add(point(r * Math.sin(a), rng() * 0.23 + 0.19, r * Math.cos(a)));
        const mid = root.clone().lerp(top, 0.45);
        mid.y += 0.14;
        const c = j % 3 === 0 ? 0xaf9247 : 0x938443;
        kit.rod(c, root, mid, 0.011, 0.008, 3);
        kit.rod(c, mid, top, 0.008, 0.001, 3);
      }
      const seed = root.clone().add(point(rng() * 0.16, 0.41 + rng() * 0.24, 0.12));
      kit.rod(0x958748, root, seed, 0.004, 0.003, 4);
      kit.rod(0xe4b970, seed, seed.clone().add(point(0.036, 0.088, 0.015)), 0.014, 0.004, 6);
    }
    if (!big) return;
    trees.push([x, y, z, h, spread]);
    const trunk = point(x + 0.14, y + 2.7, z - 0.12);
    kit.rod(bark, point(x, y + 0.6, z), trunk, 0.198, 0.134, 12);
    const mid = point(x - 0.14, y + h * 0.67, z);
    kit.rod(bark, trunk, mid, 0.147, 0.083, 10);
    for (let k = 0; k < 17; k++) {
      const a = k * 2.4;
      const side = point(Math.sin(a), 0, Math.cos(a));
      const b = point(x, y + 0.64, z).addScaledVector(side, 0.18);
      kit.rod(k % 3 ? 0x503626 : 0x785440, b, trunk.clone().addScaledVector(side, 0.118), 0.026, 0.013, 5);
    }
    const tone = trees.length % 3;
    for (let j = 0; j < 15; j++) {
      const a = j * 2.4,
        f = j / 15,
        base = trunk.clone().lerp(mid, f);
      const r = spread * (0.68 + rng() * 0.32) * (1 - f * 0.54);
      const end = point(x + r * Math.sin(a), y + h * (0.49 + f * 0.51) + rng() * 0.71, z + r * Math.cos(a));
      const fork = base.clone().lerp(end, 0.41);
      fork.y += rng() * 0.72;
      kit.rod(bark, base, fork, 0.085 - 0.035 * f, 0.043, 7);
      kit.rod(bark, fork, end, 0.049, 0.014, 6);
      for (let l = 0; l < 7; l++) {
        const start = fork.clone().lerp(end, rng());
        const tip = start.clone().add(point((rng() - 0.5) * 2.65, rng() * 1.54, (rng() - 0.5) * 2.65));
        kit.rod(bark, start, tip, 0.024, 0.004, 5);
        const hue = autumn[(Math.floor(rng() * 4) + tone) % autumn.length];
        const twigs = [];
        for (let k = 0; k < 3; k++) {
          const twig = tip.clone().add(point((rng() - 0.5) * 1.6, 0.05 + rng() * 0.51, (rng() - 0.5) * 1.6));
          kit.rod(0x70412a, tip, twig, 0.011, 0.003, 5);
          twigs.push(twig);
        }
        for (let i = 0; i < 125 * graphics.density; i++) {
          const twig = twigs[i % 3];
          const t = foliageRng() * 6.28,
            d = Math.sqrt(foliageRng()) * 0.84,
            lift = (foliageRng() - 0.44) * 1.3 * (1 - d * 0.4);
          crown.leaf(
            twig.x + d * Math.cos(t),
            twig.y + lift,
            twig.z + d * Math.sin(t),
            t,
            (0.096 + foliageRng() * 0.086) / Math.sqrt(graphics.density),
            1.75 * foliageRng() - 1.12,
            hue,
            0.76 + lift * 0.43 + foliageRng() * 0.36,
          );
        }
      }
    }
  }
  planter(221.35, -277.05, 10.15, 5.3);
  planter(231.1, -277.05, 7.9, 4.9);
  planter(235.4, -267.3, 8.6, 4.7);
  planter(212.48, -266.9, 1.4, 0.9);
  planter(221.2, -267.8, 6.4, 3.8);
  planter(205.9, -278.06, 1.5, 1.18);
  const branches = kit.mesh('MW • planters and branches', parent);
  branches.material.positionNode = bend(positionLocal, smoothstep(7.5, 13, positionLocal.y), 0);
  shrub.finish(parent, 'MW • hornbeam');
  crown.finish(parent, 'MW • October foliage');
  if (withLeaves) {
    for (let i = 0; i < Math.floor(2950 * graphics.density); i++) {
      const x = 205 + 31 * rng(),
        z = i < 1100 * graphics.density ? -267.5 - 1.6 * rng() : i < 1650 * graphics.density ? -277.4 - rng() * 1.8 : -278 + rng() * 11;
      const y = world.terrain.surfaceAt(x, z) + 0.018 + rng() * 0.009;
      const size = 0.034 + 0.062 * rng(),
        a = rng() * 6.28,
        c = autumn[i % 6];
      fallen.leaf(x + Math.cos(a) * size * 0.29, y, z + Math.sin(a) * size * 0.29, a, size, 0.04 + rng() * 0.11, c, 0.63 + rng() * 0.45);
    }
    fallen.finish(parent, 'MW • leaf drifts');
    return drift(parent, world, maple, trees, autumn);
  }
}
