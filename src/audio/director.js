// director.js: what should sound, frame by frame (docs/plans/4b.md 5.2-5.4, docs/plans/4b-sounds.md). Pure: the state
// of the world goes in, sound commands come out, so tools/check/sounds.mjs drives it in Node on the real CollisionWorld
// with a fake sink. engine.js plays the commands.
//
// update(dt, state) takes
//   t         the audio clock now (s), for sample-exact scheduling of the bike's clicks
//   ear       { x, y, z }: where the listener is (the player's head; the camera when it flies free)
//   player    { x, y, z, speed, running, grounded } or null (free camera)
//   steps     [{ side, x, y, z }]: feet that touched down this frame
//   landed    the speed of a touchdown this frame (m/s), 0 without one
//   clock     { seconds (since local midnight, running), weekday (0 Sunday .. 6 Saturday) }
//   gust      0..1, the grass's gust at the ear (gustAt below)
//   bike      { state, events } (bike.js) or null
//   slide     { state, events } (slide.js, batch 6) or null
// and returns { events, beds, reverb }:
//   events    one-shots: { sound (an id of assets/sounds.json) | synth (a generator of procedural.js), bus, gain,
//             rate, pan (-1..1, not positional) or at ([x, y, z], positional), when (s from now), offset, dur, lowpass }
//   beds      what plays continuously, by key: { sound | synth, bus, gain, at, lowpass, id, offset, ...settings }.
//             A key that is missing or has gain 0 fades out; a new id restarts it (at `offset` seconds into the file)
//   reverb    the wet share of the short reverb on the steps (under a canopy, in a stair pit)
//
// Distances are worked out here (the engine's panners only give the direction), so the checks hear what a player would.
import { breeze, smoothGust } from './breeze.js';
import { toBox } from './probe.js';
import { cover } from './covers.js';
import { BikeLogic } from './bike.js';
import { SlideLogic } from './slide.js';

const clamp01 = v => Math.max(0, Math.min(1, v));
/** Inverse distance law with reference distance ref (1 inside it), as a PannerNode's 'inverse' model with rolloff 1. */
export const inverse = (d, ref) => (d <= ref ? 1 : ref / d);
/** Piecewise linear curve through [x, y] points. */
const curve = (pts, x) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); }
  return pts[pts.length - 1][1];
};

// -------------------------------------------------------------- the day's rhythm (hours of local time)

/** The birds' activity: a dawn chorus at 5-8 h, quieter at midday, some evening song, nothing at night. */
export const birdLevel = h => curve([[0, 0], [4.5, 0], [5.5, 1.1], [6.5, 1.4], [8, 1.1], [10, 0.8], [12, 0.6], [15, 0.6], [17.5, 0.8], [19.5, 0.5], [21.5, 0], [24, 0]], h);
/** Traffic on the roads round the campus. */
export const trafficLevel = h => curve([[0, 0.25], [5, 0.3], [6.5, 0.9], [7.5, 1], [19, 1], [21, 0.6], [23, 0.35], [24, 0.25]], h);
/** The Mensa: lunch on weekdays (busiest 11:30-13:30), the café before and after, closed at weekends and at night. */
export const mensaLevel = (h, weekday) => (weekday === 0 || weekday === 6 ? 0
  : curve([[0, 0], [7.5, 0], [8, 0.12], [10.75, 0.15], [11.25, 0.7], [11.5, 1], [13.5, 1], [14.5, 0.15], [16, 0.12], [16.5, 0], [24, 0]], h));

/**
 * The U6 at Garching-Forschungszentrum, its northern terminus: a train every 10 minutes in the day (every 20 late in the
 * evening and early in the morning, none from 0:50 to 4:30). It arrives 30 s into its slot and leaves again at 300 s.
 * Returns the slot { n, phase, period } or null.
 */
export function ubahnSlot(seconds) {
  const h = (seconds / 3600) % 24;
  if (h >= 0.84 && h < 4.5) return null;
  const period = h >= 5 && h < 23 ? 600 : 1200, n = Math.floor(seconds / period);
  return { n, phase: seconds - n * period, period };
}
export const ARRIVE_AT = 30, DEPART_AT = 300;

// -------------------------------------------------------------- the wind

/**
 * The grass's gust (src/world/grass.js) at x, z and shader time t, as 0..1: the same noise texture, channel and drift,
 * read on the CPU (data: the RGBA bytes of src/look/noise.js's noiseTexture, 256² with 32 cells).
 */
