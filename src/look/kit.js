// kit.js: the one material of all hand-modelled buildings. The bake writes (u, v, surface) per vertex, u along and v up
// in metres; the surface is an index into KIT (kitmaterials.js), which holds its colours, texture and pattern.
//
// Patterns (panel joints, ribs, stripes, panes) are drawn from u and v with edges as wide as a pixel, and lines thinner
// than a pixel fade instead of breaking up. Glass shows a room behind it, traced like the facades' windows
// (facade.js), in the pane's own frame, so it works on leaning and lying glass too, and the sky in front of it: the
// environment light is a pale, half-grey sky, too dull for the mirror of coated glass.
import { night, office } from './evening.js';
import * as THREE from 'three/webgpu';
import { dissolveWall } from './wallDissolve.js';
import {
  Fn, If, attribute, uniformArray, float, vec2, vec3, vec4, int, texture, floor, fract, mix, smoothstep, step, clamp, max, min, abs, sin, cos, select,
  dFdx, dFdy, fwidth, positionWorld, normalWorldGeometry, cameraPosition, cameraViewMatrix, normalize, dot, pow, hash, property, sqrt, reflect,
} from 'three/tsl';
import { KIT, KIT_INDEX } from './kitmaterials.js';
import { drumLight } from './drum.js';
import { NF } from '../world/magistrale.js';
import { C, S, O, bay, upper } from '../world/mensa.js';
import { facadeUniforms } from './facade.js';
import { skyRadiance } from './sky.js';
import { GROUND, color, familyColor } from './palette.js';
import { tnoise } from './noise.js';
import { inkTagKit, inkPanels, inkGlass } from './ink.js';
import { courtLight } from './courtLight.js';
import { STYLE } from './style.js';
import { MAKET, MAKET_OPT, maket, maketUniforms, bakedOcclusion } from './maket.js';
import { skyPaint, glassSky } from './clouds.js';
import { greenVariation } from './variation.js';

const PATTERN = { none: 0, panel: 1, rib: 2, stripe: 3, glass: 4, cell: 5 };
/** Look A keeps less of a texture's or a pattern's variation (maketUniforms.detail); today's look all of it. */
const lessA = x => (MAKET ? x.mul(maketUniforms.detail) : x);
const safe = d => select(d.greaterThanEqual(0), max(d, 1e-5), min(d, -1e-5));

