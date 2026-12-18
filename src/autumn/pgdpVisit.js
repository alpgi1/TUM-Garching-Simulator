// The approach is continuous from the concourse. During the laptop close-up
// only the camera moves into the chair. Keep the walker in the clear aisle.
import { el } from '../ui/panel.js';
import { NF, SF, FLOOR } from '../world/magistrale.js';
import { RECHNER, inRechner } from '../world/rechner.js';
import { computerPlace as seat } from './rechnerDesks.js';
import { pgdp } from './pgdp.js';

const east = RECHNER.doors[1].u;
const [eyeX, eyeZ] = NF.w(seat.u, seat.v);
const [pickupX, pickupZ] = SF.w(31.68, 4.21);
const passKey = 'garching.pgdp.freeSeats.v1';
const deg = Math.PI / 180;

export function pgdpVisit(app, store, available, say) {
  const { player, camera, ui } = app;
  const { body, input, follow } = player;
  const title = el('strong'),
    detail = el('span'),
    arrow = el('span.arrow', { 'aria-hidden': 'true' }, '↑');
  const cue = el('div#pg-route', { hidden: true }, arrow, el('div', {}, title, detail));
  document.body.append(cue);
  let guided = false,
    passed = false,
    seated = false,
    intro = 0,
    cooldown = 0;
  try {
    passed = store?.getItem(passKey) === '1';
  } catch {}

  function getUp() {
    if (!seated) return;
    seated = false;
    document.body.classList.remove('pg-seated');
    input.block(ui.panels.any);
    if (!player.free) {
      player.avatar.group.visible = true;
      follow.snap(body, follow.yaw, follow.pitch);
    }
  }
  const exam = pgdp(app, {
    onWin() {
      getUp();
      guided = false;
      passed = true;
      try {
        store?.setItem(passKey, '1');
      } catch {}
      cooldown = 4;
      say('PGdP passed　·　10 / 10', 'Java practice complete', cooldown);
    },
    onQuit() {
      getUp();
    },
  });
  function reset() {
    exam.close();
    getUp();
    guided = false;
    cooldown = 0;
    cue.hidden = true;
  }
  function start(mode) {
    const coffee = mode === 'coffee',
      visit = mode === 'rechnerhalle';
    const [x, z] = coffee ? SF.w(36, -1.7) : visit ? NF.w(35.84, -15.1) : NF.w(east, -8.5);
    player.safe.clear();
    player.put({ x, y: FLOOR, z }, (coffee ? SF.deg - 146 : visit ? NF.deg - 49 : NF.deg) * deg, coffee ? 0.025 : -0.035);
    guided = mode === 'pgdp';
  }
  function onFoot() {
    return (
      !player.free &&
      player.state === 'walk' &&
      !player.calling &&
      !player.web.on &&
      !player.slide?.active &&
      !player.lecture.inside &&
      !body.flying &&
      body.grounded &&
      Math.abs(body.pos.y - FLOOR) < 0.2
    );
  }
  function bySeat(u, v) {
    return u > seat.u + 0.12 && u < RECHNER.east && Math.abs(v - seat.v) < 1.33;
  }
  function byCounter() {
    return Math.hypot(body.pos.x - pickupX, body.pos.z - pickupZ) < 1.5;
  }
  function nearDoor(u, v) {
    return Math.abs(v - RECHNER.front) < 3 && RECHNER.doors.some(d => Math.abs(u - d.u) < 1.58);
  }
  function interact() {
    if (!available() || !onFoot() || input.blocked) return;
    const [u, v] = NF.l(body.pos.x, body.pos.z);
    if (bySeat(u, v)) {
      cue.hidden = true;
      seated = true;
      intro = 0;
      body.vel.set(0, 0, 0);
      input.block(true);
      document.body.classList.add('pg-seated');
      return 'pgdp';
    }
    if (byCounter() || inRechner(body.pos) || nearDoor(u, v)) {
      guided = true;
      cooldown = 0;
      return 'rechnerhalle';
    }
  }
  function closeup(dt) {
    if (ui.panels.top?.id === 'pgdp') return;
    if (ui.panels.any || player.free) return getUp();
    intro += dt;
    player.avatar.group.visible = false;
    camera.position.set(eyeX, FLOOR + seat.eye, eyeZ);
    camera.rotation.set(seat.pitch, -seat.yaw, 0, 'YXZ');
    // Keep the entire display in frame on a phone in portrait orientation.
    camera.fov = Math.max(29, Math.min(76, 35 / camera.aspect)) + 11 * Math.max(0, 1 - intro / 0.68) ** 2;
    camera.updateProjectionMatrix();
    if (intro >= 1.05) exam.open();
  }
  function prompt(label, hint, target) {
    if (input.touch) {
      label = label.replace(/^E　/, 'Use　');
      hint = hint.replace(/^E　/, 'Use　');
    }
    if (title.textContent !== label) title.textContent = label;
    if (detail.textContent !== hint) detail.textContent = hint;
    cue.hidden = false;
    arrow.hidden = !target;
    if (target) {
      const [x, z] = NF.w(...target);
      const bearing = Math.atan2(x - body.pos.x, body.pos.z - z) - follow.yaw;
      arrow.style.transform = 'rotate(' + bearing + 'rad)';
    }
  }
  function update(dt) {
    if (seated) return closeup(dt);
    if (cooldown > 0) cooldown -= dt;
    if (!available() || !onFoot() || input.blocked || cooldown > 0) {
      cue.hidden = true;
      return;
    }
    const [u, v] = NF.l(body.pos.x, body.pos.z);
    if (guided && (Math.abs(u - east) > 24 || v > 13 || v < RECHNER.back - 1)) guided = false;
    if (bySeat(u, v)) return prompt('E　·　Take the PGdP exam', 'Laptop 1-6-1　 /　 Java');
    if (!guided) {
      if (byCounter()) return prompt('MI café　·　PGdP today', 'E　 Get directions to the exam');
      if (nearDoor(u, v) || inRechner(body.pos)) return prompt('Rechnerhalle　·　00.05.011', 'E　 Find the PGdP laptop');
      cue.hidden = true;
      return;
    }
    // Turn inside the cross aisle, past both door leaves. Bring walkers
    // who went down another row back to the nearest end of the desks.
    if (v >= RECHNER.front) {
      const door = nearDoor(u, v) && u < 27 ? RECHNER.doors[0].u : east;
      return prompt('PGdP　·　Rechnerhalle', 'Walk through the double doors', [
        door,
        Math.abs(u - door) > 1 ? RECHNER.front + 1.6 : -14.9,
      ]);
    }
    if (v > -14.08 && u < seat.standU - 1.25) return prompt('PGdP　·　Entrance aisle', 'Walk past the doors', [u, -15.2]);
    if (u < seat.standU - 0.73) {
      const cross = v < -22 ? -28.49 : -15.27;
      const col = Math.abs(v - cross) > 0.94 ? u : seat.standU;
      return prompt('PGdP　·　Laptop 1-6-1', 'Follow the aisle to row 6', [col, cross]);
    }
    prompt('PGdP　·　Laptop 1-6-1', 'Look for the open laptop', [seat.standU, seat.v]);
  }
  return {
    start,
    interact,
    update,
    reset,
    get guided() {
      return guided;
    },
    get passed() {
      return passed;
    },
    get seated() {
      return seated;
    },
    get inside() {
      return inRechner(body.pos);
    },
  };
}
