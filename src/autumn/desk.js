import { el } from '../ui/panel.js';

// Keyboard shortcuts and the bottom action strip. Only one notebook
// can be active, including while a photo or the full map owns the controls.
export function deskPanel(app, { id, title, key, label, content, onOpen, onClose, onKey }) {
  const {
    player,
    ui: { panels },
  } = app;
  let desk = document.getElementById('desk');
  if (!desk) {
    desk = el('nav#desk', { 'aria-label': 'Student life' });
    document.body.append(desk);
  }
  const trigger = el('button', { 'aria-keyshortcuts': key, 'aria-haspopup': 'dialog', onclick: toggle }, el('kbd', {}, key), label);
  desk.append(trigger);
  const panel = panels.create({
    id,
    content,
    pause: true,
    onOpen() {
      panel.root.inert = false;
      onOpen?.();
      (content.querySelector('button[aria-pressed=true]') ?? content.querySelector('button:not([disabled])'))?.focus({
        preventScroll: true,
      });
    },
    onClose() {
      panel.root.inert = true;
      onClose?.();
    },
  });
  panel.root.setAttribute('aria-label', title);
  panel.root.inert = true;
  panel.root.classList.add('notebook');
  function toggle() {
    if (panel.isOpen) return panels.top.close();
    if (player.input.blocked || player.slide?.active || player.free) return;
    trigger.blur();
    panel.open();
  }
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input,textarea,select,[contenteditable]')) return;
    if (e.code === 'Key' + key && !e.repeat) return toggle();
    if (panels.top !== panel) return;
    if (e.code === 'Tab') {
      const order = [...content.querySelectorAll('button:not([disabled])')].filter(el => el.getClientRects().length);
      const i = order.indexOf(document.activeElement);
      e.preventDefault();
      order[(i + (e.shiftKey ? -1 : 1) + order.length) % order.length].focus();
    } else onKey?.(e);
  });
  return { panel, trigger, toggle };
}
