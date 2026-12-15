// bike.js: the bike's sounds (docs/plans/4b.md 5.3). Mostly made in code: tyres, freewheel, chain, wind in the ears,
// brake squeal, bumps; the bell, the kickstand and the crash clank are recordings.
//
// ---------------------------------------------------------------- the interface (for wiring the bike, batch 4b.2)
//
// The bike does not import anything from here. Once per frame, after the bike has moved, its state goes to the sound
// system (src/audio/index.js, app.audio; hookBike there does it from the player's bike and its events):
//
//   app.audio.bike.update({
//     riding,      // boolean: someone is on it (false: parked or pushed; all rolling sounds fade out)
//     speed,       // m/s along the ground, >= 0
//     pedalling,   // boolean: the rider is pedalling (chain ticks); false while rolling = freewheel clicks
//     crank,       // radians, the crank's angle, growing while pedalling (a chain tick every half turn);
//                  // leave it out and the ticks follow the speed
//     cover,       // the ground class name under the wheels ('asphalt', 'lawn', 'sett', ... as src/world/surface.js
//                  // or tools/bake/ground.mjs name them), or 'built' on a deck or a model's floor
//     braking,     // 0..1, how hard the brakes are on
//     airborne,    // boolean: both wheels off the ground (a hop)
//   });
//
// and call these when they happen:
//
//   app.audio.bike.bump(v)     // a kerb or a landing: v = the vertical speed of the impact in m/s (1 small, 3+ hard)
//   app.audio.bike.crash()     // a fall or a hard hit
//   app.audio.bike.bell()      // the Q key (at most once per 0.4 s; extra rings are dropped)
//   app.audio.bike.kickstand() // getting on and off
//
// Nothing else is needed: the bike's sounds go to the "effects" volume, the director (director.js) turns the state
// into the generators' settings each frame, and sim.fakeRide() / the ?sounds page play a scripted ride (fakeRide below).
//
// ---------------------------------------------------------------- the logic
//
// BikeLogic is pure (no Web Audio): state and events in, beds (continuous generators with settings) and events (one-
// shots, scheduled to the sample with `when`, seconds after now) out, so tools/check/sounds.mjs runs it in Node.
import { cover as coverOf } from './covers.js';

export const WHEEL = 0.33;                             // m, tyre radius of the MyRadl Classic's 26 x 1.75 wheels
const TEETH = 18;                                      // freewheel pawl clicks per wheel turn
const HORIZON = 0.12;                                  // s, how far ahead clicks are scheduled
const BELL_GAP = 0.4;                                  // s between rings
const clamp01 = v => Math.max(0, Math.min(1, v));

/** What the sound system keeps from the bike between frames; the bike writes it through update() and the events. */
export class BikeInput {
  constructor() { this.state = null; this.events = []; }
  update(state) { this.state = state; }
  bump(v = 1) { this.events.push({ type: 'bump', v }); }
  crash() { this.events.push({ type: 'crash' }); }
  bell() { this.events.push({ type: 'bell' }); }
  kickstand() { this.events.push({ type: 'kickstand' }); }
  take() { const e = this.events; this.events = []; return e; }
}

export class BikeLogic {
  constructor(rand = Math.random) {
    this.rand = rand;
    this.nextClick = 0; this.nextJoint = 0; this.nextGrain = 0;
    this.lastCrank = null; this.chainPhase = 0;
    this.lastBell = -Infinity; this.squealed = false; this.brakeNoise = 0;
    this.bells = 0;                                    // rings played (for the checks)
  }

