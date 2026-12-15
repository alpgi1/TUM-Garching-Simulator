// fetch.mjs: the downloads of tools/sounds.mjs, each cached in data/raw/sounds/<source>/ so a second run is offline.
//
//   await cached(file, () => bytes)      the file if it is there, else the bytes the function fetches (and keep them)
//   await get(url, { range, headers })   one GET with retries; Wikimedia hosts spaced 10 s apart, HTTP 429 retried after
//                                        30, 60 and 120 s (they refuse bursts, see docs/plans/4b-sounds.md)
//   await kenney(slug)                   a Kenney asset zip: the asset page is read with its cookies, a signed download
//                                        link is asked for as the page's own button does, and fetched with the page
//                                        as the Referer
//   await wavSegment(url, t0, t1, file)  seconds t0..t1 of a remote WAV by two Range requests: the first 64 KB for the
//                                        chunk layout (fmt, data), then exactly the frames wanted; kept as a small WAV
//
// Every request carries the generic User-Agent of tools/config.mjs and nothing else about who asks.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { USER_AGENT } from '../config.mjs';
import { wavHeader } from './decode.mjs';

const sleep = s => new Promise(r => setTimeout(r, s * 1000));
const SLOW = /(^|\.)(wikimedia|wikipedia)\.org$/;              // hosts that need spacing
let lastSlow = 0;

export async function cached(file, fetcher) {
  if (existsSync(file)) return new Uint8Array(readFileSync(file));
  if (process.env.SOUNDS_OFFLINE) throw new Error(`${file} is not in the cache (offline run)`);
  const bytes = await fetcher();
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, bytes);
  return bytes;
}

export async function get(url, { range = null, headers = {}, tries = 4 } = {}) {
  const host = new URL(url).hostname, slow = SLOW.test(host);
  for (let i = 0; ; i++) {
    if (slow) { const wait = lastSlow + 10_000 - Date.now(); if (wait > 0) await sleep(wait / 1000); lastSlow = Date.now(); }
    const h = { 'User-Agent': USER_AGENT, ...headers };
    if (range) h.Range = `bytes=${range[0]}-${range[1]}`;
    let res, err;
    try { res = await fetch(url, { headers: h, redirect: 'follow' }); } catch (e) { err = e; }
    if (res?.ok && (!range || res.status === 206)) {
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (range && bytes.length !== range[1] - range[0] + 1) throw new Error(`${url}: asked for ${range[1] - range[0] + 1} bytes, got ${bytes.length}`);
      return { bytes, res };
    }
    if (res?.ok && range) throw new Error(`${url}: the server ignored the Range header (HTTP ${res.status})`);
    const status = res?.status ?? err?.message;
    if (i >= tries - 1 || (res && res.status < 500 && res.status !== 429)) throw new Error(`${url}: HTTP ${status}`);
    const wait = res?.status === 429 || slow ? [30, 60, 120][i] ?? 120 : [5, 15, 45][i] ?? 45;
    console.log(`  ${host}: ${status}, again in ${wait} s`);
    await sleep(wait);
  }
}

/** A Kenney asset zip (CC0): its download link is signed per visit and only works with the asset page's cookies. */
export async function kenney(slug) {
  const page = `https://kenney.nl/assets/${slug}`;
  const { bytes, res } = await get(page);
  const cookies = (res.headers.getSetCookie?.() ?? []).map(c => c.split(';')[0]).join('; ');
  const html = new TextDecoder().decode(bytes);
  // the page's "Continue without donating" asks /download-link/<id> for a fresh signed link (JSON { url })
  const id = html.match(/data-download-id=['"]([0-9a-f]+)['"]/)?.[1];
  if (!id) throw new Error(`${page}: no download id on the page`);
  const headers = { Referer: page, ...(cookies && { Cookie: cookies }) };
  const answer = JSON.parse(new TextDecoder().decode((await get(`https://kenney.nl/download-link/${id}`, { headers })).bytes));
  if (!answer.url?.startsWith('https://kenney.nl/download/')) throw new Error(`${slug}: no signed link in the answer`);
  const zip = (await get(answer.url, { headers })).bytes;
  if (zip[0] !== 0x50 || zip[1] !== 0x4b) throw new Error(`${slug}: the download is not a zip`);
  return zip;
}

/** A RIFF WAVE file holding PCM frames with the given header fields. */
function wavFile(h, data) {
  const out = new Uint8Array(44 + data.length), dv = new DataView(out.buffer);
  const put = (o, s) => { for (let i = 0; i < 4; i++) out[o + i] = s.charCodeAt(i); };
  put(0, 'RIFF'); dv.setUint32(4, 36 + data.length, true); put(8, 'WAVE');
  put(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, h.format === 3 ? 3 : 1, true); dv.setUint16(22, h.channels, true);
  dv.setUint32(24, h.sampleRate, true); dv.setUint32(28, h.sampleRate * h.blockAlign, true); dv.setUint16(32, h.blockAlign, true); dv.setUint16(34, h.bits, true);
  put(36, 'data'); dv.setUint32(40, data.length, true);
  out.set(data, 44);
  return out;
}

/** Seconds t0..t1 of a WAV on a server that answers Range requests, without fetching the rest of it. */
export async function wavSegment(url, t0, t1, file) {
  return cached(file, async () => {
    const head = (await get(url, { range: [0, 65535] })).bytes;
    const h = wavHeader(head);
    const f0 = Math.round(t0 * h.sampleRate), f1 = Math.round(t1 * h.sampleRate);
    if (f1 * h.blockAlign > h.dataBytes) throw new Error(`${url}: ${t1} s is past the end of the recording`);
    const a = h.dataStart + f0 * h.blockAlign, b = h.dataStart + f1 * h.blockAlign - 1;
    console.log(`  ${url.split('/').pop()}: ${t0}-${t1} s = bytes ${a}-${b} (${((b - a + 1) / 1e6).toFixed(1)} MB; data at byte ${h.dataStart}, ${h.bits}-bit ${h.sampleRate} Hz ${h.channels} ch)`);
    return wavFile(h, (await get(url, { range: [a, b] })).bytes);
  });
}
