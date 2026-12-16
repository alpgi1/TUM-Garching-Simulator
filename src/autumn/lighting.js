// The sky, indirect light and attendance are calculated once per load.
// Preserve custom times and dates until the visitor explicitly changes them.
export const moments = [
  ['Day', '11:00'],
  ['Dusk', '18:30'],
  ['Night', '19:30'],
];
export function momentIndex(params) {
  if (params.has('d') && params.get('d') !== '2026-10-15') return -1;
  return moments.findIndex(([, t]) => t === (params.get('t') || '11:00'));
}
export function atMoment(href, id, index) {
  const url = new URL(href);
  const q = url.searchParams;
  for (const key of ['at', 'p', 't', 'd']) q.delete(key);
  q.set('visit', id);
  if (index) q.set('t', moments[index][1]);
  return url.href;
}

// The enclosed station has a single lighting scheme.
export function stillFor(stop, index) {
  if (index <= 0 || stop.id === 'platform') return stop.image;
  return 'assets/autumn/guide/' + stop.id + '-' + moments[index][0].toLowerCase() + '.webp';
}
