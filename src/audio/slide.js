// slide.js: the slides' sounds (batch 6), made in code like the bike's (bike.js): the mat's hiss on the steel, rising
// with speed and beating over the tube's ring seams; the air in the ears; the tube's low roar around the rider while
// inside it; a squeak at the push off, a thump where the trough puts the rider on the floor.
//
// The slide (src/player/slide.js, Slide.sound = app.audio.slide) writes once per frame
//   update({ speed, inTube, braking, phase, g } | null)     null: not sliding (everything fades out)
// and calls push() and land(v) when they happen. SlideLogic is pure, so tools/check/slide.mjs runs it in Node.
export class SlideInput {
  constructor() { this.state = null; this.events = []; }
  update(state) { this.state = state; }
  push() { this.events.push({ type: 'push' }); }
  land(v = 3) { this.events.push({ type: 'land', v }); }
  stop() { this.events.push({ type: 'stop' }); }
  take() { const e = this.events; this.events = []; return e; }
}

const SEAM = 1.25;                                     // m between the tube's ring seams (src/world/slides.js)
const clamp01 = v => Math.max(0, Math.min(1, v));

export class SlideLogic {
  /**
   * @param {number} dt
   * @param {object|null} s   the state above
   * @param {object[]} events from SlideInput.take()
   * @param {object} out      the director's frame: out.events, out.beds
   */
  update(dt, s, events, out) {
    const synth = (kind, gain, extra = {}) => out.events.push({ synth: kind, bus: 'bike', gain, at: null, ...extra });
    for (const e of events) {
      if (e.type === 'push') synth('squeal', 0.12, { freq: 1700, dur: 0.12 });
      else if (e.type === 'land') { const k = clamp01(e.v / 6); synth('thump', 0.35 + 0.5 * k); synth('rattle', 0.15 + 0.25 * k); }
    }
    const v = s ? Math.max(0, s.speed) : 0, vk = clamp01(v / 11), tube = !!s?.inTube;
    // the hiss: pink noise through a band that rises with speed, brighter when braking; the seams beat it
    out.beds.slideHiss = { synth: 'tyre', bus: 'bike', at: null, gain: s ? (0.12 + 0.38 * vk ** 1.1) * (s.phase === 'floor' ? 0.6 : 1) * (v > 0.2 ? 1 : 0) : 0,
      freq: 500 + 1700 * vk + (s?.braking ? 600 : 0), q: 0.7, am: s?.phase === 'floor' ? 0 : Math.min(40, v / SEAM), amDepth: tube ? 0.35 : 0.15 };
    out.beds.slideAir = { synth: 'airflow', bus: 'bike', at: null, gain: s ? 0.55 * vk * vk : 0, cutoff: 500 + 1900 * vk };
    // inside the tube: a low roar that grows with speed and with the push of the wall
    out.beds.slideTube = { synth: 'wind', bus: 'bike', at: null, gain: tube ? 0.25 + 0.45 * vk * Math.min(1.5, s.g ?? 1) : 0, cutoff: 180 + 380 * vk };
  }
}
