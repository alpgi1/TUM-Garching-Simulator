// leaves.js: single fallen leaves lying near the player (batch 6), on top of the leaf litter the ground shader draws.
//
// Like the grass (grass.js), one square patch of leaf cards wraps around the camera and everything happens in the
// vertex shader: a card keeps the world position that matches its root modulo the patch, looks up the leaf mask and
// the ground cover there (src/look/grounddetail.js, the same amount the litter uses), and shows only if that amount is
// above its own rank, so cards gather where the litter is thick: against walls and kerbs, under the lime trees. Each
// card is a leaf from the atlas (eight sprites), folded along its midrib, lying a centimetre above the drawn ground.
// In gusts the leaves turn and slide a little and lift their edges.
//
// Autumn uses the same gusts as the canopies and grass. Other looks keep the original drift.
import * as THREE from 'three/webgpu';
import {
  attribute, uniform, vec2, vec3, vec4, float, ivec2, floor, clamp, mix, smoothstep, select, textureLoad, texture,
  positionLocal, positionPrevious, positionWorld, time, deltaTime, sin, cos, normalize, cameraViewMatrix, faceDirection, length,
  max, abs, Fn, If, varyingProperty, cameraProjectionMatrix,
} from 'three/tsl';
import { STYLE } from '../look/style.js';
import { gustAt, windUniforms } from '../look/wind.js';
import { tnoise } from '../look/noise.js';
import { groundAt } from '../look/ground.js';
import { detailFunctions } from '../look/grounddetail.js';

export const leafUniforms = { wind: uniform(1.0) };

/**
 * The local wind: gust strength 0..1 at p (world x, z) and the direction it blows to. Patches of gust drift
 * downwind over the ground.
 */
export const leafWind = (p, at = time) => {
  if(STYLE.autumn) return {dir:windUniforms.dir,g:smoothstep(.03,.48,gustAt(p, at)).mul(windUniforms.strength).mul(leafUniforms.wind)};
  const dir = vec2(0.94, 0.34);
  const g = smoothstep(0.5, 0.82, tnoise(p.mul(0.07).sub(dir.mul(at.mul(0.35))), 1)).mul(leafUniforms.wind);
  return { g, dir };
};

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** A card: 2 x 3 vertices, the middle row on the midrib; aShape = (along 0..1 stalk to tip, across 0..1). */
function cardGeometry() {
  const shape = [0, 0, 1, 0, 0, 0.5, 1, 0.5, 0, 1, 1, 1];
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(shape.length / 2 * 3), 3));
  g.setAttribute('aShape', new THREE.BufferAttribute(new Float32Array(shape), 2));
  g.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5]);
  return g;
}

/**
 * @param {Terrain} terrain             the drawn ground (meshStep set by buildMeshes)
 * @param {THREE.DataTexture} classTex  the ground class raster
 * @param {THREE.DataTexture} maskTex   the detail masks (detailMaskTexture)
 * @param {object} runtime              the detail pack's meta.runtime
 * @param {object} atlas                loadDecalAtlas(): the sprites are its `leaves` tile
 */
