// Keep one pool of moving leaves for the trees that a walker can reach.
// Distant trees and conifers don't contribute. The litter on the ground is
// independent and comes from the existing baked masks.
import * as T from 'three/webgpu';
import { drift, leafLibrary } from './canopy.js';

export function autumnLeaves(scene, world, forest, map = leafLibrary().maple) {
  const group = new T.Group();
  scene.add(group);
  group.name = 'Campus • leaf fall';
  const cells = new Map(),
    cell = 34;
  const key = (x, z) => Math.floor(x / cell) * 8192 + Math.floor(z / cell);
  for (let i = 0; i < forest.arch.length; i++) {
    const a = forest.archetypes[forest.arch[i]];
    if (a.kind !== 0 || a.id === 'bush') continue;
    const k = 8 * i,
      t = forest.inst;
    const x = t[k],
      y = t[k + 1],
      z = t[k + 2],
      h = t[k + 3];
    if (h < 3.7 || Math.hypot(x - 217, z + 272) < 24) continue;
    const id = key(x, z);
    if (!cells.has(id)) cells.set(id, []);
    cells.get(id).push([x, y, z, h, Math.min(5.1, h * 0.28)]);
  }
  const last = new T.Vector3(Infinity, 0, 0),
    nearby = [];
  let tick;
  return (camera, dt, body) => {
    const pos = camera.position;
    if (last.distanceToSquared(pos) > 36) {
      const cut = last.distanceToSquared(pos) > 22 ** 2;
      last.copy(pos);
      nearby.length = 0;
      const centre = key(pos.x, pos.z);
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          for (const tree of cells.get(centre + i * 8192 + j) ?? []) {
            const [x, y, z, h] = tree;
            if (pos.y - y > h + 13 || (x - pos.x) ** 2 + (z - pos.z) ** 2 > cell * cell) continue;
            nearby.push(tree);
          }
        }
      if (!nearby.length) {
        group.visible = false;
        return;
      }
      nearby.sort((a, b) => Math.hypot(a[0] - pos.x, a[2] - pos.z) - Math.hypot(b[0] - pos.x, b[2] - pos.z));
      nearby.length = Math.min(16, nearby.length);
      if (!tick) tick = drift(group, world, map, nearby, [0xbb551e, 0xda8b31, 0xbeb052, 0xe29e43, 0xae431a]);
      else if (cut || !group.visible) tick.reseed();
      group.visible = true;
    }
    if (group.visible) tick(dt, body);
  };
}