export function gustAt(data, x, z, t, wind = null) {
  const SIZE = 256, CELLS = 32;
  // Autumn and maket use look/wind.js. Only classic uses the original positive texture drift.
  const du = wind ? -wind.x * wind.speed * 0.05 : 0.21;
  const dv = wind ? -wind.z * wind.speed * 0.05 : 0.13;
  const u = (x * 0.05 + t * du + 7.31) / CELLS * SIZE - 0.5, v = (z * 0.05 + t * dv + 3.17) / CELLS * SIZE - 0.5;
  const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
  const px = (a, b) => data[((((b % SIZE) + SIZE) % SIZE) * SIZE + (((a % SIZE) + SIZE) % SIZE)) * 4 + 1] / 255;
  const n = (px(i, j) * (1 - fu) + px(i + 1, j) * fu) * (1 - fv) + (px(i, j + 1) * (1 - fu) + px(i + 1, j + 1) * fu) * fv;
  const ripple = wind ? 0.07 * Math.sin(t * 2.1 - (x * wind.x + z * wind.z) * 0.9) : 0;
  return clamp01(((n - 0.45) * 1.1 + ripple + 0.2) / 0.5);
}

// -------------------------------------------------------------- the director

const UBAHN_REACH = 40;                                // m from a stair pit's edge: nothing of the trains beyond
const MENSA_REACH = 45;

export class Director {
  /**
   * @param {object} o  manifest (assets/sounds.json), probe (probe.js), rand (a random source, for repeatable checks)
   */
  constructor({ manifest, probe, rand = Math.random }) {
    this.manifest = manifest; this.probe = probe; this.rand = rand;
    this.groups = {};
    for (const [id, s] of Object.entries(manifest.sounds)) (this.groups[s.group] ??= []).push(id);
    for (const g of Object.values(this.groups)) g.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
    this.last = {};                                    // the last sample played of each group
    this.time = 0;
    this.env = null; this.envAt = -1; this.envPos = null;
    this.nextBird = 1 + 3 * rand(); this.nextMensa = 0;
    this.bike = new BikeLogic(rand);
    this.slide = new SlideLogic();                     // batch 6: the slides
    this.stats = { steps: 0, sets: {} };
  }

  duration(id) { return this.manifest.sounds[id]?.duration ?? 0; }

  /** A sample of the group, never the one played last. */
  pick(group) {
    const set = this.groups[group];
    if (!set?.length) return null;
    let i = Math.floor(this.rand() * set.length);
    if (set.length > 1 && set[i] === this.last[group]) i = (i + 1 + Math.floor(this.rand() * (set.length - 1))) % set.length;
    return (this.last[group] = set[i]);
  }

  /** What the surroundings are, asked of the probe every 0.25 s or after 3 m (the queries cost tens of microseconds). */
  surroundings(ear) {
    const p = this.probe, moved = this.envPos ? Math.hypot(ear.x - this.envPos.x, ear.y - this.envPos.y, ear.z - this.envPos.z) : Infinity;
    if (this.env && this.time - this.envAt < 0.25 && moved < 3) return this.env;
    this.envAt = this.time; this.envPos = { x: ear.x, y: ear.y, z: ear.z };
    let exit = null, dExit = Infinity;
    for (const e of p.exits) { const d = toBox(e.pit, ear.x, ear.z); if (d < dExit) { dExit = d; exit = e; } }
    return (this.env = {
      shelter: p.shelter(ear.x, ear.y - 1.6, ear.z),
      roof: p.overhead(ear.x, ear.y, ear.z),
      openness: p.openness(ear.x, ear.z),
      trees: p.treeDensity(ear.x, ear.z),
      road: p.road(ear.x, ear.z),
      water: p.water(ear.x, ear.z, 25),
      exit, dExit, inPit: dExit === 0,
      mensa: p.mensa(ear.x, ear.z),
    });
  }

