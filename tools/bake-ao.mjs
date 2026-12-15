// bake-ao.mjs: bake the hand-made models' ambient occlusion for look A (data/pack/ao.bin.gz, see tools/bake/ao.mjs).
// Needs only the packs (no raw data); run it after npm run bake:models or npm run bake:
//
//   npm run bake:ao
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodePack } from '../src/data/pack.js';
import { Terrain } from '../src/world/terrain.js';
import { bakeOcclusion } from './bake/ao.mjs';
import { encodePack, writeGz } from './bake/pack.mjs';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'pack');
const load = f => decodePack(new Uint8Array(gunzipSync(readFileSync(join(OUT, f)))).buffer);
const manifest = JSON.parse(readFileSync(join(OUT, 'manifest.json'), 'utf8'));
const t0 = Date.now();
let shown = -1;
const ao = bakeOcclusion(load(manifest.models), manifest.buildings.chunks.map(load), new Terrain(load(manifest.terrain)), f => {
  const p = Math.floor(f * 20);
  if (p !== shown) { shown = p; process.stdout.write(`\r  occlusion ${Math.round(f * 100)} %`); }
});
const bytes = writeGz(join(OUT, 'ao.bin.gz'), encodePack(ao.arrays, ao.meta));
const verts = ao.meta.models.reduce((s, m) => s + m.count, 0);
console.log(`\rao: ${ao.meta.models.length} models, ${verts} vertices, ${ao.rays} rays, ${(bytes / 1024).toFixed(0)} KB, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
