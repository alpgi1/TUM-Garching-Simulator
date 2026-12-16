// Reproduce the 14 outdoor and building stills for G with the dev server
// running. The platform is enclosed and shares a single view at all hours.
// Run this explicitly to regenerate the assets. Routine tests are read-only.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { stops } from '../../src/world/stops.js';
import { moments } from '../../src/autumn/lighting.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const dir = 'assets/autumn/guide';
mkdirSync(dir, { recursive: true });
try {
  for (const [name, time] of moments.slice(1)) {
    const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
    page.setDefaultTimeout(900000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => {
      if (m.type() === 'error' && !m.location().url.endsWith('favicon.ico')) errors.push(m.text());
    });
    await page.addInitScript(() => {
      Object.defineProperty(window, 'sim', {
        configurable: true,
        set(api) {
          Object.defineProperty(window, 'sim', { value: api, configurable: true });
          queueMicrotask(() => api.app.renderer.setAnimationLoop(null));
        },
      });
    });
    await page.goto('http://localhost:5391/?debug&quality=fixed&dpr=1&webgl&preset=medium&aa=smaa&t=' + time);
    await page.waitForFunction(() => window.sim || document.querySelector('#loading.error'), null, { polling: 200 });
    assert.deepEqual(errors, []);
    for (const stop of stops) {
      if (stop.id === 'platform') continue;
      const url = await page.evaluate(id => {
        const { app } = sim,
          r = app.renderer;
        if (!app.guide.visit(id)) throw Error(id);
        const p = sim.step(3);
        if (!p.grounded) throw Error(id + ' is off the ground');
        r.info.reset();
        const nf = r._nodes.nodeFrame;
        nf.update();
        r.info.frame = nf.frameId;
        app.render();
        return r.domElement.toDataURL('image/webp', 0.92);
      }, stop.id);
      assert.deepEqual(errors, []);
      assert.ok(url.startsWith('data:image/webp;base64,'));
      const file = dir + '/' + stop.id + '-' + name.toLowerCase() + '.webp';
      writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
      console.log(file);
    }
    await page.close();
  }
} finally {
  await browser.close();
}
