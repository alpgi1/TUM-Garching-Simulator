// terrain.js: the DGM1 height grid as meshes, plus height lookups and the ground-cover texture.
import * as THREE from 'three';

export class Terrain {
  /** heights: pack { meta: {x0, z0, cell, nx, nz, step}, arrays: { h: Int16 2-D predictor residuals } } */
  constructor(heights) {
    const m = heights.meta, nx = m.nx;
    Object.assign(this, { x0: m.x0, z0: m.z0, cell: m.cell, nx: m.nx, nz: m.nz });
    if (m.encoding !== 'pred2d') throw new Error(`terrain: unknown encoding ${m.encoding}`);
    const d = heights.arrays.h, q = new Int32Array(nx * m.nz), h = new Float32Array(nx * m.nz);
    for (let j = 0; j < m.nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      q[k] = d[k] + (i && j ? q[k - 1] + q[k - nx] - q[k - nx - 1] : i ? q[k - 1] : j ? q[k - nx] : 0);
      h[k] = q[k] * m.step;
    }
    this.h = h;
    this.x1 = m.x0 + (m.nx - 1) * m.cell;
    this.z1 = m.z0 + (m.nz - 1) * m.cell;
  }

  /** Bilinear ground height (metres, world y) at world x, z; clamped at the grid edge. */
  heightAt(x, z) {
    const fx = Math.min(Math.max((x - this.x0) / this.cell, 0), this.nx - 1.0001);
    const fz = Math.min(Math.max((z - this.z0) / this.cell, 0), this.nz - 1.0001);
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * this.nx + i, h = this.h;
    return (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + this.nx] * (1 - u) + h[k + this.nx + 1] * u) * v;
  }

  #at(i, j) { return this.h[Math.min(Math.max(j, 0), this.nz - 1) * this.nx + Math.min(Math.max(i, 0), this.nx - 1)]; }

  /**
   * Height of the drawn ground at x, z. The meshes sample every `step`-th cell and split each quad in two triangles,
   * which can differ from heightAt by some centimetres: enough to lift feet off the ground or sink them into it.
   */
  surfaceAt(x, z) {
    const s = this.meshStep ?? 1, c = this.cell * s, nx = this.nx, h = this.h;
    const qx = Math.floor((nx - 1) / s), qz = Math.floor((this.nz - 1) / s);
    const fx = Math.min(Math.max((x - this.x0) / c, 0), qx - 1e-6), fz = Math.min(Math.max((z - this.z0) / c, 0), qz - 1e-6);
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = (j * nx + i) * s;
    const b = h[k + s], d = h[k + nx * s];
    return u + v < 1 ? h[k] * (1 - u - v) + b * u + d * v : h[k + nx * s + s] * (u + v - 1) + b * (1 - v) + d * (1 - u);
  }

  /** Split the grid into chunks x chunks meshes, sampling every `step` cells. */
  buildMeshes(material, { step = 2, chunks = 4 } = {}) {
    this.meshStep = step;
    const group = new THREE.Group();
    group.name = 'terrain';
    const qx = Math.floor((this.nx - 1) / step), qz = Math.floor((this.nz - 1) / step); // quads per axis
    for (let cj = 0; cj < chunks; cj++) for (let ci = 0; ci < chunks; ci++) {
      const a0 = Math.floor(ci * qx / chunks), a1 = Math.floor((ci + 1) * qx / chunks);
      const b0 = Math.floor(cj * qz / chunks), b1 = Math.floor((cj + 1) * qz / chunks);
      const w = a1 - a0 + 1, hgt = b1 - b0 + 1;
      const pos = new Float32Array(w * hgt * 3), nrm = new Float32Array(w * hgt * 3);
      let p = 0;
      for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) {
        const i = a * step, j = b * step;
        pos[p] = this.x0 + i * this.cell; pos[p + 1] = this.#at(i, j); pos[p + 2] = this.z0 + j * this.cell;
        const dx = (this.#at(i + step, j) - this.#at(i - step, j)) / (2 * step * this.cell);
        const dz = (this.#at(i, j + step) - this.#at(i, j - step)) / (2 * step * this.cell);
        const L = Math.hypot(dx, 1, dz);
        nrm[p] = -dx / L; nrm[p + 1] = 1 / L; nrm[p + 2] = -dz / L;
        p += 3;
      }
      const idx = new (w * hgt > 65535 ? Uint32Array : Uint16Array)((w - 1) * (hgt - 1) * 6);
      let q = 0;
      for (let y = 0; y < hgt - 1; y++) for (let x = 0; x < w - 1; x++) {
        const k = y * w + x;
        idx[q++] = k; idx[q++] = k + w; idx[q++] = k + 1;
        idx[q++] = k + 1; idx[q++] = k + w; idx[q++] = k + w + 1;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, material);
      mesh.receiveShadow = true;
      mesh.name = `terrain_${ci}_${cj}`;
      group.add(mesh);
    }
    return group;
  }
}

/** The fields beyond the data: a flat ring whose inner edge follows the terrain border exactly (no seam, no cliff)
 *  and whose outer edge lies `reach` times further out at the border's mean height. */
export function outerRing(terrain, material, { every = 8, reach = 9 } = {}) {
  const loop = [];
  const { x0, x1, z0, z1 } = terrain;
  for (let x = x0; x < x1; x += every) loop.push([x, z0]);
  for (let z = z0; z < z1; z += every) loop.push([x1, z]);
  for (let x = x1; x > x0; x -= every) loop.push([x, z1]);
  for (let z = z1; z > z0; z -= every) loop.push([x0, z]);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const hs = loop.map(([x, z]) => terrain.heightAt(x, z));
  const mean = hs.reduce((a, b) => a + b, 0) / hs.length;
  const n = loop.length, pos = new Float32Array(n * 6), nrm = new Float32Array(n * 6), idx = [];
  loop.forEach(([x, z], i) => {
    pos.set([x, hs[i], z, cx + (x - cx) * reach, mean - 1, cz + (z - cz) * reach], i * 6);
    nrm.set([0, 1, 0, 0, 1, 0], i * 6);
    const a = i * 2, b = ((i + 1) % n) * 2;
    idx.push(a, b, a + 1, b, b + 1, a + 1); // counter-clockwise seen from above
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, material);
  mesh.name = 'outer-fields';
  mesh.receiveShadow = true;
  return mesh;
}

/** Ground cover: one class id per texel (see tools/bake/ground.mjs for the list). */
export function groundTexture(pack) {
  const m = pack.meta;
  const tex = new THREE.DataTexture(pack.arrays.cls, m.nx, m.nz, THREE.RedFormat, THREE.UnsignedByteType);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  tex.userData = m;
  return tex;
}
