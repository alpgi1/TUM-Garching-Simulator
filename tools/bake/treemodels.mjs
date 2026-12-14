// treemodels.mjs: tree archetypes generated with EZ-Tree (MIT, Daniel Greenheck) at bake time.
//
// Each archetype is grown from an EZ-Tree preset twice: LOD 0 as the preset gives it, LOD 1 with fewer segments and
// fewer, larger leaves for the middle distance. Both are normalised to a height of 1 with the trunk base at the
// origin, so an instance only needs the real tree height as its scale. The browser draws the far distance as crossed
// billboards rendered from LOD 1 at load time.
//
// Leaves are stored as quad corners only. The browser rebuilds the rest, including a "crown" normal pointing out from
// the crown's centre (meta.crown), which the leaf shader blends in so a crown shades like a soft volume.
import { copyFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const stub = () => ({ addEventListener() {}, removeEventListener() {}, setAttribute() {}, style: {} });
globalThis.document ??= { createElementNS: stub, createElement: stub }; // EZ-Tree builds textures on import; skip them

export const ARCHETYPES = [
  // id, EZ-Tree preset, kind (0 broadleaf, 1 conifer), bark (a layer of the CC0 'bark' texture set, see
  // tools/textures.mjs), optional leaf tint (sRGB) in place of the preset's
  { id: 'oak-m', preset: 'Oak Medium', kind: 0, bark: 'brown' },
  { id: 'oak-l', preset: 'Oak Large', kind: 0, bark: 'brown' },
  { id: 'ash-m', preset: 'Ash Medium', kind: 0, bark: 'brown' },
  { id: 'ash-l', preset: 'Ash Large', kind: 0, bark: 'brown' },
  { id: 'aspen-l', preset: 'Aspen Large', kind: 0, bark: 'plane', leafTint: 0xe8f0b8 }, // the preset is autumn yellow
  { id: 'bush', preset: 'Bush 1', kind: 0, bark: 'brown' },
  { id: 'pine-m', preset: 'Pine Medium', kind: 1, bark: 'pine' },
  { id: 'pine-l', preset: 'Pine Large', kind: 1, bark: 'pine' },
  // the columnar hornbeams along Boltzmannstraße: many short, steep branches from near the ground to the top
  { id: 'column', preset: 'Ash Medium', kind: 2, bark: 'smooth', leafTint: 0xb9cf9a, tweak: o => {
    const b = o.branch;
    b.levels = 2;
    Object.assign(b.angle, { 1: 24, 2: 32 });
    Object.assign(b.start, { 1: 0.1, 2: 0.12 });
    Object.assign(b.children, { 0: 34, 1: 5 });
    Object.assign(b.length, { 0: 42, 1: 10, 2: 5 });
    Object.assign(b.radius, { 0: 0.5, 1: 0.4, 2: 0.4 });
    Object.assign(b.segments, { 0: 6, 1: 3, 2: 3 });
    Object.assign(b.gnarliness, { 0: 0.02, 1: 0.06, 2: 0.1 });
    b.force.strength = 0.012;
    Object.assign(o.leaves, { count: 10, size: 3.2, start: 0.05, angle: 45 });
  } },
];

// Quantisation (the browser divides by the same factors; see src/world/trees.js)
export const POS_Q = 8192, UV_Q = 2048;
const q16 = (a, k) => Int16Array.from(a, v => Math.max(-32767, Math.min(32767, Math.round(v * k))));
const q8 = a => Int8Array.from(a, v => Math.max(-127, Math.min(127, Math.round(v * 127))));
const idx = a => { let m = 0; for (const v of a) m = Math.max(m, v); return m < 65536 ? Uint16Array.from(a) : Uint32Array.from(a); };

function lodOptions(o, lod) {
  if (lod === 0) return o;
  const b = o.branch;
  for (const k of Object.keys(b.sections)) b.sections[k] = Math.max(1, Math.round(b.sections[k] * 0.4));
  for (const k of Object.keys(b.segments)) b.segments[k] = k === '0' ? 5 : 3;
  b.sections[String(b.levels)] = 1;                  // twigs hide inside the crown at this distance
  o.leaves.count = Math.max(2, Math.round(o.leaves.count * 0.2));
  o.leaves.size *= 2.1;
  o.leaves.billboard = 'double';
  return o;
}

/** Grow one archetype at one LOD and return normalised arrays. */
function grow(Tree, a, lod) {
  const tree = new Tree();
  tree.loadPreset(a.preset);
  const opts = JSON.parse(JSON.stringify(tree.options));
  a.tweak?.(opts);
  if (lod > 0 || a.tweak) tree.loadFromJson(lodOptions(opts, lod));
  const bg = tree.branchesMesh.geometry, lg = tree.leavesMesh.geometry;
  bg.computeBoundingBox(); lg.computeBoundingBox();
  const box = bg.boundingBox.clone().union(lg.boundingBox);
  const h = box.max.y - box.min.y, s = 1 / h, y0 = box.min.y;
  const norm = (src) => { const p = new Float32Array(src.length); for (let i = 0; i < src.length; i += 3) { p[i] = src[i] * s; p[i + 1] = (src[i + 1] - y0) * s; p[i + 2] = src[i + 2] * s; } return p; };

  const bPos = norm(bg.attributes.position.array);
  const lPos = norm(lg.attributes.position.array);
  // crown centre and radius from the leaves
  let cx = 0, cy = 0, cz = 0; const n = lPos.length / 3;
  for (let i = 0; i < lPos.length; i += 3) { cx += lPos[i]; cy += lPos[i + 1]; cz += lPos[i + 2]; }
  cx /= n; cy /= n; cz /= n;
  let r = 0;
  for (let i = 0; i < lPos.length; i += 3) r = Math.max(r, Math.hypot(lPos[i] - cx, (lPos[i + 1] - cy) * 0.8, lPos[i + 2] - cz));
  let width = 0;
  for (const p of [bPos, lPos]) for (let i = 0; i < p.length; i += 3) width = Math.max(width, Math.abs(p[i]), Math.abs(p[i + 2]));

  return {
    meta: {
      bark: a.bark, barkScale: [opts.bark.textureScale.x, opts.bark.textureScale.y], barkTint: opts.bark.tint,
      leaf: opts.leaves.type, leafTint: a.leafTint ?? opts.leaves.tint, alphaTest: opts.leaves.alphaTest,
      crown: [cx, cy, cz, r], width, sourceHeight: h,
      branchTris: bg.index.count / 3, leafTris: lg.index.count / 3,
    },
    arrays: {
      bPos: q16(bPos, POS_Q), bNrm: q8(bg.attributes.normal.array), bUv: q16(bg.attributes.uv.array, UV_Q), bIdx: idx(bg.index.array),
      // leaves are quads in EZ-Tree's fixed layout, so the browser rebuilds their uvs, indices and normals
      lPos: q16(lPos, POS_Q),
    },
  };
}

/**
 * Grow every archetype at LOD 0 and 1. Returns { meta, arrays } for one pack, arrays named `${archetype}.${lod}.${name}`.
 * Also copies the leaf textures used (from the EZ-Tree package, MIT) into texDir. Bark comes from the CC0 texture set.
 */
export async function bakeTreeModels(texDir) {
  const { Tree } = await import('@dgreenheck/ez-tree');
  const meta = { archetypes: [] }, arrays = {};
  const leaves = new Set();
  for (const a of ARCHETYPES) {
    const lods = [];
    for (const lod of [0, 1]) {
      const g = grow(Tree, a, lod);
      for (const [k, v] of Object.entries(g.arrays)) arrays[`${a.id}.${lod}.${k}`] = v;
      lods.push(g.meta);
      leaves.add(g.meta.leaf);
    }
    const { tweak, ...rest } = a;
    meta.archetypes.push({ ...rest, lods });
  }
  // leaf textures, straight from the EZ-Tree package (MIT)
  const require = createRequire(import.meta.url);
  const pkg = join(dirname(require.resolve('@dgreenheck/ez-tree')), '..'); // build/ez-tree.umd.js -> package root
  mkdirSync(texDir, { recursive: true });
  for (const l of leaves) copyFileSync(join(pkg, 'src/lib/assets/leaves', `${l}_color.png`), join(texDir, `leaf_${l}.png`));
  meta.textures = { leaves: [...leaves] };
  meta.quant = { pos: POS_Q, uv: UV_Q };
  return { meta, arrays };
}
