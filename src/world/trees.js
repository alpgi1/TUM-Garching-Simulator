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
  max, mix, time, hash, normalize, positionWorld, positionView, cameraPosition, smoothstep, select,
} from 'three/tsl';
import { skyUniforms } from '../look/sky.js';

const LOD_NEAR = 40, LOD_MID = 120;          // metres
const _pv = new THREE.Matrix4(), _frustum = new THREE.Frustum(), _s = new THREE.Sphere(), _v = new THREE.Vector3();

export const treeUniforms = {
  wind: uniform(1.0),                         // 0 calm .. 2 gusty
  translucency: uniform(0.55),
};

// ---------------------------------------------------------------- geometry from the pack

function branchGeometry(arrays, key, q, barkScale) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(arrays[`${key}.bPos`], v => v / q.pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(arrays[`${key}.bNrm`], 3, true));
  const uv = Float32Array.from(arrays[`${key}.bUv`], v => v / q.uv);
  for (let i = 0; i < uv.length; i += 2) { uv[i] *= barkScale[0]; uv[i + 1] /= barkScale[1]; }   // EZ-Tree's texture repeat
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(arrays[`${key}.bIdx`], 1));
  return g;
}

/** Leaves come as quad corners in EZ-Tree's order; rebuild uvs, indices, crown normals and how far out each sits. */
function leafGeometry(arrays, key, q, crown) {
  const src = arrays[`${key}.lPos`], n = src.length / 3, quads = n / 4;
  const pos = Float32Array.from(src, v => v / q.pos);
  const uv = new Float32Array(n * 2), nrm = new Float32Array(n * 3), reach = new Float32Array(n);
  const idx = new (n > 65535 ? Uint32Array : Uint16Array)(quads * 6);
  const [cx, cy, cz, r] = crown;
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
      const m = out.clone().multiplyScalar(0.85).addScaledVector(card, 0.15 * s).normalize();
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
  const t = await loader.loadAsync(url);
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
  return vec3(sway.mul(0.02).mul(r2).add(flutter.mul(0.004).mul(reach)), flutter.mul(0.003).mul(reach), sway.mul(0.014).mul(r2)).mul(w);
}

function barkMaterial(tex, color) {
  const m = new THREE.MeshStandardNodeMaterial({
    color: new THREE.Color(color), roughness: 1, map: tex.color, normalMap: tex.normal, roughnessMap: tex.orm, aoMap: tex.orm,
  });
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

function leafMaterial(map, color, alphaTest) {
  const m = new THREE.MeshStandardNodeMaterial({ map, color: new THREE.Color(color), side: THREE.DoubleSide, alphaTest, roughness: 0.9 });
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
  const view = attribute('aView', 'float');
  const c = mix(texture(texA), texture(texB), view);
  m.colorNode = c.rgb.mul(tint());
  m.opacityNode = c.a;
  m.normalNode = crownNormal();
  placeTree(m);
  const V = normalize(positionWorld.sub(cameraPosition));
  const back = pow(max(dot(V, normalize(skyUniforms.sunDir)), 0), 4);
  m.emissiveNode = c.rgb.mul(skyUniforms.sunColor).mul(back).mul(treeUniforms.translucency).mul(0.35);
  return m;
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
    await Promise.all([
      ...[...new Set(m.archetypes.map(a => a.lods[0].bark))].map(async b => {
        const [color, normal, orm] = await Promise.all(['color', 'normal', 'orm'].map(k =>
          loadTex(loader, `${assetBase}textures/bark/${b}_${k}.jpg`, k === 'color')));
        bark[b] = { color, normal, orm };
      }),
      ...m.textures.leaves.map(async l => { leaf[l] = await loadTex(loader, `${assetBase}trees/leaf_${l}.png`, true); }),
    ]);
    const forest = new Forest(renderer, models, points, bark, leaf);
    forest.#impostors();
    return forest;
  }

  constructor(renderer, models, points, bark, leaf) {
    const q = models.meta.quant;
    this.group = new THREE.Group();
    this.group.name = 'trees';
    this.archetypes = models.meta.archetypes.map(a => {
      const l0 = a.lods[0];
      const geo = [0, 1].map(lod => ({
        branches: branchGeometry(models.arrays, `${a.id}.${lod}`, q, a.lods[lod].barkScale),
        leaves: leafGeometry(models.arrays, `${a.id}.${lod}`, q, a.lods[lod].crown),
      }));
      return { ...a, geo, barkMat: barkMaterial(bark[l0.bark], l0.barkTint), leafMat: leafMaterial(leaf[l0.leaf], l0.leafTint, l0.alphaTest) };
    });
    this.renderer = renderer;
    this.points = points;
    this.ids = this.archetypes.map(a => a.id);
    this.#place();
    this.lastView = new Float32Array(16);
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

