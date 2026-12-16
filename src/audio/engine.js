// engine.js: Web Audio for the director's commands (docs/plans/4b.md 5.1).
//
//   sources → buses steps, bike, ui → effects ─┐
//             wind → bus ambience → duck → ambience ──┴→ master → limiter (a compressor: -6 dB, ratio 12, knee 6) → out
//   steps (and bike) → reverb send → convolver (procedural.js impulse) → effects
//
// One AudioContext, made at once and resumed on the first pointerdown or keydown (browsers start nothing before a
// gesture); suspended while the tab is hidden. The listener is set every frame without ramps. Positional sources use
// equal-power panners for the direction only: the director has already worked out the distance gains, so the panners'
// rolloff is 0. Non-positional ones (steps, the bike, UI) take a stereo pan. At most 24 voices (voices.js).
//
// One-shots skip the MP3 encoder's delay (MP3_DELAY below). Loading is staged: the steps, the bike's samples, the thuds and the UI load at once (about 0.1 MB); the beds and
// phrases (about 2.5 MB) after the first gesture. A bed whose file is not there yet starts when it arrives.
import { WIND_VOLUME } from './breeze.js';
import { VoicePool } from './voices.js';
import { SHOTS, LOOPS, impulse } from './procedural.js';

const EARLY = /^(step|thud|bike|ui)\./;
const SILENT = 0.0005;                                 // a bed this quiet for 2 s is stopped
const TAU = 0.12;                                      // s, how fast bed gains and filters follow

/** Move an AudioParam towards v, but only when v differs from the last target by more than half a per cent. */
function follow(param, v, t, tau = TAU) {
  if (!param || v == null || !Number.isFinite(v)) return;
  const last = param.__target;
  if (last != null && Math.abs(v - last) <= 0.005 * Math.max(Math.abs(last), 1e-3)) return;
  param.__target = v;
  param.setTargetAtTime(v, t, tau);
}

