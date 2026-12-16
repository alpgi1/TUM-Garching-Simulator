import { delivery } from '../data/stream.js';
// decals.js: the small things on the ground (batch 6): manhole covers, gully grates and slot drains, cracks open and
// sealed, asphalt patches, chewing gum, oil and tyre marks. Placed in the bake (tools/bake/detail.mjs, rules in
// tools/sites/ground-detail.mjs), drawn from one atlas (tools/decals.mjs) as a single mesh with one material.
//
// Every decal is a rectangle of quads, at most a metre across, whose corners sit on the drawn ground (Terrain.surfaceAt)
// a centimetre and a half up, so it follows the terrain without floating or sinking. The material blends over the
// ground (no depth writes, a polygon offset), takes the tile's colour, coverage, roughness and normal, and is drawn in
// the scene pass only (the pre-pass skips transparent objects, so the ground's own AO stays underneath). Small marks
// fade out beyond about 45-90 m, covers and patches beyond about 140-260 m; past that a decal's vertices collapse onto
// its centre, so far decals cost no pixels.
//
// decalGeometry() is the shared builder: besides rectangles on the ground it takes flat rectangles in any plane
// (walls, sign glyphs), for later use.
import * as THREE from 'three/webgpu';
import {
  attribute, texture, vec2, vec3, vec4, fract, smoothstep, length, cameraPosition, normalize, cameraViewMatrix, select,
  dFdx, dFdy, sqrt, max, dot, cross, positionGeometry, normalGeometry, uniform,
} from 'three/tsl';

export const decalUniforms = { opacity: uniform(1.0) };     // all decals' opacity (0 hides them)

async function image(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return createImageBitmap(await res.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
}
function atlasTexture(bitmap, srgb) {
  const t = new THREE.Texture(bitmap);
  t.flipY = false;                                           // rows top first: v runs down the picture, as in decals.json
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/** The atlas (assets/textures/decals.json and decals/*.png): { meta, color, normal, litter }. */
export async function loadDecalAtlas(base, onBytes = () => {}) {
  const meta = await (await fetch(`${base}decals.json`)).json();
  async function layer(file, srgb) {
    const url = base + file, preview = delivery?.preview(url);
    if (!preview) return atlasTexture(await image(url), srgb);
    const thumb = await image(preview.path);
    const ready = await createImageBitmap(thumb, { resizeWidth: preview.w, resizeHeight: preview.h });
    thumb.close();
    const texture = atlasTexture(ready, srgb);
    delivery.defer(async () => {
      texture.image = await image(url);
      texture.needsUpdate = true;
      ready.close();
    });
    return texture;
  }
  const [color, normal, litter] = await Promise.all([
    layer('decals/atlas_color.png', true), layer('decals/atlas_normal.png', false), layer(meta.litter.file, true),
  ]);
  const [c, n, l] = [color.image, normal.image, litter.image];
  litter.wrapS = litter.wrapT = THREE.RepeatWrapping;
  onBytes(4 * (c.width * c.height + n.width * n.height + l.width * l.height));
  return { meta, color, normal, litter };
}

/**
 * Collects decal rectangles into one geometry.
 *   ground(x, z, a, L, W, rect, o)       a rectangle on the ground centred at x, z whose u axis is (cos a, -sin a) in
 *                                        x, z; L, W its length along u and width along v in metres (negative mirrors
 *                                        the picture); rect the atlas rectangle [u0, v0, du, dv] (v down the picture);
 *                                        o: { alpha, rep (repeats along u), far (true: stays in view far away), lift,
 *                                        step (largest quad side) }
 *   plane(centre, U, V, L, W, rect, o)   a flat rectangle in any plane: U and V unit THREE.Vector3 along the picture's
 *                                        u (right) and v (down); it faces V x U
 *   build()                              the BufferGeometry
 */
export function decalGeometry(surfaceAt) {
  const pos = [], nrm = [], tan = [], st = [], rects = [], info = [], idx = [];
  let count = 0;
  /** nu x nv quads; at(s, t) gives a vertex for s, t in -0.5..0.5; T, B the picture's right and up in world, N its normal */
  const grid = (nu, nv, at, normalAt, T, B, rect, { alpha = 1, rep = 1, far = false }, cx, cz, flipU, flipV) => {
    const k = pos.length / 3, w = Math.sign(dot3(cross3(normalAt(0, 0), T), B)) || 1;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const fu = i / nu, fv = j / nv;
      pos.push(...at(fu - 0.5, fv - 0.5)); nrm.push(...normalAt(fu - 0.5, fv - 0.5)); tan.push(...T, w);
      st.push((flipU ? 1 - fu : fu) * rep, flipV ? 1 - fv : fv);
      rects.push(...rect); info.push(cx, cz, alpha, far ? 1 : 0);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = k + j * (nu + 1) + i, b = a + 1, d = a + nu + 1, e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
    count++;
  };
  const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return {
    get count() { return count; },
    ground(x, z, a, L, W, rect, o = {}) {
      const lift = o.lift ?? 0.015, step = o.step ?? 1, ux = Math.cos(a), uz = -Math.sin(a), vx = Math.sin(a), vz = Math.cos(a);
      const l = Math.abs(L), w = Math.abs(W), nu = Math.max(1, Math.ceil(l / step)), nv = Math.max(1, Math.ceil(w / step));
      const su = L < 0 ? -1 : 1, sv = W < 0 ? -1 : 1;
      const xz = (s, t) => [x + ux * l * s + vx * w * t, z + uz * l * s + vz * w * t];
      const at = (s, t) => { const [px, pz] = xz(s, t); return [px, surfaceAt(px, pz) + lift, pz]; };
      const normalAt = (s, t) => {
        const [px, pz] = xz(s, t), e = 0.5, gx = surfaceAt(px + e, pz) - surfaceAt(px - e, pz), gz = surfaceAt(px, pz + e) - surfaceAt(px, pz - e);
        const n = [-gx, 2 * e, -gz], L2 = Math.hypot(...n);
        return n.map(c => c / L2);
      };
      // the picture's right is +u (mirrored: -u); its up is -v (mirrored: +v)
      grid(nu, nv, at, normalAt, [ux * su, 0, uz * su], [-vx * sv, 0, -vz * sv], rect, o, x, z, L < 0, W < 0);
    },
    plane(centre, U, V, L, W, rect, o = {}) {
      const nu = Math.max(1, Math.ceil(Math.abs(L) / (o.step ?? 1))), nv = Math.max(1, Math.ceil(Math.abs(W) / (o.step ?? 1)));
      const c = centre.toArray(), u = U.toArray(), v = V.toArray(), n = cross3(v, u), nl = Math.hypot(...n);
      const at = (s, t) => [0, 1, 2].map(k => c[k] + u[k] * Math.abs(L) * s + v[k] * Math.abs(W) * t);
      const su = L < 0 ? -1 : 1, sv = W < 0 ? -1 : 1;
      grid(nu, nv, at, () => n.map(q => q / nl), u.map(q => q * su), v.map(q => -q * sv), rect, o, c[0], c[2], L < 0, W < 0);
    },
    build() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
      g.setAttribute('aTan', new THREE.Float32BufferAttribute(tan, 4));
      g.setAttribute('aSt', new THREE.Float32BufferAttribute(st, 2));
      g.setAttribute('aRect', new THREE.Float32BufferAttribute(rects, 4));
      g.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 4));
      g.setIndex(pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
      g.computeBoundingSphere();
      return g;
    },
  };
}

