// T4. Measure existing integer geometry without changing the shipped collision data.
// Index sequence mode preserves even the first vertex and triangle order.
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import { gzipSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { pack } from '../web/split.mjs';
import { encodePack } from '../bake/pack.mjs';

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const { meta, arrays } = pack('models.bin.gz');
const list = [];
for (const model of meta.models) {
  const id = model.id,
    src = {},
    coded = {};
  for (const attr of ['pos', 'nrm', 'kit', 'idx']) {
    const key = id + '.' + attr,
      a = arrays[key];
    src[key] = a;
    const stride = attr === 'kit' ? 4 : attr === 'idx' ? 1 : 3;
    const n = a.length / stride,
      width = stride * a.BYTES_PER_ELEMENT;
    const bytes = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
    if (attr === 'idx') {
      const encoded = MeshoptEncoder.encodeIndexSequence(bytes, n, width);
      const after = new Uint8Array(bytes.length);
      MeshoptDecoder.decodeIndexSequence(after, n, width, encoded);
      assert.deepEqual(after, bytes);
      coded[key] = encoded;
    } else {
      const size = Math.ceil(width / 4) * 4;
      const padded = new Uint8Array(size * n);
      for (let i = 0; i < n; i++) padded.set(bytes.subarray(width * i, width * i + width), i * size);
      const encoded = MeshoptEncoder.encodeVertexBuffer(padded, n, size);
      const after = new Uint8Array(padded.length);
      MeshoptDecoder.decodeVertexBuffer(after, n, size, encoded);
      assert.deepEqual(after, padded);
      coded[key] = encoded;
    }
  }
  const compressed = a => gzipSync(encodePack(a, { ...meta, models: [model] })).byteLength;
  const tris = model.tris,
    original = compressed(src),
    packed = compressed(coded);
  const idx = Uint32Array.from(arrays[id + '.idx']),
    pos = Float32Array.from(arrays[id + '.pos'], v => v / meta.posQ);
  const [far, error] = MeshoptSimplifier.simplify(idx, pos, 3, Math.floor(tris * 0.5) * 3, 0.2, [
    'LockBorder',
    'ErrorAbsolute',
    'PreserveFolds',
  ]);
  assert.ok(far.length % 3 === 0 && far.length <= idx.length && error <= 0.201);
  for (const index of far) assert.ok(index < pos.length / 3);
  list.push({ id, tris, original, packed, distant: far.length / 3, errorMetres: +error.toFixed(5) });
}
const sum = key => list.reduce((n, r) => n + r[key], 0);
const report = {
  models: list.length,
  sourceBytes: sum('original'),
  meshoptBytes: sum('packed'),
  triangles: sum('tris'),
  distantTriangles: sum('distant'),
  mensa: list.find(r => r.id === 'mensa'),
};
console.log(JSON.stringify(report));
if (process.env.MEASURE_OUT) writeFileSync(process.env.MEASURE_OUT, JSON.stringify({ report, list }, null, 2) + '\n');
