// audition.js: the ?sounds page: every sound of the simulator with a play button, its loudness, size, licence and
// author, the sounds made in code, and a few scenes (a walk, a run, the bike ride, the U-Bahn, the Mensa) mixed by the
// same engine as the campus. For listening to everything before a release; nothing here is part of the game.
import { slidePreview } from './preview.js';
import { AudioEngine } from './engine.js';
import { BikeLogic, fakeRide, FAKE_RIDE_EVENTS } from './bike.js';
import { el } from '../ui/panel.js';

const CSS = `
  body { overflow: auto !important; background: #f4f2ee !important; }
  #audition { max-width: 1180px; margin: 0 auto; padding: 22px 26px 60px; font-size: 14px; }
  #audition h1 { font-size: 24px; margin: 0 0 4px; }
  #audition h2 { font-size: 17px; margin: 26px 0 6px; }
  #audition p { margin: 4px 0 10px; opacity: .8; max-width: 860px; }
  #audition .bar { position: sticky; top: 0; z-index: 2; display: flex; gap: 14px; align-items: center; padding: 10px 0; background: #f4f2eeee; }
  #audition table { border-collapse: collapse; width: 100%; font-size: 13px; }
  #audition th { text-align: left; font-weight: 600; opacity: .65; border-bottom: 1px solid #0002; padding: 4px 8px 4px 0; }
  #audition td { border-bottom: 1px solid #0001; padding: 4px 8px 4px 0; vertical-align: middle; }
  #audition td:first-child { width: 44px; }
  #audition td.num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  #audition tbody button { scroll-margin: 80px 0; }
  #audition button { font: inherit; padding: 3px 10px; border-radius: 6px; border: 1px solid #0003; background: #fff; cursor: pointer; }
  #audition button.on { background: #3070b3; color: #fff; border-color: #3070b3; }
  #audition a { color: #3070b3; }
  #audition .warn { color: #8b1d1d; }
`;

