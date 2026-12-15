// ink.js: look B's ink outlines (STYLE.ink, `?ink=1`; look B is `?look=maket&ink=1`).
//
// Two parts, both in the spirit of Messenger's hand-drawn lines: dark, slightly cool ink that takes its hue from the
// surface it outlines, thicker near the eye, thinner and paler with distance, pressure that varies along a line.
//
// 1. An edge pass over the whole screen (`inkPass`), mixed into the lit HDR scene before TRAA, so TRAA's jitter turns
//    the one-pixel decisions into smooth lines. It reads what the pre-pass already draws (depth) and one more target of
//    the pre-pass, `ink` (RGBA8): the geometric normal in view space (octahedral, r and g), an id (b) and a class (a).
//    - Silhouettes come from depth. 1/z is linear across the screen on any plane, so the second difference of 1/z
//      along a row (left + right - 2 * centre, relative to the centre) is zero on a flat wall or the ground however
//      grazing the view, and large where something stands in front of something farther away. That is the threshold
//      that grows with distance and the grazing-angle term in one test. Only the nearer side draws the line.
//    - Creases come from the geometric normals (not the normal maps), material boundaries from the id: a kit surface,
//      a building, a material. Both are drawn on one side only, and fade where the surface is seen edge on. They fade
//      out sooner than outlines (`nearDetail`, `farDetail`), except steep creases (a building's corners and roof
//      edges), which last as long as outlines so that buildings keep their shape from far away and from the air.
//    - Inner lines that crowd together (inner lines on both sides of a pixel: louvres, slats) keep only a share.
//    - Classes decide what may draw: no lines on grass blades and none from them, leaves only where a crown stands
//      against something that is not leaves, the ground only against the sky, the player and the bike always.
//    - Things only one or two pixels thick (railings, posts, racks far away) would turn into black scribbles: where both
//      sides of a pixel lie farther away, the line keeps only a share of its strength.
//    Texture reads per pixel: 13 of depth, 9 of the ink target, 2 of noise and 1 of colour (25).
// 2. Ink inside the shaders for what no buffer sees: the joints, mullions and pane edges that kit.js and facade.js draw
//    from the surface coordinates (`inkPanels`, `inkGlass`, `inkWindow`, `inkJoint`, `inkBarEdges`). They darken to the
//    same ink (`inkTone`) and fade like the inner lines (`inkDetailFade`).
//
// Materials say what they are with inkTag(material, INK.x); untagged materials count as hard surfaces with an id of
// their own. All knobs are uniforms in `inkUniforms` (also at sim.app.post.nodes.ink with ?debug).
import * as THREE from 'three/webgpu';
import {
  Fn, If, uniform, uniformArray, float, vec2, vec3, vec4, ivec2, int, uv, abs, max, min, clamp, mix, smoothstep, select,
  dot, normalize, length, normalViewGeometry, texture, getViewPosition, fract, floor, mod, positionWorld, cameraPosition,
} from 'three/tsl';
import { noiseTexture } from './noise.js';
import { KIT } from './kitmaterials.js';
import { STYLE } from './style.js';

/** What a surface is, for the ink: written into the pre-pass's ink target (alpha). */
export const INK = { none: 0, grass: 1, foliage: 2, ground: 3, hard: 4, glass: 5, hero: 6 };

/** The knobs. Widths are in pixels of a 1000-pixel-high screen (scaled to the real height); distances in metres. */
export const inkUniforms = {
  width: uniform(2.4),           // line width near the eye
  widthFar: uniform(1.2),        // line width from `thinFrom` on
  thinFrom: uniform(40),         // where lines have become their far width
  near: uniform(45),             // outlines (silhouettes): full strength up to here
  far: uniform(450),             // and faded to `farKeep` here
  farKeep: uniform(0.4),
  nearDetail: uniform(22),       // inner lines (creases, material boundaries, the shaders' joints): full up to here
  farDetail: uniform(150),       // and gone here
  color: uniform(new THREE.Color(0.012, 0.016, 0.026)),   // the ink itself (linear HDR): dark, slightly cool
  tint: uniform(0.35),           // how much of the surface's own hue the ink takes
  darken: uniform(0.07),         // brightness of that hue, relative to the surface (HDR, capped at 1)
  depth: uniform(0.035),         // silhouette: relative jump of 1/z out of the plane, where a line starts
  crease: uniform(0.16),         // crease: 1 - cos(angle) where a line starts (about 33 degrees)
  edges: uniform(1),             // strength of steep creases (60-80 degrees and more) drawn out to the outline distance
  thinKeep: uniform(0.2),        // share of the line kept on parts one pixel thick
  thinKeep2: uniform(0.5),       // and on parts two or three pixels thick
  foliage: uniform(0.9),         // strength of the crowns' outlines
  hero: uniform(1.2),            // width factor for the player and the bike
  pressure: uniform(0.45),       // how much the width varies along a line (hand-drawn), near only
  gaps: uniform(0.8),            // how much a near line fades where it breaks off (short breaks, now and then)
  shader: uniform(0.85),         // strength of the ink drawn inside the kit and facade shaders
  debug: uniform(0),             // 1: only the lines, outlines and steep creases red, inner lines blue, on white
};

