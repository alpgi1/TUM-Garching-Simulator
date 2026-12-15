// decode.mjs: audio files to Float32 samples in Node, for tools/sounds.mjs and tools/check/sounds.mjs.
//
//   await decode(bytes, name)  -> { sampleRate, channels: [Float32Array, ...] }   by magic bytes: RIFF, OggS, MP3
//   wavHeader(bytes)           -> { format, channels, sampleRate, bits, blockAlign, dataStart, dataBytes }
//   pcm(bytes, header)         -> channels of a raw PCM block (the data chunk, or a byte range of it)
//   mono(channels)             -> the channels averaged into one
//
// WAV is read here (16, 24 and 32 bit integer, 32 bit float); OGG Vorbis and MP3 go through the WebAssembly decoders of
// wasm-audio-decoders (MIT): @wasm-audio-decoders/ogg-vorbis and mpg123-decoder.
import { OggVorbisDecoder } from '@wasm-audio-decoders/ogg-vorbis';
import { MPEGDecoder } from 'mpg123-decoder';

const str = (b, o, n) => String.fromCharCode(...b.subarray(o, o + n));

/** Walks the RIFF chunks (JUNK, bext, fmt, LIST, ...) to fmt and data. Works on the first bytes of a file alone. */
export function wavHeader(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (str(bytes, 0, 4) !== 'RIFF' || str(bytes, 8, 4) !== 'WAVE') throw new Error('not a RIFF WAVE file');
  let o = 12, fmt = null;
  while (o + 8 <= bytes.length) {
    const id = str(bytes, o, 4), size = dv.getUint32(o + 4, true);
    if (id === 'fmt ') {
      let format = dv.getUint16(o + 8, true);
      const channels = dv.getUint16(o + 10, true), sampleRate = dv.getUint32(o + 12, true), blockAlign = dv.getUint16(o + 20, true), bits = dv.getUint16(o + 22, true);
      if (format === 0xfffe && size >= 40) format = dv.getUint16(o + 32, true);          // WAVE_FORMAT_EXTENSIBLE: the sub-format
      fmt = { format, channels, sampleRate, blockAlign, bits };
    } else if (id === 'data') {
      if (!fmt) throw new Error('data chunk before fmt');
      return { ...fmt, dataStart: o + 8, dataBytes: size };
    }
    o += 8 + size + (size & 1);
  }
  throw new Error('no data chunk in the bytes given');
}

/** Channels of PCM frames from `bytes` (starting on a frame boundary), as described by header. */
export function pcm(bytes, h) {
  const n = Math.floor(bytes.length / h.blockAlign), dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const out = Array.from({ length: h.channels }, () => new Float32Array(n)), w = h.bits / 8;
  for (let i = 0; i < n; i++) for (let c = 0; c < h.channels; c++) {
    const o = i * h.blockAlign + c * w;
    let v;
    if (h.format === 3) v = h.bits === 64 ? dv.getFloat64(o, true) : dv.getFloat32(o, true);
    else if (h.bits === 16) v = dv.getInt16(o, true) / 32768;
    else if (h.bits === 24) v = ((bytes[o] | bytes[o + 1] << 8 | bytes[o + 2] << 16) << 8 >> 8) / 8388608;
    else if (h.bits === 32) v = dv.getInt32(o, true) / 2147483648;
    else if (h.bits === 8) v = (bytes[o] - 128) / 128;
    else throw new Error(`${h.bits}-bit PCM`);
    out[c][i] = v;
  }
  return out;
}

export async function decode(bytes, name = '') {
  bytes = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const magic = str(bytes, 0, 4);
  if (magic === 'RIFF') {
    const h = wavHeader(bytes);
    return { sampleRate: h.sampleRate, channels: pcm(bytes.subarray(h.dataStart, h.dataStart + h.dataBytes), h) };
  }
  if (magic === 'OggS') {
    const d = new OggVorbisDecoder();
    await d.ready;
    try {
      const r = await d.decodeFile(bytes);
      if (!r.samplesDecoded) throw new Error(`${name}: no samples decoded`);
      return { sampleRate: r.sampleRate, channels: r.channelData };
    } finally { d.free(); }
  }
  if (magic.startsWith('ID3') || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)) {
    const d = new MPEGDecoder();
    await d.ready;
    try {
      const r = d.decode(bytes);
      if (!r.samplesDecoded) throw new Error(`${name}: no samples decoded`);
      return { sampleRate: r.sampleRate, channels: r.channelData.map(c => c.slice(0, r.samplesDecoded)) };
    } finally { d.free(); }
  }
  throw new Error(`${name}: unknown audio format (${JSON.stringify(magic)})`);
}

export function mono(channels) {
  if (channels.length === 1) return Float32Array.from(channels[0]);
  const n = Math.min(...channels.map(c => c.length)), y = new Float32Array(n), k = 1 / channels.length;
  for (const c of channels) for (let i = 0; i < n; i++) y[i] += c[i] * k;
  return y;
}
