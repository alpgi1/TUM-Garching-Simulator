// street.js: kerbs and road paint, built from the lines tools/bake.mjs traced.
//
// A kerb is a low concrete stone along the carriageway. The ground mesh is one smooth surface, so the footway or lawn
// behind the stone is brought up to its top by a narrow ramp drawn with the ground's own material: from the road you
// see a step, from the footway nothing but the stone's edge.
import * as THREE from 'three/webgpu';
import { attribute, color, float, fract, mix, normalWorld, positionWorld, smoothstep, abs, fwidth, vec3 } from 'three/tsl';
import { tnoise } from '../look/noise.js';

const TOP = 0.13, RAMP = 0.75;                     // the stone's width and how far back the ramp reaches, in metres

/** Geometry from a list of quads; each vertex [x, y, z, nx, ny, nz, u]. */
function strip() {
  const pos = [], nrm = [], us = [], idx = [];
  return {
    quad(a, b, c, d) { const k = pos.length / 3; for (const v of [a, b, c, d]) { pos.push(v[0], v[1], v[2]); nrm.push(v[3], v[4], v[5]); us.push(v[6] ?? 0); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3); },
    build() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
      g.setAttribute('aAlong', new THREE.Float32BufferAttribute(us, 1));
      g.setIndex(idx);
      return g;
    },
  };
}

/**
 * @param {object} pack      street pack { arrays: { kerbs [x, z, h]*, kerbLens, marks [4 corners x, z]* } }
 * @param {Terrain} terrain  with its meshes built (surfaceAt must match the drawn ground)
 * @param {Material} ground  the ground material, for the ramps
 * @param {object} [o]
 * @param {boolean} [o.aged] batch 6 (D5): older paint, faded by stretches and chipped (off with ?decals=0)
 */
export function buildStreet(pack, terrain, ground, { aged = false } = {}) {
  const { kerbs, kerbLens, marks } = pack.arrays, group = new THREE.Group();
  group.name = 'street';
  const CELL = 250, chunks = new Map();
  const chunkAt = (x, z) => { const k = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`; if (!chunks.has(k)) chunks.set(k, { stone: strip(), ramp: strip() }); return chunks.get(k); };
  const Y = (x, z) => terrain.surfaceAt(x, z);
  let at = 0;
  for (const n of kerbLens) {
    const P = [];
    let along = 0;
    for (let i = 0; i < n; i++) {
      const o = (at + i) * 3, x = kerbs[o], z = kerbs[o + 1], a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
      const dx = kerbs[(at + b) * 3] - kerbs[(at + a) * 3], dz = kerbs[(at + b) * 3 + 1] - kerbs[(at + a) * 3 + 1], L = Math.hypot(dx, dz) || 1;
      if (i) along += Math.hypot(x - kerbs[o - 3], z - kerbs[o - 2]);
      P.push({ x, z, h: kerbs[o + 2], ox: dz / L, oz: -dx / L, along });
    }
    at += n;
    for (let i = 1; i < n; i++) {
      const A = P[i - 1], B = P[i], c = chunkAt(A.x, A.z);
      // a vertex `out` metres back from the edge and `up` metres above the ground there
      const v = (p, out, up, face) => { const x = p.x + p.ox * out, z = p.z + p.oz * out; return [x, Y(x, z) + up, z, face ? -p.ox : 0, face ? 0 : 1, face ? -p.oz : 0, p.along]; };
      c.stone.quad(v(A, 0, -0.06, true), v(B, 0, -0.06, true), v(B, 0.008, B.h - 0.006, true), v(A, 0.008, A.h - 0.006, true));
      c.stone.quad(v(A, 0.008, A.h - 0.006), v(B, 0.008, B.h - 0.006), v(B, TOP, B.h), v(A, TOP, A.h));
      c.ramp.quad(v(A, TOP, A.h - 0.003), v(B, TOP, B.h - 0.003), v(B, RAMP, -0.02), v(A, RAMP, -0.02));
    }
  }

  const along = attribute('aAlong', 'float'), joint = smoothstep(float(0.006), float(0.012).add(fwidth(along)), abs(fract(along).sub(0.5)));   // one-metre stones
  const stoneMat = new THREE.MeshStandardNodeMaterial({ roughness: 0.88, side: THREE.DoubleSide });
  stoneMat.colorNode = color('#b9b5ab').mul(tnoise(positionWorld.xz.mul(3.1), 1).mul(0.22).add(0.88)).mul(joint.mul(0.35).add(0.65));
  for (const [k, c] of chunks) for (const [name, mat] of [['stone', stoneMat], ['ramp', ground]]) {
    const m = new THREE.Mesh(c[name].build(), mat);
    m.name = `kerb-${name}-${k}`;
    m.receiveShadow = true;
    group.add(m);
  }

  // paint: thin quads cut into pieces of about a metre so they follow the ground
  const paint = strip();
  for (let i = 0; i < marks.length; i += 8) {
    const [ax, az, bx, bz, cx, cz, dx, dz] = marks.subarray(i, i + 8), n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.8));
    const v = (t, side) => { const x = side ? dx + (cx - dx) * t : ax + (bx - ax) * t, z = side ? dz + (cz - dz) * t : az + (bz - az) * t; return [x, Y(x, z) + 0.012, z, 0, 1, 0]; };
    for (let k = 0; k < n; k++) paint.quad(v(k / n, 0), v(k / n, 1), v((k + 1) / n, 1), v((k + 1) / n, 0));
  }
  const paintMat = new THREE.MeshStandardNodeMaterial({ roughness: 0.72, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const worn = tnoise(positionWorld.xz.mul(5.3), 2).mul(0.6).add(tnoise(positionWorld.xz.mul(19), 3).mul(0.4));
  paintMat.colorNode = mix(vec3(0.6, 0.59, 0.57), vec3(0.78, 0.78, 0.76), normalWorld.y.mul(worn));
  paintMat.opacityNode = smoothstep(0.2, 0.42, worn).mul(0.35).add(0.6);
  if (aged) {
    // batch 6 (D5): every stretch of paint has its own age (some lines fresh, some nearly gone), and old paint is
    // chipped: small bare flecks that grow and join as it ages
    const P = positionWorld.xz, age = smoothstep(0.3, 0.75, tnoise(P.mul(0.08), 1));
    const chips = tnoise(P.mul(23), 0).mul(0.6).add(tnoise(P.mul(57), 2).mul(0.4));
    const keep = smoothstep(age.mul(0.35).add(0.18), age.mul(0.35).add(0.26), chips);
    paintMat.colorNode = mix(vec3(0.6, 0.59, 0.57), vec3(0.78, 0.78, 0.76), normalWorld.y.mul(worn)).mul(age.mul(-0.12).add(1));
    paintMat.opacityNode = smoothstep(0.2, 0.42, worn).mul(0.35).add(0.6).mul(keep).mul(age.mul(-0.45).add(1));
  }
  const m = new THREE.Mesh(paint.build(), paintMat);
  m.name = 'road-paint';
  m.receiveShadow = true;
  group.add(m);
  return group;
}