export function createLeaves(terrain, classTex, maskTex, runtime, atlas) {
  const R = runtime.leaves, F = detailFunctions(maskTex, runtime);
  const centre = uniform(new THREE.Vector3()), eyeH = uniform(1.7);
  const side = R.side, n = R.cards, r = rng(1015);

  // roots spread evenly (jittered grid), so no two cards lie on top of each other where the litter is thin
  const cells = Math.ceil(Math.sqrt(n)), roots = new Float32Array(n * 2), rands = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    roots[i * 2] = ((i % cells) + r()) * side / cells; roots[i * 2 + 1] = (Math.floor(i / cells) + r()) * side / cells;
    rands.set([r(), r(), r(), r()], i * 4);
  }
  const g = cardGeometry();
  g.setAttribute('aRoot', new THREE.InstancedBufferAttribute(roots, 2));
  g.setAttribute('aRand', new THREE.InstancedBufferAttribute(rands, 4));
  g.instanceCount = n;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);

  // the drawn ground: the terrain grid every meshStep points, each quad split as the meshes split it
  const hTex = new THREE.DataTexture(terrain.h, terrain.nx, terrain.nz, THREE.RedFormat, THREE.FloatType);
  hTex.magFilter = hTex.minFilter = THREE.NearestFilter;
  hTex.generateMipmaps = false;
  hTex.needsUpdate = true;
  const S = terrain.meshStep ?? 2, inv = 1 / (terrain.cell * S), hn = vec2(terrain.nx - 1, terrain.nz - 1);
  const hAt = (i, j) => textureLoad(hTex, ivec2(clamp(vec2(i, j).mul(S), vec2(0), hn))).r;
  const groundY = p => {
    const f = p.sub(vec2(terrain.x0, terrain.z0)).mul(inv), i = floor(f), u = f.sub(i);
    const a = hAt(i.x, i.y), b = hAt(i.x.add(1), i.y), d = hAt(i.x, i.y.add(1)), e = hAt(i.x.add(1), i.y.add(1));
    return select(u.x.add(u.y).lessThan(1), a.mul(u.x.add(u.y).oneMinus()).add(b.mul(u.x)).add(d.mul(u.y)),
      e.mul(u.x.add(u.y).sub(1)).add(b.mul(u.y.oneMinus())).add(d.mul(u.x.oneMinus())));
  };

  const shape = attribute('aShape', 'vec2'), root = attribute('aRoot', 'vec2'), rnd = attribute('aRand', 'vec4');
  const vUv = varyingProperty('vec2', 'vLeafUv'), vTone = varyingProperty('float', 'vLeafTone');
  const rect = atlas.meta.tiles.leaves.uv, { cols, rows } = atlas.meta.sprites;

  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.75, alphaTest: 0.5 });
  const place = Fn(([instant]) => {
    const origin = centre.xz.sub(side / 2), rel = root.sub(origin);
    const p = origin.add(rel.sub(floor(rel.div(side)).mul(side)));
    const d = length(vec2(length(p.sub(centre.xz)), max(eyeH.sub(1.7), 0)));
    const fade = smoothstep(R.near, R.near * 0.7, d);
    const clip = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(p.x, centre.y.sub(eyeH), p.y, 1)));
    const reach = clip.w.mul(1.05).add(0.3);
    const inView = clip.w.greaterThan(-0.3).and(abs(clip.x).lessThan(reach)).and(abs(clip.y).lessThan(reach));
    const pos = vec3(centre.x, -1e4, centre.z).toVar();
    vUv.assign(vec2(0)); vTone.assign(1);
    If(inView.and(fade.greaterThan(rnd.x.mul(0.3))), () => {
      const gc = groundAt(classTex, p), raw = F.maskAt(p);
      const cover = F.leafLevel(F.leafAmount(gc, raw.x, p));
      // shows when the litter here is thick enough for its rank; shrinks in at the edge of reach
      const size = clamp(cover.mul(0.85).sub(rnd.x).div(0.08), 0, 1).mul(clamp(fade.sub(rnd.x.mul(0.3)).div(0.15), 0, 1));
      If(size.greaterThan(0.001), () => {
        const { g, dir } = leafWind(p, instant);
        const len = mix(R.size[0], R.size[1], rnd.y).mul(size).div(0.74);       // the sprite's leaf fills 74 % of its cell
        const flutter = sin(instant.mul(rnd.z.mul(4).add(7)).add(rnd.w.mul(40)));
        const yaw = rnd.w.mul(6.2832).add(g.mul(flutter).mul(0.35));
        const ax = vec2(cos(yaw), sin(yaw).negate()), ay = vec2(sin(yaw), cos(yaw));
        // a slide downwind and back in gusts, never further than `skitter`
        const slide = dir.mul(g.mul(R.skitter).mul(sin(instant.mul(1.3).add(rnd.z.mul(20))).mul(0.5).add(0.5)));
        const fold = rnd.z.sub(0.5).mul(0.5).add(g.mul(0.25)), across = shape.y.sub(0.5);
        const xz = p.add(slide).add(ax.mul(shape.x.sub(0.54).mul(len))).add(ay.mul(across.mul(len)));
        const y = groundY(xz).add(R.lift).add(abs(across).mul(2).mul(fold).mul(len).mul(0.35)).add(g.mul(flutter.abs()).mul(0.01).mul(shape.x));
        pos.assign(vec3(xz.x, y, xz.y));
        const k = floor(rnd.y.mul(cols * rows).mul(0.999)), cx = k.mod(cols), cy = floor(k.div(cols));
        vUv.assign(vec2(rect[0], rect[1]).add(vec2(cx.add(shape.x), cy.add(shape.y)).mul(vec2(rect[2] / cols, rect[3] / rows))));
        vTone.assign(rnd.z.mul(0.3).add(0.8));
      });
    });
    return pos;
  });
  m.setupPosition = function (builder) {
    // Evaluate the folded card at both times for the velocity buffer. Wrap
    // both roots around today's patch to avoid long streaks at its boundary.
    if (builder.needsPreviousData()) positionPrevious.assign(place(time.sub(deltaTime.min(0.1))));
    positionLocal.assign(place(time));
    return positionLocal;
  };
  const col = texture(atlas.color, vUv);
  m.colorNode = vec4(col.rgb.mul(vTone).mul(tnoise(positionWorld.xz.mul(0.5), 2).mul(0.25).add(0.88)), col.a);
  // lit mostly as the ground is, so a carpet of cards does not sparkle; a little of the fold shows
  m.normalNode = normalize(cameraViewMatrix.mul(vec4(normalize(vec3(0, 1, 0).add(vec3(0, 0, 0.15).mul(faceDirection))), 0)).xyz);

  const mesh = new THREE.Mesh(g, m);
  mesh.name = 'leaves';
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.userData.cards = n;
  mesh.update = camera => {
    centre.value.copy(camera.position);
    eyeH.value = Math.max(0, camera.position.y - terrain.heightAt(camera.position.x, camera.position.z));
  };
  return mesh;
}
