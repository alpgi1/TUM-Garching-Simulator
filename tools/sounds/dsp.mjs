// dsp.mjs: the signal work of tools/sounds.mjs and tools/check/sounds.mjs, in plain JS on Float32Arrays.
//
//   loudness(x, sr)           ITU-R BS.1770-4: { integrated, momentaryMax, truePeak, samplePeak } (LUFS, dBTP, dBFS)
//   resample(x, from, to)     windowed-sinc resampler (Kaiser, 24 zero crossings), anti-aliased when going down
//   biquad(x, sr, type, f, q) RBJ cookbook filters: lowpass, highpass, bandpass, lowshelf, highshelf
//   trim(x, sr, db)           cut leading and trailing silence below db (relative to full scale)
//   fade(x, sr, inS, outS)    linear fades in and out
//   limit(x, sr, ceilingDb)   look-ahead peak limiter (5 ms ahead, 80 ms release), measured on 4x oversampled peaks
//   loopify(x, sr, xfadeS)    an equal-power crossfade of the tail into the head: the result loops without a seam
//   periodic(x, pad)          the loop with `pad` samples of itself before and after (see tools/sounds.mjs, "Loops")
//   seam(x, s0, s1, w)        how much a loop's wrap from s1 back to s0 stands out from the steps around it (dB)
//
// Mono throughout: every sound is folded to one channel before it gets here.

export const db = g => 20 * Math.log10(Math.max(g, 1e-12));
export const gain = d => 10 ** (d / 20);

// ------------------------------------------------------------------ filters

/** Biquad coefficients [b0, b1, b2, a1, a2] (a0 normalised), RBJ Audio EQ Cookbook. */
export function coefficients(sr, type, f, q = Math.SQRT1_2, dbGain = 0) {
  const w = 2 * Math.PI * f / sr, c = Math.cos(w), s = Math.sin(w), a = s / (2 * q), A = 10 ** (dbGain / 40);
  let b0, b1, b2, a0, a1, a2;
  switch (type) {
    case 'lowpass': b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a; break;
    case 'highpass': b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a; break;
    case 'bandpass': b0 = a; b1 = 0; b2 = -a; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a; break;
    case 'lowshelf': {
      const k = 2 * Math.sqrt(A) * a;
      b0 = A * ((A + 1) - (A - 1) * c + k); b1 = 2 * A * ((A - 1) - (A + 1) * c); b2 = A * ((A + 1) - (A - 1) * c - k);
      a0 = (A + 1) + (A - 1) * c + k; a1 = -2 * ((A - 1) + (A + 1) * c); a2 = (A + 1) + (A - 1) * c - k; break;
    }
    case 'highshelf': {
      const k = 2 * Math.sqrt(A) * a;
      b0 = A * ((A + 1) + (A - 1) * c + k); b1 = -2 * A * ((A - 1) + (A + 1) * c); b2 = A * ((A + 1) + (A - 1) * c - k);
      a0 = (A + 1) - (A - 1) * c + k; a1 = 2 * ((A - 1) - (A + 1) * c); a2 = (A + 1) - (A - 1) * c - k; break;
    }
    default: throw new Error(`unknown filter ${type}`);
  }
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}

/** Runs x through a biquad [b0, b1, b2, a1, a2] (direct form I, in doubles). Returns a new array. */
export function runBiquad(x, [b0, b1, b2, a1, a2]) {
  const y = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i], o = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = v; y2 = y1; y1 = o; y[i] = o;
  }
  return y;
}

export const biquad = (x, sr, type, f, q, dbGain) => runBiquad(x, coefficients(sr, type, f, q, dbGain));

// ------------------------------------------------------------------ loudness, BS.1770-4

/** The K-weighting pre-filter (a high shelf) and RLB high-pass for any sample rate, as libebur128 derives them. */
function kWeighting(sr) {
  let f0 = 1681.974450955533, G = 3.999843853973347, Q = 0.7071752369554196;
  let K = Math.tan(Math.PI * f0 / sr);
  const Vh = 10 ** (G / 20), Vb = Vh ** 0.4996667741545416, a0 = 1 + K / Q + K * K;
  const shelf = [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0];
  f0 = 38.13547087602444; Q = 0.5003270373238773; K = Math.tan(Math.PI * f0 / sr);
  const d = 1 + K / Q + K * K;
  const hp = [1, -2, 1, 2 * (K * K - 1) / d, (1 - K / Q + K * K) / d];
  return [shelf, hp];
}

/** Mean square of the K-weighted signal in blocks of `block` seconds every `hop` seconds (the signal zero-padded to one block). */
function blocks(x, sr, block = 0.4, hop = 0.1) {
  const [shelf, hp] = kWeighting(sr), n = Math.round(block * sr), h = Math.round(hop * sr);
  const padded = x.length < n ? Float32Array.from({ length: n }, (_, i) => x[i] ?? 0) : x;
  const k = runBiquad(runBiquad(padded, shelf), hp);
  const cum = new Float64Array(k.length + 1);
  for (let i = 0; i < k.length; i++) cum[i + 1] = cum[i] + k[i] * k[i];
  const out = [];
  for (let s = 0; s + n <= k.length; s += h) out.push((cum[s + n] - cum[s]) / n);
  return out;
}

