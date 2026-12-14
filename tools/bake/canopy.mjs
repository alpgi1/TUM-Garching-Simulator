// canopy.mjs: LoD2 canopies (AdV function 51009_1610, "Überdachung") as a roof on posts.
//
// LoD2 stores a canopy like any other building: walls from the ground to the roof. Drawn that way the U6 exits, the
// covered bicycle parks and the roofs between the MW wings are closed boxes nobody can walk under. Here only the roof
// polygons are kept, given a thickness (fascia and underside, drawn as metal trim), and posts are set along the outer
// edge, except where the canopy leans on a building.
//
// Same vertex layout as buildBuilding (tools/bake/mesh.mjs).
import { insideXZ, localise, newell, ringPoints, triangulate } from './mesh.mjs';
import { ORIGIN } from '../config.mjs';

export const isCanopy = fn => fn === '51009_1610';

const ROOF = 0, TRIM = 3;
const INSET = 0.35;         // posts stand this far inside the roof's edge
const APART = 2.4;          // and at least this far from each other

/**
 * @param {object} rec   LoD2 record (parseLod2)
 * @param {object} o     { heightAt(x, z), distToBuilding(x, z), keepFree(x, z) } - keepFree marks roadway, where no post goes
 */
export function buildCanopy(rec, { heightAt, distToBuilding, keepFree }) {
  const roofs = rec.polys.filter(p => p.type === 'RoofSurface').map(p => p.rings.map(localise));
  const pos = [], nrm = [], fac = [], idx = [], footprint = [];
  const groundH = parseFloat(rec.attrs.HoeheGrund), roofH = parseFloat(rec.attrs.HoeheDach), eaveH = parseFloat(rec.attrs.NiedrigsteTraufeDesGebaeudes);
  let lo = Infinity, hi = -Infinity, area = 0;
  for (const rings of roofs) for (const r of rings) for (let i = 1; i < r.length; i += 3) { lo = Math.min(lo, r[i]); hi = Math.max(hi, r[i]); }
  const ground = Number.isFinite(groundH) ? groundH - ORIGIN.h : lo - 3;
  const top = Number.isFinite(roofH) ? roofH - ORIGIN.h : hi, eave = Number.isFinite(eaveH) ? eaveH - ORIGIN.h : lo;

  const vert = (x, y, z, n, kind) => { pos.push(x, y, z); nrm.push(...n); fac.push(0, y - ground, 0, kind + 4 * Math.max(0, Math.round((hi - ground) * 8))); };
  const quad = (a, b, c, d, n) => {          // corners in order around the quad; wound to face n
    const base = pos.length / 3;
    for (const p of [a, b, c, d]) vert(...p, n, TRIM);
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const s = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2];
    idx.push(...(s >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map(k => base + k));
  };

  const planes = [];
  for (const rings of roofs) {
    const n = newell(rings[0]);
    if (!n) continue;
    if (n[1] < 0) for (let k = 0; k < 3; k++) n[k] = -n[k];
    if (n[1] < 0.2) continue;                                      // a step in the roof, not a roof
    area += n[3] * n[1];
    planes.push({ rings, n });
  }
  const thick = area < 30 ? 0.14 : area < 120 ? 0.22 : 0.32;

  // an edge two roof polygons share at the same height is inside the roof: no fascia, no posts
  const at = p => `${p[0].toFixed(1)},${p[1].toFixed(1)},${p[2].toFixed(1)}`;
  const key = (p, q) => { const a = at(p), b = at(q); return a < b ? a + '|' + b : b + '|' + a; };
  const used = new Map();
  for (const { rings } of planes) for (const r of rings) { const pts = ringPoints(r); pts.forEach((a, i) => { const k = key(a, pts[(i + 1) % pts.length]); used.set(k, (used.get(k) || 0) + 1); }); }

  const wanted = [];                                               // post positions: [x, z, plane, importance]
  const high = hi - ground > 8, every = high ? 10 : 6.5;
  for (const plane of planes) {
    const { rings, n } = plane;
    footprint.push(rings.map(r => { const o = []; for (let i = 0; i < r.length; i += 3) o.push([r[i], r[i + 2]]); return o; }));
    for (const [dy, normal, kind] of [[0, n.slice(0, 3), ROOF], [-thick, [-n[0], -n[1], -n[2]], TRIM]]) {
      const { tri, all } = triangulate(rings, normal);
      const base = pos.length / 3;
      for (let i = 0; i < all.length; i += 3) vert(all[i], all[i + 1] + dy, all[i + 2], normal, kind);
      for (const t of tri) idx.push(base + t);
    }
    for (const r of rings) {
      const pts = ringPoints(r), m = pts.length;
      if (m < 3) continue;
      const inward = pts.map((a, i) => {
        const b = pts[(i + 1) % m], dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1;
        const nx = -dz / L, nz = dx / L, mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2;
        return insideXZ(rings, mx + nx * 0.05, mz + nz * 0.05) ? [nx, nz] : [-nx, -nz];
      });
      for (let i = 0; i < m; i++) {
        const a = pts[i], b = pts[(i + 1) % m], [ix, iz] = inward[i];
        if (used.get(key(a, b)) !== 1) continue;
        const L = Math.hypot(b[0] - a[0], b[2] - a[2]);
        quad(a, b, [b[0], b[1] - thick, b[2]], [a[0], a[1] - thick, a[2]], [-ix, 0, -iz]);
        // a post at the corner, then evenly along the edge
        const [px, pz] = inward[(i - 1 + m) % m], turn = Math.abs(px * ix + pz * iz);
        if (turn < 0.9) wanted.push([a[0] + (px + ix) * INSET, a[2] + (pz + iz) * INSET, plane, 0]);
        const bays = Math.round(L / every);
        for (let k = 1; k < bays; k++) { const t = k / bays; wanted.push([a[0] + (b[0] - a[0]) * t + ix * INSET, a[2] + (b[2] - a[2]) * t + iz * INSET, plane, 1]); }
      }
    }
  }

  const posts = [], half = high ? 0.16 : area < 30 ? 0.05 : 0.09;
  const leans = wanted.some(([x, z]) => distToBuilding(x, z) < 0.8);
  if (!(leans && area < 30)) for (const [x, z, { rings, n }] of wanted.sort((a, b) => a[3] - b[3])) {
    if (!insideXZ(rings, x, z) || distToBuilding(x, z) < 1.2 || keepFree(x, z)) continue;
    if (posts.some(p => Math.hypot(p[0] - x, p[1] - z) < APART)) continue;
    const r0 = rings[0], y1 = r0[1] - (n[0] * (x - r0[0]) + n[2] * (z - r0[2])) / n[1] - thick * 0.5, y0 = heightAt(x, z) - 0.3;
    if (y1 - y0 < 1.5) continue;
    posts.push([x, z]);
    const c = [[-half, -half], [half, -half], [half, half], [-half, half]].map(([dx, dz]) => [x + dx, z + dz]);
    const N = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]];
    c.forEach(([ax, az], k) => { const [bx, bz] = c[(k + 1) % 4]; quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], N[k]); });
  }

  return {
    pos, nrm, fac, idx, footprint, ground, top, eave,
    height: rec.measuredHeight || top - ground,
    stats: { flipped: 0, walls: 0, parapets: 0, gear: 0, posts: posts.length, tris: idx.length / 3 },
  };
}
