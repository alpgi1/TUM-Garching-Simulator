// ao.mjs: ambient occlusion baked per vertex for the hand-made models (look A, backlog L9; see docs/plans/6-look.md).
//
// For every vertex: how much of the sky it sees within a few metres, from rays cast over the hemisphere around its
// normal (cosine-weighted, so what lies in front counts most). A hit at distance t takes away (1 - t / R): a wall
// right in front shades fully, one at the edge of the reach hardly at all, so the result is the soft contact shade
// under canopies, at the feet of columns and walls, in corners and reveals, not the darkness of a closed room.
// Occluders: every model, the LoD2 buildings around them and the ground (the terrain, open where the stairs go down).
//
// Written to data/pack/ao.bin.gz: one Uint8Array per model (255 = open), keyed by its id, and a fingerprint of the
// model's positions; the app ignores an array whose fingerprint does not match (a model changed since the bake).
// Only look A loads it.
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fingerprint } from '../../src/world/occlusion.js';

const R = 4.0;               // metres: reach of the occlusion
const RAYS = 24;

/** Cosine-weighted directions over the hemisphere around +z (a Fibonacci spiral, evenly spread). */
function hemisphere(n) {
  const dirs = [], golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, r = Math.sqrt(u), a = i * golden;
    dirs.push(new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - u)));
  }
  return dirs;
}

/**
 * @param {object} modelPack    decoded models pack
 * @param {object[]} chunks     decoded LoD2 chunk packs
 * @param {object} terrain      src/world/terrain.js Terrain
 * @param {(f: number) => void} [progress]
 * @returns {{ arrays: Record<string, Uint8Array>, meta: object }}
 */
export function bakeOcclusion(modelPack, chunks, terrain, progress = () => {}) {
  const { models, posQ } = modelPack.meta, A = modelPack.arrays;
  const parts = [], box = new THREE.Box3(), holes = [];
  // the models in world space
  for (const m of models) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(A[`${m.id}.pos`], v => v / posQ), 3));
    g.setIndex(new THREE.BufferAttribute(Uint32Array.from(A[`${m.id}.idx`]), 1));
    g.translate(...m.origin);
    g.computeBoundingBox();
    box.union(g.boundingBox);
    parts.push(g);
    for (const h of m.holes) { const xs = h.poly.map(p => p[0]), zs = h.poly.map(p => p[1]); holes.push([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]); }
  }
  box.expandByScalar(R + 2);
  // the LoD2 buildings near them
  for (const c of chunks) {
    const { meta, arrays } = c, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(arrays.pos, v => v * meta.step), 3));
    g.setIndex(new THREE.BufferAttribute(Uint32Array.from(arrays.idx), 1));
    g.translate(meta.ox, meta.oy, meta.oz);
    g.computeBoundingBox();
    if (g.boundingBox.intersectsBox(box)) parts.push(g);
  }
  // the ground: the terrain at 2 m over the models' area, open over the stairs
  const S = 2, x0 = Math.floor(box.min.x / S) * S, z0 = Math.floor(box.min.z / S) * S;
  const nx = Math.ceil((box.max.x - x0) / S) + 1, nz = Math.ceil((box.max.z - z0) / S) + 1;
  const gp = new Float32Array(nx * nz * 3), gi = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * S, z = z0 + j * S;
    gp.set([x, terrain.heightAt(x, z), z], (j * nx + i) * 3);
  }
  const inHole = (x, z) => holes.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    if (inHole(x0 + (i + 0.5) * S, z0 + (j + 0.5) * S)) continue;
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    gi.push(a, c, b, b, c, d);
  }
  const ground = new THREE.BufferGeometry();
  ground.setAttribute('position', new THREE.BufferAttribute(gp, 3));
  ground.setIndex(gi);
  parts.push(ground);
  const all = mergeGeometries(parts.map(g => { const o = new THREE.BufferGeometry(); o.setAttribute('position', g.getAttribute('position')); o.setIndex(g.getIndex()); return o; }));
  const bvh = new MeshBVH(all);

  const dirs = hemisphere(RAYS), ray = new THREE.Ray(), n = new THREE.Vector3();
  const d = new THREE.Vector3(), q = new THREE.Quaternion(), spin = new THREE.Quaternion(), zAxis = new THREE.Vector3(0, 0, 1);
  const arrays = {}, list = [];
  const total = models.reduce((s, m) => s + A[`${m.id}.pos`].length / 3, 0);
  let done = 0, rays = 0;
  for (const m of models) {
    const pos = A[`${m.id}.pos`], nrm = A[`${m.id}.nrm`], count = pos.length / 3, out = new Uint8Array(count);
    for (let v = 0; v < count; v++) {
      n.set(nrm[v * 3], nrm[v * 3 + 1], nrm[v * 3 + 2]).normalize();
      if (!Number.isFinite(n.x) || n.lengthSq() < 0.5) { out[v] = 255; continue; }
      q.setFromUnitVectors(zAxis, n);
      spin.setFromAxisAngle(zAxis, ((v * 2654435761) % 6283) / 1000);           // turn the spiral per vertex
      q.multiply(spin);
      ray.origin.set(pos[v * 3] / posQ + m.origin[0], pos[v * 3 + 1] / posQ + m.origin[1], pos[v * 3 + 2] / posQ + m.origin[2]).addScaledVector(n, 0.03);
      let shade = 0;
      for (const dir of dirs) {
        ray.direction.copy(d.copy(dir).applyQuaternion(q));
        const hit = bvh.raycastFirst(ray, THREE.DoubleSide, 0.005, R);
        if (hit) shade += 1 - hit.distance / R;
      }
      rays += RAYS;
      out[v] = Math.round(255 * Math.max(0, 1 - shade / RAYS));
    }
    arrays[m.id] = out;
    list.push({ id: m.id, count, print: fingerprint(pos) });
    done += count;
    progress(done / total);
  }
  return { arrays, meta: { version: 1, reach: R, rays: RAYS, models: list }, rays };
}