  update(dt, s) {
    this.time += dt;
    const out = { events: [], beds: {}, reverb: 0 }, rand = this.rand, ear = s.ear;
    const env = this.surroundings(ear), hour = ((s.clock.seconds / 3600) % 24 + 24) % 24;
    out.reverb = env.shelter ? 0.2 : 0;

    // --- footsteps: the set by the cover under the foot, never the same sample twice, a small pan by the side
    const pl = s.player;
    if (pl) {
      const loud = clamp01(0.55 + 0.45 * (pl.speed - 1.4) / 2.6);       // 0.55 walking (1.4 m/s) .. 1 running (4 m/s)
      for (const st of s.steps ?? []) {
        const set = s.platform || s.lecture ? 'hard' : cover(this.probe.coverAt(st.x, st.y, st.z)).step;
        const id = this.pick(`step.${set}`);
        if (!id) continue;
        this.stats.steps++; this.stats.sets[set] = (this.stats.sets[set] ?? 0) + 1; this.stats.lastSet = set;
        out.events.push({ sound: id, bus: 'steps', gain: loud * (0.97 + 0.06 * rand()), rate: 0.96 + 0.08 * rand(), pan: st.side ? 0.1 : -0.1, step: set });
      }
      if (s.landed > 1.5) {
        const set = s.platform || s.lecture ? 'hard' : cover(this.probe.coverAt(pl.x, pl.y, pl.z)).step, k = clamp01((s.landed - 1.5) / 4);
        for (const side of [0, 1]) {
          const id = this.pick(`step.${set}`);
          if (id) out.events.push({ sound: id, bus: 'steps', gain: 0.6 + 0.4 * k, rate: 0.94 + 0.06 * rand(), pan: side ? 0.1 : -0.1, when: side * 0.025 });
        }
        if (s.landed > 2.5) out.events.push({ sound: this.pick('thud'), bus: 'steps', gain: 0.25 + 0.75 * clamp01((s.landed - 2.5) / 4.5), rate: 0.95 + 0.1 * rand() });
      }
    }

    if (s.lecture) {
      out.reverb = 0.28;
      return out;
    }
    if (s.platform) {
      out.reverb = 0.34;
      const slot = ubahnSlot(s.clock.seconds);
      if (slot) {
        for (const [sound, start] of [['ubahn.arrive', ARRIVE_AT], ['ubahn.depart', DEPART_AT]]) {
          const into = slot.phase - start;
          if (into >= 0 && into < this.duration(sound) - .2)
            out.beds.ubahnTrain = { sound, bus: 'ambience', gain: 0.92, at: [ear.x + 3.91, ear.y, ear.z + 0.86], id: sound + ':' + slot.n, offset: into, loop: false };
        }
      }
      out.beds.ubahnPlatform = { sound: 'ubahn.platform', bus: 'ambience', gain: 1.65, at: null };
      return out;
    }

    this.gust = smoothGust(this.gust, s.gust ?? 0, dt);
    Object.assign(out.beds, breeze(this.gust, env, s.windStrength));

    // --- birds: a bed by the trees and the hour, and phrases from crowns 15-60 m away
    const birds = birdLevel(hour);
    out.beds.birds = { sound: 'amb.birds', bus: 'ambience', gain: 0.5 * birds * (0.25 + 0.75 * env.trees) * (env.inPit ? 0.4 : 1) };
    if (this.time >= this.nextBird) {
      this.nextBird = this.time + 2 + 6 * rand() * (1.2 - 0.6 * env.trees);
      if (birds > 0.05 && !env.inPit) {
        const crowns = this.probe.treesNear(ear.x, ear.z, 60).filter(c => c.d >= 15);
        if (crowns.length) {
          const c = crowns[Math.floor(rand() * crowns.length)], d = Math.hypot(c.x - ear.x, c.y - ear.y, c.z - ear.z);
          const kind = rand() < 0.7 ? 'bird.blackbird' : 'bird.tit';
          out.events.push({ sound: this.pick(kind), bus: 'ambience', gain: 0.9 * Math.min(1, birds) * inverse(d, 8), at: [c.x, c.y, c.z], rate: 0.97 + 0.06 * rand(), bird: d });
        }
      }
    }

    // --- traffic: the loudest road (by distance and size), low-passed with distance, less at night
    const r = env.road;
    if (r) {
      const g = r.weight * trafficLevel(hour) * (env.inPit ? 0.5 : 1);
      out.beds.traffic = { sound: 'amb.traffic', bus: 'ambience', gain: 0.8 * g, at: [r.x, ear.y, r.z], lowpass: Math.max(500, 6000 * (30 / (30 + r.d)) ** 0.8) };
    }

    // --- water: the nearest water within 25 m, a stream more than a pond's edge
    const w = env.water;
    if (w) out.beds.water = { sound: 'amb.water', bus: 'ambience', gain: 0.9 * (w.stream ? 1 : 0.3) * (1 - w.d / 25) ** 1.5, at: [w.x, ear.y - 0.5, w.z] };

    // --- the U6: trains on the timetable, heard up the nearest stair pit
    this.#ubahn(s, env, ear, out);

    // --- the Mensa: murmur and cutlery by the hour
    this.#mensa(s, env, ear, hour, out);

    // --- the bike
    this.bike.update(dt, s.t ?? this.time, s.bike?.state ?? null, s.bike?.events ?? [], out, this.groups);
    // --- the slides (batch 6)
    this.slide.update(dt, s.slide?.state ?? null, s.slide?.events ?? [], out);
    return out;
  }

