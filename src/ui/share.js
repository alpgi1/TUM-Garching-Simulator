// share.js: links to a spot on the campus. No server and no tracking: everything is in the link.
//
//   ?at=x,z,yaw,pitch   where the player stands and looks (metres to 0.1, degrees), as src/main.js already reads it
//   ?p=mensa            a place: its door spot (manifest places, door)
//   ?t=14:30&d=2026-06-21   the time and day, when they were set
// Other options (debug, quality, ...) are left out of a shared link.
const KEEP = ['t', 'd'];

/** @param {string} base  the current address; @param {{ at?: {x, z, yaw, pitch}, place?: string, visit?: string, t?, d? }} o */
export function shareLink(base, { at, place, visit, t, d } = {}) {
  const url = new URL(base);
  const keep = Object.fromEntries(KEEP.map(k => [k, url.searchParams.get(k)]));
  url.search = '';
  url.hash = '';
  if (visit) url.searchParams.set('visit', visit);
  else if (place) url.searchParams.set('p', place);
  else if (at) {
    const deg = a => Math.round(((a % 360) + 540) % 360 - 180);
    url.searchParams.set('at', [at.x.toFixed(1), at.z.toFixed(1), deg(at.yaw), Math.round(at.pitch ?? 0)].join(','));
  }
  for (const [k, v] of Object.entries({ t: t ?? keep.t, d: d ?? keep.d })) if (v) url.searchParams.set(k, v);
  // commas read better than %2C, and every browser takes them back
  return url.toString().replace(/%2C/g, ',').replace(/%3A/g, ':');
}

/** The parts of a link: { at: { x, z, yaw, pitch, h } | null, place, t, d }. */
export function readLink(params) {
  const a = params.get('at')?.split(',').map(Number);
  const at = a?.length >= 2 && a.slice(0, 2).every(Number.isFinite) ? { x: a[0], z: a[1], yaw: a[2] ?? 0, pitch: a[3], h: a[4] } : null;
  return { at, place: params.get('p'), t: params.get('t'), d: params.get('d') };
}
