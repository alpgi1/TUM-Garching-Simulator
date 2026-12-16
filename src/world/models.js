// models.js: the hand-made models (tools/models, packed by tools/bake/models.mjs) -> meshes, and a collision mesh of the
// parts that stop the player.
import * as THREE from 'three/webgpu';
import { addInteriorShell } from './interiorShell.js';
import { wallMasks } from '../look/architecture.js';
import { STYLE } from '../look/style.js';
import { KIT_INDEX } from '../look/kitmaterials.js';
import { clearGlassMaterial, kitMaterial } from '../look/kit.js';
import { barsMaterial } from '../look/bars.js';

/**
 * @param {object} [occlusion]  baked occlusion per vertex (src/world/occlusion.js), for look A
 * @returns {{ group: THREE.Group, solids: THREE.Mesh[], holes: { poly: number[][], floor: number }[] }}
 *   solids: not for drawing, only for CollisionWorld; holes: where the ground is open (the stairs to the U6)
 */
export function buildModels(pack, facadeSet, groundSet, occlusion = null, materials = {}) {
  const { models, posQ, uvQ } = pack.meta, A = pack.arrays, group = new THREE.Group(), solids = [], holes = [];
  group.name = 'models';
  const mat = materials.mat ??= kitMaterial(facadeSet, groundSet), clear = materials.clear ??= clearGlassMaterial(), CLEAR = KIT_INDEX.railGlass;
  // batch 6 (the Magistrale): railings' bars get a material of their own; hidden parts only stop the player
  const BARS = KIT_INDEX.magiBars, HIDDEN = KIT_INDEX.magiHidden;
  let bars = null;
  for (const m of models) {
    const pos = new THREE.BufferAttribute(A[`${m.id}.pos`], 3), nrm = new THREE.BufferAttribute(A[`${m.id}.nrm`], 3, true);
    const q = A[`${m.id}.kit`], kit = new Float32Array(q.length), idx = A[`${m.id}.idx`];
    // w: the occlusion baked per vertex (look A, tools/bake/ao.mjs), 1 = open sky where there is none
    const ao = occlusion?.models?.[m.id];
    for (let i = 0; i < q.length; i += 4) { kit[i] = q[i] / uvQ; kit[i + 1] = q[i + 1] / uvQ; kit[i + 2] = q[i + 2]; kit[i + 3] = ao ? ao[i >> 2] / 255 : 1; }
    const aKit = new THREE.BufferAttribute(kit, 4), seen = [], through = [], barred = [];
    for (let i = 0; i < idx.length; i += 3) {
      const s = q[idx[i] * 4 + 2];
      if (s !== HIDDEN) (s === CLEAR ? through : s === BARS ? barred : seen).push(idx[i], idx[i + 1], idx[i + 2]);
    }
    const aging = STYLE.autumn && new THREE.BufferAttribute(
      wallMasks(m, pos.array, nrm.array, q, idx, posQ, materials.terrain), 4, true,
    );
    const mesh = (index, material) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', pos);
      if (aging && material === mat) g.setAttribute('aWeather', aging);
      if (material) { g.setAttribute('normal', nrm); g.setAttribute('aKit', aKit); }
      g.setIndex(new THREE.BufferAttribute(new idx.constructor(index), 1));
      g.computeBoundingBox(); g.computeBoundingSphere();
      const o = new THREE.Mesh(g, material ?? undefined);
      o.position.set(...m.origin); o.scale.setScalar(1 / posQ);
      o.matrixAutoUpdate = false; o.updateMatrix();
      o.name = `model_${m.id}`;
      return o;
    };
    const body = mesh(seen, mat);
    body.castShadow = !m.noShadow;                     // noShadow: the MI hall's glass, which lets the sun into the hall
    body.receiveShadow = true;
    if (STYLE.autumn) addInteriorShell(body, m.id, materials);
    group.add(body);
    if (through.length) {
      const panes = m.id === 'mensa' ? clearGlassMaterial() : clear;
      if (m.id === 'mensa') panes.side = THREE.DoubleSide;
      const pane = mesh(through, panes); pane.name += '_glass'; pane.receiveShadow = true; group.add(pane);
    }
    if (barred.length) { const b = mesh(barred, bars ??= barsMaterial()); b.name += '_bars'; b.receiveShadow = true; group.add(b); }
    if (m.solid) solids.push(mesh(idx.subarray(0, m.solid), null));
    holes.push(...m.holes);
  }
  return { group, solids, holes, materials };
}
