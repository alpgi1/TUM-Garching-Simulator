import { paintedTexture } from '../data/stream.js';
import { night } from './evening.js';
import * as T from 'three/webgpu';
import {
  cameraPosition,
  positionWorld,
  vec2,
  vec3,
  select,
  abs,
  max,
  mix,
  smoothstep,
  float,
  texture,
  normalize,
  reflect,
} from 'three/tsl';

// Four horizontal views baked with tools/bake/drum.mjs. A 92° field of view
// leaves a small overlap at every join. Sample a fixed mip for brushed steel.
const atlas = texture(new T.Texture());
const enabled = new URLSearchParams(globalThis.location?.search ?? '').get('probe') !== '0';

export async function prepareDrum(loader) {
  if (!enabled) return;
  const map = await paintedTexture(loader, './assets/autumn/mi-reflection.webp');
  map.colorSpace = T.SRGBColorSpace;
  atlas.value = map;
}

export function drumLight(N, base, glow, rough) {
  if (!enabled) return;
  const r = reflect(normalize(positionWorld.sub(cameraPosition)), N);
  const eastWest = abs(r.x).greaterThan(abs(r.z));
  const east = r.x.greaterThan(0),
    south = r.z.greaterThan(0);
  const face = select(eastWest, select(east, 1, 3), select(south, 2, 0));
  const right = select(eastWest, select(east, r.z, r.z.negate()), select(south, r.x.negate(), r.x));
  const depth = max(0.001, max(abs(r.x), abs(r.z)));
  const uv = vec2(right, r.y)
    .div(depth.mul(2 * Math.tan((46 * Math.PI) / 180)))
    .add(0.5)
    .clamp(0.008, 0.992);
  const field = atlas.sample(vec2(uv.x.add(float(face)).mul(0.25), uv.y)).level(1).rgb;
  const pitch = r.y.div(depth);
  const sky = mix(vec3(0.69, 0.78, 0.85), vec3(0.205, 0.316, 0.48), smoothstep(0.1, 2.1, pitch));
  const fill = mix(vec3(0.23, 0.197, 0.16), sky, smoothstep(-0.4, 0.4, pitch));
  const light = mix(field, fill, smoothstep(0.71, 1, abs(pitch)));
  glow.assign(base.mul(1 - night * .88).mul(light).mul(vec3(2.42, 2.4, 2.51)));
  base.mulAssign(0.29);
  rough.assign(0.21);
}
