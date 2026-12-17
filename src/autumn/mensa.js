import { DefaultLoadingManager } from 'three/webgpu';
import { el } from '../ui/panel.js';
import { stops } from '../world/stops.js';
import {
  calendar,
  dayMenu,
  encodeMeeting,
  lunchDays,
  lunchTimes,
  meetingPoints,
  meetLink,
  menuURL,
  munich,
  readMeeting,
} from './mensaPlan.js';

const style = `
#mensa-meet { z-index:26 }
#mensa-meet .panel { width:min(940px,100%);height:auto;max-height:100%;overflow:auto;display:grid;grid-template-columns:55% 45% }
#mensa-meet * { box-sizing:border-box }
#mensa-meet :is(section,aside) { padding:clamp(20px,3vw,34px);min-width:0 }
#mensa-meet header { padding-bottom:18px }
#mensa-meet h2 { margin:3px 0 0 }
#mensa-meet .schedule { display:grid;grid-template-columns:3fr 2fr;gap:12px }
#mensa-meet label,#mensa-meet summary { font-size:12px;font-weight:720 }
#mensa-meet label:last-child { grid-column:1/-1 }
#mensa-meet :is(select,input,textarea) { display:block;width:100%;font:600 14px var(--body);background:#fffdf6;border:1px solid #15384842;color:var(--navy);margin-top:5px;border-radius:10px;padding:10px 9px }
#mensa-meet .menu-line { display:flex;align-items:center;justify-content:space-between;margin:17px 0 9px }
#mensa-meet .menu-line a { color:inherit;font-weight:720 }
#mensa-meet .menu-line button { font-size:12px }
#mensa-meet .dishes { display:grid;gap:4px;max-height:clamp(158px,32vh,274px);overflow:auto;padding:3px;scrollbar-width:thin;overscroll-behavior:contain }
#mensa-meet .dishes button { display:flex;gap:10px;align-items:center;background:transparent;text-align:left;border:1px solid #12334422;padding:9px 10px;line-height:1.3;overflow-wrap:anywhere;min-width:0 }
#mensa-meet .dishes button:before { content:'';border:1.5px solid #12334455;border-radius:50%;width:14px;height:14px;flex:none }
#mensa-meet .dishes button:hover { transform:none;background:#12334408 }
#mensa-meet .dishes button[aria-pressed=true] { border-color:#227563;background:#d9ecdb }
#mensa-meet .dishes button[aria-pressed=true]:before { background:#227563;box-shadow:inset 0 0 0 3px #d9ecdb }
#mensa-meet .dishes button small { display:block;margin-top:3px;font-size:12px;font-weight:550;color:#31544e }
#mensa-meet .note { margin:7px 0 0;font-size:12px;line-height:1.4 }
#mensa-meet aside { color:var(--paper);background:var(--navy);display:flex;flex-direction:column;justify-content:center;gap:12px;overflow-wrap:anywhere }
#mensa-meet figure { margin:0;position:relative }
#mensa-meet figure img { width:100%;height:clamp(100px,20vh,188px);display:block;object-fit:cover;border-radius:14px 14px 0 0 }
#mensa-meet figcaption { position:absolute;bottom:10px;left:10px;letter-spacing:.1em;text-transform:uppercase;font-size:11px;font-weight:800;background:#123344e8;padding:6px 12px;border-radius:25px }
#mensa-meet .ticket { border-radius:14px;overflow:hidden;background:var(--paper);color:var(--navy) }
#mensa-meet .receipt { padding:15px 19px 16px;display:grid;gap:5px }
#mensa-meet .receipt b { font:600 clamp(21px,2.1vw,27px)/1.14 var(--title);letter-spacing:-.02em;color:var(--fire) }
#mensa-meet .receipt span { border-top:1px dashed #12334460;padding-top:9px;margin-top:4px;font-size:14px }
#mensa-meet aside .actions { display:flex;flex-wrap:wrap;gap:8px }
#mensa-meet aside button { background:#ffffff19;color:var(--paper);padding:11px 15px;border-radius:24px;flex:auto }
#mensa-meet aside .primary { color:var(--navy);background:#ffd174 }
#mensa-meet aside .go { width:100%;border:1px solid #fff4 }
#mensa-meet summary { cursor:pointer }
#mensa-meet aside input { margin-top:10px }
#mensa-meet aside textarea:not([hidden]) { resize:vertical;font-size:13px;font-weight:500;user-select:all }
#mensa-meet aside textarea[hidden],#mensa-meet .note:empty { display:none }
#mensa-meet .close { background:var(--paper);color:var(--navy);right:12px;top:12px;z-index:1;box-shadow:0 2px 6px #0002 }
#mensa-meet .compact-link { display:none }
#mensa-meet .alert { padding:9px 12px;background:#ffe4bb;color:#723120;font-size:13px;border-radius:9px;margin:12px 0 0 }
@media(max-width:710px) {
  #mensa-meet .panel { display:block;width:min(510px,100%) }
  #mensa-meet .dishes { max-height:190px }
  #mensa-meet header { padding-right:29px }
  #mensa-meet .compact-link { display:inline-block;color:var(--fire);background:transparent;padding:5px 0 0;text-decoration:underline;text-underline-offset:3px }
  #mensa-meet .schedule { grid-template-columns:minmax(0,3fr) minmax(0,2fr) }
  #mensa-meet :is(select,input) { font-size:16px }
  #mensa-meet .close { top:10px;right:9px }
}
`;
const prettyDate = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const labelDate = (date) => prettyDate.format(new Date(date));
const savedKey = 'garching.meetup.v1';
const cacheKey = 'garching.menu.v1';
const get = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const save = (key, value) => {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
};

