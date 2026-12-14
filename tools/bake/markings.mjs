// markings.mjs: white road paint as flat quads on the ground: zebra crossings, broken and solid lines.
import { VEHICLE } from './ground.mjs';
import { stations } from './roads.mjs';

/**
 * @param {object} o  { sites (with zebras and lines), crossings ([x, z] of further zebras), roads }
 * @returns {{ quads: Float32Array, count }}  quads: 8 numbers each, four corners [x, z] in order
 */
export function bakeMarkings({ sites, crossings, roads }) {
  const quads = [];
  const bar = (x, z, ux, uz, len, w) => {           // centred at x, z, lying along u
    const a = len / 2, b = w / 2, vx = -uz, vz = ux, c = (s, t) => [x + ux * a * s + vx * b * t, z + uz * a * s + vz * b * t];
    quads.push([...c(-1, -1), ...c(1, -1), ...c(1, 1), ...c(-1, 1)]);
  };
  const zebra = (c, [ux, uz], len, n, pitch) => { for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * pitch; bar(c[0] - uz * o, c[1] + ux * o, ux, uz, len, pitch / 2); } };
  const line = ({ pts, w, dash }) => {
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
      const on = dash ? dash[0] : L, step = dash ? dash[0] + dash[1] : L;
      for (let s = 0; s < L - 0.1; s += step) { const len = Math.min(on, L - s); bar(ax + ux * (s + len / 2), az + uz * (s + len / 2), ux, uz, len, w); }
    }
  };
  for (const s of sites) { for (const z of s.zebras) zebra(z.c, z.along, z.len, z.n, z.pitch); s.lines.forEach(line); }
  for (const c of crossings) {
    let best = null;
    for (const r of roads) if (!r.tunnel && VEHICLE.has(r.kind)) for (const p of stations(r.pts, 0.5)) {
      const d = Math.hypot(p.x - c[0], p.z - c[1]);
      if (d < 4 && (!best || d < best.d)) best = { ...p, d, w: r.w };
    }
    if (best) { const n = Math.max(3, Math.round(best.w - 0.5)); zebra([best.x, best.z], [best.ux, best.uz], 4, n, (best.w - 0.5) / (n - 0.5)); }
  }
  return { quads: Float32Array.from(quads.flat()), count: quads.length };
}
