// Painted sky and ground shadows share a world-space cloud field.
// Tone presets control the light and haze (src/look/tones.js).
import * as THREE from 'three/webgpu';
import {
  Fn, uniform, vec2, vec3, vec4, float, max, min, mix, pow, smoothstep, dot, normalize, clamp, length, time,
  positionWorld, cameraPosition, fog, fwidth, atan, texture, sqrt, step,
} from 'three/tsl';
import { paintClouds, elevationSpan } from './cloudField.js';
import { skyUniforms, hazeFactor } from './sky.js';
import { windUniforms } from './wind.js';
import { TONE } from './tones.js';

const lin = (r, g, b) => new THREE.Color(r, g, b);

export const cloudUniforms = {
  height: uniform(3800),            // metres, radius of the cumulus shell
  lit: uniform(lin(...TONE.sky.cloudLit)),
  shade: uniform(lin(...TONE.sky.cloudShade)),
  shadow: uniform(0.25),            // share of the sun a thick cloud takes away (kept subtle)
  // the painted cumulus in the sky (cumulus below): how many of the places in each ring hold a cloud, and their drift
  lowCover: uniform(0.6),
  highCover: uniform(0.4),
  drift: uniform(0.0004),           // turns of the sky per second
};

export const skyPaint = {
  zenith: uniform(lin(...TONE.sky.zenith)),
  mid: uniform(lin(...TONE.sky.mid)),
  horizon: uniform(lin(...TONE.sky.horizon)),
  haze: uniform(lin(...TONE.sky.haze)),
  ground: uniform(lin(...TONE.sky.ground)),
  bands: uniform(4),                // soft steps between zenith and horizon
  hazeShape: uniform(TONE.sky.hazeShape),   // < 1 thickens the near haze, painting distance in layers
  hazeGain: uniform(TONE.sky.hazeGain),
};

let field;
function sampleShell(origin, ray) {
  const u = cloudUniforms;
  // Positive solution of |origin + t*ray|² = radius². Clamp for a free
  // camera beyond the shell. azimuth wraps exactly at the texture seam.
  const along = dot(origin, ray);
  const t = max(0, sqrt(max(0, along.mul(along).add(u.height.mul(u.height)).sub(dot(origin, origin)))).sub(along));
  const radial = origin.add(ray.mul(t)).div(u.height);
  const az = atan(radial.z, radial.x.add(1e-7)).div(TAU).add(time.mul(u.drift).mul(windUniforms.cloudSpeed.div(9)));
  const texel = texture(field ??= paintClouds(), vec2(az,radial.y.div(elevationSpan))).level(0);
  const upper = step(.5, texel.a);
  const threshold = texel.a.sub(upper.mul(.51)).div(.48);
  const cover = mix(u.lowCover, u.highCover, upper);
  return { radial, texel, active: step(threshold,cover).mul(smoothstep(0,.035,radial.y)) };
}

export const cloudShadow = Fn(() => {
  const s = normalize(skyUniforms.sunDir);
  const { texel, active } = sampleShell(positionWorld,s);
  const penumbra = smoothstep(.08,.92,texel.r);
  return float(1).sub(penumbra.mul(active).mul(cloudUniforms.shadow).mul(smoothstep(0,.06,s.y)));
});

// Modulate only direct light. The ordinary material response, cascades,
// hemispheric light and night illumination retain their own intensities.
export function linkSunClouds(sun) {
  const q = new URLSearchParams(globalThis.location?.search ?? '');
  if (q.get('clouds') === '0' || q.get('cshadow') === '0') return;
  const energy = uniform(new THREE.Color()).onRenderUpdate(() => energy.value.copy(sun.color).multiplyScalar(sun.intensity));
  sun.colorNode = energy.mul(cloudShadow());
}


