// grounddetail.js: October leaves and worn grass in the ground shader (batch 6). Kept apart from ground.js, which only
// calls groundDetail()'s result at the end of its colour (one marked line), so the lighting there can change freely.
//
// Two masks from the bake (tools/bake/detail.mjs, rules in tools/sites/ground-detail.mjs), one metre per cell:
//   leaves  how many leaves have come down here: under and downwind of broadleaf crowns, drifted against walls,
//           hedges and kerbs
//   wear    desire lines across lawns and the worn patches in front of benches and round bicycle stands
// The shader adds what follows from the ground itself: leaves gather along edges (hard ground against walls, kerbs and
// grass), traffic keeps the middle of the roads clean, leaves sink into lawns; lawn edges along paths are worn.
//
// The litter is a tiling picture of leaves whose alpha holds each leaf's rank (tools/decals.mjs): a leaf shows where
// its rank is above 1 - amount, so more leaves mean more leaves, not darker ground. Two samples, the second turned and
// scaled, hide the one-metre repeat. Far away, where a leaf would be smaller than a few pixels, the expected coverage
// of litter colour takes over, so the carpet does not fade out with the mip levels.
import * as THREE from 'three/webgpu';
import {
  texture, vec2, vec3, float, int, uniform, smoothstep, mix, clamp, select, max, exp, If, dFdx, dFdy, length, positionWorld,
  cameraPosition, cameraProjectionMatrix, screenSize, fwidth,
} from 'three/tsl';
import { tnoise } from './noise.js';
import { GROUND } from './palette.js';

const IDX = name => GROUND.findIndex(g => g[0] === name);
// class sets as bits of one constant (no uniform buffers: the ground shader is at WebGL's limit of them); up to 31 classes
const flags = names => {
  const bits = GROUND.reduce((m, [n], i) => names.includes(n) ? m | (1 << i) : m, 0);
  return { element: ci => float(int(bits).shiftRight(ci).bitAnd(int(1))) };
};
// hard ground, where leaves lie on top and drift; green, where they sink into the grass; roads, kept clean by traffic
const HARD = ['paving', 'asphalt', 'path', 'parking', 'gravel', 'tartan', 'sett', 'slab', 'redpaver', 'darkpaver', 'darksett', 'greypaver', 'dirt', 'rail'];
const GREEN = ['lawn', 'meadow', 'pitch'];
const ROAD = ['asphalt', 'parking'];
const NONE = ['water', 'building'];

export const groundDetailUniforms = {
  leaves: uniform(1.0),       // scales the leaf mask (0 = no litter)
  wear: uniform(1.0),         // scales the worn grass (0 = none)
};

/** The detail pack's masks as a texture (RG: leaves, wear), with its placement in userData. */
export function detailMaskTexture(pack) {
  const m = pack.meta.mask, { leaves, wear } = pack.arrays, rg = new Uint8Array(m.nx * m.nz * 2);
  for (let i = 0; i < leaves.length; i++) { rg[i * 2] = leaves[i]; rg[i * 2 + 1] = wear[i]; }
  const t = new THREE.DataTexture(rg, m.nx, m.nz, THREE.RGFormat, THREE.UnsignedByteType);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  t.userData = { ...m };
  t.needsUpdate = true;
  return t;
}

/**
 * The detail's shader functions, shared by the ground (groundDetail) and the leaf cards and grass (src/world/leaves.js,
 * grass.js). maskTex from detailMaskTexture; runtime the pack's meta.runtime.
 */
export function detailFunctions(maskTex, runtime) {
  const M = maskTex.userData, R = runtime.leaves, W = runtime.wear;
  const hard = flags(HARD), green = flags(GREEN), road = flags(ROAD), none = flags(NONE), lawnish = green;
  /** The two masks at p (world x, z): x leaves, y wear, both 0..1. Level 0, so it also works in vertex shaders. */
  const maskAt = p => texture(maskTex, p.sub(vec2(M.x0, M.z0)).div(vec2(M.nx * M.res, M.nz * M.res))).level(0).rg;
  /**
   * How much litter lies at p, 0..~1.5, given the cover there (groundAt: c, c2, s) and the raw mask value. Edges pile
   * up, roads are swept by tyres away from the kerb, lawns hide most of it.
   */
  const leafAmount = (g, raw, p) => {
    const ci = int(g.c);
    // patchy: leaves lie in drifts, not in an even film (two scales, about 3 m and 0.7 m)
    const n1 = tnoise(p.mul(0.33), 1), n2 = tnoise(p.mul(1.4), 3);
    const patch = n1.mul(1.2).add(n2.mul(0.6)).sub(0.05).clamp(0.15, 1.5);
    // the pile along an edge has a ragged inner border. g.s alone says how far the edge is: the class on its other
    // side (g.c2) is only known within a quarter metre of it, and a pile or a clean lane cut off there would follow the
    // raster's cells as a row of teeth along every slanting kerb
    const pile = smoothstep(n2.mul(0.8).add(0.6).mul(R.edge), 0, g.s).mul(hard.element(ci));
    const lane = float(1).sub(road.element(ci).mul(R.laneClean).mul(smoothstep(0.25, 1, g.s)));
    const here = mix(float(1), float(R.green), green.element(ci)).mul(none.element(ci).oneMinus());
    return raw.mul(groundDetailUniforms.leaves).mul(pile.mul(R.edgeGain).add(1)).mul(lane).mul(here).mul(patch);
  };
  /** The litter's coverage threshold (0 none .. 1 every leaf of the picture) for an amount. */
  const leafLevel = a => clamp(a.sub(R.from).div(R.full - R.from), 0, 1);
  /** How worn the grass is at p, 0..1: the wear mask, and lawn edges along paths. */
  const wearAmount = (g, raw, p) => {
    const ci = int(g.c), edge = select(g.c.notEqual(g.c2), hard.element(int(g.c2)), float(0)).mul(lawnish.element(ci));
    const atEdge = smoothstep(W.edge, 0, g.s).mul(edge).mul(W.edgeGain);
    // broken up, so a worn patch has a ragged outline and bare spots inside
    const n = tnoise(p.mul(1.7), 2).sub(0.5).mul(0.5).add(tnoise(p.mul(6.1), 1).sub(0.5).mul(0.25));
    return smoothstep(0.25, 0.75, max(raw, atEdge).add(n.mul(max(raw, atEdge).mul(2).min(1)))).mul(lawnish.element(ci)).mul(groundDetailUniforms.wear);
  };
  /** Grass on worn ground: factors for blade height and density at p, given the cover there (for src/world/grass.js). */
  const grassWear = (g, p) => {
    const w = wearAmount(g, maskAt(p).y, p);
    return { h: w.mul(-W.grassHeight).add(1), dens: w.mul(-W.grassDensity).add(1) };
  };
  return { maskAt, leafAmount, leafLevel, wearAmount, grassWear };
}

