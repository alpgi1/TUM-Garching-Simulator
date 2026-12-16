// ground.js: the ground shader. The baked raster (see tools/bake/ground.mjs) says what covers each half-metre cell and
// how far the cell's centre is from the edge of that cover; every class is drawn with a surface from tools/textures.mjs
// whose colour is pulled to the Föhn palette, so the textures carry detail and the palette keeps the look.
//
// Per pixel: the distances of the four nearest cells, interpolated, give the two classes that meet here and how far
// the line between them is, so edges are straight and sharp at any angle. Paving meets paving in a clean joint, grass
// creeps a little over paving and paths have an edging stone, lawn and field run into each other.
//
// Hiding the repeat: loose surfaces (lawn, asphalt, gravel, ...) are sampled twice, the second time turned and
// scaled, and the two are mixed by a slow noise with their contrast kept (a variance-preserving blend), so no two
// metres look alike. Laid stones cannot be blended with themselves; instead every row of stones in the world takes
// a random row of the texture, shifted by whole stones (the bond is kept), so the pattern never repeats either. Broad
// noise adds the patchiness of real lawns and fields, stains on paving and a darker gutter along kerbs. Water gets its
// own moving normals and a mirror-like finish.
import { night, lightAt } from './evening.js';
import * as THREE from 'three/webgpu';
import {
  Fn, If, float, vec2, vec3, vec4, int, uniform, uniformArray, positionWorld, textureLoad, texture, ivec2, clamp, floor,
  fract, fwidth, abs, smoothstep, mix, select, max, min, normalize, cameraViewMatrix, cameraPosition, length, time, sin, dot, property,
  dFdx, dFdy, hash, sqrt, reflect,
} from 'three/tsl';
import { windDrift } from './wind.js';
import { tnoise, tnoise4 } from './noise.js';
import { inkTag, INK } from './ink.js';
import { GROUND, colors, familyColor } from './palette.js';
import { MAKET, maket, maketUniforms } from './maket.js';
import { courtLight } from './courtLight.js';
import { STYLE } from './style.js';
import { TONE } from './tones.js';
import { greenVariation } from './variation.js';
import { glassSky } from './clouds.js';

// look A: water is a painted colour with the painted sky in it, not a mirror of the environment
const WATER_A = new THREE.Color(...TONE.water);

// class -> [surface layer, brightness on top of the palette colour, how much of the texture's variation to keep]
const CLASS_SURFACE = {
  field: ['soil', 1, 1], lawn: ['lawn', 1, 1], meadow: ['meadow', 1, 1], wood: ['forest', 1, 0.8], paving: ['plate', 1, 1],
  asphalt: ['asphalt', 1, 0.8], path: ['asphalt', 1, 0.7], parking: ['asphalt', 1.05, 0.8], pitch: ['lawn', 1, 0.8],
  water: ['asphalt', 1, 0], gravel: ['gravel', 1, 1], building: ['plate', 1, 1], rail: ['gravel', 0.75, 1],
  tartan: ['tartan', 1, 0.7], dirt: ['dirt', 1, 1], scrub: ['forest', 1, 0.8],
  sett: ['sett', 1, 1], slab: ['plate', 1, 1], redpaver: ['block', 1, 1], darkpaver: ['block', 1, 1], darksett: ['darksett', 1, 1],
  greypaver: ['block', 1, 1],
};
const SOFT = new Set(['field', 'lawn', 'meadow', 'wood', 'pitch', 'dirt', 'scrub', 'gravel']);
const EDGED = new Set(['paving', 'path', 'sett', 'slab', 'redpaver', 'darkpaver', 'darksett', 'greypaver']);     // laid with an edging stone to the green
const GUTTER = new Set(['asphalt', 'parking', 'path']);                                  // dirt gathers along the kerb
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
 * @param {object} [o]
 * @param {Function} [o.detail]          batch 6 ground detail (src/look/grounddetail.js): (albedo, cl, albedoOf) -> albedo
 */
