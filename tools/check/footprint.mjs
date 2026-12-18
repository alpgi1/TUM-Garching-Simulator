// npm run build:web, then: node tools/check/footprint.mjs [--preset=high] [--webgpu] [--software] [--size=1920x1080] [--dpr=1]
//
// Loads the production build in Chromium, waits for the progressive tiles, enters the game and reports what a visitor's
// machine pays for it:
//   ram      browser processes' anonymous and shared pages in MiB, per process type (Linux: read from /proc)
//   gpu      buffers and textures three.js tracks on the GPU, in MiB
//   draws    draw calls and thousands of triangles in one frame, split into the camera passes and the shadow cascades
//   js       milliseconds of JavaScript to record one frame, which caps the frame rate on a slow processor
// Set CHROMIUM_PATH to a Chromium or chrome-headless-shell binary. --software adds the flags that make a headless
// Linux machine without a graphics card render through SwiftShader (WebGPU with --webgpu, else WebGL 2); then js and
// the frame time are for that CPU and are only good for comparing two builds, while ram, gpu and draws are exact.
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { serve } from '../web/serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const arg = (name, fallback) => process.argv.find(a => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback;
const flag = name => process.argv.includes(`--${name}`);
const [width, height] = arg('size', '1920x1080').split('x').map(Number);
const preset = arg('preset', 'high'), dpr = +arg('dpr', 1), webgpu = flag('webgpu');

const server = serve().listen(0, '127.0.0.1');
await once(server, 'listening');
const marker = `--footprint-run=${process.pid}`;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: [marker, ...(flag('software') ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : []),
    ...(flag('software') && webgpu ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-webgpu-adapter=swiftshader'] : []),
    '--js-flags=--expose-gc'],
});

function ram() {
  const rows = execSync('ps -eo pid=,ppid=,args=').toString().split('\n').map(l => l.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean)
    .map(m => ({ pid: +m[1], ppid: +m[2], args: m[3] }));
  const tree = new Set([rows.find(r => r.args.includes(marker) && !r.args.includes('--type='))?.pid]);
  for (let grew = true; grew;) { grew = false; for (const r of rows) if (!tree.has(r.pid) && tree.has(r.ppid)) { tree.add(r.pid); grew = true; } }
  const by = {};
  for (const r of rows) if (tree.has(r.pid)) {
    const status = readFileSync(`/proc/${r.pid}/status`, 'utf8'), get = k => +new RegExp(`${k}:\\s+(\\d+)`).exec(status)[1] / 1024;
    const type = /--type=([\w-]+)/.exec(r.args)?.[1] ?? 'browser';
    by[type] = (by[type] ?? 0) + get('RssAnon') + get('RssShmem');
  }
  for (const k in by) by[k] = Math.round(by[k]);
  return { total: Object.values(by).reduce((a, b) => a + b, 0), ...by };
}

try {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr });
  page.setDefaultTimeout(900000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/?preset=${preset}${webgpu ? '' : '&webgl'}`);
  await page.waitForFunction(() => window.sim?.app, null, { polling: 250 });
  await page.waitForFunction(() => { const d = sim.app.delivery; return !d || !d.fast || d.done; }, null, { polling: 500 });
  await page.waitForFunction(() => { const b = document.querySelector('#loading button'); return !b || !b.disabled; }, null, { polling: 250 });
  if (await page.$('#loading button')) await page.click('#loading button');
  await page.waitForFunction(() => !sim.app.paused, null, { polling: 100 });
  await page.waitForTimeout(8000);
  await page.evaluate(() => window.gc?.());
  const report = await page.evaluate(async () => {
    const { app } = sim, r = app.renderer, { gl, device } = r.backend, loop = r.getAnimationLoop(), counts = { scene: 0, shadow: 0, other: 0, tris: 0 };
    r.setAnimationLoop(null);
    await new Promise(res => setTimeout(res, 300));
    const draw = r.backend.draw;
    r.backend.draw = function (ro, c) {
      const calls = c.render.drawCalls, tris = c.render.triangles, out = draw.call(this, ro, c);
      counts[ro.material?.isShadowPassMaterial ? 'shadow' : ro.scene === app.scene ? 'scene' : 'other'] += c.render.drawCalls - calls;
      counts.tris += c.render.triangles - tris;
      return out;
    };
    const frame = () => { const nf = r._nodes.nodeFrame; if (r.info.autoReset) r.info.reset(); nf.update(); r.info.frame = nf.frameId; app.render(); };
    const settle = async () => (gl ? gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)) : device.queue.onSubmittedWorkDone());
    const js = [], wall = [], frames = 5;
    for (const yaw of [0, 120, 240]) {
      sim.look(yaw, 0);
      for (let i = 0; i < 3 + frames; i++) {
        if (i === 3) Object.assign(counts, { scene: 0, shadow: 0, other: 0, tris: 0 });
        app.update(1 / 60);
        const t0 = performance.now();
        frame();
        const t1 = performance.now();
        await settle();
        if (i >= 3) { js.push(t1 - t0); wall.push(performance.now() - t0); }
      }
    }
    r.backend.draw = draw;
    r.setAnimationLoop(loop);
    const median = a => [...a].sort((x, y) => x - y)[a.length >> 1];
    const m = r.info.memory;
    return {
      backend: r.backend.isWebGPUBackend ? 'webgpu' : 'webgl2', canvas: [r.domElement.width, r.domElement.height],
      gpuMiB: Math.round((m.total ?? m.texturesSize) / 1048576), textureMiB: Math.round(m.texturesSize / 1048576),
      lastView: { scene: counts.scene / frames, shadow: counts.shadow / frames, other: counts.other / frames, kTriangles: Math.round(counts.tris / frames / 1000) },
      jsMs: +median(js).toFixed(1), frameMs: +median(wall).toFixed(0),
    };
  });
  console.log(JSON.stringify({ preset, ...report, ramMiB: ram(), errors }, null, 2));
  if (errors.length) process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}