/**
 * The ground's detail: a function (albedo, cl, albedoOf, ao) -> albedo for the end of the ground colour
 * (src/look/ground.js). cl holds p, c, c2, s and pix (metres per pixel); albedoOf(cls, cl) gives another surface's albedo
 * here; ao, if given, is the ground's ambient occlusion (a property node), lifted where leaves lie on top.
 * atlas: loadDecalAtlas() (its litter picture and meta); leaves, wear: whether each is drawn.
 */
export function groundDetail(maskTex, runtime, atlas, { leaves = true, wear = true } = {}) {
  const F = detailFunctions(maskTex, runtime), L = atlas.meta.litter, k = -Math.log(1 - Math.min(L.cover, 0.95));
  const mean = vec3(...L.mean), DIRT = IDX('dirt');
  const TURN = 2.31, SC = 1.37, cT = Math.cos(TURN) * SC, sT = Math.sin(TURN) * SC;
  return (albedo, cl, albedoOf, ao = null, leafShare = null) => {
    const out = albedo.toVar(), { p } = cl, raw = F.maskAt(p);
    if (wear) {
      const w = F.wearAmount(cl, raw.y, p);
      If(w.greaterThan(0.01), () => {
        // trodden earth: the dirt surface, darker where it is trodden hardest
        const dirt = albedoOf(float(DIRT), cl).rgb.mul(w.mul(-0.12).add(1));
        out.assign(mix(out, dirt, w.mul(0.9)));
      });
    }
    if (leaves) {
      const t = F.leafLevel(F.leafAmount(cl, raw.x, p));
      If(t.greaterThan(0.001), () => {
        const q = p.div(L.size), q2 = vec2(q.x.mul(cT).sub(q.y.mul(sT)), q.x.mul(sT).add(q.y.mul(cT))).add(vec2(0.37, 0.71));
        // one mip level sharper than the hardware would pick: the rank in alpha must not blur away in the middle distance
        const g1x = dFdx(q).mul(0.5), g1y = dFdy(q).mul(0.5), g2x = dFdx(q2).mul(0.5), g2y = dFdy(q2).mul(0.5);
        const a = texture(atlas.litter, q).grad(g1x, g1y), b = texture(atlas.litter, q2).grad(g2x, g2y);
        // metres per pixel from the distance alone (the derivatives grow at grazing angles, and would switch the ground
        // and the kerb ramps above it to the far colour at different distances)
        const pixD = length(positionWorld.sub(cameraPosition)).mul(2).div(cameraProjectionMatrix.element(1).y.mul(screenSize.y));
        // a leaf shows whole or not at all: its rank against the threshold decides, and only the pixel or two along
        // its outline (where the filtered alpha falls to 0) are blended, so no leaf is ever half transparent
        const th = t.oneMinus(), wA = max(fwidth(a.a).mul(0.7), 0.002), wB = max(fwidth(b.a).mul(0.7), 0.002);
        const showA = smoothstep(th.sub(wA), th.add(wA), a.a), showB = smoothstep(th.sub(wB), th.add(wB), b.a);
        // the leaves themselves: a little darker and browner where they lie thick and have started to rot
        const tint = mix(vec3(1), vec3(0.78, 0.72, 0.66), smoothstep(0.55, 0.85, tnoise(p.mul(0.9), 3)).mul(t));
        const near = mix(mix(out, a.rgb.mul(tint), showA), b.rgb.mul(tint), showB);
        // far: the expected share of litter in the pixel, in the litter's mean colour (a little greyed: a crowd of
        // leaves of many colours reads browner than their average)
        const cover = float(1).sub(exp(t.mul(-2 * k)));
        const far = mix(out, mix(mean, vec3(mean.dot(vec3(0.2126, 0.7152, 0.0722))), 0.3).mul(tint).mul(0.85), cover);
        const farMix = smoothstep(0.012, 0.045, pixD);
        out.assign(mix(near, far, farMix));
        // a leaf lies over the joints between stones: the surface's occlusion (dark joints, pits) does not reach it
        const share = mix(max(showA, showB), cover, farMix);
        if (ao) ao.assign(mix(ao, float(1), share));
        if (leafShare) leafShare.assign(share);
      });
    }
    return out;
  };
}