export function groundMaterial(classTex, set, { detail: groundDetail = null } = {}) {
  const mat = new THREE.MeshStandardNodeMaterial();
  inkTag(mat, INK.ground);                 // look B: no ink on the ground itself (src/look/ink.js)
  const layerOf = GROUND.map(([name]) => set.index(CLASS_SURFACE[name][0]));
  if (layerOf.some(i => i < 0)) throw new Error('ground: a class has no surface in the texture set');
  const pal = (MAKET ? GROUND.map(g => familyColor(g[1], maketUniforms.groundFamily.value)) : colors(GROUND.map(g => g[1])))
    .map((c, i) => c.multiplyScalar(CLASS_SURFACE[GROUND[i][0]][1]));
  const detail = MAKET ? groundUniforms.detail.mul(maketUniforms.detail) : groundUniforms.detail;
  const palette = uniformArray(pal, 'color');
  const layer = uniformArray(layerOf.map(Number), 'float');
  const keep = uniformArray(GROUND.map(([name]) => CLASS_SURFACE[name][2]), 'float');
  const tile = uniformArray(set.meta.layers.map(l => 1 / l.tile), 'float');
  const mean = uniformArray(set.meta.layers.map(l => new THREE.Color(...l.mean)), 'color');

  // laid stones: [stones across, rows] per repeat (tools/made.mjs); 0 for loose surfaces
  const laidOf = uniformArray(set.meta.layers.map(l => new THREE.Vector2(...(l.laid ?? [0, 0]))), 'vec2');
  const gutter = uniformArray(GROUND.map(([name]) => GUTTER.has(name) ? 1 : 0), 'float');
  const TURN = 1.07, SCALE = 0.83, cT = Math.cos(TURN), sT = Math.sin(TURN);

  /** The cover at the pixel, the slow noises that move and mix the samples, and the screen derivatives of p. */
  const cells = () => {
    const p = positionWorld.xz, g = groundAt(classTex, p), kn = tnoise(p.mul(0.07), 2).mul(6);
    return { p, ...g, pix: max(fwidth(p.x), fwidth(p.y)), k: floor(kn), mixB: smoothstep(0.22, 0.78, tnoise(p.mul(0.31), 3)), dx: dFdx(p), dy: dFdy(p) };
  };

  /**
   * Where one surface is sampled at p: coordinates a and b with their derivatives, and the weight w of b. Loose
   * surfaces: a moves with the slow region index k, b is turned by TURN and scaled. Laid stones: both are the same
   * shuffled row (w = 0). Derivatives are passed on because the shuffled coordinates jump between rows, where the
   * hardware would otherwise pick the smallest mip level.
   */
  const place = (cls, cl) => {
    const li = int(layer.element(cls)), t = tile.element(li), L = laidOf.element(li), stones = L.y.greaterThan(0.5);
    const uv = cl.p.mul(t), dx = cl.dx.mul(t), dy = cl.dy.mul(t);
    const row = floor(uv.y.mul(L.y)).add(layer.element(cls).mul(4099)).add(65536);
    const shuffled = uv.add(vec2(floor(hash(row).mul(L.x)).div(max(L.x, 1)), floor(hash(row.add(7919)).mul(L.y).mul(0.5)).mul(2).div(max(L.y, 1))));
    const oa = vec2(fract(cl.k.mul(0.618)), fract(cl.k.mul(0.382))).mul(17.0);
    const turn = q => vec2(q.x.mul(cT).sub(q.y.mul(sT)), q.x.mul(sT).add(q.y.mul(cT))).mul(SCALE);
    return {
      li, stones, a: select(stones, shuffled, uv.add(oa)), b: select(stones, shuffled, turn(uv).add(vec2(5.3, 11.9))),
      dxB: select(stones, dx, turn(dx)), dyB: select(stones, dy, turn(dy)), dx, dy, w: select(stones, float(0), cl.mixB),
    };
  };
  const fetch2 = (map, pl) => [texture(map, pl.a).grad(pl.dx, pl.dy).depth(pl.li), texture(map, pl.b).grad(pl.dxB, pl.dyB).depth(pl.li)];
  /** Colour of one surface: the two samples mixed with their contrast kept around the layer's mean. */
  const colourOf = (pl) => {
    const [a, b] = fetch2(set.color, pl), m = mean.element(pl.li), w = pl.w;
    const keepC = float(1).div(sqrt(w.mul(w).add(w.oneMinus().mul(w.oneMinus()))));
    return max(m.add(mix(a.rgb, b.rgb, w).sub(m).mul(keepC)), vec3(0));
  };
  /** Ambient occlusion and roughness (x, y) of one surface. */
  const ormOf = pl => { const [a, b] = fetch2(set.orm, pl); return mix(a.rg, b.rg, pl.w); };
  /** Tangent-space normal of one surface (x along +x, y along +z); the turned sample's normal turned back. */
  const normalOf = pl => {
    const [a, b] = fetch2(set.normal, pl), na = a.rg.mul(2).sub(1), nb0 = b.rg.mul(2).sub(1);
    const nb = vec2(nb0.x.mul(cT).add(nb0.y.mul(sT)), nb0.y.mul(cT).sub(nb0.x.mul(sT)));
    const w = pl.w, xy = mix(na, nb, w).mul(float(1).div(sqrt(w.mul(w).add(w.oneMinus().mul(w.oneMinus())))));
    return vec3(xy, sqrt(max(float(1).sub(dot(xy, xy)), 0.04)));
  };
  /** Albedo: the palette colour, with the texture's variation around its own mean. */
  const albedoOf = (cls, cl) => {
    const pl = place(cls, cl), col = colourOf(pl);
    const ratio = clamp(col.div(mean.element(pl.li)), 0, 2.6);
    return { rgb: palette.element(cls).mul(mix(vec3(1), ratio, detail.mul(keep.element(cls)))), h: col.g };
  };

  // Built once and shared by colour, roughness and AO (the shader computes a node used in several places only once).
  const cl = cells();
  const leafShare = property('float', 'gndLeafShare');
  const orm = ormOf(place(cl.c, cl));

  mat.colorNode = Fn(() => {
    const { p, c, c2, s, pix } = cl;
    // evaluate the shared values here, before the branches below, so every later use finds them computed
    outRough.assign(select(c.equal(WATER), float(0.1), max(orm.y, 0.82)));
    outAo.assign(select(c.equal(WATER), float(1), mix(float(1), orm.x, MAKET ? detail.mul(0.8) : 0.8)));
    if (MAKET) outEmit.assign(select(c.equal(WATER), glassSky(reflect(positionWorld.sub(cameraPosition).normalize(), vec3(0, 1, 0))).mul(0.3), vec3(0)));
    const near = pix.mul(0.75).add(0.006).toVar(), dist = s.toVar(), ca = c.toVar(), cb = c2.toVar();
    const here = albedoOf(ca, cl), albedo = here.rgb.toVar();
    If(ca.notEqual(cb).and(dist.lessThan(near.add(0.11))), () => {
      const there = albedoOf(cb, cl), softA = soft.element(int(ca)), softB = soft.element(int(cb));
      // the higher of two surfaces wins next to the edge, but only where one of them is loose
      const lift = here.h.sub(there.h).mul(max(softA, softB)).mul(0.07);
      albedo.assign(mix(there.rgb, here.rgb, smoothstep(near.negate(), near, dist.add(lift))));
      // an edging stone, 8 cm wide, where laid paving ends at the green
      const stone = edged.element(int(ca)).mul(softB).mul(smoothstep(near.add(0.08), near.negate().add(0.08), dist)).mul(clamp(float(0.1).div(near), 0, 1));
      albedo.assign(mix(albedo, vec3(0.5, 0.49, 0.46).mul(here.h.mul(0.3).add(0.85)), stone.mul(0.85)));
    });
    // broad patchiness on soft ground (drier and lusher patches); on hard ground a little, with darker stains
    const n1 = tnoise(p.mul(0.035), 3), n2 = tnoise(p.mul(0.21), 1), n3 = tnoise4(p.mul(0.55), 4);
    const stain = smoothstep(0.6, 0.78, n3.x).mul(0.1).add(smoothstep(0.66, 0.8, n3.y).mul(smoothstep(0.4, 0.6, n1)).mul(0.08));
    const hard = vec3(n2.mul(0.08).add(0.96).mul(n1.mul(0.1).add(0.95)).mul(float(1).sub(stain)));
    if (MAKET) {
      // look A: the green's own variation (variation.js, shared with the grass); stains on hard ground kept as detail
      const softC = soft.element(int(c));
      albedo.assign(greenVariation(albedo, p, softC));
      albedo.mulAssign(mix(vec3(1), hard, softC.oneMinus().mul(maketUniforms.detail)));
    } else {
      albedo.mulAssign(select(soft.element(int(c)).greaterThan(0.5), vec3(n1.mul(0.3).add(0.82), n1.mul(0.22).add(0.86), n1.mul(0.1).add(0.92)).mul(n2.mul(0.12).add(0.94)), hard));
    }
    // roads and paths: grit and dirt gather in the last half metre along a kerb or an edge
    albedo.mulAssign(mix(float(1), smoothstep(0.02, 0.45, s).mul(0.14).add(0.86), gutter.element(int(c)).mul(select(c.notEqual(c2), float(1), float(0)))));
    // mowing stripes on pitches, crop rows in fields
    albedo.mulAssign(select(c.equal(PITCH), sin(p.x.mul(0.6)).sign().mul(0.05).add(1), float(1)));
    albedo.mulAssign(select(c.equal(FIELD), sin(dot(p, vec2(0.83, 0.55)).mul(9)).mul(0.06).add(1), float(1)));
    if (STYLE.autumn) {
      const light = courtLight(positionWorld.add(vec3(0,.52,0)));
      const paved = soft.element(int(c)).oneMinus().mul(select(c.equal(WATER),0,1));
      const close = smoothstep(.015,.13,pix).oneMinus();
      // Fine aggregate fades when smaller than a pixel. Traffic polishes the centres of hard paths.
      const grit = tnoise(p.mul(35), 2).sub(.5).mul(close);
      const worn = smoothstep(.27,.78,n3.w).mul(smoothstep(.04,.65,s)).mul(paved);
      outRough.assign(outRough.sub(worn.mul(.19)).add(grit.mul(.19).mul(paved)).clamp(.1,1));
      outAo.mulAssign(mix(.58,1,light.a));
      albedo.mulAssign(grit.mul(.21).mul(paved).add(1));
      const stone = mix(vec3(0.63, 0.66, 0.7), vec3(1.09, 0.91, 0.75), smoothstep(0.22, 0.73, n3.z));
      albedo.mulAssign(mix(stone, vec3(1.13, 0.81, 0.62), soft.element(int(c))));
      outEmit.assign(albedo.mul(light.rgb).mul(vec3(.29,.25,.23)));
      if (night) outEmit.addAssign(lightAt(p, albedo));
    }
    // batch 6: fallen leaves and worn grass on top (src/look/grounddetail.js; off with ?leaves=0&wear=0)
    leafShare.assign(0);
    if (groundDetail) albedo.assign(groundDetail(albedo, cl, albedoOf, outAo, leafShare));
    if (STYLE.autumn || MAKET) {
      // The class raster stores the bank distance out to 1.99 m, a visual
      // proxy for depth. It carries no surveyed bathymetry. Break the foam
      // into short runs and soften it as the bank narrows below a pixel.
      const surface = tnoise4(p.mul(.86).sub(windDrift(.047)), 7);
      const depth = smoothstep(.02, 1.88, s.add(surface.x.sub(.5).mul(.12)));
      const shallow = MAKET ? vec3(.16,.29,.26) : vec3(.066,.138,.113);
      const deep = MAKET ? vec3(WATER_A.r, WATER_A.g, WATER_A.b) : vec3(.009,.042,.054);
      const foamEdge = s.sub(surface.y.mul(.085));
      const foam = smoothstep(.015,.095,foamEdge).oneMinus().mul(smoothstep(.35,.68,surface.z))
        .mul(float(.075).div(max(.075,pix))).mul(.48);
      const water = mix(mix(shallow,deep,depth),vec3(.62,.72,.67),foam);
      const wet = c.equal(WATER);
      const shore = select(c.notEqual(c2), smoothstep(0,near.add(.04),s), float(1));
      const lip = select(wet, water, shallow);
      const path = select(wet, mix(albedo,water,shore.mul(.55).add(.45)), mix(albedo,lip,shore.oneMinus().mul(.36)));
      albedo.assign(select(wet.or(c2.equal(WATER)),path,albedo));
      outRough.assign(select(wet,depth.mul(-.17).add(.26).add(foam.mul(.42)),outRough));
      outAo.assign(select(wet,depth.mul(.18).add(.82),outAo));
      if (STYLE.autumn) outEmit.assign(select(wet,vec3(0),outEmit));
      return albedo;
    }
    return select(c.equal(WATER), vec3(0.016, 0.034, 0.036), albedo);
  })();

  // Roughness and AO are written by the colour input, which the material builds first; built as inputs of their own
  // they would repeat the class lookups (see facade.js). No ground surface here is polished: a floor of 0.82 keeps
  // the sun's glint off paving and asphalt at low angles.
  const outRough = property('float', 'gndRough'), outAo = property('float', 'gndAo');
  mat.roughnessNode = outRough;
  mat.aoNode = outAo;
  const outEmit = property('vec3', 'gndEmit');
  if (MAKET || STYLE.autumn) mat.emissiveNode = outEmit;

  mat.normalNode = Fn(() => {
    const { p, c } = cl;
    const nT = normalOf(place(c, cl)).toVar();
    // water: small moving waves
    If(c.equal(WATER), () => {
      const q = p.mul(0.9).sub(windDrift(.046)), tt = time.mul(0.6);
      const wx = tnoise(q.add(vec2(tt, 0)), 0).sub(tnoise(q.add(vec2(0, tt.mul(0.7))), 1));
      const wz = tnoise(q.mul(1.7).add(vec2(0, tt)), 2).sub(tnoise(q.mul(1.3).sub(vec2(tt, 0)), 3));
      nT.assign(vec3(wx.mul(0.14), wz.mul(0.14), 1));
    });
    // tangent frame on the ground: u = +x, v = +z (see texarray.js for the green channel); detail fades with distance
    const s = groundUniforms.normalStrength.mul(leafShare.oneMinus()).mul(smoothstep(60, 260, length(positionWorld.sub(cameraPosition))).oneMinus());
    const nW = normalize(vec3(nT.x.mul(s), nT.z, nT.y.mul(s)));
    return normalize(cameraViewMatrix.mul(vec4(nW, 0)).xyz);
  })();
  return maket(mat);
}

/**
 * The farmland around the campus (the outer ring beyond the baked area): a patchwork of fields on a slightly turned
 * grid, each ploughed, stubble, winter crop or meadow, with crop rows, darker margins along the tracks and the same
 * CC0 surfaces as the ground for close-up detail at the campus edge.
 */
export function fieldsMaterial(set) {
  const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.95 });
  inkTag(mat, INK.ground);                 // look B (src/look/ink.js)
  const kinds = [['#7a6047', 'soil'], ['#c4b27c', 'soil'], ['#7d9848', 'meadow'], ['#93a65a', 'meadow']];
  const base = uniformArray(kinds.map(([c]) => (MAKET ? familyColor(c, maketUniforms.groundFamily.value) : new THREE.Color(c))), 'color');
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
    const col = base.element(k).mul(mix(vec3(1), clamp(tex.div(mean.element(li)), 0, 2.2), MAKET ? maketUniforms.detail.mul(0.6) : 0.6)).toVar();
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
  return maket(mat);
}
