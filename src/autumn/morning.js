// The race has its own record. The original dash ended outside the classroom
// and its much shorter time must never block a new personal best.
import { el } from '../ui/panel.js';
import { lecturePlan } from './mw2001.js';
import { lobby, nearLobby, auditoriumPosition } from './lectureVisit.js';

export const startPoint = [257, -269];
export const limit = 45;
const ground = [
  { x: 244, y: 6, z: -270, reach: 5, label: 'Cross the plaza' },
  { x: 219, y: 6, z: -275, reach: 4.7, label: 'Head for MW' },
  { x: 205, y: 6, z: -275.55, reach: 2.55, label: 'Through the open doors' },
  { x: 198.4, y: 6.01, z: -275.55, reach: 2.36, label: 'Enter Faculty Street' },
  { ...lobby, label: 'MW 2001 · Floor 2' },
];
export const threshold = ground.length - 1;
export const aisleFoot = { x: 4.635, y: 0, z: -7.55 };
export const deskRoute = [
  ...ground,
  { ...auditoriumPosition(aisleFoot), reach: 1.55, label: 'Down the right aisle' },
  { ...auditoriumPosition(lecturePlan.goal), reach: 1.62, label: 'Front row · Take your seat' },
];
export function tickRace(run, p, dt, lecture) {
  run.time += dt;
  if (run.time >= limit) return 'late';
  if (lecture?.inside) {
    if (run.next < threshold) return 'missed';
    run.next = Math.max(run.next, threshold + 1);
    if (lecture.seated) return 'win';
  } else if (run.next > threshold) return 'left';
  const t = deskRoute[run.next];
  if (t?.reach && run.next < deskRoute.length - 1 && Math.abs(t.y - p.y) < 1.4 && Math.hypot(t.x - p.x, t.z - p.z) < t.reach)
    run.next++;
  return 'run';
}
export function raceCue(run, p, lecture) {
  const t = deskRoute[run.next],
    meters = Math.round(Math.hypot(t.x - p.x, t.z - p.z));
  const instant = 3600 * 8 - limit + Math.floor(run.time);
  const clock = '07:59:' + String(instant % 60).padStart(2, '0');
  let label = t.label + '  ·  ' + meters + ' m';
  if (run.next === 0) label = 'Hold Shift to run  ·  MW';
  if (run.next === threshold && nearLobby(p)) label = 'E   Take the lift to MW 2001';
  if (
    lecture?.inside &&
    Math.hypot(lecture.local.x - lecturePlan.goal.x, lecture.local.z - lecturePlan.goal.z) < 1.62 &&
    lecture.local.y < 0.8
  )
    label = 'E   Take your seat';
  return { clock, label };
}

const key = 'garching.morning.1';
export function notebook(store) {
  let data;
  try {
    data = JSON.parse(store?.getItem(key));
  } catch {}
  const ok = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
  const best = {
    dash: Number.isFinite(data?.dash) && data.dash > 0 && data.dash <= limit ? data.dash : null,
    lab: ok(data?.lab, 99999) && data.lab > 0 ? data.lab : null,
    photos: ok(data?.photos, 100) ? data.photos : null,
  };
  return {
    best,
    get complete() {
      return Object.values(best).every(v => v !== null);
    },
    finish(id, value) {
      const previous = best[id];
      const improved = previous === null || (id === 'photos' ? value > previous : value < previous);
      if (improved) best[id] = value;
      try {
        store?.setItem(key, JSON.stringify(best));
      } catch {}
      return improved;
    },
  };
}

