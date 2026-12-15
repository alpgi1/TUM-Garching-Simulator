// procedural.js: the sounds made in code (docs/plans/4b.md 5.2-5.4): noise for the wind, the tyres and the air in the
// ears, rustling leaves, the bike's clicks and ticks, a thump, a mudguard rattle, a brake squeal and the impulse
// response of the short reverb. Plain sample arrays (no Web Audio), so Node can render and measure them; engine.js turns
// them into AudioBuffers once.

/** A small seeded random source (mulberry32), so every run makes the same sounds. */
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** RBJ biquad coefficients (normalised) for lowpass, highpass and bandpass (constant 0 dB peak gain). */
function coeffs(type, f, q, sr) {
  const w = 2 * Math.PI * Math.min(f, sr * 0.45) / sr, c = Math.cos(w), a = Math.sin(w) / (2 * q);
  let b;
  if (type === 'lowpass') b = [(1 - c) / 2, 1 - c, (1 - c) / 2];
  else if (type === 'highpass') b = [(1 + c) / 2, -(1 + c), (1 + c) / 2];
  else b = [a, 0, -a];
  const a0 = 1 + a;
  return [b[0] / a0, b[1] / a0, b[2] / a0, -2 * c / a0, (1 - a) / a0];
}

/** Filter x in place. */
export function filter(x, type, f, q, sr) {
  const [b0, b1, b2, a1, a2] = coeffs(type, f, q, sr);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y;
  }
  return x;
}

const peakTo = (x, p) => { let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); if (m) for (let i = 0; i < x.length; i++) x[i] *= p / m; return x; };
const rmsTo = (x, r) => { let s = 0; for (const v of x) s += v * v; const k = s ? r / Math.sqrt(s / x.length) : 0; for (let i = 0; i < x.length; i++) x[i] *= k; return x; };

/** White, pink (Kellet's filter) or brown noise. */
export function noise(n, color = 'white', rand = rng(7)) {
  const x = new Float32Array(n);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, br = 0;
  for (let i = 0; i < n; i++) {
    const w = rand() * 2 - 1;
    if (color === 'pink') {
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      x[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362; b6 = w * 0.115926;
    } else if (color === 'brown') { br = (br + 0.02 * w) / 1.02; x[i] = br; }
    else x[i] = w;
  }
  return x;
}

/** A seamless loop: the last `fade` seconds crossfaded (equal power) into the start. */
export function loop(x, sr, fade = 0.5) {
  const f = Math.floor(fade * sr), n = x.length - f, y = new Float32Array(n);
  for (let i = 0; i < n; i++) y[i] = x[i];
  for (let i = 0; i < f; i++) { const t = (i + 0.5) / f; y[i] = x[n + i] * Math.cos(t * Math.PI / 2) + x[i] * Math.sin(t * Math.PI / 2); }
  return y;
}

/** Noise loops for the beds, at an RMS of about -18 dBFS (the beds' gains are set against that). */
export function noiseLoop(sr, seconds, color, seed) {
  return rmsTo(loop(noise(Math.floor((seconds + 0.5) * sr), color, rng(seed)), sr, 0.5), 0.125);
}

/** Rustling leaves: high noise in bursts that come and go (a slow random envelope), a 7 s loop. */
export function rustle(sr, seconds = 7, seed = 11) {
  const rand = rng(seed), n = Math.floor((seconds + 0.5) * sr), x = filter(noise(n, 'white', rand), 'highpass', 1800, 0.7, sr);
  filter(x, 'lowpass', 7000, 0.7, sr);
  // the envelope: smoothed random steps every 60-250 ms, squared so that quiet gaps stay quiet
  let e = 0, target = 0, next = 0;
  for (let i = 0; i < n; i++) {
    if (i >= next) { target = rand() ** 2; next = i + Math.floor((0.06 + 0.19 * rand()) * sr); }
    e += (target - e) * 0.0015;
    x[i] *= 0.15 + e;
  }
  return rmsTo(loop(x, sr, 0.5), 0.125);
}

/** A freewheel pawl's click: 2 ms of noise, band-passed at freq, falling off fast. */
export function click(sr, freq = 3400, seed = 3) {
  const n = Math.floor(0.006 * sr), x = noise(n, 'white', rng(seed));
  for (let i = 0; i < n; i++) x[i] *= Math.exp(-i / (0.0007 * sr));
  return peakTo(filter(x, 'bandpass', freq, 4, sr), 0.6);
}

/** A tick: a slab joint under a tyre (or the chain): a short knock, darker than a click. */
export function tick(sr, freq = 1800, seed = 5) {
  const n = Math.floor(0.03 * sr), x = noise(n, 'white', rng(seed));
  for (let i = 0; i < n; i++) x[i] = x[i] * Math.exp(-i / (0.003 * sr)) + 0.6 * Math.sin(2 * Math.PI * freq * 0.25 * i / sr) * Math.exp(-i / (0.006 * sr));
  return peakTo(filter(x, 'bandpass', freq, 1.5, sr), 0.6);
}

/** A thump: a kerb or a landing, a falling low sine and a dull knock. */
export function thump(sr, seed = 9) {
  const n = Math.floor(0.28 * sr), x = new Float32Array(n), knock = filter(noise(n, 'white', rng(seed)), 'lowpass', 900, 0.7, sr);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, f = 45 + 55 * Math.exp(-t / 0.04);
    ph += 2 * Math.PI * f / sr;
    x[i] = Math.sin(ph) * Math.exp(-t / 0.07) + 0.5 * knock[i] * Math.exp(-t / 0.012);
  }
  return peakTo(x, 0.7);
}

