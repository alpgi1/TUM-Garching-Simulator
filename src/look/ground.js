// ground.js: the ground shader. The baked class raster (1 texel per raster cell, see tools/bake/ground.mjs) says
// what covers each spot; every class is drawn with a real CC0 surface (tools/textures.mjs) whose colour is pulled to
// the Föhn palette, so the textures carry detail and the palette keeps the look.
//
// Per pixel: the four nearest raster cells are blended with weights shaped by each surface's own relief (grass
// creeps over the edge of paving instead of fading into it), each surface is sampled twice with offsets chosen by a
// slow noise so its repeat can't be seen, and a broad noise adds the patchiness of real lawns and fields. Water gets
// its own moving normals and a mirror-like finish.
import * as THREE from 'three/webgpu';
import {
  Fn, If, float, vec2, vec3, vec4, int, uniform, uniformArray, positionWorld, textureLoad, texture, ivec2, clamp, floor,
  fract, smoothstep, mix, select, max, min, normalize, cameraViewMatrix, cameraPosition, length, time, sin, dot, property,
} from 'three/tsl';
import { tnoise, tnoise4 } from './noise.js';
import { GROUND, colors } from './palette.js';

// class -> [surface layer, brightness on top of the palette colour, how much of the texture's variation to keep]
const CLASS_SURFACE = {
  field: ['soil', 1, 1], lawn: ['lawn', 1, 1], meadow: ['meadow', 1, 1], wood: ['forest', 1, 0.8], paving: ['slabs', 1, 1],
  asphalt: ['asphalt', 1, 0.45], path: ['pavers', 1, 0.9], parking: ['asphalt', 1.05, 0.45], pitch: ['lawn', 1, 0.8],
  water: ['asphalt', 1, 0], gravel: ['gravel', 1, 1], building: ['slabs', 1, 1], rail: ['gravel', 0.75, 1],
  tartan: ['tartan', 1, 0.7], dirt: ['dirt', 1, 1], scrub: ['forest', 1, 0.8],
};
const WATER = GROUND.findIndex(g => g[0] === 'water');
const PITCH = GROUND.findIndex(g => g[0] === 'pitch');
const FIELD = GROUND.findIndex(g => g[0] === 'field');

export const groundUniforms = {
  detail: uniform(1.0),        // 0 = flat palette colours, 1 = full texture detail
  normalStrength: uniform(1.0),
};

/**
 * @param {THREE.DataTexture} classTex   the class raster, userData { x0, z0, res, nx, nz }
 * @param {object} set                   texture set from loadTextureSet(..., 'ground')
 */
/**
 * The class at a point between four raster cells, and each corner's class weight. A corner's weight is the bilinear
 * weight of every corner sharing its class, so a class holding three corners rounds off the fourth: edges between
 * classes run diagonally across cells instead of stepping along them (no staircase on paths and lawns).
 * @param {Node[]} cs  the classes at the corners 00, 10, 01, 11
 * @param {Node} f     the position between them (0..1 on each axis)
 */
export function pickClass(cs, f) {
  const w = [f.x.oneMinus().mul(f.y.oneMinus()), f.x.mul(f.y.oneMinus()), f.x.oneMinus().mul(f.y), f.x.mul(f.y)];
  const W = cs.map((ci, i) => cs.reduce((acc, cj, j) => (i === j ? acc.add(w[j]) : acc.add(select(cj.equal(ci), w[j], float(0)))), float(0)));
  let c = cs[0], best = W[0];
  for (let i = 1; i < 4; i++) { const better = W[i].greaterThan(best); c = select(better, cs[i], c); best = select(better, W[i], best); }
  return { c, W };
}

