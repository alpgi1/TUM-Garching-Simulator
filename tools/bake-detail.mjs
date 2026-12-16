// bake-detail.mjs: rebuild only the small ground detail (data/pack/detail.bin.gz: decals, fallen leaves, worn grass)
// from the packs already baked, by the rules in tools/sites/ground-detail.mjs. Takes a few seconds:
//
//   npm run decals         # once, or after changing tools/decals.mjs: the decal atlas in assets/textures/decals
//   npm run bake:detail
//
// The full bake (npm run bake) runs this step at its end.
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeDetail } from './bake/detail.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), cache = join(ROOT, 'data', 'cache', 'osm.json');
const wearOnly = process.argv.includes('--wear-only');
const osmRaw = existsSync(cache) ? JSON.parse(readFileSync(cache, 'utf8')) : null;
if (!osmRaw && !wearOnly) console.warn('detail: no data/cache/osm.json, road covers left out');
const t0 = performance.now(), d = await writeDetail(join(ROOT, 'data', 'pack'), osmRaw, { wearOnly });
if (d) console.log(`detail: ${d.summary}; ${(d.bytes / 1e3).toFixed(0)} kB in ${((performance.now() - t0) / 1e3).toFixed(1)} s`);
