// npm run build:web then CHROMIUM_PATH=/usr/bin/chromium node tools/check/web.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { serve } from '../web/serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = serve().listen(0, '127.0.0.1');
await once(server, 'listening');
const root = 'http://127.0.0.1:' + server.address().port + '/';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
try {
  const page = await browser.newPage({ viewport: { width: 720, height: 450 } });
  page.setDefaultTimeout(1800000);
  const errors = [],
    requests = new Map();
  page.on('pageerror', e => {
    errors.push(e.message);
    console.error(e.message, e.stack?.slice(0, 320));
  });
  page.on('console', m => {
    if (m.type() === 'error' || /unavailable|keeping initial/i.test(m.text())) {
      console.error(m.text().slice(0, 300));
      errors.push(m.text());
    }
  });
  page.on('response', r => {
    const u = new URL(r.url()),
      h = r.headers();
    if (!r.ok()) errors.push(u.pathname + ' ' + r.status());
    if (!h['cache-control']?.includes(u.pathname === '/' ? 'no-store' : 'immutable')) errors.push('cache ' + u.pathname);
    requests.set(u.pathname, Number(h['content-length']));
  });
  // Hold all refinements until the first frame and a real web cast succeed.
  await page.addInitScript(() => {
    Object.defineProperty(window, 'sim', {
      configurable: true,
      set(v) {
        Object.defineProperty(window, 'sim', { value: v, configurable: true });
        const d = v.app.delivery,
          start = d.start.bind(d);
        d.start = async opts => {
          await new Promise(resolve => (window.releaseTiles = resolve));
          await start(opts);
        };
        queueMicrotask(() => v.app.renderer.setAnimationLoop(null));
      },
    });
  });
  await page.goto(root + '?preset=low&webgl&quality=fixed');
  await page.waitForFunction(() => window.releaseTiles || document.querySelector('#loading.error'), null, { polling: 500 });
  assert.deepEqual(errors, []);
  const before = await page.evaluate(() => {
    const { delivery: d, world, models } = sim.app;
    return {
      chunks: world.chunks.length,
      visible: models.children.length,
      pending: d.pending.length,
      ready: document.querySelector('#loading').classList.contains('ready'),
    };
  });
  const bytes = () => [...requests.values()].reduce((a, b) => a + b, 0);
  const boot = bytes();
  console.log('First playable', before, boot, 'encoded bytes', requests.size, 'requests');
  assert.ok(before.pending > 0 && before.ready);
  await page.keyboard.press('Enter');
  await page.keyboard.down('x');
  const cast = await page.evaluate(() => {
    sim.step(30);
    return sim.app.player.web.on && !sim.app.player.body.grounded;
  });
  assert.ok(cast, 'swing in first view');
  await page.keyboard.up('x');
  await page.evaluate(() => {
    sim.step(1);
    sim.app.guide.visit('mi');
    window.releaseTiles();
  });
  await page.waitForFunction(() => sim.app.delivery.done, null, { polling: 300 });
  const after = await page.evaluate(() => {
    const { delivery: d, world, models, buildings, manifest } = sim.app;
    sim.app.guide.visit('mi');
    sim.step(12);
    return {
      chunks: world.chunks.length,
      visible: models.children.length,
      missing: manifest.survey.filter(m => !models.getObjectByName('model_' + m.id)).map(m => m.id),
      tiles: buildings.children.length,
      expected: manifest.buildings.chunks.length,
      pending: d.pending.length,
      failed: d.failed,
      grounded: sim.app.player.body.grounded,
    };
  });
  console.log('Restored', after, bytes(), 'encoded bytes');
  assert.deepEqual(after.failed, []);
  assert.equal(after.pending, 0);
  assert.equal(after.tiles, after.expected);
  assert.ok(after.chunks > before.chunks && after.visible > before.visible && after.grounded);
  assert.deepEqual(after.missing, []);
  await page.evaluate(async () => {
    const app = sim.app;
    app.render();
    const gl = app.renderer.backend.gl;
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  });
  if (process.env.WEB_SHOT) await page.screenshot({ path: process.env.WEB_SHOT, type: 'jpeg', quality: 90 });
  assert.deepEqual(errors, []);
  assert.ok(boot <= 5000000, 'initial response bodies exceed 5 MB');
  console.log('First swing, distance queue, full-detail render and response headers passed');
} finally {
  await browser.close();
  server.close();
}
