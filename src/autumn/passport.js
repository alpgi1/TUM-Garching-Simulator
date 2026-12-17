import { DefaultLoadingManager } from 'three/webgpu';
import { el } from '../ui/panel.js';
import { deskPanel } from './desk.js';
import { journal, tasks } from './journal.js';
import { printStamp, hiddenSheet } from './stamps.js';
import { hiddenPlaces, trail, bearing } from './passportTrail.js';
import { stops } from '../world/stops.js';
import { stillFor, momentIndex } from './lighting.js';

const stampImage = t => el('span.stamp', { innerHTML: printStamp(t) });

function printCollection() {
  const blob = new Blob([hiddenSheet(hiddenPlaces)], { type: 'image/svg+xml;charset=utf-8' });
  const href = URL.createObjectURL(blob);
  const a = el('a', { href, download: 'Garching-Hidden-Places.svg' });
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 30000);
}

export function passport(app) {
  const { player } = app;
  const params = new URLSearchParams(location.search);
  const available = t => !(t.stop === 'mi' && !app.slides) &&
    !((t.stop === 'platform' || t.id === 'rail') && !player.station) &&
    !(hiddenPlaces.includes(t) && params.get('detail') === '0');

  let selected = 0, exploring = false, showTime = 0;
  const toast = el('div#new-stamp', { role: 'status', hidden: true });
  const pointer = el('span.needle', { 'aria-hidden': 'true' });
  const clue = el('b'), distance = el('span');
  const tracker = el('div#stamp-trail', { hidden: true }, pointer, el('div', {}, clue, distance));
  document.body.append(toast, tracker);
  document.head.append(el('style', { text: paperStyle }));
  const book = journal(player, (id, n) => announce(false, id, n));
  const hidden = trail(player, (id, n) => announce(true, id, n), available);
  if (player.station) player.station.onTransfer = book.transfer;

  function announce(secret, id, n) {
    const list = secret ? hiddenPlaces : tasks;
    const i = list.findIndex(t => t.id === id);
    // Keep an active hunt selected if a classic stamp comes in along the way.
    if (!hidden.active) {
      exploring = secret;
      selected = i;
    }
    const t = list[i];
    const complete = n === list.length;
    toast.replaceChildren(
      stampImage(t),
      el('div', {},
        el('small', {}, (secret ? 'HIDDEN PLACE ' : 'STAMP ') + n + ' / ' + list.length),
        el('strong', {}, t.title),
        el('span', {}, !complete ? 'J   Open passport' : secret ? 'J   Save your print' : 'New outfit in the studio'),
      ),
    );
    showTime = 4;
    trigger.classList.add('new');
  }

  const images = new Map();
  const windowFrame = el('div.window');
  const direction = el('p'),
    title = el('h3'),
    place = el('small'),
    note = el('span'),
    count = el('b');
  const tiles = tasks.map((_, i) => el('button', { onclick: () => choose(i) }));
  const grid = el('div.stamp-grid', {}, tiles);
  const list = () => exploring ? hiddenPlaces : tasks;
  const journalPage = () => exploring ? hidden : book;
  const start = el('button.apply', {
    onclick: () => {
      const t = list()[selected];
      panel.close();
      if (app.guide.visit(t.stop)) hidden.track(exploring ? t.id : undefined);
    },
  });
  const track = el('button.track', {
    onclick: () => {
      const t = hiddenPlaces[selected];
      hidden.track(hidden.active === t ? undefined : t.id);
      panel.close();
    },
  });
  const editions = ['Classics', 'Hidden places'].map((name, i) => el('button', {
    onclick() {
      if (exploring === !!i) return;
      exploring = !!i;
      selected = nextIndex();
      refresh();
    },
  }, name));
  const print = el('button.print-stamps', { onclick: printCollection, hidden: true }, 'Save print ↓');
  const ribbon = el('div.reward', {}, note, print);
  const content = el(
    'div.panel', {},
    el(
      'section.book', {},
      el('header', {}, el('small', {}, 'BETWEEN LECTURES'), count),
      el('h2', {}, 'Campus passport'),
      el('div.editions', { role: 'group', 'aria-label': 'Stamp collection' }, editions),
      grid,
      ribbon,
    ),
    el('section.story', {}, windowFrame,
      el('div.caption', {}, el('div', { 'aria-live': 'polite' }, place, title, direction),
        el('div.actions', {}, start, track))),
    el('button.close', { 'aria-label': 'Close passport', onclick: () => panel.close() }, '×'),
  );

  const { panel, trigger } = deskPanel(app, {
    id: 'passport', title: 'Campus passport', key: 'J', label: 'Passport', content,
    onOpen() {
      trigger.classList.remove('new');
      toast.hidden = true;
      showTime = 0;
      if (hidden.active) {
        exploring = true;
        selected = nextIndex();
      }
      refresh();
    },
    onKey(e) {
      const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: 3, ArrowUp: -3 }[e.code];
      if (!delta) return;
      e.preventDefault();
      choose((selected + delta + tiles.length) % tiles.length);
      tiles[selected].focus();
    },
  });

  function nextIndex() {
    const index = exploring && hidden.active ? hiddenPlaces.indexOf(hidden.active) :
      list().findIndex(t => !journalPage().earned.has(t.id) && available(t));
    return Math.max(0, index);
  }

  function refresh() {
    const album = journalPage();
    const total = list().length;
    const complete = album.earned.size === total;
    count.textContent = album.earned.size + ' / ' + total;
    note.textContent = exploring
      ? complete ? 'All six found' : 'Find all six on foot to unlock a souvenir print'
      : complete ? 'Summit unlocked   ·   Open the studio with K' : 'Collect all six for the Summit outfit';
    if (!album.stored) note.textContent += '  ·  Session only';
    print.hidden = !exploring || !complete;
    ribbon.classList.toggle('complete', complete);
    editions.forEach((b, i) => b.setAttribute('aria-current', String(exploring === !!i)));
    tiles.forEach((tile, i) => {
      const t = list()[i], earned = album.earned.has(t.id);
      tile.dataset.stamp = t.id;
      tile.replaceChildren(stampImage(t), el('span.name', {}, t.title));
      tile.setAttribute('aria-label', t.title + (earned ? ', collected' : ', missing'));
      tile.classList.toggle('earned', earned);
    });
    choose(selected);
  }

  function choose(index) {
    selected = index;
    const t = list()[index], done = journalPage().earned.has(t.id);
    const s = stops.find(stop => stop.id === t.stop);
    if (!images.has(t.stop)) {
      const img = el('img', { alt: '', decoding: 'async' });
      img.src = DefaultLoadingManager.resolveURL('./' + stillFor(s, momentIndex(params)));
      windowFrame.append(img);
      images.set(t.stop, img);
    }
    images.forEach((img, key) => img.classList.toggle('active', key === t.stop));
    place.textContent = (done ? 'Stamped   /   ' : exploring ? 'Search from   /   ' : '') + s.title;
    title.textContent = t.title;
    direction.textContent = (done ? t.note : t.hint) + (t.id === 'pedal' && !done ? '   ' + book.metres + ' / 100 m' : '');
    start.disabled = !available(t);
    start.textContent = start.disabled ? 'Unavailable in this scene' :
      done ? 'Visit area ↗' : exploring ? 'Start nearby ↗' : 'Start here ↗';
    track.hidden = !exploring || done || start.disabled;
    track.textContent = hidden.active === t ? 'Stop tracking' : 'Track from here';
    tiles.forEach((tile, i) => tile.setAttribute('aria-pressed', String(i === index)));
  }

  return {
    panel, book, hidden,
    open(placeId) {
      if (player.slide?.active || player.free) return;
      exploring = true;
      selected = nextIndex();
      if (panel.isOpen) refresh();
      else panel.open();
      const requested = hiddenPlaces.findIndex(t => t.id === placeId);
      if (requested >= 0) {
        exploring = true;
        selected = requested;
        refresh();
      }
    },
    update(dt) {
      book.update(dt);
      hidden.update(dt);
      const visible = !player.slide?.active && player.slide?.cardAge == null &&
        !player.input.blocked && !player.input.override && !player.free;
      if (showTime > 0 && visible) showTime -= dt;
      const show = showTime > 0 && visible;
      if (toast.hidden === show) toast.hidden = !show;
      const target = hidden.active;
      const follow = !!target && visible && !show;
      if (tracker.hidden === follow) tracker.hidden = !follow;
      if (!follow) return;
      const p = player.state === 'ride' ? player.bike.pos : player.body.pos;
      const { angle, label } = bearing(p, player.follow.yaw, target);
      pointer.style.transform = 'rotate(' + angle.toFixed(2) + 'rad)';
      if (clue.textContent !== target.title) clue.textContent = target.title;
      const caption = label + '   ·   J for clue';
      if (distance.textContent !== caption) distance.textContent = caption;
    },
  };
}