export function groundMaterial(classTex, set) {
  const m = classTex.userData;
  const mat = new THREE.MeshStandardNodeMaterial();
  const layerOf = GROUND.map(([name]) => set.index(CLASS_SURFACE[name][0]));
  if (layerOf.some(i => i < 0)) throw new Error('ground: a class has no surface in the texture set');
  const pal = colors(GROUND.map(g => g[1])).map((c, i) => c.multiplyScalar(CLASS_SURFACE[GROUND[i][0]][1]));
  const palette = uniformArray(pal, 'color');
  const layer = uniformArray(layerOf.map(Number), 'float');
  const keep = uniformArray(GROUND.map(([name]) => CLASS_SURFACE[name][2]), 'float');
  const tile = uniformArray(set.meta.layers.map(l => 1 / l.tile), 'float');
  const mean = uniformArray(set.meta.layers.map(l => new THREE.Color(...l.mean)), 'color');

  const tf = uniform(new THREE.Vector4(m.x0, m.z0, 1 / m.res, 0)), size = vec2(m.nx, m.nz);
  const classAt = i => textureLoad(classTex, ivec2(clamp(i, vec2(0), size.sub(1)))).r.mul(255).add(0.5).floor();

  /** The four raster cells around the pixel, the blend position between them and the class nearest the pixel. */
  const cells = () => {
    const p = positionWorld.xz;
    const wob = tnoise4(p.mul(0.45)).xy.sub(0.5).mul(0.45);
    const t = p.sub(tf.xy).mul(tf.z).sub(0.5).add(wob);
    const fi = floor(t), fz = fract(t);
    const c00 = classAt(fi), c10 = classAt(fi.add(vec2(1, 0))), c01 = classAt(fi.add(vec2(0, 1))), c11 = classAt(fi.add(vec2(1, 1)));
    const { c, W } = pickClass([c00, c10, c01, c11], fz);
    // the slow noise that picks the anti-repeat offsets
    const kn = tnoise(p.mul(0.07), 2).mul(6);
    return { p, fz, c00, c10, c01, c11, c, W, k: floor(kn), f: smoothstep(0.3, 0.7, fract(kn)) };
  };

  /** One map of one surface, sampled twice with offsets that change slowly across the world (no visible repeat). */
  const sample = (map, cls, p, k, f) => {
    const li = int(layer.element(cls));
    const uv = p.mul(tile.element(li));
    const oa = vec2(fract(k.mul(0.618)), fract(k.mul(0.382))).mul(17.0);
    const ob = vec2(fract(k.add(1).mul(0.618)), fract(k.add(1).mul(0.382))).mul(17.0);
    return mix(texture(map, uv.add(oa)).depth(li).rgb, texture(map, uv.add(ob)).depth(li).rgb, f);
  };
  /** Albedo: the palette colour, with the texture's variation around its own mean. */
  const albedoOf = (cls, p, k, f) => {
    const col = sample(set.color, cls, p, k, f);
    const ratio = clamp(col.div(mean.element(int(layer.element(cls)))), 0, 2.6);
    return { rgb: palette.element(cls).mul(mix(vec3(1), ratio, groundUniforms.detail.mul(keep.element(cls)))), h: col.g };
  };

  // Built once and shared by colour, roughness and AO (the shader computes a node used in several places only once).
  const cl = cells();
  const orm = sample(set.orm, cl.c, cl.p, cl.k, cl.f);

  mat.colorNode = Fn(() => {
    const { p, c00, c10, c01, c11, c, W, k, f } = cl;
    // evaluate the shared values here, before the branches below, so every later use finds them computed
    outRough.assign(select(c.equal(WATER), float(0.1), max(orm.g, 0.82)));
    outAo.assign(select(c.equal(WATER), float(1), mix(float(1), orm.r, 0.8)));
    const albedo = vec3(0).toVar();
    If(c00.equal(c10).and(c00.equal(c01)).and(c00.equal(c11)), () => {
      albedo.assign(albedoOf(c00, p, k, f).rgb);
    }).Else(() => {
      const s00 = albedoOf(c00, p, k, f), s10 = albedoOf(c10, p, k, f), s01 = albedoOf(c01, p, k, f), s11 = albedoOf(c11, p, k, f);
      // each corner's class weight, sharpened by relief (brighter = higher): the higher surface wins near the boundary
      const w00 = W[0].add(s00.h.mul(0.6)), w10 = W[1].add(s10.h.mul(0.6));
      const w01 = W[2].add(s01.h.mul(0.6)), w11 = W[3].add(s11.h.mul(0.6));
      const top = max(max(w00, w10), max(w01, w11)).sub(0.12);
      const b00 = max(w00.sub(top), 0), b10 = max(w10.sub(top), 0), b01 = max(w01.sub(top), 0), b11 = max(w11.sub(top), 0);
      albedo.assign(s00.rgb.mul(b00).add(s10.rgb.mul(b10)).add(s01.rgb.mul(b01)).add(s11.rgb.mul(b11)).div(b00.add(b10).add(b01).add(b11)));
    });
    // broad patchiness on soft ground (drier and lusher patches), a little on hard ground
    const n1 = tnoise(p.mul(0.035), 3), n2 = tnoise(p.mul(0.21), 1);
    const soft = c.lessThan(4).or(c.equal(PITCH)).or(c.equal(15));
    albedo.mulAssign(select(soft, vec3(n1.mul(0.3).add(0.82), n1.mul(0.22).add(0.86), n1.mul(0.1).add(0.92)).mul(n2.mul(0.12).add(0.94)), vec3(n2.mul(0.08).add(0.96))));
    // mowing stripes on pitches, crop rows in fields
    albedo.mulAssign(select(c.equal(PITCH), sin(p.x.mul(0.6)).sign().mul(0.05).add(1), float(1)));
    albedo.mulAssign(select(c.equal(FIELD), sin(dot(p, vec2(0.83, 0.55)).mul(9)).mul(0.06).add(1), float(1)));
    return select(c.equal(WATER), vec3(0.016, 0.034, 0.036), albedo);
  })();

  // Roughness and AO are written by the colour input, which the material builds first; built as inputs of their own
  // they would repeat the class lookups (see facade.js). No ground surface here is polished: a floor of 0.82 keeps
  // the sun's glint off paving and asphalt at low angles.
  const outRough = property('float', 'gndRough'), outAo = property('float', 'gndAo');
  mat.roughnessNode = outRough;
  mat.aoNode = outAo;

  mat.normalNode = Fn(() => {
    const { p, c, k, f } = cl;
    const nT = sample(set.normal, c, p, k, f).mul(2).sub(1).toVar();
    // water: small moving waves
    If(c.equal(WATER), () => {
      const q = p.mul(0.9), tt = time.mul(0.6);
      const wx = tnoise(q.add(vec2(tt, 0)), 0).sub(tnoise(q.add(vec2(0, tt.mul(0.7))), 1));
      const wz = tnoise(q.mul(1.7).add(vec2(0, tt)), 2).sub(tnoise(q.mul(1.3).sub(vec2(tt, 0)), 3));
      nT.assign(vec3(wx.mul(0.14), wz.mul(0.14), 1));
    });
    // tangent frame on the ground: u = +x, v = +z (see texarray.js for the green channel); detail fades with distance
    const s = groundUniforms.normalStrength.mul(smoothstep(260, 60, length(positionWorld.sub(cameraPosition))));
    const nW = normalize(vec3(nT.x.mul(s), nT.z, nT.y.mul(s)));
    return normalize(cameraViewMatrix.mul(vec4(nW, 0)).xyz);
  })();
  return mat;
}

