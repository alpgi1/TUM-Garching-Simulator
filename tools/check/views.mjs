// views.mjs: screenshots of the running app from given cameras, in a headless browser without a GPU. Used to compare a
// model with photos taken from the same place, and for the player-camera screenshots at the end of a batch.
//
//   npm run dev &                                   (or node tools/serve.mjs 5401 for a second copy)
//   node tools/check/views.mjs out/prefix views.json [--port 5391] [--size 1600x1000] [--t 14:30] [--query swing]
//   node tools/check/views.mjs out/prefix '[{"name":"front","go":[x,z],"h":1.6,"yaw":40,"pitch":5,"fov":50}]'
//
// Each view is either
//   { name, go: [x, z] | [x, y, z], h, yaw, pitch, fov }   the free camera: h above the ground (or y absolute), fov vertical
//   { name, play: [x, z], yaw, pitch, drive: [seconds, { x, y, run }] }   the player with the follow camera behind
//   { name, sim: [[method, ...args], ...] }    calls on window.sim in turn, e.g. a swing frame by frame with ?swing:
//        [["play", [x, z], { "yaw": 0 }], ["swing", { "hold": 0.4, "release": false }], ["freeze"]]
// and writes <prefix>-<name>.png. Yaw 0 = north, 90 = east; pitch up is positive. --query adds URL options.
//
// Without a GPU, WebGPU loses its device, so this renders the WebGL 2 fallback in software (SwiftShader): slow (a few
// seconds a frame) but faithful enough for shapes, materials and ground. It says nothing about frame time.
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const args = process.argv.slice(2), flag = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args.splice(i, 2)[1]; };
const port = flag('--port', '5391'), [w, h] = flag('--size', '1600x1000').split('x').map(Number), t = flag('--t', null), query = flag('--query', '');
const [prefix, spec] = args;
if (!prefix || !spec) { console.log('usage: node tools/check/views.mjs out/prefix views.json|JSON [--port 5391] [--size 1600x1000] [--t hh:mm] [--query swing]'); process.exit(1); }
const views = JSON.parse(existsSync(spec) ? readFileSync(spec, 'utf8') : spec);

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: w, height: h } });
page.setDefaultTimeout(300000);                              // software rendering is slow when the machine is busy
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(`http://localhost:${port}/?debug&quality=fixed&dpr=1&webgl${t ? `&t=${t}` : ''}${query ? `&${query}` : ''}`);
await page.waitForFunction(() => window.sim, null, { timeout: 240000 });
await page.waitForTimeout(5000);
for (const v of views) {
  const out = await page.evaluate(v => {
    let out;
    if (v.sim) for (const [method, ...a] of v.sim) out = window.sim[method](...a);
    else if (v.play) { window.sim.play(v.play, { yaw: v.yaw, pitch: v.pitch }); if (v.drive) window.sim.drive(...v.drive); }
    else window.sim.go(v.go, { h: v.h, yaw: v.yaw ?? 0, pitch: v.pitch ?? 0, fov: v.fov });
    for (const id of ['hud', 'hint']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
    return out;
  }, v);
  if (v.sim) console.log(v.name, JSON.stringify(out));
  await page.waitForTimeout(v.wait ?? 6000);                 // shadows, streaming and the temporal passes settle
  await page.screenshot({ path: `${prefix}-${v.name}.png`, timeout: 300000 });   // software rendering on a busy machine is slow
  console.log('shot', `${prefix}-${v.name}.png`);
}
if (errors.length) console.log('page errors:\n' + [...new Set(errors)].slice(0, 10).join('\n'));
await browser.close();
