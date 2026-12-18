// Calendar cards identify an edition, not live event listings. Activities
// run on the campus timeline and pause when any notebook opens.
import * as T from 'three/webgpu';
import { el } from '../ui/panel.js';
import { buildCourtGame, courtPoint, courtLocal, onCourt, courtBearing, charge, shoot, advance } from './courtGame.js';

import { morningPages, notebook, startPoint, deskRoute, raceCue, tickRace } from './morning.js';
import { lightLab } from './lightLab.js';
import { fieldStudy } from './fieldStudy.js';
import { pgdpVisit } from './pgdpVisit.js';
import { lobby } from './lectureVisit.js';
export { startPoint, deskRoute, tickRace };

const diary = [
  ['06 MAY', '2026', 'TUM Campuslauf', 'Campus Garching', 'u6'],
  ['03 OCT', '2026', 'Open House', 'Research campus', 'mw'],
  ['27–29 NOV', '2026', 'hackaTUM', 'Mathematics & Informatics', 'mi'],
  ['14–16 DEC', '2026', 'GLÜHNIX', 'MW courtyard', 'mw'],
  ['14–18 JUN', '2027', 'GARNIX Open Air', 'MI square', 'square'],
];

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
function courtBadge() {
  const inner = 'M2 28H82M42 1V55M18 5C55 16 28 40 18 51M66 5C29 16 56 40 66 51';
  return el('span.game-icon', {
    innerHTML:
      '<svg viewBox="0 0 84 56" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><circle cx="42" cy="28" r="26"/><path d="' +
      inner +
      '"/></svg>',
  });
}
export function afterClass(app, hasRechnerhalle) {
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
    pages.cancel();
    document.body.classList.remove('in-match');
    player.lecture.project(true);
    field.reset();
    study?.reset();
    run = play = shot = held = null;
    mark.visible = court.ball.visible = false;
    notice = 0;
    hud.hidden = true;
  }
  player.onPlace(reset);
  function start(mode) {
    if (player.slide?.active || player.input.override || player.free) return;
    pages.close();
    reset();
    if (mode === 'pgdp' || mode === 'coffee' || mode === 'rechnerhalle') return study?.start(mode);
    if (mode === 'lab') {
      if (!player.lecture.inside) openRoom();
      player.lecture.sit();
      player.lecture.project(false);
      lab.open();
      return;
    }
    if (mode === 'photos') return field.start();
    const isRace = mode === 'dash';
    const [x, z] = isRace ? startPoint : courtPoint(0, -6.7);
    player.follow.want = isRace ? 3.6 : 4.15;
    player.safe.clear();
    player.put(world.freeSpot(x, z, 0.33, 1.8), isRace ? -Math.PI * 0.52 : courtBearing, isRace ? -0.09 : 0.09);
    document.body.classList.add('in-match');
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
  function openRoom() {
    player.put(lobby, lobby.yaw, 0);
    player.lecture.enter();
  }
  const hoopBest = el('small', {}, record.hoops ? 'BEST　' + record.hoops + ' pts' : '5 SHOTS');
  const hoops = el(
    'button.challenge.free-play',
    { onclick: () => start('hoops') },
    courtBadge(),
    el('span', {}, el('b', {}, 'Five at the court'), el('span', {}, 'Pick a distance. Hold Z and release in the gold band.')),
    hoopBest,
  );
  const book = notebook(store);
  const field = fieldStudy(app, {
    onWin: (score, photos) => pages.finish('photos', score, photos),
    onQuit: () => say('Assignment closed', 'L to start over'),
  });
  const lab = lightLab(app, {
    onWin: n => {
      player.lecture.project(true);
      pages.finish('lab', n);
    },
    onQuit: () => {
      player.lecture.project(true);
      say('Calibration cancelled', 'L to try again');
    },
  });

  const study = hasRechnerhalle ? pgdpVisit(app, store, () => !run && !play && !field.active && !pages.pending, say) : null;
  player.study = study;
  const pages = morningPages(app, book, {
    start,
    stop: reset,
    playing: () => !!(run || play || field.active || study?.guided),
    study,
    openRoom,
    closeRoom: () => player.lecture.leave(),
    hoops,
    diary: diary.map(([date, year, title, place, dest]) =>
      el(
        'button.date',
        {
          onclick: () => {
            pages.close();
            app.guide.visit(dest);
          },
        },
        el('b', {}, date),
        el('small', {}, year),
        el('strong', {}, title),
        el('span', {}, place + '  ↗'),
      ),
    ),
  });
  const open = pages.open;
  function allowed() {
    return play && !shot && !app.paused && !player.input.blocked && player.body.grounded && onCourt(player.body.pos);
  }
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input,textarea,select,[contenteditable]')) return;
    pages.keys(e);
    if (e.code === 'KeyZ' && !e.repeat) beginAction();
  });
  addEventListener('keyup', e => {
    if (e.code === 'KeyZ') endAction();
  });
  function beginAction() {
    if (app.paused || player.input.blocked) return;
    if (player.lecture.seated && !pages.pending) return start('lab');
    if (allowed()) held = 0;
  }
  function endAction(cancel = false) {
    if (held === null) return;
    if (!cancel && allowed()) {
      const p = player.body.pos;
      const goal = court.targets[courtLocal(p)[1] < 0 ? 0 : 1];
      shot = shoot(p, goal, charge(held), court.ball.position);
      play.shots++;
    }
    held = null;
  }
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
    pages.update(dt);
    study?.update(dt);
    if (field.active) {
      if (!app.paused && !player.input.blocked) field.update(dt);
      return;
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
      const status = tickRace(run, p, dt, player.lecture);
      if (status !== 'run') {
        const t = run.time;
        reset();
        if (status === 'win') {
          player.lecture.project(false);
          pages.finish('dash', t);
        } else if (status === 'late') pages.finish('late');
        else say('Missed a marker', 'L to try again', 5);
        return;
      }
      const { x, y, z } = deskRoute[run.next],
        inside = player.lecture.inside;
      if (!mark.layers.isEnabled(inside ? 2 : 0)) mark.traverse(o => o.layers.set(inside ? 2 : 0));
      mark.scale.setScalar(inside ? 0.44 : 1);
      mark.position.set(x, (run.next >= 3 ? y : world.terrain.surfaceAt(x, z)) + 0.08, z);
      arrow.position.y = 1.6 + Math.sin(run.time * 4) * 0.11;
      mark.visible = true;
      const bearing = Math.atan2(x - p.x, p.z - z) - player.follow.yaw;
      pointer.style.transform = 'rotate(' + bearing + 'rad)';
      pointer.hidden = false;
      bar.hidden = true;
      const cue = raceCue(run, p, player.lecture);
      line.textContent = cue.clock + '　·　' + (run.next + 1) + ' / ' + deskRoute.length;
      sub.textContent = cue.label;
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
            hoopBest.textContent = 'BEST　' + points + ' pts';
            save();
          }
          say((best ? 'New best' : 'Full time') + '　·　' + points + ' pts', 'Five shots　 /　 L to play again', 6);
        }
      }
    } else {
      if (held !== null) held += dt;
      b.position.copy(pose(held === null ? 0 : T.MathUtils.smoothstep(held, 0, 0.32)));
      line.textContent = 'Shot ' + (play.shots + 1) + ' / 5　·　' + play.points + ' pts';
      sub.textContent = player.input.touch ? 'Hold Shoot · release in gold' : held === null ? 'Hold Z　·　release in gold' : 'Release Z in the gold band';
      fill.style.left = charge(held || 0) * 100 + '%';
    }
  }
  return {
    open,
    start,
    update,
    reset,
    court,
    study,
    beginAction,
    endAction,
    get showingResult() {
      return pages.pending;
    },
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
