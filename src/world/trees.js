import { paintedTexture } from '../data/stream.js';
// trees.js: the campus trees, grown at bake time with EZ-Tree (see tools/bake/treemodels.mjs) and drawn in three
// levels of detail:
//
//   LOD 0  (near)    the full tree: textured bark, every leaf card
//   LOD 1  (middle)  fewer branch segments, fewer and larger leaves
//   LOD 2  (far)     two crossed cards with pictures of the tree, rendered from LOD 1 when the page loads
//
// Every tree point (Bavarian Einzelbäume, plus OSM trees) picks an archetype from its kind and height, a rotation, a
// slight stretch and a tint from a hash of its index, so the same tree always looks the same. Leaves shade with
// normals pointing out of the crown (soft volume instead of flat cards), let sunlight through from behind, and move
// in the wind.
import * as THREE from 'three/webgpu';
import {
  texture, uniform, attribute, positionLocal, positionPrevious, normalLocal, normalViewGeometry, vec3, sin, cos, dot, pow,
  max, mix, time, hash, normalize, positionWorld, positionView, cameraPosition, smoothstep, select, uv, vec2, float, round, normalMap,
} from 'three/tsl';
import { skyUniforms } from '../look/sky.js';
import { inkTag, INK } from '../look/ink.js';
// look A (?look=maket): flatter leaf colour, crowns shading as a few soft tufts, the shared wind (src/look/maket.js)
import { MAKET, maket, maketUniforms } from '../look/maket.js';
import { STYLE } from '../look/style.js';
import { windUniforms, gustAt } from '../look/wind.js';
import { familyColor } from '../look/palette.js';

const LOD_NEAR = 40, LOD_MID = 120;          // metres
const _pv = new THREE.Matrix4(), _frustum = new THREE.Frustum(), _s = new THREE.Sphere(), _v = new THREE.Vector3();

export const treeUniforms = {
  wind: uniform(1.0),                         // 0 calm .. 2 gusty
  translucency: uniform(0.55),
};

// ---------------------------------------------------------------- geometry from the pack

/**
 * Branches, with bark coordinates measured on the tree. EZ-Tree stretches one texture around every ring, whatever its
 * size, and runs one mirrored repeat along every section, which drew the bark as long streaks. Here uv is
 * (distance around, distance along the branch) in tree units (height = 1), and aBarkR the radius at the branch's
 * foot; the bark material scales them by the tree's real size and the bark's real size (see barkMaterial).
 */
function branchGeometry(arrays, key, q) {
  const g = new THREE.BufferGeometry();
  const pos = Float32Array.from(arrays[`${key}.bPos`], v => v / q.pos), raw = arrays[`${key}.bUv`], index = arrays[`${key}.bIdx`];
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(arrays[`${key}.bNrm`], 3, true));
  const { uv, foot } = barkCoords(pos, Float32Array.from(raw, v => v / q.uv), index);
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('aBarkR', new THREE.BufferAttribute(foot, 1));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  return g;
}

/**
 * EZ-Tree writes each branch as rings of vertices, u running 0..1 round a ring (its first vertex again at u = 1), the
 * rings of one branch one after another, joined by triangles. From that: each ring's centre and radius, which rings
 * belong to one branch, and so the distance along it.
 */
