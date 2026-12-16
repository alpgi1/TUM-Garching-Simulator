// listen.mjs: the scripted 30 s walk (tools/check/soundscape.mjs: a footway onto a lawn, the Mensa's courtyard at
// lunch, down the stairs of U6 exit A while a train comes in) rendered to a WAV file, to be listened to.
//
//   node tools/serve.mjs 5394 &   then   node tools/check/listen.mjs [--port 5394] [--out .snaps/b4b3-walk.wav]
//
//   CHROMIUM_PATH=/usr/bin/chromium node tools/check/listen.mjs --port 5391 --scene west
//   --scene walk (default), west or east. The latter two use the MI slide desk previews.
//
// The director runs here in Node on the real CollisionWorld with the browser's Body and Avatar; its commands, frame by
// frame, are played by src/audio/engine.js on an OfflineAudioContext in headless Chromium (suspended at every frame
// to apply the next one), and the rendered stereo comes back as a 16-bit WAV. It also prints the loudness of each part
// and any sample step that stands out like a click.
import { slidePreview } from '../../src/audio/preview.js';
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ROOT, loadScene, scriptedWalk } from './soundscape.mjs';
import { decode, mono } from '../sounds/decode.mjs';
import * as D from '../sounds/dsp.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const args = process.argv.slice(2), flag = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const mode = flag('--scene','walk');
if (!['walk','west','east'].includes(mode)) throw new Error('Expected --scene walk, west or east');
const port = flag('--port', '5394'), out = join(ROOT, flag('--out', '.snaps/b4b3-' + mode + '.wav'));
const DT = 1 / 30;
const frames = [];
if (mode === 'walk') {
  scriptedWalk(loadScene(), { dt: DT, onFrame: (t, state, frame, w) => {
    const yaw = w.body.yaw;
    frames.push({ t, ear: state.ear, fwd: { x: Math.sin(yaw), y: 0, z: -Math.cos(yaw) }, frame });
  } });
} else {
  const east = mode === 'east', slide = slidePreview(east ? 1 : 0, east);
  for (let i=0; i<30/DT; i++) {
    const frame = slide.tick(DT);
    if (!frame) break;
    frames.push({ t: i*DT, ear: { x:0, y:1.6, z:0 }, fwd: { x:0, y:0, z:-1 }, frame });
  }
  if (!frames.length || frames.length >= 30/DT) throw new Error('Invalid slide duration');
  frames.push({t: frames.length*DT, ear: frames[0].ear, fwd: frames[0].fwd, frame:{ events:[], beds:{}, reverb:0 }});
}
const SECONDS = frames.length * DT;
console.log(`${frames.length} frames, ${frames.reduce((n, f) => n + f.frame.events.length, 0)} one-shots`);

// --- the sound, in Chromium
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error' && !m.location().url.endsWith('/favicon.ico')) errors.push(m.location().url + ' ' + m.text()); });
await page.goto(`http://localhost:${port}/assets/sounds.json`);
const t0 = Date.now();
const wav = await page.evaluate(async ({ frames, seconds }) => {
  const { AudioEngine } = await import('/src/audio/engine.js');
  const manifest = await (await fetch('/assets/sounds.json')).json();
  const sr = 48000, ctx = new OfflineAudioContext(2, Math.ceil(sr * (seconds + 1)), sr);
  const engine = new AudioEngine(manifest, { ctx, base: '/assets/sounds/' });
  await engine.load();
  const apply = f => { engine.listen(f.ear, f.fwd, { x: 0, y: 1, z: 0 }); engine.frame(f.frame); };
  apply(frames[0]);
  for (const f of frames.slice(1)) ctx.suspend(f.t).then(() => { apply(f); ctx.resume(); });
  const buffer = await ctx.startRendering();
  // 16-bit PCM WAV, base64
  const n = buffer.length, ch = [buffer.getChannelData(0), buffer.getChannelData(1)], bytes = new Uint8Array(44 + n * 4), v = new DataView(bytes.buffer);
  const text = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  text(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); text(8, 'WAVE'); text(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); text(36, 'data'); v.setUint32(40, n * 4, true);
  let clipped = 0;
  for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) { const s = ch[c][i]; if (Math.abs(s) >= 1) clipped++; v.setInt16(44 + i * 4 + c * 2, Math.max(-1, Math.min(1, s)) * 32767, true); }
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return { b64: btoa(bin), clipped, errors: engine.errors, info: engine.info() };
}, { frames, seconds: SECONDS });
await browser.close();
if (errors.length || wav.errors.length) console.log('errors:\n' + [...errors, ...wav.errors].join('\n'));
if (errors.length || wav.errors.length || wav.clipped) process.exitCode = 1;
mkdirSync(dirname(out), { recursive: true });
const bytes = Buffer.from(wav.b64, 'base64');
writeFileSync(out, bytes);
console.log(`rendered in ${((Date.now() - t0) / 1000).toFixed(1)} s: ${out} (${(bytes.length / 1e6).toFixed(1)} MB), ${wav.clipped} clipped samples, ` +
  `${wav.info.started} one-shots played, at most ${wav.info.peak} voices`);

// --- how loud each part is
const { sampleRate, channels } = await decode(bytes), x = mono(channels);
for (const [name, a, b] of mode !== 'walk' ? [[mode + ' slide', 0, Math.ceil(SECONDS)]] : [['footway, then the lawn', 0, 9], ['the Mensa courtyard at lunch', 9, 17], ['exit A: the top, then down the stairs as a train comes in', 17, 23], ['exit A: on the landing', 23, 30]]) {
  const L = D.loudness(x.subarray(Math.round(a * sampleRate), Math.round(b * sampleRate)), sampleRate);
  console.log(`  ${String(a).padStart(2)}-${String(b).padEnd(2)} s  ${name.padEnd(58)} ${L.integrated.toFixed(1)} LUFS, peak ${L.truePeak.toFixed(1)} dBTP`);
}

// --- clicks: a sample step more than 6 times the 98th percentile of the steps in the 40 ms around it (and above 0.01)
const W = Math.round(0.02 * sampleRate), steps = new Float32Array(x.length), clicks = [];
for (let i = 1; i < x.length; i++) steps[i] = Math.abs(x[i] - x[i - 1]);
for (let b = W; b < x.length - W; b += W) {
  const win = Array.from(steps.subarray(b - W, b + W)).sort((p, q) => p - q), ref = win[Math.floor(win.length * 0.98)] + 1e-6, top = win.at(-1);
  if (top > 6 * ref && top > 0.01) clicks.push(`${(b / sampleRate).toFixed(2)} s`);
}
console.log(`click suspects: ${clicks.length}${clicks.length ? ` (${clicks.slice(0, 20).join(', ')})` : ''}`);
