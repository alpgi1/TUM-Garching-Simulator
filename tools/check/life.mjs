// Run after npm run build:web. Uses the same Chromium setup as check/web.mjs.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { serve } from '../web/serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = serve().listen(0, '127.0.0.1');
await once(server, 'listening');
const root = 'http://127.0.0.1:' + server.address().port + '/';
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try {
  const page = await browser.newPage({viewport:{width:1120,height:720}});
  const errors = [];
  page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
  await page.addInitScript(() => Object.defineProperty(window, 'sim', {
    configurable:true, set(v) {
      Object.defineProperty(window,'sim',{value:v,configurable:true});
      queueMicrotask(() => v.app.renderer.setAnimationLoop(null));
    },
  }));
  page.setDefaultTimeout(180000);
  await page.route('https://tum-dev.github.io/**', r => r.abort());
  await page.goto(root + '?preset=low&webgl&debug&life&dpr=.5&sound=0');
  await page.waitForFunction(() => window.sim && document.querySelector('#student-life.open'));
  page.setDefaultTimeout(30000);
  const run = script => page.evaluate(script);
  const shot = async name => {
    if (!process.env.SHOTS) return;
    await page.evaluate(() => Promise.all([...document.querySelectorAll('.overlay.open img[src]')].map(i => i.decode())));
    await page.waitForTimeout(600);
    await page.screenshot({path:process.env.SHOTS + '/' + name + '.jpg',quality:94});
  };
  const click = q => page.locator(q).first().click();
  const open = async k => {
    await run('sim.app.ui.panels.closeAll(); sim.app.life.open()');
    await click('[data-life="' + k + '"]');
  };
  const fit = () => run('[...document.querySelectorAll(".overlay.open > .panel")].every(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().left>=0)');
  await page.waitForFunction(() => [...document.querySelectorAll('.life-picture img')].every(i => i.naturalWidth));
  await shot('hub');
  for (const width of [1120,390,320]) {
    await page.setViewportSize({width,height:720});
    assert.ok(await fit());
    await open('facts');
    await click('.life-nav nav button');
    for (const pick of [1,2,2,1,2]) {
      assert.ok(await fit());
      await click('.life-buttons button:nth-child('+pick+')');
      await click('.life-buttons button');
    }
    assert.equal(await run('sim.app.life.best'),5);
    assert.ok(await fit());
    await click('.life-nav > button');
    if (width===390) await shot('phone');
  }
  await page.setViewportSize({width:1120,height:720});
  await open('mensa');
  await page.waitForFunction(() => document.getElementById('mensa-meet').innerText.includes('unavailable'));
  await click('#mensa-meet .primary');
  await open('passport');
  assert.equal(await page.locator('#passport .editions [aria-current=true]').textContent(),'Hidden places');
  await shot('hidden');
  await click('#passport .track');
  assert.ok(await run('!!sim.app.passport.hidden.active'));
  await open('ersti');
  await shot('first-day');
  await click('#ersti .actions button');
  assert.ok(await run('sim.step(5);sim.app.ersti.active && sim.app.ersti.step === 0'));
  await open('connected');
  assert.ok(await run('sim.step(5);sim.app.player.study.guided && !sim.app.ersti.active'));
  assert.deepEqual(errors,[]);
  console.log('Life · web build, navigation, five features, 320–1120 px, saved quiz score, task switching passed');
} finally {
  await browser.close();
  server.close();
}