const lufs = ms => -0.691 + 10 * Math.log10(Math.max(ms, 1e-20));

/** Integrated loudness with the absolute (-70 LUFS) and relative (-10 LU) gates. */
export function integrated(x, sr) {
  const z = blocks(x, sr).filter(m => lufs(m) > -70);
  if (!z.length) return -Infinity;
  const rel = lufs(z.reduce((a, b) => a + b, 0) / z.length) - 10;
  const g = z.filter(m => lufs(m) > rel);
  return lufs(g.reduce((a, b) => a + b, 0) / g.length);
}

/** The loudest 400 ms window (momentary loudness), windows every 10 ms: the measure for one-shots shorter than a few seconds. */
export const momentaryMax = (x, sr) => lufs(Math.max(...blocks(x, sr, 0.4, 0.01)));

/** 4x oversampling with a 48-tap windowed sinc per output phase: the true-peak estimate of BS.1770-4 annex 2. */
const OS = 4, TAPS = 12;
const PHASES = Array.from({ length: OS }, (_, p) => {
  const h = new Float64Array(TAPS * 2);
  for (let k = -TAPS; k < TAPS; k++) {
    const t = k + 1 - p / OS, w = 0.5 + 0.5 * Math.cos(Math.PI * t / (TAPS + 1));
    h[k + TAPS] = (t === 0 ? 1 : Math.sin(Math.PI * t) / (Math.PI * t)) * w;
  }
  return h;
});

/** Absolute peak of x upsampled 4x, per sample of x (so a limiter can use it). */
export function truePeaks(x) {
  const out = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) {
    let m = Math.abs(x[i]);
    for (let p = 1; p < OS; p++) {
      const h = PHASES[p];
      let s = 0;
      for (let k = 0; k < 2 * TAPS; k++) { const j = i + k - TAPS + 1; if (j >= 0 && j < x.length) s += x[j] * h[k]; }
      m = Math.max(m, Math.abs(s));
    }
    out[i] = m;
  }
  return out;
}

export function loudness(x, sr) {
  let peak = 0;
  for (const v of x) peak = Math.max(peak, Math.abs(v));
  let tp = 0;
  for (const v of truePeaks(x)) tp = Math.max(tp, v);
  return { integrated: integrated(x, sr), momentaryMax: momentaryMax(x, sr), truePeak: db(tp), samplePeak: db(peak), duration: x.length / sr };
}

// ------------------------------------------------------------------ editing

const bessel0 = x => { let s = 1, t = 1; for (let k = 1; k < 30; k++) { t *= (x / (2 * k)) ** 2; s += t; } return s; };

/** Windowed-sinc resampling (Kaiser, beta 8.6, 24 zero crossings); low-passed at 0.95 of the lower Nyquist. */
export function resample(x, from, to) {
  if (from === to) return Float32Array.from(x);
  const ratio = to / from, n = Math.floor(x.length * ratio), cut = Math.min(1, ratio) * 0.95, Z = 24, beta = 8.6, i0b = bessel0(beta);
  const half = Math.ceil(Z / cut), y = new Float32Array(n);
  for (let o = 0; o < n; o++) {
    const t = o / ratio, c = Math.floor(t);
    let s = 0;
    for (let j = c - half + 1; j <= c + half; j++) {
      if (j < 0 || j >= x.length) continue;
      const d = (t - j) * cut;
      if (Math.abs(d) >= Z) continue;
      const sinc = d === 0 ? 1 : Math.sin(Math.PI * d) / (Math.PI * d), r = d / Z;
      s += x[j] * sinc * bessel0(beta * Math.sqrt(1 - r * r)) / i0b;
    }
    y[o] = s * cut;
  }
  return y;
}

/** Cut the silence (below db dBFS, smoothed over 5 ms) at both ends, keeping 5 ms before the first sound. */
export function trim(x, sr, below = -50, { head = true, tail = true } = {}) {
  const thr = gain(below), w = Math.max(1, Math.round(0.005 * sr));
  let a = 0, b = x.length;
  const loud = i => { let m = 0; for (let k = i; k < Math.min(x.length, i + w); k++) m = Math.max(m, Math.abs(x[k])); return m > thr; };
  if (head) { while (a < x.length && !loud(a)) a += w; a = Math.max(0, a - w); }
  if (tail) { while (b > a && !loud(Math.max(a, b - w))) b -= w; b = Math.min(x.length, b + w); }
  return x.slice(a, b);
}

export function fade(x, sr, inS = 0.005, outS = 0.005) {
  const y = Float32Array.from(x), ni = Math.min(y.length, Math.round(inS * sr)), no = Math.min(y.length, Math.round(outS * sr));
  for (let i = 0; i < ni; i++) y[i] *= i / ni;
  for (let i = 0; i < no; i++) y[y.length - 1 - i] *= i / no;
  return y;
}

