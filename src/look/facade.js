// facade.js: procedural facades for the untextured LoD2 walls, as TSL nodes.
//
// The bake gives every wall vertex u (metres along the wall), v (metres above the ground), the wall's width and its
// own top. From these each pixel finds its window bay and storey. Every window is a box set into the wall: one
// ray-box test per pixel tells whether the eye sees the glass, a side reveal, the sill or the head, so recesses show
// real depth and their reveals are lit by the sun from their own direction. Behind the glass a second box is the
// room (interior mapping): floor, ceiling with lights, side and back walls, and blinds, all from hashes per room.
//
// Walls and roofs are real CC0 surfaces (exposed concrete, plaster, ribbed metal, brick; gravel, bitumen, sedum, clay
// tiles; see tools/textures.mjs) chosen per building style, their colour pulled to the building's palette colour.
//
// Far away the pattern fades to its average so it never shimmers.
import { office, night } from './evening.js';
import * as THREE from 'three/webgpu';
import {
  attribute, uniform, uniformArray, textureLoad, texture, ivec2, int, float, vec2, vec3, vec4, floor, fract, mod, mix,
  smoothstep, step, clamp, max, min, abs, fwidth, positionWorld, normalWorldGeometry, cameraPosition, cameraViewMatrix,
  hash, select, normalize, dot, pow, cross, length, Fn, property, sqrt, If, reflect,
} from 'three/tsl';
import { WALLS, colors, color, familyColor } from './palette.js';
import { tnoise } from './noise.js';
import { skyRadiance, skyUniforms } from './sky.js';
import { STYLE } from './style.js';
import { inkWindow, inkJoint, inkAmount, inkTone } from './ink.js';
import { MAKET, MAKET_OPT, maketUniforms } from './maket.js';
import { glassSky, skyPaint } from './clouds.js';

/** Look A keeps less of a texture's or the weather's variation (maketUniforms.detail); today's look all of it. */
const lessA = x => (MAKET ? x.mul(maketUniforms.detail) : x);
/** Look A pulls colours to their tone family (palette.js). */
const tone = hex => (MAKET ? familyColor(hex, maketUniforms.family.value) : color(hex));

/** Noise in 0..1 at q, its pattern shifted per building (s = building id). */
const n2d = (q, s, ch) => tnoise(q.add(vec2(s.mul(3.71), s.mul(1.37))), ch);
const aaStep = (edge, x) => { const e = float(edge), w = max(fwidth(x).mul(0.7), 1e-4); return smoothstep(e.sub(w), e.add(w), x); };
const band = (x, a, b) => aaStep(a, x).mul(float(1).sub(aaStep(b, x)));
/** Divide by d without blowing up when d is close to 0 (keeps the sign). */
const safeDiv = (a, d) => a.div(select(d.greaterThanEqual(0), max(d, 1e-5), min(d, -1e-5)));

// Window styles, by building style index (see tools/bake.mjs):
//   0 ribbon   1 punched   2 curtain wall   3 panels with slits   4 hall (clerestory)   5 house
// A: bay width (m), window left and right as fractions of the bay, 1 if the glass runs on across bays
// B: sill and head as fractions of the storey, recess depth (m), frame width (m)
const STYLE_A = [[1.35, 0, 1, 1], [2.6, 0.2, 0.8, 0], [1.5, 0, 1, 1], [3.0, 0.41, 0.59, 0], [4.0, 0.03, 0.97, 0], [2.8, 0.3, 0.7, 0]];
const STYLE_B = [[0.3, 0.8, 0.12, 0.05], [0.25, 0.75, 0.22, 0.06], [0.2, 0.995, 0.05, 0.055], [0.2, 0.82, 0.16, 0.04], [0, 0, 0.1, 0.05], [0.3, 0.78, 0.15, 0.06]];

// Autumn profiles 6..10: SAP, black timber auditorium, ECE, Siemens, MSB.
if (STYLE.autumn) {
  STYLE_A.push([1.35,0,1,1], [2.57,0,1,1], [2.05,0,1,1], [2.7,.135,.865,0], [1.45,0,1,1]);
  STYLE_B.push([.025,.965,.1,.047], [.03,.56,.14,.06], [.27,.94,.13,.06], [.13,.83,.25,.057], [.22,.8,.15,.06]);
}