// ---------------------------------------------------------------- tagging materials

/** Tags a material: cls is an INK class or a float node, id (optional) a number or float node in 1..255. */
const tags = new WeakMap();      // material -> { cls, id }; not in userData, which Material.copy turns into JSON
export function inkTag(material, cls, id) {
  if (STYLE.ink) tags.set(material, { cls, id });
  return material;
}

/** The kit (kit.js): class per surface (glass, ground-like surfaces, the rest hard), the surface as id. */
const KIT_CLASS = KIT.map(m => (m.pattern === 'glass' ? INK.glass : ['lawn', 'plate'].includes(m.name) ? INK.ground : INK.hard));
export function inkTagKit(material, surface) {
  if (!STYLE.ink) return material;
  const cls = uniformArray(KIT_CLASS, 'float').element(surface);
  return inkTag(material, cls, mod(float(surface), 251).add(1));
}

/** The LoD2 buildings (facade.js): hard, the building as id, so neighbours that share a wall plane get a joint line. */
export function inkTagFacade(material, buildingId) {
  if (!STYLE.ink) return material;
  return inkTag(material, INK.hard, mod(buildingId.mul(37), 251).add(1));
}

// ---------------------------------------------------------------- the pre-pass's ink target

const sgn = v => vec2(select(v.x.greaterThanEqual(0), 1, -1), select(v.y.greaterThanEqual(0), 1, -1));
const octEncode = n => {
  const p = n.xy.div(abs(n.x).add(abs(n.y)).add(abs(n.z)));
  return select(n.z.lessThan(0), vec2(1).sub(abs(p.yx)).mul(sgn(p)), p).mul(0.5).add(0.5);
};
const octDecode = e => {
  const f = e.mul(2).sub(1), z = float(1).sub(abs(f.x)).sub(abs(f.y)), t = max(z.negate(), 0);
  return normalize(vec3(f.sub(sgn(f).mul(t)), z));
};
const asNode = v => (typeof v === 'number' ? float(v) : v);

/** The value of the pre-pass's `ink` output for whatever material is being built. */
export const inkOutput = Fn(({ material }) => {
  const tag = (material && tags.get(material)) ?? {};
  const cls = asNode(tag.cls ?? INK.hard), id = asNode(tag.id ?? ((material?.id ?? 0) * 53) % 251 + 1);
  return vec4(octEncode(normalize(normalViewGeometry)), id.div(255), cls.div(255));
})();

// ---------------------------------------------------------------- shared by both parts

/** 1 near, `farKeep` far: how strong an outline is at a distance of z metres. */
export const inkFade = z => mix(float(1), inkUniforms.farKeep, smoothstep(inkUniforms.near, inkUniforms.far, z));
/** 1 near, 0 far: how strong an inner line (crease, boundary, a shader's joint) is at a distance of z metres. */
export const inkDetailFade = z => float(1).sub(smoothstep(inkUniforms.nearDetail, inkUniforms.farDetail, z));