  #ubahn(s, env, ear, out) {
    const e = env.exit;
    if (!e || env.dExit > UBAHN_REACH) return;
    const pit = e.pit, top = e.top ?? pit.floor + 3;
    // at the top: faint and muffled, gone at 40 m; down the stairs: louder and brighter the deeper (continuous at the edge)
    const depth = env.inPit ? clamp01((top - (ear.y - 1.6)) / Math.max(1, top - pit.floor)) : 0;
    const fall = (1 - env.dExit / UBAHN_REACH) ** 2;
    const near = env.inPit ? 0.35 + 0.65 * depth : 0.35 * fall / (1 + env.dExit / 6);
    const lowpass = env.inPit ? 900 + 5100 * depth : Math.max(250, 900 * (1 + env.dExit / 10) ** -0.7);
    const at = [pit.cx, pit.floor - 6, pit.cz];
    const slot = ubahnSlot(s.clock.seconds);
    if (slot) {
      for (const [sound, start] of [['ubahn.arrive', ARRIVE_AT], ['ubahn.depart', DEPART_AT]]) {
        const into = slot.phase - start;
        if (into >= 0 && into < this.duration(sound) - 0.2)
          out.beds.ubahnTrain = { sound, bus: 'ambience', gain: near, lowpass, at, id: `${sound}:${slot.n}`, offset: into, loop: false };
      }
      // the escalators run beside the stairs, in the pit (all three exits have two)
      out.beds.ubahnEscalator = { sound: 'ubahn.escalator', bus: 'ambience', gain: env.inPit ? 0.25 + 0.3 * depth : 0.25 * fall / (1 + env.dExit / 2), at: [pit.cx, pit.floor + 1, pit.cz] };
    }
    // the platform's bed: its recording sits 22 dB below the train (linked gains), lifted up to 9 dB at the pit's floor
    out.beds.ubahnPlatform = { sound: 'ubahn.platform', bus: 'ambience', gain: env.inPit ? 0.9 + 1.6 * depth : 0.9 * fall / (1 + env.dExit / 4), lowpass, at };
  }

  #mensa(s, env, ear, hour, out) {
    const m = env.mensa, level = mensaLevel(hour, s.clock.weekday);
    if (level <= 0 || m.d > MENSA_REACH) return;
    // in its arcade or passage: full; in its courtyard: through the open doors; outside: muffled, gone at 45 m
    const near = m.inside ? (env.shelter ? 1 : 0.6) : 0.45 / (1 + m.d / 8) * (1 - m.d / MENSA_REACH);
    const lowpass = m.inside ? (env.shelter ? 8000 : 3000) : 700 + 500 / (1 + m.d / 10);
    const at = m.inside ? null : [m.x, ear.y, m.z];
    out.beds.mensa0 = { sound: 'mensa.bed.0', bus: 'ambience', gain: 0.9 * level * near, lowpass, at };
    out.beds.mensa1 = { sound: 'mensa.bed.1', bus: 'ambience', gain: 0.55 * level * near, lowpass, at };
    if (this.time >= this.nextMensa) {
      this.nextMensa = this.time + (0.7 + 2.3 * this.rand()) / Math.max(0.3, level);
      if (m.inside || m.d < 8) {                       // the clatter only near: through the doors
        const a = this.rand() * Math.PI * 2, r = 3 + 9 * this.rand(), x = m.inside ? ear.x + Math.cos(a) * r : m.x, z = m.inside ? ear.z + Math.sin(a) * r : m.z;
        const d = Math.hypot(x - ear.x, z - ear.z);
        out.events.push({ sound: this.pick(this.rand() < 0.5 ? 'mensa.cutlery' : 'mensa.dish'), bus: 'ambience', gain: 0.6 * level * inverse(d, 4) * (m.inside ? 1 : 0.5),
          at: [x, ear.y - 0.6, z], rate: 0.95 + 0.1 * this.rand(), lowpass: m.inside ? undefined : lowpass });
      }
    }
  }
}