// How much of a surface texture's own colour variation to keep on top of the palette colour (0 = palette colour
// only); some surfaces keep their own colour entirely.
const KEEP = { plaster: 0.7, concrete: 0.95, formed: 0.9, metal: 0.6, brick: 1, pebbles: 0.9, bitumen: 0.8, sedum: 0.9, tiles: 1 };
const OWN_COLOUR = new Set(['brick', 'tiles']);

/** Shared uniforms the look code drives (time of day changes the interior light). */
export const facadeUniforms = {
  interior: uniform(0.11),       // radiance of a lit interior seen from outside, relative to the sunlit facade
  glassF0: uniform(0.09),        // reflectance of coated office glass at normal incidence
  glassMirror: uniform(0.14),    // share of the sky glass mirrors on top of that (the environment light is a pale sky)
};

/**
 * @param {object} set   texture set from loadTextureSet(..., 'facade')
 * @returns {{ color, normal, roughness, metalness, ior, emissive, ao }} nodes for a MeshPhysicalNodeMaterial
 */
export function facadeNodes(infoTex, facScale, set) {
  const aFac = attribute('aFac', 'vec4'), aBid = attribute('aBid', 'float');
  const SA = uniformArray(STYLE_A.map(a => new THREE.Vector4(...a)), 'vec4');
  const SB = uniformArray(STYLE_B.map(a => new THREE.Vector4(...a)), 'vec4');
  const walls = uniformArray(MAKET ? WALLS.map(tone) : colors(WALLS), 'color');
  const frameCol = uniform(tone('#4f565b')), sillCol = uniform(tone('#c9c7c2'));
  const roofList = ['#a29f97', '#5d6b45', '#a9533c', '#8d9196'];
  const roofCols = uniformArray(MAKET ? roofList.map(tone) : colors(roofList), 'color');
  const fu = facadeUniforms;

  // --- surface textures
  const L = name => { const i = set.index(name); if (i < 0) throw new Error(`facade: no ${name} in the texture set`); return i; };
  const tileOf = uniformArray(set.meta.layers.map(l => 1 / l.tile), 'float');
  const meanOf = uniformArray(set.meta.layers.map(l => new THREE.Color(...l.mean)), 'color');
  const keepOf = uniformArray(set.meta.layers.map(l => KEEP[l.name] ?? 1), 'float');
  const ownOf = uniformArray(set.meta.layers.map(l => (OWN_COLOUR.has(l.name) ? 1 : 0)), 'float');
  /** Colour (pulled to `tint` unless the surface keeps its own), normal (tangent space) and ORM of one layer at uv. */
  const surface = (li, uv, tint) => {
    const c = texture(set.color, uv).depth(li).rgb;
    const nxy = texture(set.normal, uv).depth(li).rg.mul(2).sub(1);
    const n = vec3(nxy, sqrt(max(float(1).sub(dot(nxy, nxy)), 0.04)));        // two channels: z from x and y (texarray.js)
    const orm = vec3(texture(set.orm, uv).depth(li).rg, 0);
    const ratio = clamp(c.div(meanOf.element(li)), 0, 2.6);
    const tinted = tint.mul(mix(vec3(1), ratio, lessA(keepOf.element(li))));
    // look A: surfaces with their own colour (brick, tiles) keep it, with less contrast around its mean
    const own = MAKET ? meanOf.element(li).add(c.sub(meanOf.element(li)).mul(maketUniforms.detail.mul(0.5).add(0.5))) : c;
    return { albedo: mix(tinted, own, ownOf.element(li)), n: MAKET ? vec3(n.xy.mul(maketUniforms.detail), n.z) : n, orm };
  };

  // --- per building and per wall data
  const bid = floor(aBid.add(0.5));
  const info = textureLoad(infoTex, ivec2(mod(bid, 256), floor(bid.div(256))));
  const standardH = max(info.g, 2.6), style = floor(info.b.div(16).add(0.01)), roofKind = info.b.sub(style.mul(16)), vari = info.a;
  const packed = floor(aFac.w.add(0.5)), kind = mod(packed, 4), top = floor(packed.div(4)).div(8);
  const u = aFac.x.div(facScale), v = aFac.y.div(facScale), w = max(abs(aFac.z).div(facScale), 0.5);
  const isRoof = kind.lessThan(0.5), hasWindows = kind.greaterThan(0.5).and(kind.lessThan(1.5)), isTrim = kind.greaterThan(2.5);

  // --- wall frame: N out of the wall, T along u, up along v; the view ray in that frame
  const N = normalize(normalWorldGeometry);
  const T = normalize(vec3(N.z, 1e-6, N.x.negate()));
  const V = normalize(positionWorld.sub(cameraPosition));
  const d = vec3(dot(V, T), V.y, min(dot(V, N), -0.02));

  // --- bay and storey cell
  const sA = SA.element(style), sB = SB.element(style);
  const nb = max(1, floor(w.div(sA.x).add(0.5))), bw = w.div(nb);
  const bi = floor(u.div(bw)), cu = u.sub(bi.mul(bw));
  // The signed width identifies elevations rejoined across LoD2 partitions
  // (cityDetails.js). Their ground floors and upper sills follow the photographs.
  const special = aFac.z.lessThan(0), sap = style.equal(6), auditorium = style.equal(7);
  const siemens = style.equal(9), msb = style.equal(10), annex = msb.and(special);
  const raised = sap.or(siemens).or(auditorium).or(annex);
  const first = select(sap, 7.6, select(siemens, 7, select(annex, 5.3, 4.35)));
  const lobby = raised.and(v.lessThan(first));
  const upper = select(sap.and(v.greaterThan(14.2)), 8.8, first);
  const g0 = STYLE.autumn ? select(raised, select(lobby, 0, upper), .15) : float(.15);
  const storeyH = STYLE.autumn ? select(lobby, first, standardH) : standardH;
  const row = floor(v.sub(g0).div(storeyH)), cvS = v.sub(g0).sub(row.mul(storeyH));
  const isHall = style.greaterThan(3.5).and(style.lessThan(4.5));
  const cy = select(isHall, v, cvS);
  const narrow = msb.and(annex.not()).and(row.equal(0));
  const ribbon = STYLE.autumn ? sA.w.greaterThan(.5).and(narrow.not()).or(lobby) : sA.w.greaterThan(.5);
  const left = STYLE.autumn ? select(narrow, .21, sA.y) : sA.y, right = STYLE.autumn ? select(narrow, .79, sA.z) : sA.z;
  const x0 = select(ribbon, float(-1e4), left.mul(bw)), x1 = select(ribbon, float(1e4), right.mul(bw));
  let y0 = select(isHall, top.sub(2.4), sB.x.mul(storeyH)), y1 = select(isHall, top.sub(1.1), sB.y.mul(storeyH));
  let glazed = hasWindows;
  if (STYLE.autumn) {
    y0 = select(lobby, select(annex, 2.82, select(auditorium, .27, 1.16)), select(narrow, 1.12, y0));
    y1 = select(lobby, select(annex, 4.62, select(auditorium, 3.15, select(sap, 5.9, 6.85))), select(narrow, 1.97, y1));
    const entry = u.greaterThan(8.58).and(u.lessThan(20.64));
    const hallGlazing = special.and(lobby.not().or(entry));
    // Siemens south elevation: eleven bays, a wide pier, thirteen bays.
    const pier = bi.equal(0).or(bi.equal(12)).or(bi.equal(26));
    const blind = siemens.and(special).and(lobby.not()).and(pier);
    glazed = hasWindows.and(auditorium.not().or(hallGlazing)).and(blind.not());
  }
  const D = sB.z, fw = sB.w;
  // windows only in whole storeys below the parapet
  const storeyOK = select(isHall, step(3.5, top), step(0, row).mul(step(row.mul(storeyH).add(g0).add(y1), top.sub(0.55))));
  const winMask = band(cu, x0, x1).mul(band(cy, y0, y1)).mul(storeyOK).mul(select(glazed, 1, 0));

  // --- ray against the window box (x0..x1, y0..y1, depth D)
  const tB = D.div(d.z.negate());
  const tX = safeDiv(select(d.x.greaterThanEqual(0), x1.sub(cu), x0.sub(cu)), d.x);
  const tY = safeDiv(select(d.y.greaterThanEqual(0), y1.sub(cy), y0.sub(cy)), d.y);
  const glassHit = tB.lessThanEqual(min(tX, tY));
  const sideHit = glassHit.not().and(tX.lessThan(tY));
  const tHit = min(tB, min(tX, tY));
  const depthFrac = clamp(tHit.mul(d.z.negate()).div(D), 0, 1);        // 0 at the wall face, 1 at the glass
  const pg = vec2(cu, cy).add(d.xy.mul(tB));                             // where the ray meets the glass plane

  // frames and mullions on the glass plane
  const edgeX = min(pg.x.sub(x0), x1.sub(pg.x)), edgeY = min(pg.y.sub(y0), y1.sub(pg.y));
  const mullion = select(ribbon, min(fract(pg.x.div(bw)), float(1).sub(fract(pg.x.div(bw)))).mul(bw), float(1e3));
  const wide = x1.sub(x0).greaterThan(1.6).and(ribbon.not());
  const centre = select(wide, abs(pg.x.sub(x0.add(x1).mul(0.5))), float(1e3));
  const transomY = y0.add(y1.sub(y0).mul(0.74));
  const transom = select(style.lessThan(0.5).or(style.equal(5)).or(style.greaterThan(0.5).and(style.lessThan(1.5))), abs(pg.y.sub(transomY)), float(1e3));
  const frameDist = min(min(edgeX, edgeY), min(mullion.sub(fw.mul(0.5)), min(centre, transom).sub(fw.mul(0.3))));
  const onFrame = float(1).sub(aaStep(fw, frameDist));

  // --- the room behind the glass
  const roomW = select(ribbon, bw.mul(2), bw), roomX0 = select(ribbon, floor(u.div(roomW)).mul(roomW).sub(bi.mul(bw)), float(0));
  const roomDepth = select(isHall, float(18), float(4.6));
  const floorY = select(isHall, float(0.15).sub(v.sub(cy)), float(-0.02));     // hall: the real floor
  const ceilY = select(isHall, top.sub(0.6).sub(v.sub(cy)), storeyH.sub(0.32));
  const rx = pg.x.sub(roomX0), ry = pg.y;
  const tBack = roomDepth.div(d.z.negate());
  const tFloor = select(d.y.lessThan(0), safeDiv(floorY.sub(ry), d.y), float(1e4));
  const tCeil = select(d.y.greaterThanEqual(0), safeDiv(ceilY.sub(ry), d.y), float(1e4));
  const tWall = safeDiv(select(d.x.greaterThanEqual(0), roomW.sub(rx), rx.negate()), d.x);
  const tRoom = min(min(tBack, tWall), min(tFloor, tCeil));
  const hitR = vec3(rx, ry, 0).add(d.mul(tRoom));                           // hit point in room coordinates
  const roomId = bi.add(row.mul(37)).add(bid.mul(7.13)).add(floor(u.div(roomW)).mul(3.1));
  const hA = hash(roomId), hB = hash(roomId.add(11.7)), hC = hash(roomId.add(23.1));
  const lightsOn = step(0.45, hA);
  const ceilLight = band(fract(hitR.x.div(1.25)), 0.2, 0.8).mul(band(fract(hitR.z.negate().div(2.4)), 0.35, 0.65));
  const roomTint = mix(vec3(0.85, 0.82, 0.76), vec3(0.78, 0.84, 0.88), hB);
  const roomCol = select(tRoom.equal(tCeil), mix(vec3(0.42), vec3(3.2, 3.0, 2.6), ceilLight.mul(lightsOn)),
    select(tRoom.equal(tFloor), vec3(0.16, 0.15, 0.14),
      select(tRoom.equal(tBack), roomTint.mul(0.55), roomTint.mul(0.45))));
  const depthDim = mix(1, 0.55, clamp(hitR.z.negate().div(roomDepth), 0, 1));
  const roomLight = mix(0.45, 1.0, lightsOn).mul(mix(0.7, 1.25, hC));
  // blinds from the head down, on about a third of the windows
  const blinds = select(hC.greaterThan(0.62), hC.sub(0.62).div(0.38).mul(0.95), float(0));
  const onBlind = step(y1.sub(blinds.mul(y1.sub(y0))), pg.y);
  const slats = band(fract(pg.y.div(0.085)), 0.08, 1).mul(0.25).add(0.75);
  const interior = mix(roomCol.mul(depthDim).mul(roomLight), vec3(0.62, 0.6, 0.56).mul(slats).mul(mix(0.8, 1.2, hB)), onBlind);
  const cosI = d.z.negate();
  const fresnel = fu.glassF0.add(float(1).sub(fu.glassF0).mul(pow(float(1).sub(cosI), 5)));
  const glassEmit = office(interior, hA, hB).mul(fu.interior).mul(float(1).sub(fresnel)).mul(vec3(0.86, 0.9, 0.92));

  // --- wall surface: which material, base colour, weathering
  //   ribbon: exposed concrete or plaster bands; punched: plaster, some brick; curtain wall: metal spandrels;
  //   panels: concrete; hall: ribbed metal; house: plaster or brick. Concrete walls are fair-faced concrete cast in
  //   formwork ('formed': panel joints and tie holes); the smoother 'concrete' layer is the hand-made models' own.
  const [P, C, M, B] = ['plaster', 'formed', 'metal', 'brick'].map(L);
  const defaultLayer = int(select(style.lessThan(0.5), select(vari.lessThan(0.55), float(C), float(P)),
    select(style.lessThan(1.5), select(vari.lessThan(0.8), float(P), float(B)),
      select(style.lessThan(2.5), float(M),
        select(style.lessThan(3.5), float(C),
          select(style.lessThan(4.5), float(M), select(vari.lessThan(0.6), float(P), float(B))))))));
  const base = walls.element(mod(style.mul(3).add(floor(vari.mul(3))), 8)).toVar();
  const wallLayer = STYLE.autumn ? select(style.greaterThan(5.5), select(style.equal(7).or(style.equal(10)), int(C), int(M)), defaultLayer) : defaultLayer;
  const palette = select(isHall, mix(walls.element(3), walls.element(7), vari), base);
  const wallTint = STYLE.autumn ? select(style.greaterThan(5.5),
    select(auditorium, vec3(.023,.024,.026), select(narrow.or(annex), vec3(.34,.30,.264),
      select(style.equal(8), vec3(.52,.49,.42), vec3(.71,.73,.75)))), palette) : palette;
  // texture on the wall: u along, v up (the texture's top at the top), shifted per building so walls don't line up
  const wallUv = vec2(u.add(hash(bid).mul(7.3)), v.negate()).mul(tileOf.element(wallLayer));
  // roofs: 0 flat (gravel or bitumen), 1 green, 2 pitched (clay tiles), 3 metal; their frame in the roof plane has T
  // across the slope and B up it, so tile rows stay level on pitched roofs
  const hN = N.xz, hl = length(hN);
  const dir = select(hl.greaterThan(0.05), hN.div(max(hl, 1e-4)), vec2(0, 1));
  const Tr = vec3(dir.y, 0, dir.x.negate()), Br = normalize(cross(N, Tr));
  const roofLayer = int(select(roofKind.lessThan(0.5), select(vari.lessThan(0.6), float(L('pebbles')), float(L('bitumen'))),
    select(roofKind.lessThan(1.5), float(L('sedum')), select(roofKind.lessThan(2.5), float(L('tiles')), float(M)))));
  const roofUv = vec2(dot(positionWorld, Tr), dot(positionWorld, Br)).mul(tileOf.element(roofLayer));
  const roofBase = roofCols.element(clamp(roofKind, 0, 3)).mul(mix(0.92, 1.06, vari));
  const wallTex = surface(wallLayer, wallUv, wallTint), roofTex = surface(roofLayer, roofUv, roofBase);
  const resolved = smoothstep(.09,.42,max(fwidth(u),fwidth(v))).oneMinus();
  const weather = lessA(n2d(vec2(u.mul(0.35), v.mul(1.5)), bid, 0).sub(0.6)).mul(0.1).add(1);
  const splash = mix(0.7, 1, smoothstep(0, 0.7, v.add(n2d(vec2(u.mul(2), 0.5), bid, 1).mul(0.25))));        // dirt at the foot
  const streakN = n2d(vec2(u.mul(2.5), v.mul(0.12)), bid.add(5), 2);
  const streaks = float(1).sub(float(1).sub(smoothstep(0, 5, top.sub(v))).mul(smoothstep(0.55, 0.9, streakN)).mul(0.16));
  const corner = mix(0.9, 1, smoothstep(0, 0.35, min(u, w.sub(u))));
  // streaks under each window sill
  const underSill = band(cu, x0.add(0.05), x1.sub(0.05)).mul(smoothstep(0, .9, y0.sub(cy)).oneMinus()).mul(step(cy, y0)).mul(storeyOK)
    .mul(select(glazed, 1, 0)).mul(n2d(vec2(u.mul(6), v.mul(0.5)), bid, 3).mul(0.5).add(0.5));
  const panelJoint = select(style.greaterThan(2.5).and(style.lessThan(3.5)),
    float(1).sub(float(1).sub(band(fract(u.div(1.5)), 0.012, 0.988)).mul(0.1)).sub(float(1).sub(band(fract(cvS.div(storeyH)), 0.01, 0.99)).mul(0.08)), float(1));
  // Fine weather traces converge to their mean before the bay is
  // subpixel. The broad splash and orientation-dependent moss remain.
  const fine = streaks.mul(float(1).sub(underSill.mul(.12))).mul(panelJoint);
  let wallAlbedo = wallTex.albedo.mul(weather).mul(splash).mul(corner).mul(mix(.989,fine,resolved));
  if (STYLE.autumn) {
    const seed = hash(bid.add(738.3)).sub(.5);
    const tone = seed.abs().mul(.06).add(.03).mul(seed.sign());
    const north = smoothstep(.25,.95,N.z.negate());
    const wet = splash.oneMinus().mul(1.7).add(fine.oneMinus().mul(resolved));
    const moss = north.mul(wet).mul(smoothstep(.33,.77,streakN));
    wallAlbedo = wallAlbedo.mul(vec3(1).add(vec3(1,.91,.76).mul(tone))).mul(mix(vec3(1),vec3(.7,.86,.61),moss));
  }
  if (STYLE.autumn) {
    const plinth = smoothstep(.29,.335,v).oneMinus().mul(select(hasWindows,1,0));
    wallAlbedo = mix(wallAlbedo, wallAlbedo.mul(.55).add(vec3(.062,.066,.059)), plinth);
    // Horizontal spruce courses on the auditorium, staggered concrete blockwork on MSB.
    const joint = (q, size, thickness) => {
      const t = abs(fract(q.div(size)).sub(.5)).oneMinus().sub(.5);
      const width = max(fwidth(q).div(size), .002);
      return smoothstep(float(thickness).sub(width),float(thickness).add(width),t)
        .oneMinus().mul(smoothstep(.22,.96,width).oneMinus());
    };
    const mortar = max(joint(v,.2,.031),joint(u.add(floor(v.div(.2)).mul(.2)),.4,.016));
    const board = joint(v,.12,.038);
    const seam = joint(u,1.35,.007);
    const grain = select(annex.or(narrow), mortar.mul(.28), select(auditorium, board.mul(-.61), select(siemens, seam.mul(-.27), 0)));
    wallAlbedo = wallAlbedo.mul(grain.add(1));
  }
  // the wall texture's relief: texture +u along T, texture +v down the wall (see texarray.js for the green channel)
  const up = vec3(0, 1, 0);
  // Staggering the offset per plank lets the wave catch grazing light as the sun moves.
  const wave = u.mul(1.26).add(floor(v.div(.12)).mul(.23)).cos().mul(.19);
  const relief = STYLE.autumn ? select(auditorium, wave, 0) : float(0);
  const nWall = normalize(T.mul(wallTex.n.x.add(relief)).sub(up.mul(wallTex.n.y)).add(N.mul(max(wallTex.n.z, 0.2))));

  // --- combine: wall face, reveal, sill/head, frame, glass
  const N_side = select(d.x.greaterThanEqual(0), T.negate(), T);
  const N_cap = select(d.y.lessThan(0), vec3(0, 1, 0), vec3(0, -1, 0));
  const revealAO = mix(1, 0.62, depthFrac);
  const inGlass = winMask.mul(select(glassHit, 1, 0));
  const inSide = winMask.mul(select(sideHit, 1, 0));
  const inCap = winMask.mul(float(1).sub(select(glassHit, 1, 0)).mul(float(1).sub(select(sideHit, 1, 0))));
  const capIsSill = select(d.y.lessThan(0), 1, 0);

  let albedo = mix(wallAlbedo, wallAlbedo.mul(revealAO), inSide);
  albedo = mix(albedo, mix(wallAlbedo.mul(revealAO), sillCol, capIsSill), inCap);
  const framing = STYLE.autumn ? select(msb, vec3(.73,.71,.67), select(auditorium, vec3(.026), frameCol)) : frameCol;
  const glassAlbedo = mix(vec3(0), framing, onFrame);
  albedo = mix(albedo, glassAlbedo, inGlass);
  // look B: the openings' outlines, the frames and the panel joints as ink lines (ink.js)
  let inkAmt = null;
  if (STYLE.ink) {
    const pu = fwidth(u).max(1e-4), pv = fwidth(v).max(1e-4);
    const ring = inkWindow(cu, cy, x0, x1, y0, y1, max(pu, pv)).mul(storeyOK).mul(select(glazed, 1, 0));
    const joints = select(style.greaterThan(2.5).and(style.lessThan(3.5)), max(inkJoint(u, float(1.5), float(0.02), pu), inkJoint(cvS, storeyH, float(0.02), pv)), float(0));
    inkAmt = inkAmount(max(max(ring, onFrame.mul(inGlass).mul(0.7)), joints)).mul(select(isRoof.or(isTrim), 0, 1));
    albedo = mix(albedo, inkTone(albedo), inkAmt);
  }
  let nW = nWall;
  nW = normalize(mix(nW, N_side, inSide));
  nW = normalize(mix(nW, N_cap, inCap));
  nW = normalize(mix(nW, N, inGlass));
  let rough = mix(wallTex.orm.g, float(0.62), inCap.mul(capIsSill));
  rough = mix(rough, mix(float(0.04), float(0.42), onFrame), inGlass);
  const isMetal = wallLayer.equal(M);
  const metal = mix(select(isMetal, float(0.35), float(0)), mix(float(0), float(0.6), onFrame), inGlass);
  const glassAmt = inGlass.mul(float(1).sub(inkAmt ? max(onFrame, inkAmt) : onFrame));
  // ior 1.5 gives F0 0.04; coated glass is closer to 0.09
  const glassIor = float(1).add(fu.glassF0.sqrt().mul(2)).div(float(1).sub(fu.glassF0.sqrt()));
  let ior = mix(float(1.5), glassIor, glassAmt);
  let emissive = glassEmit.mul(glassAmt);

  // --- far away: the average of the pattern
  const cover = select(isHall, float(0.12), mix(0, 1, x1.min(bw).sub(x0.max(0)).div(bw).mul(y1.sub(y0).div(storeyH)))).mul(storeyOK).mul(select(glazed, 1, 0));
  const far = clamp(max(fwidth(u).div(bw), fwidth(v).div(storeyH)).mul(2.4).sub(0.3), 0, 1);
  const avgAlbedo = mix(wallAlbedo, mix(vec3(0.02), frameCol, 0.25), cover);
  albedo = mix(albedo, avgAlbedo, far);
  nW = normalize(mix(nW, N, far));
  rough = mix(rough, mix(wallTex.orm.g, float(0.2), cover), far);
  ior = mix(ior, mix(float(1.5), glassIor, cover), far);
  emissive = mix(emissive, vec3(0.3, 0.3, 0.29).mul(fu.interior).mul(0.7).add(skyUniforms.horizon.mul(fu.glassMirror).mul(0.7)).mul(1 - night * .84).mul(cover), far);

  // --- roofs
  const xz = positionWorld.xz;
  const roofCol = roofTex.albedo.mul(tnoise(xz.mul(0.15), 0).mul(0.2).add(0.9));
  const nRoof = normalize(Tr.mul(roofTex.n.x).add(Br.mul(roofTex.n.y)).add(N.mul(max(roofTex.n.z, 0.2))));
  albedo = select(isRoof, roofCol, albedo);
  nW = select(isRoof, nRoof, nW);
  rough = select(isRoof, max(roofTex.orm.g, 0.72), rough);
  emissive = select(isRoof, vec3(0), emissive);
  ior = select(isRoof, float(1.5), ior);
  const metalness = select(isTrim, float(0.5), select(isRoof, select(roofKind.greaterThan(2.5), float(0.35), float(0)), metal));
  let ao = select(isRoof, roofTex.orm.r, mix(wallTex.orm.r, float(1), max(inGlass, far)));
  if (STYLE.autumn || MAKET && MAKET_OPT.bakedAO) {
    // Measured visibility changes the ambient component alone. Keep the
    // ground's shadow local even on an unsubdivided 20-metre-high quad.
    const sky = attribute('aSky','float');
    const foot = STYLE.autumn ? select(isRoof.or(isTrim),float(1),mix(.68,1,smoothstep(.02,1.65,v))) : float(1);
    ao = ao.mul(mix(.44,1,sky)).mul(foot);
  }
  // --- parapet copings and inner faces: light metal flashing
  const trimCol = vec3(0.56, 0.58, 0.59).mul(tnoise(xz.mul(0.3), 1).mul(0.12).add(0.94));
  albedo = select(isTrim, trimCol, albedo);
  nW = select(isTrim, N, nW);
  rough = select(isTrim, float(0.45), rough);
  emissive = select(isTrim, vec3(0), emissive);
  ior = select(isTrim, float(1.5), ior);

  // Every output depends on the same window, room and surface work. Built as separate material inputs, the node
  // system emits that work once per input (six times); instead the colour input, which the material builds first,
  // computes everything once and leaves the other results in shader variables. The normal is a separate build in
  // three's node system, so it keeps its own (cheaper: no room, no weathering) graph.
  const outRough = property('float', 'facRough'), outMetal = property('float', 'facMetal'), outIor = property('float', 'facIor');
  const outEmissive = property('vec3', 'facEmissive'), outAo = property('float', 'facAo');
  // the sky in the glass, darker towards and below the horizon where trees and buildings stand; only on glass
  const mirror = glassAmt.mul(float(1).sub(far)).mul(select(isRoof.or(isTrim), 0, 1)).mul(fu.glassMirror).mul(float(1).sub(fresnel));
  const colorOut = Fn(() => {
    outRough.assign(rough);
    outMetal.assign(metalness);
    outIor.assign(ior);
    if (MAKET && MAKET_OPT.glass) {
      // look A: painted glass (no room trace, no sky lookup), and a darker wall foot in the ambient light
      outEmissive.assign(paintedGlassA({ V, N, d, pg, x0, x1, y0, glassAmt, far, cover, isRoof, isTrim, roomId, onBlind, slats }));
      const foot = MAKET_OPT.bakedAO ? mix(float(0.62), float(1), smoothstep(0.1, 1.6, v)) : float(1);
      outAo.assign(mix(float(1), ao, maketUniforms.detail.mul(0.8)).mul(select(isRoof.or(isTrim), float(1), foot)));
      return albedo;
    }
    const sky = vec3(0).toVar();
    If(mirror.greaterThan(0.001), () => {
      const R = reflect(V, N);
      sky.assign(skyRadiance(normalize(vec3(R.x, max(R.y, 0.02), R.z)), float(0)).mul(mix(0.28, 1, smoothstep(-0.12, 0.3, R.y))));
    });
    outEmissive.assign(emissive.mul(float(1).sub(mirror)).add(sky.mul(mirror)));
    outAo.assign(mix(float(1), ao, 0.8));
    return albedo;
  })();
  return {
    color: colorOut,
    normal: normalize(cameraViewMatrix.mul(vec4(nW, 0)).xyz),
    roughness: outRough,
    metalness: outMetal,
    ior: outIor,
    emissive: outEmissive,
    ao: outAo,
  };
}