/** The ink for a surface of linear colour c: its own hue, darker and a little more saturated, towards the cool ink. */
export const inkTone = c => {
  const U = inkUniforms, lum = max(dot(c, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
  const hue = clamp(mix(vec3(lum), c, 1.5).div(lum), 0, 3);                // chroma at unit brightness
  const own = hue.mul(min(lum, 1)).mul(U.darken);
  return mix(U.color, own, U.tint);
};

// ---------------------------------------------------------------- part 2: ink inside the shaders

/**
 * A procedural joint (panel joint, groove) as an ink line: at least about one pixel wide near the eye, so it reads as a
 * drawn line, fading where the joints crowd together on screen and with distance. x in metres along the surface, pitch
 * between joints, g the joint's real width, pix the size of a pixel in the same units (fwidth).
 */
export function inkJoint(x, pitch, g, pix) {
  const d = min(fract(x.div(pitch)), fract(x.div(pitch)).oneMinus()).mul(pitch);
  const h = max(g.mul(0.5), pix.mul(0.45));
  const lineCov = smoothstep(h.add(pix.mul(0.5)), h.sub(pix.mul(0.5)), d);
  const crowd = smoothstep(4, 10, pitch.div(pix));                       // joints closer than ~6 px merge into a tone
  return lineCov.mul(crowd);
}

/**
 * The edges of a bar (a mullion or frame of width g around every multiple of pitch) as two ink lines, merging into one
 * line when the bar is only a few pixels wide.
 */
export function inkBarEdges(x, pitch, g, pix) {
  const d = min(fract(x.div(pitch)), fract(x.div(pitch)).oneMinus()).mul(pitch);
  const e = abs(d.sub(g.mul(0.5)));                                        // distance to the bar's nearer edge
  const edges = smoothstep(pix.mul(0.95), pix.mul(0.35), e);
  const solid = smoothstep(pix.mul(3.5), pix.mul(2), g).mul(smoothstep(g.mul(0.5).add(pix.mul(0.6)), g.mul(0.5), d));
  return max(edges, solid).mul(smoothstep(4, 10, pitch.div(pix)));
}

/** How much ink of strength k (0..1) a shader mixes in here: with the edge pass's distance fade. */
export function inkAmount(k) {
  return clamp(k, 0, 1).mul(inkDetailFade(length(positionWorld.sub(cameraPosition)))).mul(inkUniforms.shader);
}

/**
 * The outline of a window opening [x0, x1] x [y0, y1] on a wall, at (x, y) in metres, as an ink line about a pixel
 * wide (pix: the size of a pixel in metres). Openings that run on (ribbons) give the sill and head lines only.
 */
export function inkWindow(x, y, x0, x1, y0, y1, pix) {
  const ex = min(x.sub(x0), x1.sub(x)), ey = min(y.sub(y0), y1.sub(y));
  const d = select(ex.greaterThan(0).and(ey.greaterThan(0)), min(ex, ey), length(vec2(max(ex.negate(), 0), max(ey.negate(), 0))));
  return smoothstep(pix.mul(0.95), pix.mul(0.3), d);
}

/** Kit panels (kit.js): the joints every p.x along u and p.y along v, width p.z, as ink. Returns the new colour. */
export function inkPanels(base, uv, p, w) {
  return mix(base, inkTone(base), inkAmount(max(inkJoint(uv.x, p.x, p.z, w.x), inkJoint(uv.y, p.y, p.z, w.y))));
}

/** Kit glass (kit.js): both edges of every frame bar as ink, in the frame's hue; the glass's glow stops under them. */
export function inkGlass(base, glow, uv, p, w, frame) {
  const k = inkAmount(max(inkBarEdges(uv.x, p.x, p.z, w.x), inkBarEdges(uv.y, p.y, p.z, w.y))).toVar();
  base.assign(mix(base, inkTone(frame), k));
  glow.mulAssign(k.oneMinus());
}

// ---------------------------------------------------------------- part 1: the edge pass

/**
 * @param {Node} colorNode  the lit scene (a texture node: the scene pass)
 * @param {Node} depthNode  the pre-pass's depth texture node
 * @param {Node} inkNode    the pre-pass's ink texture node
 * @returns {Node} the scene with the ink lines mixed in (HDR)
 */
export function inkPass(colorNode, depthNode, inkNode, camera) {
  const U = inkUniforms;
  const near = uniform(camera.near).onRenderUpdate(() => camera.near), far = uniform(camera.far).onRenderUpdate(() => camera.far);
  const projInv = uniform(new THREE.Matrix4()).onRenderUpdate(() => camera.projectionMatrixInverse);
  const camWorld = uniform(new THREE.Matrix4()).onRenderUpdate(() => camera.matrixWorld);

  const node = Fn(() => {
    const out = colorNode.sample(uv()).toVar();
    const size = depthNode.size(), P = ivec2(uv().mul(vec2(size))), top = ivec2(size).sub(1);
    const at = o => clamp(P.add(ivec2(...o)), ivec2(0), top);
    // 1/z from the depth buffer (linear in it), and relative to the centre
    const kz = far.sub(near).div(near.mul(far)), iz = d => near.reciprocal().sub(d.mul(kz));
    const dC = depthNode.load(P).r, kC = inkNode.load(P);
    const clsC = floor(kC.a.mul(255).add(0.5)), izC = max(iz(dC), 1e-7), zC = izC.reciprocal();
    const rank = c => select(c.greaterThan(INK.glass + 0.5), float(3), select(c.greaterThan(INK.ground + 0.5), float(2), select(c.greaterThan(INK.grass + 0.5), float(1), float(0))));
    const rC = rank(clsC);

    If(U.debug.greaterThan(0.5), () => { out.assign(vec4(3, 3, 3, 1)); });
    If(clsC.greaterThan(INK.grass + 0.5).and(dC.lessThan(0.999999)), () => {
      const nC = octDecode(kC.rg), idC = kC.b;
      const isFoliage = clsC.equal(INK.foliage), isGround = clsC.equal(INK.ground), isHero = clsC.equal(INK.hero);
      // seen edge on: id and crease lines fade there (a long wall at a glancing angle would fill with them)
      const vp = getViewPosition(uv(), dC, projInv), V = normalize(vp);
      const facing = smoothstep(0.05, 0.22, abs(dot(nC, V)));

      // one direction pair at one scale: the strongest edge this pixel owns, and whether it is thin there
      const pair = (dx, dy) => {
        const oA = [dx, dy], oB = [-dx, -dy];
        const dA = depthNode.load(at(oA)).r, dB = depthNode.load(at(oB)).r, kA = inkNode.load(at(oA)), kB = inkNode.load(at(oB));
        const gA = float(1).sub(iz(dA).div(izC)), gB = float(1).sub(iz(dB).div(izC));     // > 0: farther than the centre
        const r = gA.add(gB);                                                                  // out of the plane
        const clsA = floor(kA.a.mul(255).add(0.5)), clsB = floor(kB.a.mul(255).add(0.5));
        const clsF = select(gA.greaterThan(gB), clsA, clsB);                                  // the farther side
        // silhouette: the centre is on the near side
        let sil = smoothstep(U.depth, U.depth.mul(2), r);
        sil = sil.mul(select(isFoliage.and(clsF.equal(INK.foliage)), 0, 1));                 // leaves against leaves
        sil = sil.mul(select(isGround.and(clsF.greaterThan(INK.none + 0.5)), 0, 1));          // the ground: only against the sky
        sil = sil.mul(select(clsF.equal(INK.grass), 0, 1));                                   // nothing against grass blades
        const thin = smoothstep(U.depth, U.depth.mul(2), min(gA, gB));
        // creases and material boundaries, per neighbour, on one side only
        const side = (k, g) => {
          const cls = floor(k.a.mul(255).add(0.5)), rN = rank(cls), n = octDecode(k.rg);
          const ok = rC.greaterThan(1.5).and(rN.greaterThan(0.5)).and(cls.notEqual(INK.foliage)).and(r.lessThan(U.depth));
          const crease = smoothstep(U.crease, U.crease.mul(1.6), float(1).sub(dot(nC, n)));
          const ownCrease = rC.greaterThan(rN).or(rC.equal(rN).and(g.greaterThan(0.002).or(abs(g).lessThanEqual(0.002).and(dot(nC.sub(n), vec3(1, 1, 1)).greaterThan(0)))));
          const idEdge = select(abs(k.b.sub(idC)).greaterThan(0.5 / 255), float(1), float(0));
          const ownId = rC.greaterThan(rN).or(rC.equal(rN).and(idC.greaterThan(k.b)));
          const owned = max(crease.mul(select(ownCrease, 1, 0)), idEdge.mul(select(ownId, 1, 0)));
          // a steep crease (a building's corner, a roof edge) is drawn as far as an outline
          const steep = crease.mul(select(ownCrease, 1, 0)).mul(smoothstep(0.5, 0.8, float(1).sub(dot(nC, n))));
          return select(ok, vec3(owned, max(crease, idEdge), steep), vec3(0));
        };
        const sA = side(kA, gA), sB = side(kB, gB);
        // thin: farther on both sides (a post, a bar); busy: inner lines on both sides (louvres, slats far away)
        return { sil, det: max(sA.x, sB.x), steep: max(sA.z, sB.z), thin, busy: min(sA.y, sB.y) };
      };
      const x1 = pair(1, 0), y1 = pair(0, 1), x2 = pair(2, 0), y2 = pair(0, 2);
      const s1 = max(x1.sil, y1.sil), s2 = max(x2.sil, y2.sil), d1 = max(x1.det, y1.det), d2 = max(x2.det, y2.det);
      const e1 = max(x1.steep, y1.steep), e2 = max(x2.steep, y2.steep);
      const thin1 = max(x1.thin, y1.thin), thin2 = max(x2.thin, y2.thin), busy1 = max(x1.busy, y1.busy), busy2 = max(x2.busy, y2.busy);
      // parts up to about nine pixels thick get lines one pixel wide at most
      const far5 = (dx, dy) => smoothstep(U.depth, U.depth.mul(2), min(float(1).sub(iz(depthNode.load(at([dx, dy])).r).div(izC)), float(1).sub(iz(depthNode.load(at([-dx, -dy])).r).div(izC))));
      const thin5 = max(far5(5, 0), far5(0, 5));

      // width: near to far, a little thicker for the player and the bike, scaled to the screen; pressure along the line
      const wp = camWorld.mul(vec4(vp, 1)).xyz;
      const q = vec2(wp.x.add(wp.y.mul(0.61)), wp.z.sub(wp.y.mul(0.37)));
      const nz = texture(noiseTexture, q.mul(0.6 / 32)).level(0), nz2 = texture(noiseTexture, q.mul(1.3 / 32)).level(0);
      const nearOnly = float(1).sub(smoothstep(10, 45, zC));
      const press = float(1).add(nz.x.sub(0.5).mul(2.4).mul(U.pressure).mul(nearOnly));
      const gap = float(1).sub(smoothstep(0.7, 0.8, nz2.y).mul(U.gaps).mul(nearOnly));
      const w = mix(U.width, U.widthFar, smoothstep(6, U.thinFrom, zC)).mul(float(size.y).div(1000)).mul(select(isHero, U.hero, 1)).mul(press);
      const a1 = clamp(w, 0, 1), a2 = clamp(w.sub(1), 0, 1).mul(float(1).sub(max(thin2, thin5)));
      // outlines and inner lines fade at their own distances; parts one to three pixels thick keep only a share, and so
      // do inner lines that crowd together
      const thinK = select(isHero, float(1), mix(float(1), U.thinKeep2, thin2).mul(mix(float(1), U.thinKeep, thin1)));
      const busyK = mix(float(1), U.thinKeep2, busy2).mul(mix(float(1), U.thinKeep, busy1));
      const keep = select(isFoliage, U.foliage, 1).mul(gap);
      const aSil = max(s1.mul(a1), s2.mul(a2)).mul(select(isHero, float(1), inkFade(zC))).mul(thinK).mul(keep);
      const aDet = max(d1.mul(a1), d2.mul(a2)).mul(select(isHero, float(1), inkDetailFade(zC))).mul(facing).mul(busyK).mul(keep);
      const facingE = smoothstep(0.02, 0.1, abs(dot(nC, V)));
      const aEdge = max(e1.mul(a1), e2.mul(a2)).mul(select(isHero, float(1), inkFade(zC))).mul(facingE).mul(busyK).mul(thinK).mul(keep).mul(U.edges);
      const aOut = max(aSil, aEdge), a = clamp(max(aOut, aDet), 0, 1);
      If(U.debug.greaterThan(0.5), () => {
        out.assign(vec4(vec3(1, float(1).sub(aOut), float(1).sub(aOut)).mul(vec3(float(1).sub(aDet), float(1).sub(aDet), 1)).mul(3), 1));
      }).Else(() => {
        out.assign(vec4(mix(out.rgb, inkTone(out.rgb), a), out.a));
      });
    });
    return out;
  })();
  node.uniforms = U;
  return node;
}
