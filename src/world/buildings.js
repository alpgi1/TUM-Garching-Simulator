// buildings.js: baked LoD2 chunks -> meshes.
//
// Each chunk pack holds quantised positions (int16, step metres per unit, relative to the chunk origin), int8 normals,
// int16 facade coordinates (see tools/bake/mesh.mjs) and a building index per vertex.
import * as THREE from 'three';

export function chunkMesh(pack, material) {
  const { meta, arrays } = pack;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(arrays.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(arrays.nrm, 3, true));
  g.setAttribute('aFac', new THREE.BufferAttribute(arrays.fac, 4));
  g.setAttribute('aBid', new THREE.BufferAttribute(arrays.bid, 1));
  g.setIndex(new THREE.BufferAttribute(arrays.idx, 1));
  g.computeBoundingSphere();
  g.computeBoundingBox();
  const mesh = new THREE.Mesh(g, material);
  mesh.position.set(meta.ox, meta.oy, meta.oz);
  mesh.scale.setScalar(meta.step);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.name = `buildings_${meta.key}`;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return mesh;
}
