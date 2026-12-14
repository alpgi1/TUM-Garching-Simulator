// pack.mjs: the tiny binary container the browser reads (see src/data/pack.js for the reader).
//
// Layout: 'TGP1' | u32 header length | header JSON (utf-8) | padding to 8 | typed arrays, each 8-byte aligned.
// Header: { meta: {...}, arrays: [{ name, type, count, offset }] }. Every file is gzipped; the browser inflates it
// with DecompressionStream('gzip'), so any static host works without special headers.
import { gzipSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const TYPES = { Int8Array: 'i8', Uint8Array: 'u8', Int16Array: 'i16', Uint16Array: 'u16', Int32Array: 'i32', Uint32Array: 'u32', Float32Array: 'f32' };

export function encodePack(arrays, meta = {}) {
  const entries = Object.entries(arrays);
  const layout = [];
  let offset = 0;
  for (const [name, a] of entries) {
    const type = TYPES[a.constructor.name];
    if (!type) throw new Error(`pack: unsupported array type for ${name}`);
    offset = Math.ceil(offset / 8) * 8;
    layout.push({ name, type, count: a.length, offset });
    offset += a.byteLength;
  }
  const header = Buffer.from(JSON.stringify({ meta, arrays: layout }), 'utf8');
  const start = Math.ceil((8 + header.length) / 8) * 8;
  const buf = Buffer.alloc(start + offset);
  buf.write('TGP1', 0, 'ascii');
  buf.writeUInt32LE(header.length, 4);
  header.copy(buf, 8);
  for (let i = 0; i < entries.length; i++) {
    const a = entries[i][1];
    Buffer.from(a.buffer, a.byteOffset, a.byteLength).copy(buf, start + layout[i].offset);
  }
  return buf;
}

/** Write a gzipped file and return its size in bytes. */
export function writeGz(path, data) {
  const gz = gzipSync(typeof data === 'string' ? Buffer.from(data) : data, { level: 9 });
  writeFileSync(path, gz);
  return gz.length;
}