export const scale = (x, g) => x.map(v => v * g);

/**
 * Look-ahead limiter: the gain falls in 5 ms before a peak over the ceiling (4x oversampled), and recovers over 80 ms.
 * Nothing changes where the signal stays under the ceiling.
 */
export function limit(x, sr, ceilingDb = -1.5) {
  const ceil = gain(ceilingDb), tp = truePeaks(x), ahead = Math.max(1, Math.round(0.005 * sr));
  const want = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) want[i] = tp[i] > ceil ? ceil / tp[i] : 1;
  // the lowest wanted gain over the next `ahead` samples, so the gain is already down when the peak arrives
  const env = new Float32Array(x.length);
  const dq = [];
  for (let i = x.length - 1; i >= 0; i--) {
    while (dq.length && want[dq[dq.length - 1]] >= want[i]) dq.pop();
    dq.push(i);
    while (dq[0] > i + ahead) dq.shift();
    env[i] = want[dq[0]];
  }
  // down at once to that (it is already `ahead` early), back up slowly; then a box average over `ahead` samples turns the
  // step down into a ramp that still reaches the wanted gain by the peak
  const rel = Math.exp(-1 / (0.08 * sr)), inst = new Float32Array(x.length);
  let g = 1;
  for (let i = 0; i < x.length; i++) { g = env[i] < g ? env[i] : env[i] + (g - env[i]) * rel; inst[i] = g; }
  const y = new Float32Array(x.length);
  let sum = 0;
  for (let i = 0; i < x.length; i++) {
    sum += inst[i] - (i >= ahead ? inst[i - ahead] : 1);
    y[i] = x[i] * (sum + ahead) / ahead;
  }
  // a last pass for what the smoothing let through
  const tp2 = truePeaks(y);
  for (let i = 0; i < y.length; i++) if (tp2[i] > ceil) y[i] *= ceil / tp2[i];
  return y;
}

/**
 * An equal-power crossfade of the last `xfade` seconds into the start. Returns length - xfade samples that loop: the last
 * sample runs on into the first as the source ran on.
 */
export function loopify(x, sr, xfade = 1.5) {
  const F = Math.round(xfade * sr), L = x.length - F;
  if (L <= F) throw new Error('loop too short for its crossfade');
  const y = x.slice(0, L);
  for (let i = 0; i < F; i++) {
    const t = (i + 0.5) / F * Math.PI / 2;
    y[i] = x[L + i] * Math.cos(t) + x[i] * Math.sin(t);
  }
  return y;
}

/** The loop with `pad` samples of its own end before it and of its own start after it: periodic over the whole array. */
export function periodic(loop, pad) {
  const L = loop.length, y = new Float32Array(L + 2 * pad);
  for (let i = 0; i < y.length; i++) y[i] = loop[((i - pad) % L + L) % L];
  return y;
}

/** Best alignment of b inside a (lag of b's start in a, within maxLag), by normalised cross-correlation on a window. */
export function align(a, b, maxLag, start = 0, len = 8192) {
  let best = -Infinity, lag = 0;
  for (let l = -maxLag; l <= maxLag; l++) {
    let s = 0, ea = 0, eb = 0;
    for (let i = 0; i < len; i++) {
      const ia = start + i + l, ib = start + i;
      if (ia < 0 || ia >= a.length || ib >= b.length) continue;
      s += a[ia] * b[ib]; ea += a[ia] * a[ia]; eb += b[ib] * b[ib];
    }
    const c = s / Math.sqrt(ea * eb + 1e-20);
    if (c > best) { best = c; lag = l; }
  }
  return { lag, corr: best };
}

/**
 * The loop's wrap, from x[s1 - 1] back to x[s0], against the ordinary steps between neighbouring samples within w samples
 * on both sides (their 99.9th percentile), in dB: at or below 0 dB the jump is one of the signal's own steps, a click
 * stands out above it. Waveform differences say little here: MP3 does not keep the waveform of noise, only its sound.
 */
export function seam(x, s0, s1, w) {
  const jump = Math.abs(x[s0] - x[s1 - 1]), steps = [];
  for (let k = 1; k < w; k++) steps.push(Math.abs(x[s1 - k] - x[s1 - k - 1]), Math.abs(x[s0 + k] - x[s0 + k - 1]));
  steps.sort((a, b) => a - b);
  return db(jump / Math.max(steps[Math.floor(steps.length * 0.999)], 1e-9));
}

/** RMS level (dBFS) of x in windows of w seconds: for finding quiet cut points and seams. */
export function rmsTrack(x, sr, w = 0.05) {
  const n = Math.round(w * sr), out = [];
  for (let s = 0; s + n <= x.length; s += n) { let e = 0; for (let i = s; i < s + n; i++) e += x[i] * x[i]; out.push(db(Math.sqrt(e / n))); }
  return out;
}
