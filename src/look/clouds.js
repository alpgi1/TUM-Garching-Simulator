// clouds.js: look A's sky (backlog L4, L5, L6): a painted gradient in soft bands, one layer of painted clouds drifting
// with the shared wind, their shadows on the ground and the buildings, and the stylized haze.
//
// The clouds are a flat layer at cloudUniforms.height above the campus. One density function of the position on that
// layer draws them in the sky (the view ray meets the layer) and casts their shadows (the ray from a surface towards
// the sun meets the same layer), so every cloud shadow belongs to a cloud one can find in the sky towards the sun.
// The density is two octaves of the tiling noise texture (src/look/noise.js), stretched along the wind: soft-edged,
// almond-shaped clouds as the Föhn brings them, lit white at their thin edges and blue-grey under their thick middles.
//
// Cost: on sky pixels four noise reads (two density lookups); on lit surfaces two reads for the cloud shadow
// (src/look/maket.js). No ray marching, no volume.
import * as THREE from 'three/webgpu';
import {
  Fn, uniform, vec2, vec3, vec4, float, max, min, mix, pow, smoothstep, dot, normalize, clamp, length, time,
  positionWorld, cameraPosition, fog, fwidth,
} from 'three/tsl';
import { tnoise } from './noise.js';
import { windUniforms } from './wind.js';
import { skyUniforms, hazeFactor } from './sky.js';

const lin = (r, g, b) => new THREE.Color(r, g, b);

export const cloudUniforms = {
  height: uniform(3800),            // metres above the campus ground (lenticular clouds sit high)
  cover: uniform(0.22),             // 0 clear .. 1 overcast
  scale: uniform(1 / 2300),         // noise cells per metre across the wind
  stretch: uniform(3.2),            // clouds this many times longer along the wind
  edge: uniform(0.018),              // how soft the outline is (in density)
  lit: uniform(lin(1.02, 1.0, 0.96)),
  shade: uniform(lin(0.56, 0.63, 0.78)),
  shadow: uniform(0.62),
  south: uniform(0.05),              // extra density towards the Alps
  zenithClear: uniform(0.85),       // how far the clouds thin out overhead (in the sky only, not their shadows)            // share of the sun a thick cloud takes away
};

export const skyPaint = {
  zenith: uniform(lin(0.1, 0.24, 0.54)),
  mid: uniform(lin(0.20, 0.36, 0.62)),
  horizon: uniform(lin(0.50, 0.62, 0.74)),
  haze: uniform(lin(0.64, 0.70, 0.74)),
  ground: uniform(lin(0.22, 0.25, 0.27)),
  bands: uniform(4),                // soft steps between zenith and horizon
  hazeShape: uniform(0.8),          // < 1 thickens the near haze, painting distance in layers
  hazeGain: uniform(1.45),
};

/** Cloud density (0..1) at world xz on the cloud layer, before the outline is cut. */
const density = Fn(([p]) => {
  const u = cloudUniforms, d = windUniforms.dir;
  const along = dot(p, d), across = dot(p, vec2(d.y.negate(), d.x));
  const q = vec2(along.sub(time.mul(windUniforms.cloudSpeed)).div(u.stretch), across).mul(u.scale);
  // two octaves only: smooth, lens-like outlines (a third octave tears them into wisps)
  const n = tnoise(q, 0).mul(0.72).add(tnoise(q.mul(2.03).add(vec2(3.1, 7.7)), 1).mul(0.28));
  // a Föhn day: the sky over the campus is mostly clear, the clouds pile up towards the Alps in the south (+z)
  return n.add(smoothstep(-3000, 9000, p.y).mul(cloudUniforms.south));
});
/** Where the outline sits: denser noise than this is cloud. */
const threshold = () => mix(float(0.71), float(0.46), cloudUniforms.cover);

/** How much sun reaches a surface at the current fragment through the clouds (1 clear .. 1 - shadow). */
export const cloudShadow = Fn(() => {
  const u = cloudUniforms, s = normalize(skyUniforms.sunDir), P = positionWorld;
  const t = u.height.sub(P.y).div(max(s.y, 0.08));
  const n = density(P.xz.add(s.xz.mul(t)));
  const c = threshold();
  return float(1).sub(smoothstep(c.sub(0.02), c.add(u.edge).add(0.1), n).mul(u.shadow));
});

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

/** Clouds seen along a unit direction from the camera: vec4(colour, cover). */
export const skyClouds = Fn(([dir]) => {
  const u = cloudUniforms, s = normalize(skyUniforms.sunDir);
  const t = u.height.sub(cameraPosition.y).div(max(dir.y, 0.012));
  const p = cameraPosition.xz.add(dir.xz.mul(t));
  const n = density(p), c = threshold();
  // a painted outline: as crisp as the pixel allows, plus a little softness set by edge
  const cover = smoothstep(c, c.add(fwidth(n).mul(1.5)).add(u.edge), n);
  // thin edges catch the sun, thick middles are the shaded underside; the side away from the sun (where the density
  // falls towards the sun less than here) is shaded in two soft bands
  const thick = smoothstep(c.add(0.01), c.add(0.12), n);
  const towards = density(p.add(normalize(s.xz.add(1e-5)).mul(380)));
  const away = smoothstep(-0.02, 0.06, towards.sub(n).negate());
  const tone = smoothstep(0.3, 0.7, thick.mul(0.55).add(away.mul(0.45)));
  const col = mix(u.lit, u.shade, tone).toVar();
  // silver lining around the sun
  const toSun = max(dot(dir, s), 0);
  col.addAssign(u.lit.mul(pow(toSun, 24).mul(float(1).sub(thick)).mul(1.2)));
  // far clouds sink into the horizon haze and thin out
  const far = smoothstep(0.03, 0.22, dir.y);
  col.assign(mix(skyPaint.haze, col, far.mul(0.7).add(0.3)));
  // painted skies keep the clouds low: they thin out towards the zenith, where one overhead would fill the view (the
  // clouds that cast shadows lie towards the sun, 28 degrees up at 11:00, and stay)
  return vec4(col, cover.mul(smoothstep(0.012, 0.06, dir.y)).mul(float(1).sub(smoothstep(0.55, 0.95, dir.y).mul(u.zenithClear))));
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
