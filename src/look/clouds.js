// clouds.js: look A's sky (backlog L4, L5, L6): a painted gradient in soft bands, painted cumulus, soft moving cloud
// shadows, and the stylized haze. The colours are the tone preset's (src/look/tones.js).
//
// The cumulus are drawn in the sky's own angles (skyClouds): two rings around the horizon, each cut into places that
// hold a cloud or not; a cloud is a row of round bumps on a flat base line, with a shaded base and a bright top lit
// from the sun's side, drifting slowly round. No noise, no layer, no marching: a few hashes and distances per pixel.
//
// The shadows come from a flat layer at cloudUniforms.height above the campus: two octaves of the tiling noise
// texture (src/look/noise.js) stretched along the shared wind, met by the ray from a surface towards the sun; they
// take away a quarter of the sun at most, so they read as soft drifting shade, not as weather.
//
// Cost: on sky pixels about thirty arithmetic operations per ring; on lit surfaces two noise reads for the shadow
// (src/look/maket.js).
import * as THREE from 'three/webgpu';
import {
  Fn, uniform, vec2, vec3, vec4, float, max, min, mix, pow, smoothstep, dot, normalize, clamp, length, time,
  positionWorld, cameraPosition, fog, fwidth, atan, asin, floor, mod, hash, step, cos, sin,
} from 'three/tsl';
import { tnoise } from './noise.js';
import { windUniforms } from './wind.js';
import { skyUniforms, hazeFactor } from './sky.js';
import { TONE } from './tones.js';

const lin = (r, g, b) => new THREE.Color(r, g, b);

export const cloudUniforms = {
  height: uniform(3800),            // metres above the campus ground (lenticular clouds sit high)
  cover: uniform(0.22),             // 0 clear .. 1 overcast
  scale: uniform(1 / 2300),         // noise cells per metre across the wind
  stretch: uniform(3.2),            // clouds this many times longer along the wind
  edge: uniform(0.018),              // how soft the outline is (in density)
  lit: uniform(lin(...TONE.sky.cloudLit)),
  shade: uniform(lin(...TONE.sky.cloudShade)),
  shadow: uniform(0.25),            // share of the sun a thick cloud takes away (kept subtle)
  south: uniform(0.05),             // extra density towards the Alps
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

const TAU = Math.PI * 2;
const BUMPS = [[-0.75, 0.32], [-0.38, 0.5], [0, 0.62], [0.4, 0.48], [0.78, 0.3]];    // [offset, radius] x the cloud's size

/**
 * One ring of painted cumulus around the sky: vec4(colour, cover). The ring is cut into n places by azimuth; a place
 * holds a cloud or not (cover). A cloud is a row of five round bumps standing on a flat base line, so it has a flat,
 * shaded base and a bright, bumpy top lit from the sun's side; distant ones sink into the horizon haze. Drawn in the
 * sky's own angles (no layer, no noise reads): a handful of hashes and distances per sky pixel.
 */
const cumulusRing = (dir, n, seed, base0, base1, size0, size1, cover) => {
  const u = cloudUniforms, s = normalize(skyUniforms.sunDir);
  const az = atan(dir.z, dir.x).div(TAU).add(time.mul(u.drift)).add(seed * 0.37), el = asin(clamp(dir.y, -1, 1));
  const k = az.mul(n), cell = floor(k), id = mod(cell, n).add(seed * 101);
  const h1 = hash(id), h2 = hash(id.add(17.3)), h3 = hash(id.add(41.9)), h4 = hash(id.add(63.1));
  const size = mix(float(size0), float(size1), h2), base = mix(float(base0), float(base1), h3);
  const X = k.sub(cell).sub(0.5).mul(TAU / n).mul(cos(el)), Y = el;
  // the union of the bumps (signed distance), and the bump nearest the edge for the light
  let d = float(1e3), nx = float(0), ny = float(1);
  BUMPS.forEach(([o, r], i) => {
    const j = hash(id.add(i * 7.7));
    const R = size.mul(r).mul(j.mul(0.3).add(0.85)), cx = size.mul(o + 0.1).mul(h4.mul(0.3).add(0.85)), cy = base.add(R.mul(0.55));
    const dx = X.sub(cx), dy = Y.sub(cy), di = length(vec2(dx, dy)).sub(R), nearer = di.lessThan(d);
    nx = nearer.select(dx, nx); ny = nearer.select(dy, ny); d = min(d, di);
  });
  const sd = max(d, base.sub(Y)), aa = fwidth(sd).max(1e-5);
  const inside = smoothstep(aa, aa.negate(), sd).mul(step(h1, cover));
  // light: the bump's round side towards the sun bright, the flat base shaded
  const sunAz = atan(s.z, s.x).div(TAU).add(time.mul(u.drift)).add(seed * 0.37);
  const toSun = vec2(sin(sunAz.sub(cell.add(0.5).div(n)).mul(TAU)), s.y.add(0.25));
  const lit = smoothstep(-0.35, 0.6, dot(normalize(vec2(nx, ny)), normalize(toSun)));
  const above = smoothstep(0.0, 0.3, Y.sub(base).div(size));
  const col = mix(u.shade, u.lit, lit.mul(above).mul(0.85).add(above.mul(0.15))).toVar();
  col.assign(mix(skyPaint.haze, col, smoothstep(0.0, 0.1, el).mul(0.55).add(0.45)));
  return vec4(col, inside.mul(smoothstep(-0.01, 0.02, el)));
};

/** Look A's clouds in the sky: a ring low on the horizon and a sparser one higher up. */
export const skyClouds = Fn(([dir]) => {
  const low = cumulusRing(dir, 10, 1, 0.05, 0.15, 0.07, 0.13, cloudUniforms.lowCover);
  const high = cumulusRing(dir, 6, 2, 0.22, 0.4, 0.07, 0.11, cloudUniforms.highCover);
  const a = low.a.add(high.a.mul(low.a.oneMinus()));
  return vec4(mix(high.rgb, low.rgb, low.a.div(max(a, 1e-4))), a);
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
