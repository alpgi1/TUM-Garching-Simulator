// Run with the dev server on port 5391 and Playwright installed, as for views.mjs.
// Add --standalone to test the single HTML file without a server or any extra requests.
// Use --file on systems where the browser permits direct local navigation.
// CHROMIUM_PATH can point at a system Chromium for the WebGL 2 software check.
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 500 } });
  page.setDefaultTimeout(900000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => {
    if (m.type() === 'error' && !m.location().url.endsWith('favicon.ico')) errors.push(m.text());
  });
  // Pause automatic rendering as soon as the debug handle exists so that the
  // simulation starts from the same frame on hardware and software renderers.
  await page.addInitScript(() => {
    Object.defineProperty(window, 'sim', {
      configurable: true,
      set(v) {
        Object.defineProperty(window, 'sim', { value: v, configurable: true });
        queueMicrotask(() => v.app.renderer.setAnimationLoop(null));
      },
    });
  });
  const local = process.argv.includes('--file');
  if (local || process.argv.includes('--standalone')) {
    const path = 'dist/Garching-7.html';
    const url = (local ? pathToFileURL(path).href : 'http://localhost:5391/Garching-7.html') + '?debug&quality=fixed&webgl';
    await page.route(/^https?:/, route => {
      if (!local && route.request().url() === url) return route.fulfill({ path, contentType: 'text/html' });
      errors.push('Unexpected request in the single-file build: ' + route.request().url());
      return route.abort();
    });
    await page.goto(url);
  } else {
    await page.goto('http://localhost:5391/?debug&quality=fixed&webgl&look=autumn');
  }
  await page
    .waitForFunction(() => window.sim || document.querySelector('#loading.error'), null, { polling: 200 })
    .catch(err => {
      throw new Error(errors.join('\n') || err.message);
    });
  assert.deepEqual(errors, []);
  const start = await page.evaluate(() => {
    const { app } = sim;
    app.renderer.setAnimationLoop(null);
    const group = app.scene.getObjectByName('MW • between lectures');
    return [
      sim.where(),
      group.children.filter(o => o.name === 'player').length,
      !!app.avatar.group.getObjectByName('Canvas daypack'),
      !!group.getObjectByName('MW • reflected court'),
    ];
  });
  console.log('Start and cast', start);
  assert.deepEqual(start.slice(1), [12, true, true]);
  await page.keyboard.press('p');
  assert.equal(await page.locator('#mw-stats').isVisible(), true);
  assert.equal(await page.locator('#mw-stats .profiles button').count(), 4);
  await page.keyboard.press('p');
  assert.equal(await page.locator('#mw-stats').isVisible(), false);
  assert.ok(await page.evaluate(() => sim.app.scene.getObjectByName('MW • drifting leaves').count >= 200));
  await page.keyboard.press('t');
  const route = await page.evaluate(() => {
    const frames = [];
    for (let i = 0; i < 30; i++) {
      const me = sim.step(60);
      frames.push([me.x, me.z, me.camera, me.speed, me.grounded]);
    }
    return frames;
  });
  console.table(route);
  const [x, z] = route.at(-1);
  assert.ok(Math.hypot(x - 203.92, z + 274.71) < 0.35, 'the walk must reach the MW canopy');
  assert.ok(route.every(([, , distance, , grounded]) => grounded && distance > 1.35));
  assert.equal(await page.evaluate(() => sim.app.player.input.override), null);
  // Run the same controller at two other fixed time steps. These are simulation checks, not a GPU benchmark.
  for (const hz of [30, 144]) {
    const end = await page.evaluate(rate => {
      document.getElementById('mw-walk').click();
      let minCamera = Infinity;
      for (let frame = 0; frame < 30 * rate; frame++) {
        sim.app.update(1 / rate);
        minCamera = Math.min(minCamera, sim.app.player.follow.dist);
      }
      return { ...sim.where(), minCamera, ended: sim.app.player.input.override === null };
    }, hz);
    console.log('Fixed updates per second', hz, end);
    assert.ok(end.ended && end.grounded && end.minCamera > 1.35);
    assert.ok(Math.hypot(end.x - x, end.z - z) < 0.35);
  }
  await page.evaluate(() => document.getElementById('mw-walk').click());
  await page.evaluate(() => sim.step(90));
  assert.equal(await page.evaluate(() => document.body.classList.contains('guided')), true);
  await page.keyboard.down('a');
  assert.equal(await page.evaluate(() => sim.app.player.input.override), null);
  await page.keyboard.up('a');
  await page.keyboard.press('t');
  await page.evaluate(() => sim.step(3));
  await page.keyboard.press('m');
  assert.equal(await page.evaluate(() => sim.app.paused && sim.app.player.input.override === null), true);
  await page.keyboard.press('Escape');
  const away = await page.evaluate(() => {
    const group = sim.app.scene.getObjectByName('MW • between lectures');
    sim.play([112, 70]);
    sim.step(1);
    const mw = sim.app.models.getObjectByName('model_mw');
    const closedCount = mw.geometry.index.count;
    const off = !group.visible;
    sim.play([222, -271]);
    sim.step(1);
    return (
      off && group.visible && mw.geometry.index.count + group.getObjectByName('MW • reflected court').geometry.index.count === closedCount
    );
  });
  assert.ok(away);
  await page.evaluate(() => sim.app.ui.credits.open());
  await page.waitForFunction(() => document.getElementById('creditspanel').textContent.includes('MW autumn prototype'));
  assert.deepEqual(errors, []);
  console.log('MW tour, interruption and return passed');
} finally {
  await browser.close();
}
