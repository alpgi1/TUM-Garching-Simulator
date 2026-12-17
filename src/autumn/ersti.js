// Ersti Simulator. Only save completed milestones, never live coordinates. A map
// jump puts the story away. Reopening it offers the last safe checkpoint.
import * as T from 'three/webgpu';
import { el } from '../ui/panel.js';
import { destination, gates, passage, floorY, stationFrame } from '../world/platform.js';
import { deskRoute } from './morning.js';
import { lobby, nearLobby } from './lectureVisit.js';
import { fittings } from './fittings.js';

const key = 'garching.ersti.1';
const [x, z] = stationFrame.w(0.25, 16);
const [gate] = gates;
const gateA = destination(gate, true);
const outside = destination(gate, false);
const arrival = { x, y: floorY, z, yaw: stationFrame.deg * Math.PI / 180, pitch: -0.07 };
const hall = deskRoute.slice(-2);
const lift = deskRoute.at(-3);

// The rightmost staircase emerges at the north end of the forecourt.
// Keep markers in the open bay rather than pointing through the glass.
const waypoint = (x, z, label, reach = 1.65) => ({ x, y: 6.01, z, label, reach });
const approach = [
  { ...waypoint(261.34, -260.1, 'Walk up the stairs', 2.2), y: 5.15 },
  { ...waypoint(260, -269, 'Out to the plaza', 3), y: 5.09 },
  ...deskRoute.slice(0, -3).map((t, i) => ({ ...t, y: [5.025, 5.975, 5.85, 6.01][i] })),
  lift,
];
const meetings = [
  {
    place: 'Faculty Street',
    line: 'The student council board is past the red frame. Find us there!',
    reply: 'See you by the council board',
    route: [waypoint(183, -273, 'Through the red frame'), waypoint(175, -272.45, 'Follow the stripe'), waypoint(169.5, -271, 'Find Mina and Theo')],
    face: 1,
  },
  {
    place: 'MW courtyard',
    line: 'It’s sunny! We’ll be outside in the courtyard, by the glass doors.',
    reply: 'Let’s go outside',
    route: [waypoint(198.4, -275.55, 'Back to the entrance'), waypoint(205, -275.55, 'Through the open doors'), waypoint(214, -273, 'Find Mina and Theo')],
    face: -1,
  },
];
export const firstDay = { arrival, gateA, outside, approach, hall, meetings };

function notebook() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
  const state = {
    step: [1, 2, 3, 4].includes(saved?.step) ? saved.step : 0,
    choice: saved?.choice === 1 ? 1 : 0,
    earned: saved?.earned === true || saved?.step === 4,
    dismissed: saved?.step === 2 && saved.dismissed === true,
    stored: true,
  };
  function save(step, choice = state.choice, dismissed = false) {
    Object.assign(state, { step, choice, dismissed, earned: step === 4 || state.earned });
    try { localStorage.setItem(key, JSON.stringify(state)); } catch { state.stored = false; }
  }
  return { state, save };
}

function marker(scene) {
  const group = new T.Group();
  const gold = new T.MeshBasicMaterial({ color: 0xffc258 });
  const rim = new T.Mesh(new T.TorusGeometry(0.73, 0.044, 6, 48), gold);
  rim.rotation.x = Math.PI / 2;
  const tip = new T.Mesh(new T.ConeGeometry(0.18, 0.32, 5), gold);
  tip.rotation.z = Math.PI;
  group.add(rim, tip);
  group.visible = false;
  group.name = 'Ersti • next stop';
  scene.add(group);
  return {
    show(spot, layer, time) {
      group.visible = true;
      if (!rim.layers.isEnabled(layer)) group.traverse(o => o.layers.set(layer));
      group.position.set(spot.x, spot.y + 0.084, spot.z);
      group.scale.setScalar(layer === 2 ? 0.7 : 1);
      tip.position.y = 1.5 + 0.13 * Math.sin(time * 3);
      tip.rotation.y = time;
    },
    hide() { group.visible = false; },
  };
}

