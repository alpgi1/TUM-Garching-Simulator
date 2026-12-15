// models.mjs: the hand-made models (tools/models) as one pack: positions in steps of 1 / POS_Q metres around each model's own
// origin, normals, and per vertex (u, v, material, spare). Solid triangles come first in each index, so the browser can
// build its collision mesh from that part alone.
import { MODELS } from '../models/index.mjs';

export const POS_Q = 128, UV_Q = 64;

export function bakeModels() {
  const arrays = {}, models = [];
  let tris = 0;
  for (const m of MODELS) {
    const a = m.arrays(), n = a.pos.length / 3, box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let i = 0; i < a.pos.length; i++) { box[i % 3] = Math.min(box[i % 3], a.pos[i]); box[3 + i % 3] = Math.max(box[3 + i % 3], a.pos[i]); }
    const o = [0, 1, 2].map(k => Math.round((box[k] + box[3 + k]) / 2));
    const pos = new Int16Array(n * 3), nrm = new Int8Array(n * 3), kit = new Int16Array(n * 4);
    const q = (v, k) => { const r = Math.round(v * k); if (Math.abs(r) > 32767) throw new Error(`${m.id}: value ${v} out of range`); return r; };
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) { pos[i * 3 + k] = q(a.pos[i * 3 + k] - o[k], POS_Q); nrm[i * 3 + k] = Math.round(a.nrm[i * 3 + k] * 127); }
      kit.set([q(a.uv[i * 2], UV_Q), q(a.uv[i * 2 + 1], UV_Q), a.mat[i], 0], i * 4);
    }
    Object.assign(arrays, { [`${m.id}.pos`]: pos, [`${m.id}.nrm`]: nrm, [`${m.id}.kit`]: kit, [`${m.id}.idx`]: n > 65535 ? a.idx : Uint16Array.from(a.idx) });
    models.push({ id: m.id, origin: o, solid: a.solid, tris: a.idx.length / 3, holes: m.holes, ...(m.noShadow && { noShadow: true }) });
    tris += a.idx.length / 3;
  }
  return { arrays, meta: { models, posQ: POS_Q, uvQ: UV_Q }, summary: `${models.map(m => `${m.id} ${m.tris}`).join(', ')}; ${tris} triangles` };
}
