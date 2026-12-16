// Trilinear sampling in stacked XZ slices. The map is kept linear and has no mip chain.
// The caller disables the authored sun bounce when the simulated clock is active.
import { DataTexture, LinearFilter } from 'three/webgpu';
import { floor, fract, min, mix, select, smoothstep, texture, vec2, vec3, vec4 } from 'three/tsl';
import { loadBytes, loadPack } from '../data/pack.js';

let atlas, halls;
const neutral = vec4(0, 0, 0, 1);
const width = 52,
  depth = 28,
  layers = 12;
const length = width * depth * layers * 4;

export async function prepareCourtLight() {
  const [court, { meta, arrays }] = await Promise.all([
    loadBytes('./assets/autumn/court-light.bin.gz'),
    loadPack('./assets/autumn/hall-light.bin.gz'),
  ]);
  const bytes = new Uint8Array(3 * length);
  const fields = [new Uint8Array(court), arrays.mi, arrays.mensa];
  for (const [i, field] of fields.entries()) {
    if (field?.length !== length) throw Error('Invalid light volume ' + i);
    bytes.set(field, i * length);
  }
  halls = meta;
  atlas = new DataTexture(bytes, width, depth * layers * 3);
  atlas.minFilter = atlas.magFilter = LinearFilter;
  atlas.needsUpdate = true;
  return atlas;
}

export function courtLight(p) {
  if (!atlas) return neutral;
  // The sites occupy separate z bands with a wide neutral gap. Select coordinates
  // before sampling so all three buildings share one texture and two filtered reads.
  const mi = p.z.greaterThan(-100),
    mensa = p.z.lessThan(-400);
  const origin = select(mi, vec3(...halls.mi.origin), select(mensa, vec3(...halls.mensa.origin), vec3(197, 5.7, -287)));
  const scale = select(mi, vec3(...halls.mi.step), select(mensa, vec3(...halls.mensa.step), vec3(1)));
  const start = select(mi, layers, select(mensa, 2 * layers, 0));
  const q = p.sub(origin).div(scale);
  const last = vec3(width - 1, layers - 1, depth - 1);
  const a = q.clamp(vec3(0), last);
  const layer = floor(a.y);
  const sample = y =>
    texture(atlas, vec2(a.x.add(0.5), a.z.add(0.5).add(y.add(start).mul(depth))).div(vec2(width, depth * layers * 3))).level(0);
  const light = mix(sample(layer), sample(layer.add(1).min(layers - 1)), fract(a.y));
  const edge = min(q, last.sub(q));
  const mask = smoothstep(0, 3, min(edge.x, min(edge.z, edge.y.add(2))));
  return mix(neutral, light, mask);
}
