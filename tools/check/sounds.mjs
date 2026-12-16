// sounds.mjs: the checks of the sounds (batch 4b.3; docs/plans/4b.md 5.9, docs/plans/4b-sounds.md).
//
//   npm run check:sounds                       all
//   node tools/check/sounds.mjs assets bike    some: assets, steps, borders, birds, ubahn, mensa, wind, bike, engine
//
// 1. assets   every entry of assets/sounds.json: the file is there with its size, decodes, has a CC0, public-domain or
//             CC BY licence with author and links, is within 1 LU of its target and below -1 dBTP; loops have valid
//             points and a seam without a jump; all files together are below 4 MB; every source is in CREDITS.md.
// 2. director on the real CollisionWorld with the browser's Body and Avatar and a fake sink:
//    steps    steps per metre = 2 / stride, walking and running; the steps' sets follow the cover under the feet
//    borders  the set changes within one step of crossing from a footway onto the lawn
//    birds    phrases and the bed by day, nothing at 23:00
//    ubahn    the trains only within 40 m of an exit's stair pit, louder and brighter down in it; the timetable
//    mensa    murmur at lunch on a weekday, nothing at night or at the weekend or 50 m away
//    wind     follows the gust; louder over open ground than between buildings
//    bike     the scripted ride: the tyre follows the cover, freewheel clicks only when coasting at the right rate,
//             a squeal at the hard stop, the bell at most every 0.4 s
// 3. engine   src/audio/engine.js on a fake AudioContext: the scripted walk plays without errors, never more than 24
//             voices, a burst of 300 one-shots is cut to 24 without stopping a bed, one-shots skip the MP3 delay,
//             a one-pass bed asked for after its end takes no voice
import { readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { decode, mono } from '../sounds/decode.mjs';
import * as D from '../sounds/dsp.mjs';
import { ROOT, loadScene, Walker, hms, scriptedWalk, stairsOf } from './soundscape.mjs';
import { ubahnSlot, ARRIVE_AT, DEPART_AT } from '../../src/audio/director.js';
import { fakeRide, FAKE_RIDE_EVENTS, BikeInput, WHEEL } from '../../src/audio/bike.js';
import { AudioEngine } from '../../src/audio/engine.js';
import { breeze, smoothGust, WIND_VOLUME } from '../../src/audio/breeze.js';
import { MAX_VOICES } from '../../src/audio/voices.js';
import { FakeAudioContext } from './fakeaudio.mjs';

const only = process.argv.slice(2);
const want = k => !only.length || only.includes(k);
const fails = [];
const report = (what, msg) => { fails.push(`${what}: ${msg}`); console.log(`  FAIL ${what}: ${msg}`); };
const f1 = v => v.toFixed(1), f2 = v => v.toFixed(2);
const manifest = JSON.parse(readFileSync(join(ROOT, 'assets', 'sounds.json'), 'utf8'));
const DT = 1 / 30;

// ------------------------------------------------------------------ 1. the assets

const LICENCE = /^(CC0 1\.0|Public domain|Public Domain Mark 1\.0|CC BY [34]\.0)$/i, BANNED = /SA|NC|ND|GPL/i;
if (want('assets')) {
  console.log('assets');
  const credits = readFileSync(join(ROOT, 'CREDITS.md'), 'utf8');
  let total = 0, worst = { lu: 0, tp: -99, seam: -99 };
  for (const [key, src] of Object.entries(manifest.sources)) {
    if (!LICENCE.test(src.licence) || BANNED.test(src.licence)) report(key, `licence "${src.licence}" is not CC0, public domain or CC BY`);
    for (const f of ['author', 'page', 'licenceUrl', 'title']) if (!src[f]) report(key, `no ${f}`);
    if (!credits.includes(src.page) || !credits.includes(src.author)) report(key, 'not in CREDITS.md');
  }
  for (const [id, s] of Object.entries(manifest.sounds)) {
    const file = join(ROOT, 'assets', 'sounds', s.file);
    if (!existsSync(file)) { report(id, `${s.file} is missing`); continue; }
    const bytes = readFileSync(file);
    total += bytes.length;
    if (bytes.length !== s.bytes) report(id, `${bytes.length} bytes, the manifest says ${s.bytes}`);
    if (!manifest.sources[s.source]) report(id, `unknown source ${s.source}`);
    let x, sr, channels;
    try { const d = await decode(bytes, id); channels = d.channels; x = mono(channels); sr = d.sampleRate; } catch (e) { report(id, `does not decode: ${e.message}`); continue; }
    if (Math.abs(x.length / sr - s.duration) > 0.05) report(id, `lasts ${f2(x.length / sr)} s, the manifest says ${s.duration}`);
    if (s.channels && channels.length !== s.channels) { report(id, 'unexpected channel count'); continue; }
    let part = x;
    if (s.loop) {
      const s0 = Math.round(s.loop.start * sr), s1 = Math.round(s.loop.end * sr);
      if (!(s0 >= 0 && s1 > s0 + sr && s1 <= x.length)) { report(id, `bad loop ${s.loop.start}-${s.loop.end}`); continue; }
      const seam = D.seam(x, s0, s1, Math.round(0.05 * sr));
      if (s.channels === 2) {
        if (!channels[0].some((v, i) => Math.abs(v - channels[1][i]) > 1e-4)) report(id, 'identical stereo channels');
        for (const c of channels) {
          if (D.seam(c, s0, s1, Math.round(0.05 * sr)) > 0) report(id, 'seam on individual channel');
          if (D.loudness(c, sr).truePeak > -1) report(id, 'true peak on individual channel');
        }
      }
      worst.seam = Math.max(worst.seam, seam);
      if (seam > 0) report(id, `the loop's seam jumps ${f1(seam)} dB over the steps around it`);
      part = x.subarray(s0, s1);
    }
    const L = D.loudness(part, sr), got = s.measure === 'integrated' ? L.integrated : L.momentaryMax, tp = D.loudness(x, sr).truePeak;
    worst.lu = Math.max(worst.lu, Math.abs(got - s.target)); worst.tp = Math.max(worst.tp, tp);
    if (Math.abs(got - s.target) > 1) report(id, `${f1(got)} LUFS (${s.measure}), target ${s.target}`);
    if (tp > -1) report(id, `true peak ${f1(tp)} dBTP`);
  }
  console.log(`  ${Object.keys(manifest.sounds).length} sounds from ${Object.keys(manifest.sources).length} sources, ${(total / 1e6).toFixed(2)} MB; ` +
    `loudness at most ${f2(worst.lu)} LU off target, true peak at most ${f1(worst.tp)} dBTP, loop seams at most ${f1(worst.seam)} dB`);
  if (total > 4e6) report('assets', `${(total / 1e6).toFixed(2)} MB in all, more than 4 MB`);
}

// ------------------------------------------------------------------ 2. the director

const needScene = ['steps', 'borders', 'birds', 'ubahn', 'mensa', 'wind', 'bike', 'engine'].some(want);
const scene = needScene ? loadScene() : null;
const DAY = { seconds: hms('11:00'), weekday: 4 };

/** Walk from `from` along dir for `seconds`; returns frames { t, pos, along, steps (the director's step events) }. */
function walk(from, dir, seconds, { run = false, clock = DAY, director = scene.director() } = {}) {
  const w = new Walker(scene), out = [];
  w.place(from[0], from[1], Math.atan2(dir.x, -dir.z));
  for (let t = 0; t < seconds; t += DT) {
    const moved = w.frame(DT, dir, run), f = director.update(DT, w.state(t, clock, moved));
    const p = w.body.pos;
    const last = out.at(-1), path = last ? last.path + Math.hypot(p.x - last.x, p.z - last.z) : 0;
    out.push({ t, x: p.x, z: p.z, path, along: (p.x - from[0]) * dir.x + (p.z - from[1]) * dir.z, steps: f.events.filter(e => e.step), feet: moved.steps, frame: f });
  }
  return out;
}

if (want('steps')) {
  console.log('steps');
  const ear = { x: 188.52, y: 15.73, z: -251.19 };
  const lecture = scene.director().update(DT, {
    ear, lecture: true, player: { ...ear, speed: 1.4 }, clock: DAY, gust: 1,
    steps: [{ x: 7.55, y: 5.1, z: 9.6, side: 0 }], landed: 0,
  });
  if (Object.keys(lecture.beds).length || lecture.events[0]?.step !== 'hard' || !lecture.reverb)
    report('MW 2001', 'expected a hard indoor step with room reverb and no outdoor beds');
  // the lawns and footways north of U6 exit A, walking north (the distance is the path walked, not the straight line)
  for (const [run, stride] of [[false, 1.816], [true, 2.39]]) {
    const frames = walk([262, -206], { x: 0, z: -1 }, run ? 14 : 20, { run });
    const from = frames.findIndex(f => f.t >= 3), a = frames[from], b = frames.at(-1);
    const n = frames.slice(from + 1).reduce((s, f) => s + f.steps.length, 0), m = b.path - a.path;
    const per = n / m, expect = 2 / stride;
    console.log(`  ${run ? 'running' : 'walking'}: ${n} steps over ${f1(m)} m = ${f2(per)} per metre (2 / ${stride} m = ${f2(expect)})`);
    if (Math.abs(per - expect) / expect > 0.08) report(`steps ${run ? 'running' : 'walking'}`, `${f2(per)} steps per metre, expected ${f2(expect)}`);
  }
}

if (want('borders')) {
  console.log('borders');
  // footway (asphalt, hard steps) east onto the lawn, 45 m north of U6 exit A
  const from = [243, -300], dir = { x: 1, z: 0 }, cls = scene.probe.classes, name = (x, z) => cls[scene.world.classAt(x, z)];
  let border = null;
  for (let s = 0; s < 15; s += 0.05) if (name(from[0] + s, from[1]) === 'lawn') { border = s; break; }
  const frames = walk(from, dir, 9);
  const steps = frames.flatMap(f => f.steps.map((e, i) => ({ set: e.step, along: f.along, foot: f.feet[i] })));
  const firstGrass = steps.find(s => s.set === 'grass'), lastHard = steps.filter(s => s.set === 'hard').at(-1);
  const wrong = steps.filter(s => s.foot && (s.foot.x - from[0] < border - 0.6 ? s.set !== 'hard' : s.foot.x - from[0] > border + 0.6 ? s.set !== 'grass' : false));
  console.log(`  footway to lawn at ${f2(border)} m: last hard step at ${f2(lastHard?.along ?? NaN)} m, first grass step at ${f2(firstGrass?.along ?? NaN)} m (the body's position); ` +
    `${steps.length} steps, ${wrong.length} on the wrong set for the ground under the foot`);
  if (!firstGrass || firstGrass.along - border > 0.95) report('borders', `the first grass step came ${f2((firstGrass?.along ?? Infinity) - border)} m after the border, more than a step (0.91 m)`);
  if (lastHard && lastHard.along - border > 0.95) report('borders', `a hard step ${f2(lastHard.along - border)} m into the lawn`);
  if (wrong.length) report('borders', `${wrong.length} steps on the wrong set`);
}

if (want('birds')) {
  console.log('birds');
  // the spot with the most trees round it in the middle of the campus (the first one found with the most)
  let best = null;
  for (let x = 100; x <= 420; x += 15) for (let z = -600; z <= 0; z += 15) { const d = scene.probe.treeDensity(x, z); if (!best || d > best.d) best = { x, z, d }; }
  for (const [time, expect] of [['07:00', true], ['13:00', true], ['23:00', false], ['03:00', false]]) {
    const dir = scene.director(3), clock = { seconds: hms(time), weekday: 4 };
    let phrases = 0, bed = 0;
    for (let t = 0; t < 120; t += DT) {
      const f = dir.update(DT, { t, ear: { x: best.x, y: scene.terrain.surfaceAt(best.x, best.z) + 1.6, z: best.z }, player: null, steps: [], landed: 0, clock, gust: 0.5, bike: null });
      phrases += f.events.filter(e => e.bird != null).length; bed = Math.max(bed, f.beds.birds?.gain ?? 0);
    }
    console.log(`  ${time} in the trees at ${best.x}, ${best.z} (density ${f2(best.d)}): ${phrases} phrases in 2 min, bed ${f2(bed)}`);
    if (expect && (phrases < 8 || bed < 0.05)) report(`birds ${time}`, `${phrases} phrases, bed ${f2(bed)}: too few`);
    if (!expect && (phrases || bed > 0)) report(`birds ${time}`, `${phrases} phrases, bed ${f2(bed)} at night`);
  }
}

/** One frame of a fresh director at a spot (ear at standing height), at a time of day. */
function at(x, z, clock, { y = null, director = scene.director() } = {}) {
  const ear = { x, y: (y ?? scene.world.support(x, z, scene.terrain.surfaceAt(x, z) + 1)) + 1.6, z };
  return director.update(DT, { t: 0, ear, player: null, steps: [], landed: 0, clock, gust: 0.5, bike: null });
}

if (want('ubahn')) {
  console.log('ubahn');
  const train = { seconds: hms('11:00') + ARRIVE_AT + 10, weekday: 4 };   // 10 s into an arrival
  // a grid over the campus: the trains are heard only near an exit
  let heard = 0, far = 0, maxFar = 0;
  for (let x = 100; x <= 420; x += 10) for (let z = -600; z <= 0; z += 10) {
    const f = at(x, z, train), g = Math.max(f.beds.ubahnTrain?.gain ?? 0, f.beds.ubahnPlatform?.gain ?? 0, f.beds.ubahnEscalator?.gain ?? 0);
    const d = Math.min(...scene.probe.exits.map(e => Math.hypot(Math.max(e.pit.x0 - x, 0, x - e.pit.x1), Math.max(e.pit.z0 - z, 0, z - e.pit.z1))));
    if (g > 0.0005) { heard++; if (d > 40) { far++; maxFar = Math.max(maxFar, d); } }
  }
  console.log(`  a 10 m grid at an arrival: heard at ${heard} points, ${far} of them more than 40 m from a stair pit`);
  if (far) report('ubahn', `heard ${f1(maxFar)} m from the nearest stair pit`);
  if (!heard) report('ubahn', 'never heard');
  // down the stairs of each exit: louder and brighter than at the top
  for (const ref of ['A', 'B', 'C']) {
    const s = stairsOf(scene, ref), e = scene.probe.exits.find(q => q.ref === ref);
    const top = at(s.x, s.start - s.dir * 4, train), floor = at(e.pit.cx, e.pit.cz, train, { y: e.pit.floor }), away = at(s.x, s.start - s.dir * 30, train);
    const g = f => f.beds.ubahnTrain?.gain ?? 0, lp = f => f.beds.ubahnTrain?.lowpass ?? 0;
    console.log(`  exit ${ref}: train gain ${f2(g(floor))} on the landing, ${f2(g(top))} at the top, ${f2(g(away))} 26 m away; low-pass ${lp(floor).toFixed(0)} / ${lp(top).toFixed(0)} / ${lp(away).toFixed(0)} Hz`);
    if (!(g(floor) > 2 * g(top) && g(top) > g(away) && lp(floor) > 2 * lp(top))) report(`ubahn ${ref}`, 'not louder and brighter down the stairs');
  }
  // the timetable: arrivals and departures in the day, none at night
  const e = scene.probe.exits[0], cyc = [];
  for (let s = hms('11:00'); s < hms('11:20'); s += 1) {
    const f = at(e.pit.cx, e.pit.cz, { seconds: s, weekday: 4 }, { y: e.pit.floor }), b = f.beds.ubahnTrain;
    const k = b ? b.sound : '-';
    if (cyc.at(-1)?.k !== k) cyc.push({ k, at: s - hms('11:00') });
  }
  console.log(`  11:00-11:20 on exit A's landing: ${cyc.map(c => `${c.k === '-' ? 'quiet' : c.k.replace('ubahn.', '')} from ${c.at} s`).join(', ')}`);
  const arrivals = cyc.filter(c => c.k === 'ubahn.arrive').map(c => c.at), departs = cyc.filter(c => c.k === 'ubahn.depart').map(c => c.at);
  if (arrivals.join() !== `${ARRIVE_AT},${600 + ARRIVE_AT}` || departs.join() !== `${DEPART_AT},${600 + DEPART_AT}`) report('ubahn', 'the timetable is off');
  const night = at(e.pit.cx, e.pit.cz, { seconds: hms('02:00') + ARRIVE_AT + 5, weekday: 4 }, { y: e.pit.floor });
  const ear = { x: 251.125, y: -0.35, z: -211.467 };
  for (const [phase, sound] of [[31, 'ubahn.arrive'], [301, 'ubahn.depart'], [411, undefined]]) {
    const clock = { seconds: hms('11:00') + phase, weekday: 4 };
    const f = scene.director().update(DT, { t: 0, ear, player: { ...ear, speed: 1.4 }, platform: true,
      steps: [{ ...ear, y: -1.94, side: 0 }], landed: 0, clock, gust: 0.5, bike: null });
    if (f.beds.ubahnTrain?.sound !== sound || !f.beds.ubahnPlatform || f.events[0]?.step !== 'hard' ||
      Object.keys(f.beds).some(k => !k.startsWith('ubahn'))) report('platform', 'wrong train, footstep or ambience at ' + phase);
  }
  if (night.beds.ubahnTrain || ubahnSlot(hms('02:00'))) report('ubahn', 'a train at 2:00');
}

if (want('mensa')) {
  console.log('mensa');
  const cases = [
    ['Thursday 12:15, courtyard', [266, -548], { seconds: hms('12:15'), weekday: 4 }, g => g > 0.3],
    ['Thursday 12:15, 20 m north', [300, -488], { seconds: hms('12:15'), weekday: 4 }, g => g > 0.01 && g < 0.3],
    ['Thursday 12:15, 60 m away', [300, -445], { seconds: hms('12:15'), weekday: 4 }, g => g === 0],
    ['Thursday 9:30, courtyard', [266, -548], { seconds: hms('09:30'), weekday: 4 }, g => g > 0 && g < 0.15],
    ['Thursday 23:00, courtyard', [266, -548], { seconds: hms('23:00'), weekday: 4 }, g => g === 0],
    ['Saturday 12:15, courtyard', [266, -548], { seconds: hms('12:15'), weekday: 6 }, g => g === 0],
  ];
  for (const [what, [x, z], clock, ok] of cases) {
    const d = scene.director(5);
    let g = 0, clatter = 0, lp = 0;
    for (let t = 0; t < 20; t += DT) {
      const f = d.update(DT, { t, ear: { x, y: scene.terrain.surfaceAt(x, z) + 1.6, z }, player: null, steps: [], landed: 0, clock, gust: 0.5, bike: null });
      g = Math.max(g, f.beds.mensa0?.gain ?? 0); lp = f.beds.mensa0?.lowpass ?? lp;
      clatter += f.events.filter(e => /^mensa\./.test(e.sound ?? '')).length;
    }
    console.log(`  ${what.padEnd(28)} murmur ${f2(g)}${lp ? `, low-pass ${lp.toFixed(0)} Hz` : ''}, ${clatter} clatters in 20 s`);
    if (!ok(g)) report(`mensa ${what}`, `murmur ${f2(g)}`);
  }
}

if (want('wind')) {
  console.log('wind');
  // the most open and the most built-up spots of a 20 m grid over the middle of the campus
  let open = null, between = null;
  for (let x = 100; x <= 420; x += 20) for (let z = -600; z <= 0; z += 20) {
    if (scene.world.isInside(x, z) || scene.world.isWater(x, z)) continue;
    const o = scene.probe.openness(x, z);
    if (!open || o > open.o) open = { p: [x, z], o };
    if (!between || o < between.o) between = { p: [x, z], o };
  }
  open = open.p; between = between.p;
  const g = (p, gust) => {
    const ear = { x: p[0], y: scene.terrain.surfaceAt(p[0], p[1]) + 1.6, z: p[1] };
    return scene.director().update(DT, { t: 0, ear, player: null, steps: [], landed: 0, clock: DAY, gust, bike: null }).beds.wind.gain;
  };
  const calm = g(open, 0), gust = g(open, 1), lee = g(between, 1);
  console.log(`  open ground at ${open}: ${f2(calm)} calm, ${f2(gust)} in a gust (openness ${f2(scene.probe.openness(...open))}); between buildings at ${between} in a gust: ${f2(lee)} (openness ${f2(scene.probe.openness(...between))})`);
  if (!(gust > 3 * calm)) report('wind', 'does not follow the gust');
  // Both halls have roofs well beyond the previous 6 m reverb probe.
  for (const [x, y, z] of [[17.84, 6.55, 82.39], [80, 6.01, -272.45], [222.1, 5.98, -271.35]]) {
    const ear = { x, y: y + 1.6, z };
    const { beds } = scene.director().update(DT, { ear, clock: DAY, gust: 1 });
    const covered = x < 200;
    for (const key of ['wind', 'leaves']) {
      if ((beds[key].gain === 0) !== covered || beds[key].bus !== 'wind') report(key, 'incorrect cover or bus at ' + x);
    }
  }
  if (Object.values(breeze(1, { trees: 1 }, 0)).some(w => w.gain)) report('wind', 'still active in still air');
  for (const hz of [30, 60, 144]) {
    let v = 0;
    for (let i = 0; i < hz; i++) v = smoothGust(v, 1, 1 / hz);
    if (Math.abs(v - smoothGust(0, 1, 1)) > 1e-6) report('wind', 'frame-rate dependent gust');
  }
  if (!(gust > lee)) report('wind', 'not louder over open ground');
}

if (want('bike')) {
  console.log('bike');
  const d = scene.director(7), input = new BikeInput(), due = [...FAKE_RIDE_EVENTS];
  const kinds = {}, clicks = [], squeals = [], bells = [], stands = [], bumps = [];
  for (let t = 0; t < 30; t += DT) {
    while (due.length && due[0][0] <= t) { const [, type, v] = due.shift(); input[type](v); }
    const state = fakeRide(t);
    input.update(state);
    const f = d.update(DT, { t, ear: { x: 250, y: 6.6, z: -300 }, player: null, steps: [], landed: 0, clock: DAY, gust: 0.3, bike: { state: input.state, events: input.take() } });
    const tyre = f.beds.bikeTyre;
    if (tyre?.gain > 0) (kinds[`${state.cover}:${tyre.kind}`] ??= { n: 0, am: 0 }).n++, (kinds[`${state.cover}:${tyre.kind}`].am = Math.max(kinds[`${state.cover}:${tyre.kind}`].am, tyre.am));
    for (const e of f.events) {
      if (e.synth === 'click') clicks.push({ t: t + e.when, v: state.speed, pedalling: state.pedalling });
      if (e.synth === 'squeal') squeals.push(t);
      if (e.sound === 'bike.bell') bells.push(t);
      if (e.sound === 'bike.kickstand') stands.push(t);
      if (e.synth === 'thump') bumps.push(t);
    }
  }
  console.log(`  tyre by cover: ${Object.entries(kinds).map(([k, v]) => `${k}${v.am ? ` (${v.am.toFixed(0)} Hz)` : ''}`).join(', ')}`);
  for (const [cover, kind] of [['asphalt', 'smooth'], ['paving', 'joints'], ['sett', 'rattle'], ['lawn', 'grass'], ['gravel', 'gravel']]) if (!kinds[`${cover}:${kind}`]) report('bike', `no ${kind} tyre on ${cover}`);
  if (!(kinds['sett:rattle']?.am > 30)) report('bike', 'setts without the stone rate');
  const coast = clicks.filter(c => c.t > 5.5 && c.t < 8.5), pedalled = clicks.filter(c => c.pedalling);
  const rate = coast.length / 3, expect = 6 / (2 * Math.PI * WHEEL) * 18;
  console.log(`  freewheel: ${clicks.length} clicks, ${pedalled.length} while pedalling; ${f1(rate)} per second coasting at 6 m/s (expected ${f1(expect)})`);
  if (pedalled.length) report('bike', 'freewheel clicks while pedalling');
  if (Math.abs(rate - expect) / expect > 0.1) report('bike', `freewheel at ${f1(rate)} clicks per second, expected ${f1(expect)}`);
  console.log(`  squeals at ${squeals.map(f1).join(', ')} s; bells at ${bells.map(f1).join(', ')} s (rung at 2.0, 2.2, 2.7); kickstand at ${stands.map(f1).join(', ')} s; bumps at ${bumps.map(f1).join(', ')} s`);
  if (squeals.length !== 1 || squeals[0] < 28.4) report('bike', 'no single squeal at the hard stop');
  if (bells.length !== 2) report('bike', `${bells.length} bells, expected 2 (the one 0.2 s after another is dropped)`);
  for (let i = 1; i < bells.length; i++) if (bells[i] - bells[i - 1] < 0.4) report('bike', 'two bells within 0.4 s');
  if (stands.length !== 2 || bumps.length !== 1) report('bike', 'kickstand or bump missing');
}

// ------------------------------------------------------------------ 3. the engine

if (want('engine')) {
  console.log('engine');
  const ctx = new FakeAudioContext();
  const engine = new AudioEngine(manifest, { ctx, base: join(ROOT, 'assets', 'sounds') + '/', fetchBytes: async p => { const b = readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); } });
  const t0 = performance.now();
  await engine.load();
  console.log(`  ${engine.buffers.size} sounds decoded in ${((performance.now() - t0) / 1000).toFixed(1)} s; errors: ${engine.errors.length ? engine.errors.join('; ') : 'none'}`);
  if (engine.errors.length || engine.buffers.size !== Object.keys(manifest.sounds).length) report('engine', 'not every sound loaded');
  engine.volumes({ wind: 0 });
  if (engine.bus.wind.gain.value !== 0 || engine.ambience.gain.value !== 0.7 || engine.effects.gain.value !== 1)
    report('wind', 'independent wind mute failed');
  engine.volumes();
  if (engine.bus.wind.gain.value !== WIND_VOLUME || !engine.bus.wind.outputs.includes(engine.bus.ambience))
    report('wind', 'legacy settings or submix routing failed');
  // one-shots skip the encoder's delay
  const leads = Object.keys(manifest.sounds).filter(id => !manifest.sounds[id].loop).map(id => engine.leads.get(id));
  console.log(`  one-shot leads (the MP3 delay skipped): ${(Math.min(...leads) * 1000).toFixed(0)}-${(Math.max(...leads) * 1000).toFixed(0)} ms`);
  if (Math.max(...leads) > 0.05) report('engine', 'a one-shot starts more than 50 ms late');
  // the scripted walk through the engine
  let peak = 0, frames = 0, beds = new Set(), started = 0, ms = 0;
  scriptedWalk(scene, { dt: DT, onFrame: (t, state, frame) => {
    ctx.advance(t - ctx.currentTime);
    const a = performance.now();
    engine.listen(state.ear, { x: 0, y: 0, z: -1 }, { x: 0, y: 1, z: 0 });
    engine.frame(frame);
    ms += performance.now() - a; frames++;
    peak = Math.max(peak, engine.pool.size);
    for (const k of engine.beds.keys()) beds.add(k);
  } });
  started = engine.started;
  console.log(`  the scripted walk: ${frames} frames, ${started} one-shots, beds ${[...beds].join(' ')}; at most ${peak} voices; engine ${(1000 * ms / frames).toFixed(0)} µs per frame in Node`);
  if (peak > MAX_VOICES) report('engine', `${peak} voices at once`);
  for (const k of ['wind', 'birds', 'mensa0', 'ubahnTrain', 'ubahnPlatform']) if (!beds.has(k)) report('engine', `the bed ${k} never started`);
  // a burst
  const bedsBefore = engine.beds.size, voicesBefore = engine.pool.size;
  for (let i = 0; i < 300; i++) engine.play({ sound: `step.hard.${i % 9}`, bus: 'steps', gain: 0.2 + (i % 7) / 10 });
  const after = engine.info();
  console.log(`  a burst of 300 steps: ${after.voices} voices (${voicesBefore} before), ${after.dropped} dropped, beds ${bedsBefore} -> ${engine.beds.size}`);
  if (after.voices > MAX_VOICES || engine.beds.size !== bedsBefore) report('engine', 'the burst broke the voice limit or stopped a bed');
  // a one-pass bed asked for after its end (a train joined in its last moment) takes no voice, frame after frame
  const d = manifest.sounds['ubahn.arrive'].duration;
  const run = beds => { for (let i = 0; i < 90; i++) { ctx.advance(1 / 30); engine.frame({ events: [], beds, reverb: 0 }); } return engine.info().voices; };
  const quiet = run({});                               // the other beds fade out and the burst ends first
  const late = run({ late: { sound: 'ubahn.arrive', id: 'late', bus: 'ambience', gain: 0.5, loop: false, offset: d } });
  console.log(`  a train asked for after its end, for 90 frames: ${late} voices (${quiet} before), started ${engine.beds.has('late') ? 'yes' : 'no'}`);
  if (late > quiet || engine.beds.has('late')) report('engine', 'a one-pass bed past its end took a voice');
}

console.log(fails.length ? `\n${fails.length} problems:\n${fails.join('\n')}` : '\nno problems');
process.exitCode = fails.length ? 1 : 0;
