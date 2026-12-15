// world.mjs: the baked campus as the player's collision world, loaded in Node without a GPU.
//
//   import { loadWorld } from './world.mjs';
//   const { world, terrain, manifest, models, holes } = loadWorld();
//
// Built as src/main.js builds it: LoD2 chunks, the hand-made models' solid parts with their stair pits, street furniture,
// hedges and walls. Tree trunks are left out (the forest needs a renderer). Same as the set-up in walk.mjs.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { decodePack } from '../../src/data/pack.js';
import { Terrain, groundTexture } from '../../src/world/terrain.js';
import { chunkMesh } from '../../src/world/buildings.js';
import { CollisionWorld } from '../../src/player/collision.js';

const PACK = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'data', 'pack');
const load = f => decodePack(new Uint8Array(gunzipSync(readFileSync(join(PACK, f)))).buffer);

export function loadWorld() {
  const manifest = JSON.parse(readFileSync(join(PACK, 'manifest.json'), 'utf8'));
  const terrain = new Terrain(load(manifest.terrain));
  const groundTex = groundTexture(load(manifest.ground));
  const modelPack = load(manifest.models);
  const probeMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const chunks = manifest.buildings.chunks.map(c => chunkMesh(load(c), probeMat));

  const { models, posQ } = modelPack.meta, solids = [], holes = [];
  for (const m of models) {
    const g = new THREE.BufferGeometry(), idx = modelPack.arrays[`${m.id}.idx`];
    g.setAttribute('position', new THREE.BufferAttribute(modelPack.arrays[`${m.id}.pos`], 3));
    g.setIndex(new THREE.BufferAttribute(new idx.constructor(idx.subarray(0, m.solid)), 1));
    g.computeBoundingBox();
    const o = new THREE.Mesh(g, probeMat);
    o.position.set(...m.origin); o.scale.setScalar(1 / posQ); o.updateMatrix();
    m.box = g.boundingBox.clone().applyMatrix4(o.matrix);
    solids.push(o);
    for (const h of m.holes) { const xs = h.poly.map(p => p[0]), zs = h.poly.map(p => p[1]); holes.push({ x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), floor: h.floor }); }
  }
  terrain.meshStep = 2;                                 // as terrain.buildMeshes sets them
  terrain.holes = holes;
  const world = new CollisionWorld({ terrain, ground: groundTex, chunks: [...chunks, ...solids], props: load(manifest.props), forest: { eachTrunk() {} }, campus: manifest.campus });
  return { world, terrain, manifest, models, holes, chunks, solids };
}
