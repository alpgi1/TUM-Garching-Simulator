// Run against the built site. Time advances in the real Node server. Only the
// expensive presentation loop is stopped, not the two browsers' game physics.
import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { liveServer } from '../live/server.mjs';
import { courses } from '../../src/online/courses.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const betaCode = randomBytes(20).toString('base64url');
const server = liveServer({ origin: '', betaCode }).listen(0, '127.0.0.1');
await once(server, 'listening');
const root = 'http://127.0.0.1:' + server.address().port + '/';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: [
    '--use-angle=' + (process.env.ANGLE || 'swiftshader'),
    '--disable-gpu-compositing',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
  ],
});
const errors = [];
async function launch() {
  const page = await browser.newPage({ viewport: { width: 980, height: 680 } });
  page.setDefaultTimeout(480000);
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message, e.stack?.slice(0, 350));
  });
  page.on('console', m => {
    if (m.text().startsWith('Race sample:')) console.log(m.text());
  });
  await page.addInitScript(() =>
    Object.defineProperty(window, 'sim', {
      configurable: true,
      set(v) {
        Object.defineProperty(window, 'sim', { value: v, configurable: true });
        queueMicrotask(() => v.app.renderer.setAnimationLoop(null));
      },
    }),
  );
  await page.goto(root + '?preset=low&webgl&debug&sound=0&dpr=.55');
  await page.getByLabel('Beta pass').fill(betaCode);
  await Promise.all([
    page.waitForResponse(r => r.request().isNavigationRequest() && r.request().method() === 'GET' && r.ok(), { timeout: 30000 }),
    page.getByRole('button', { name: /Enter campus/ }).click(),
  ]);
  console.log('Browser admitted');
  await page.waitForFunction(() => window.sim && !document.querySelector('#loading'));
  page.setDefaultTimeout(40000);
  await page.evaluate(async () => {
    await sim.app.renderer.setAnimationLoop(null);
    window.o = sim.app.online;
  });
  return page;
}
const wait = (p, s) => p.waitForFunction(s, null, { polling: 100 });
const open = (p) => p.evaluate(() => o.open());
const click = (p, s) =>
  p
    .locator('#online ' + s)
    .first()
    .click();
const shot = async (p, id, render = false) => {
  if (!process.env.SHOTS) return;
  if (render)
    await p.evaluate(() => {
      sim.step(16);
      const a = sim.app;
      a.renderer._nodes.nodeFrame.update();
      a.render();
      const gl = a.renderer.backend.gl;
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    });
  await p.waitForTimeout(500);
  await p.screenshot({ path: process.env.SHOTS + '/' + id + '.jpg', quality: 94, timeout: 120000 });
};
try {
  const pair = await Promise.all([launch(), launch()]);
  const [a, b] = pair;
  const both = (fn) => Promise.all(pair.map(fn));
  await both(open);
  await shot(a, 'join');
  await both((p) => click(p, '.public'));
  await both((p) => wait(p, 'o.state.people.length===2 && o.state.people.every(e=>e.mode)'));
  console.log('Public', await a.evaluate('o.state.people.map(p=>p.name)'));
  await shot(a, 'public');
  await click(a, '.signals button');
  await wait(b, 'o.state.people.some(p=>p.emote==="Hi!")');
  await a.evaluate('sim.step(12)');
  assert.equal(await a.evaluate('sim.app.scene.getObjectByName("Online • students").children.length'), 1);
  await shot(a, 'peer', true);
  await open(a);
  await click(a, '.create');
  await wait(a, 'o.state.room && o.state.room!=="public"');
  await wait(b, 'o.state.people.length===1');
  const code = await a.evaluate('o.state.room');
  await click(b, '.leave');
  await b.fill('#online input', root + '?skip=1#room=' + code);
  await click(b, '.join');
  await both((p) => wait(p, 'o.state.people.length===2'));
  const ids = await both((p) => p.evaluate('o.state.id'));
  server.disconnectAll();
  await both((p) => wait(p, 'o.state.status==="reconnecting"'));
  await both((p) => wait(p, 'o.state.status==="live"&&o.state.people.length===2'));
  assert.deepEqual(await both((p) => p.evaluate('o.state.id')), ids);
  console.log('Private room + reconnect OK');
  for (const kind of ['bike', 'foot']) {
    await both(open);
    await click(a, '.offer-' + kind);
    await click(b, '.accept');
    await click(a, '.start');
    await both((p) => wait(p, 'o.state.race?.phase==="go"'));
    console.log('Racing', kind);
    await both((p) =>
      p.evaluate((points) => {
        const { player } = sim.app;
        player.input.held.add('KeyW');
        player.input.held.add('ShiftLeft');
        let last = performance.now(), elapsed = 0, nextLog = 0;
        const timer = setInterval(() => {
          const race = o.state.race;
          const r = race?.runners.find((p) => p.id === o.state.id);
          if (!r || r.out || r.ms != null || race.phase !== 'go') {
            player.input.held.clear();
            clearInterval(timer);
            return;
          }
          const t = points[r.next],
            p = player.body.pos;
          if (!player.riding) player.follow.yaw = Math.atan2(t.x - p.x, p.z - t.z);
          const now = performance.now();
          const dt = Math.min(0.1, (now - last) / 1000);
          sim.app.update(dt);
          elapsed += dt;
          if (now > nextLog) {
            console.log('Race sample:', race.kind, r.next, Math.round(elapsed), p.x.toFixed(1), p.z.toFixed(1), player.state, player.input.held.has('KeyW'));
            nextLog = now + 5000;
          }
          last = now;
        }, 33);
      }, courses[kind].points),
    );
    await both((p) => p.waitForFunction('o.state.race?.phase==="done"', null, { timeout: 105000, polling: 200 }));
    const [x, y] = await both((p) => p.evaluate('o.state.race.runners'));
    console.log(kind, x);
    assert.deepEqual(x, y);
    assert.ok(x.length === 2 && x.every((r) => r.next === 5 && r.ms > 0));
  }
  await open(a);
  await shot(a, 'score');
  assert.deepEqual(errors, []);
  console.log('Two independent browsers completed both courses');
} finally {
  await browser.close();
  server.disconnectAll();
  server.close();
}
