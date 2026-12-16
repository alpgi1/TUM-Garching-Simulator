// Compact per-vertex shading masks. Rebuilt from the actual mesh on decode,
// including streamed tiles, so edits have no stale sidecar or network cost.
import { KIT } from './kitmaterials.js';

// A signed paint-batch variation with magnitude 3 to 6 percent. Related MW
// and MI pieces use a single batch even when split across multiple files.
export function paintSeed(id) {
  let bits = 2166136261;
  for (const c of id.split('-')[0]) bits = Math.imul(bits ^ c.charCodeAt(0), 16777619);
  return bits >>> 24;
}

// Create one half-edge record at each duplicated face corner. Vertices
// are quantised at bake time. Packing their three signed coordinates into
// a 48-bit integer avoids both string keys and tolerance-dependent welding.
const keyAt = (p, i) => (p[i] * 65536 + p[i + 1]) * 65536 + p[i + 2];
const interior = KIT.map(m => /^(magi|mwStone|mwInterior)/.test(m.name));
export function wallMasks(model, pos, nrm, kit, idx, posQ, terrain) {
  const count = pos.length / 3,
    data = new Uint8Array(count * 4),
    seed = paintSeed(model.id);
  const weld = new Map(),
    first = new Int32Array(count),
    neighbour = new Int32Array(count);
  const top = new Int16Array(count);
  top.fill(-32768);
  for (let i = 0; i < idx.length; i += 3) {
    const high = Math.max(pos[3 * idx[i] + 1], pos[3 * idx[i + 1] + 1], pos[3 * idx[i + 2] + 1]);
    for (let k = 0; k < 3; k++) {
      const v = idx[i + k],
        j = idx[i + ((k + 1) % 3)];
      neighbour[v] = j;
      if (high > top[v]) top[v] = high;
    }
  }
  for (let v = 0; v < count; v++) {
    const i = 3 * v,
      key = keyAt(pos, i);
    first[v] = weld.get(key) ?? -1;
    weld.set(key, v);
  }
  const [ox, , oz] = model.origin;
  for (let v = 0; v < count; v++) {
    const i = 3 * v,
      x = pos[i],
      y = pos[i + 1],
      z = pos[i + 2];
    const nx = nrm[i],
      ny = nrm[i + 1],
      nz = nrm[i + 2];
    let crease = 0;
    for (let j = weld.get(keyAt(pos, i)); j !== -1; j = first[j]) {
      const b = 3 * j;
      const d = (nx * nrm[b] + ny * nrm[b + 1] + nz * nrm[b + 2]) / (127 * 127);
      if (Math.abs(d) > 0.89) continue; // coplanar faces, thin back faces and smooth cylinders
      const k = 3 * neighbour[j];
      const dx = pos[k] - x,
        dy = pos[k + 1] - y,
        dz = pos[k + 2] - z;
      const dot = nx * dx + ny * dy + nz * dz;
      // A neighbouring edge extending in front of this face is a cavity.
      // An edge receding behind the face leaves an exposed convex corner.
      if (dot * dot > 160 * (dx * dx + dy * dy + dz * dz)) {
        const weight = Math.sqrt(1 - d * d);
        if (dot > 0) crease = -weight;
        else if (crease >= 0) crease = Math.max(crease, weight);
      }
    }
    const local = terrain?.heightAt(ox + x / posQ, oz + z / posQ) ?? 6;
    const o = v * 4;
    data[o] = 128 + Math.round(127 * crease);
    data[o + 1] = Math.min(255, Math.round((8 * Math.max(0, top[v] - y)) / posQ));
    data[o + 2] = Math.min(255, Math.max(0, Math.round((local + 8) * 8)));
    data[o + 3] = seed;
    if (interior[kit[o + 2]]) data[o + 2] = 0; // keep interiors dry
  }
  return data;
}
