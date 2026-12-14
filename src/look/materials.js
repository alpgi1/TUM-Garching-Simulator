// materials.js: building, ground and tree materials.
//
// Batch 1 builds on three's Lambert material (so shadows, fog and lights come for free) and swaps in procedural
// colour: facades from the baked wall coordinates, ground from the baked cover classes. Batch 2 replaces the
// lighting model with the two-tone "Föhn day" light.
import * as THREE from 'three';
import { GROUND, PALETTE, WALLS, colors, color } from './palette.js';

const NOISE = /* glsl */`
float hash11(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
}
float aaStep(float edge, float x) { float w = max(fwidth(x) * .75, 1e-4); return smoothstep(edge - w, edge + w, x); }
float band(float x, float a, float b) { return aaStep(a, x) * (1. - aaStep(b, x)); }
`;

/** Shared uniforms that the look code updates (sky colours for glass reflections). */
export const lookUniforms = {
  uSkyZenith: { value: color(PALETTE.skyZenith) },
  uSkyHorizon: { value: color(PALETTE.skyHorizon) },
};

/** Per-building data texture: r = eave height above ground, g = storey height, b = style * 16 + roof, a = variant. */
export function buildingInfoTexture(list) {
  const W = 256, H = Math.max(1, Math.ceil((list.length + 1) / W));
  const data = new Float32Array(W * H * 4);
  list.forEach((b, i) => data.set([b.eave, b.storey, b.style * 16 + b.roof, b.variant], i * 4));
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.FloatType);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

