import { MeshoptEncoder } from 'meshoptimizer/encoder';
await MeshoptEncoder.ready;

// Meshoptimizer accepts 4-byte aligned vertices. Keep the signed integer
// components and pad only the temporary encoder input. Indices must stay in
// order because the solid prefix is also used to build the collision mesh.
export function encodeGeometry(arrays, id) {
  const out = { ...arrays },
    layout = {};
  for (const [attribute, components] of Object.entries({ pos: 3, nrm: 3, kit: 4, idx: 1 })) {
    const key = id + '.' + attribute,
      a = arrays[key];
    const count = a.length / components,
      width = components * a.BYTES_PER_ELEMENT;
    const bytes = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
    layout[attribute] = [count, width];
    if (attribute === 'idx') {
      out[key] = MeshoptEncoder.encodeIndexSequence(bytes, count, width);
      continue;
    }
    const stride = (width + 3) & ~3;
    const padded = new Uint8Array(stride * count);
    for (let i = 0; i < count; i++) padded.set(bytes.subarray(width * i, width * i + width), i * stride);
    out[key] = MeshoptEncoder.encodeVertexBuffer(padded, count, stride);
  }
  return { arrays: out, layout };
}
