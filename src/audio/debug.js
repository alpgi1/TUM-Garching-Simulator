// debug.js: the sounds' handles on window.sim (batch 4b.3).
//
//   sim.sound('step.grass')     play a sound by id, or a random one of a group, or a generated one ('click', 'squeal',
//                               'thump', 'rattle', 'tick', 'chain'); returns what was played
//   sim.voices()                what plays: voices, beds and their gains, the surroundings the director sees, the clock
//   sim.fakeRide(seconds = 30)  a scripted bike ride through the bike's generators (bike.js fakeRide): asphalt, coasting,
//                               paving, setts, a lawn, gravel, a kerb, a hard stop
//   sim.clock('12:15', 4)       set the sounds' clock: local time (hh:mm[:ss]) and weekday (0 Sunday); no weekday keeps it
//   sim.unlock()                what the first gesture does: resume the audio and load the beds (headless pages)
import { fakeRide, FAKE_RIDE_EVENTS } from './bike.js';

export function installSoundDebug(sim, app) {
  const audio = () => app.audio;
  sim.sound = (name, { gain = 0.8, at = null } = {}) => {
    const a = audio();
    if (!a?.engine) return 'sounds not loaded';
    const m = a.manifest.sounds, groups = a.director.groups;
    const id = m[name] ? name : groups[name] ? groups[name][Math.floor(Math.random() * groups[name].length)] : null;
    const e = id ? { sound: id, bus: m[id].bus, gain, at } : { synth: name, bus: 'bike', gain, at };
    a.engine.load(id ? [id] : []).then(() => a.engine.play(e));
    return id ? { id, duration: m[id].duration, loudness: m[id].loudness, measure: m[id].measure } : { synth: name };
  };
  sim.voices = () => {
    const a = audio();
    if (!a?.engine) return 'sounds not loaded';
    const env = a.director.env, f = a.last?.frame;
    const r2 = v => (typeof v === 'number' ? +v.toFixed(2) : v);
    return {
      ...a.engine.info(),
      wanted: f ? Object.fromEntries(Object.entries(f.beds).filter(([, b]) => b.gain > 0.0005).map(([k, b]) => [k, r2(b.gain)])) : {},
      surroundings: env && { shelter: env.shelter, openness: r2(env.openness), trees: r2(env.trees), road: env.road && { kind: env.road.kind, d: r2(env.road.d) },
        water: env.water && { d: r2(env.water.d), stream: env.water.stream }, exit: env.exit?.ref ?? null, dExit: r2(env.dExit), inPit: env.inPit,
        mensa: { inside: env.mensa.inside, d: r2(env.mensa.d) } },
      clock: { time: clockText(a.clock.seconds), weekday: a.clock.weekday },
      gust: r2(a.last?.state.gust ?? 0),
      cost: { frames: a.cost.frames, meanMs: +(a.cost.ms / Math.max(1, a.cost.frames)).toFixed(3), maxMs: +a.cost.max.toFixed(3) },
    };
  };
  sim.clock = (hhmm, weekday) => {
    const a = audio(), [h, m = 0, sec = 0] = String(hhmm).split(':').map(Number);
    a.clock.seconds = h * 3600 + m * 60 + sec;
    if (weekday != null) a.clock.weekday = weekday;
    return { time: clockText(a.clock.seconds), weekday: a.clock.weekday };
  };
  sim.unlock = () => audio()?.unlock() ?? Promise.resolve('no sound');
  sim.fakeRide = (seconds = 30) => new Promise(resolve => {
    const a = audio(), t0 = performance.now(), due = [...FAKE_RIDE_EVENTS];
    a.faking = true;                                   // the real bike's state stays out meanwhile
    const tick = () => {
      const t = (performance.now() - t0) / 1000;
      while (due.length && due[0][0] <= t) { const [, type, v] = due.shift(); a.bike[type](v); }
      if (t < seconds) { a.bike.update(fakeRide(t)); requestAnimationFrame(tick); } else { a.bike.update(null); a.faking = false; resolve(a.director.bike.bells); }
    };
    tick();
  });
}

const clockText = s => `${String(Math.floor(s / 3600) % 24).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}`;
