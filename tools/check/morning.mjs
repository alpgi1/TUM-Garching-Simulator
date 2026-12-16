// Run from the paused debug browser in autumn.mjs, with --morning.
// Only change the heading during the race. Translation and collisions use the real controls.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { deskRoute, threshold, limit } from '../../src/autumn/morning.js';
import { fieldSubjects, eyeHeight } from '../../src/autumn/fieldStudy.js';

export async function morning(page) {
  const step = n => page.evaluate(count => sim.step(count), n);
  const inside = () => page.evaluate(() => sim.app.player.lecture.inside);
  async function press(key) {
    await page.keyboard.press(key);
    await step(2);
  }
  async function snap(name) {
    if (!process.env.GARCHING_SHOTS) return;
    await page.locator('.overlay.open').last().evaluate(el => Promise.allSettled(el.getAnimations().map(anim => anim.finished)));
    await page.screenshot({ path: process.env.GARCHING_SHOTS + '/' + name + '.jpg', quality: 94 });
  }
  async function runTo(index) {
    const arrived = await page.evaluate(
      ({ route, index }) => {
        const { player: p, activities: a } = sim.app;
        p.input.held.add('KeyW');
        p.input.held.add('ShiftLeft');
        for (let n = 0; a.run && n < 1900; n++) {
          const t = route[a.run.next],
            dx = t.x - p.body.pos.x,
            dz = t.z - p.body.pos.z;
          if (a.run.next === index && Math.hypot(dx, dz) < 0.85) break;
          p.follow.yaw = Math.atan2(dx, -dz);
          sim.step(1);
        }
        p.input.held.clear();
        sim.step(2);
        return a.run?.next;
      },
      { route: deskRoute, index },
    );
    assert.equal(arrived, index);
  }
  const next = page.locator('#after-class .morning-result .next');
  const visit = page.locator('#after-class .visit');
  const story = page.locator('#desk [aria-keyshortcuts=L]');
  await story.click();
  await snap('chapters');
  await visit.click();
  await step(2);
  assert.ok(await inside());
  assert.equal(await page.evaluate(() => new URL(sim.link()).searchParams.get('visit')), 'mw2001');
  await press('e');
  assert.equal(await inside(), false);
  await press('e');
  assert.ok(await inside());
  assert.equal(
    await page.evaluate(() => {
      sim.app.player.unstuck();
      sim.step(2);
      return sim.app.camera.layers.mask;
    }),
    1,
  );
  await story.click();
  await page.locator('#after-class [data-mode=dash]').click();
  await page.evaluate(seconds => {
    sim.app.activities.run.time = seconds - 0.01;
    sim.step(2);
  }, limit);
  assert.match(await next.innerText(), /Try again/);
  await next.click();
  await runTo(threshold);
  assert.match(await page.locator('#match').innerText(), /lift/);
  await press('e');
  assert.ok(await inside());
  assert.equal(await page.locator('#lecture-hint').isVisible(), false);
  assert.equal(await page.evaluate(() => sim.app.player.canSwing), false);
  await runTo(deskRoute.length - 1);
  assert.match(await page.locator('#match').innerText(), /seat/);
  assert.equal(await page.evaluate(() => sim.app.player.lecture.seated), false);
  await press('e');
  assert.ok(await page.evaluate(() => sim.app.player.lecture.seated && !sim.app.activities.run));
  await step(110);
  assert.match(await next.innerText(), /First light/);
  await next.click();
  const lab = page.locator('#light-lab');
  await snap('light-lab');
  for (const solution of [
    [2, 3],
    [1, 2, 4, 5],
    [0, 1, 3, 4, 5, 6],
  ]) {
    for (const i of solution) await lab.locator('.ll-mirror').nth(i).click();
    await lab.locator('.ll-next').click();
  }
  await step(110);
  assert.match(await next.innerText(), /Field notes/);
  assert.match(await page.locator('#after-class .done-head').innerText(), /12 turns/i);
  await next.click();
  assert.equal(await inside(), false);
  assert.equal(await page.evaluate(() => sim.app.camera.layers.mask), 1);
  // fieldStudy.mjs walks the two physical routes. Here test each shutter with a real frame.
  for (const { spot, focus } of fieldSubjects()) {
    const d = focus.clone().sub(spot);
    const yaw = Math.atan2(d.x, -d.z),
      pitch = Math.atan2(d.y - eyeHeight, Math.hypot(d.x, d.z));
    await page.evaluate(
      ({ spot, yaw, pitch }) => {
        const { player: p } = sim.app;
        p.body.place(spot.x, spot.y, spot.z, yaw);
        p.follow.snap(p.body, yaw, pitch);
        sim.step(3);
      },
      { spot, yaw, pitch },
    );
    assert.equal(await page.locator('#field-study').getAttribute('data-state'), 'ready');
    await page.keyboard.press('z');
    await page.evaluate(() => {
      sim.step(1);
      const a = sim.app;
      a.renderer._nodes.nodeFrame.update();
      a.render();
    });
    await step(66);
  }
  assert.equal(await page.locator('#field-study').count(), 0);
  const prints = page.locator('#after-class .prints a');
  assert.equal(await prints.count(), 3);
  const images = [];
  for (const item of await prints.all()) {
    const [download] = await Promise.all([page.waitForEvent('download'), item.click()]);
    const bytes = await readFile(await download.path());
    assert.ok(bytes.length > 8000 && bytes.readUInt16BE() === 0xffd8);
    assert.ok(images.every(b => !b.equals(bytes)));
    images.push(bytes);
  }
  await snap('field-prints');
  await next.click();
  assert.equal(await page.locator('#after-class .chapter.finished').count(), 3);
  await visit.click();
  await step(3);
  await page.evaluate(() => sim.app.guide.visit('mi'));
  await step(2);
  assert.ok(await page.evaluate(() => !sim.app.player.lecture.inside && sim.app.avatar.group.visible && !sim.app.paused));
  console.log('Free visit, exit, recovery, timeout, race, projector, 3 JPEG downloads and guide reset passed');
}