export class AudioEngine {
  /**
   * @param {object} manifest assets/sounds.json
   * @param {object} o  ctx (an AudioContext or OfflineAudioContext; default: a new AudioContext), base (URL of
   *                    assets/sounds/), fetchBytes (url → ArrayBuffer; default fetch)
   */
  constructor(manifest, { ctx = null, base = 'assets/sounds/', fetchBytes = null } = {}) {
    this.manifest = manifest; this.base = base;
    this.fetchBytes = fetchBytes ?? (url => fetch(url).then(r => { if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`); return r.arrayBuffer(); }));
    const ctx_ = this.ctx = ctx ?? new AudioContext({ latencyHint: 'interactive' });
    this.offline = typeof OfflineAudioContext !== 'undefined' && ctx_ instanceof OfflineAudioContext;
    this.buffers = new Map(); this.leads = new Map(); this.loading = new Map();
    this.pool = new VoicePool();
    this.beds = new Map();
    this.started = 0; this.errors = [];

    // --- the graph
    const g = v => { const n = ctx_.createGain(); n.gain.value = v; return n; };
    this.limiter = ctx_.createDynamicsCompressor();
    Object.entries({ threshold: -6, knee: 6, ratio: 12, attack: 0.003, release: 0.15 }).forEach(([k, v]) => { this.limiter[k].value = v; });
    this.master = g(0.8); this.effects = g(1); this.ambience = g(0.7); this.duck = g(1);
    this.master.connect(this.limiter).connect(ctx_.destination);
    this.effects.connect(this.master); this.duck.connect(this.ambience).connect(this.master);
    this.bus = { steps: g(1), bike: g(1), ui: g(1), ambience: g(1), wind: g(WIND_VOLUME) };
    this.bus.steps.connect(this.effects); this.bus.bike.connect(this.effects); this.bus.ui.connect(this.effects);
    this.bus.wind.connect(this.bus.ambience);
    this.bus.ambience.connect(this.duck);
    // the short reverb under roofs and in pits
    this.convolver = ctx_.createConvolver();
    const ir = impulse(ctx_.sampleRate), irb = ctx_.createBuffer(2, ir[0].length, ctx_.sampleRate);
    ir.forEach((c, i) => irb.copyToChannel(c, i));
    this.convolver.buffer = irb;
    this.send = g(0);
    this.bus.steps.connect(this.send); this.bus.bike.connect(this.send);
    this.send.connect(this.convolver).connect(this.effects);

    // --- the generated sounds, rendered once
    this.shots = {}; this.loops = {};
    const buf = x => { const b = ctx_.createBuffer(1, x.length, ctx_.sampleRate); b.copyToChannel(x, 0); return b; };
    for (const [k, s] of Object.entries(SHOTS)) this.shots[k] = buf(s.make(ctx_.sampleRate));
    // the loops take 10-20 ms each: one per idle moment in a page (a bed starts once its loop exists), at once elsewhere
    const idle = typeof requestIdleCallback === 'function' && !this.offline ? requestIdleCallback : null;
    const queue = Object.entries(LOOPS);
    const next = () => {
      const [k, s] = queue.shift();
      this.loops[k] = buf(s.make(ctx_.sampleRate));
      if (queue.length) (idle ? idle(next, { timeout: 500 }) : next());
    };
    if (idle) idle(next, { timeout: 500 }); else next();
  }

  get now() { return this.ctx.currentTime; }
  get running() { return this.offline || this.ctx.state === 'running'; }

  // -------------------------------------------------------------- loading

  /** Load sounds by id (all when ids is null); resolves when they are decoded. */
  load(ids = null) {
    const want = ids ?? Object.keys(this.manifest.sounds);
    return Promise.all(want.map(id => this.#one(id)));
  }

  /** The small sets now, the rest after `later` resolves (the first gesture). */
  stage(later) {
    const ids = Object.keys(this.manifest.sounds), early = ids.filter(id => EARLY.test(id));
    const first = this.load(early);
    later.then(() => first).then(() => this.load(ids.filter(id => !EARLY.test(id))));
    return first;
  }

  #one(id) {
    if (this.buffers.has(id)) return Promise.resolve(this.buffers.get(id));
    if (this.loading.has(id)) return this.loading.get(id);
    const s = this.manifest.sounds[id];
    if (!s) return Promise.resolve(null);
    const p = this.fetchBytes(this.base + s.file)
      .then(bytes => this.ctx.decodeAudioData(bytes))
      .then(b => { this.buffers.set(id, b); this.leads.set(id, s.loop ? 0 : Math.max(0, Math.min(onset(b), MP3_DELAY / (s.rate || b.sampleRate)) - 0.002)); return b; })
      .catch(err => { this.errors.push(`${id}: ${err.message}`); return null; });
    this.loading.set(id, p);
    return p;
  }

  // -------------------------------------------------------------- the mix

  /** Volumes 0..1 (settings.volume) and mute; ramped so a slider never clicks. */
  volumes({ master = 0.8, effects = 1, ambience = 0.7, wind = WIND_VOLUME } = {}, muted = false) {
    const t = this.now;
    this.master.gain.setTargetAtTime(muted ? 0 : master, t, 0.03);
    this.effects.gain.setTargetAtTime(effects, t, 0.03);
    this.ambience.gain.setTargetAtTime(ambience, t, 0.03);
    this.bus.wind.gain.setTargetAtTime(wind, t, 0.04);
  }

  /** Lower the ambience (the full map is open). */
  ducked(on) { this.duck.gain.setTargetAtTime(on ? 0.35 : 1, this.now, 0.2); }

  /** The listener at p, facing along f with up u (unit vectors). */
  listen(p, f, u) {
    const l = this.ctx.listener;
    if (l.positionX) {
      l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z;
      l.forwardX.value = f.x; l.forwardY.value = f.y; l.forwardZ.value = f.z;
      l.upX.value = u.x; l.upY.value = u.y; l.upZ.value = u.z;
    } else { l.setPosition(p.x, p.y, p.z); l.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z); }
  }

  // -------------------------------------------------------------- playing

  /** One frame of the director: { events, beds, reverb }. */
  frame(f) {
    if (!this.running) return;
    follow(this.send.gain, f.reverb ?? 0, this.now, 0.15);
    for (const e of f.events) this.play(e);
    this.#beds(f.beds);
  }

  #panner(at) {
    const p = this.ctx.createPanner();
    p.panningModel = 'equalpower'; p.distanceModel = 'linear'; p.rolloffFactor = 0; p.refDistance = 1; p.maxDistance = 1e4;
    if (p.positionX) { p.positionX.value = at[0]; p.positionY.value = at[1]; p.positionZ.value = at[2]; } else p.setPosition(...at);
    return p;
  }

  /** A one-shot: { sound | synth, bus, gain, rate, pan | at, when, offset, dur, lowpass, freq }. Returns its voice or null. */
  play(e) {
    if (!this.running) return null;
    const ctx = this.ctx, buffer = e.synth ? this.shots[e.synth] : this.buffers.get(e.sound);
    if (!buffer || !(e.gain > SILENT)) return null;
    let rate = e.rate ?? 1;
    if (e.synth && e.freq && SHOTS[e.synth].freq > 1) rate *= e.freq / SHOTS[e.synth].freq;
    const start = this.now + Math.max(0, e.when ?? 0), offset = (e.synth ? 0 : this.leads.get(e.sound) ?? 0) + (e.offset ?? 0);
    const length = e.dur ?? (buffer.duration - offset) / rate;
    const voice = { level: e.gain, ends: start + length + 0.05, bed: false, stop: () => { try { src.stop(); } catch { /* not started */ } } };
    if (!this.pool.admit(voice, this.now)) return null;
    const src = ctx.createBufferSource();
    src.buffer = buffer; src.playbackRate.value = rate;
    const gain = ctx.createGain(); gain.gain.value = e.gain;
    let head = src;
    if (e.lowpass) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = e.lowpass; head = head.connect(f); }
    head = head.connect(gain);
    if (e.at) head = head.connect(this.#panner(e.at));
    else if (e.pan) { const p = ctx.createStereoPanner(); p.pan.value = e.pan; head = head.connect(p); }
    head.connect(this.bus[e.bus] ?? this.bus.ambience);
    if (e.dur) {                                       // a grain: a few milliseconds of fade at its ends
      gain.gain.setValueAtTime(0, start); gain.gain.linearRampToValueAtTime(e.gain, start + 0.004);
      gain.gain.setValueAtTime(e.gain, start + Math.max(0.004, e.dur - 0.006)); gain.gain.linearRampToValueAtTime(0, start + e.dur);
      src.start(start, offset, e.dur * rate + 0.01);
    } else src.start(start, offset);
    src.onended = () => this.pool.release(voice);
    this.started++;
    return voice;
  }

  /** Bring the beds in line with the director's: start new ones, follow gains and filters, fade out the missing. */
  #beds(want) {
    const t = this.now;
    for (const [key, w] of Object.entries(want)) {
      let b = this.beds.get(key);
      if (b && (b.sound !== w.sound || b.synth !== w.synth || b.id !== w.id)) { this.#stopBed(key, b); b = null; }
      if (!b) {
        if (!(w.gain > SILENT)) continue;
        b = this.#startBed(key, w);
        if (!b) continue;
      }
      if (b.ended) continue;
      b.fading = null;
      follow(b.gain.gain, w.gain, t, w.fade);
      if (b.filter && w.lowpass) follow(b.filter.frequency, w.lowpass, t);
      if (b.synthFilters) for (const [node, param, , q] of b.synthFilters) {
        if (param) follow(node.frequency, w[param], t);
        if (typeof q === 'string') follow(node.Q, w[q], t);
      }
      if (b.am) {
        follow(b.am.osc.frequency, Math.max(1, w.am || 1), t);
        const d = w.am ? w.amDepth ?? 0 : 0;
        follow(b.am.depth.gain, d / 2, t); follow(b.am.gain.gain, 1 - d / 2, t);
      }
      if (b.panner && w.at) { follow(b.panner.positionX, w.at[0], t, 0.1); follow(b.panner.positionY, w.at[1], t, 0.1); follow(b.panner.positionZ, w.at[2], t, 0.1); }
      b.quietSince = w.gain > SILENT ? null : b.quietSince ?? t;
      if (b.quietSince != null && t - b.quietSince > 2) this.#stopBed(key, b);
    }
    for (const [key, b] of this.beds) if (!(key in want)) {
      if (b.fading == null) { b.gain.gain.__target = 0; b.gain.gain.setTargetAtTime(0, t, 0.25); b.fading = t; }
      else if (t - b.fading > 1.5) this.#stopBed(key, b);
    }
  }

  #startBed(key, w) {
    const ctx = this.ctx, synth = w.synth ? LOOPS[w.synth] : null;
    const buffer = synth ? this.loops[w.synth] : this.buffers.get(w.sound);
    if (!buffer) return null;
    const voice = { level: w.gain, ends: Infinity, bed: true, stop: () => {} };
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const s = this.manifest.sounds[w.sound], loop = synth ? true : w.loop !== false && !!s?.loop;
    let offset = 0;
    if (synth) { src.loop = true; offset = Math.random() * buffer.duration; }
    else if (loop) {
      src.loop = true; src.loopStart = s.loop.start; src.loopEnd = s.loop.end;
      offset = s.loop.start + Math.random() * (s.loop.end - s.loop.start);
    } else offset = (this.leads.get(w.sound) ?? 0) + (w.offset ?? 0);
    if (!loop && offset >= buffer.duration - 0.05) return null;  // a one-pass bed joined after its end
    this.pool.admit(voice, this.now);
    const gain = ctx.createGain(); gain.gain.value = 0;
    const b = { sound: w.sound, synth: w.synth, id: w.id, src, gain, voice, ended: false, quietSince: null, fading: null };
    let head = src;
    if (synth) {
      b.synthFilters = synth.filters.map(([type, param, f, q]) => {
        const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = (param && w[param]) ?? f; n.Q.value = typeof q === 'number' ? q : w[q] ?? 0.8;
        head = head.connect(n);
        return [n, param, f, q];
      });
      if (synth.am) {
        const am = ctx.createGain(), osc = ctx.createOscillator(), depth = ctx.createGain();
        am.gain.value = 1; depth.gain.value = 0; osc.frequency.value = Math.max(1, w.am || 1);
        osc.connect(depth).connect(am.gain); osc.start();
        head = head.connect(am);
        b.am = { gain: am, osc, depth };
      }
    } else if ('lowpass' in w) {
      b.filter = ctx.createBiquadFilter(); b.filter.type = 'lowpass'; b.filter.frequency.value = w.lowpass ?? 20000;
      head = head.connect(b.filter);
    }
    head = head.connect(gain);
    if (w.at) { b.panner = this.#panner(w.at); head = head.connect(b.panner); }
    head.connect(this.bus[w.bus] ?? this.bus.ambience);
    src.start(this.now, offset);
    gain.gain.__target = w.gain;
    gain.gain.setTargetAtTime(w.gain, this.now, w.fade ?? (synth ? TAU : 0.05));
    src.onended = () => { b.ended = true; this.pool.release(voice); };
    this.beds.set(key, b);
    return b;
  }

  #stopBed(key, b) {
    const t = this.now;
    b.gain.gain.cancelScheduledValues(t); b.gain.gain.__target = 0; b.gain.gain.setTargetAtTime(0, t, 0.03);
    try { b.src.stop(t + 0.15); } catch { /* ended */ }
    try { b.am?.osc.stop(t + 0.15); } catch { /* ended */ }
    this.pool.release(b.voice);
    this.beds.delete(key);
  }

  /** Stop everything at once (the audition page switches between sounds). */
  hush() { for (const [k, b] of this.beds) this.#stopBed(k, b); for (const v of [...this.pool.voices]) { v.stop(); this.pool.release(v); } }

  /** What is playing: for sim.voices() and the checks. */
  info() {
    this.pool.sweep(this.now);
    return {
      state: this.ctx.state, voices: this.pool.size, peak: this.pool.peak, dropped: this.pool.dropped, started: this.started,
      beds: Object.fromEntries([...this.beds].filter(([, b]) => !b.ended).map(([k, b]) => [k, { sound: b.sound ?? b.synth, gain: +b.gain.gain.value.toFixed(3) }])),
      loaded: this.buffers.size, errors: this.errors,
    };
  }
}

/**
 * Where a decoded one-shot really starts. Browsers keep the MP3 encoder's delay (LAME's 1105 samples; the files carry no
 * tag that would let a decoder drop it), so a one-shot is started that far in, or at its onset if that comes earlier
 * (an attack smeared forward by the codec), less 2 ms. A quiet fade-in (the train, a bird's phrase) is not skipped.
 */
export const MP3_DELAY = 1105;

/** The first sample within 40 dB of the peak, in seconds. */
export function onset(buffer) {
  const x = buffer.getChannelData(0);
  let peak = 0;
  for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]));
  const floor = peak * 0.01;
  for (let i = 0; i < x.length; i++) if (Math.abs(x[i]) > floor) return i / buffer.sampleRate;
  return 0;
}