function barkCoords(pos, uv0, index) {
  const n = pos.length / 3, ringOf = new Int32Array(n), starts = [0];
  for (let i = 0; i < n; i++) { ringOf[i] = starts.length - 1; if (uv0[i * 2] > 0.999 && i + 1 < n) starts.push(i + 1); }
  const rings = starts.length, cx = new Float32Array(rings), cy = new Float32Array(rings), cz = new Float32Array(rings), rad = new Float32Array(rings);
  for (let r = 0; r < rings; r++) {
    const a = starts[r], b = (r + 1 < rings ? starts[r + 1] : n) - 1;          // the last vertex repeats the first
    let x = 0, y = 0, z = 0;
    for (let i = a; i < b; i++) { x += pos[i * 3]; y += pos[i * 3 + 1]; z += pos[i * 3 + 2]; }
    const k = Math.max(1, b - a); cx[r] = x / k; cy[r] = y / k; cz[r] = z / k;
    let d = 0;
    for (let i = a; i < b; i++) d += Math.hypot(pos[i * 3] - cx[r], pos[i * 3 + 1] - cy[r], pos[i * 3 + 2] - cz[r]);
    rad[r] = d / k;
  }
  const joined = new Uint8Array(rings);                                         // ring r and r + 1 share triangles
  for (let t = 0; t < index.length; t += 3) {
    const a = ringOf[index[t]], b = ringOf[index[t + 1]], c = ringOf[index[t + 2]], lo = Math.min(a, b, c);
    if (Math.max(a, b, c) === lo + 1) joined[lo] = 1;
  }
  const along = new Float32Array(rings), footR = new Float32Array(rings);
  for (let r = 0; r < rings; r++) {
    if (r > 0 && joined[r - 1]) {
      along[r] = along[r - 1] + Math.hypot(cx[r] - cx[r - 1], cy[r] - cy[r - 1], cz[r] - cz[r - 1]);
      footR[r] = footR[r - 1];
    } else { along[r] = ((r * 0.6180339) % 1) * 0.37; footR[r] = Math.max(rad[r], 1e-4); }   // each branch starts elsewhere
  }
  const uv = new Float32Array(n * 2), foot = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const r = ringOf[i];
    uv[i * 2] = uv0[i * 2] * Math.PI * 2 * footR[r];
    uv[i * 2 + 1] = along[r];
    foot[i] = footR[r];
  }
  return { uv, foot };
}