// Original cut-paper illustration of the lamps, fold-out desks and projection cone.
function print() {
  let seats = '',
    lights = '';
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 12; j++) {
      const x = -12 + j * 23 + (i % 2) * 10;
      if (Math.abs(x - 66) < 7 + i * 2 || Math.abs(x - 196) < 7 + i * 2) continue;
      const y = 114 + 14 * i - ((x - 120) / 71) ** 2;
      seats +=
        '<g transform="translate(' +
        x +
        ' ' +
        y +
        ')"><rect x="-10" y="-6" width="21" height="17" rx="3" fill="' +
        ['#347c80', '#20626c', '#164558', '#0c3446'][i] +
        '" stroke="#0a3346"/><path d="M-7 -3H7" stroke="#fdd388" stroke-width="2.6"/></g>';
    }
  }
  for (const [x, y] of [
    [25, 15],
    [69, 25],
    [120, 29],
    [176, 23],
    [218, 12],
  ]) {
    lights +=
      '<g transform="translate(' +
      x +
      ' ' +
      y +
      ')"><path d="M0 -45V0" stroke="#9dc6bd"/><circle r="8" fill="#ffc16b" opacity=".14"/><circle r="2.7" fill="#ffdda5"/></g>';
  }
  return el('span.lecture-print', {
    'aria-hidden': 'true',
    innerHTML:
      '<svg viewBox="0 0 240 162" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M0 0H240V162H0Z" fill="#0c3446"/><path d="M0 18Q120 69 240 15V96Q119 137 0 95Z" fill="#145360"/><path d="M0 36Q120 93 240 34M0 30Q120 86 240 28" stroke="#70a59c"/><path d="M0 90Q120 122 240 90V145H0Z" fill="#de8651"/><path d="M20 5L167 54V98Z" fill="#ffe5a0" opacity=".2"/><path d="M71 52H166V100H71Z" fill="#fbe8bc" stroke="#12394b" stroke-width="5"/><path d="M119 60L137 92H101Z" stroke="#134655" stroke-width="1.75"/><path d="M80 79H109M109 79L129 78L157 72" stroke="#c7532d" stroke-width="1.8"/><path d="M129 79L157 84" stroke="#257377" stroke-width="2"/><path d="M50 91H62V110H50Z" fill="#163947"/>' +
      lights +
      seats +
      '</svg>',
  });
}
const story = [
  ['dash', '01', 'Beat the bell', '45 seconds. Run from U6, take the lift and sit down in MW 2001.'],
  ['lab', '02', 'First light', 'Align three mirror paths to bring the projector back to life.'],
  ['photos', '03', 'Field notes', 'Frame three architectural details in the MI hall.'],
];
const ending = {
  dash: [
    'A seat in time',
    'The lecturer dims the lights. The projector clicks, but the screen stays dark. Can you line up its mirrors?',
  ],
  lab: [
    'The beam is back',
    'Light hits the screen. Your last assignment is across campus. Find three ways that geometry catches the light in MI.',
  ],
  photos: ['Three views of MI', 'The suspended sphere, the display and the slides make a neat set. Your photographs are ready.'],
  late: [
    'The bell rang',
    'Try the open bay on the right, turn left inside MW and take the lift. In the hall, follow the aisle down to the front.',
  ],
};
const valueText = (id, n) => (id === 'dash' ? n.toFixed(2) + ' s' : id === 'lab' ? n + ' turns' : n + ' / 100');
export function morningPages(app, book, { start, stop, playing, openRoom, closeRoom, hoops, diary, study }) {
  const { player, ui } = app;
  let endingId = null,
    pending = null;
  const storyNote = el('span.brief', {}, 'You’re on projector duty in MW 2001. Your partner has the slides. You have the cable.');
  const counter = el('small.counter');
  const options = story.map(([id, no, title, text]) =>
    el(
      'button.chapter' + (id === 'dash' ? '.challenge' : ''),
      { onclick: () => start(id), 'data-mode': id },
      el('strong.no', {}, no),
      el('span.chapter-copy', {}, el('b', {}, title), el('span', {}, text)),
      el('em'),
    ),
  );
  const stopBtn = el(
    'button.end',
    {
      onclick: () => {
        stop();
        panel.close();
      },
    },
    'End current game',
  );
  const visitBtn = el('button.visit', {
    onclick: () => {
      panel.close();
      if (player.lecture.inside) closeRoom();
      else openRoom();
    },
  });
  const cafe = study && el('button.mi-cafe', { onclick: () => start('coffee') }, 'Visit MI café  ↗');
  const grade = el('small');
  const exam =
    study &&
    el(
      'button.free-play.pg-exam',
      { onclick: () => start('pgdp') },
      el('span.game-icon', {
        'aria-hidden': 'true',
        innerHTML:
          '<svg viewBox="0 0 84 56" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"><rect x="12" y="6" width="60" height="37" rx="4"/><path d="M12 43l-8 7h76l-8-7M33 18l-7 6 7 6m18-12 7 6-7 6m-6-15-6 18"/></svg>',
      }),
      el(
        'span',
        {},
        el('b', {}, 'PGdP · Java exam'),
        el('span', {}, 'Find the open laptop in the Rechnerhalle and solve one Java problem.'),
      ),
      grade,
    );
  const hero = el('section.lecture-hero', {}, el('div.copy', {}, counter, el('h2', {}, 'The 08:00 demo'), storyNote), print());
  const result = el('section.morning-result', { hidden: true });
  const title = el('small', {}, 'STUDENT LIFE　 /　 GARCHING');
  const menu = el(
    'div.morning-menu',
    {},
    hero,
    el('div.chapters', {}, options),
    el('div.morning-actions', {}, visitBtn, cafe, stopBtn),
    exam,
    el('div.term', {}, el('h3', {}, 'Open court'), el('span', {}, 'Free play')),
    hoops,
    el('div.term', {}, el('h3', {}, 'Campus calendar'), el('span', {}, 'Visit the area　↗')),
    diary,
    el('p', {}, 'Selected editions. Visits use the current campus scene and time.'),
  );
  const close = el('button.close', { 'aria-label': 'Close activities', onclick: () => panel.close() }, '×');
  const content = el('div.panel', {}, title, menu, result, close);
  function refresh() {
    let count = 0;
    options.forEach((b, i) => {
      const [id] = story[i];
      const val = book.best[id],
        done = val !== null;
      count += +done;
      b.classList.toggle('finished', done);
      b.querySelector('em').textContent = done ? '✓  ' + valueText(id, val) : 'Play  ↗';
    });
    if (study) grade.textContent = study.passed ? 'PASSED  ✓' : 'PRACTICE  ↗';
    const active = playing();
    counter.textContent = book.complete ? 'ALL THREE COMPLETE　✓' : 'MORNING STORY　 /　 ' + count + ' OF 3';
    stopBtn.hidden = !active;
    visitBtn.textContent = player.lecture.inside ? 'Return to Faculty Street  ↗' : 'Explore MW 2001  ↗';
    if (active) counter.textContent = 'PAUSED　 /　 L TO RESUME';
  }
  const panel = ui.panels.create({
    id: 'after-class',
    content,
    pause: true,
    onOpen() {
      panel.root.inert = false;
      refresh();
      menu.hidden = !!endingId;
      result.hidden = !endingId;
      content.scrollTop = 0;
      (endingId ? result.querySelector('button.next') : options[0]).focus({ preventScroll: true });
    },
    onClose() {
      player.lecture.project(true);
      panel.root.inert = true;
      endingId = null;
      pending = null;
    },
  });
  panel.root.setAttribute('aria-label', 'After class');
  panel.root.classList.add('notebook');
  panel.root.inert = true;
  function open() {
    if (panel.isOpen) return panel.close();
    if (player.input.blocked || player.slide?.active || player.input.override || player.free) return;
    if (pending !== null) return showResult();
    panel.open();
  }
  function finish(id, value, photos = []) {
    const late = id === 'late',
      better = !late && book.finish(id, value);
    const [heading, body] = ending[id],
      next = late ? 'dash' : id === 'dash' ? 'lab' : id === 'lab' ? 'photos' : null;
    const again = el(
      'button.next',
      { onclick: () => (next ? start(next) : overview()) },
      late ? 'Try again' : next ? 'Continue to ' + story.find(s => s[0] === next)[2] + '   →' : 'Back to activities',
    );
    const pictures = el(
      'div.prints',
      {},
      photos.map((src, i) =>
        src
          ? el(
              'a',
              { href: src, download: 'Garching-Field-' + (i + 1) + '.jpg' },
              el('img', { src, alt: 'Field study ' + (i + 1) }),
              el('span', {}, '0' + (i + 1) + '   ↓'),
            )
          : null,
      ),
    );
    const summary =
      id === 'photos'
        ? (book.complete ? 'Your morning is complete. ' : 'Your field study is complete. ') +
          (photos.some(Boolean)
            ? 'Choose a print to keep it on this device.'
            : 'This browser could not save the images. Your score still counts.')
        : body;
    result.replaceChildren(
      el(
        'div.done-head',
        {},
        el(
          'div',
          {},
          el('small', {}, late ? '07:59 → 08:00' : (better ? 'PERSONAL BEST' : 'RESULT') + '   /   ' + valueText(id, value)),
          el('h2', {}, heading),
          el('p', {}, summary),
        ),
        print(),
      ),
      ...(photos.some(Boolean) ? [pictures] : []),
      el(
        'div.morning-actions',
        {},
        again,
        next ? el('button', { onclick: overview }, 'All activities') : el('button', { onclick: () => start(id) }, 'Reshoot'),
      ),
    );
    endingId = id;
    pending = id === 'dash' || id === 'lab' ? 1.65 : 0;
    if (!pending) showResult();
  }
  function overview() {
    player.lecture.project(true);
    result.hidden = true;
    menu.hidden = false;
    endingId = null;
    pending = null;
    refresh();
    content.scrollTop = 0;
    options[0].focus({ preventScroll: true });
  }
  function showResult() {
    pending = null;
    if (!player.input.blocked) panel.open();
    else endingId = null;
  }
  function update(dt) {
    if (pending !== null && !player.input.blocked && (pending -= dt) <= 0) showResult();
  }
  function cancel() {
    pending = endingId = null;
  }
  function keys(e) {
    if (e.code === 'KeyL' && !e.repeat) return open();
    if (!panel.isOpen || e.code !== 'Tab') return;
    const a = [...content.querySelectorAll('button,a')].filter(o => !o.closest('[hidden]'));
    e.preventDefault();
    a[(a.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1) + a.length) % a.length].focus();
  }
  return {
    open,
    close: () => panel.close(),
    finish,
    update,
    cancel,
    keys,
    get pending() {
      return pending !== null;
    },
  };
}
