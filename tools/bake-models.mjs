// bake-models.mjs: rebuild only the hand-made models (data/pack/models.bin.gz) and their size in the manifest. Takes a
// second and needs none of the raw data, so a model can be worked on without `npm run fetch`:
//
//   npm run bake:models
//
// Run the full bake (npm run bake) when a model's footprint, its ground or the list of buildings it replaces changes.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bakeModels } from './bake/models.mjs';
import { encodePack, writeGz } from './bake/pack.mjs';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'pack'), path = join(OUT, 'manifest.json');
const manifest = JSON.parse(readFileSync(path, 'utf8')), models = bakeModels();
manifest.files.find(f => f.path === manifest.models).bytes = writeGz(join(OUT, manifest.models), encodePack(models.arrays, models.meta));
writeFileSync(path, JSON.stringify(manifest, null, 1));
console.log(`models: ${models.summary}`);
