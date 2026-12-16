// grass.js: blades of grass on lawns, meadows and pitches around the camera.
//
// Each layer is a square patch of blades that wraps around the camera: a blade sits at the one world position within
// the square that matches its own root modulo the square's side, so as the camera walks, blades leaving one edge come
// back at the other and any given spot of lawn always shows the same blades. Everything happens in the vertex shader:
// the blade finds its ground class in the class raster (with the same wobble the ground shader uses for its edges, so
// grass stops where the drawn lawn stops), its height from the terrain grid, and sways in a slow gusting wind.
// Two layers: a dense one up to 8 m and a sparser, slightly wider-bladed one out to 17 m; each fades into the other
// and the outer one fades into the lawn texture, by shrinking blades rather than popping them.
import * as THREE from 'three/webgpu';
import {
  attribute, uniform, vec2, vec3, float, ivec2, floor, clamp, mix, smoothstep, select, textureLoad, positionLocal,
  positionPrevious, positionWorld, time, sin, cos, normalize, cameraViewMatrix, faceDirection, vec4, length, max, abs,
  Fn, If, varyingProperty, cameraProjectionMatrix,
} from 'three/tsl';
import { tnoise } from '../look/noise.js';
import { GROUND, familyColor } from '../look/palette.js';
// look A (?look=maket): blades take the ground's own colour at their root and its light, and sway in the shared wind
import { MAKET, maket, maketUniforms } from '../look/maket.js';
import { greenVariation } from '../look/variation.js';
import { STYLE, graphics } from '../look/style.js';
import { gustAt, windUniforms } from '../look/wind.js';
import { groundAt } from '../look/ground.js';
import { inkTag, INK } from '../look/ink.js';

const CLASS = name => GROUND.findIndex(g => g[0] === name);
// where grass grows: [class, blade height factor, density (0..1), clumping (0 even .. 1 in tufts), blade colour]
const GROWS = [
  ['lawn', 1, 1, 0, '#86a94f'], ['pitch', 0.65, 1, 0, '#6f9c47'], ['meadow', 2.2, 1, 0.2, '#97ab5c'],
  ['wood', 1.5, 0.45, 0.85, '#5f7a3c'], ['scrub', 1.8, 0.6, 0.7, '#62793f'],
].map(([name, h, dens, clump, hex]) => ({ cls: CLASS(name), h, dens, clump,
  col: MAKET ? familyColor(GROUND[CLASS(name)][1], maketUniforms.groundFamily.value) : new THREE.Color(hex) }));

const LAYERS = [
  { side: 16, density: 160, in0: 0, in1: 0, out0: 5.5, out1: 8, width: 1 },
  { side: 34, density: 36, in0: 5.5, in1: 8, out0: 12, out1: 17, width: 1.6 },
];

export const grassUniforms = { wind: uniform(1.0), height: uniform(1.0) };

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** One blade: two edges in two steps and a tip (5 vertices, 3 triangles); aShape = (side -1..1, height 0..1). */
function bladeGeometry() {
  const shape = [-1, 0, 1, 0, -1, 0.5, 1, 0.5, 0, 1];
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(shape.length / 2 * 3), 3));
  g.setAttribute('aShape', new THREE.BufferAttribute(new Float32Array(shape), 2));
  g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
  return g;
}

/**
 * @param {Terrain} terrain             heights (world y) on a regular grid
 * @param {THREE.DataTexture} classTex  the ground class raster, userData { x0, z0, res, nx, nz }
 * @param {object} [o]
 * @param {Function} [o.wear]           batch 6: (cover, p) -> { h, dens } factors on worn ground (grounddetail.js)
 */
