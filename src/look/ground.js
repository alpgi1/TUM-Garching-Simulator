// ground.js: the ground shader. The baked raster (see tools/bake/ground.mjs) says what covers each half-metre cell and
// how far the cell's centre is from the edge of that cover; every class is drawn with a surface from tools/textures.mjs
// whose colour is pulled to the Föhn palette, so the textures carry detail and the palette keeps the look.
//
// Per pixel: the distances of the four nearest cells, interpolated, give the two classes that meet here and how far
// the line between them is, so edges are straight and sharp at any angle. Paving meets paving in a clean joint, grass
// creeps a little over paving and paths have an edging stone, lawn and field run into each other. Surfaces without
// laid stones are sampled twice with offsets chosen by a slow noise so their repeat can't be seen, and a broad noise
// adds the patchiness of real lawns and fields. Water gets its own moving normals and a mirror-like finish.
import * as THREE from 'three/webgpu';
import {
  Fn, If, float, vec2, vec3, vec4, int, uniform, uniformArray, positionWorld, textureLoad, texture, ivec2, clamp, floor,
  fract, fwidth, abs, smoothstep, mix, select, max, min, normalize, cameraViewMatrix, cameraPosition, length, time, sin, dot, property,
} from 'three/tsl';
import { tnoise, tnoise4 } from './noise.js';
import { GROUND, colors } from './palette.js';

// class -> [surface layer, brightness on top of the palette colour, how much of the texture's variation to keep]
const CLASS_SURFACE = {
  field: ['soil', 1, 1], lawn: ['lawn', 1, 1], meadow: ['meadow', 1, 1], wood: ['forest', 1, 0.8], paving: ['plate', 1, 1],
  asphalt: ['asphalt', 1, 0.8], path: ['asphalt', 1, 0.7], parking: ['asphalt', 1.05, 0.8], pitch: ['lawn', 1, 0.8],
  water: ['asphalt', 1, 0], gravel: ['gravel', 1, 1], building: ['plate', 1, 1], rail: ['gravel', 0.75, 1],
  tartan: ['tartan', 1, 0.7], dirt: ['dirt', 1, 1], scrub: ['forest', 1, 0.8],
  sett: ['sett', 1, 1], slab: ['plate', 1, 1], redpaver: ['block', 1, 1], darkpaver: ['block', 1, 1],
};
const SOFT = new Set(['field', 'lawn', 'meadow', 'wood', 'pitch', 'dirt', 'scrub', 'gravel']);
const EDGED = new Set(['paving', 'path', 'sett', 'slab', 'redpaver', 'darkpaver']);      // laid with an edging stone to the green
const LAID = new Set(['plate', 'sett', 'block', 'slabs']);                               // stones: never blended with themselves
const WATER = GROUND.findIndex(g => g[0] === 'water');
const PITCH = GROUND.findIndex(g => g[0] === 'pitch');
const FIELD = GROUND.findIndex(g => g[0] === 'field');

export const groundUniforms = {
  detail: uniform(1.0),        // 0 = flat palette colours, 1 = full texture detail
  normalStrength: uniform(1.0),
};

const soft = uniformArray(GROUND.map(([n]) => SOFT.has(n) ? 1 : 0), 'float'), edged = uniformArray(GROUND.map(([n]) => EDGED.has(n) ? 1 : 0), 'float');

/**
 * The cover at p (world x, z): the class c, the class c2 on the other side of the nearest edge (c again if there is
 * none near) and the distance s to that edge in metres (up to 1).
 *
 * Each cell knows how deep it lies inside its own class. Taken as positive for that class and negative for every
 * other, these interpolate to a signed distance per class whose zero line is the painted edge.
 * @param {THREE.DataTexture} classTex   userData { x0, z0, res, nx, nz, edgeQ }
 */
export function groundAt(classTex, p) {
  const m = classTex.userData, size = vec2(m.nx - 1, m.nz - 1);
  const t = p.sub(vec2(m.x0, m.z0)).mul(1 / m.res).sub(0.5), fi = floor(t), f = t.sub(fi);
  const cell = (a, b) => textureLoad(classTex, ivec2(clamp(fi.add(vec2(a, b)), vec2(0), size))).rg.mul(255).add(0.5).floor();
  const cells = [cell(0, 0), cell(1, 0), cell(0, 1), cell(1, 1)];
  const w = [f.x.oneMinus().mul(f.y.oneMinus()), f.x.mul(f.y.oneMinus()), f.x.oneMinus().mul(f.y), f.x.mul(f.y)];
  const depth = cells.map((q, i) => q.y.div(m.edgeQ).mul(w[i]));
  const W = cells.map(ci => cells.reduce((acc, cj, j) => acc.add(select(cj.x.equal(ci.x), depth[j], depth[j].negate())), float(0)));
  let c = cells[0].x, best = W[0];
  for (let i = 1; i < 4; i++) { const more = W[i].greaterThan(best); c = select(more, cells[i].x, c); best = select(more, W[i], best); }
  let c2 = c, next = best.negate();
  let found = float(0);
  for (let i = 0; i < 4; i++) {
    const more = cells[i].x.notEqual(c).and(found.lessThan(0.5).or(W[i].greaterThan(next)));
    c2 = select(more, cells[i].x, c2); next = select(more, W[i], next); found = select(more, float(1), found);
  }
  // soft covers have no straight edges: lawn wanders into meadow, and a little over paving
  const a = soft.element(int(c)), b = soft.element(int(c2));
  const wander = tnoise(p.mul(0.4), 0).sub(0.5).mul(1.5).mul(a.mul(b)).add(tnoise(p.mul(2.6), 1).sub(0.5).mul(0.09).mul(max(a, b)));
  const s = best.sub(next).mul(0.5).add(wander), over = s.lessThan(0);
  return { c: select(over, c2, c), c2: select(over, c, c2), s: abs(s) };
}

