// Munich civil light for the autumn scene. Keep the daytime path free of
// the extra ground sampler. The environment is static for one play session.
import * as T from 'three/webgpu';
import { vec3, mix, step, texture, vec2 } from 'three/tsl';
import { STYLE } from './style.js';
import { munichTime, sunPosition } from './sun.js';

const query = new URLSearchParams(globalThis.location?.search ?? '');
export function twilight(date) {
  const height = sunPosition(date).dir[1];
  return 1 - T.MathUtils.smoothstep(height, -0.106, 0.118);
}
const date = munichTime(query.get('d') || '2026-10-15', query.get('t') || '11:00');
export const night = STYLE.autumn ? twilight(date) : 0;
const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: 'numeric', hourCycle: 'h23' });
const hour = Number(clock.format(date));
const late = hour < 6 || hour >= 23;

// Deterministic room lighting. Each set of adjacent panes shares its
// interior, colour temperature and switch. Keep all mullions opaque.
export function office(inside, switchId, variation) {
  if (!night) return inside;
  const on = step(late ? 0.884 : 0.596, switchId);
  const lamp = mix(vec3(1, 0.51, 0.21), vec3(1, 0.87, 0.61), variation);
  const lit = inside.mul(lamp).mul(variation.mul(1.46).add(2.94)).add(lamp.mul(0.074));
  return mix(inside, mix(inside.mul(vec3(0.048, 0.077, 0.14)), lit, on), night);
}

// Cosine falloff from a 3.9 m post top onto a level walk. At this distance
// a single scalar texel per metre is enough. No shadow or per-light passes.
export function pools(points) {
  const sources = [];
  for (let i = 0; i < points.length; i += 5) if (points[i + 4] === 0) sources.push([points[i], points[i + 2]]);
  let x0 = 0,
    z0 = 0,
    x1 = 1,
    z1 = 1;
  for (const [x, z] of sources) {
    x0 = Math.min(x0, Math.floor(x) - 14);
    x1 = Math.max(x1, Math.ceil(x) + 14);
    z0 = Math.min(z0, Math.floor(z) - 14);
    z1 = Math.max(z1, Math.ceil(z) + 14);
  }
  const w = x1 - x0 + 1,
    h = z1 - z0 + 1;
  const pixels = new Uint8Array(w * h);
  for (const [x, z] of sources) {
    const u = x - x0,
      v = z - z0;
    for (let i = Math.floor(u) - 12; i <= u + 12; i++)
      for (let j = Math.floor(v) - 12; j <= v + 12; j++) {
        const d2 = (u - i) ** 2 + (v - j) ** 2;
        if (d2 >= 144) continue;
        const weight = (1 + d2 / 15.21) ** -1.5 * (1 - T.MathUtils.smoothstep(d2, 50, 144));
        const k = j * w + i;
        pixels[k] = Math.min(255, pixels[k] + Math.round(weight * 223));
      }
  }
  return { x0, z0, w, h, pixels, count: sources.length };
}

let spill = null;
export function lightWalks(points) {
  if (!night) return;
  // Entrance fixtures already drawn on the MW and MI canopies. Extra samples
  // below long strips approximate reflected light.
  const { w, h, x0, z0, pixels } = pools([
    ...points,
    ...fixtures.flatMap(([x, y, z]) => [x, y, z, 0, 0]),
    205,
    6,
    -277,
    0,
    0,
    205,
    6,
    -273,
    0,
    0,
    260,
    6,
    -262,
    0,
    0,
    265.7,
    6,
    -262,
    0,
    0,
  ]);
  const map = new T.DataTexture(pixels, w, h, T.RedFormat);
  map.needsUpdate = true;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  const sampler = texture(map);
  spill = pos => sampler.sample(pos.sub(vec2(x0 - 0.5, z0 - 0.5)).div(vec2(w, h))).r;
}

export function lightAt(pos, stone) {
  return stone
    .mul(vec3(1.17, 0.737, 0.393))
    .mul(spill(pos))
    .mul(night);
}

// Approximate entrance fixtures. They light nearby people and objects as well
// as the floor. Keep a single inverse-square light, fading it to zero well
// before the next group can be picked to prevent travelling highlights.
const fixtures = [
  [205.45, 8.32, -275],
  [59.71, 9.02, 70.56],
  [262.5, 8.71, -261.18, 14],
  [245, 8.54, -187.4, 14],
  [222, 8.0, -79.2, 14],
  [284.31, 8.74, -542.78],
  [315.7, 4.12, -352.68],
];
export function entranceLight(parent) {
  if (!night) return null;
  const light = new T.PointLight(0xffcc88, 0, 11, 2);
  parent.add(light);
  return camera => {
    let closest = 16, power = 0;
    for (const [x, y, z, intensity = 48] of fixtures) {
      const d = Math.hypot(camera.position.x - x, camera.position.y - y, camera.position.z - z);
      if (d >= closest) continue;
      closest = d;
      power = intensity;
      light.position.set(x, y, z);
    }
    light.intensity = power * night * (1 - T.MathUtils.smoothstep(closest, 9, 16));
  };
}
