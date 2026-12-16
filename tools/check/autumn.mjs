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
  const cover = process.argv.includes('--cover');
  const query = '?' + (cover ? '' : 'debug&') + 'quality=fixed&webgl' + (process.argv.includes('--low') ? '&preset=low' : '');
  if (local || process.argv.includes('--standalone')) {
    const path = 'dist/Garching-Campus.html';
    const url = (local ? pathToFileURL(path).href : 'http://localhost:5391/Garching-Campus.html') + query;
    await page.route(/^https?:/, route => {
      if (!local && route.request().url() === url) return route.fulfill({ path, contentType: 'text/html' });
      errors.push('Unexpected request in the single-file build: ' + route.request().url());
      return route.abort();
    });
    await page.goto(url);
  } else {
    await page.goto('http://localhost:5391/' + query);
  }
  await page
    .waitForFunction(() => window.sim || document.querySelector('#loading.error'), null, { polling: 200 })
    .catch(err => {
      throw new Error(errors.join('\n') || err.message);
    });
  assert.deepEqual(errors, []);
  if (cover) {
    await page.waitForSelector('#loading.ready');
    assert.equal(await page.locator('#loading .print .traveller').count(), 1);
    if (process.env.GARCHING_SHOTS) {
      await page.screenshot({ path: process.env.GARCHING_SHOTS + '/title-screen.jpg', quality: 94 });
    }
    assert.ok(await page.evaluate(() => sim.app.paused && document.fonts.check('575 34px Fraunces')));
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => sim.app.paused), false);
  }
  if (cover && process.env.GARCHING_SHOTS) {
    await page.waitForTimeout(1000);
    await page.screenshot({ path: process.env.GARCHING_SHOTS + '/walk-screen.jpg', quality: 94 });
  }
  await page.keyboard.press('h');
  await page.locator('#campus-menu nav button').first().click();
  assert.ok(await page.evaluate(() => sim.app.ui.fullmap.isOpen));
  await page.keyboard.press('Escape');
  await page.keyboard.press('k');
  await page.waitForSelector('#studio .stand p[hidden]', { state: 'attached' });
  await page.locator('#studio .looks button').nth(1).click();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => sim.app.studio.style.coat), 0);
  await page.keyboard.press('k');
  await page.locator('#studio .looks button').nth(1).click();
  await page.locator('#studio .apply').click();
  assert.equal(await page.evaluate(() => sim.app.avatar.palette[0]), 0xa93d28);
  assert.equal(await page.evaluate(() => sim.app.paused), false);
  console.log('Campus menu, map, studio preview, cancel and apply passed');
  if (process.argv.includes('--swing')) {
    const start = () => page.evaluate(() => { sim.app.guide.visit('mw'); sim.step(3); });
    await start();
    await page.keyboard.press('b');
    await page.keyboard.down('x');
    assert.ok(await page.evaluate(() => { sim.step(37); return sim.app.player.web.on && !sim.app.player.body.grounded; }));
    await page.keyboard.press('Space');
    await page.keyboard.up('x');
    assert.ok(await page.evaluate(() => { sim.step(22); return sim.app.player.body.flying; }));
    await start();
    // The Studio apply button may have been over the dock. Cast onto the scene.
    await page.mouse.move(400, 200);
    assert.ok(await page.evaluate(() => document.elementFromPoint(400, 200) === sim.app.renderer.domElement));
    await page.mouse.down({ button: 'right' });
    await page.evaluate(() => sim.step(8));
    await page.keyboard.press('e');
    assert.ok(await page.evaluate(() => {
      sim.step(2);
      const { player } = sim.app;
      return player.web.on && player.state === 'walk' && !player.calling;
    }));
    await page.mouse.up({ button: 'right' });
    assert.ok(await page.evaluate(() => { sim.step(1); return sim.app.player.body.flying; }));
    await page.keyboard.press('b');
    await start();
    assert.ok(await page.evaluate(() => !sim.app.player.web.on && !sim.app.player.body.flying));
    console.log('Web, jump, mouse, interaction lock and guide reset passed');
  }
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
  const drifting = await page.evaluate(() => sim.app.scene.getObjectByName('MW • drifting leaves').count);
  assert.equal(drifting, process.argv.includes('--low') ? Math.round(230 * 0.42) : 230);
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
      off &&
      group.visible &&
      mw.geometry.index.count + group.getObjectByName('MW • reflected court').geometry.index.count === closedCount
    );
  });
  assert.ok(away);
  await page.keyboard.press('g');
  assert.ok(await page.evaluate(() => sim.app.paused && sim.app.guide.panel.isOpen));
  if (process.argv.includes('--swing')) {
    // The swing reset visited MW. Confirm the guide remembered it, then choose MI.
    assert.equal(await page.locator('#guide [data-visit][aria-pressed=true]').getAttribute('data-visit'), 'mw');
    await page.keyboard.press('ArrowDown');
  }
  for (const mode of ['dusk', 'night']) {
    await page
      .locator('#guide .moments button')
      .nth(mode === 'dusk' ? 1 : 2)
      .click();
    await page.evaluate(() => Promise.all([...document.querySelectorAll('#guide img')].map(img => img.decode())));
    assert.equal(await page.locator('#guide img.on').getAttribute('data-still'), 'assets/autumn/guide/mi-' + mode + '.webp');
    assert.match(await page.locator('#guide .arrive').innerText(), /Reload/);
  }
  await page.keyboard.press('Escape');
  await page.keyboard.press('g');
  assert.match(await page.locator('#guide .arrive').innerText(), /Start here/);
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  const first = await page.evaluate(() => sim.step(18));
  assert.ok(first.grounded && Math.abs(first.y - 6.55) < 0.1 && Math.abs(first.x - 17.84) < 0.05);
  await page.keyboard.press('g');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => sim.app.paused), false);
  const visits = await page.evaluate(async () => {
    const { app } = sim;
    const entries = Array.from(document.querySelectorAll('#guide [data-visit]'));
    await Promise.all([...document.querySelectorAll('#guide img')].map(img => img.decode()));
    return entries.map(row => {
      document.querySelector('#guide-button').click();
      row.click();
      document.querySelector('#guide .arrive').click();
      const p = sim.step(1),
        landed = sim.step(30);
      return [
        row.dataset.visit,
        landed.x,
        landed.y,
        landed.z,
        landed.camera,
        landed.grounded,
        Math.hypot(p.x - landed.x, p.y - landed.y, p.z - landed.z),
        app.paused,
      ];
    });
  });
  console.table(visits);
  assert.equal(visits.length, 8);
  assert.ok(visits.every(([, , , , camera, grounded, drift, paused]) => grounded && camera > 1 && drift < 0.1 && !paused));
  assert.ok(Math.abs(visits.at(-1)[2] - 8.15) < 0.1);
  assert.equal(visits.find(row => row[0] === 'platform')[2], -1.94);
  for (const [x, z] of [
    [261.34, -248.51],
    [243.23, -170.47],
    [220.64, -89.6],
  ]) {
    await page.evaluate(
      ({ x, z }) => {
        sim.app.player.put({ x, y: 2.344, z }, Math.PI, 0);
        sim.step(4);
      },
      { x, z },
    );
    for (const level of [x === 243.23 ? -1.94 : -0.224, 2.344]) {
      assert.ok(await page.isVisible('#platform-note'));
      await page.keyboard.press('e');
      // The C landing regression occurred on frames longer than 150 ms.
      if (x === 220.64 && level > 0) await page.waitForTimeout(220);
      const at = await page.evaluate(() => sim.step(4));
      assert.ok(at.grounded && Math.abs(at.y - level) < 0.02, JSON.stringify({ x, z, level, at }));
    }
  }
  console.log('Eight guide positions and three U6 round trips passed');
  // Exercise composition and cancellation, including the original walk camera.
  await page.evaluate(() => {
    sim.app.guide.visit('platform');
    sim.step(4);
  });
  const photoState = () =>
    page.evaluate(() => {
      const { camera, avatar, paused } = sim.app;
      return [camera.fov, ...camera.quaternion.toArray(), avatar.group.visible, paused];
    });
  const original = await photoState();
  await page.keyboard.press('c');
  assert.equal((await photoState()).at(-1), true);
  await page.locator('#photo button', { hasText: 'Student' }).click();
  await page.locator('#photo button', { hasText: 'Grid' }).click();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('=');
  const posed = await photoState();
  assert.ok(posed[0] < original[0] && !posed.at(-2));
  assert.ok(await page.locator('#photo .finder.grid').count());
  if (process.argv.includes('--photo') || process.argv.includes('--postcard')) {
    const expose = () =>
      page.evaluate(() => {
        const { renderer: r, photo, post } = sim.app;
        for (let j = 0; j < (post.nodes.traa ? 8 : 1); j++) {
          r.info.reset();
          r._nodes.nodeFrame.update();
          r.info.frame = r._nodes.nodeFrame.frameId;
          photo.frame();
        }
      });
    const download = page.waitForEvent('download');
    await page.locator('#photo .take').click();
    await expose();
    const file = await download;
    const { readFileSync } = await import('node:fs');
    const png = readFileSync(await file.path());
    assert.equal(png.subarray(1, 4).toString(), 'PNG');
    assert.ok(png.length > 16000);
    console.log('Camera export', png.readUInt32BE(16), png.readUInt32BE(20), png.length, 'bytes');
    if (process.argv.includes('--postcard')) {
      await page.locator('#photo .card-action').click();
      await expose();
      const ready = '#postcard.open .apply:enabled';
      await page.waitForSelector(ready, { timeout: 60000 });
      const stamps = page.locator('#postcard .inks button');
      assert.deepEqual(await stamps.evaluateAll(els => els.map(el => el.getAttribute('aria-label'))), ['GARCHING', 'MW', 'U6']);
      const proof = () => page.locator('#postcard canvas').evaluate(card => card.toDataURL());
      await stamps.first().click();
      await page.waitForSelector(ready, { timeout: 10000 });
      const mountain = await proof();
      await stamps.last().click();
      await page.waitForSelector(ready, { timeout: 10000 });
      const railway = await proof();
      assert.notEqual(railway, mountain);
      const caption = page.locator('#postcard input');
      assert.equal(await caption.getAttribute('placeholder'), 'U6 platform');
      await caption.fill('Garching’de bir gün');
      assert.ok((await proof()) !== railway);
      await caption.fill('');
      assert.ok((await proof()) === railway);
      const printing = page.waitForEvent('download', { timeout: 30000 });
      await page.locator(ready).click();
      const print = await printing;
      assert.equal(print.suggestedFilename(), 'Garching-Postcard.png');
      const bytes = readFileSync(await print.path());
      assert.equal(bytes.subarray(1, 4).toString(), 'PNG');
      assert.ok(bytes.readUInt32BE(16) > png.readUInt32BE(16) && bytes.readUInt32BE(20) > png.readUInt32BE(20));
      console.log('Postcard with U6 stamp', bytes.readUInt32BE(16), bytes.readUInt32BE(20), bytes.length, 'bytes');
      if (process.env.GARCHING_SHOTS) {
        await print.saveAs(process.env.GARCHING_SHOTS + '/Garching-Kartpostal.png');
        await page.setViewportSize({ width: 1140, height: 710 });
        await page.waitForTimeout(600);
        await page.screenshot({ path: process.env.GARCHING_SHOTS + '/postcard.jpg', quality: 94 });
        await page.setViewportSize({ width: 800, height: 500 });
      }
      await page.keyboard.press('Escape');
      assert.ok(
        await page.evaluate(() => sim.app.ui.panels.top === sim.app.photo.panel && document.activeElement.matches('#photo .finder')),
      );
      assert.deepEqual(await photoState(), posed);
    }
  }
  await page.keyboard.press('Escape');
  assert.deepEqual(await photoState(), original);
  console.log('Photo controls and camera restoration passed');
  if (process.argv.includes('--passport')) {
    const stamps = () => page.evaluate(() => [...sim.app.passport.book.earned].sort());
    assert.deepEqual(await stamps(), ['maple', 'rail']);
    await page.keyboard.press('j');
    await page.locator('#passport [data-stamp=lunch]').click();
    await page.locator('#passport .apply').click();
    const landing = await page.evaluate(() => {
      sim.step(2);
      return sim.drive(6, { y: 1, run: true }, { fps: 30 });
    });
    assert.ok(Math.abs(landing.y - 8.15) < 0.02);
    await page.evaluate(() => {
      sim.app.guide.visit('terrace');
      sim.step(3);
    });
    await page.keyboard.press('c');
    await page.keyboard.press('=');
    await page.keyboard.press('Escape');
    await page.evaluate(() => {
      sim.bike([293.2, -320], { yaw: -171.45 });
      sim.ride(16, { push: 1, run: true }, { fps: 30 });
      sim.bike([278.36, -222], { yaw: 8.6 });
      sim.ride(5, { push: 1, run: true }, { fps: 30 });
      sim.app.guide.visit('mi');
      sim.step(5);
      sim.slide(0, { at: 25, fps: 60 });
    });
    assert.deepEqual(await stamps(), ['chute', 'lens', 'lunch', 'maple', 'pedal', 'rail']);
    await page.keyboard.press('j');
    assert.equal(await page.locator('#passport .earned').count(), 6);
    assert.equal(await page.locator('#passport .earned:focus').getAttribute('data-stamp'), 'chute');
    await page.keyboard.press('Escape');
    await page.keyboard.press('k');
    await page.locator('#studio .looks button').last().click();
    await page.locator('#studio .apply').click();
    assert.equal(await page.evaluate(() => sim.app.studio.style.trim), 1);
    console.log('Six campus stamps and the Summit pack passed');
  }
  if (process.argv.includes('--print')) {
    const { readFileSync } = await import('node:fs');
    await page.keyboard.press('k');
    await page.locator('#studio .poster').click();
    await page.waitForSelector('#artprint .apply:enabled', { timeout: 60000 });
    const mode = page.locator('#artprint .sizes button');
    for (const [i, title] of ['Poster', 'Desktop', 'Phone'].entries()) {
      await mode.nth(i).click();
      const printing = page.waitForEvent('download', { timeout: 60000 });
      await page.locator('#artprint .apply').click();
      const file = await printing;
      assert.equal(file.suggestedFilename(), 'Garching-' + title + '.png');
      const data = readFileSync(await file.path());
      assert.equal(data.subarray(1, 4).toString(), 'PNG');
      assert.deepEqual([data.readUInt32BE(16), data.readUInt32BE(20)], i === 2 ? [1440, 2560] : [3200, 2000]);
      assert.ok(data.length > 1000000);
      if (process.env.GARCHING_SHOTS) await file.saveAs(process.env.GARCHING_SHOTS + '/' + file.suggestedFilename());
    }
    await page.keyboard.press('Escape');
    assert.ok(await page.evaluate(() => sim.app.ui.panels.top.id === 'studio' && document.activeElement.matches('#studio .poster')));
    await page.keyboard.press('Escape');
    assert.ok(await page.evaluate(() => !sim.app.paused));
    console.log('Poster, desktop and phone PNGs passed');
  }
  if (process.argv.includes('--activities')) {
    await page.keyboard.press('h');
    await page.locator('#campus-menu nav button').filter({ hasText: 'After class' }).click();
    assert.equal(await page.locator('#after-class .date').count(), 5);
    await page.locator('#after-class .challenge').nth(1).click();
    await page.evaluate(() => sim.step(3));
    for (let shot = 1; shot <= 5; shot++) {
      await page.keyboard.down('z');
      await page.evaluate(() => sim.step(43));
      await page.keyboard.up('z');
      assert.equal(await page.evaluate(() => sim.app.activities.play.shots), shot);
      await page.evaluate(() => sim.step(190));
      if (shot < 5) assert.equal(await page.evaluate(() => sim.app.activities.play.points), 2 * shot);
    }
    assert.match(await page.locator('#match').innerText(), /10 pts/);
    await page.keyboard.press('l');
    assert.match(await page.locator('#after-class .challenge').nth(1).innerText(), /10 pts/);
    await page.locator('#after-class .challenge').first().click();
    await page.evaluate(() => sim.step(2));
    assert.equal(await page.evaluate(() => sim.app.activities.run.next), 0);
    await page.keyboard.press('l');
    const before = await page.evaluate(() => sim.app.activities.run.time);
    await page.evaluate(() => sim.step(3));
    assert.equal(await page.evaluate(() => sim.app.activities.run.time), before);
    await page.locator('#after-class .date').nth(2).click();
    assert.equal(await page.evaluate(() => sim.app.activities.run), null);
    assert.ok(await page.evaluate(() => sim.where().z > 75 && sim.where().z < 90));
    console.log('After class, basketball, local score, dash pause and calendar visits passed');
  }
  if (process.argv.includes('--morning')) {
    const { morning } = await import('./morning.mjs');
    await morning(page);
  }
  if (process.argv.includes('--pgdp')) {
    const { checkExam } = await import('./pgdp.mjs');
    await checkExam(page);
  }
  await page.evaluate(() => sim.app.ui.credits.open());
  await page.waitForFunction(() => document.getElementById('creditspanel').textContent.includes('MW autumn prototype'));
  assert.deepEqual(errors, []);
  console.log('MW tour, interruption and return passed');
} finally {
  await browser.close();
}
