// pack.js: read the baked data files (see tools/bake/pack.mjs for the writer).
//
// A pack is 'TGP1' | u32 header length | header JSON | typed arrays (8-byte aligned). Files ending in .gz are
// inflated with DecompressionStream, so any static host can serve them as plain bytes.
const CTORS = { i8: Int8Array, u8: Uint8Array, i16: Int16Array, u16: Uint16Array, i32: Int32Array, u32: Uint32Array, f32: Float32Array };

/** Fetch a file as an ArrayBuffer, inflating .gz. onBytes(n) is called with each compressed chunk's size. */
export async function loadBytes(url, onBytes) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  let stream = res.body;
  if (onBytes) stream = stream.pipeThrough(new TransformStream({ transform(chunk, ctl) { onBytes(chunk.byteLength); ctl.enqueue(chunk); } }));
  if (url.endsWith('.gz')) stream = stream.pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}

export function decodePack(buf) {
  const dv = new DataView(buf);
  const magic = String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3));
  if (magic !== 'TGP1') throw new Error(`not a pack (${magic})`);
  const hlen = dv.getUint32(4, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hlen)));
  const start = Math.ceil((8 + hlen) / 8) * 8;
  const arrays = {};
  for (const a of header.arrays) arrays[a.name] = new CTORS[a.type](buf, start + a.offset, a.count);
  return { meta: header.meta, arrays };
}

export const loadPack = async (url, onBytes) => decodePack(await loadBytes(url, onBytes));
export const loadJson = async (url, onBytes) => JSON.parse(new TextDecoder().decode(await loadBytes(url, onBytes)));
