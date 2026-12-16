// materials.js: shared shader helpers and the building material (the facade itself is in facade.js, the ground in
// ground.js, trees in world/trees.js).
import * as THREE from 'three/webgpu';
import { dissolveWall } from './wallDissolve.js';
import { float, smoothstep, max, fwidth, mx_noise_float, attribute, floor } from 'three/tsl';
import { cityProfile } from '../autumn/citySites.js';
import { STYLE } from './style.js';
import { facadeNodes } from './facade.js';
import { inkTagFacade } from './ink.js';
import { maket } from './maket.js';

/** Value noise in [0, 1]. */
export const noise01 = p => mx_noise_float(p).mul(0.5).add(0.5);
/** Anti-aliased step: as sharp as the pixel footprint allows. */
export const aaStep = (edge, x) => { const e = float(edge), w = max(fwidth(x).mul(0.75), 1e-4); return smoothstep(e.sub(w), e.add(w), x); };
/** 1 inside [a, b], 0 outside, anti-aliased. */
export const band = (x, a, b) => aaStep(a, x).mul(float(1).sub(aaStep(b, x)));

/** Per-building data texture: r = eave height above ground, g = storey height, b = style * 16 + roof, a = variant. */
export function buildingInfoTexture(list) {
  const W = 256, H = Math.max(1, Math.ceil((list.length + 1) / W));
  const data = new Float32Array(W * H * 4);
  list.forEach((b, i) => {
    const [style = b.style, storey = b.storey, roof = b.roof] = (STYLE.autumn && cityProfile(b)) || [];
    data.set([b.eave, storey, style * 16 + roof, b.variant], i * 4);
  });
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.FloatType);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

export function buildingMaterial(infoTex, facScale, set) {
  const mat = new THREE.MeshPhysicalNodeMaterial();
  const f = facadeNodes(infoTex, facScale, set);
  mat.colorNode = f.color;
  mat.normalNode = f.normal;
  mat.roughnessNode = f.roughness;
  mat.metalnessNode = f.metalness;
  mat.iorNode = f.ior;
  mat.emissiveNode = f.emissive;
  mat.aoNode = f.ao;
  inkTagFacade(mat, floor(attribute('aBid', 'float').add(0.5)));    // look B: the building as the ink id (src/look/ink.js)
  dissolveWall(mat);
  return maket(mat);           // look A's light (a no-op in today's look)
}


