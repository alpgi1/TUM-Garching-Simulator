import { el } from '../ui/panel.js';
import { deskPanel } from '../autumn/desk.js';
import { readOutfit, fabrics } from '../autumn/outfits.js';
import { cleanPose, roomCode, signals } from './protocol.js';
import { courses } from './courses.js';
import { createPeers, localPose } from './peers.js';
import { createRings } from './rings.js';

const button = (text, onclick, style = '') => el('button' + style, { onclick }, text);
const seconds = (ms) => (ms / 1000).toFixed(2) + ' s';
const codeFrom = (text) => text.trim().split('#room=').at(-1);
const result = (r) => r.out || (r.ms != null ? seconds(r.ms) : r.next + ' / 5');
const canConnect = /^https?:$/.test(location.protocol) && 'WebSocket' in window;

export function campus(app, pack) {
  const { player } = app;
  const peers = createPeers(app, pack),
    rings = createRings(app);
  const title = el('h2'),
    tagline = el('small'),
    caption = el('p'),
    list = el('div.guests');
  const notice = el('div.live-notice', { role: 'status' }),
    controls = el('section.live-actions');
  const games = el('section.live-games');
  const input = el('input', {
    placeholder: 'Room link or code',
    'aria-label': 'Private room link or code',
    maxLength: 1000,
    spellcheck: false,
    autocomplete: 'off',
  });
  const hud = el('button#race-label', { hidden: true, onclick: () => panel.open() });
  document.body.append(hud);
  let ws,
    goal,
    resume,
    self,
    race,
    people = [],
    staged,
    timer,
    tick,
    attempt = 0,
    offset = 0;
  let album = {};
  let status = 'offline',
    signature = '',
    first = true,
    quiet = false;
  const hidden = new Set();
  const invited = location.hash.startsWith('#room=') && roomCode.test(codeFrom(location.hash));
  if (invited) input.value = codeFrom(location.hash);
  const sheet = el(
    'div.panel',
    {},
    el('section.live-cover', {}, el('header', {}, tagline, title), caption, list, notice),
    el('div.live-side', {}, controls, games),
    button('×', () => panel.close(), '.close'),
  );
  sheet.querySelector('.close').setAttribute('aria-label', 'Close');
  const { panel, trigger } = deskPanel(app, {
    id: 'online',
    title: 'Play together',
    key: 'O',
    label: 'Online',
    content: sheet,
    onOpen() {
      signature = '';
      paint();
    },
  });
  const active = () => status === 'live';
  const mine = () => race?.runners.find((p) => p.id === self?.id);
  const say = (message) => {
    notice.textContent = message;
  };
  const action = (type, extra = {}) => {
    if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type, race: race?.id, ...extra }));
  };
  function close() {
    clearTimeout(timer);
    clearInterval(tick);
    action('leave');
    if (ws) {
      ws.onclose = ws.onmessage = ws.onopen = null;
      ws.close();
    }
    peers.clear();
    rings.clear();
    hidden.clear();
    first = true;
    people = [];
    album = {};
    ws = goal = resume = self = race = staged = null;
    status = 'offline';
    hud.hidden = true;
    trigger.classList.remove('live');
    document.body.classList.remove('online-race');
    signature = '';
    say('');
    paint();
  }
  function select(room) {
    close();
    if (!canConnect) return;
    if (!['public', 'create'].includes(room) && !roomCode.test(room)) return say('Paste the complete invitation code.');
    goal = room;
    attempt = 0;
    dial();
  }
  function dial() {
    status = attempt ? 'reconnecting' : 'connecting';
    paint();
    const url = new URL('/live', location.href);
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = (ws = new WebSocket(url));
    const timeout = setTimeout(() => socket.close(), 11000);
    socket.onopen = () => action('join', { room: goal, resume, color: readOutfit().coat });
    socket.onclose = (e) => {
      clearTimeout(timeout);
      clearInterval(tick);
      rings.clear();
      peers.clear();
      document.body.classList.remove('online-race');
      hud.hidden = true;
      trigger.classList.remove('live');
      if (e.code !== 4003 && resume && ++attempt <= 4) {
        status = 'reconnecting';
        paint();
        timer = setTimeout(dial, Math.min(4500, attempt * 1000));
      } else {
        close();
        say(e.code === 4003 ? e.reason : 'No live server here. Open the hosted multiplayer edition or try again.');
      }
    };
    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'welcome') {
        clearTimeout(timeout);
        self = data;
        goal = data.room;
        resume = data.token;
        attempt = 0;
        status = 'live';
        trigger.classList.add('live');
        say('');
        input.value = '';
        if (location.hash.startsWith('#room=')) history.replaceState(null, '', location.pathname + location.search);
        clearInterval(tick);
        transmit();
        tick = setInterval(transmit, 100);
        paint();
      } else if (data.type === 'room') {
        people = data.people;
        const found = data.album ?? {};
        if (!first && Object.keys(found).length > Object.keys(album).length) {
          const t = app.passport.hidden.targets.find((t) => found[t.id] && !album[t.id]);
          if (t) say(found[t.id] + ' collected ' + t.title + '   ·   ' + Object.keys(found).length + ' / 6');
        }
        album = found;
        race = data.race;
        offset = data.now - performance.now();
        // Spread new arrivals at the standard spawn. Never move a visitor away from a custom stop.
        if (first) {
          first = false;
          const slot = people.findIndex((p) => p.id === self.id);
          const { x, z } = player.body.pos;
          if (
            slot > 0 &&
            player.state === 'walk' &&
            !player.input.override &&
            !player.slide?.active &&
            !app.ersti.active &&
            !player.study?.guided &&
            Math.hypot(x - 222.1, z + 271.35) < 0.6
          )
            player.place(x + Math.floor(slot / 4) * 1.6, z + (slot % 4) * 1.6, player.follow.yaw);
        }
        sync();
        course();
        paint();
      }
    };
  }
  function transmit() {
    if (!active()) return;
    const pose = cleanPose(localPose(player));
    if (pose) action('pose', pose);
  }
  function sync() {
    peers.sync(people.filter((p) => p.id !== self?.id && !hidden.has(p.id)).map((p) => (quiet ? { ...p, emote: '' } : p)));
  }
  function course() {
    const r = mine();
    const running = r && !r.out && r.ms == null && race.phase !== 'open' && race.phase !== 'done';
    document.body.classList.toggle('online-race', !!running);
    if (!running) rings.clear();
    if (running && race.phase === 'stage' && staged !== race.id) {
      staged = race.id;
      if (player.slide?.active || player.input.override || player.free || player.study?.seated) return action('drop');
      app.ui.panels.closeAll();
      app.ersti.reset();
      app.activities.reset();
      player.input.block(false);
      if (!rings.stage(race.kind, race.runners.indexOf(r))) return action('drop');
      player.update(1 / 60);
      action('staged', localPose(player));
    }
    let text = '';
    if (race) {
      const current = courses[race.kind];
      const now = performance.now() + offset;
      if (race.phase === 'open')
        text = r
          ? current.title + '  ·  ' + race.runners.length + ' ready   /   O to manage'
          : 'Race invite   ·   ' + current.title + '   /   O to join';
      else if (r?.out) text = r.out + '   ·   O for results';
      else if (r?.ms != null) {
        const rank = 1 + race.runners.filter((p) => p.ms != null && p.ms < r.ms).length;
        text = '#' + rank + '   ·   ' + seconds(r.ms) + '   /   O for results';
      } else if (running) {
        if (race.phase === 'go')
          text = seconds(Math.max(0, now - race.started)) + '    ·    ' + (r.next + 1) + '/5   ' + current.points[r.next]?.label;
        else if (race.phase === 'count') text = 'Get ready    /    ' + Math.ceil(Math.max(1, race.until - now) / 1000);
        else text = 'Lining up…';
      }
    }
    hud.hidden = !text;
    if (hud.textContent !== text) hud.textContent = text;
  }
  function update(dt) {
    if (!active()) return;
    peers.update(dt);
    const r = mine();
    if (r && !r.out && r.ms == null && race.phase !== 'open' && race.phase !== 'done') rings.show(race.kind, r.next);
  }
  async function invite() {
    const href = location.origin + location.pathname + '?skip=1#room=' + goal;
    try {
      await navigator.clipboard.writeText(href);
      say('Private link copied. Only share it with friends.');
    } catch {
      const field = el('input', { readOnly: true, value: href, 'aria-label': 'Copy this private link' });
      notice.replaceChildren(field);
      field.select();
    }
  }

  function paint() {
    if (!panel.isOpen) return;
    // Keep focus while ordinary position packets come in.
    const stamp = JSON.stringify([status, album, quiet, ...hidden, people.map((p) => [p.id, p.emote, p.mode]), race]);
    if (stamp === signature) return;
    signature = stamp;
    const focus = sheet.contains(document.activeElement) ? document.activeElement.textContent : null;
    list.replaceChildren();
    sheet.querySelector('.shared')?.remove();
    controls.replaceChildren();
    games.replaceChildren();
    if (!active()) {
      tagline.textContent = 'GARCHING    /    MULTIPLAYER';
      title.textContent = 'Meet on campus';
      caption.textContent =
        'Walk, ride or race together. Players see your in-game location, coat colour, temporary nickname and quick signals.';
      controls.append(el('h3', {}, 'Choose a campus'));
      if (!canConnect) {
        controls.append(
          el('p', {}, 'You’re in the offline edition. Open the multiplayer website to play together. Solo activities work here.'),
        );
      } else if (status !== 'offline') {
        controls.append(el('p', {}, status === 'connecting' ? 'Connecting…' : 'Trying to reconnect…'), button('Cancel', close));
      } else {
        controls.append(
          button('Enter public campus', () => select('public'), '.public'),
          button('Create private room', () => select('create'), '.create'),
        );
        const join = () => {
          const code = codeFrom(input.value);
          if (roomCode.test(code)) select(code);
          else say('Paste the complete invitation code.');
        };
        input.onkeydown = (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            join();
          }
        };
        games.append(el('h3', {}, 'Join your friends'), input, button('Join private room', join, '.join'));
      }
      return;
    }
    const pub = goal === 'public';
    tagline.textContent = pub
      ? 'PUBLIC    /    ' + people.length + ' ONLINE'
      : 'INVITE ONLY    /    ' + people.length + ' ONLINE';
    title.textContent = pub ? 'Campus square' : 'Friends’ room';
    caption.textContent = 'You’re ' + self.name + '. Press O to return here at any time.';
    list.append(
      ...people.map((p) => {
        const me = p.id === self.id;
        const name = el('b', {}, p.name + (me ? '  ·  you' : ''));
        const label = hidden.has(p.id) ? 'Hidden' : p.emote || p.mode || 'Joining';
        const row = el('div.guest', {}, el('i', { style: 'background:#' + fabrics.coat[p.color] }), name, el('small', {}, label));
        if (!me)
          row.append(
            button(hidden.has(p.id) ? 'Show' : 'Hide', () => {
              if (hidden.has(p.id)) hidden.delete(p.id);
              else hidden.add(p.id);
              sync();
              paint();
            }),
          );
        return row;
      }),
    );
    controls.append(
      el(
        'div.live-row',
        {},
        button('Back to campus', () => panel.close(), '.public'),
        button('Leave room', close, '.leave'),
      ),
      pub
        ? button('Move to a private room', () => select('create'), '.create')
        : button('Copy invitation link', invite, '.invite'),
      el('h3', {}, 'Say hello'),
      el(
        'div.live-row.signals',
        {},
        signals.map((text) =>
          button(text, () => {
            action('emote', { text });
            panel.close();
          }),
        ),
      ),
      button(
        quiet ? 'Show signals' : 'Mute signals',
        () => {
          quiet = !quiet;
          sync();
          paint();
        },
        '.quiet',
      ),
    );
    games.append(el('h3', {}, 'Campus races'));
    if (!race || race.phase === 'done') {
      if (race) {
        const sorted = race.runners.slice().sort((a, b) => (a.ms ?? Infinity) - (b.ms ?? Infinity));
        games.append(el('p', {}, sorted.map((r) => r.name + '  ·  ' + result(r)).join('\n')));
      }
      games.append(
        el(
          'div.live-row',
          {},
          ...Object.entries(courses).map(([kind, c]) =>
            button((kind === 'foot' ? 'Run   /   ' : 'Bike   /   ') + c.title, () => action('offer', { kind }), '.offer-' + kind),
          ),
        ),
      );
      games.append(el('p', {}, 'Race with 2–8 players. Follow five gold gates. Shift + W to sprint.'));
    } else {
      const r = mine(),
        host = race.runners[0]?.id === self.id;
      games.append(
        el('b', {}, courses[race.kind].title),
        el('p', {}, race.runners.map((m) => m.name + '   ·   ' + (race.phase === 'open' ? 'Ready' : result(m))).join('\n')),
      );
      if (race.phase === 'open') {
        if (host && race.runners.length > 1) games.append(button('Start together', () => action('start'), '.start'));
        if (!r && race.runners.length < 8) games.append(button('Join race', () => action('accept'), '.accept'));
        games.append(el('p', {}, 'When the host starts, all racers move to the starting line. This ends your solo round.'));
      }
      if (r && !r.out && r.ms == null) games.append(button('Leave race', () => action('drop'), '.drop'));
    }
    const count = Object.keys(album).length;
    const shared = el(
      'div.shared',
      {},
      el('h3', {}, 'Team passport   ·   ' + count + ' / 6'),
      el(
        'p',
        {},
        count === 6
          ? 'All six found together!'
          : 'With two or more online, split up and explore on foot. Each find counts for the room.',
      ),
      el(
        'div.live-row',
        {},
        app.passport.hidden.targets.map((t) =>
          button(
            album[t.id] ? '✓ ' + t.code + ' · ' + album[t.id] : t.title,
            () => {
              panel.close();
              app.passport.open(t.id);
            },
            album[t.id] ? '.found' : '',
          ),
        ),
      ),
    );
    sheet.querySelector('.live-cover').append(shared);
    if (focus) [...sheet.querySelectorAll('button')].find((e) => e.textContent === focus)?.focus({ preventScroll: true });
  }
  addEventListener('pagehide', close);
  return {
    panel,
    trigger,
    open: panel.open,
    invited,
    update,
    get locked() {
      const r = mine();
      return !!(active() && r && !r.out && (race.phase === 'stage' || race.phase === 'count'));
    },
    get state() {
      return { status, people, race, album, id: self?.id, room: active() ? goal : null };
    },
  };
}
