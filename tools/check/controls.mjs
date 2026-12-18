// CHROMIUM_PATH=/usr/bin/chromium node tools/check/controls.mjs after build:release.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { liveServer } from '../../dist/release/server.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const server = liveServer({ origin: '' }).listen(0, '127.0.0.1');
await once(server, 'listening');
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(240000);
  // Advance the real simulation explicitly even on a slow software renderer.
  await page.addInitScript(() => Object.defineProperty(window, 'sim', {
    configurable: true,
    set(v) {
      Object.defineProperty(window, 'sim', { value: v });
      queueMicrotask(() => v.app.renderer.setAnimationLoop(null));
    },
  }));
  await page.goto('http://127.0.0.1:' + server.address().port + '/?preset=low&webgl&quality=fixed');
  await page.locator('#loading.ready').waitFor();
  await page.keyboard.press('Enter');
  await page.locator('#loading').waitFor({ state: 'detached' });
  const hint = page.locator('#hint');
  const guide = page.locator('#swing-guide');
  const step = n => page.evaluate(count => sim.step(count), n);
  const capture = async name => {
    if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/' + name + '.jpg', quality: 92 });
  };
  const strip = async key => {
    assert(await hint.isVisible());
    assert.equal(await hint.evaluate(el => getComputedStyle(el).opacity), '1');
    const keys = await hint.locator('kbd:visible').allTextContents();
    assert(keys.includes(key), key + ' missing from ' + keys + ' at width ' + page.viewportSize().width);
    const rect = await hint.boundingBox(), desk = await page.locator('#desk').boundingBox();
    assert(rect.x >= 0 && rect.x + rect.width <= page.viewportSize().width && rect.y + rect.height < desk.y,
      JSON.stringify({viewport: page.viewportSize(), rect, desk}));
  };
  await strip('X');
  if (process.env.SHOT_DIR) {
    await step(10);
    await page.evaluate(() => sim.app.render());
  }
  await capture('walk');
  await page.keyboard.press('b');
  await step(1);
  assert(!await hint.isVisible() && await guide.isVisible());
  assert.match(await guide.innerText(), /Hold X/);
  await page.keyboard.press('b');
  await page.keyboard.down('x');
  await step(30);
  assert(await page.evaluate(() => sim.app.player.web.on));
  assert.match(await guide.innerText(), /Space.*leap/);
  await page.keyboard.up('x');
  await step(1);
  assert(!await page.evaluate(() => sim.app.player.web.on));
  // Put the walker back on the ground before mounting. E is locked mid-flight.
  await page.evaluate(() => {
    sim.app.guide.visit('mw');
    sim.step(10);
    sim.mount();
  });
  await step(2);
  await strip('Q');
  assert(!(await hint.textContent()).includes('Web swing'));
  if (process.env.SHOT_DIR) await page.evaluate(() => sim.app.render());
  await capture('bike');
  await page.keyboard.press('e');
  await step(120);
  assert.equal(await page.evaluate(() => sim.app.player.state), 'walk');
  await page.keyboard.down('w');
  await step(8);
  await page.keyboard.up('w');
  await page.mouse.click(420, 220);
  await page.evaluate(() => document.exitPointerLock());
  await page.keyboard.press('h');
  assert(!await hint.isVisible());
  await page.keyboard.press('Escape');
  await step(250);
  for (const width of [1280, 768, 720, 620, 390, 320]) {
    await page.setViewportSize({width, height: 720});
    await capture('controls-' + width);
    await strip('X');
    await strip('B');
  }
  assert.deepEqual(errors, []);
  console.log('Walk, aim, cast, release, bike, menu, pointer and six screen widths passed');
} finally {
  await browser?.close();
  server.close();
}
