// Included only in the progressive bundle. Both local HTML and the development
// server read the original TGP packs without a WASM dependency.
import { MeshoptDecoder } from 'meshoptimizer/decoder';

export async function expandTile(pack) {
  const { meta, arrays } = pack;
  if (!meta.meshopt) return pack;
  await MeshoptDecoder.ready;
  const id = meta.models[0].id;
  for (const [attribute, [count, width]] of Object.entries(meta.meshopt)) {
    const key = id + '.' + attribute;
    const source = arrays[key];
    if (attribute === 'idx') {
      const idx = width === 4 ? new Uint32Array(count) : new Uint16Array(count);
      MeshoptDecoder.decodeIndexSequence(new Uint8Array(idx.buffer), count, width, source);
      arrays[key] = idx;
      continue;
    }
    const stride = (width + 3) & ~3;
    const bytes = new Uint8Array(count * stride);
    MeshoptDecoder.decodeVertexBuffer(bytes, count, stride, source);
    if (stride !== width) for (let i = 1; i < count; i++) bytes.copyWithin(i * width, i * stride, i * stride + width);
    arrays[key] =
      attribute === 'nrm' ? new Int8Array(bytes.buffer, 0, count * width) : new Int16Array(bytes.buffer, 0, (count * width) / 2);
  }
  return pack;
}
