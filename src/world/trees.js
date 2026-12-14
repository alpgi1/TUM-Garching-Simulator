// trees.js: instanced trees from the baked tree points (Bavarian Einzelbäume, plus OSM trees where those are missing).
//
// Batch 1 uses two simple shapes, a broadleaf of clustered spheres and a conifer of stacked cones, both one unit tall
// and scaled per instance. Batch 2 gives them wind and a softer crown shading.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function paint(g, hex) {
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g.index ? g.toNonIndexed() : g;
}

/** A 20-face icosahedron with normals pointing out from its centre, so it shades like a sphere. */
function blob(r, x, y, z) {
  const g = new THREE.IcosahedronGeometry(r, 0);
  const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  return paint(g.translate(x, y, z), '#ffffff');
}

function broadleaf() {
  const trunk = paint(new THREE.CylinderGeometry(0.018, 0.028, 0.42, 6, 1, true).translate(0, 0.21, 0), '#5b4a3c');
  const blobs = [[0, 0.62, 0, 0.27], [0.12, 0.52, 0.07, 0.2], [-0.11, 0.55, -0.06, 0.21], [0.02, 0.8, -0.03, 0.19], [-0.04, 0.5, 0.13, 0.18]]
    .map(([x, y, z, r]) => blob(r, x, y, z));
  return mergeGeometries([trunk, ...blobs]);
}

function conifer() {
  const trunk = paint(new THREE.CylinderGeometry(0.012, 0.022, 0.3, 5, 1, true).translate(0, 0.15, 0), '#56463a');
  const cones = [[0.24, 0.17, 0.42], [0.43, 0.14, 0.34], [0.6, 0.1, 0.3]]
    .map(([y, r, h]) => paint(new THREE.ConeGeometry(r, h, 7, 1, true).translate(0, y + h / 2, 0), '#ffffff'));
  return mergeGeometries([trunk, ...cones]);
}

/** pack.arrays: xyz (f32 x, ground y, z), h (f32 height), kind (u8: 0 broadleaf, 1 conifer) */
export function treeMeshes(pack, material, { castShadow = true } = {}) {
  const { xyz, h, kind } = pack.arrays;
  const n = h.length;
  const group = new THREE.Group();
  group.name = 'trees';
  const shapes = [broadleaf(), conifer()];
  const leaf = [new THREE.Color('#4e6e3c'), new THREE.Color('#3d5a36')];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  const up = new THREE.Vector3(0, 1, 0);
  for (let k = 0; k < 2; k++) {
    let count = 0;
    for (let i = 0; i < n; i++) if (kind[i] === k) count++;
    if (!count) continue;
    const mesh = new THREE.InstancedMesh(shapes[k], material, count);
    let j = 0;
    for (let i = 0; i < n; i++) {
      if (kind[i] !== k) continue;
      const r = Math.sin(i * 12.9898) * 43758.5453 % 1, hh = h[i];
      q.setFromAxisAngle(up, r * Math.PI * 2);
      const wide = k === 0 ? 0.9 + 0.35 * Math.abs(r) : 0.85 + 0.25 * Math.abs(r);
      s.set(hh * wide, hh, hh * wide);
      p.set(xyz[i * 3], xyz[i * 3 + 1] - 0.15, xyz[i * 3 + 2]);
      mesh.setMatrixAt(j, m.compose(p, q, s));
      c.copy(leaf[k]).offsetHSL(0.02 * r, 0.06 * r, 0.05 * r);
      mesh.setColorAt(j, c);
      j++;
    }
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    mesh.name = k ? 'trees_conifer' : 'trees_broadleaf';
    group.add(mesh);
  }
  return group;
}