/** Leaves come as quad corners in EZ-Tree's order; rebuild uvs, indices, crown normals and how far out each sits. */
function leafGeometry(arrays, key, q, crown) {
  const src = arrays[`${key}.lPos`], n = src.length / 3, quads = n / 4;
  const pos = Float32Array.from(src, v => v / q.pos);
  const uv = new Float32Array(n * 2), nrm = new Float32Array(n * 3), reach = new Float32Array(n);
  const idx = new (n > 65535 ? Uint32Array : Uint16Array)(quads * 6);
  const [cx, cy, cz, r] = crown;
  const tufts = MAKET ? crownTufts(pos, quads, crown) : null;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), card = new THREE.Vector3(), out = new THREE.Vector3();
  for (let k = 0; k < quads; k++) {
    const i = k * 4;
    uv.set([0, 1, 0, 0, 1, 0, 1, 1], i * 2);
    idx.set([i, i + 1, i + 2, i, i + 2, i + 3], k * 6);
    a.fromArray(pos, i * 3); b.fromArray(pos, (i + 1) * 3); c.fromArray(pos, (i + 2) * 3);
    card.subVectors(b, a).cross(c.clone().sub(b)).normalize();
    for (let j = 0; j < 4; j++) {
      const p = (i + j) * 3;
      out.set(pos[p] - cx, (pos[p + 1] - cy) * 1.3 + 0.25 * r, pos[p + 2] - cz);
      const d = out.length();
      out.normalize();
      // mostly the crown's outward normal; a little of the card's own, facing the same side
      const s = Math.sign(card.dot(out)) || 1;
      const m = tufts ? tuftNormal(tufts, pos, p, out, k) : out.clone().multiplyScalar(0.85).addScaledVector(card, 0.15 * s).normalize();
      nrm.set([m.x, m.y, m.z], p);
      reach[i + j] = Math.min(1, d / (r * 1.1));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('aReach', new THREE.BufferAttribute(reach, 1));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

// ---------------------------------------------------------------- look A: tufts

/**
 * Look A: the leaf cards of a crown grouped into a few tufts (k-means on the card centres, seeded on a ring around the
 * crown), so each tuft shades as one soft blob, the way a painter blocks in a tree. With the ink (look B) the whole
 * crown is one blob. Returns { centres (x, y, z per tuft), of (tuft per card), radius }.
 */
function crownTufts(pos, quads, crown) {
  const [cx, cy, cz, r] = crown;
  const K = STYLE.ink ? 1 : Math.max(3, Math.min(8, Math.round(quads / 60)));
  const ctr = new Float32Array(quads * 3);
  for (let k = 0; k < quads; k++) {
    for (let j = 0; j < 4; j++) for (let a = 0; a < 3; a++) ctr[k * 3 + a] += pos[(k * 4 + j) * 3 + a] / 4;
  }
  const cen = new Float32Array(K * 3), of = new Uint8Array(quads);
  for (let t = 0; t < K; t++) {
    const ang = (t / K) * Math.PI * 2, up = K > 1 ? (t % 2 ? 0.35 : -0.15) : 0, rr = K > 1 ? r * 0.55 : 0;
    cen.set([cx + Math.cos(ang) * rr, cy + up * r, cz + Math.sin(ang) * rr], t * 3);
  }
  const sum = new Float64Array(K * 4);
  for (let it = 0; it < 8; it++) {
    sum.fill(0);
    for (let k = 0; k < quads; k++) {
      let best = 0, bd = Infinity;
      for (let t = 0; t < K; t++) {
        const dx = ctr[k * 3] - cen[t * 3], dy = ctr[k * 3 + 1] - cen[t * 3 + 1], dz = ctr[k * 3 + 2] - cen[t * 3 + 2];
        const d = dx * dx + dy * dy + dz * dz;
        if (d < bd) { bd = d; best = t; }
      }
      of[k] = best;
      sum[best * 4] += ctr[k * 3]; sum[best * 4 + 1] += ctr[k * 3 + 1]; sum[best * 4 + 2] += ctr[k * 3 + 2]; sum[best * 4 + 3]++;
    }
    for (let t = 0; t < K; t++) if (sum[t * 4 + 3] > 0) cen.set([sum[t * 4] / sum[t * 4 + 3], sum[t * 4 + 1] / sum[t * 4 + 3], sum[t * 4 + 2] / sum[t * 4 + 3]], t * 3);
  }
  return { centres: cen, of, radius: r };
}

const _t = new THREE.Vector3();
/** A leaf corner's normal in look A: out of its tuft, leaning out of the whole crown. */
function tuftNormal(tufts, pos, p, crownOut, quad) {
  const t = tufts.of[quad];
  _t.set(pos[p] - tufts.centres[t * 3], pos[p + 1] - tufts.centres[t * 3 + 1], pos[p + 2] - tufts.centres[t * 3 + 2]);
  _t.y = _t.y * 1.2 + 0.15 * tufts.radius;
  return _t.normalize().multiplyScalar(STYLE.ink ? 0 : 0.6).addScaledVector(crownOut, STYLE.ink ? 1 : 0.55).normalize().clone();
}

/** The alpha-weighted mean colour of a leaf picture (sRGB, 0..1), for look A's flatter crowns. */
function leafMean(tex) {
  const img = tex.image, n = 32;
  const cv = Object.assign(document.createElement('canvas'), { width: n, height: n }), ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, n, n);
  const d = ctx.getImageData(0, 0, n, n).data;
  let r = 0, g = 0, b = 0, w = 0;
  for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; r += d[i] * a; g += d[i + 1] * a; b += d[i + 2] * a; w += a; }
  return w > 0 ? new THREE.Color().setRGB(r / w / 255, g / w / 255, b / w / 255, THREE.SRGBColorSpace) : new THREE.Color(0.3, 0.4, 0.2);
}

/** Look A's leaf colour: the picture's own colour, its contrast reduced around its mean, in the green family. */
function leafColourA(texRgb, mean, tintHex) {
  const flat = familyColor('#' + mean.clone().multiply(new THREE.Color(tintHex)).getHexString(THREE.SRGBColorSpace), maketUniforms.family.value);
  const m = vec3(mean.r, mean.g, mean.b), f = vec3(flat.r, flat.g, flat.b);
  // the picture relative to its mean, times the family colour: a lighter or darker leaf keeps that, its hue goes
  return f.mul(mix(vec3(1), texRgb.div(max(m, vec3(0.02))), maketUniforms.detail.mul(STYLE.ink ? 0.3 : 0.7)));
}

