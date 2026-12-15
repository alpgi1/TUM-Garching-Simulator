// Which look the app draws while the stylized look is tried out (batch 6). Today's look is the default.
//   ?look=maket   look A, the "Föhn model": a painted light ramp, cool coloured shadows, painted clouds, baked shade
//   &ink=1        look B's ink outlines, drawn on top (B = ?look=maket&ink=1); also works alone for comparisons
// Once the owner has chosen, the chosen look becomes the only one and this switch goes (docs/BACKLOG.md, L16).
const q = new URLSearchParams(globalThis.location?.search ?? '');
const on = k => q.has(k) && q.get(k) !== '0';

export const STYLE = Object.freeze({
  maket: q.get('look') === 'maket',
  ink: on('ink'),
});