async function readMenu(date, signal) {
  const url = menuURL(date);
  // Only an explicit opening of this panel requests the weekly Garching
  // menu. Never send the originating URL, room, time, dish or credentials.
  try {
    const response = await globalThis.fetch(url, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (response.status === 404) return { dishes: [], status: 'No menu published. Check opening hours before meeting.' };
    if (!response.ok) throw Error('Menu unavailable');
    const data = await response.json();
    const dishes = dayMenu(data, date);
    const now = new Date();
    save(cacheKey, JSON.stringify({ url, data, at: now.getTime() }));
    return {
      dishes,
      status: dishes.length
        ? 'Checked at ' + munich(now).time + ' · student prices'
        : 'No menu listed for this date. Check opening hours before meeting.',
    };
  } catch {
    // Match the exact date, including its year. Never substitute last week's dishes.
    try {
      const cache = JSON.parse(get(cacheKey));
      const age = Date.now() - cache.at;
      if (cache.url === url && age >= 0 && age < 86400000) {
        const dishes = dayMenu(cache.data, date);
        const at = munich(new Date(cache.at));
        if (dishes.length) return { dishes, status: 'Saved menu · ' + labelDate(at.date) + ' at ' + at.time + ' · student prices' };
      }
    } catch {
      /* No usable menu on this device. */
    }
    return { dishes: [], status: 'Menu unavailable. Pick a time and decide what to eat later.' };
  }
}

export function mensa(app) {
  const { panels } = app.ui;
  document.head.append(el('style', {}, style));
  const select = (id) => el('select', { id: 'meet-' + id });
  const date = select('day'),
    time = select('time'),
    stop = select('stop');
  const label = (name, field) => el('label', {}, name, field);
  const optional = el('div.alert', { role: 'status', hidden: true });
  const choices = el('div.dishes', { role: 'group', 'aria-label': 'Lunch choice' });
  const source = el('a', { target: '_blank', rel: 'noreferrer' }, 'TUM-Dev eat-api ↗');
  const notice = el('p.note', { role: 'status' });
  const photo = el('img', { alt: '' });
  const heading = el('figcaption');
  const when = el('b'),
    where = el('strong'),
    meal = el('span');
  const reply = el('p.note', { role: 'status' });
  const text = el('textarea', { hidden: true, rows: 4, readOnly: true, 'aria-label': 'Invitation to copy' });
  const code = el('input', { maxLength: 40, placeholder: 'Paste a meetup code', 'aria-label': 'Meetup code' });
  const pin = el('button', { onclick: savePlan });
  const shortcut = el('button.compact-link', {
    onclick() {
      content.querySelector('aside').scrollIntoView({ block: 'nearest' });
      content.querySelector('.primary').focus({ preventScroll: true });
    },
  });
  const details = el(
    'details',
    {},
    el('summary', {}, 'Have a meetup code?'),
    code,
    el('button', { onclick: () => receive(code.value.trim()) }, 'Open invitation'),
  );
  const close = el('button.close', { 'aria-label': 'Close Mensa Meetup', onclick: () => panel.close() }, '×');
  const content = el(
    'div.panel',
    {},
    close,
    el(
      'section',
      {},
      el('header', {}, el('small', {}, 'GARCHING　 /　 LUNCH BREAK'), el('h2', {}, 'Mensa Meetup'), shortcut, optional),
      el('div.schedule', {}, label('Lunch date', date), label('Munich time', time), label('Meeting point', stop)),
      el('div.menu-line', {}, source, el('button', { onclick: load }, 'Refresh menu')),
      choices,
      notice,
      el('p.note', {}, 'Menus can change. Check prices and allergens on site.'),
    ),
    el(
      'aside',
      {},
      el('div.ticket', {}, el('figure', {}, photo, heading), el('div.receipt', {}, when, where, meal)),
      el(
        'div.actions',
        {},
        el('button.primary', { onclick: copy }, 'Copy invite'),
        pin,
        el('button', { onclick: download }, 'Calendar ↓'),
        el('button.go', { onclick: visit }, 'Meet here in game →'),
      ),
      el('p.note', {}, 'Plans stay on this device. Share the invitation to tell friends.'),
      reply,
      text,
      details,
    ),
  );
  let dishes = [],
    dish = 'any',
    request,
    incoming = new URLSearchParams(location.search).get('meet');
  let guest = false;
  const panel = panels.create({
    id: 'mensa-meet',
    pause: true,
    content,
    onOpen() {
      panel.root.inert = false;
      content.scrollTop = 0;
      optional.hidden = true;
      if (incoming !== null) {
        receive(incoming);
        incoming = null;
      } else {
        const last = readMeeting(get(savedKey));
        const current = readMeeting(encodeMeeting(plan()));
        if (!current || (last && encodeMeeting(last) !== encodeMeeting(current))) guest = false;
        configure(last ?? current);
      }
      date.focus({ preventScroll: true });
    },
    onClose() {
      request?.abort();
      panel.root.inert = true;
      details.open = false;
      code.value = '';
    },
  });
  panel.root.inert = true;
  panel.root.setAttribute('aria-label', 'Mensa Meetup');
  panel.root.classList.add('notebook');
  const options = (field, entries, value) => {
    field.replaceChildren(...entries.map(([key, title]) => el('option', { value: key }, title)));
    if (entries.some(([v]) => v === value)) field.value = value;
  };
  const setTime = (preferred) => {
    const times = lunchTimes(date.value);
    options(
      time,
      times.map((t) => [t, t]),
      times.includes(preferred) ? preferred : '12:15',
    );
  };
  function configure(selected) {
    options(
      date,
      lunchDays().map((d) => [d, labelDate(d)]),
      selected?.date,
    );
    setTime(selected?.time);
    options(stop, Object.entries(meetingPoints), selected?.stop);
    dish = selected?.dish || 'any';
    load();
  }
  function receive(raw) {
    const selected = readMeeting(raw);
    if (!selected) {
      if (!readMeeting(encodeMeeting(plan()))) configure();
      optional.hidden = false;
      optional.textContent = 'This invite is invalid or has expired. Choose a new lunch time.';
      reply.textContent = optional.textContent;
      return;
    }
    details.open = false;
    guest = true;
    optional.hidden = true;
    configure(selected);
    content.scrollTop = 0;
    date.focus({ preventScroll: true });
  }
  const plan = () => ({ date: date.value, time: time.value, stop: stop.value, dish });
  const chosen = () => dishes.find((item) => item.key === dish);
  function ticket(clearReply = true) {
    const state = plan();
    const place = stops.find((s) => s.id === state.stop);
    if (photo.dataset.at !== state.stop) {
      photo.dataset.at = state.stop;
      photo.src = DefaultLoadingManager.resolveURL('./' + place.image);
    }
    heading.textContent = guest ? 'You’re invited' : 'Your lunch plan';
    shortcut.textContent = guest ? 'See invitation ↓' : 'Invite friends ↓';
    when.textContent = labelDate(state.date) + ' · ' + state.time;
    where.textContent = meetingPoints[state.stop];
    meal.textContent = chosen()?.name || (dish === 'any' ? 'Decide at the counter' : 'Dish awaiting menu confirmation');
    pin.textContent = get(savedKey) === encodeMeeting(state) ? 'Unsave' : guest ? 'Accept & save' : 'Save plan';
    if (clearReply) {
      text.hidden = true;
      reply.textContent = '';
    }
  }
  function edit() {
    guest = false;
    optional.hidden = true;
    ticket();
  }
  date.onchange = () => {
    setTime(time.value);
    dish = 'any';
    edit();
    load();
  };
  time.onchange = stop.onchange = edit;
  function showDishes(clearReply = true) {
    const rows = [{ key: 'any', name: 'Decide at the counter' }, ...dishes];
    choices.replaceChildren(
      ...rows.map((item) =>
        el(
          'button',
          {
            'data-dish': item.key,
            'aria-pressed': String(dish === item.key),
            onclick() {
              dish = item.key;
              for (const b of choices.children) b.setAttribute('aria-pressed', String(b === this));
              edit();
            },
          },
          el('span', {}, item.name, item.price || item.food ? el('small', {}, [item.food, item.price].filter(Boolean).join(' · ')) : null),
        ),
      ),
    );
    const row = choices.querySelector('[aria-pressed=true]');
    choices.scrollTop = row ? row.offsetTop - choices.firstElementChild.offsetTop : 0;
    ticket(clearReply);
  }
  async function load() {
    request?.abort();
    const controller = new AbortController();
    request = controller;
    dishes = [];
    showDishes();
    notice.textContent = 'Checking the Garching menu…';
    source.href = menuURL(date.value);
    const timer = setTimeout(() => controller.abort(), 6500);
    const result = await readMenu(date.value, controller.signal);
    clearTimeout(timer);
    if (controller !== request || !panel.isOpen) return;
    dishes = result.dishes;
    notice.textContent = result.status;
    showDishes(false);
    if (dishes.length && dish !== 'any' && !chosen()) meal.textContent = 'Dish no longer listed. Choose another or decide there.';
  }
  function valid() {
    if (readMeeting(encodeMeeting(plan()))) return true;
    configure();
    optional.hidden = false;
    optional.textContent = 'That lunch time has passed. Please choose another.';
    content.scrollTop = 0;
    return false;
  }
  async function copy() {
    if (!valid()) return;
    const token = encodeMeeting(plan());
    const link = meetLink(location.href, token);
    const invitation = [
      'Lunch in Garching?',
      when.textContent + ' Munich time',
      where.textContent,
      chosen()?.name,
      link,
      'Meetup code · ' + token,
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(invitation);
      reply.textContent = link ? 'Invitation and link copied.' : 'Invitation copied. Your friend can enter the code in Mensa Meetup.';
    } catch {
      reply.textContent = 'Copy this invitation to send it.';
      text.value = invitation;
      text.hidden = false;
      text.select();
    }
  }
  function savePlan() {
    if (!valid()) return;
    const token = encodeMeeting(plan());
    const remove = get(savedKey) === token;
    const ok = save(savedKey, remove ? null : token);
    ticket();
    reply.textContent = ok
      ? remove
        ? 'Removed from this device.'
        : 'Saved on this device. No reply was sent.'
      : 'Could not save. Try Calendar instead.';
  }
  function download() {
    if (!valid()) return;
    const url = URL.createObjectURL(new Blob([calendar(plan())], { type: 'text/calendar;charset=utf-8' }));
    el('a', { href: url, download: 'Garching-lunch-' + date.value + '.ics' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  function visit() {
    if (app.player.slide?.active || !app.guide) return;
    panels.closeAll();
    app.guide.visit(stop.value);
  }
  content.addEventListener('keydown', (e) => {
    if (panels.top !== panel) return;
    if (e.key === 'Enter' && e.target === code) {
      e.preventDefault();
      receive(code.value.trim());
    }
    if (e.key === 'Tab') {
      const items = [...content.querySelectorAll('button,select,input,textarea,a,summary')].filter((n) => n.getClientRects().length);
      const next = items.indexOf(e.target) + (e.shiftKey ? -1 : 1);
      if (next < 0 || next === items.length) {
        e.preventDefault();
        items[next < 0 ? items.length - 1 : 0].focus();
      }
    }
    if (e.key !== 'Escape') e.stopPropagation();
  });
  return { panel, open: () => panel.open() };
}