/** Two crossed cards, 1 high and 2 * width wide, with crown normals at the corners. aView picks the picture. */
function billboardGeometry(width, crown) {
  const [cx, cy, cz] = crown;
  const pos = [], nrm = [], uv = [], view = [], idx = [];
  for (let v = 0; v < 2; v++) {
    const base = pos.length / 3;
    for (const [s, t] of [[-1, 1], [-1, 0], [1, 0], [1, 1]]) {
      const x = v ? 0 : s * width, z = v ? s * width : 0, y = t;   // matches the pictures in renderImpostors
      pos.push(x, y, z);
      const n = new THREE.Vector3(x - cx, (y - cy) * 1.2 + 0.2, z - cz).normalize();
      nrm.push(n.x, n.y, n.z);
      uv.push((s + 1) / 2, t);
      view.push(v);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aView', new THREE.Float32BufferAttribute(view, 1));
  g.setIndex(idx);
  return g;
}

// ---------------------------------------------------------------- materials

async function loadTex(loader, url, srgb) {
  const t = await paintedTexture(loader, url);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// Per-tree data, two vec4s per instance: iA = (x, y, z, height), iB = (rotation, crown width scale, warm/cool, light).
// The trees are plain meshes with instanced geometry rather than InstancedMesh: InstancedMesh keeps a copy of last
// frame's matrices for motion vectors, which goes wrong when instance slots are reshuffled after culling, and our
// trees never move anyway (wind aside), so their motion is the camera's alone.
const iA = attribute('iA', 'vec4'), iB = attribute('iB', 'vec4');

/** A material's vertex setup that places, scales and turns the tree; wind (in tree units) is added before scaling. */
function placeTree(material, wind = null) {
  material.setupPosition = function (builder) {
    const c = cos(iB.x), s = sin(iB.x);
    const scale = vec3(iA.w.mul(iB.y), iA.w, iA.w.mul(iB.y));
    const turn = v => vec3(v.x.mul(c).add(v.z.mul(s)), v.y, v.z.mul(c).sub(v.x.mul(s)));
    if (builder.needsPreviousData()) positionPrevious.assign(turn(positionPrevious.mul(scale)).add(iA.xyz));
    normalLocal.assign(normalize(turn(normalLocal.div(scale))));
    const local = wind ? positionLocal.add(wind()) : positionLocal;
    positionLocal.assign(turn(local.mul(scale)).add(iA.xyz));
    return positionLocal;
  };
  return material;
}

const tint = () => vec3(iB.z.add(1), 1, iB.z.oneMinus()).mul(iB.w.add(1));

/** Wind: a slow sway of the whole crown plus a quick flutter of the outer leaves (in tree units: height = 1). */
function windOffset(reach) {
  const phase = hash(iA.x.mul(0.37).add(iA.z.mul(1.13))).mul(6.283);
  const p = positionLocal;
  const w = treeUniforms.wind.div(iA.w.mul(0.08).add(0.4));        // tall trees bend less, relative to their size
  const sway = sin(time.mul(0.9).add(phase)).mul(0.5).add(sin(time.mul(1.7).add(phase.mul(1.3))).mul(0.25));
  const flutter = sin(time.mul(6.0).add(dot(p, vec3(17, 23, 11)))).mul(0.5).add(sin(time.mul(9.1).add(dot(p, vec3(-21, 13, 29)))).mul(0.5));
  const r2 = reach.mul(reach);
  if (MAKET || STYLE.autumn) {
    // look A: the shared wind (src/look/wind.js); the crown leans downwind with the same gusts as the grass
    const c = cos(iB.x), s = sin(iB.x), d = windUniforms.dir;
    const down = vec3(d.x.mul(c).sub(d.y.mul(s)), 0, d.x.mul(s).add(d.y.mul(c)));         // the wind in the tree's frame
    const gust = gustAt(iA.xz).add(0.5).mul(windUniforms.strength);
    const lean = down.mul(gust.mul(0.022).add(sway.mul(0.008))).mul(r2);
    return lean.add(vec3(flutter.mul(0.004), flutter.mul(0.003), flutter.mul(0.004)).mul(reach).mul(gust.add(0.4))).mul(w);
  }
  return vec3(sway.mul(0.02).mul(r2).add(flutter.mul(0.004).mul(reach)), flutter.mul(0.003).mul(reach), sway.mul(0.014).mul(r2)).mul(w);
}

/**
 * Bark at its real size: one repeat of the texture covers `tile` metres along the branch, and a whole number of
 * repeats goes round it (at least one), counted from the radius at the branch's foot, so the seam closes.
 */
function barkMaterial(tex, color, tile) {
  const m = new THREE.MeshStandardNodeMaterial({ color: new THREE.Color(color), roughness: 1, map: tex.color });
  const h = iA.w, r0 = attribute('aBarkR', 'float'), around = r0.mul(Math.PI * 2).mul(h).mul(iB.y);
  const q = vec2(uv().x.div(r0.mul(Math.PI * 2)).mul(max(round(around.div(tile)), 1)), uv().y.mul(h).div(tile));
  const orm = texture(tex.orm, q);
  m.colorNode = texture(tex.color, q).rgb.mul(m.color);
  // look A: the bark's contrast reduced around its mean (the smallest mip level)
  if (MAKET) m.colorNode = mix(texture(tex.color, vec2(0.5)).level(12).rgb, texture(tex.color, q).rgb, maketUniforms.detail.mul(0.8).add(0.2)).mul(m.color);
  m.roughnessNode = orm.g;
  m.aoNode = orm.r;
  m.normalNode = normalMap(texture(tex.normal, q), vec2(2));
  return placeTree(m);
}

/**
 * Crown normal, turned to the viewer's side when it faces away. Leaf cards carry the crown's normal on both sides; seen
 * from the far side (a crown against the sun) the view is behind the normal, and the specular term then turns the
 * leaves white. Mirroring the normal across the view plane keeps its sideways part, so lit and shaded sides of the crown
 * stay where they are, while the side seen against the sun gets the shade it should (and the translucency below).
 */
function crownNormal() {
  const n = normalViewGeometry, v = normalize(positionView.negate()), d = dot(n, v);
  return select(d.lessThan(0), normalize(n.sub(v.mul(d.mul(2)))), n);
}

function leafMaterial(map, color, alphaTest, mean = null) {
  const m = new THREE.MeshStandardNodeMaterial({ map, color: new THREE.Color(color), side: THREE.DoubleSide, alphaTest, roughness: 0.9 });
  inkTag(m, INK.foliage);                  // look B: crowns get only their outline (src/look/ink.js)
  const reach = attribute('aReach', 'float');
  m.normalNode = crownNormal();                      // crown normals, the same on both sides of a card
  placeTree(m, () => windOffset(reach));
  // inner leaves get less light; sunlight shines through leaves seen against the sun
  const tex = texture(map);
  const inner = mix(0.55, 1, smoothstep(0.15, 0.9, reach));
  m.colorNode = tex.rgb.mul(m.color).mul(inner).mul(tint());
  m.opacityNode = tex.a;
  const V = normalize(positionWorld.sub(cameraPosition));
  const back = pow(max(dot(V, normalize(skyUniforms.sunDir)), 0), 4);
  m.emissiveNode = tex.rgb.mul(m.color).mul(skyUniforms.sunColor).mul(back).mul(treeUniforms.translucency).mul(reach).mul(0.6);
  if (MAKET && mean) {
    const leafA = leafColourA(tex.rgb, mean, color);
    m.colorNode = leafA.mul(mix(0.72, 1, smoothstep(0.15, 0.9, reach))).mul(tint());
    m.emissiveNode = leafA.mul(skyUniforms.sunColor).mul(back).mul(treeUniforms.translucency).mul(reach).mul(0.45);
    maket(m, { foliage: true, rim: 0.7 });
  }
  return m;
}

// ---------------------------------------------------------------- impostors

/** Render each archetype's LOD 1 from the front and the side into two small textures (albedo and alpha). */
function renderImpostors(renderer, archetypes, size = 256) {
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, 0, -10, 10);
  const prevTarget = renderer.getRenderTarget();
  const prevClear = renderer.getClearColor(new THREE.Color()), prevAlpha = renderer.getClearAlpha();
  renderer.setClearColor(0x000000, 0);
  for (const a of archetypes) {
    const group = new THREE.Group();
    const bark = new THREE.MeshBasicNodeMaterial({ map: a.barkMat.map, color: a.barkMat.color });
    const leaf = new THREE.MeshBasicNodeMaterial({ map: a.leafMat.map, color: a.leafMat.color, alphaTest: a.leafMat.alphaTest, side: THREE.DoubleSide });
    if (MAKET && a.leafMean) leaf.colorNode = leafColourA(texture(a.leafMat.map).rgb, a.leafMean, a.leafMat.userData.tint);
    group.add(new THREE.Mesh(a.geo[1].branches, bark), new THREE.Mesh(a.geo[1].leaves, leaf));
    scene.add(group);
    const w = a.lods[1].width * 1.02;
    Object.assign(cam, { left: -w, right: w, top: 1.01, bottom: -0.01 });
    cam.updateProjectionMatrix();
    a.impostor = [0, 1].map(v => {
      const rt = new THREE.RenderTarget(size, size, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
      group.rotation.y = v ? Math.PI / 2 : 0;
      renderer.setRenderTarget(rt);
      renderer.clear();
      renderer.render(scene, cam);
      return rt.texture;
    });
    scene.remove(group);
    bark.dispose(); leaf.dispose();
  }
  renderer.setRenderTarget(prevTarget);
  renderer.setClearColor(prevClear, prevAlpha);
}

function impostorMaterial(texA, texB) {
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, alphaTest: 0.5, roughness: 0.9 });
  inkTag(m, INK.foliage);                  // look B (src/look/ink.js)
  const view = attribute('aView', 'float');
  const c = mix(texture(texA), texture(texB), view);
  m.colorNode = c.rgb.mul(tint());
  m.opacityNode = c.a;
  m.normalNode = crownNormal();
  placeTree(m);
  const V = normalize(positionWorld.sub(cameraPosition));
  const back = pow(max(dot(V, normalize(skyUniforms.sunDir)), 0), 4);
  m.emissiveNode = c.rgb.mul(skyUniforms.sunColor).mul(back).mul(treeUniforms.translucency).mul(0.35);
  return maket(m, { foliage: true, rim: 0.7 });
}

// ---------------------------------------------------------------- the forest

/** Pick an archetype for a tree from its kind (0 broadleaf, 1 conifer), height and a hash. */
function pickArchetype(ids, kind, h, r) {
  if (kind === 2) return ids.indexOf('column');
  if (kind === 1) return ids.indexOf(h < 16 ? 'pine-m' : 'pine-l');
  if (h < 5.5) return ids.indexOf('bush');
  if (h < 13) return ids.indexOf(r < 0.5 ? 'oak-m' : 'ash-m');
  return ids.indexOf(r < 0.45 ? 'oak-l' : r < 0.92 ? 'ash-l' : 'aspen-l');
}

export class Forest {
  /**
   * @param {object} models   treemodels pack ({ meta, arrays })
   * @param {object} points   trees pack ({ arrays: { xyz, h, kind } })
   */
  static async create(renderer, models, points, assetBase = './assets/') {
    const loader = new THREE.TextureLoader(), m = models.meta;
    const bark = {}, leaf = {};
    const barkSet = await (await fetch(`${assetBase}textures/bark.json`)).json(), barkTiles = Object.fromEntries(barkSet.layers.map(l => [l.name, l.tile]));
    await Promise.all([
      ...[...new Set(m.archetypes.map(a => a.lods[0].bark))].map(async b => {
        const [color, normal, orm] = await Promise.all(['color', 'normal', 'orm'].map(k =>
          loadTex(loader, `${assetBase}textures/bark/${b}_${k}.jpg`, k === 'color')));
        bark[b] = { color, normal, orm, tile: barkTiles[b] ?? 1 };
      }),
      ...m.textures.leaves.map(async l => { leaf[l] = await loadTex(loader, `${assetBase}trees/leaf_${l}.png`, true); }),
    ]);
    const forest = new Forest(renderer, models, points, bark, leaf);
    forest.#impostors();
    return forest;
  }

  constructor(renderer, models, points, bark, leaf) {
    const q = models.meta.quant, means = {};
    this.group = new THREE.Group();
    this.group.name = 'trees';
    this.archetypes = models.meta.archetypes.map(a => {
      const l0 = a.lods[0];
      const levels = models.arrays[a.id + '.0.bPos'] ? [0, 1] : [1, 1];
      const geo = levels.map(lod => ({
        branches: branchGeometry(models.arrays, `${a.id}.${lod}`, q),
        leaves: leafGeometry(models.arrays, `${a.id}.${lod}`, q, a.lods[lod].crown),
      }));
      const mean = MAKET ? (means[l0.leaf] ??= leafMean(leaf[l0.leaf])) : null;
      const fall = STYLE.autumn && a.kind === 0 && a.id !== 'bush';
      const amber = a.id.includes('oak') ? new THREE.Color(2.36, 0.91, 0.53) : new THREE.Color(1.75, 1.08, 0.61);
      const tint = fall ? new THREE.Color(l0.leafTint).multiply(amber) : l0.leafTint;
      const leafMat = leafMaterial(leaf[l0.leaf], tint, l0.alphaTest, mean);
      leafMat.userData.tint = l0.leafTint;
      return { ...a, geo, leafMean: mean, barkMat: barkMaterial(bark[l0.bark], l0.barkTint, bark[l0.bark].tile), leafMat };
    });
    this.renderer = renderer;
    this.points = points;
    this.ids = this.archetypes.map(a => a.id);
    this.#place();
    this.lastView = new Float32Array(16);
    this.dirty = true;
  }

  // The compact first view shares LOD 1 branch data at both distances.
  // Keep the instancing buffers and replace the close meshes together.
  refine(models) {
    const q = models.meta.quant;
    for (const a of this.archetypes) {
      const key = a.id + '.0';
      const branches = branchGeometry(models.arrays, key, q);
      const leaves = leafGeometry(models.arrays, key, q, a.lods[0].crown);
      for (const mesh of a.meshes[0]) {
        this.group.remove(mesh);
        mesh.geometry.dispose();
      }
      a.geo[0] = { branches, leaves };
      a.meshes[0] = [this.#mesh(a, 0, branches, a.barkMat), this.#mesh(a, 0, leaves, a.leafMat)];
    }
    this.dirty = true;
  }

  #impostors() {
    renderImpostors(this.renderer, this.archetypes);
    for (const a of this.archetypes) {
      const g = billboardGeometry(a.lods[1].width, a.lods[1].crown);
      a.meshes[2] = [this.#mesh(a, 2, g, impostorMaterial(...a.impostor))];
    }
  }

  /** One instanced mesh of an archetype at one level, sharing that level's instance buffers. */
  #mesh(a, lod, base, material) {
    a.inst[lod] ??= [
      new THREE.InstancedBufferAttribute(new Float32Array(a.count * 4), 4),
      new THREE.InstancedBufferAttribute(new Float32Array(a.count * 4), 4),
    ];
    const g = new THREE.InstancedBufferGeometry();
    for (const [k, v] of Object.entries(base.attributes)) g.setAttribute(k, v);
    g.setIndex(base.index);
    g.setAttribute('iA', a.inst[lod][0]);
    g.setAttribute('iB', a.inst[lod][1]);
    g.instanceCount = 0;
    g.boundingSphere = new THREE.Sphere();
    const m = new THREE.Mesh(g, material);
    m.castShadow = true;
    m.receiveShadow = true;
    m.visible = false;
    m.name = `tree_${a.id}_lod${lod}`;
    this.group.add(m);
    return m;
  }

  #place() {
    const { xyz, h, kind } = this.points.arrays, n = h.length;
    this.arch = new Uint8Array(n);
    this.inst = new Float32Array(n * 8);
    const rnd = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
    for (const a of this.archetypes) { a.count = 0; a.inst = []; }
    for (let i = 0; i < n; i++) {
      const ai = pickArchetype(this.ids, kind[i], h[i], rnd(i, 1));
      const a = this.archetypes[ai];
      this.arch[i] = ai; a.count++;
      // real height; crown width from the archetype, pulled towards a typical share of the height
      const crownW = a.lods[0].width * 2, want = [0.62, 0.42, 0.3][a.kind] * (0.85 + 0.3 * rnd(i, 2));
      const wScale = THREE.MathUtils.clamp(want / crownW, 0.6, 1.15);
      // mid October: some broadleaf crowns are starting to turn
      const warm = a.kind === 0 && rnd(i, 6) < 0.15 ? 0.12 + 0.2 * rnd(i, 4) : 0.08 * (rnd(i, 4) - 0.5);
      this.inst.set([xyz[i * 3], xyz[i * 3 + 1] - 0.1, xyz[i * 3 + 2], h[i],
        rnd(i, 3) * Math.PI * 2, wScale, warm, 0.16 * (rnd(i, 5) - 0.5)], i * 8);
    }
    for (const a of this.archetypes) {
      a.meshes = [0, 1].map(lod => [this.#mesh(a, lod, a.geo[lod].branches, a.barkMat), this.#mesh(a, lod, a.geo[lod].leaves, a.leafMat)]);
    }
  }

  /** Trunks for collision: calls add(x, y, z, radius, height) for every tree. The radius is the model's, at knee height. */
  eachTrunk(add) {
    const unit = this.archetypes.map(a => {
      const p = a.geo[0].branches.attributes.position, r = [];
      for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.02 && p.getY(i) < 0.09) r.push(Math.hypot(p.getX(i), p.getZ(i)));
      r.sort((x, y) => x - y);
      return r[r.length >> 1] || 0.015;
    });
    const t = this.inst;
    for (let i = 0; i < this.arch.length; i++) {
      const k = i * 8, h = t[k + 3], r = unit[this.arch[i]] * h * t[k + 5];
      add(t[k], t[k + 1], t[k + 2], Math.min(Math.max(r, 0.06), 0.6), h);
    }
  }

  /**
   * Sort the trees into the three levels and drop those that can't be seen: a tree is kept if its crown, or the
   * shadow it throws on the ground, is inside the view. Instanced meshes draw every instance in every pass (main,
   * depth pre-pass and each shadow cascade), so this is what keeps the forest cheap. Runs when the view changes.
   */
  update(camera) {
    camera.updateMatrixWorld();
    const e = camera.matrixWorld.elements, l = this.lastView;
    let same = true;
    for (let k = 0; k < 16; k++) if (Math.abs(e[k] - l[k]) > 1e-4) { same = false; break; }
    if (same && !this.dirty) return;
    l.set(e);
    this.dirty = false;
    _pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _frustum.setFromProjectionMatrix(_pv, camera.coordinateSystem);

    // shadow direction on the ground and its length per metre of tree height
    const sd = skyUniforms.sunDir.value, horiz = Math.hypot(sd.x, sd.z) || 1e-6;
    const sx = -sd.x / horiz, sz = -sd.z / horiz, shadowK = Math.min(4, horiz / Math.max(sd.y, 0.05));

    const cp = camera.position, { xyz, h } = this.points.arrays, n = this.arch.length;
    const counts = this.archetypes.map(() => [0, 0, 0]);
    const bounds = this.archetypes.map(() => [0, 1, 2].map(() => new THREE.Box3()));
    const near2 = LOD_NEAR * LOD_NEAR, mid2 = LOD_MID * LOD_MID;
    for (let i = 0; i < n; i++) {
      const x = xyz[i * 3], y = xyz[i * 3 + 1], z = xyz[i * 3 + 2], th = h[i];
      // crown
      _s.center.set(x, y + th * 0.55, z); _s.radius = th * 0.6;
      if (!_frustum.intersectsSphere(_s)) {
        // the shadow, as one sphere around its middle
        const half = th * shadowK * 0.5;
        _s.center.set(x + sx * half, y, z + sz * half); _s.radius = half + th * 0.6;
        if (!_frustum.intersectsSphere(_s)) continue;
      }
      const dx = x - cp.x, dz = z - cp.z, d2 = dx * dx + dz * dz;
      const lod = d2 < near2 ? 0 : d2 < mid2 ? 1 : 2;
      const ai = this.arch[i], [bufA, bufB] = this.archetypes[ai].inst[lod];
      const k = counts[ai][lod]++;
      bufA.array.set(this.inst.subarray(i * 8, i * 8 + 4), k * 4);
      bufB.array.set(this.inst.subarray(i * 8 + 4, i * 8 + 8), k * 4);
      bounds[ai][lod].expandByPoint(_v.set(x, y, z));
    }
    this.archetypes.forEach((a, ai) => a.meshes.forEach((meshes, lod) => {
      const cnt = counts[ai][lod], box = bounds[ai][lod];
      if (cnt) box.max.y += 45;                                // room for the tallest crowns
      for (const m of meshes) {
        m.geometry.instanceCount = cnt;
        m.visible = cnt > 0;
        if (cnt) box.getBoundingSphere(m.geometry.boundingSphere).radius += 25;
      }
      if (cnt) for (const buf of a.inst[lod]) {
        buf.clearUpdateRanges(); buf.addUpdateRange(0, cnt * 4); buf.needsUpdate = true;
      }
    }));
    this.stats = counts;
  }
}

