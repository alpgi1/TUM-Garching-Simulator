// Validate the build byte-for-byte against the bakes. Run after npm run build:web.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { expandTile } from '../web/expand.js';
import { Delivery, distance } from '../../src/data/stream.js';
import { pack } from '../web/split.mjs';
import { groundTexture } from '../../src/world/terrain.js';
import { matchOcclusion } from '../../src/world/occlusion.js';
const get = path => readFileSync('dist/web/' + path);
const html = get('index.html').toString();
const { files, small } = JSON.parse(html.match(/id="delivery">(.*?)<\/script>/s)[1]);
const manifest = JSON.parse(get(files['data/pack/manifest.json']));
let total = Buffer.byteLength(html);
for (const path of new Set(Object.values(files))) {
  const data = get(path);
  assert.equal(createHash('sha256').update(data).digest('hex').slice(0, 20), path.split('/')[1].split('.')[0]);
  total += existsSync('dist/web/' + path + '.br') ? get(path + '.br').length : data.length;
}
assert.ok(total <= 40000000);
console.log('Complete build', total, 'encoded bytes');
const original = globalThis.fetch;
const requests = [];
globalThis.fetch = async url => {
  const name = url.replace(/^\.\//, '');
  requests.push(name);
  return new Response(get(files[name]));
};
const same = (a, b, key) =>
  assert.ok(Buffer.from(a.buffer, a.byteOffset, a.byteLength).equals(Buffer.from(b.buffer, b.byteOffset, b.byteLength)), key);
const compare = (a, b) => {
  assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort());
  for (const key in a) same(a[key], b[key], key);
};
try {
  const world = pack(manifest.models),
    trees = pack(manifest.treeModels),
    ground = pack(manifest.ground),
    ao = pack('ao.bin.gz');
  const checkAO = (a, m) => assert.deepEqual(matchOcclusion(a, m).stale, []);
  const all = new Delivery(small, false, expandTile);
  const complete = await all.prepare(manifest, () => {});
  compare(complete.models.arrays, world.arrays);
  compare(complete.ao.arrays, ao.arrays);
  checkAO(complete.ao, complete.models);
  compare((await all.grove()).arrays, trees.arrays);
  compare((await all.surface()).arrays, ground.arrays);
  assert.equal(complete.chunks.length, manifest.buildings.chunks.length);
  const web = new Delivery(small, true, expandTile);
  const boot = await web.prepare(manifest, () => {});
  const initial = boot.models.meta.models.map(m => m.id);
  assert.ok(initial.includes('mw') && initial.includes('u6-a') && !initial.includes('mi'));
  const surface = groundTexture(await web.surface());
  const simple = await web.grove();
  const added = [],
    geometry = { ...boot.models.arrays },
    shade = { ...boot.ao.arrays };
  const eye = { x: 17.84, z: manifest.survey.find(m => m.id === 'mi').origin[2] };
  const gap = Math.min(...web.pending.map(t => distance(t.bounds, eye)));
  const missing = web.pending.length;
  assert.equal(web.nearby(eye), true);
  await web.start({
    where: () => eye,
    groundTex: surface,
    forest: {
      refine(pack) {
        Object.assign(simple.arrays, pack.arrays);
      },
    },
    install(tile, data) {
      added.push(tile.name);
      if (!tile.model) return;
      const { shade: layer, ...arrays } = data.arrays;
      Object.assign(geometry, arrays);
      if (layer) shade[data.meta.shade.id] = layer;
    },
  });
  assert.deepEqual(web.failed, []);
  assert.equal(web.nearby(eye), false);
  assert.equal(added.length, missing);
  assert.equal(new Set(added).size, missing);
  assert.equal(distance(manifest.tiles.find(t => t.name === added[0]).bounds, eye), gap);
  compare(geometry, world.arrays);
  compare(shade, ao.arrays);
  compare(simple.arrays, trees.arrays);
  same(surface.image.data, groundTexture(ground).image.data, 'surface blend distance and class');
  const t = manifest.tiles.find(t => t.name === added[0]);
  web.pending.push({ ...t, failed: true, busy: true });
  web.failed.push(t.name);
  const old = requests.length;
  await web.retryFailed();
  assert.equal(requests.length, old + 1);
  assert.deepEqual(web.failed, []);
  assert.equal(web.pending.length, 0);
  assert.equal(added.at(-1), t.name);
  console.log('Initial tiles', initial, boot.chunks.length, 'other building tiles', web.initialBytes, 'bytes');
  console.log(
    'Distance ordering and full reconstruction passed for',
    missing,
    'late tiles, all positions, indices, shading, tree meshes and ground texels',
  );
} finally {
  globalThis.fetch = original;
}