/** A mudguard rattle: a few tinny knocks over a quarter second, dying away. */
export function rattle(sr, seed = 13) {
  const rand = rng(seed), n = Math.floor(0.32 * sr), x = new Float32Array(n);
  let at = 0, a = 1;
  while (at < n - 0.02 * sr && a > 0.05) {
    const len = Math.floor(0.012 * sr), f = 1800 + 1600 * rand();
    for (let i = 0; i < len && at + i < n; i++) x[at + i] += a * (rand() * 2 - 1) * Math.exp(-i / (0.002 * sr)) + a * 0.5 * Math.sin(2 * Math.PI * f * i / sr) * Math.exp(-i / (0.004 * sr));
    at += Math.floor((0.018 + 0.035 * rand()) * sr); a *= 0.62 + 0.2 * rand();
  }
  return peakTo(filter(x, 'highpass', 900, 0.7, sr), 0.6);
}

/** A brake squeal: a sine near freq that wanders (jitter and a fast wobble), with a little second harmonic. */
export function squeal(sr, freq = 2600, dur = 0.3, seed = 17) {
  const rand = rng(seed), n = Math.floor((dur + 0.1) * sr), x = new Float32Array(n);
  let ph = 0, drift = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    drift += (rand() - 0.5) * 6; drift *= 0.999;
    const f = freq + drift + 25 * Math.sin(2 * Math.PI * 31 * t);
    ph += 2 * Math.PI * f / sr;
    const env = Math.min(1, t / 0.025) * (t < dur ? 1 : Math.exp(-(t - dur) / 0.03)) * (0.8 + 0.2 * Math.sin(2 * Math.PI * 7 * t));
    x[i] = env * (Math.sin(ph) + 0.18 * Math.sin(2 * ph));
  }
  return peakTo(x, 0.5);
}

/**
 * The impulse response of the short reverb (under a canopy, in a stair pit): 0.6 s of decaying noise, two channels that
 * differ, a few early reflections, and the highs dying faster than the lows.
 */
export function impulse(sr, seconds = 0.6, seed = 21) {
  const rand = rng(seed), n = Math.floor(seconds * sr), out = [];
  for (let ch = 0; ch < 2; ch++) {
    const bright = noise(n, 'white', rand), dark = filter(noise(n, 'white', rand), 'lowpass', 1500, 0.7, sr), x = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = i / sr; x[i] = bright[i] * Math.exp(-t / 0.05) * 0.6 + dark[i] * Math.exp(-t / 0.14); }
    for (const [d, g] of [[0.007, 0.6], [0.013, 0.45], [0.021, 0.35], [0.034, 0.25]]) { const i = Math.floor((d + 0.002 * ch) * sr); if (i < n) x[i] += g * (ch ? -1 : 1); }
    for (let i = 0; i < Math.floor(0.002 * sr); i++) x[i] *= i / (0.002 * sr);
    out.push(peakTo(x, 0.5));
  }
  return out;
}

/** Every generated one-shot, with the frequency it was made at (events ask for others by playback rate). */
export const SHOTS = {
  click: { make: sr => click(sr, 3400), freq: 3400 },
  tick: { make: sr => tick(sr, 1800), freq: 1800 },
  chain: { make: sr => tick(sr, 1000, 6), freq: 1000 },
  thump: { make: sr => thump(sr), freq: 1 },
  rattle: { make: sr => rattle(sr), freq: 1 },
  squeal: { make: sr => squeal(sr, 2600, 0.3), freq: 2600 },
};

/** The beds made in code: a noise loop each and the filters the engine puts after it. */
export const LOOPS = {
  wind: { make: sr => noiseLoop(sr, 6, 'brown', 31), filters: [['lowpass', 'cutoff', 800, 0.6]] },
  leaves: { make: sr => rustle(sr), filters: [] },
  tyre: { make: sr => noiseLoop(sr, 4, 'pink', 41), filters: [['bandpass', 'freq', 600, 'q']], am: true },
  swish: { make: sr => noiseLoop(sr, 4, 'white', 43), filters: [['highpass', null, 3000, 0.7], ['lowpass', null, 9000, 0.7]] },
  airflow: { make: sr => noiseLoop(sr, 5, 'white', 47), filters: [['lowpass', 'cutoff', 1000, 0.5]] },
};
