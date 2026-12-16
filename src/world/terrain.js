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
    // Laser interpolation across the MW roof can rise above the faculty road.
    // Cap the affected grid nodes before either collision or render meshes sample them.
    for (let j = Math.max(0, Math.floor((-278.7-m.z0)/(2*m.cell))*2); j < m.nz && m.z0+j*m.cell < -262; j++) {
      for (let i = Math.max(0, Math.floor((-36.9-m.x0)/(2*m.cell))*2); i < nx && m.x0+i*m.cell <= 200; i++) {
        const k = j * nx + i;
        h[k] = Math.min(5.89, h[k]);
      }
    }
    this.h = h;
    this.holes = [];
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
    for (const o of this.holes) if (x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1) return o.floor;
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = (j * nx + i) * s;
    const b = h[k + s], d = h[k + nx * s];
    return u + v < 1 ? h[k] * (1 - u - v) + b * u + d * v : h[k + nx * s + s] * (u + v - 1) + b * (1 - v) + d * (1 - u);
  }

  /**
   * Split the grid into chunks x chunks meshes, sampling every `step` cells.
   * holes: rectangles { x0, x1, z0, z1, floor } cut out of the ground (stairs going down); surfaceAt answers with
   * their floor.
   */
  buildMeshes(material, { step = 2, chunks = 4, holes = [] } = {}) {
    this.meshStep = step;
    this.holes = holes;
    const group = new THREE.Group();
    group.name = 'terrain';
    const qx = Math.floor((this.nx - 1) / step), qz = Math.floor((this.nz - 1) / step); // quads per axis
    for (let cj = 0; cj < chunks; cj++) for (let ci = 0; ci < chunks; ci++) {
      const a0 = Math.floor(ci * qx / chunks), a1 = Math.floor((ci + 1) * qx / chunks);
      const b0 = Math.floor(cj * qz / chunks), b1 = Math.floor((cj + 1) * qz / chunks);
      const w = a1 - a0 + 1, hgt = b1 - b0 + 1;
      let pos = new Float32Array(w * hgt * 3), nrm = new Float32Array(w * hgt * 3);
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
      let idx = new (w * hgt > 65535 ? Uint32Array : Uint16Array)((w - 1) * (hgt - 1) * 6);
      let q = 0;
      for (let y = 0; y < hgt - 1; y++) for (let x = 0; x < w - 1; x++) {
        const k = y * w + x;
        idx[q++] = k; idx[q++] = k + w; idx[q++] = k + 1;
        idx[q++] = k + 1; idx[q++] = k + w; idx[q++] = k + w + 1;
      }
      const X0 = pos[0], Z0 = pos[2], X1 = pos[pos.length - 3], Z1 = pos[pos.length - 1], cuts = holes.filter(o => o.x1 > X0 && o.x0 < X1 && o.z1 > Z0 && o.z0 < Z1);
      if (cuts.length) ({ pos, nrm, idx } = cutHoles(pos, nrm, idx, cuts));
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

/** The mesh without the parts of its triangles that lie in the holes: each such triangle is cut into the pieces west and
 *  east of the hole and those north and south of it. */
function cutHoles(pos, nrm, idx, holes) {
  const P = Array.from(pos), N = Array.from(nrm), out = [];
  const clip = (poly, axis, at, sign) => {                              // the part of a polygon where sign * (p[axis] - at) >= 0
    const r = [];
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length], da = sign * (a[axis] - at), db = sign * (b[axis] - at);
      if (da >= 0) r.push(a);
      if (da * db < 0) { const t = da / (da - db); r.push(a.map((v, k) => v + (b[k] - v) * t)); }
    });
    return r;
  };
  for (let i = 0; i < idx.length; i += 3) {
    let parts = [[0, 1, 2].map(k => { const v = idx[i + k] * 3; return [pos[v], pos[v + 1], pos[v + 2], nrm[v], nrm[v + 1], nrm[v + 2]]; })], whole = true;
    for (const o of holes) {
      const t = parts.flat(), xs = t.map(v => v[0]), zs = t.map(v => v[2]);
      if (Math.max(...xs) <= o.x0 || Math.min(...xs) >= o.x1 || Math.max(...zs) <= o.z0 || Math.min(...zs) >= o.z1) continue;
      whole = false;
      parts = parts.flatMap(q => {
        const mid = clip(clip(q, 0, o.x0, 1), 0, o.x1, -1);
        return [clip(q, 0, o.x0, -1), clip(q, 0, o.x1, 1), clip(mid, 2, o.z0, -1), clip(mid, 2, o.z1, 1)].filter(r => r.length > 2);
      });
    }
    if (whole) { out.push(idx[i], idx[i + 1], idx[i + 2]); continue; }
    for (const q of parts) {
      const k = P.length / 3;
      for (const v of q) { P.push(v[0], v[1], v[2]); N.push(v[3], v[4], v[5]); }
      for (let j = 1; j + 1 < q.length; j++) out.push(k, k + j, k + j + 1);
    }
  }
  return { pos: Float32Array.from(P), nrm: Float32Array.from(N), idx: new (P.length / 3 > 65535 ? Uint32Array : Uint16Array)(out) };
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

/** Ground cover: class id in red, distance to the edge of the class in green (see tools/bake/ground.mjs). */
export function groundTexture(pack) {
  const m = pack.meta, { cls, edge } = pack.arrays, data = new Uint8Array(cls.length * 2);
  for (let i = 0; i < cls.length; i++) { data[i * 2] = cls[i]; data[i * 2 + 1] = edge[i]; }
  const tex = new THREE.DataTexture(data, m.nx, m.nz, THREE.RGFormat, THREE.UnsignedByteType);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  tex.userData = m;
  return tex;
}