/** @param {object} facade  texture set 'facade'   @param {object} ground  texture set 'ground' (colour only) */
export function kitMaterial(facade, ground) {
  const v4 = list => uniformArray(list.map(a => new THREE.Vector4(...a)), 'vec4');
  // look A: every colour pulled to its tone family (palette.js, backlog L3)
  const rgb = hex => { const c = MAKET ? familyColor(hex, maketUniforms.family.value) : color(hex); return [c.r, c.g, c.b]; };
  const texOf = m => {
    const set = m.tex ? facade : m.ground ? ground : null, [name, tile, keep = 1] = m.tex ?? m.ground ?? [];
    if (!set) return [0, 1, 0, 0];
    const i = set.index(name);
    if (i < 0) throw new Error(`kit: no texture ${name}`);
    return [i, 1 / tile, keep, m.tex ? 1 : 2];
  };
  const meanOf = m => { const set = m.tex ? facade : m.ground ? ground : null; return set ? [...set.meta.layers[set.index((m.tex ?? m.ground)[0])].mean, 0] : [1, 1, 1, 0]; };
  const A = v4(KIT.map(m => [...rgb(m.name === 'lawn' ? GROUND.find(g => g[0] === 'lawn')[1] : m.color), m.rough ?? 0.6]));
  const B = v4(KIT.map(m => [...rgb(m.color2 ?? m.color), m.metal ?? 0]));
  const P = v4(KIT.map(m => [0, 1, 2, 3].map(i => m.p?.[i] ?? 1)));
  // K: pattern, glow, flags (1 lawn, 2 texture turned a quarter: its grain runs along v), how much panels differ in shade
  // (glass: how much of the sky it mirrors)
  const fourth = m => (m.pattern === 'glass' ? m.mirror ?? 0.14 : m.vary ?? 0.05);
  const X = v4(KIT.map(texOf)), M = v4(KIT.map(meanOf)), K = v4(KIT.map(m => [PATTERN[m.pattern ?? 'none'], m.glow ?? 0, (m.name === 'lawn' ? 1 : 0) + (m.tex?.[3] ? 2 : 0), fourth(m)]));

  const kit = attribute('aKit', 'vec4'), id = int(kit.z.add(0.5)), uv = kit.xy;
  const a = A.element(id), b = B.element(id), p = P.element(id), tx = X.element(id), k = K.element(id);
  const N = normalize(normalWorldGeometry);

  /** World directions of u and v on this face, from the screen derivatives. */
  const frame = () => {
    const p1 = dFdx(positionWorld), p2 = dFdy(positionWorld), q1 = dFdx(uv), q2 = dFdy(uv);
    const s = select(q1.x.mul(q2.y).sub(q2.x.mul(q1.y)).greaterThanEqual(0), 1, -1);
    const T = p1.mul(q2.y).sub(p2.mul(q1.y)).mul(s).toVar(), Bt = p2.mul(q1.x).sub(p1.mul(q2.x)).mul(s).toVar();
    const ok = dot(T, T).greaterThan(1e-18).and(dot(Bt, Bt).greaterThan(1e-18));
    return { T: normalize(select(ok, T, vec3(N.z, 1e-3, N.x.negate()))), B: normalize(select(ok, Bt, vec3(1e-3, 1, 0))) };
  };
  const turned = k.z.greaterThan(1.5), lawn = k.z.sub(floor(k.z.mul(0.5)).mul(2)).greaterThan(0.5);
  // Panels are separate sheets: each takes its own part of the texture (veneer, plaster), so neighbouring sheets never
  // show the same figure. The jump in coordinates sits under the joint; derivatives come from the unshifted ones.
  const texUv0 = select(turned, vec2(uv.y, uv.x), vec2(uv.x, uv.y.negate())).mul(tx.y), sheet = floor(uv.div(p.xy)), isPanel = k.x.greaterThan(0.5).and(k.x.lessThan(1.5));
  const texUv = texUv0.add(select(isPanel, vec2(hash(sheet.x.mul(7.1).add(sheet.y.mul(131)).add(65536)), hash(sheet.x.mul(3.3).add(sheet.y.mul(57)).add(99001))).mul(9.7), vec2(0)));
  const texAt = (map, li) => texture(map, texUv).grad(dFdx(texUv0), dFdy(texUv0)).depth(li);

  const outRough = property('float', 'kitRough'), outMetal = property('float', 'kitMetal'), outIor = property('float', 'kitIor');
  const outGlow = property('vec3', 'kitGlow'), outAo = property('float', 'kitAo');
  const fu = facadeUniforms, glassIor = float(1).add(fu.glassF0.sqrt().mul(2)).div(float(1).sub(fu.glassF0.sqrt()));

  const mat = new THREE.MeshPhysicalNodeMaterial();
  inkTagKit(mat, id);                      // look B: the surface as the ink id and class (src/look/ink.js)
  mat.colorNode = Fn(() => {
    const kind = k.x, w = fwidth(uv).max(1e-4).toVar(), tb = frame(), T = tb.T.toVar(), Bt = tb.B.toVar();
    const li = int(tx.x), src = tx.w;
    const cF = texAt(facade.color, li).rgb.toVar(), oF = texAt(facade.orm, li).rg.toVar();
    const gUv = vec2(uv.x, uv.y).mul(tx.y), cG = texture(ground.color, gUv).depth(li).rgb.toVar();
    const c = select(src.greaterThan(1.5), cG, cF), ratio = clamp(c.div(M.element(id).rgb), 0, 2.6);
    const base = a.rgb.mul(mix(vec3(1), ratio, lessA(select(src.greaterThan(0.5), tx.z, float(0))))).toVar();
    const rough = a.w.toVar(), metal = b.w.toVar(), ior = float(1.5).toVar(), glow = a.rgb.mul(k.y).toVar(), ao = select(src.greaterThan(0.5).and(src.lessThan(1.5)), mix(float(1), oF.r, 0.7), float(1)).toVar();

    // a line of width g around every multiple of a pitch, as strong as the part of the pixel it covers
    const line = (x, pitch, g, pix) => { const d = min(fract(x.div(pitch)), fract(x.div(pitch)).oneMinus()).mul(pitch), h = max(g.mul(0.5), pix.mul(0.5)); return smoothstep(h.add(pix.mul(0.5)), h.sub(pix.mul(0.5)), d).mul(clamp(g.div(pix), 0, 1)); };
    If(kind.greaterThan(0.5).and(kind.lessThan(1.5)), () => {            // panels: dark joints, each sheet a shade of its own
      const j = max(line(uv.x, p.x, p.z, w.x), line(uv.y, p.y, p.z, w.y)), cell = floor(uv.div(p.xy));
      const tone = hash(cell.x.add(cell.y.mul(57)).add(1000)).sub(0.5).mul(lessA(k.w)).mul(clamp(float(1).sub(max(w.x, w.y).div(p.x)), 0, 1));
      base.mulAssign(tone.add(1)); base.mulAssign(j.mul(0.6).oneMinus());
      if (STYLE.ink) base.assign(inkPanels(base, uv, p, w));          // look B: the joints as ink lines (ink.js)
    });
    If(kind.greaterThan(1.5).and(kind.lessThan(2.5)), () => {            // ribs: the groove is darker
      const r = cos(uv.x.div(p.x).mul(Math.PI * 2)).mul(0.5).add(0.5), fade = clamp(p.x.div(w.x).sub(2).div(4), 0, 1);
      base.mulAssign(mix(float(0.93), r.mul(0.28).add(0.76), fade));
    });
    If(kind.greaterThan(2.5).and(kind.lessThan(3.5)), () => {            // stripes
      const s = uv.x.div(p.x.mul(2)), f = abs(fract(s).sub(0.5)), e = w.x.div(p.x.mul(2)).mul(0.6);
      base.assign(mix(a.rgb, b.rgb, mix(smoothstep(float(0.25).sub(e), float(0.25).add(e), f), float(0.5), clamp(e.mul(4).sub(0.6), 0, 1))));
    });
    If(kind.greaterThan(4.5), () => {                                     // solar panels: frames and the fine grid of cells
      const j = max(line(uv.x, p.x, p.z, w.x), line(uv.y, p.y, p.z, w.y)), g = max(line(uv.x, p.x.div(6), float(0.008), w.x), line(uv.y, p.y.div(10), float(0.008), w.y));
      base.assign(mix(mix(base, base.mul(2.2), g), vec3(0.42, 0.44, 0.46), j));
      if (STYLE.ink) base.assign(inkPanels(base, uv, p, w));          // look B: the frames as ink lines (ink.js)
    });
    If(kind.greaterThan(3.5).and(kind.lessThan(4.5)), () => {            // glass
      const bar = max(line(uv.x, p.x, p.z, w.x), line(uv.y, p.y, p.z, w.y)).toVar();
      const V = normalize(positionWorld.sub(cameraPosition)), d = vec3(dot(V, T), dot(V, Bt), min(dot(V, N), -0.03)).toVar();
      if (MAKET && MAKET_OPT.glass) { paintedGlass({ bar, V, N, d, uv, p, w, a, b, k, glow, base, rough, metal, ior, glassIor }); return; }
      const rw = p.x.mul(3), rh = p.w, depth = max(p.w.mul(1.3), 4.5);
      const cell = floor(vec2(uv.x.div(rw), uv.y.div(rh))), r = vec2(uv.x.sub(cell.x.mul(rw)), uv.y.sub(cell.y.mul(rh)));
      const tBack = depth.div(d.z.negate()), tX = select(d.x.greaterThanEqual(0), rw.sub(r.x), r.x.negate()).div(safe(d.x)), tY = select(d.y.greaterThanEqual(0), rh.sub(0.35).sub(r.y), r.y.negate()).div(safe(d.y));
      const t = max(min(tBack, min(tX, tY)), 0).toVar(), h = vec3(r, 0).add(d.mul(t));
      const h1 = hash(cell.x.add(cell.y.mul(37)).add(uv.x.mul(0)).add(500)), h2 = hash(cell.x.mul(3).add(cell.y.mul(11)).add(700));
      const lamps = smoothstep(0.18, 0.22, fract(h.x.div(1.25))).mul(smoothstep(0.82, 0.78, fract(h.x.div(1.25)))).mul(step(0.35, fract(h.z.negate().div(2.4)))).mul(step(fract(h.z.negate().div(2.4)), 0.6)).mul(step(0.4, h1));
      const wallTint = mix(vec3(0.8, 0.77, 0.71), vec3(0.72, 0.78, 0.82), h2);
      const room = select(t.equal(tY), select(d.y.greaterThanEqual(0), mix(vec3(0.4), vec3(3, 2.8, 2.45), lamps), vec3(0.17, 0.16, 0.15)), select(t.equal(tX), wallTint.mul(0.42), wallTint.mul(0.5)));
      const fade = clamp(max(w.x.div(p.x), w.y.div(rh)).mul(2.5).sub(0.4), 0, 1);
      const inside = mix(room.mul(mix(1, 0.5, clamp(h.z.negate().div(depth), 0, 1))).mul(mix(0.6, 1.15, h1)), vec3(0.3, 0.3, 0.29), fade);
      const f0 = fu.glassF0, fres = f0.add(f0.oneMinus().mul(pow(d.z.add(1).clamp(0, 1), 5)));
      const tint = mix(vec3(0.84, 0.89, 0.91), a.rgb.mul(3.2).add(0.1), step(0.1, a.b));
      // the sky it mirrors, darker towards and below the horizon where trees and buildings stand
      const R = reflect(V, N), env = skyRadiance(normalize(vec3(R.x, max(R.y, 0.02), R.z)), float(0)).mul(mix(0.28, 1, smoothstep(-0.12, 0.3, R.y)));
      const coat = k.w.mul(fres.oneMinus());
      glow.assign(office(inside, h1, h2).mul(fu.interior).mul(fres.oneMinus()).mul(coat.oneMinus()).mul(tint).add(env.mul(coat)).mul(bar.oneMinus()));
      base.assign(mix(select(a.b.greaterThan(0.1), a.rgb.mul(0.55), vec3(0)), b.rgb, bar));
      rough.assign(mix(a.w, float(0.45), bar)); metal.assign(bar.mul(0.3)); ior.assign(mix(glassIor, float(1.5), bar));
      if (STYLE.ink) inkGlass(base, glow, uv, p, w, b.rgb);           // look B: the frames' edges as ink lines (ink.js)
    });

    // the weather: large soft patches, a little more on rough surfaces; lawns like the ground's
    const q = positionWorld.xz.add(vec2(positionWorld.y.mul(0.7), positionWorld.y.mul(-0.4)));
    const patch = tnoise(q.mul(0.32), 1).sub(0.5).mul(0.16).add(tnoise(vec2(uv.x.mul(2.3), uv.y.mul(0.14)), 2).sub(0.5).mul(0.1)).mul(smoothstep(0.35, 0.85, a.w)).mul(step(kind, 3.5));
    base.mulAssign(lessA(patch).add(1));
    const g = positionWorld.xz, n1 = tnoise(g.mul(0.035), 3), n2 = tnoise(g.mul(0.21), 1);
    // (look A: the ground's own green variation, so a model's lawn matches the lawn around it)
    base.assign(select(lawn, MAKET ? greenVariation(base, g) : base.mul(vec3(n1.mul(0.3).add(0.82), n1.mul(0.22).add(0.86), n1.mul(0.1).add(0.92))).mul(n2.mul(0.12).add(0.94)), base));
    if (MAKET && MAKET_OPT.bakedAO) ao.mulAssign(bakedOcclusion(kit.w));          // look A: occlusion baked per vertex (L9)
    if (STYLE.autumn) {
      // Sky visibility and the first bounce at the air side of the wall.
      const light = courtLight(positionWorld.add(N.mul(0.52)));
      const solid = step(kind, 3.5);
      const vertical = float(1).sub(abs(N.y));
      const mask = attribute('aWeather', 'vec4');
      const crease = mask.r.mul(255).sub(128).div(127);
      const aboveGrade = positionWorld.y.sub(mask.b.mul(255/8).sub(8));
      const drop = mask.g.mul(255/8);
      const exposure = vertical.mul(solid).mul(step(.01,mask.b));
      const px = max(w.x,w.y);
      const close = smoothstep(.015,.1,px).oneMinus();
      const resolved = smoothstep(.09,.42,px).oneMinus();
      const streak = tnoise(vec2(uv.x.mul(4.8), positionWorld.y.mul(.19)),3);
      // A face's upper edge marks a change of plane. Staining runs down
      // from it, with a stronger mark at inward corners and below lips.
      const drip = smoothstep(.03,1.22,drop).oneMinus().mul(smoothstep(.43,.88,streak))
        .mul(resolved).mul(mix(.4,1,crease.negate().max(0)));
      const foot = smoothstep(-.95,-.1,aboveGrade).mul(smoothstep(.1,1.18,aboveGrade).oneMinus());
      const splash = mix(.41,streak,resolved).mul(.48).add(.16).mul(foot);
      const weather = splash.add(drip.mul(.32)).mul(exposure);
      const north = smoothstep(.23,.94,N.z.negate());
      const moss = weather.mul(north).mul(smoothstep(.38,.76,n2));
      const seed = mask.a;
      const tone = seed.sub(.5).abs().mul(.06).add(.03).mul(seed.sub(.5).sign());
      const grit = tnoise(uv.mul(41),2).sub(.5).mul(close).mul(solid);
      const cavity = crease.negate().max(0).mul(solid).mul(resolved);
      const glint = crease.max(0).mul(solid).mul(resolved);
      ao.mulAssign(mix(.34,1,kit.w).mul(mix(.69,1,light.a)).mul(cavity.mul(.095).oneMinus()));
      glow.addAssign(base.mul(light.rgb).mul(vec3(.39,.32,.26)).mul(kit.w));
      base.mulAssign(vec3(1,.957,.90).mul(weather.mul(.44).oneMinus()).mul(grit.mul(.22).add(1)));
      base.mulAssign(vec3(1).add(vec3(1,.91,.76).mul(tone).mul(exposure)).add(glint.mul(.028)));
      base.mulAssign(mix(vec3(1),vec3(.69,.85,.58),moss));
      rough.assign(rough.add(grit.mul(.17)).add(weather.mul(.21)).sub(metal.mul(.09)).clamp(.05,1));
      If(id.equal(int(KIT_INDEX.miMirror)), () => drumLight(N,base,glow,rough));
      // MW clerestory. Project the ceiling slots onto polished stone and fade the
      // reflection into the shadow of each gallery. Leave grout and grit in the wash.
      If(id.equal(int(KIT_INDEX.mwStone)), () => {
        const ray = positionWorld.sub(cameraPosition);
        const t = min(float(15).div(max(ray.y.negate(), .25)), 5);
        const hit = positionWorld.xz.add(ray.xz.mul(t));
        const strip = smoothstep(1.7, 5.2, abs(hit.y.add(272.45))).mul(smoothstep(6, 12, abs(hit.y.add(272.45))).oneMinus());
        const ribs = smoothstep(.01,.12,abs(fract(hit.x.div(5)).sub(.5)));
        const edge = smoothstep(0, 2.7, min(positionWorld.z.add(278.7), float(-266.2).sub(positionWorld.z)));
        const bounce = strip.mul(ribs).mul(.4).add(.31).mul(edge.mul(.7).add(.3));
        glow.addAssign(base.mul(vec3(.94,.99,1.08)).mul(bounce).mul(1.65-1.42*night));
        rough.assign(.31);
      });
      // The terrazzo picks up broad patches of window light. Intersect
      // a reflected view ray with the outer facade or the courtyard void,
      // whichever it reaches first. Keep the tread risers matt.
      If(id.equal(int(KIT_INDEX.mensaFloor)).and(N.y.greaterThan(.94)), () => {
        const view = positionWorld.sub(cameraPosition);
        const frame = d => vec2(dot(d, vec2(C, S)), dot(d, vec2(-S, C)));
        const uv = frame(positionWorld.xz.sub(vec2(...O)));
        const d = frame(view.xz);
        const inv = vec2(float(1).div(safe(d.x)), float(1).div(safe(d.y)));
        const edge = max(uv.negate().mul(inv), vec2(75.6).sub(uv).mul(inv));
        const t0 = vec2(5 * bay, 13 * bay).sub(uv).mul(inv);
        const t1 = vec2(16 * bay, 24 * bay).sub(uv).mul(inv);
        const entry = min(t0, t1), back = max(t0, t1);
        const a = max(entry.x, entry.y), b = min(back.x, back.y);
        const hit = select(a.greaterThan(0).and(a.lessThan(b)), a, min(edge.x, edge.y)).max(0);
        const height = view.y.negate().mul(hit);
        const top = smoothstep(upper - .05, upper, positionWorld.y);
        const aperture = smoothstep(.1, 1, height).mul(smoothstep(3.9, 6.4, height).oneMinus());
        const fall = smoothstep(2, 18, hit.mul(d.length())).oneMinus();
        const wash = aperture.mul(fall).mul(top).mul(.82).add(.12);
        glow.addAssign(base.mul(vec3(.84,.94,1.04)).mul(wash).mul(ao));
        rough.assign(.325);
      });
      // Blurred reflection of the skylight between the two rails. Project the
      // reflected view ray onto the roof in the hall frame. At grazing angles
      // the glass gables continue the highlight. Keep the grout visible.
      If(id.equal(int(KIT_INDEX.magiFloor)), () => {
        const ray = positionWorld.sub(cameraPosition);
        const reach = min(float(17).div(max(ray.y.negate(), .25)), 12);
        const delta = positionWorld.xz.sub(vec2(0,80));
        const along = vec2(NF.c, NF.s), across = vec2(-NF.s, NF.c);
        const rayU = dot(ray.xz, along), rayV = dot(ray.xz, across);
        const u = dot(delta, along), v = dot(delta, across);
        const end = select(rayU.greaterThan(0), float(76.7), float(-77.5));
        const len = clamp(end.sub(u).div(safe(rayU)), 0, reach);
        const south = u.add(rayU.mul(len)).mul(.091).add(5.2);
        const h = v.add(rayV.mul(len));
        const aperture = smoothstep(-14, -5, h).mul(smoothstep(-4, 4, south.sub(h)));
        const edge = smoothstep(-11,-5,v).mul(smoothstep(-2,4,u.mul(.091).add(5.2).sub(v)));
        const sky = aperture.mul(.96).add(.04).mul(mix(.29,1,edge)).mul(ao);
        glow.addAssign(base.mul(vec3(1,.965,.91)).mul(sky.mul(3.9 - 3.47 * night)));
        rough.assign(.39);
      });
      If(id.equal(int(KIT_INDEX.magiWall)), () => {
        glow.addAssign(base.mul(.18).mul(ao));
      });
    }
    outRough.assign(rough); outMetal.assign(metal); outIor.assign(ior); outGlow.assign(glow); outAo.assign(ao);
    return base;
  })();
  mat.roughnessNode = outRough;
  mat.metalnessNode = outMetal;
  mat.iorNode = outIor;
  mat.emissiveNode = outGlow;
  mat.aoNode = outAo;
  mat.normalNode = Fn(() => {
    const tb = frame(), n = N.toVar(), w = fwidth(uv).max(1e-4);
    const nxy = texAt(facade.normal, int(tx.x)).rg.mul(2).sub(1);
    const nT = vec3(nxy, sqrt(max(float(1).sub(dot(nxy, nxy)), 0.04))).toVar();     // two channels (texarray.js)
    const tA = select(turned, tb.B, tb.T), tB = select(turned, tb.T.negate(), tb.B);   // the texture's x and y on the face
    If(tx.w.greaterThan(0.5).and(tx.w.lessThan(1.5)), () => { n.assign(normalize(tA.mul(nT.x).sub(tB.mul(nT.y)).mul(lessA(tx.z.mul(0.8).add(0.2))).add(N.mul(max(nT.z, 0.2))))); });
    If(k.x.greaterThan(1.5).and(k.x.lessThan(2.5)), () => {
      const fade = clamp(p.x.div(w.x).sub(3).div(5), 0, 1);
      n.assign(normalize(N.add(tb.T.mul(sin(uv.x.div(p.x).mul(Math.PI * 2)).mul(0.45).mul(fade)))));
    });
    return normalize(cameraViewMatrix.mul(vec4(n, 0)).xyz);
  })();
  dissolveWall(mat);
  return maket(mat, { glint: 1 });
}

