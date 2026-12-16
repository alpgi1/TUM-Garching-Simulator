import { DefaultLoadingManager } from 'three/webgpu';
import { el } from '../ui/panel.js';
import { deskPanel } from './desk.js';
import { journal, tasks } from './journal.js';
import { printStamp } from './stamps.js';
import { stops } from '../world/stops.js';
import { stillFor, momentIndex } from './lighting.js';

const stampImage = t => el('span.stamp', { innerHTML: printStamp(t) });
export function passport(app) {
  const { player } = app;
  let selected = 0,
    showTime = 0;
  const toast = el('div#new-stamp', { role: 'status', hidden: true });
  document.body.append(toast);
  const book = journal(player, (id, n) => {
    selected = tasks.findIndex(t => t.id === id);
    const t = tasks[selected];
    toast.replaceChildren(
      stampImage(t),
      el(
        'div',
        {},
        el('small', {}, n === tasks.length ? 'PASSPORT COMPLETE' : 'STAMP ' + n + ' / ' + tasks.length),
        el('strong', {}, t.title),
        el('span', {}, n === tasks.length ? 'New outfit in the studio' : 'J   Open passport'),
      ),
    );
    showTime = 4.8;
    trigger.classList.add('new');
  });
  if (player.station) player.station.onTransfer = book.transfer;
  const images = tasks.map(t => {
    const s = stops.find(stop => stop.id === t.stop);
    const img = el('img', { alt: '', decoding: 'async' });
    return { s, img };
  });
  const direction = el('p'),
    title = el('h3'),
    place = el('small'),
    note = el('span'),
    count = el('b');
  const tiles = tasks.map((t, i) =>
    el('button', { 'data-stamp': t.id, onclick: () => choose(i) }, stampImage(t), el('span.name', {}, t.title)),
  );
  const start = el('button.apply', {
    onclick: () => {
      const stop = tasks[selected].stop;
      panel.close();
      app.guide.visit(stop);
    },
  });
  const cover = el(
    'section.story',
    {},
    el(
      'div.window',
      {},
      images.map(x => x.img),
    ),
    el('div.caption', {}, place, title, direction, start),
  );
  const ribbon = el('div.reward', {}, note);
  const content = el(
    'div.panel',
    {},
    el(
      'section.book',
      {},
      el('header', {}, el('small', {}, 'BETWEEN LECTURES'), count),
      el('h2', {}, 'Campus passport'),
      el('div.stamp-grid', {}, tiles),
      ribbon,
    ),
    cover,
    el('button.close', { 'aria-label': 'Close passport', onclick: () => panel.close() }, '×'),
  );
  const { panel, trigger } = deskPanel(app, {
    id: 'passport',
    title: 'Campus passport',
    key: 'J',
    label: 'Passport',
    content,
    onOpen() {
      trigger.classList.remove('new');
      toast.hidden = true;
      showTime = 0;
      count.textContent = book.earned.size + ' / ' + tasks.length;
      const complete = book.earned.size === tasks.length;
      note.textContent = complete ? 'Summit unlocked   ·   Open the studio with K' : 'Collect all six for the Summit outfit';
      if (!book.stored) note.textContent += '  ·  Session only';
      ribbon.classList.toggle('complete', complete);
      choose(selected);
    },
    onKey(e) {
      const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: 3, ArrowUp: -3 }[e.code];
      if (!delta) return;
      e.preventDefault();
      choose((selected + delta + tiles.length) % tiles.length);
      tiles[selected].focus();
    },
  });
  function choose(index) {
    selected = index;
    const t = tasks[index],
      done = book.earned.has(t.id);
    const { s, img } = images[index];
    if (!img.hasAttribute('src'))
      img.src = DefaultLoadingManager.resolveURL('./' + stillFor(s, momentIndex(new URLSearchParams(location.search))));
    images.forEach(({ img }, i) => img.classList.toggle('active', index === i));
    place.textContent = (done ? 'Stamped   /   ' : '') + s.title;
    title.textContent = t.title;
    direction.textContent = (done ? t.note : t.hint) + (t.id === 'pedal' && !done ? '   ' + book.metres + ' / 100 m' : '');
    start.disabled = (t.stop === 'mi' && !app.slides) || (t.id === 'rail' && !player.station);
    start.textContent = start.disabled ? 'Unavailable in this scene' : done ? 'Visit again ↗' : 'Start here ↗';
    tiles.forEach((tile, i) => {
      const earned = book.earned.has(tasks[i].id);
      tile.setAttribute('aria-pressed', String(i === index));
      tile.setAttribute('aria-label', tasks[i].title + (earned ? ', collected' : ', missing'));
      tile.classList.toggle('earned', earned);
    });
  }
  return {
    panel,
    book,
    update(dt) {
      book.update(dt);
      if (showTime > 0 && !player.slide?.active && player.slide?.cardAge == null && !player.input.blocked && !player.input.override) {
        toast.hidden = false;
        showTime -= dt;
        if (showTime <= 0) toast.hidden = true;
      }
    },
  };
}
