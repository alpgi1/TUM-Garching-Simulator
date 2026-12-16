// A photographic index of playable views. The stills are from the game itself.
import { DefaultLoadingManager } from 'three/webgpu';
import { el } from '../ui/panel.js';
import { moments, momentIndex, atMoment, stillFor } from './lighting.js';
import { stops } from '../world/stops.js';

export function campusGuide(app) {
  const { player, ui } = app;
  const { panels } = ui;
  const destinations = stops.filter(s => (s.id !== 'mi' || app.slides) && (s.id !== 'platform' || player.station));
  const title = el('h2'),
    area = el('span'),
    tip = el('p'),
    count = el('span.page-count');
  const cover = el('div.guide-cover');
  const initialMoment = momentIndex(new URLSearchParams(location.search));
  let moment = initialMoment;
  const action = el('strong', {}, 'Start here');
  const toggleTime = moments.map(([label, time], i) =>
    el(
      'button',
      {
        type: 'button',
        'aria-label': label + ' at ' + time + ' on 15 October',
        onclick: () => chooseTime(i),
      },
      label,
      el('small', {}, time),
    ),
  );
  const times = el('div.moments', { role: 'group', 'aria-label': 'Light on 15 October' }, toggleTime);
  function chooseTime(i) {
    moment = i;
    for (const { s, photo } of pages) {
      const path = stillFor(s, i);
      if (photo.dataset.still === path) continue;
      photo.dataset.still = path;
      photo.src = DefaultLoadingManager.resolveURL('./' + path);
    }
    toggleTime.forEach((b, n) => b.setAttribute('aria-pressed', String(i === n)));
    action.textContent = moment === initialMoment ? 'Start here' : 'Reload at ' + moments[moment][1];
  }
  function start() {
    if (moment !== initialMoment) location.assign(atMoment(location.href, selected.id, moment));
    else visit(selected);
  }
  const jump = el('button.arrive', { onclick: start }, action, el('span', { 'aria-hidden': 'true' }));
  const close = el('button.close', { onclick: () => panel.close(), 'aria-label': 'Close guide' }, '×');
  const trigger = el(
    'button#guide-button',
    { 'aria-keyshortcuts': 'G', 'aria-haspopup': 'dialog', onclick: toggle },
    el('kbd', {}, 'G'),
    'Explore campus',
  );
  let selected = destinations.find(s => s.id === 'mi') ?? destinations[0];
  const pages = destinations.map((s, i) => {
    const row = el(
      'button',
      {
        'data-visit': s.id,
        onclick: () => select(s),
        onfocus: () => select(s),
      },
      el('span', {}, String(i + 1).padStart(2, '0')),
      s.title,
    );
    const photo = el('img', { alt: '', decoding: 'async' });
    cover.append(photo);
    return { s, row, photo };
  });
  const list = el(
    'div.guide-list',
    {},
    pages.map(p => p.row),
  );
  const panel = panels.create({
    id: 'guide',
    pause: true,
    content: el(
      'div.panel',
      {},
      el(
        'section',
        {},
        cover,
        el('header', {}, el('b', {}, 'Garching'), count),
        el('div.guide-caption', { 'aria-live': 'polite' }, area, title, tip, jump),
      ),
      el(
        'nav',
        { 'aria-label': 'Campus stops' },
        el('h3', {}, 'Campus guide'),
        close,
        times,
        list,
        el('footer', {}, '↑ ↓  Browse', el('span', {}, 'Enter  Start'), 'Esc  Close'),
      ),
    ),
    onOpen() {
      panel.root.inert = false;
      chooseTime(initialMoment);
      select(selected, true);
    },
    onClose() {
      panel.root.inert = true;
      if (document.activeElement && panel.root.contains(document.activeElement)) document.activeElement.blur();
    },
  });
  panel.root.setAttribute('aria-label', 'Campus guide');
  panel.root.inert = true;
  document.body.append(trigger);
  function toggle() {
    if (panel.isOpen) return panel.close();
    if (player.input.blocked || player.slide?.active) return;
    trigger.blur();
    panel.open();
  }
  function select(s, focus = false) {
    selected = s;
    title.textContent = s.title;
    tip.textContent = s.tip;
    area.textContent = s.area;
    count.textContent = [destinations.indexOf(s) + 1, pages.length].map(x => String(x).padStart(2, '0')).join(' / ');
    for (const entry of pages) {
      const on = entry.s === s;
      entry.row.setAttribute('aria-pressed', String(on));
      entry.photo.classList.toggle('on', on);
      entry.row.tabIndex = on ? 0 : -1;
      if (on && focus) entry.row.focus();
    }
  }
  function visit(s) {
    if (!s || player.slide?.active) return false;
    selected = s;
    panel.close();
    player.follow.want = 3.45;
    player.safe.clear();
    const spot = s.y == null ? app.world.freeSpot(s.x, s.z, 0.33, 1.8) : s;
    player.put(spot, s.yaw, s.pitch);
    return true;
  }
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input,textarea,select,[contenteditable]')) return;
    if (e.code === 'KeyG' && !e.repeat) return toggle();
    if (panels.top !== panel) return;
    const i = destinations.indexOf(selected);
    const timeKey = toggleTime.indexOf(e.target);
    if (timeKey >= 0 && ['ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
      const button = toggleTime[(timeKey + (e.code === 'ArrowLeft' ? -1 : 1) + moments.length) % moments.length];
      button.focus();
      button.click();
      return;
    }
    if (e.code === 'Enter' && e.target !== close && timeKey < 0) {
      e.preventDefault();
      if (!e.repeat) start();
    }
    if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.code)) {
      e.preventDefault();
      const step = ['ArrowDown', 'ArrowRight'].includes(e.code) ? 1 : -1;
      const n = pages.length;
      select(destinations[e.code === 'Home' ? 0 : e.code === 'End' ? n - 1 : (i + step + n) % n], true);
    }
    if (e.code === 'Tab') {
      e.preventDefault();
      const order = [pages[i].row, ...toggleTime, jump, close];
      order[(order.indexOf(document.activeElement) + (e.shiftKey ? order.length - 1 : 1)) % order.length].focus();
    }
  });
  return { panel, visit: id => visit(destinations.find(s => s.id === id)) };
}
