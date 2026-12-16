// buildings.js: baked LoD2 chunks -> meshes.
//
// Each chunk pack holds quantised positions (int16, step metres per unit, relative to the chunk origin), int8 normals,
// int16 facade coordinates (see tools/bake/mesh.mjs) and a building index per vertex.
import * as THREE from 'three';
import { STYLE } from '../look/style.js';

export function chunkMesh(pack, material) {
  const { meta, arrays } = pack;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(arrays.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(arrays.nrm, 3, true));
  // integers that the shader reads as integers: the WebGL 2 fallback must then bind them with vertexAttribIPointer
  // (WebGPU picks the format from the array alone)
  for (const [name, a, n] of [['aFac', arrays.fac, 4], ['aBid', arrays.bid, 1]]) {
    const attr = new THREE.BufferAttribute(a, n);
    attr.gpuType = THREE.IntType;
    g.setAttribute(name, attr);
  }
  if (STYLE.autumn || STYLE.maket) {
    const sky = arrays.sky ? Float32Array.from(arrays.sky, x => x / 255) : new Float32Array(arrays.pos.length / 3).fill(1);
    g.setAttribute('aSky', new THREE.BufferAttribute(sky, 1));
  }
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
