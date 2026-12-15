// bars.js: the upright bars of a railing, drawn on one flat quad instead of hundreds of thin boxes (batch 6: the
// railings of the MI building's Magistrale, kit surface magiBars). The quad's u (metres along the railing, the same
// attribute aKit as the kit material) sets the bars: 18 mm flat bars every 11 cm (photos). Where a bar gets thinner than
// a pixel the pattern fades into its average cover, so a long gallery seen at a slant greys out instead of shimmering.
// Two-sided, blended, writes no depth: one mesh for every railing of a model.
import * as THREE from 'three/webgpu';
import { Fn, attribute, float, fract, abs, clamp, fwidth, mix, smoothstep, max } from 'three/tsl';
import { KIT } from './kitmaterials.js';

const PERIOD = 0.11, BAR = 0.018;

export function barsMaterial() {
  const s = KIT.find(m => m.name === 'magiBars');
  const mat = new THREE.MeshStandardNodeMaterial({ color: s.color, roughness: s.rough, metalness: s.metal, side: THREE.DoubleSide, transparent: true, depthWrite: false });
  mat.opacityNode = Fn(() => {
    const t = attribute('aKit', 'vec4').x.div(PERIOD), w = max(fwidth(t), 1e-4);
    const d = abs(fract(t).sub(0.5)).mul(2);                   // 0 in the middle of a bar, 1 halfway to the next
    const half = float(BAR / PERIOD);
    const sharp = clamp(half.sub(d).div(w.mul(2)).add(0.5), 0, 1);
    return mix(sharp, half, smoothstep(0.25, 0.7, w)).mul(0.95);
  })();
  return mat;
}