  /**
   * @param {number} dt, t  seconds: this frame, and the audio clock now
   * @param {object|null} s the state above (null: no bike)
   * @param {object[]} events from BikeInput.take()
   * @param {object} out    the director's frame: out.events.push(...), out.beds[key] = {...}
   * @param {object} groups sound ids by group (for picking a recording)
   */
  update(dt, t, s, events, out, groups) {
    const at = null;                                   // the rider's own bike: centred, like the steps
    const shot = (sound, gain, extra = {}) => out.events.push({ sound, bus: 'bike', gain, at, ...extra });
    const synth = (kind, gain, extra = {}) => out.events.push({ synth: kind, bus: 'bike', gain, at, ...extra });

    for (const e of events) {
      if (e.type === 'bell') {
        if (t - this.lastBell >= BELL_GAP) { this.lastBell = t; this.bells++; shot('bike.bell', 0.8, { rate: 0.98 + 0.04 * this.rand() }); }
      } else if (e.type === 'kickstand') shot('bike.kickstand', 0.7);
      else if (e.type === 'bump') {
        const k = clamp01(e.v / 3);
        synth('thump', 0.25 + 0.75 * k);
        synth('rattle', 0.2 + 0.5 * k);
      } else if (e.type === 'crash') {
        synth('thump', 1); synth('rattle', 1); shot('bike.clank', 0.9);
      }
    }

    const riding = !!s?.riding, v = riding ? Math.max(0, s.speed) : 0, kind = coverOf(s?.cover ?? 'asphalt'), air = riding && s.airborne;
    const roll = riding && !air && v > 0.15;
    // the tyres: noise through a band that rises with speed; setts add a stone-rate tremolo
    const vk = clamp01(v / 8);
    let tyre = { freq: 300 + 1200 * vk, q: 0.8, gain: 0.22 * vk ** 1.2, am: 0, amDepth: 0 };
    if (kind.tyre === 'rattle') tyre = { freq: 450 + 700 * vk, q: 0.9, gain: 0.42 * clamp01(v / 6), am: Math.min(60, v / kind.joint), amDepth: 0.75 };
    else if (kind.tyre === 'gravel') tyre = { freq: 1400 + 800 * vk, q: 0.6, gain: 0.2 * vk, am: 0, amDepth: 0 };
    else if (kind.tyre === 'fine') tyre = { freq: 1800 + 900 * vk, q: 0.6, gain: 0.2 * vk, am: 0, amDepth: 0 };
    else if (kind.tyre === 'grass') tyre = { freq: 260 + 300 * vk, q: 0.7, gain: 0.08 * vk, am: 0, amDepth: 0 };
    else if (kind.tyre === 'soft') tyre = { freq: 350 + 500 * vk, q: 0.8, gain: 0.12 * vk, am: 0, amDepth: 0 };
    // braking: more tyre noise for a moment, and on a hard surface a squeal once per pull from speed
    const hard = kind.tyre === 'smooth' || kind.tyre === 'joints';
    if (riding && s.braking > 0.3 && v > 3 && hard && !this.squealed) {
      this.squealed = true; this.brakeNoise = 0.3;
      synth('squeal', 0.35 + 0.3 * clamp01((v - 3) / 4), { freq: 2400 + 400 * this.rand(), dur: 0.3 });
    }
    if (!riding || s.braking < 0.1) this.squealed = false;
    this.brakeNoise = Math.max(0, this.brakeNoise - dt);
    if (this.brakeNoise > 0) tyre.gain += 0.15 * clamp01(v / 6);
    out.beds.bikeTyre = { synth: 'tyre', bus: 'bike', at, gain: roll ? tyre.gain : 0, ...tyre, cover: s?.cover ?? null, kind: kind.tyre };
    out.beds.bikeSwish = { synth: 'swish', bus: 'bike', at, gain: roll && kind.tyre === 'grass' ? 0.3 * clamp01(v / 5) : 0 };
    out.beds.bikeAir = { synth: 'airflow', bus: 'bike', at: null, gain: riding ? 0.45 * clamp01((v / 9) ** 2) : 0, cutoff: 600 + 1400 * vk };

    // scheduled clicks: freewheel pawls while coasting, slab joints, gravel grains
    const end = t + HORIZON;
    const coasting = roll && !s.pedalling && v > 0.5;
    const pawl = v / (2 * Math.PI * WHEEL) * TEETH;
    if (coasting) {
      if (this.nextClick < t) this.nextClick = t;
      for (; this.nextClick < end; this.nextClick += 1 / pawl) synth('click', 0.18 + 0.3 * clamp01(v / 6), { when: this.nextClick - t, freq: 3200 + 600 * this.rand() });
    } else this.nextClick = 0;
    if (roll && kind.tyre === 'joints') {
      if (this.nextJoint < t) this.nextJoint = t + kind.joint / v * this.rand();
      for (; this.nextJoint < end; this.nextJoint += kind.joint / v) synth('tick', 0.12 + 0.25 * clamp01(v / 6), { when: this.nextJoint - t, freq: 1800 + 500 * this.rand() });
    } else this.nextJoint = 0;
    if (roll && (kind.tyre === 'gravel' || kind.tyre === 'fine')) {
      const rate = (kind.tyre === 'gravel' ? 24 : 12) * v, set = groups['step.gravel'] ?? [];
      if (this.nextGrain < t) this.nextGrain = t;
      for (; this.nextGrain < end; this.nextGrain += (0.5 + this.rand()) / rate) {
        if (set.length) out.events.push({ sound: set[Math.floor(this.rand() * set.length)], bus: 'bike', at, when: this.nextGrain - t,
          gain: (kind.tyre === 'gravel' ? 0.16 : 0.09) * clamp01(v / 5), rate: 1.4 + 0.6 * this.rand(), dur: 0.05 + 0.04 * this.rand(), offset: 0.02 * this.rand(), grain: true });
      }
    } else this.nextGrain = 0;

    // the chain: a soft tick each half turn of the crank while pedalling
    if (riding && s.pedalling) {
      const crank = s.crank ?? (this.chainPhase += v / (2 * Math.PI * WHEEL) * 0.45 * 2 * Math.PI * dt);
      if (this.lastCrank != null && Math.floor(crank / Math.PI) > Math.floor(this.lastCrank / Math.PI)) synth('chain', 0.12 + 0.1 * vk, { freq: 900 + 300 * this.rand() });
      this.lastCrank = crank;
    } else this.lastCrank = null;
  }
}

/**
 * A scripted ride for tests and the ?sounds page: the state at time t (seconds, 0..30) and the events due in (t0, t1].
 * Asphalt, then coasting, the forecourt's paving, setts, a lawn, a kerb, a hard stop.
 */
export function fakeRide(t) {
  const legs = [
    [0, 'asphalt', 0, 6, true], [5, 'asphalt', 6, 6, false], [9, 'paving', 6, 5.5, true], [14, 'sett', 5.5, 5, true],
    [19, 'lawn', 5, 3.5, true], [23, 'gravel', 3.5, 4, true], [26, 'asphalt', 4.5, 6.5, true], [28.5, 'asphalt', 6.5, 0, false],
  ];
  let leg = legs[0];
  for (const l of legs) if (t >= l[0]) leg = l;
  const next = legs[legs.indexOf(leg) + 1]?.[0] ?? 30, f = Math.min(1, (t - leg[0]) / Math.max(0.1, next - leg[0]));
  const speed = Math.max(0, leg[2] + (leg[3] - leg[2]) * f);
  return { riding: t < 29.6, speed, pedalling: leg[4] && speed > 0.5, cover: leg[1], braking: t > 28.5 ? 1 : 0, airborne: t > 22.4 && t < 22.6 };
}

export const FAKE_RIDE_EVENTS = [[0.2, 'kickstand'], [2, 'bell'], [2.2, 'bell'], [2.7, 'bell'], [22.6, 'bump', 2.2], [29.7, 'kickstand']];