/**
 * Look A's glass (backlog L7): the sky as a painted vertical gradient by the height of the mirrored ray (the band of trees
 * and buildings opposite below the horizon), two diagonal glints across some panes, a flat dark inside with some rooms a
 * little brighter; the room behind is traced only near, in flat colours. Cheaper than today's glass: far away no room
 * trace and no sky function, only a few smooth steps. Writes into the kit shader's variables.
 */
function paintedGlass({ bar, V, N, d, uv, p, w, a, b, k, glow, base, rough, metal, ior, glassIor }) {
  const sp = skyPaint, pane = floor(uv.div(p.xy)), ph = hash(pane.x.mul(13.1).add(pane.y.mul(71.7)).add(321));
  const R = reflect(V, N);
  const sky = glassSky(R);
  // glints: a wide and a narrow diagonal band on about half the panes, gone where they would be thinner than a pixel
  const diag = uv.x.add(uv.y.mul(0.75)).div(p.x.mul(1.7)).add(ph.mul(3.7)), fd = fract(diag), wd = fwidth(diag).max(1e-4);
  const bandAt = (c, h) => smoothstep(c.sub(h).sub(wd), c.sub(h), fd).mul(smoothstep(c.add(h).add(wd), c.add(h), fd));
  const glint = bandAt(float(0.16), float(0.07)).add(bandAt(float(0.33), float(0.025)).mul(0.7)).mul(step(0.45, ph)).mul(clamp(float(0.25).div(wd), 0, 1));
  // inside: one dark tone per pane, some rooms brighter; near, the room behind in flat tones
  const flat = mix(vec3(0.026, 0.03, 0.034), vec3(0.06, 0.062, 0.058), step(0.72, ph)).toVar();
  const fade = clamp(max(w.x.div(p.x), w.y.div(p.w)).mul(2.5).sub(0.4), 0, 1);
  If(fade.lessThan(0.98), () => {
    const rw = p.x.mul(3), rh = p.w, depth = max(p.w.mul(1.3), 4.5);
    const cell = floor(vec2(uv.x.div(rw), uv.y.div(rh))), r = vec2(uv.x.sub(cell.x.mul(rw)), uv.y.sub(cell.y.mul(rh)));
    const tBack = depth.div(d.z.negate()), tX = select(d.x.greaterThanEqual(0), rw.sub(r.x), r.x.negate()).div(safe(d.x)), tY = select(d.y.greaterThanEqual(0), rh.sub(0.35).sub(r.y), r.y.negate()).div(safe(d.y));
    const t = max(min(tBack, min(tX, tY)), 0), h1 = hash(cell.x.add(cell.y.mul(37)).add(500));
    const room = select(t.equal(tY), select(d.y.greaterThanEqual(0), vec3(0.16, 0.16, 0.15), vec3(0.05, 0.048, 0.045)), select(t.equal(tX), vec3(0.075, 0.078, 0.08), vec3(0.1, 0.1, 0.095)));
    flat.assign(mix(room.mul(mix(0.6, 1.2, h1)), flat, fade));
  });
  const tint = mix(vec3(0.86, 0.9, 0.92), a.rgb.mul(3.2).add(0.1), step(0.1, a.b));
  const coat = clamp(mix(float(0.3), float(0.85), pow(d.z.add(1).clamp(0, 1), 3)).mul(k.w.mul(2.5).add(0.65)), 0, 0.95);
  const shine = sky.add(sp.haze.mul(glint).mul(0.55));
  glow.assign(flat.mul(coat.oneMinus()).add(shine.mul(coat)).mul(tint).mul(bar.oneMinus()));
  base.assign(mix(select(a.b.greaterThan(0.1), a.rgb.mul(0.55), vec3(0)), b.rgb, bar));
  rough.assign(mix(a.w, float(0.45), bar)); metal.assign(bar.mul(0.3)); ior.assign(mix(glassIor, float(1.5), bar));
}

/** Clear glass one can see through: railings. */
export function clearGlassMaterial() {
  return maket(new THREE.MeshPhysicalNodeMaterial({ color: '#a9c0bf', roughness: 0.06, transparent: true, opacity: 0.22, depthWrite: false }), { glint: 1 });
}