/** The painted sky without clouds along a unit direction (linear HDR, like skyRadiance). */
export const paintedSky = Fn(([dir]) => {
  const p = skyPaint, s = normalize(skyUniforms.sunDir);
  const up = max(dir.y, 0), g = pow(float(1).sub(up), 2.4);
  // soft bands: flat steps with smooth risers between zenith, mid blue and horizon
  const k = g.mul(p.bands), stepG = k.floor().add(smoothstep(0.25, 0.75, k.fract())).div(p.bands);
  const col = mix(mix(p.zenith, p.mid, smoothstep(0, 0.5, stepG)), p.horizon, smoothstep(0.45, 1, stepG)).toVar();
  // a little brighter on the sun's side, and the pale band right at the horizon
  const side = dot(normalize(dir.xz.add(1e-5)), normalize(s.xz.add(1e-5))).mul(0.5).add(0.5);
  col.mulAssign(mix(0.92, 1.1, side.mul(g)));
  col.assign(mix(col, p.haze, pow(float(1).sub(up), 16).mul(0.85)));
  const day = smoothstep(-0.12, 0.25, clamp(s.y, -0.2, 1));
  col.mulAssign(mix(0.05, 1, day));
  col.assign(mix(col, p.ground.mul(mix(0.05, 1, day)), smoothstep(0.0, -0.06, dir.y)));
  return col;
});

const TAU = Math.PI * 2;
export const skyClouds = Fn(([dir]) => {
  const { radial, texel, active } = sampleShell(cameraPosition,dir);
  const side = normalize(vec2(radial.z.negate(), radial.x).add(1e-6));
  const sunward = dot(side,normalize(skyUniforms.sunDir.xz.add(1e-6)));
  const highlight = texel.g.sub(.5).mul(sunward).mul(.64).add(.68);
  const above = smoothstep(0,1,texel.b);
  const pigment = mix(cloudUniforms.shade,cloudUniforms.lit,above.mul(highlight));
  const col = mix(skyPaint.haze,pigment,smoothstep(0,.15,radial.y).mul(.55).add(.45));
  const w = fwidth(texel.r).clamp(.065,.48);
  return vec4(col,smoothstep(float(.5).sub(w),float(.5).add(w),texel.r).mul(active));
});

/** The sun: a flat disc with a soft halo. */
const sunDisc = dir => {
  const s = normalize(skyUniforms.sunDir), c = max(dot(dir, s), 0);
  return skyUniforms.sunColor.mul(smoothstep(0.99992, 0.99996, c).mul(skyUniforms.sunDisc).add(pow(c, 80).mul(0.5)).add(pow(c, 9).mul(0.12)));
};

/** The dome's colour for look A. */
export function paintedSkyColor(withClouds) {
  const dir = normalize(positionWorld.sub(cameraPosition));
  const base = paintedSky(dir).add(sunDisc(dir));
  if (!withClouds) return base;
  const cl = skyClouds(dir);
  return mix(base, cl.rgb, cl.a);
}

/** Look A's haze as the scene's fog: thicker near, the painted horizon behind, so distance reads in layers. */
export function paintedFog(originHeight = 470) {
  const toP = positionWorld.sub(cameraPosition), viewDir = normalize(toP);
  const flat = normalize(vec3(viewDir.x, max(viewDir.y, 0.015), viewDir.z));
  const meanHeight = positionWorld.y.add(cameraPosition.y).mul(0.5).add(originHeight);
  const f = hazeFactor(length(toP), meanHeight);
  const k = min(pow(f, skyPaint.hazeShape).mul(skyPaint.hazeGain), 0.94);
  return fog(paintedSky(flat).mul(0.95), k);
}


/** What glass mirrors in look A: the painted sky above, a pale band at the horizon, dark trees and walls below. */
export const glassSky = R => mix(mix(vec3(0.045, 0.058, 0.07), skyPaint.horizon.mul(0.85), smoothstep(-0.22, 0.03, R.y)), skyPaint.mid, smoothstep(0.1, 0.6, R.y));
