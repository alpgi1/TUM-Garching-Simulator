import { el } from '../ui/panel.js';
import { deskPanel } from './desk.js';

const symbols = {
  O: 'M15 20v-2a6 6 0 00-12 0v2m10-13a4 4 0 1 1-8 0 4 4 0 1 1 8 0m3-4a4 4 0 0 1 0 8m5 9v-2a6 6 0 0 0-4-5',
  U: 'M12 3 2 8l10 5 10-5-10-5zm-6 7v6q6 6 12 0v-6m3-1v8',

  G: 'M3 19V5l6-2 6 2 6-2v14l-6 2-6-2-6 2zm6-16v14m6-12v14',
  K: 'M8 3Q12 10 16 3l6 3-2 6-3-1v10H7V11l-3 1-2-6z',
  C: 'M2 9a2 2 0 012-2h3l2-3h6l2 3h3a2 2 0 012 2v9a2 2 0 01-2 2H4a2 2 0 01-2-2zm14 4a4 4 0 11-8 0 4 4 0 018 0',
  H: 'M3 6h18M3 12h18M3 18h18',
  L: 'M4 5h16v13H4zM9 9l6 3-6 3zM2 5h20M6 21l3-3m9 3-3-3',
  J: 'M5 3h14v18H5Q3 21 3 19V5q0-2 2-2Zm2 0v18m6-8a3 3 0 1 1 0-6 3 3 0 1 1 0 6Zm-2 3h4',
};
const mark = key =>
  el('span.icon', {
    innerHTML:
      '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      symbols[key] +
      '"/></svg>',
  });

// Share the existing hint slot with nearby doors, slides and the swing guide.
// Only rebuild it on a change of activity, never on movement or pointer lock.
function keyStrip(player, hint) {
  const key = (name, label, style = '') =>
    el('span' + style, {}, el('kbd', {}, name), label);
  const walk = [
    key('WASD', 'Move'), key('Drag', 'Look', '.extra'), key('Shift', 'Run', '.extra'),
    key('Space', 'Jump', '.extra'), key('E', 'Interact / bike'),
  ];
  const swing = [
    el('span.cast', {}, 'Hold', el('kbd', {}, 'X'), 'Web swing'),
    key('B', 'Aim'),
  ];
  const bike = [
    key('W', 'Pedal'), key('A D', 'Steer'), key('S', 'Brake'),
    key('Shift', 'Sprint', '.extra'), key('Space', 'Hop', '.extra'), key('Q', 'Bell'), key('E', 'Get off'),
  ];
  hint.classList.add('controls');
  let last;
  return () => {
    const mode = player.free || player.slide?.active || player.slide?.carrying || player.input.override
      ? 'hidden' : player.riding ? 'bike' : player.canSwing ? 'swing' : 'walk';
    if (last === mode) return;
    last = mode;
    hint.hidden = mode === 'hidden';
    if (!hint.hidden) hint.replaceChildren(...(mode === 'bike' ? bike : walk), ...(mode === 'swing' ? swing : []));
  };
}

export function shelf(app, hint) {
  const { player, ui } = app;
  const desk = document.getElementById('desk');
  const guide = document.getElementById('guide-button');
  const camera = el('button', { 'aria-keyshortcuts': 'C', onclick: () => app.photo.open() }, 'Photo');
  const walk = document.getElementById('mw-walk');
  const stats = document.getElementById('mw-perf');
  const actions = [
    ['M', 'Map & sound', () => ui.fullmap.open()],
    ['T', 'Guided walk · 30 s', () => walk.click()],
    ['P', 'Graphics & performance', () => stats.click()],
    ['B', 'Web swing • aim', () => app.swing.toggle()],
    ['L', 'After class • games', () => app.activities.open()],
    ['U', 'Student life', () => app.life.open()],
    ['O', 'Play together', () => app.online.open()],
    ['', 'Credits', () => ui.credits.open()],
  ];
  const destinations = actions.map(([key, label, go]) =>
    el(
      'button',
      {
        onclick: () => {
          panel.close();
          go();
        },
      },
      label,
      el('kbd', {}, key || '↗'),
    ),
  );
  const shortcuts = document.documentElement.classList.contains('touch-play') ? [
    ['Stick', 'Move or steer'],
    ['Full tilt', 'Run or sprint'],
    ['Drag', 'Look around'],
    ['Use', 'Interact or ride'],
    ['Hold Swing', 'Aim at a roof'],
    ['Release', 'Glide'],
    ['Leap', 'Jump off the web'],
  ] : [
    ['WASD', 'Move'],
    ['Mouse', 'Look around'],
    ['Shift', 'Run'],
    ['Space', 'Jump'],
    ['E', 'Interact or ride'],
    ['Q', 'Bike bell'],
    ['Hold X', 'Swing from a roof'],
    ['B', 'Toggle web aim'],
    ['Right click', 'Hold to swing'],
    ...(player.debug ? [['F', 'Free camera']] : []),
    ['Hold R', 'Get unstuck'],
  ];
  const content = el(
    'div.panel',
    {},
    el('section', {}, el('header', {}, el('small', {}, 'BETWEEN LECTURES'), el('h2', {}, 'Campus menu')), el('nav', {}, destinations)),
    el(
      'section',
      {},
      el('h3', {}, 'Controls'),
      shortcuts.map(([key, label]) => el('div.line', {}, label, el('kbd', {}, key))),
    ),
    el('button.close', { 'aria-label': 'Close', onclick: () => panel.close() }, '×'),
  );
  const { panel } = deskPanel(app, {
    id: 'campus-menu',
    title: 'Campus menu',
    key: 'H',
    label: 'Menu',
    content,
    onOpen() {
      destinations[3].firstChild.textContent = player.webAim ? 'Hide web aim' : 'Show web aim';
      destinations[4].disabled = !!player.input.override || !!player.slide?.active || player.free;
      destinations[1].disabled = player.state !== 'walk' || !!player.slide?.active || player.free;
    },
  });
  const story = el('button', { 'aria-keyshortcuts': 'L', onclick: () => app.activities.open() }, 'Story');
  desk.prepend(guide, app.life.trigger, app.online.trigger, story);
  desk.insertBefore(camera, desk.lastElementChild);
  for (const button of desk.children) {
    const key = button.getAttribute('aria-keyshortcuts');
    const name = key === 'G' ? 'Explore' : button.lastChild.textContent;
    button.replaceChildren(mark(key), el('span.label', {}, name), el('kbd', {}, key));
    button.title = name + ' (' + key + ')';
    button.setAttribute('aria-label', name);
  }
  const update = keyStrip(player, hint);
  update();
  return { panel, update };
}
