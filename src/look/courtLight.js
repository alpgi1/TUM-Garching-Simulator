// Trilinear sampling in stacked XZ slices. The map is kept linear and has no mip chain.
// Sun-dependent energy fades out when the simulated clock overrides the authored lighting.
import { DataTexture, LinearFilter } from 'three/webgpu';
import { floor, fract, min, mix, smoothstep, texture, vec2, vec3, vec4 } from 'three/tsl';
import { loadBytes } from '../data/pack.js';

let atlas;
const neutral = vec4(0, 0, 0, 1);
export async function prepareCourtLight() {
  const bytes = new Uint8Array(await loadBytes('./assets/autumn/court-light.bin.gz'));
  if (bytes.length !== 52 * 28 * 12 * 4) throw Error('Invalid MW light volume');
  atlas = new DataTexture(bytes, 52, 28 * 12);
  atlas.minFilter = atlas.magFilter = LinearFilter;
  atlas.needsUpdate = true;
}

export function courtLight(p) {
  if (!atlas) return neutral;
  const q = p.sub(vec3(197, 5.7, -287)),
    last = vec3(51, 11, 27);
  const a = q.clamp(vec3(0), last);
  const layer = floor(a.y);
  const sample = y => texture(atlas, vec2(a.x.add(0.5), a.z.add(0.5).add(y.mul(28))).div(vec2(52, 336))).level(0);
  const light = mix(sample(layer), sample(layer.add(1).min(11)), fract(a.y));
  const edge = min(q, last.sub(q));
  const mask = smoothstep(0, 3, min(edge.x, min(edge.z, edge.y.add(2))));
  return mix(neutral, light, mask);
}
