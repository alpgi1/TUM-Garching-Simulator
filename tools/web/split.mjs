// Partition the actual baked meshes and their per-vertex shading together.
// A tile's bounds include every triangle, even on buildings spanning several blocks.
import { readFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { decodePack } from '../../src/data/pack.js';
import { encodeGeometry } from './mesh.mjs';
import { encodePack } from '../bake/pack.mjs';

export const pack = name => {
  const b = gunzipSync(readFileSync('data/pack/' + name));
  return decodePack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
};

export function bounds(pos, [x, , z], step) {
  let x0 = Infinity,
    z0 = Infinity,
    x1 = -Infinity,
    z1 = -Infinity;
  for (let i = 0; i < pos.length; i += 3) {
    const X = x + pos[i] * step,
      Z = z + pos[i + 2] * step;
    x0 = Math.min(x0, X);
    x1 = Math.max(x1, X);
    z0 = Math.min(z0, Z);
    z1 = Math.max(z1, Z);
  }
  return [x0, z0, x1, z1];
}

export function split(manifest, save) {
  const put = (name, a, m = {}) => save('data/pack/' + name + '.bin.gz', gzipSync(encodePack(a, m), { level: 6 }));
  const { meta, arrays } = pack(manifest.models);
  const ao = pack('ao.bin.gz');
  const tiles = [];
  for (const m of meta.models) {
    const buf = Object.fromEntries(Object.entries(arrays).filter(([k]) => k.startsWith(m.id + '.')));
    const shade = ao.meta.models.find(o => o.id === m.id);
    if (shade) buf['shade'] = ao.arrays[m.id];
    const id = 'site-' + m.id,
      name = id + '.bin.gz';
    const encoded = encodeGeometry(buf, m.id);
    put(id, encoded.arrays, { ...meta, models: [m], shade, meshopt: encoded.layout });
    tiles.push({ name, model: true, bounds: bounds(buf[m.id + '.pos'], m.origin, 1 / meta.posQ) });
  }
  for (const name of manifest.buildings.chunks) {
    const { meta: m, arrays: a } = pack(name);
    tiles.push({ name, bounds: bounds(a.pos, [m.ox, m.oy, m.oz], m.step) });
  }
  const ground = pack(manifest.ground);
  const { cls, edge } = ground.arrays,
    { nx, nz, x0, z0, res } = ground.meta;
  // All material classes remain exact for physics and map painting.
  // Only the visual blend distance is refined outside the starting square.
  const patch = new Uint8Array(edge.length).fill(255);
  const halo = edge.slice();
  for (let row = 0; row < nz; row++) {
    if (Math.abs(row * res + z0 + 271.35) > 145) continue;
    const i = row * nx + Math.floor((222.1 - 145 - x0) / res);
    const j = i + Math.ceil(290 / res);
    patch.set(edge.subarray(i, j), i);
    halo.fill(255, i, j);
  }
  put('surface', { cls, edge: patch }, ground.meta);
  put('fringe', { edge: halo });
  const trees = pack(manifest.treeModels);
  for (const [name, lod] of [
    ['grove', 1],
    ['branches', 0],
  ]) {
    put(name, Object.fromEntries(Object.entries(trees.arrays).filter(([k]) => k.includes('.' + lod + '.'))), trees.meta);
  }
  return { tiles, survey: meta.models };
}
