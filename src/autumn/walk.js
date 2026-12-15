// A short, interruptible walk from the approach around Buren's frame to the MW doors.
// Drive the ordinary walking controller (including collision, follow camera and footsteps).
import { el } from '../ui/panel.js';

const deg = Math.PI / 180;
const ease = (a, b, t) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

export function guidedWalk(player, dom) {
  const { input, follow, body } = player;
  const trigger = el('button#mw-walk', { type: 'button', onclick: toggle }, el('kbd', {}, 'T'), el('span', {}, 'Walk to MW · 30 s'));
  const label = trigger.lastChild;
  document.body.append(trigger);
  document.body.classList.add('autumn');
  let elapsed = null;
  const controls = { x: 0, y: 0, run: false };
  function stop() {
    if (elapsed === null) return;
    if (input.override === controls) input.override = null;
    elapsed = null;
    label.textContent = 'Walk to MW · 30 s';
    document.body.classList.remove('guided');
    trigger.style.removeProperty('--progress');
  }
  function toggle() {
    trigger.blur();
    if (elapsed !== null) return stop();
    if (input.blocked || player.state !== 'walk' || player.slide?.active || player.free) return;
    follow.want = 3.45;
    player.place(242.8, -275.16, -94 * deg, 1 * deg);
    elapsed = 0;
    label.textContent = 'End walk';
    document.body.classList.add('guided');
  }
  player.onPlace(stop);
  addEventListener('keydown', e => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || input.blocked) return;
    if (e.code === 'KeyT') toggle();
    else if (e.code !== 'Tab' && e.code !== 'KeyP') stop();
  });
  input.on('map', stop);
  dom.addEventListener('pointerdown', stop);
  dom.addEventListener('wheel', stop);
  return dt => {
    trigger.hidden = player.free || player.state !== 'walk' || !!player.slide?.active || input.blocked;
    if (elapsed === null) return;
    if (trigger.hidden || input.look.x || input.look.y) return stop();
    elapsed += dt;
    if (elapsed >= 30 - 1e-8) return stop();
    trigger.style.setProperty('--progress', (elapsed / 30) * 100 + '%');
    const { x, z } = body.pos;
    const turn = ease(220, 205, x);
    follow.yaw = (-100 - 9 * ease(230, 216, x) + 26 * ease(216, 207, x)) * deg;
    follow.pitch = (1 + 3 * ease(222, 212, x) - 3 * turn) * deg;
    follow.idle = 0;
    const aimZ = -275.16 + 3.26 * ease(226.2, 218, x) - 2.81 * ease(218, 205, x - 1.6);
    const dx = Math.max(-1.65, Math.min(0, 203.92 - x)),
      dz = aimZ - z;
    const speed = Math.min(1, elapsed * 2) * Math.min(1, Math.hypot(dx, dz) * 1.6);
    const bearing = Math.atan2(dx, -dz) - follow.yaw;
    controls.x = Math.sin(bearing) * speed;
    controls.y = Math.cos(bearing) * speed;
    input.override = controls;
  };
}
