// variation.js: look A's colour variation on the green (backlog D10), shared by the ground and the grass blades so a
// blade always has the colour of the lawn it grows from (backlog L13).
//
//   broad     two scales of noise: patches of 80-150 m that lean yellow-green or blue-green, and 10-20 m patches of
//             lusher and thinner lawn
//   damp      darker, bluer, lusher green under tree crowns (a disc about a third of the tree's height across)
//   dry       a straw-coloured strip along the foot of walls that face south (the sun bakes the soil there, the eaves
//             keep the rain off)
//
// Damp and dry come from a small raster painted at load from the ground raster and the tree points: 2 m cells, two
// channels, 2 MB for the campus. Only look A builds it.
import * as THREE from 'three/webgpu';
import { texture, vec2, vec3, float, mix, smoothstep, uniform } from 'three/tsl';
import { tnoise } from './noise.js';

export const variationUniforms = {
  broad: uniform(1.0),        // strength of the two noise scales
  damp: uniform(1.0),         // under trees
  dry: uniform(1.0),          // at the foot of south walls
};

const CELL = 2;                // metres per raster cell
let raster = null;

/**
 * Paints the damp and dry raster. Call once, before groundMaterial and createGrass.
 * @param {THREE.DataTexture} groundTex   the ground raster (terrain.js groundTexture), userData = its meta
 * @param {object} treePack               tree points: arrays xyz (x, y, z per tree) and h (height)
 */
export function buildVariation(groundTex, treePack) {
  const m = groundTex.userData, src = groundTex.image.data;
  const k = Math.round(CELL / m.res), nx = Math.ceil(m.nx / k), nz = Math.ceil(m.nz / k);
  const building = m.classes.indexOf('building');
  // share of building cells in each 2 m cell
  const bfrac = new Float32Array(nx * nz);
  for (let z = 0; z < m.nz; z++) {
    const row = Math.floor(z / k) * nx;
    for (let x = 0; x < m.nx; x++) if (src[(z * m.nx + x) * 2] === building) bfrac[row + Math.floor(x / k)] += 1 / (k * k);
  }
  const damp = new Float32Array(nx * nz), dry = new Float32Array(nx * nz);
  // dry: up to 5 m south of a wall (+z is south), fading out; not inside the building itself
  for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
    let d = 0;
    for (let s = 1; s <= 3; s++) if (z - s >= 0) d = Math.max(d, bfrac[(z - s) * nx + x] * (1 - (s - 1) / 3));
    dry[z * nx + x] = d * (1 - bfrac[z * nx + x]);
  }
  // damp: a soft disc under every crown
  const { xyz, h } = treePack.arrays;
  for (let i = 0; i < h.length; i++) {
    const cx = (xyz[i * 3] - m.x0) / CELL, cz = (xyz[i * 3 + 2] - m.z0) / CELL, r = Math.max(1.5, 0.17 * h[i]) / CELL;
    for (let z = Math.max(0, Math.floor(cz - r)); z <= Math.min(nz - 1, Math.ceil(cz + r)); z++) {
      for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(nx - 1, Math.ceil(cx + r)); x++) {
        const q = Math.hypot(x + 0.5 - cx, z + 0.5 - cz) / r;
        if (q < 1) damp[z * nx + x] = Math.max(damp[z * nx + x], 1 - q * q);
      }
    }
  }
  const data = new Uint8Array(nx * nz * 2);
  for (let i = 0; i < nx * nz; i++) { data[i * 2] = Math.round(damp[i] * 255); data[i * 2 + 1] = Math.round(Math.min(1, dry[i]) * 255); }
  const tex = new THREE.DataTexture(data, nx, nz, THREE.RGFormat, THREE.UnsignedByteType);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  raster = { tex, x0: m.x0, z0: m.z0, w: nx * CELL, h: nz * CELL };
  return tex;
}

/** Damp (x) and dry (y) at world p (x, z); zero when the raster was not built. */
export const dampDry = p => (raster
  ? texture(raster.tex, p.sub(vec2(raster.x0, raster.z0)).div(vec2(raster.w, raster.h))).rg
  : vec2(0));

/**
 * Look A's green at p: the class colour `col` with the broad patches, damp under trees and dry along south walls.
 * `amount` (0..1) says how much of the variation applies (1 on lawns and meadows, 0 on paving).
 */
export const greenVariation = (col, p, amount = float(1)) => {
  const big = tnoise(p.mul(0.0085), 5), mid = tnoise(p.mul(0.06), 6), dd = dampDry(p);
  const u = variationUniforms;
  // (mix(a, b, t) written out: TSL's chained x.mix(a, b) means mix(a, b, x))
  let c = col.mul(mix(vec3(1), mix(vec3(1.05, 1.02, 0.9), vec3(0.92, 0.99, 1.04), smoothstep(0.25, 0.75, big)), u.broad));
  c = c.mul(mix(float(1), mid.mul(0.16).add(0.92), u.broad));
  c = mix(c, c.mul(vec3(0.74, 0.84, 0.8)), dd.x.mul(u.damp).mul(0.85));
  c = mix(c, vec3(0.5, 0.43, 0.25).mul(c.g.mul(1.6).add(0.25)), smoothstep(0.05, 0.7, dd.y).mul(u.dry).mul(0.6));
  return mix(col, c, amount);
};
