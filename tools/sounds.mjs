// sounds.mjs: fetch the recordings the app plays, cut them, set their loudness and write small MP3s for the browser.
//
//   npm run sounds                  everything (downloads are cached in data/raw/sounds/, so a second run is offline)
//   npm run sounds -- ubahn mensa   only the sounds whose id starts with one of these (the rest of the manifest is kept)
//
// Sources and cuts are in tools/sounds/recipes.mjs, licences and authors with them; see also CREDITS.md and
// docs/plans/4b-sounds.md. Node only: decoding by wasm-audio-decoders, encoding by wasm-media-encoders (LAME), the signal
// work in tools/sounds/dsp.mjs. Output:
//
//   assets/sounds/<id>.mp3     mono or stereo MP3, 22.05-44.1 kHz
//   assets/sounds.json         per sound: file, bytes, duration, group, bus, source, loudness and true peak as measured on
//                              the decoded MP3, and for loops the loop points; per source: title, author, licence, page
//   CREDITS.md                 the "Sounds" table between its markers is rewritten from the sources that are used
//
// Steps: decode, fold positional sources to mono, crop, filter, resample, trim silence and fade (one-shots) or crossfade into a loop, set the
// loudness (BS.1770: momentary for one-shots, integrated for beds), limit the true peak to -1.5 dBTP, encode, decode again
// and measure. A sound whose decoded MP3 is more than 0.5 LU off its target or over -1 dBTP is made again with the error
// corrected (at most four times).
//
// The seam of a loop is measured as the jump at the wrap against the ordinary sample-to-sample steps around it (dsp.mjs,
// seam): about 0 dB or below is no click.
//
// Loops: MP3 adds silence before the first sample (the encoder's delay) and after the last, and browsers differ in whether
// they remove it. So a loop is written periodic: 0.12 s of its own end before it and of its own start after it. Any
// stretch of one loop length inside the file is then the same seamless loop, wherever a decoder starts; the loop points
// in sounds.json are where the loop lies in this tool's own decode (mpg123), and the seam is measured there.
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzipSync } from 'fflate';
import { createMp3Encoder } from 'wasm-media-encoders';
import { SOURCES, RECIPES } from './sounds/recipes.mjs';
import { cached, get, kenney, wavSegment } from './sounds/fetch.mjs';
import { decode, mono } from './sounds/decode.mjs';
import * as D from './sounds/dsp.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = join(ROOT, 'data', 'raw', 'sounds');
const OUT = join(ROOT, 'assets', 'sounds');
const MANIFEST = join(ROOT, 'assets', 'sounds.json');
const PAD = 0.12;                                     // seconds of periodic padding around a loop
const CEILING = -1.5;                                 // dBTP the limiter aims at (the check allows -1)

// ------------------------------------------------------------------ sources

const raw = new Map();                                // cache key -> bytes
async function sourceBytes(id, r) {
  const s = SOURCES[id], key = `${id}:${r.file ?? ''}:${s.wav ? `${r.from}-${r.to}` : ''}`;
  if (raw.has(key)) return raw.get(key);
  let bytes;
  if (s.wav) bytes = await wavSegment(s.wav, r.from, r.to, join(CACHE, `${s.cache}-${r.from}-${r.to}.wav`));
  else if (s.kenney || s.zip) {
    const zip = await cached(join(CACHE, s.cache), async () => s.kenney ? kenney(s.kenney) : (await get(s.zip)).bytes);
    const files = unzipSync(zip, { filter: f => f.name === r.file });
    if (!files[r.file]) throw new Error(`${id}: no ${r.file} in the zip`);
    bytes = files[r.file];
  } else if (s.commons) bytes = await cached(join(CACHE, s.cache), async () => (await get(`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(s.commons)}`)).bytes);
  else if (s.url.endsWith('/')) bytes = await cached(join(CACHE, s.cache, r.file), async () => (await get(s.url + encodeURIComponent(r.file))).bytes);
  else bytes = await cached(join(CACHE, s.cache), async () => (await get(s.url)).bytes);
  raw.set(key, bytes);
  return bytes;
}

// ------------------------------------------------------------------ one sound

async function encode(channels, rate, kbps) {
  const enc = await createMp3Encoder();
  enc.configure({ sampleRate: rate, channels: channels.length, bitrate: kbps });
  const parts = [enc.encode(channels).slice(), enc.finalize().slice()];
  const out = new Uint8Array(parts[0].length + parts[1].length);
  out.set(parts[0]); out.set(parts[1], parts[0].length);
  return out;
}