/**
 * The farmland around the campus (the outer ring beyond the baked area): a patchwork of fields on a slightly turned
 * grid, each ploughed, stubble, winter crop or meadow, with crop rows, darker margins along the tracks and the same
 * CC0 surfaces as the ground for close-up detail at the campus edge.
 */
export function fieldsMaterial(set) {
  const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.95 });
  const kinds = [['#7a6047', 'soil'], ['#c4b27c', 'soil'], ['#7d9848', 'meadow'], ['#93a65a', 'meadow']];
  const base = uniformArray(kinds.map(([c]) => new THREE.Color(c)), 'color');
  const layerOf = uniformArray(kinds.map(([, l]) => set.index(l)), 'float');
  const tile = uniformArray(set.meta.layers.map(l => 1 / l.tile), 'float');
  const mean = uniformArray(set.meta.layers.map(l => new THREE.Color(...l.mean)), 'color');
  mat.colorNode = Fn(() => {
    const p = positionWorld.xz;
    const c = float(Math.cos(0.33)), s = float(Math.sin(0.33));
    const q = vec2(p.x.mul(c).sub(p.y.mul(s)), p.x.mul(s).add(p.y.mul(c)));
    // fields about 150 x 280 m, their edges nudged by noise so they are not ruled
    const size = vec2(150, 280);
    const qn = q.add(tnoise4(p.mul(0.004), 5).xy.sub(0.5).mul(60));
    const cell = floor(qn.div(size)), f = fract(qn.div(size));
    const h1 = fract(sin(dot(cell, vec2(12.9898, 78.233))).mul(43758.5453));
    const h2 = fract(sin(dot(cell, vec2(39.3468, 11.135))).mul(24634.6345));
    const k = int(floor(h1.mul(4)));
    const li = int(layerOf.element(k));
    const tex = texture(set.color, p.mul(tile.element(li)).mul(0.5)).depth(li).rgb;
    const col = base.element(k).mul(mix(vec3(1), clamp(tex.div(mean.element(li)), 0, 2.2), 0.6)).toVar();
    col.mulAssign(h2.mul(0.18).add(0.91));
    // crop rows along each field, at its own spacing
    const rows = sin(qn.x.mul(h2.mul(2).add(2.2))).mul(0.5).add(0.5);
    col.mulAssign(select(k.lessThan(3), rows.mul(0.08).add(0.95), float(1)));
    // margins: a darker, greener strip along the field edges (grass, tracks, the odd hedge)
    const edge = min(min(f.x, f.x.oneMinus()).mul(size.x), min(f.y, f.y.oneMinus()).mul(size.y));
    col.assign(mix(vec3(0.07, 0.1, 0.045), col, smoothstep(1.5, 4.5, edge)));
    // broad patchiness
    col.mulAssign(tnoise(p.mul(0.02), 6).mul(0.16).add(0.9));
    return col;
  })();
  return mat;
}
