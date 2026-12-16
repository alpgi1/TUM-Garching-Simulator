import { BufferGeometry, BufferAttribute, DoubleSide, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { decodePack } from '../../src/data/pack.js';
import { encodePack, writeGz } from './pack.mjs';

// Local sky visibility from the same LoD2 BVH used to walk the tile. Four
// metres of reach catches canopies, parapets and inside corners. The ground
// term is evaluated separately in the fragment using v so tall, unsplit
// walls don't interpolate a foot shadow all the way to the roof.
const rays = Array.from({ length: 8 }, (_, i) => {
  const a = i * 2.39996323,
    r = Math.sqrt((i + 0.5) / 8);
  return new Vector3(Math.sin(a) * r, Math.cos(a) * r, Math.sqrt(1 - r * r));
});
export function skyMask(bvh, pos, nrm, step, mask) {
  const n = new Vector3(),
    t = new Vector3(),
    b = new Vector3(),
    ray = new Ray();
  const reach = 4 / step;
  for (let v = 0; v < mask.length; v++) {
    const i = 3 * v;
    n.fromArray(nrm, i).normalize();
    if (n.lengthSq() < 0.5) {
      mask[v] = 1;
      continue;
    }
    if (Math.abs(n.y) < 0.95) t.set(n.z, 0, -n.x).normalize();
    else t.set(n.y, -n.x, 0).normalize();
    b.crossVectors(n, t);
    ray.origin.fromArray(pos, i).addScaledVector(n, 0.035 / step);
    let loss = 0;
    for (const dir of rays) {
      ray.direction.copy(n).multiplyScalar(dir.z).addScaledVector(t, dir.x).addScaledVector(b, dir.y);
      const hit = bvh.raycastFirst(ray, DoubleSide, 0.01 / step, reach);
      if (hit) loss += 1 - hit.distance / reach;
    }
    mask[v] = Math.max(0, 1 - loss / rays.length);
  }
  return mask;
}

export function bakeCitySky(pos, nrm, idx, step) {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setIndex(new BufferAttribute(idx, 1));
  const bvh = new MeshBVH(g, { indirect: true });
  const mask = skyMask(bvh, pos, nrm, step, new Float32Array(pos.length / 3));
  return Uint8Array.from(mask, x => Math.round(x * 255));
}

// Rebuild just the LoD2 visibility bytes when the resolver changes.
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const root = 'data/pack/',
    file = root + 'manifest.json';
  const manifest = JSON.parse(readFileSync(file));
  let bytes = 0,
    vertices = 0;
  for (const name of manifest.buildings.chunks) {
    const raw = gunzipSync(readFileSync(root + name));
    const { meta, arrays } = decodePack(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
    const { pos, nrm, idx } = arrays;
    arrays.sky = bakeCitySky(pos, nrm, idx, meta.step);
    vertices += arrays.sky.length;
    const entry = manifest.files.find(f => f.path === name);
    bytes -= entry.bytes;
    entry.bytes = writeGz(root + name, encodePack(arrays, meta));
    bytes += entry.bytes;
  }
  writeFileSync(file, JSON.stringify(manifest, null, 1));
  console.log({ vertices, bytes, tiles: manifest.buildings.chunks.length });
}