const measureOf = r => (r.loop ? 'integrated' : 'momentary');
const level = (x, sr, r) => (r.loop ? D.integrated(x, sr) : D.momentaryMax(x, sr));

/** Cut and filter each channel, keeping the crossfade and sample positions identical. */
async function prepare(id, r) {
  const dec = await decode(await sourceBytes(r.src, r), id);
  const raw = r.stereo ? dec.channels : [mono(dec.channels)];
  if (r.stereo && raw.length !== 2) throw new Error(`${id}: expected a stereo field recording`);
  const rate = r.rate ?? 44100;
  const channels = raw.map(x => prepareChannel(x, dec.sampleRate, r, rate));
  return { channels, rate, loopLen: r.loop ? channels[0].length : 0 };
}

function prepareChannel(x, sr, r, rate) {
  const s = SOURCES[r.src];
  if (!s.wav && (r.from != null || r.to != null)) x = x.slice(Math.round((r.from ?? 0) * sr), r.to != null ? Math.round(r.to * sr) : x.length);
  if (r.hp) x = D.biquad(D.biquad(x, sr, 'highpass', r.hp, 0.54), sr, 'highpass', r.hp, 1.31);          // 4th order Butterworth
  if (r.lp) x = D.biquad(D.biquad(x, sr, 'lowpass', r.lp, 0.54), sr, 'lowpass', r.lp, 1.31);
  x = D.resample(x, sr, rate); sr = rate;
  if (r.loop) return D.loopify(x, sr, r.loop);
  if (r.from == null && r.to == null) {
    // one-shot from a file: the silence around it goes (relative to its own peak, so quiet recordings keep their tail)
    let peak = 0; for (const v of x) peak = Math.max(peak, Math.abs(v));
    x = D.trim(x, sr, D.db(peak) - 50);
  }
  return D.fade(x, sr, r.fadeIn ?? 0.002, r.fadeOut ?? 0.015);
}

async function build(id, r, gains) {
  const { channels, rate, loopLen } = await prepare(id, r);
  const kbps = r.kbps ?? 64;
  // The mix targets are mono-compatible levels. Keep a single gain for the stereo image.
  const before = level(mono(channels), rate, r);
  let g = r.link ? gains[r.link] : D.gain(r.target - before), ceiling = CEILING, best = null;
  if (g == null) throw new Error(`${id}: links to ${r.link}, which is not made yet`);
  for (let pass = 0; pass < 6; pass++) {
    let over = 0;
    const padded = channels.map(x => {
      const scaled = D.scale(x, g);
      for (const v of D.truePeaks(scaled)) over = Math.max(over, v);
      const y = D.limit(scaled, rate, ceiling);
      return loopLen ? D.periodic(y, Math.round(PAD * rate)) : y;
    });
    const limited = Math.max(0, D.db(over) - ceiling);
    const mp3 = await encode(padded, rate, kbps);
    const decoded = (await decode(mp3, id)).channels;
    const body = mono(padded), back = mono(decoded);
    // where the encoded signal starts in the decode: the encoder delay, found by correlation
    const { lag, corr } = D.align(back, body, 3000, Math.min(body.length >> 2, Math.round(0.3 * rate)), Math.min(8192, body.length >> 1));
    let loop = null, measured = back;
    if (loopLen) {
      const s0 = lag + Math.round(PAD * rate), s1 = s0 + loopLen;
      measured = back.subarray(s0, s1);
      loop = { start: +(s0 / rate).toFixed(6), end: +(s1 / rate).toFixed(6), seam: +D.seam(back, s0, s1, Math.round(0.05 * rate)).toFixed(1) };
    }
    const L = D.loudness(measured, rate), got = r.loop ? L.integrated : L.momentaryMax, tp = Math.max(...decoded.map(c => D.loudness(c, rate).truePeak));
    best = { mp3, loop, loudness: got, truePeak: tp, gain: g, lag, corr, limited, duration: back.length / rate };
    const off = r.link ? 0 : got - r.target;
    if (Math.abs(off) <= 0.25 && tp <= -1) break;
    if (tp > -1) ceiling -= tp + 1 + 0.2;
    if (Math.abs(off) > 0.25) g *= D.gain(-off);
  }
  if (best.limited > 2.5) throw new Error(`${id}: needs ${best.limited.toFixed(1)} dB of limiting to reach ${r.target} LUFS: lower its target`);
  return best;
}

// ------------------------------------------------------------------ CREDITS.md

const CREDIT_START = '<!-- sounds:start (written by npm run sounds) -->', CREDIT_END = '<!-- sounds:end -->';

