// A fresh guest follows an actual private link through the pass screen.
// The host stays connected while Chromium loads the progressive campus.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import WebSocket from 'ws';
import { liveServer } from '../../dist/release/server.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const pass = randomBytes(18).toString('base64url');
const server = liveServer({ betaCode: pass, origin: '' }).listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;
let host, browser;
try {
  const auth = await fetch(origin, {
    method: 'POST', headers: { origin }, body: new URLSearchParams({ pass }), redirect: 'manual',
  });
  assert.equal(auth.status, 303);
  const cookie = auth.headers.get('set-cookie').split(';')[0];
  host = new WebSocket(origin.replace('http:', 'ws:') + '/live', { origin, headers: { cookie } });
  await once(host, 'open');
  host.send(JSON.stringify({ type: 'join', room: 'create' }));
  const [data] = await once(host, 'message');
  const { room } = JSON.parse(data);
  assert.match(room, /^[A-Za-z0-9_-]{16}$/);
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--use-angle=swiftshader', '--disable-gpu-compositing', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const page = await browser.newPage({ viewport: { width: 1100, height: 760 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(240000);
  await page.addInitScript(() => Object.defineProperty(window, 'sim', {
    configurable: true,
    set(v) {
      Object.defineProperty(window, 'sim', { value: v });
      queueMicrotask(() => v.app.renderer.setAnimationLoop(null));
    },
  }));
  await page.goto(origin + '/?skip=1#room=' + room);
  await page.getByLabel('Beta pass').fill(pass);
  await page.getByRole('button', { name: /Enter campus/ }).click();
  await page.locator('#online input').waitFor();
  assert.equal(await page.locator('#online input').inputValue(), room);
  assert(await page.evaluate(() => sim.app.delivery.fast && sim.app.online.invited));
  await page.locator('#online .join').click();
  await page.waitForFunction(() => sim.app.online.state.people.length === 2, null, { timeout: 16000 });
  assert.equal(await page.evaluate(() => sim.app.online.state.room), room);
  assert.equal(new URL(page.url()).hash, '');
  assert.deepEqual(errors, []);
  console.log('Invitation survived admission. Two people in the private room. Room code removed from address bar.');
} finally {
  await browser?.close();
  host?.terminate();
  server.disconnectAll();
  server.close();
}