const paperStyle = `
#passport .book { padding:clamp(16px,2.4vw,30px); }
#passport .editions { display:flex; background:#ece3d3; border-radius:14px; padding:4px; margin-bottom:8px; }
#passport .editions button { flex:1; background:transparent; color:#315060; border-radius:11px; padding:7px 4px; }
#passport .editions button[aria-current=true] { color:#fff9ec; background:#143746; }
#passport .stamp { max-width:min(113px,17vh); }
#passport .reward { margin-top:8px; padding-top:10px; }
#passport .print-stamps { color:white; background:#973813; margin-left:12px; }
#passport .story { overflow:auto; align-items:safe end; }
#passport .caption { padding:clamp(18px,2.4vw,30px); }
#passport .actions { display:flex; flex-wrap:wrap; gap:9px; }
#passport .actions button { padding:12px 19px; border-radius:40px; }
#passport .track { border:1px solid #fff8; color:white; background:#16394b; }
#passport .track:hover { background:#29576b; }
#passport .caption button:disabled { opacity:.65; }
#stamp-trail { position:fixed; right:20px; top:22px; background:#123140f5; color:#fff9ec; border:1px solid #fff3;
 border-radius:16px; padding:12px 18px; font:500 13px/1.35 var(--body); box-shadow:0 6px 24px #13293838; z-index:4; pointer-events:none; }
#stamp-trail:not([hidden]) { display:flex; gap:14px; align-items:center; }
#stamp-trail b { display:block; font-size:16px; }
#stamp-trail span { color:#ffcb6b; }
#stamp-trail .needle { background:currentColor; width:24px; height:24px; clip-path:polygon(50% 0,94% 100%,50% 76%,6% 100%); }
body:has(.overlay.open,#slidecard.on,#mw-stats:not([hidden])) #stamp-trail,
body:is(.photograph,.guided,.in-match,.in-lecture,.field-study,.pg-seated) #stamp-trail { display:none; }
@media (max-width:680px) and (orientation:portrait) {
 #passport .stamp { max-width:min(9.8vh,84px); }
 #passport .editions button { font-size:13px; padding:5px 2px; }
 #passport .caption { padding:14px 16px; }
 #passport .actions button { font-size:13px; padding:10px 12px; }
 #stamp-trail { top:14px; right:10px; padding:9px 10px; gap:8px; }
 #stamp-trail b { font-size:13px; }
 #stamp-trail span { font-size:11px; }
}
@media (max-height:720px) and (orientation:portrait) {
 #passport .stamp { max-width:8.4vh; }
 #passport .book { padding:11px 14px; }
 #passport h2 { font-size:23px; margin:4px 0; }
 #passport .stamp-grid button { padding:2px 0 4px; }
 #passport .reward { margin-top:5px; padding-top:5px; }
 #passport .caption { padding:10px 12px; }
 #passport .actions button { padding:9px 10px; }
 #passport p { font-size:13px; }
}
@media (max-height:550px) and (orientation:landscape) {
 #passport .stamp { max-width:13vh; }
 #passport .caption { padding:32px 16px 16px; }
 #passport .book { padding:12px; }
}
`;