function creditTable(used) {
  const rows = [...used].map(id => {
    const s = SOURCES[id], parts = [`[${s.title}](${s.page})`];
    if (s.original) parts.push(`[original recording](${s.original})`);
    return `| ${parts.join('; ')} | ${s.author} | [${s.licence}](${s.licenceUrl}) | ${Object.values(RECIPES).filter(r => r.src === id).length} |`;
  });
  return [CREDIT_START, '', '| Recording or pack | Author | Licence | Sounds |', '|---|---|---|---|', ...rows, '', CREDIT_END].join('\n');
}

function writeCredits(used) {
  const file = join(ROOT, 'CREDITS.md');
  let md = readFileSync(file, 'utf8');
  const table = creditTable(used);
  if (md.includes(CREDIT_START)) md = md.replace(new RegExp(`${CREDIT_START.replace(/[()]/g, '\\$&')}[\\s\\S]*?${CREDIT_END}`), table);
  else console.log('CREDITS.md has no sounds markers: add the "Sounds" section with them (see docs/plans/4b-sounds.md)');
  writeFileSync(file, md);
}

// ------------------------------------------------------------------ main

const only = process.argv.slice(2);
const want = id => !only.length || only.some(p => id.startsWith(p));
mkdirSync(OUT, { recursive: true });
const old = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : { sounds: {} };
const sounds = {}, gains = {};
// linked recipes need their leader's gain, so leaders go first
const order = Object.keys(RECIPES).sort((a, b) => (RECIPES[a].link ? 1 : 0) - (RECIPES[b].link ? 1 : 0));
for (const id of order) {
  const r = RECIPES[id];
  const keep = !want(id) && !(r.link && want(r.link)) && old.sounds[id];
  if (keep) { sounds[id] = old.sounds[id]; gains[id] = old.sounds[id].gain; continue; }
  const b = await build(id, r, gains);
  gains[id] = b.gain;
  const file = `${id.replace(/\./g, '-')}.mp3`;
  writeFileSync(join(OUT, file), b.mp3);
  const group = /\.\d+$/.test(id) ? id.replace(/\.\d+$/, '') : id;
  sounds[id] = {
    file, bytes: b.mp3.length, duration: +b.duration.toFixed(3), group, bus: r.bus ?? busOf(id), source: r.src,
    ...(r.file && { from: r.file }), ...(r.from != null && { cut: [r.from, r.to] }),
    measure: measureOf(r), target: +(r.target ?? b.loudness).toFixed(1), ...(r.link && { link: r.link }),
    loudness: +b.loudness.toFixed(2), truePeak: +b.truePeak.toFixed(2), limited: +b.limited.toFixed(1), gain: +b.gain.toFixed(5),
    rate: r.rate ?? 44100, kbps: r.kbps ?? 64, ...(r.stereo && { channels: 2 }),
    ...(b.loop && { loop: b.loop }),
  };
  console.log(`${id.padEnd(20)} ${(b.mp3.length / 1024).toFixed(1).padStart(6)} kB  ${b.duration.toFixed(2).padStart(6)} s  ` +
    `${measureOf(r).slice(0, 4)} ${b.loudness.toFixed(1)} LUFS  ${b.truePeak.toFixed(1)} dBTP  gain ${D.db(b.gain).toFixed(1)} dB  limited ${b.limited.toFixed(1)} dB` +
    (b.loop ? `  loop ${b.loop.start.toFixed(3)}-${b.loop.end.toFixed(3)} s seam ${b.loop.seam} dB` : '') + `  (lag ${b.lag}, r ${b.corr.toFixed(3)})`);
}

function busOf(id) {
  if (id.startsWith('step.') || id.startsWith('thud.')) return 'steps';
  if (id.startsWith('bike.')) return 'bike';
  if (id.startsWith('ui.')) return 'ui';
  return 'ambience';
}

// remove files of sounds that are no longer made
for (const [id, s] of Object.entries(old.sounds ?? {})) if (!sounds[id] && existsSync(join(OUT, s.file))) rmSync(join(OUT, s.file));
const used = new Set(Object.values(RECIPES).map(r => r.src));
const sources = Object.fromEntries([...used].map(id => {
  const { title, author, licence, licenceUrl, page, original } = SOURCES[id];
  return [id, { title, author, licence, licenceUrl, page, ...(original && { original }) }];
}));
const total = Object.values(sounds).reduce((a, s) => a + s.bytes, 0);
writeFileSync(MANIFEST, JSON.stringify({ version: 1, generated: new Date().toISOString(), bytes: total, sources, sounds }, null, 1));
writeCredits(used);
console.log(`sounds: ${Object.keys(sounds).length} files, ${(total / 1024 / 1024).toFixed(2)} MB; CREDITS.md updated`);