function classmates(app, person, meeting) {
  const { face, route } = meeting;
  const point = route.at(-1);
  const kit = fittings(app.scene, app.world, 'Ersti • ' + meeting.place);
  // Two classmates face inwards towards their arriving friend. The hero
  // stops slightly short of them, leaving clear space along the walking line.
  for (const side of [-1, 1]) {
    const x = point.x - face * 1.35, z = point.z + side * 0.59;
    const floor = app.world.support(x, z, 7);
    person?.(kit, side > 0 ? 9 : 7, x, floor, z, (face > 0 ? 0 : Math.PI) + side * face * 0.44, side > 0 ? 1.01 : 0.95);
  }
  const group = kit.finish();
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0d303e';
  ctx.beginPath();
  ctx.roundRect(0, 0, 512, 112, 50);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffdb95';
  ctx.font = 'bold 51px DM, sans-serif';
  ctx.fillText('Mina  +  Theo', 256, 74);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const names = new T.Sprite(new T.SpriteMaterial({ map: texture, depthWrite: false }));
  names.scale.set(1.82, 0.4, 1);
  names.position.set(point.x - face * 1.35, point.y + 2.21, point.z);
  group.add(names);
  return group;
}

// The memento is a printable ticket made locally. No screenshots, profile,
// clock or personal details are shared.
function ticket(place) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 600;
  const c = canvas.getContext('2d');
  const fill = (colour, x, y, w, h) => { c.fillStyle = colour; c.fillRect(x, y, w, h); };
  const write = (value, x, y, font, colour) => { c.font = font; c.fillStyle = colour; c.fillText(value, x, y); };
  const ink = '#103340', paper = '#fff8e9', gold = '#ffca67';
  fill(ink, 0, 0, 1080, 600);
  fill(paper, 28, 28, 1024, 544);
  fill(gold, 28, 28, 1024, 78);
  write('GARCHING      /      ERSTI SIMULATOR', 66, 78, 'bold 28px DM, sans-serif', ink);
  write('01  •  01', 910, 78, 'bold 28px DM, sans-serif', ink);
  write('Day one, sorted.', 62, 235, '600 104px Fraunces, serif', ink);
  write('You made it to class. Mina & Theo saved you a spot.', 66, 295, '33px DM, sans-serif', ink);
  fill('#0d726a', 91, 380, 588, 8);
  for (const [i, text] of ['U6 • Exit A', 'MW 2001', place].entries()) {
    const x = 91 + 294 * i;
    c.beginPath();
    c.arc(x, 384, 17, 0, 2 * Math.PI);
    c.fillStyle = ink;
    c.fill();
    c.beginPath();
    c.arc(x, 384, 8, 0, 2 * Math.PI);
    c.fillStyle = gold;
    c.fill();
    write(text, x - 18, 455, 'bold 34px DM, sans-serif', ink);
  }
  write('Garching Campus Simulator    /    A souvenir from your first day', 71, 536, '23px DM, sans-serif', ink);
  const link = el('a', { download: 'Garching-Ersti.png', href: canvas.toDataURL() });
  link.click();
}

const styles = `
#ersti .panel { width:min(532px,100%);height:auto;max-height:100%;overflow:auto;box-sizing:border-box;padding:clamp(21px,4vw,36px); }
#ersti .panel header {padding-right:36px}
#ersti h2 {margin:9px 0 16px}
#ersti .route {background:var(--navy);color:var(--paper);border-radius:15px;display:flex;align-items:center;justify-content:space-between;font-size:clamp(11px,2.4vw,14px);padding:18px 15px;gap:7px;margin:12px 0 21px}
#ersti .route span {flex:auto;height:2px;background:#ffcd75;min-width:9px;position:relative}
#ersti .route span:after {content:"";position:absolute;right:0;top:-3px;border:solid #ffcd75;border-width:2px 2px 0 0;width:6px;height:6px;transform:rotate(45deg)}
#ersti .speech {border-radius:15px 15px 15px 2px;padding:13px 15px;background:#e6ede1;margin:7px 14px 7px 0;line-height:1.45}
#ersti .speech b {color:#11635a;font-size:13px;display:block;margin-bottom:3px}
#ersti .speech.alt {margin:7px 0 7px 14px;background:#f8e6cc;border-radius:15px 15px 2px 15px}
#ersti .speech.alt b {color:#9e371c}
#ersti .actions {display:grid;gap:8px;margin:23px 0 0}
#ersti .actions button {color:var(--navy);border:1px solid #16394952;padding:12px 15px;background:transparent;border-radius:26px}
#ersti .actions button:first-child {background:#ffc664;border-color:#ffc664}
#ersti .close {position:absolute;top:17px;right:17px;width:32px;height:32px;border-radius:50%;font-size:23px;background:#16394914;color:var(--navy);padding:0}
#ersti .foot {display:block;font:550 12px var(--body);color:#51646a;margin-top:12px;text-align:center}
#ersti-cue:not([hidden]) {display:flex;position:fixed;align-items:center;left:50%;top:max(18px,env(safe-area-inset-top));translate:-50% 0;gap:15px;box-shadow:0 6px 24px #0822303d;background:#0e2d3ff5;color:var(--paper);padding:11px 20px 11px 13px;border:1px solid #fff4;z-index:6;border-radius:20px;text-align:left;cursor:pointer;font:550 14px/1.3 var(--body);max-width:92vw;width:max-content}
#ersti-cue i {display:grid;place-items:center;flex:none;color:#163543;font:700 29px/1 var(--body);background:#ffcb6b;border-radius:50%;width:41px;height:41px}
#ersti-cue small {font:750 11px var(--body);letter-spacing:.065em;color:#ffdd97;display:block;margin-bottom:3px}
#ersti-cue b {display:block;font-size:16px}
body:has(.overlay.open) #ersti-cue:not([hidden]),body.photograph #ersti-cue:not([hidden]) { display:none }
body:has(#ersti-cue:not([hidden])) :is(#hint,#lecture-hint,#platform-note) {display:none!important}
@media (max-width:790px){body:has(#ersti-cue:not([hidden])) #minimap {display:none}}
`;