/** Look A's glass on the LoD2 walls: one flat dark tone per room (brighter where the lights are on), the blinds, and
 *  the painted sky mirrored more at grazing angles, with a glint on some panes. Far, the same averaged over the wall. */
function paintedGlassA({ V, N, d, pg, x0, x1, y0, glassAmt, far, cover, isRoof, isTrim, roomId, onBlind, slats }) {
  const hA = hash(roomId), hB = hash(roomId.add(11.7));
  const flat = mix(vec3(0.026, 0.03, 0.034), vec3(0.07, 0.07, 0.066), step(0.6, hA)).mul(mix(0.8, 1.2, hB));
  const inside = mix(flat, vec3(0.1, 0.098, 0.092).mul(slats), onBlind);
  const sky = glassSky(reflect(V, N));
  const coat = clamp(mix(float(0.3), float(0.85), pow(d.z.add(1).clamp(0, 1), 3)), 0, 0.95);
  const diag = pg.x.sub(x0).add(pg.y.sub(y0).mul(0.75)).div(x1.sub(x0).max(0.5).mul(1.7)).add(hB.mul(3.7));
  const fd = fract(diag), wd = fwidth(diag).max(1e-4);
  const glint = smoothstep(wd.negate().add(0.09), float(0.09), fd).mul(smoothstep(wd.add(0.23), float(0.23), fd)).mul(step(0.5, hA)).mul(clamp(float(0.25).div(wd), 0, 1));
  const near = inside.mul(coat.oneMinus()).add(sky.add(skyPaint.haze.mul(glint).mul(0.5)).mul(coat)).mul(glassAmt);
  const farTone = mix(vec3(0.045, 0.05, 0.055), skyPaint.horizon.mul(0.6), 0.45).mul(cover);
  return select(isRoof.or(isTrim), vec3(0), mix(near, farTone, far));
}