export function createGrass(terrain, classTex, { wear = null } = {}) {
  const group = new THREE.Group();
  group.name = 'grass';
  const centre = uniform(new THREE.Vector3()), eyeH = uniform(1.7);   // the camera, and its height above the ground

  // the terrain grid as a texture (read with textureLoad, so no filtering is needed)
  const hTex = new THREE.DataTexture(terrain.h, terrain.nx, terrain.nz, THREE.RedFormat, THREE.FloatType);
  hTex.magFilter = hTex.minFilter = THREE.NearestFilter;
  hTex.generateMipmaps = false;
  hTex.needsUpdate = true;
  // the ground mesh samples every second grid point, so the blades follow that coarser surface
  const STEP = 2, inv = 1 / (terrain.cell * STEP), hn = vec2(terrain.nx - 1, terrain.nz - 1);
  const hAt = (i, j) => textureLoad(hTex, ivec2(clamp(vec2(i, j).mul(STEP), vec2(0), hn))).r;
  const groundY = p => {
    const f = p.sub(vec2(terrain.x0, terrain.z0)).mul(inv), i = floor(f), u = f.sub(i);
    const a = mix(hAt(i.x, i.y), hAt(i.x.add(1), i.y), u.x), b = mix(hAt(i.x, i.y.add(1)), hAt(i.x.add(1), i.y.add(1)), u.x);
    return mix(a, b, u.y);
  };
  /** How grass grows here: { h (height factor, 0 where none grows), dens (share of blades kept), col (colour) }. */
  const growth = p => {
    const cover = groundAt(classTex, p), { c } = cover;
    const tuft = tnoise(p.mul(0.35), 2);
    let h = float(0), dens = float(0), col = vec3(0);
    for (const g of GROWS) {
      const here = c.equal(g.cls);
      h = select(here, float(g.h), h);
      dens = select(here, float(g.dens).mul(mix(float(1), smoothstep(0.35, 0.65, tuft).mul(1.6), g.clump)), dens);
      col = select(here, vec3(g.col.r, g.col.g, g.col.b), col);
    }
    // batch 6: trodden grass is shorter and sparser (desire lines, lawn edges, in front of benches)
    if (wear) { const w = wear(cover, p); h = h.mul(w.h); dens = dens.mul(w.dens); }
    if(STYLE.autumn){
      // Neighbouring ground labels distinguish a kerb, a sheltered wall and an
      // ordinary lawn boundary. Only blades on the grass side can grow here.
      const wall = cover.c2.equal(CLASS('building'));
      const kerb = ['asphalt', 'parking', 'paving', 'path', 'sett', 'slab', 'redpaver', 'greypaver']
        .reduce((a, k) => a.or(cover.c2.equal(CLASS(k))), wall);
      const clumps = smoothstep(.44, .7, tuft);
      const damp = select(wall, float(1.55), select(kerb, float(1), float(.52)));
      const edge = smoothstep(.02, .44, cover.s).oneMinus().mul(clumps).mul(damp);
      dens = dens.mul(edge.mul(.35).add(1));
      h=h.mul(edge.mul(1.46).add(1));
      col=col.mul(vec3(1.22,.91,.66)).mul(mix(vec3(1),vec3(1.61,1.14,.91),edge));
    }
    return { h, dens, col };
  };

  const shape = attribute('aShape', 'vec2'), root = attribute('aRoot', 'vec2'), rnd = attribute('aRand', 'vec4');
  const vCol = varyingProperty('vec3', 'vGrassCol');

  for (const L of LAYERS) {
    // blades in order of their one-metre cell: neighbours in the instance list are neighbours on the ground, so the
    // shader's early exit (below) is taken or skipped by whole groups of vertices together
    const density = Math.round(L.density * graphics.density), n = L.side * L.side * density, r = rng(n);
    const roots = new Float32Array(n * 2), rands = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const cell = Math.floor(i / density);
      roots[i * 2] = cell % L.side + r(); roots[i * 2 + 1] = Math.floor(cell / L.side) + r();
      rands.set([r(), r(), r(), r()], i * 4);
    }
    const g = bladeGeometry();
    g.setAttribute('aRoot', new THREE.InstancedBufferAttribute(roots, 2));
    g.setAttribute('aRand', new THREE.InstancedBufferAttribute(rands, 4));
    g.instanceCount = n;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);

    const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.8 });
    inkTag(m, INK.grass);                  // look B: no ink lines on or from grass blades (src/look/ink.js)

    /** World position of this vertex; blades out of sight or out of reach skip the ground lookups and collapse. */
    const place = Fn(() => {
      const origin = centre.xz.sub(L.side / 2), rel = root.sub(origin);
      const p = origin.add(rel.sub(floor(rel.div(L.side)).mul(L.side)));
      // distance, counting how far the eye is above standing height (grass fades away as the camera climbs)
      const d = length(vec2(length(p.sub(centre.xz)), max(eyeH.sub(1.7), 0)));
      const fadeIn = L.in1 > 0 ? smoothstep(L.in0, L.in1, d) : float(1);
      const fade = fadeIn.mul(smoothstep(L.out1, L.out0, d));
      // in view: the root (on ground level below the eye) inside the camera's frustum, with a margin for the blade
      const clip = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(p.x, centre.y.sub(eyeH), p.y, 1)));
      const reach = clip.w.mul(1.08).add(0.4);
      const inView = clip.w.greaterThan(-0.3).and(abs(clip.x).lessThan(reach)).and(abs(clip.y).lessThan(reach));
      const pos = vec3(centre.x, -1e4, centre.z).toVar();
      vCol.assign(vec3(0));
      If(inView.and(fade.mul(1.12).greaterThan(rnd.w.mul(0.8))), () => {
        const { col, xyz } = blade(p, fade);
        pos.assign(xyz);
        vCol.assign(col);
      });
      return pos;
    });
    const blade = (p, fade) => {
      const grow = growth(p);
      const keep = fade.mul(grow.dens);
      const size = clamp(keep.sub(rnd.w.mul(0.8)).div(0.2), 0, 1);
      const h = mix(0.06, 0.15, rnd.x).mul(grow.h).mul(tnoise(p.mul(0.11), 3).mul(0.6).add(0.7)).mul(size).mul(grassUniforms.height);
      const yaw = rnd.y.mul(6.2832), side = vec2(cos(yaw), sin(yaw)), fwd = vec2(sin(yaw).negate(), cos(yaw));
      const t = shape.y, t2 = t.mul(t);
      const w = float(0.012 * L.width).mul(t.mul(-0.8).add(1));
      const lean = rnd.z.sub(0.5).mul(0.9);
      const gust = MAKET || STYLE.autumn ? gustAt(p).mul(windUniforms.strength) : tnoise(p.mul(0.05).add(time.mul(vec2(0.21, 0.13))), 1).sub(0.45).mul(1.1)
        .add(sin(time.mul(2.1).add(p.x.mul(0.9)).add(p.y.mul(0.6))).mul(0.07));
      const sway = (MAKET || STYLE.autumn ? windUniforms.dir : vec2(0.8, 0.6)).mul(gust.mul(grassUniforms.wind)).add(fwd.mul(lean)).mul(h.mul(t2));
      const xz = p.add(side.mul(shape.x.mul(w))).add(sway);
      const y = groundY(p).add(t.mul(h).mul(float(1).sub(lean.abs().mul(0.3)))).sub(0.015);
      return { xyz: vec3(xz.x, y, xz.y), col: MAKET ? greenVariation(grow.col, p) : grow.col };
    };
    m.setupPosition = function (builder) {
      positionLocal.assign(place());
      if (builder.needsPreviousData()) positionPrevious.assign(positionLocal);
      return positionLocal;
    };

    // facing: the blade's own normal, mostly turned upwards (so a lawn of blades shades like a lawn), its sideways part
    // mirrored on the back face so blades never go dark from behind
    const yawF = rnd.y.mul(6.2832), fwdF = vec3(sin(yawF).negate(), 0, cos(yawF));
    // (look A: nearly straight up, as the ground below is lit, so the lawn and its blades share one tone)
    const nW = normalize(fwdF.mul(faceDirection.mul(MAKET ? 0.12 : 0.35)).add(vec3(0, 1, 0)));
    m.normalNode = normalize(cameraViewMatrix.mul(vec4(nW, 0)).xyz);

    const t = shape.y, P = positionWorld.xz;
    // the ground's own colour for this class: dark at the root, the ground's colour along the blade, lighter tips
    const base = vCol;
    const root0 = base.mul(0.55), mid = base.mul(0.95), tip = base.mul(vec3(1.18, 1.14, 1.02));
    const dry = vec3(0.3, 0.27, 0.11);
    let col = mix(root0, mid, smoothstep(0, 0.55, t));
    col = mix(col, tip, smoothstep(0.5, 1, t).mul(rnd.x.mul(0.6).add(0.4)));
    col = mix(col, dry.mul(t.mul(0.6).add(0.4)), smoothstep(0.55, 0.9, tnoise(P.mul(0.06), 2)).mul(rnd.z).mul(0.55));
    m.colorNode = col.mul(rnd.w.mul(0.35).add(0.82)).mul(tnoise(P.mul(0.035), 3).mul(0.3).add(0.85));
    m.aoNode = mix(float(0.7), float(1), smoothstep(0, 0.7, t));
    if (MAKET) {
      // the ground's colour (already varied at the root) from a slightly darker root to a lighter tip
      m.colorNode = mix(base.mul(0.82), base.mul(vec3(1.1, 1.08, 1.0)), smoothstep(0.1, 1, t)).mul(rnd.w.mul(0.12).add(0.94));
      m.aoNode = mix(float(0.85), float(1), smoothstep(0, 0.6, t));
      maket(m, { rim: 0 });
    }

    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.name = `grass-${L.side}`;
    group.add(mesh);
  }

  group.userData.blades = group.children.reduce((s, m) => s + m.geometry.instanceCount, 0);
  group.update = camera => {
    centre.value.copy(camera.position);
    eyeH.value = Math.max(0, camera.position.y - terrain.heightAt(camera.position.x, camera.position.z));
  };
  return group;
}
