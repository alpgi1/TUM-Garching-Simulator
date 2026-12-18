import { el } from './panel.js';

// Independent pointers let a player steer, aim and cast at the same time.
export function touchControls({ player, renderer, activities }) {
  const { input } = player;
  const canvas = renderer.domElement;
  const thumb = el('i');
  const stick = el('div#stick', { 'aria-label': 'Drag to move, push farther to run' }, thumb);
  const button = (name, text) => el('button.' + name, { type: 'button' }, text);
  const web = button('cast', 'Swing'), jump = button('jump', 'Jump'), use = button('use', 'Use');
  const action = button('cast', 'Shoot');
  const pad = el('div#touch-pad', {}, stick, web, jump, use, action);
  document.body.append(pad);
  const touch = input.touch = { x: 0, y: 0, run: false, web: false };
  const active = new Map();
  function lift(node, cancelled = true) {
    if (!active.delete(node)) return;
    node.classList.remove('pressed');
    if (node === action) activities?.endAction(cancelled);
    if (node === web) touch.web = false;
    if (node === stick) {
      touch.x = touch.y = 0;
      touch.run = false;
      thumb.style.transform = '';
    }
  }
  function reset() {
    for (const node of active.keys()) lift(node);
    input.look.x = input.look.y = 0;
  }
  touch.reset = reset;
  addEventListener('blur', reset);
  document.addEventListener('visibilitychange', reset);
  matchMedia('(orientation: landscape)').addEventListener('change', reset);
  function bind(node, down, drag) {
    node.addEventListener('pointerdown', e => {
      if ((e.pointerType === 'mouse' && node === canvas) || input.blocked || active.has(node)) return;
      e.preventDefault();
      node.setPointerCapture(e.pointerId);
      active.set(node, e);
      node.classList.add('pressed');
      down?.(e);
    });
    if (drag) node.addEventListener('pointermove', e => {
      const previous = active.get(node);
      if (previous?.pointerId !== e.pointerId) return;
      drag(e, previous);
      active.set(node, e);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      node.addEventListener(type, e => {
        if (active.get(node)?.pointerId === e.pointerId) lift(node, type !== 'pointerup');
      });
    }
  }
  function move(e) {
    const rect = stick.getBoundingClientRect();
    const dx = e.clientX - rect.left - rect.width / 2, dy = e.clientY - rect.top - rect.height / 2;
    const distance = Math.hypot(dx, dy), reach = rect.width * .32;
    const k = Math.min(1, reach / (distance || 1));
    thumb.style.transform = 'translate(' + dx * k + 'px,' + dy * k + 'px)';
    const scale = Math.min(1, Math.max(0, (distance / reach - .14) / .6)) / (distance || 1);
    touch.x = dx * scale;
    touch.y = -dy * scale;
    touch.run = distance > reach * .88;
  }
  bind(stick, move, move);
  bind(canvas, null, (e, prev) => {
    const sensitivity = 3.8 / innerWidth;
    input.look.x += (e.clientX - prev.clientX) * sensitivity;
    input.look.y -= (e.clientY - prev.clientY) * sensitivity;
  });
  bind(action, () => activities?.beginAction());
  bind(web, () => { touch.web = true; });
  bind(use, () => input.press('interact'));
  bind(jump, () => input.press('jump'));
  pad.oncontextmenu = e => e.preventDefault();
  let mode;
  function update() {
    const next = activities?.play ? 'court' : player.lecture?.seated ? 'lab' : player.riding ? 'bike' : player.slide?.active ? 'slide' :
      player.web.on ? 'swing' : player.canSwing ? 'walk' : 'inside';
    if (mode === next) return;
    mode = next;
    action.hidden = mode !== 'court' && mode !== 'lab';
    action.textContent = mode === 'lab' ? 'Lab' : 'Shoot';
    if (action.hidden) lift(action);
    jump.hidden = mode === 'lab';
    web.hidden = !['walk', 'swing'].includes(mode);
    if (web.hidden) lift(web);
    jump.textContent = ({ bike: 'Hop', slide: 'Go', swing: 'Leap' })[mode] || 'Jump';
    use.textContent = mode === 'bike' ? 'Off' : mode === 'slide' ? 'Exit' : 'Use';
    use.hidden = mode === 'swing';
  }
  update();
  return { update };
}
