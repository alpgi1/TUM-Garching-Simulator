// Which look the app draws while the stylized look is tried out (batch 6). Today's look is the default.
//   ?look=autumn  MW art direction prototype. The single-file edition starts here.
//   ?look=maket   look A, the "Föhn model": a painted light ramp, cool coloured shadows, painted clouds, baked shade
//   &ink=1        look B's ink outlines, drawn on top (B = ?look=maket&ink=1); also works alone for comparisons
// Once the owner has chosen, the chosen look becomes the only one and this switch goes (docs/BACKLOG.md, L16).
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
export const preset = STYLE.autumn && Object.hasOwn(profiles, q.get('preset')) ? q.get('preset') : 'high';
export const graphics = profiles[preset];
