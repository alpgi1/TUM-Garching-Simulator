// Autumn is the default in the browser. The Node bakes keep the base scene.
//   ?look=classic   original appearance before batch 7
//   ?look=maket     Föhn tones, painted clouds and baked shade
//   &ink=1          ink outline comparison
const q = new URLSearchParams(globalThis.location?.search ?? '');
const on = k => q.has(k) && q.get(k) !== '0';

export const STYLE = Object.freeze({
  autumn: (q.get('look') ?? globalThis.document?.documentElement?.dataset?.look) === 'autumn',
  maket: q.get('look') === 'maket',
  ink: on('ink'),
});

// Per-load rendering choices. Keep the existing renderer settings for the other looks.
const profiles = {
  low:    { dpr: 1,    shadow: 1024, aa: 'none', ao: false, bloom: false, density: .42 },
  medium: { dpr: 1.25, shadow: 1536, aa: 'smaa', ao: false, bloom: true, density: .7 },
  high:   { dpr: 1.5,  shadow: 2048, aa: 'traa', ao: true, bloom: true, density: 1 },
  ultra:  { dpr: 2,    shadow: 3072, aa: 'traa', ao: true, bloom: true, density: 1.22 },
};
export const touchPlay = globalThis.document?.documentElement?.classList.contains('touch-play') ?? false;
// Chrome reports the device's RAM in GB, rounded down to a power of two and capped at 8; other browsers report nothing and
// keep the default. A machine that reports 4 GB or less cannot hold the high profile next to the browser and the system
// without swapping, which shows as stutter, so it starts one or two steps lighter. ?preset= always decides.
const memory = globalThis.navigator?.deviceMemory;
const byMemory = memory <= 2 ? 'low' : memory <= 4 ? 'medium' : 'high';
export const preset = touchPlay ? 'low' : STYLE.autumn && Object.hasOwn(profiles, q.get('preset')) ? q.get('preset') : STYLE.autumn ? byMemory : 'high';
export const graphics = profiles[preset];
