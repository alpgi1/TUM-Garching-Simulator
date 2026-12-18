// CHROMIUM_PATH=/usr/bin/chromium node tools/check/mobile.mjs after build:release.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
import { liveServer } from '../../dist/release/server.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const server = liveServer({ origin: '', analytics: { key: randomBytes(24).toString('hex') } }).listen(0, '127.0.0.1');
await once(server, 'listening');
const url = 'http://127.0.0.1:' + server.address().port;
const portrait = { width: 390, height: 844 }, landscape = { width: 844, height: 390 };
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const options = { viewport: portrait, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
  const page = await browser.newPage(options);
  const errors = [];
  const events = [];
  page.on('request', req => {
    if (req.url() === url + '/events') events.push(req.postDataJSON());
  });
  page.on('pageerror', e => { errors.push(e.message); console.error(e.message, e.stack?.slice(0,200)); });
  page.on('console', m => { if (m.type()==='error') console.error(m.text().slice(0,200)); });
  page.setDefaultTimeout(12000);
  const capture = async name => {
    if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/' + name + '.jpg', scale:'css', quality:92 });
  };
  await page.addInitScript(() => Object.defineProperty(window, 'sim', {
    configurable: true,
    set(v) {
      Object.defineProperty(window, 'sim', { value:v });
      queueMicrotask(() => v.app.renderer.setAnimationLoop(null));
    },
  }));
  await page.goto(url + '/?utm_source=linkedin');
  await page.waitForLoadState('networkidle');
  assert.deepEqual(events[0]?.flags, ['touch', 'linkedin']);
  const gate = page.locator('#phone-entry'), play = gate.locator('.play');
  await gate.waitFor();
  await capture('portrait');
  assert.match(await gate.innerText(), /Turn your phone/);
  assert(!await play.isVisible());
  assert.equal(await page.locator('#app canvas').count(), 0);
  await page.setViewportSize(landscape);
  await play.waitFor();
  await capture('landscape');
  if (process.argv.includes('--gate')) {
    for (const [width,height] of [[568, 320], [667, 375], [844, 390], [932, 430], [1024, 768]]) {
      await page.setViewportSize({width,height});
      for (const target of [play, gate.locator('.copy')]) {
        const box = await target.boundingBox();
        assert(box && box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height,
          JSON.stringify({width,height,box}));
      }
    }
    await page.setViewportSize(landscape);
    // A WebView can expose the WebGL interface while denying the context.
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type,...args) {
        return type === 'webgl2' ? null : get.call(this,type,...args);
      };
    });
    await page.reload();
    await play.tap();
    await page.locator('.phone-failed').waitFor();
    assert.match(await gate.innerText(), /computer/);
    await page.addInitScript(() => { window.DecompressionStream = undefined; });
    await page.reload();
    await page.locator('.phone-failed').waitFor();
    await capture('fallback');
    assert.match(await gate.innerText(), /computer/);
    await gate.locator('.copy').tap();
    assert(await gate.locator('input').isVisible() || (await gate.innerText()).includes('Link copied'));
    assert.equal(await page.locator('#app canvas').count(), 0);
    assert(events.some(e => e.flags.includes('failed')));
    console.log('Mobile gating and unsupported device passed');
  } else {
    await play.tap();
    console.log('Starting mobile render');
    await page.waitForFunction(() => !document.querySelector('#loading') || document.querySelector('.phone-failed'), null, {timeout:210000});
    assert(!await gate.isVisible(), await gate.innerText());
    assert.equal(await page.evaluate(() => sim.app.renderer.getPixelRatio()), 1);
    await capture('mobile');
    assert(events.some(e => e.flags.includes('play')));
    console.log('Mobile frame and DPR passed');
    const step = n => page.evaluate(n => sim.step(n), n);
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints});
    const point = async (selector, id) => {
      const b = await page.locator(selector).boundingBox();
      return {x:b.x+b.width/2,y:b.y+b.height/2,id};
    };
    const stick = await point('#stick',1), cast = await point('#touch-pad .cast:not([hidden])',2);
    const look = {x:460,y:138,id:3};
    await touch('touchStart',stick);
    stick.y -= 40;
    await touch('touchMove',stick);
    await touch('touchStart',stick,cast);
    assert(await page.evaluate(() => {
      const {input} = sim.app.player;
      return input.web && input.run && input.move.y > .9;
    }));
    await step(18);
    assert(await page.evaluate(() => sim.app.player.web.on));
    await touch('touchEnd');
    await step(2);
    assert(await page.evaluate(() => !sim.app.player.web.on && !sim.app.player.input.move.y));
    await touch('touchStart',look);
    await touch('touchMove',{...look,x:530});
    await touch('touchEnd');
    assert(await page.evaluate(() => sim.app.player.input.look.x > 0));
    await page.locator('#touch-pad .jump').tap();
    await page.locator('#touch-pad .use').tap();
    assert(await page.evaluate(() => ['jump','interact'].every(key => sim.app.player.input.pressed(key,Infinity))));
    await touch('touchStart',stick);
    await touch('touchCancel');
    assert(await page.evaluate(() => !sim.app.player.input.move.y));
    await page.setViewportSize(portrait);
    await gate.waitFor();
    await page.setViewportSize(landscape);
    await gate.waitFor({state:'hidden'});
    await page.locator('#guide-button').tap();
    assert(!await page.locator('#touch-pad').isVisible());
    await page.evaluate(() => Promise.all(document.getAnimations().filter(a => a.transitionProperty === 'opacity').map(a => a.finished)));
    await capture('explore');
    await page.locator('#guide .close').tap();
    await page.evaluate(() => {sim.app.activities.start('court'); sim.step(5);});
    const shoot = await point('#touch-pad button.cast:not([hidden])', 5);
    await touch('touchStart',shoot);
    await step(30);
    await touch('touchEnd');
    assert(await page.evaluate(() => sim.app.activities.play.shots === 1));
    assert.deepEqual(errors,[]);
    console.log('Touch movement, swing, camera, use, jump, cancellation, rotation and menu passed');
  }
} finally {
  await browser?.close();
  server.close();
}
