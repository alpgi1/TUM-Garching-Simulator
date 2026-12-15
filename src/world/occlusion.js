// occlusion.js: the ambient occlusion baked per vertex for the hand-made models (tools/bake/ao.mjs, look A only).
import { loadPack } from '../data/pack.js';

/** A cheap fingerprint of a model's quantised positions, to tell whether the bake still fits the model. */
export function fingerprint(pos) {
  let h = 2166136261 >>> 0;
  const step = Math.max(1, Math.floor(pos.length / 4096));
  for (let i = 0; i < pos.length; i += step) h = Math.imul(h ^ (pos[i] & 0xffff), 16777619) >>> 0;
  return `${pos.length}:${h.toString(16)}`;
}

/** Fetch data/pack/ao.bin.gz; null when it is missing. Start it with the other packs, match it once they are in. */
export const fetchOcclusion = url => loadPack(url).catch(() => null);

/**
 * Keep the arrays that still fit their model.
 * @returns {{ models: Record<string, Uint8Array>, stale: string[] } | null}
 */
export function matchOcclusion(pack, modelPack) {
  if (!pack) return null;
  const models = {}, stale = [];
  for (const m of pack.meta.models) {
    const pos = modelPack.arrays[`${m.id}.pos`];
    if (pos && fingerprint(pos) === m.print) models[m.id] = pack.arrays[m.id];
    else stale.push(m.id);
  }
  if (stale.length) console.warn(`baked occlusion is out of date for ${stale.join(', ')}: run npm run bake:ao`);
  return { models, stale };
}
