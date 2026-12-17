// Browser regression for the real player/camera/panel hand-off.
// CHROMIUM_PATH=/usr/bin/chromium node tools/check/autumn.mjs --pgdp
import assert from 'node:assert/strict';
import { NF, SF } from '../../src/world/magistrale.js';
import { computerPlace as seat } from '../../src/autumn/rechnerDesks.js';
import { RECHNER } from '../../src/world/rechner.js';

export async function checkExam(page) {
  const step = n => page.evaluate(n => sim.step(n), n);
  const walk = async points => {
    const ok = await page.evaluate(points => {
      const { player: p } = sim.app;
      p.input.held.add('KeyW');
      p.input.held.add('ShiftLeft');
      for (const [x, z] of points) {
        let i = 0;
        for (; i < 320; i++) {
          const dx = x - p.body.pos.x,
            dz = z - p.body.pos.z;
          if (Math.hypot(dx, dz) < 0.12) break;
          p.follow.yaw = Math.atan2(dx, -dz);
          sim.step(1);
        }
        if (i === 320) return sim.where();
      }
      p.input.held.clear();
      sim.step(30);
      return true;
    }, points);
    assert.equal(ok, true, 'Blocked on the way to the laptop or exit: ' + JSON.stringify(ok));
  };
  const press = key => page.keyboard.press(key);
  const cue = page.locator('#pg-route');
  const input = page.locator('#pgdp textarea');
  const results = page.locator('#pgdp .pg-output');
  const panel = page.locator('#pgdp.open');
  const desk = NF.w(seat.standU, seat.v);
  const aisle = NF.w(seat.standU, -15.15);
  const east = RECHNER.doors[1].u;
  const enter = NF.w(east, -15.15);
  const lobby = NF.w(east, -9);
  await press('l');
  await page.locator('#after-class .mi-cafe').click();
  await walk([SF.w(31.68, 4.21)]);
  assert.match(await cue.innerText(), /directions/);
  await press('e');
  await step(3);
  assert.match(await cue.innerText(), /double doors/);
  await walk([lobby, enter, aisle, desk]);
  assert.ok(await page.evaluate(() => sim.app.player.study.inside));
  assert.match(await cue.innerText(), /Take the PGdP/);
  await press('e');
  await step(23);
  assert.ok(await page.evaluate(() => sim.app.camera.fov < 40 && !sim.app.avatar.group.visible && sim.app.player.input.blocked));
  await step(41);
  assert.equal(await panel.count(), 1);
  assert.ok(await page.evaluate(() => sim.app.paused));
  await press('Control+Enter');
  assert.match(await results.innerText(), /2\/3 passed/);
  await input.fill('');
  await input.pressSequentially('// pkwrlefj');
  assert.equal(await page.locator('.overlay.open').count(), 1);
  assert.ok(await page.evaluate(() => sim.app.player.study.seated && !sim.app.player.free && !sim.app.player.input.held.size));
  await input.fill('return seats');
  await page.locator('#pgdp .pg-submit').click();
  assert.match(await results.innerText(), /Line 2/);
  await press('Escape');
  assert.ok(await page.evaluate(() => !document.activeElement.closest('#pgdp')));
  await step(2);
  assert.ok(
    await page.evaluate(
      () =>
        !sim.app.paused &&
        !sim.app.player.study.seated &&
        !sim.app.player.input.blocked &&
        sim.app.avatar.group.visible &&
        sim.app.camera.fov >= 60,
    ),
  );
  await press('e');
  await step(64);
  assert.equal(await panel.count(), 1);
  assert.equal(await input.inputValue(), 'return seats');
  await input.fill('return Math.max(0, seats - students);');
  await page.locator('.pg-run').click();
  assert.match(await results.innerText(), /3\/3 examples passed/);
  await page.locator('.pg-submit').click();
  assert.match(await results.innerText(), /10\/10/);
  assert.equal(await page.evaluate(() => sim.app.connected.linked), true);
  assert.match(await results.innerText(), /0 free seats for 921 bookings/);
  await page.locator('.pg-finish').click();
  await step(3);
  assert.ok(
    await page.evaluate(
      () => sim.app.player.study.passed && !sim.app.player.study.seated && !sim.app.player.study.guided && !sim.app.paused,
    ),
  );
  await walk([aisle, enter, lobby]);
  assert.ok(await page.evaluate(() => !sim.app.player.study.inside));
  await press('l');
  assert.match(await page.locator('.pg-exam').innerText(), /PASSED/);
  await page.locator('.pg-exam').click();
  await step(3);
  assert.match(await cue.innerText(), /double doors/);
  assert.ok(await page.evaluate(() => sim.app.player.study.guided));
  await press('l');
  await page.locator('#after-class .end').click();
  await step(2);
  assert.ok(await page.evaluate(() => !sim.app.player.study.guided && !sim.app.player.input.blocked));
  // Once linked, the Life shortcut opens the front row, with the player's
  // seat included. Five seconds later, standing up frees one more seat.
  await page.evaluate(() => sim.app.connected.open());
  await step(2);
  assert.deepEqual(await page.evaluate(() => sim.app.connected.reading), { seats: 894, students: 921, free: 0, linked: true });
  assert.ok(await page.evaluate(() => {
    const { scene, camera } = sim.app;
    const board = scene.getObjectByName('MW 2001 • PGdP Connected');
    return board?.layers.test(camera.layers) && board.children[0].material.map.isCanvasTexture;
  }));
  await step(300);
  assert.equal(await page.evaluate(() => sim.app.connected.reading.students), 877);
  await press('e');
  await step(2);
  assert.equal(await page.evaluate(() => sim.app.connected.reading.free), 18);
  assert.ok(await page.locator('#pg-board').isHidden());
  await page.evaluate(() => sim.app.player.lecture.leave());
  console.log('MI café, walk to PGdP, laptop, submission, replay and the MW 2001 reservation display passed');
}