/**
 * @param {THREE.DataTexture} classTex   the ground raster, see groundAt
 * @param {object} set                   texture set from loadTextureSet(..., 'ground')
 */
export function groundMaterial(classTex, set) {
  const mat = new THREE.MeshStandardNodeMaterial();
  const layerOf = GROUND.map(([name]) => set.index(CLASS_SURFACE[name][0]));
  if (layerOf.some(i => i < 0)) throw new Error('ground: a class has no surface in the texture set');
  const pal = colors(GROUND.map(g => g[1])).map((c, i) => c.multiplyScalar(CLASS_SURFACE[GROUND[i][0]][1]));
  const palette = uniformArray(pal, 'color');
  const layer = uniformArray(layerOf.map(Number), 'float');
  const keep = uniformArray(GROUND.map(([name]) => CLASS_SURFACE[name][2]), 'float');
  const tile = uniformArray(set.meta.layers.map(l => 1 / l.tile), 'float');
  const mean = uniformArray(set.meta.layers.map(l => new THREE.Color(...l.mean)), 'color');

  const laid = uniformArray(GROUND.map(([name]) => LAID.has(CLASS_SURFACE[name][0]) ? 1 : 0), 'float');

  /** The cover at the pixel, and the slow noise that picks the anti-repeat offsets. */
  const cells = () => {
    const p = positionWorld.xz, g = groundAt(classTex, p), kn = tnoise(p.mul(0.07), 2).mul(6);
    return { p, ...g, pix: max(fwidth(p.x), fwidth(p.y)), k: floor(kn), f: smoothstep(0.3, 0.7, fract(kn)) };
  };

  /** One map of one surface, sampled twice with offsets that change slowly across the world (no visible repeat). */
  const sample = (map, cls, p, k0, f0) => {
    const li = int(layer.element(cls)), stones = laid.element(int(cls)).greaterThan(0.5);
    const uv = p.mul(tile.element(li)), k = select(stones, float(0), k0), f = select(stones, float(0), f0);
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
    const { p, c, c2, s, pix, k, f } = cl;
    // evaluate the shared values here, before the branches below, so every later use finds them computed
    outRough.assign(select(c.equal(WATER), float(0.1), max(orm.g, 0.82)));
    outAo.assign(select(c.equal(WATER), float(1), mix(float(1), orm.r, 0.8)));
    const near = pix.mul(0.75).add(0.006).toVar(), dist = s.toVar(), ca = c.toVar(), cb = c2.toVar();
    const here = albedoOf(ca, p, k, f), albedo = here.rgb.toVar();
    If(ca.notEqual(cb).and(dist.lessThan(near.add(0.11))), () => {
      const there = albedoOf(cb, p, k, f), softA = soft.element(int(ca)), softB = soft.element(int(cb));
      // the higher of two surfaces wins next to the edge, but only where one of them is loose
      const lift = here.h.sub(there.h).mul(max(softA, softB)).mul(0.07);
      albedo.assign(mix(there.rgb, here.rgb, smoothstep(near.negate(), near, dist.add(lift))));
      // an edging stone, 8 cm wide, where laid paving ends at the green
      const stone = edged.element(int(ca)).mul(softB).mul(smoothstep(near.add(0.08), near.negate().add(0.08), dist)).mul(clamp(float(0.1).div(near), 0, 1));
      albedo.assign(mix(albedo, vec3(0.5, 0.49, 0.46).mul(here.h.mul(0.3).add(0.85)), stone.mul(0.85)));
    });
    // broad patchiness on soft ground (drier and lusher patches), a little on hard ground
    const n1 = tnoise(p.mul(0.035), 3), n2 = tnoise(p.mul(0.21), 1);
    albedo.mulAssign(select(soft.element(int(c)).greaterThan(0.5), vec3(n1.mul(0.3).add(0.82), n1.mul(0.22).add(0.86), n1.mul(0.1).add(0.92)).mul(n2.mul(0.12).add(0.94)), vec3(n2.mul(0.08).add(0.96))));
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