/** The decal material, one for the whole atlas. fade: { small: [full, gone], large: [full, gone] } in metres. */
export function decalMaterial(atlas, fade) {
  const m = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const sT = attribute('aSt', 'vec2'), rect = attribute('aRect', 'vec4'), info = attribute('aInfo', 'vec4'), tan = attribute('aTan', 'vec4');
  const fadeAt = y => {
    const d = length(vec3(info.x, y, info.y).sub(cameraPosition));
    return select(info.w.greaterThan(0.5), smoothstep(fade.large[1], fade.large[0], d), smoothstep(fade.small[1], fade.small[0], d));
  };
  // far decals collapse onto their centre line: no area, no pixels
  m.positionNode = select(fadeAt(positionGeometry.y).greaterThan(0), positionGeometry, vec3(info.x, positionGeometry.y, info.y));

  // the picture repeats along u (slot drains, sealed cracks); derivatives from the unwrapped coordinates, so the seam
  // between repeats does not drop to the smallest mip level
  const raw = rect.xy.add(sT.mul(rect.zw)), uv = rect.xy.add(vec2(fract(sT.x.mul(0.99999)), sT.y).mul(rect.zw));
  const dx = dFdx(raw), dy = dFdy(raw);
  const col = texture(atlas.color, uv).grad(dx, dy), nr = texture(atlas.normal, uv).grad(dx, dy);
  m.colorNode = vec4(col.rgb, col.a.mul(info.z).mul(fadeAt(positionGeometry.y)).mul(decalUniforms.opacity));
  m.roughnessNode = nr.b;
  // the tile's normal (OpenGL: x along the picture's right, y up it) in world space, then in view space
  const n = normalGeometry, t = tan.xyz, b = cross(n, t).mul(tan.w), xy = nr.rg.mul(2).sub(1);
  const nW = normalize(t.mul(xy.x).add(b.mul(xy.y)).add(n.mul(sqrt(max(dot(xy, xy).oneMinus(), 0.02)))));
  m.normalNode = normalize(cameraViewMatrix.mul(vec4(nW, 0)).xyz);
  return m;
}

/**
 * The baked decals as one mesh. pack: the detail pack (tools/bake/detail.mjs); atlas: loadDecalAtlas().
 * Returns the mesh, with userData { decals, triangles }.
 */
export function createDecals(pack, atlas, terrain) {
  const D = pack.arrays.decals, tiles = pack.meta.tiles, runtime = pack.meta.runtime, geo = decalGeometry((x, z) => terrain.surfaceAt(x, z));
  const rects = tiles.map(n => atlas.meta.tiles[n]?.uv);
  for (let i = 0; i < D.length; i += 9) {
    const [x, z, a, L, W, ti, alpha, rep, far] = D.subarray(i, i + 9);
    if (!rects[ti]) continue;
    geo.ground(x, z, a, L, W, rects[ti], { alpha, rep, far: far > 0.5 });
  }
  const g = geo.build(), mesh = new THREE.Mesh(g, decalMaterial(atlas, runtime.fade));
  mesh.name = 'decals';
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.frustumCulled = false;                                // spread over the whole campus; far ones collapse instead
  mesh.renderOrder = 1;                                      // after the road paint
  mesh.userData = { decals: geo.count, triangles: g.index.count / 3 };
  return mesh;
}