export function ersti(app, person) {
  const { player, world, ui } = app;
  const { body, lecture, station, input } = player;
  const { state, save } = notebook();
  const students = [];
  const beacon = marker(app.scene);
  const arrow = el('i', { 'aria-hidden': 'true' }, '↑');
  const chapter = el('small'), task = el('b'), hint = el('span');
  const cue = el('button#ersti-cue', { hidden: true, title: 'First day • Pause or restart', onclick: open }, arrow, el('span', {}, chapter, task, hint));
  document.body.append(el('style', {}, styles), cue);
  const sheet = el('div.panel');
  const panel = ui.panels.create({
    id: 'ersti', pause: true, content: sheet,
    onOpen() {
      panel.root.inert = false;
      sheet.scrollTop = 0;
      sheet.querySelector('.actions button')?.focus({ preventScroll: true });
    },
    onClose() { panel.root.inert = true; },
  });
  panel.root.classList.add('notebook');
  panel.root.setAttribute('aria-label', 'Ersti Simulator');
  panel.root.inert = true;
  panel.root.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const buttons = [...sheet.querySelectorAll('button')];
    e.preventDefault();
    buttons[(buttons.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
  });
  const close = () => panel.close();
  const button = (label, onclick) => el('button', { onclick }, label);
  const replay = () => begin(0);
  let active = false, next = 0, elapsed = 0, seating = 0, target = null;
  function show(heading, mina, theo, actions, footer) {
    const stop = state.step >= 3 ? meetings[state.choice].place : 'Meet friends';
    const route = el('div.route', {}, 'U6', el('span'), 'MW 2001', el('span'), stop);
    sheet.replaceChildren(
      el('header', {}, el('small', {}, 'ERSTI SIMULATOR　 /　 FIRST DAY')),
      el('h2', {}, heading), route,
      el('div.speech', {}, el('b', {}, 'Mina'), mina),
      el('div.speech.alt', {}, el('b', {}, 'Theo'), theo),
      el('div.actions', {}, actions),
      el('span.foot', {}, state.stored ? footer : 'Session only · Storage unavailable'),
      el('button.close', { onclick: close, 'aria-label': 'Close first day' }, '×'),
    );
    panel.open();
    sheet.querySelector('.actions button').focus({ preventScroll: true });
  }
  function open() {
    if (player.free || input.override || player.slide?.active || player.study?.seated) return;
    if (state.step === 4) return celebrate();
    if (state.dismissed || (active && state.step === 2 && lecture.seated)) return choose();
    const actions = active
      ? [button('Keep going', close), button('Pause and save', reset)]
      : [button(state.step ? 'Resume from ' + ['U6', 'MW plaza', 'MW 2001', 'the lift'][state.step] : 'Start my first day   →', () => begin(state.step))];
    if (state.step || active) actions.push(button('Start over at the U6', replay));
    show(state.step || active ? 'Back on campus' : 'Your first lecture',
      'Made it to Garching? Take exit A. We’re in MW 2001, on the second floor.',
      state.step === 3 ? meetings[state.choice].line : 'I thought 2001 was the year. Meet us after class?',
      actions, 'Walk with WASD · Drag to look · Follow the gold markers');
  }
  function reset() {
    active = false;
    target = null;
    beacon.hide();
    cue.hidden = true;
    students.forEach(group => { group.visible = false; });
    close();
  }
  function begin(step) {
    reset();
    app.activities.reset();
    player.safe.clear();
    player.follow.want = 3.5;
    if (step === 0 && !station) step = 1;
    const at = step === 0 ? arrival : step === 1 ? approach[1] : lobby;
    const yaw = step === 3 ? -meetings[state.choice].face * Math.PI / 2 : (at.yaw ?? -1.6);
    player.put(at, yaw, at.pitch ?? 0);
    if (step === 2 && !lecture.enter()) step = 1;
    next = step === 1 ? 2 : 0;
    elapsed = seating = 0;
    save(step);
    active = true;
    update(0);
  }
  function choose() {
    reset();
    save(2, state.choice, true);
    show('Class dismissed', 'Anyone up for a walk down Faculty Street? There’s a student council board.',
      'Or we can sit in the sun, just outside MW. Your call.',
      meetings.map(({ reply }, choice) => button(reply, () => {
        save(3, choice);
        begin(3);
      })), 'Choose where to meet · Start at the lift after class');
  }
  function celebrate() {
    show('Day one, sorted.', 'There you are! We saved you a spot.', 'Same time tomorrow? I’ll bring the pretzels.',
      [button('Save first-day ticket   ↓', () => ticket(meetings[state.choice].place)),
        button('Keep exploring', close), button('Play again', replay)],
      'First-day ticket earned · A souvenir for your collection');
  }
  const atGate = p => Math.hypot(p.x - outside.x, p.z - outside.z) < 0.2 && Math.abs(p.y - outside.y) < 0.15;
  player.onPlace(p => {
    // Keep the classmates around for a group photo until the next transfer.
    if (!active) {
      students.forEach(group => { group.visible = false; });
      return;
    }
    if (state.step === 0 && atGate(p)) {
      save(1);
      next = 0;
    } else if (state.step === 2 && nearLobby(p)) {
      save(1);
      next = approach.length - 1;
    } else reset();
  });
  function guide(t, layer, title, direction) {
    target = t;
    const p = body.pos;
    const metres = Math.round(Math.hypot(t.x - p.x, t.z - p.z));
    const label = 'DAY 1   /   ' + (state.step + 1) + ' OF 4　 ·　 ' + metres + ' m';
    if (chapter.textContent !== label) chapter.textContent = label;
    if (task.textContent !== title) task.textContent = title;
    if (hint.textContent !== direction) hint.textContent = direction;
    arrow.style.transform = 'rotate(' + (Math.atan2(t.x - p.x, p.z - t.z) - player.follow.yaw) + 'rad)';
    cue.hidden = false;
    beacon.show(t, layer, elapsed);
  }
  const reached = t => Math.abs(body.pos.y - t.y) < 0.9 && Math.hypot(t.x - body.pos.x, t.z - body.pos.z) < t.reach;
  function update(dt) {
    if (!active || input.blocked || app.paused) return;
    if (player.free || input.override || player.slide?.active || app.activities.run || app.activities.play || player.study?.guided) return reset();
    elapsed += dt;
    if (!state.step) {
      const transfer = passage(body.pos)?.id === 'A';
      return guide(gateA, 1, 'U6 · Forschungszentrum', transfer ? 'E   Go up to exit A' : 'Walk to exit A');
    }
    if (lecture.inside && state.step === 1) {
      save(2);
      next = 0;
    }
    if (state.step === 1) {
      // A player taking a shortcut can rejoin at any later marker.
      for (let i = approach.length - 2; i >= next; i--) {
        if (reached(approach[i])) { next = i + 1; break; }
      }
      const t = approach[next];
      return guide(t, 0, 'Find MW 2001', nearLobby(body.pos) ? 'E   Take the lift to floor 2' : t.label);
    }
    if (state.step === 2) {
      if (lecture.seated) {
        beacon.hide();
        cue.hidden = true;
        if ((seating += dt) >= 1.4) {
          choose();
        }
        return;
      }
      seating = 0;
      if (!next && reached(hall[0])) next++;
      const t = hall[next];
      return guide(t, 2, 'Rudolf-Diesel-Hörsaal', reached(hall[1]) ? 'E   Take your seat' : t.label);
    }
    const meet = meetings[state.choice], route = meet.route;
    const group = students[state.choice] ??= classmates(app, person, meet);
    group.visible = true;
    if (lecture.inside) return reset();
    if (next < route.length - 1 && reached(route[next])) next++;
    if (reached(route.at(-1)) && player.state === 'walk' && body.grounded && !player.web.on) {
      app.audio?.ui('go', 0.32);
      save(4);
      reset();
      group.visible = true;
      celebrate();
      return;
    }
    guide(route[next], 0, meet.place, route[next].label);
  }
  return {
    open, reset, update, panel,
    get active() { return active; },
    get complete() { return state.earned; },
    get step() { return state.step; },
    get target() { return target; },
  };
}