export function buildingMaterial(infoTex, facScale) {
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, lookUniforms, {
      uBInfo: { value: infoTex }, uFacScale: { value: facScale },
      uWalls: { value: colors(WALLS) }, uGlass: { value: color(PALETTE.glass) },
      uFrame: { value: color('#5d6468') }, uTerracotta: { value: color('#a9533c') },
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec4 aFac; attribute float aBid;
varying vec4 vFac; varying float vBid; varying vec3 vWPos; varying vec3 vWNrm;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vFac = aFac; vBid = aBid;
vWPos = (modelMatrix * vec4(transformed, 1.)).xyz;
vWNrm = normalize(mat3(modelMatrix) * objectNormal);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uBInfo; uniform float uFacScale; uniform vec3 uWalls[8]; uniform vec3 uGlass, uFrame, uTerracotta;
uniform vec3 uSkyZenith, uSkyHorizon;
varying vec4 vFac; varying float vBid; varying vec3 vWPos; varying vec3 vWNrm;
${NOISE}
// One facade: returns the albedo and how much of it is glass.
vec3 facade(out float glass) {
  int id = int(vBid + .5);
  vec4 info = texelFetch(uBInfo, ivec2(id % 256, id / 256), 0);
  float storey = max(info.g, 2.6), style = floor(info.b / 16. + .01), roof = info.b - style * 16., var = info.a;
  float W = floor(vFac.w + .5), kind = mod(W, 4.), top = floor(W / 4.) / 8.; // this wall's own top above ground
  float u = vFac.x / uFacScale, v = vFac.y / uFacScale, w = max(vFac.z / uFacScale, .5);
  glass = 0.;
  if (kind < .5) { // roof
    vec3 c = roof > 2.5 ? vec3(.56, .58, .6) : roof > 1.5 ? uTerracotta : roof > .5 ? vec3(.36, .45, .24) : vec3(.62, .61, .57);
    c *= .86 + .2 * vnoise(vWPos.xz * .9) + .08 * vnoise(vWPos.xz * 7.);
    return c * mix(.92, 1.06, var);
  }
  vec3 wall = uWalls[int(mod(style * 3. + floor(var * 3.), 8.))];
  if (style > 3.5 && style < 4.5) wall = mix(uWalls[3], uWalls[7], var);           // industrial: metal
  wall *= .94 + .1 * vnoise(vec2(u * .35, v * 1.5) + vBid);                           // weathering
  wall *= mix(.72, 1., smoothstep(-.4, 2.2, v));                                        // contact darkening
  if (kind > 1.5) return wall;
  // Window grid: bays centred on the wall, storeys from the ground.
  float bayW = style < .5 ? 1.25 : style < 1.5 ? 2.6 : style < 2.5 ? 1.5 : style < 3.5 ? 3. : style < 4.5 ? 4. : 2.8;
  float nb = max(1., floor(w / bayW + .5)), bw = w / nb;
  float bu = fract(u / bw), fl = (v - .15) / storey, sv = fract(fl), row = floor(fl);
  float inside = step(.4, v) * (1. - aaStep(top - .85, v)) * step(0., row);
  float win = 0., frame = 0.;
  if (style < .5) {        // ribbon windows: a glass band per storey, thin mullions
    win = band(sv, .28, .78); frame = win * (1. - band(bu, .035, .965));
  } else if (style < 1.5) { // punched
    win = band(sv, .26, .72) * band(bu, .25, .75); frame = win * (1. - band(bu, .27, .73) * band(sv, .28, .7));
  } else if (style < 2.5) { // curtain wall: glass with an aluminium grid and spandrels
    win = 1. - band(sv, -.01, .16); frame = 1. - band(bu, .03, .97) * band(sv, .2, .99);
  } else if (style < 3.5) { // panels with narrow slit windows
    win = band(sv, .22, .8) * band(bu, .4, .6);
    wall *= 1. - .07 * (1. - band(fract(u), .02, .98)) - .07 * (1. - band(sv, .02, .98));
  } else if (style < 4.5) { // hall: ribbed cladding and a clerestory under the eave
    wall *= .93 + .07 * band(fract(u * 3.), .1, .6);
    win = band(v, top - 2.4, top - 1.1) * band(bu, .05, .95);
  } else {                 // house
    win = band(sv, .3, .78) * band(bu, .3, .7); frame = win * (1. - band(bu, .32, .68) * band(sv, .32, .76));
  }
  win *= inside; frame *= inside;
  // fade the pattern to its average far away so it does not shimmer
  float far = clamp(max(fwidth(u) / bw, fwidth(fl)) * 2.2 - .35, 0., 1.);
  float cover = style < .5 ? .5 : style < 1.5 ? .22 : style < 2.5 ? .8 : style < 3.5 ? .1 : style < 4.5 ? .1 : .2;
  win = mix(win, cover * inside, far); frame = mix(frame, 0., far);
  vec3 g = uGlass * (.85 + .3 * hash11(floor(u / bw) * 7.1 + row * 13.7 + vBid));
  glass = win * (1. - frame);
  return mix(mix(wall, g, win), uFrame, frame);
}`)
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );', `vec4 diffuseColor = vec4( diffuse, opacity );
float glassMask; diffuseColor.rgb = facade(glassMask);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ // sky reflected in glass
  vec3 Vw = normalize(vWPos - cameraPosition), R = reflect(Vw, normalize(vWNrm));
  float fr = .06 + .94 * pow(1. - clamp(dot(-Vw, normalize(vWNrm)), 0., 1.), 5.);
  vec3 sky = R.y > 0. ? mix(uSkyHorizon, uSkyZenith, clamp(R.y * 1.6, 0., 1.)) : uSkyHorizon * .45;
  totalEmissiveRadiance += glassMask * sky * fr * .9;
}`);
  };
  mat.customProgramCacheKey = () => 'tgs-building-1';
  return mat;
}

export function groundMaterial(groundTex) {
  const m = groundTex.userData;
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      uGround: { value: groundTex }, uGroundTf: { value: new THREE.Vector4(m.x0, m.z0, 1 / m.res, 0) },
      uGroundSize: { value: new THREE.Vector2(m.nx, m.nz) }, uGPal: { value: colors(GROUND.map(g => g[1])) },
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uGround; uniform vec4 uGroundTf; uniform vec2 uGroundSize; uniform vec3 uGPal[16];
varying vec3 vWPos;
${NOISE}
int gcls(ivec2 i) { i = clamp(i, ivec2(0), ivec2(uGroundSize) - 1); return int(texelFetch(uGround, i, 0).r * 255. + .5); }
vec3 groundColor() {
  vec2 p = vWPos.xz;
  vec2 t = (p - uGroundTf.xy) * uGroundTf.z - .5;
  t += (vec2(vnoise(p * .45), vnoise(p * .45 + 17.)) - .5) * .7;   // wobble the texel edges
  vec2 f = fract(t); ivec2 i = ivec2(floor(t));
  int c00 = gcls(i), c10 = gcls(i + ivec2(1, 0)), c01 = gcls(i + ivec2(0, 1)), c11 = gcls(i + ivec2(1, 1));
  f = smoothstep(.15, .85, f);
  vec3 col = mix(mix(uGPal[c00], uGPal[c10], f.x), mix(uGPal[c01], uGPal[c11], f.x), f.y);
  int c = f.x < .5 ? (f.y < .5 ? c00 : c01) : (f.y < .5 ? c10 : c11);
  float n1 = vnoise(p * .12), n2 = vnoise(p * 1.3), n3 = vnoise(p * 6.);
  if (c == 1 || c == 2 || c == 8 || c == 0 || c == 15 || c == 3) col *= .84 + .22 * n1 + .1 * n2 + .05 * n3;    // vegetation
  else if (c == 4 || c == 6) { vec2 s = fract(p / vec2(.6, .3)); col *= (.95 + .06 * n2) * (1. - .05 * (1. - band(s.x, .03, .97) * band(s.y, .05, .95))); }
  else col *= .93 + .07 * n2 + .05 * n3;
  return col;
}`)
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( groundColor(), opacity );');
  };
  mat.customProgramCacheKey = () => 'tgs-ground-1';
  return mat;
}

export function treeMaterial() {
  return new THREE.MeshLambertMaterial({ vertexColors: true });
}