export async function audition(ui) {
  for (const e of [ui.loading, ui.hint, ui.hud, document.getElementById('app')]) e?.remove();
  document.head.append(el('style', { text: CSS }));
  const manifest = await (await fetch('./assets/sounds.json')).json();
  const engine = new AudioEngine(manifest, { base: './assets/sounds/' });
  const loaded = engine.load();
  const groups = {};
  for (const [id, s] of Object.entries(manifest.sounds)) (groups[s.group] ??= []).push(id);

  // --- the mixer: what the rows want, merged into one engine frame per animation frame
  const active = new Map();                            // key → { tick(dt, t) → { events, beds, reverb } }
  let last = performance.now();
  const loop = now => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const frame = { events: [], beds: {}, reverb: 0 };
    for (const [key, a] of active) {
      const f = a.tick(dt, engine.now);
      if (!f) { active.delete(key); a.button?.classList.remove('on'); continue; }
      frame.events.push(...(f.events ?? [])); Object.assign(frame.beds, f.beds ?? {}); frame.reverb = Math.max(frame.reverb, f.reverb ?? 0);
    }
    engine.frame(frame);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  const toggle = (key, make) => {
    const button = el('button', { text: '▶', onclick: async () => {
      await engine.ctx.resume(); await loaded;
      if (active.has(key)) { active.delete(key); button.classList.remove('on'); return; }
      const a = make(); a.button = button; active.set(key, a); button.classList.add('on');
    } });
    return button;
  };
  const once = e => toggle(`once:${Math.random()}`, () => { let done = false; return { tick: () => (done ? null : (done = true, { events: [e] })) }; });

  // --- the page
  const volume = el('input', { type: 'range', min: 0, max: 100, value: 80, oninput: () => engine.volumes({ master: volume.value / 100, effects: 1, ambience: 1 }) });
  engine.volumes({ master: 0.8, effects: 1, ambience: 1 });
  const root = el('div#audition', {},
    el('h1', { text: 'Sounds' }),
    el('p', { text: 'Every sound of the simulator, to be heard before a release. ▶ plays a sound once, or starts a loop or a scene until it is pressed again. ' +
      'The recordings were cut and set to a loudness by npm run sounds (tools/sounds.mjs); the rest is made in code (src/audio/procedural.js). ' +
      'Use headphones and a moderate volume: the campus mixes these quieter, by distance and time of day.' }),
    el('p', {}, el('b', { text: 'Worth hearing first: ' }), 'the U-Bahn scenes and ubahn.arrive, ubahn.depart, ubahn.platform; the Mensa scenes and mensa.bed.0, mensa.bed.1; ' +
      'amb.water; amb.birds; the walk (step.hard, step.grass); bike.bell; the wind and the bike ride, which are made in code.'),
    el('div.bar', {}, el('label', {}, 'Volume ', volume), el('button', { text: 'Stop all', onclick: () => { active.clear(); engine.hush(); root.querySelectorAll('button.on').forEach(b => b.classList.remove('on')); } }),
      el('span', { text: `${Object.keys(manifest.sounds).length} recordings, ${(manifest.bytes / 1e6).toFixed(2)} MB` })));

  // scenes
  root.append(el('h2', { text: 'Scenes' }), el('p', { text: 'Mixed as on the campus, with the engine\'s gains, filters and reverb.' }));
  const scenes = [
    ['A walk on paving, then onto a lawn', () => steps(['hard', 'hard', 'hard', 'hard', 'hard', 'hard', 'grass', 'grass', 'grass', 'grass', 'grass', 'grass'], 1.54, 0.55)],
    ['A run on gravel', () => steps(Array(12).fill('gravel'), 3.35, 1)],
    ['Steps under a canopy (the short reverb)', () => steps(Array(8).fill('hard'), 1.54, 0.55, 0.2)],
    ['Landing a jump', () => seq([[0, { sound: 'step.hard.0', bus: 'steps', gain: 0.9, pan: -0.1 }], [0.025, { sound: 'step.hard.3', bus: 'steps', gain: 0.9, pan: 0.1 }], [0, { sound: 'thud.1', bus: 'steps', gain: 0.6 }]])],
    ['MI · West slide · a seated ride from the bridge to the floor', () => slidePreview(0)],
    ['MI · East slide · a strong push and a faster ride lying back', () => slidePreview(1, true)],
    ['The bike: a 30 s ride (asphalt, coasting, paving, setts, a lawn, gravel, a kerb, a stop)', () => ride()],
    ['U-Bahn: a train arriving, heard from the top of the stairs', () => train(0.3, 650, 0.25)],
    ['U-Bahn: a train arriving, heard on the landing', () => train(1, 6000, 2.5)],
    ['U-Bahn: a train leaving, heard on the landing', () => train(1, 6000, 2.5, 'ubahn.depart')],
    ['Mensa at lunch, from its courtyard', () => mensa(0.6, 3000)],
    ['Mensa at lunch, 20 m away', () => mensa(0.1, 860, false)],
    ['A windy open field with birds in the morning', () => bed({ wind: { synth: 'wind', bus: 'ambience', gain: 0.6, cutoff: 1000 }, birds: { sound: 'amb.birds', bus: 'ambience', gain: 0.55 } }, 'bird')],
    ['By a stream', () => bed({ water: { sound: 'amb.water', bus: 'ambience', gain: 0.8, at: null }, wind: { synth: 'wind', bus: 'ambience', gain: 0.25, cutoff: 600 } })],
    ['Traffic 30 m from the main road', () => bed({ traffic: { sound: 'amb.traffic', bus: 'ambience', gain: 0.4, lowpass: 3000 } })],
  ];
  root.append(el('table', {}, el('tbody', {}, scenes.map(([name, make], i) => el('tr', {}, el('td', {}, toggle(`scene${i}`, make)), el('td', { text: name }))))));

  // generated
  root.append(el('h2', { text: 'Made in code' }), el('p', { text: 'The bike\'s tyre at 5 m/s on each cover, the wind, and the one-shots. Nothing to credit.' }));
  const tyre = { synth: 'tyre', bus: 'bike', gain: 0.25, freq: 1050, q: 0.8, am: 0, amDepth: 0 };
  const made = [
    ['Wind, calm', () => bed({ w: { synth: 'wind', bus: 'ambience', gain: 0.2, cutoff: 450 } })],
    ['Wind, a gust', () => bed({ w: { synth: 'wind', bus: 'ambience', gain: 0.8, cutoff: 1200 } })],
    ['Leaves in the trees', () => bed({ l: { synth: 'leaves', bus: 'ambience', gain: 0.35 } })],
    ['Tyre on asphalt', () => bed({ t: tyre })],
    ['Tyre on paving (joints every 0.6 m)', () => ticks({ t: tyre }, 5 / 0.6)],
    ['Tyre on setts', () => bed({ t: { synth: 'tyre', bus: 'bike', gain: 0.35, freq: 800, q: 0.9, am: 42, amDepth: 0.75 } })],
    ['Tyre on a lawn', () => bed({ t: { synth: 'tyre', bus: 'bike', gain: 0.05, freq: 450, q: 0.7 }, s: { synth: 'swish', bus: 'bike', gain: 0.3 } })],
    ['Air in the ears at 7 m/s', () => bed({ a: { synth: 'airflow', bus: 'bike', gain: 0.27, cutoff: 1800 } })],
    ['Freewheel at 6 m/s', () => ticks({}, 49, 'click')],
  ];
  const shots = [['Freewheel click', 'click'], ['Joint tick', 'tick'], ['Chain', 'chain'], ['Kerb thump', 'thump'], ['Mudguard rattle', 'rattle'], ['Brake squeal', 'squeal']];
  root.append(el('table', {}, el('tbody', {},
    made.map(([name, make], i) => el('tr', {}, el('td', {}, toggle(`made${i}`, make)), el('td', { text: name }))),
    shots.map(([name, synth]) => el('tr', {}, el('td', {}, once({ synth, bus: 'bike', gain: 0.7 })), el('td', { text: name }))))));

  // recordings
  root.append(el('h2', { text: 'Recordings' }), el('p', { text: 'Loudness in LUFS: momentary maximum for one-shots, integrated over the loop for beds. Linked sounds keep the level of the one they are linked to.' }));
  const head = el('tr', {}, ['', 'Sound', 'Length', 'Loudness', 'Target', 'Peak', 'Size', 'Licence', 'Author', 'Source'].map(t => el('th', { text: t })));
  const rows = Object.entries(manifest.sounds).map(([id, s]) => {
    const src = manifest.sources[s.source] ?? {};
    const play = s.loop ? toggle(`rec:${id}`, () => bed({ [id]: { sound: id, bus: s.bus, gain: 1, at: null } })) : once({ sound: id, bus: s.bus, gain: 1 });
    const off = Math.abs(s.loudness - s.target) > 1 || s.truePeak > -1;
    return el('tr', {}, el('td', {}, play), el('td', {}, el('code', { text: id }), s.loop ? ' (loop)' : '', s.link ? ` (level of ${s.link})` : ''),
      el('td.num', { text: `${s.duration.toFixed(2)} s` }), el(`td.num${off ? '.warn' : ''}`, { text: `${s.loudness.toFixed(1)} ${s.measure === 'integrated' ? 'I' : 'M'}` }),
      el('td.num', { text: String(s.target) }), el('td.num', { text: `${s.truePeak.toFixed(1)} dBTP` }), el('td.num', { text: `${(s.bytes / 1024).toFixed(0)} kB` }),
      el('td', {}, el('a', { href: src.licenceUrl, target: '_blank', rel: 'noopener', text: src.licence })), el('td', { text: src.author }),
      el('td', {}, el('a', { href: src.page, target: '_blank', rel: 'noopener', text: src.title })));
  });
  root.append(el('table', {}, el('thead', {}, head), el('tbody', {}, rows)));
  document.body.append(root);
  window.audition = { engine, active, manifest };

  // --- what the rows play
  function pick(group) { const g = groups[group]; return g[Math.floor(Math.random() * g.length)]; }
  function bed(beds, birds = null) {
    let next = 0;
    return { tick: (dt, t) => {
      const events = [];
      if (birds && t >= next) { next = t + 2 + 4 * Math.random(); events.push({ sound: pick(Math.random() < 0.7 ? 'bird.blackbird' : 'bird.tit'), bus: 'ambience', gain: 0.5, at: null, rate: 0.97 + 0.06 * Math.random() }); }
      return { beds, events };
    } };
  }
  function seq(list) {
    let done = false;
    return { tick: () => (done ? null : (done = true, { events: list.map(([when, e]) => ({ ...e, when })) })) };
  }
  function steps(sets, rate, gain, reverb = 0) {
    let i = 0, start = null;
    return { tick: (dt, t) => {
      start ??= t;
      if (i >= sets.length) return t - start > i / rate + 0.8 ? null : { reverb };
      const events = [];
      while (i < sets.length && start + i / rate < t + 0.1) {
        events.push({ sound: pick(`step.${sets[i]}`), bus: 'steps', gain: gain * (0.97 + 0.06 * Math.random()), rate: 0.96 + 0.08 * Math.random(), pan: i % 2 ? 0.1 : -0.1, when: Math.max(0, start + i / rate - t) });
        i++;
      }
      return { events, reverb };
    } };
  }
  function ticks(beds, perSecond, synth = 'tick') {
    let next = 0;
    return { tick: (dt, t) => {
      const events = [];
      if (next < t) next = t;
      for (; next < t + 0.12; next += 1 / perSecond) events.push({ synth, bus: 'bike', gain: synth === 'click' ? 0.4 : 0.3, when: next - t, freq: (synth === 'click' ? 3200 : 1700) + 600 * Math.random() });
      return { events, beds };
    } };
  }
  function ride() {
    const logic = new BikeLogic(), due = [...FAKE_RIDE_EVENTS];
    let time = 0;
    return { tick: (dt, t) => {
      time += dt;
      if (time > 30.5) return null;
      const events = [];
      while (due.length && due[0][0] <= time) { const [, type, v] = due.shift(); events.push({ type, v }); }
      const out = { events: [], beds: {} };
      logic.update(dt, t, fakeRide(time), events, out, groups);
      return out;
    } };
  }
  function train(gain, lowpass, platform, sound = 'ubahn.arrive') {
    let time = 0;
    const length = manifest.sounds[sound].duration, id = String(Math.random());
    return { tick: dt => {
      time += dt;
      if (time > length) return null;
      return { beds: {
        train: { sound, bus: 'ambience', gain, lowpass, id, offset: 0, loop: false, at: null },
        platform: { sound: 'ubahn.platform', bus: 'ambience', gain: platform, lowpass, at: null },
        escalator: { sound: 'ubahn.escalator', bus: 'ambience', gain: gain > 0.5 ? 0.5 : 0.08, at: null },
      } };
    } };
  }
  function mensa(gain, lowpass, clatter = true) {
    let next = 0;
    return { tick: (dt, t) => {
      const events = [];
      if (clatter && t >= next) { next = t + 0.7 + 2.3 * Math.random(); events.push({ sound: pick(Math.random() < 0.5 ? 'mensa.cutlery' : 'mensa.dish'), bus: 'ambience', gain: 0.4 * Math.random() + 0.15, pan: Math.random() - 0.5 }); }
      return { events, beds: { m0: { sound: 'mensa.bed.0', bus: 'ambience', gain: 0.9 * gain / 0.6, lowpass, at: null }, m1: { sound: 'mensa.bed.1', bus: 'ambience', gain: 0.55 * gain / 0.6, lowpass, at: null } } };
    } };
  }
}
