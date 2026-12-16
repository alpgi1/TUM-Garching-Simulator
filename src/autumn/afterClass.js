// Calendar cards identify an edition, not live event listings. Both games
// run on the campus timeline and pause when any notebook opens.
import * as T from 'three/webgpu';
import { el } from '../ui/panel.js';
import { buildCourtGame, courtPoint, courtLocal, onCourt, courtBearing, charge, shoot, advance } from './courtGame.js';

const diary = [
  ['06 MAY', '2026', 'TUM Campuslauf', 'Campus Garching', 'u6'],
  ['03 OCT', '2026', 'Open House', 'Research campus', 'mw'],
  ['27–29 NOV', '2026', 'hackaTUM', 'Mathematics & Informatics', 'mi'],
  ['14–16 DEC', '2026', 'GLÜHNIX', 'MW courtyard', 'mw'],
  ['14–18 JUN', '2027', 'GARNIX Open Air', 'MI square', 'square'],
];

export const deskRoute = [
  { x: 244, z: -270, reach: 5, label: 'Cross the plaza' },
  { x: 219, z: -275, reach: 4.7, label: 'Head for MW' },
  { x: 205, z: -275.55, reach: 2.55, label: 'Find the open bay' },
  { x: 186, z: -275.55, reach: 2.7, label: 'Reach Faculty Street' },
];
export const startPoint = [257, -269];
const scoreKey = 'garching.afterclass.v1';
export function readRecord(store) {
  try {
    const r = JSON.parse(store.getItem(scoreKey));
    return {
      dash: Number.isFinite(r?.dash) && r.dash > 0 && r.dash <= 30 ? r.dash : null,
      hoops: Number.isInteger(r?.hoops) && r.hoops >= 0 && r.hoops <= 15 ? r.hoops : 0,
    };
  } catch {
    return { dash: null, hoops: 0 };
  }
}
export function tickRace(run, p, dt) {
  run.time += dt;
  if (run.time > 30) return 'late';
  const t = deskRoute[run.next];
  if (t && Math.hypot(t.x - p.x, t.z - p.z) < t.reach && Math.abs(p.y - 6) < 1.9) run.next++;
  if (run.next === deskRoute.length) return 'win';
  return 'run';
}
function badge(court) {
  const inner = court
    ? 'M2 28H82M42 1V55M18 5C55 16 28 40 18 51M66 5C29 16 56 40 66 51'
    : 'M24 28L42 11L60 28M42 11V45M12 32L4 40M21 39L14 47';
  return el('span.game-icon', {
    innerHTML:
      '<svg viewBox="0 0 84 56" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><circle cx="42" cy="28" r="26"/><path d="' +
      inner +
      '"/></svg>',
  });
}
export function afterClass(app) {
  const { player, scene, world, camera, ui } = app,
    court = buildCourtGame(scene, world);
  let store;
  try {
    store = localStorage;
  } catch {}
  const record = readRecord(store),
    save = () => {
      try {
        store.setItem(scoreKey, JSON.stringify(record));
      } catch {}
    };
  const mark = new T.Group();
  const hoop = new T.Mesh(new T.TorusGeometry(1.37, 0.058, 6, 56), new T.MeshBasicMaterial({ color: 0xffb93c }));
  hoop.rotation.x = Math.PI / 2;
  const arrow = new T.Mesh(new T.ConeGeometry(0.29, 0.46, 4), new T.MeshBasicMaterial({ color: 0xffce78 }));
  arrow.rotation.z = Math.PI;
  mark.add(hoop, arrow);
  scene.add(mark);
  mark.visible = false;
  let run = null,
    play = null,
    held = null,
    shot = null,
    notice = 0;
  const line = el('strong', {}),
    sub = el('span', {}),
    fill = el('i', {}),
    bar = el('div.charge', {}, fill),
    pointer = el('span.pointer', { 'aria-hidden': 'true' }, '↑');
  const hud = el('div#match', { hidden: true }, pointer, el('div.readout', {}, line, sub, bar));
  document.body.append(hud);
  function say(title, desc, sec = 3) {
    notice = sec;
    line.textContent = title;
    sub.textContent = desc;
    bar.hidden = pointer.hidden = true;
    hud.hidden = false;
  }
  function reset() {
    run = play = shot = held = null;
    mark.visible = court.ball.visible = false;
    notice = 0;
    hud.hidden = true;
  }
  player.onPlace(reset);
  function start(mode) {
    if (player.slide?.active || player.input.override || player.free) return;
    panel.close();
    const isRace = mode === 'dash';
    const [x, z] = isRace ? startPoint : courtPoint(0, -6.7);
    player.follow.want = isRace ? 3.6 : 4.15;
    player.safe.clear();
    player.put(world.freeSpot(x, z, 0.33, 1.8), isRace ? -Math.PI * 0.52 : courtBearing, isRace ? -0.09 : 0.09);
    if (isRace) run = { time: 0, next: 0 };
    else {
      play = { shots: 0, points: 0 };
      court.ball.position.copy(pose(0));
    }
  }
  // Bring the ball to the shooting pocket, then straighten and relax
  // both elbows over the first half-second of the flight.
  const pocket = new T.Vector3();
  function pose(lift, release = 0) {
    const { shown: p, yaw } = player.body;
    const side = 0.235 - 0.148 * lift,
      reach = 0.365 + 0.068 * lift;
    pocket.set(
      p.x + side * Math.cos(yaw) + reach * Math.sin(yaw),
      p.y + 1.13 + 0.52 * lift,
      p.z + side * Math.sin(yaw) - reach * Math.cos(yaw),
    );
    app.avatar.holdBall(pocket, yaw, lift, release);
    return pocket;
  }
  const records = [el('small', {}), el('small', {})];
  const cards = [
    ['dash', 'The 8 am dash', 'From U6 to MW in 30 seconds. Follow four gold markers.'],
    ['hoops', 'Five at the court', 'Pick a distance. Hold Z and release in the gold band.'],
  ];
  const buttons = cards.map(([id, title, copy], i) =>
    el(
      'button.challenge',
      { onclick: () => start(id) },
      badge(i),
      records[i],
      el('b', {}, title),
      el('span', {}, copy),
      el('em', {}, 'Play   ↗'),
    ),
  );
  const stop = el(
    'button.end',
    {
      onclick: () => {
        reset();
        panel.close();
      },
    },
    'End current game',
  );
  const close = el('button.close', { 'aria-label': 'Close activities', onclick: () => panel.close() }, '×');
  const content = el(
    'div.panel',
    {},
    el('small', {}, 'STUDENT LIFE　 /　 GARCHING'),
    el('h2', {}, 'After class'),
    el('div.duo', {}, buttons),
    stop,
    el('div.term', {}, el('h3', {}, 'Campus calendar'), el('span', {}, 'Visit the area　↗')),
    diary.map(([date, year, title, place, dest]) =>
      el(
        'button.date',
        {
          onclick: () => {
            panel.close();
            app.guide.visit(dest);
          },
        },
        el('b', {}, date),
        el('small', {}, year),
        el('strong', {}, title),
        el('span', {}, place + '  ↗'),
      ),
    ),
    el('p', {}, 'Selected editions. Visits use the current campus scene and time.'),
    close,
  );
  const panel = ui.panels.create({
    id: 'after-class',
    content,
    pause: true,
    onOpen() {
      held = null;
      panel.root.inert = false;
      records[0].textContent = record.dash ? 'BEST　' + record.dash.toFixed(2) + ' s' : '01　 /　 FOOT RACE';
      records[1].textContent = record.hoops ? 'BEST　' + record.hoops + ' pts' : '02　 /　 BASKETBALL';
      stop.hidden = !play && !run;
      buttons[0].focus({ preventScroll: true });
    },
    onClose() {
      panel.root.inert = true;
    },
  });
  panel.root.setAttribute('aria-label', 'After class');
  panel.root.classList.add('notebook');
  panel.root.inert = true;
  function open() {
    if (panel.isOpen) return panel.close();
    if (player.input.blocked || player.slide?.active || player.input.override || player.free) return;
    panel.open();
  }
  function allowed() {
    return play && !shot && !app.paused && !player.input.blocked && player.body.grounded && onCourt(player.body.pos);
  }
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input,textarea,select,[contenteditable]')) return;
    if (e.code === 'KeyL' && !e.repeat) return open();
    if (panel.isOpen && e.code === 'Tab') {
      const a = [...content.querySelectorAll('button:not([hidden])')];
      e.preventDefault();
      a[(a.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1) + a.length) % a.length].focus();
    }
    if (e.code === 'KeyZ' && !e.repeat && allowed()) held = 0;
  });
  addEventListener('keyup', e => {
    if (e.code !== 'KeyZ' || held === null) return;
    if (allowed()) {
      const p = player.body.pos;
      const goal = court.targets[courtLocal(p)[1] < 0 ? 0 : 1];
      shot = shoot(p, goal, charge(held), court.ball.position);
      play.shots++;
    }
    held = null;
  });
  addEventListener('blur', () => {
    held = null;
  });
  function update(dt) {
    const p = player.body.pos;
    court.group.visible = Math.hypot(camera.position.x - 21, camera.position.z + 32) < 135;
    if (notice > 0) {
      notice -= dt;
      if (notice <= 0) hud.hidden = true;
    }
    if (!run && !play) return;
    if (player.input.blocked || app.paused) {
      held = null;
      return;
    }
    if (player.state !== 'walk' || player.slide?.active || player.free || player.input.override || player.web.on) {
      reset();
      say('Round ended', 'Press L to play again');
      return;
    }
    hud.hidden = false;
    if (run) {
      const status = tickRace(run, p, dt);
      if (status !== 'run') {
        const t = run.time;
        reset();
        if (status === 'win') {
          const best = !record.dash || t < record.dash;
          if (best) {
            record.dash = t;
            save();
          }
          say(
            best ? 'New best　·　' + t.toFixed(2) + ' s' : 'Made it　·　' + t.toFixed(2) + ' s',
            'Faculty Street　 /　 L to replay',
            5,
          );
        } else say('The bell rang', 'L to try again', 5);
        return;
      }
      const target = deskRoute[run.next],
        { x, z } = target;
      mark.position.set(x, world.terrain.surfaceAt(x, z) + 0.13, z);
      if (run.next === 3) mark.position.y = 6.14;
      arrow.position.y = 1.6 + Math.sin(run.time * 4) * 0.11;
      mark.visible = true;
      const bearing = Math.atan2(x - p.x, p.z - z) - player.follow.yaw;
      pointer.style.transform = 'rotate(' + bearing + 'rad)';
      pointer.hidden = false;
      bar.hidden = true;
      line.textContent = '07:59:' + String(30 + Math.floor(run.time)).padStart(2, '0') + '　·　' + (run.next + 1) + ' / 4';
      sub.textContent = target.label + '　' + Math.round(Math.hypot(x - p.x, z - p.z)) + ' m';
      return;
    }
    if (!onCourt(p)) {
      reset();
      say('Left the court', 'Press L to play again');
      return;
    }
    const b = court.ball;
    b.visible = true;
    pointer.hidden = true;
    bar.hidden = !!shot;
    if (shot) {
      advance(shot, dt, court.level);
      if (shot.age < 0.55) {
        const lift = 1 - T.MathUtils.smoothstep(shot.age, 0.23, 0.55);
        pose(lift, lift * T.MathUtils.smoothstep(shot.age, 0, 0.11));
      }
      const [x, z] = courtPoint(shot.x, shot.z);
      b.position.set(x, shot.y, z);
      b.rotateX(dt * 9);
      line.textContent = shot.scored ? 'Basket!　+' + shot.points + ' pts' : 'In the air';
      sub.textContent = 'Shot ' + play.shots + ' / 5　·　' + play.points + ' pts';
      if (shot.done) {
        if (shot.scored) play.points += shot.points;
        shot = null;
        if (play.shots === 5) {
          const points = play.points,
            best = points > record.hoops;
          reset();
          if (best) {
            record.hoops = points;
            save();
          }
          say((best ? 'New best' : 'Full time') + '　·　' + points + ' pts', 'Five shots　 /　 L to play again', 6);
        }
      }
    } else {
      if (held !== null) held += dt;
      b.position.copy(pose(held === null ? 0 : T.MathUtils.smoothstep(held, 0, 0.32)));
      line.textContent = 'Shot ' + (play.shots + 1) + ' / 5　·　' + play.points + ' pts';
      sub.textContent = held === null ? 'Hold Z　·　release in gold' : 'Release Z in the gold band';
      fill.style.left = charge(held || 0) * 100 + '%';
    }
  }
  return {
    open,
    start,
    update,
    reset,
    court,
    get run() {
      return run;
    },
    get play() {
      return play;
    },
    get ball() {
      return shot;
    },
  };
}
