// mesh.mjs: LoD2 building record -> local-metre triangles with normals and facade coordinates.
//
// Per vertex we keep: position (x, y, z), normal, and a facade vector aFac = (u, v, wallWidth, kind + 4 * top * 8):
//   walls  (kind 1): u runs along the wall in metres from its left edge, v is the height above the building's ground
//                    (HoeheGrund), wallWidth is the wall's horizontal length (so the shader can centre window bays);
//   roofs  (kind 0): v only (the shader works in world space);
//   other  (kind 2): closure / ceiling surfaces.
//   top is the polygon's highest point above the building's ground, in eighths of a metre: windows stop below it.
// Ground surfaces are not drawn (never seen from outside) but become the footprint used for collision and naming.
import earcut from 'earcut';
import { ORIGIN } from '../config.mjs';

const KIND = { RoofSurface: 0, WallSurface: 1, ClosureSurface: 2, OuterCeilingSurface: 2, OuterFloorSurface: 2 };
const SKIRT = 1.2; // walls continue this far below the building's ground so no gap shows on uneven terrain

function newell(r) { // polygon normal (unnormalised area-weighted) of a flat xyz ring
  let nx = 0, ny = 0, nz = 0;
  const n = r.length / 3;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = i * 3, b = j * 3;
    nx += (r[a + 1] - r[b + 1]) * (r[a + 2] + r[b + 2]);
    ny += (r[a + 2] - r[b + 2]) * (r[a] + r[b]);
    nz += (r[a] - r[b]) * (r[a + 1] + r[b + 1]);
  }
  const L = Math.hypot(nx, ny, nz);
  return L > 1e-9 ? [nx / L, ny / L, nz / L, L / 2] : null;
}

/** UTM/DHHN ring -> local x, y, z (three.js axes). */
function localise(ring) {
  const out = new Float64Array(ring.length);
  for (let i = 0; i < ring.length; i += 3) {
    out[i] = ring[i] - ORIGIN.e;
    out[i + 1] = ring[i + 2] - ORIGIN.h;
    out[i + 2] = -(ring[i + 1] - ORIGIN.n);
  }
  return out;
}

/** Triangulate one (possibly holed) planar polygon. Returns index triples into the concatenated ring vertices. */
function triangulate(rings, n) {
  // drop the axis the plane faces most, triangulate in the other two
  const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
  const [i0, i1] = ax >= ay && ax >= az ? [1, 2] : ay >= az ? [0, 2] : [0, 1];
  const flat = [], holes = [];
  for (let k = 0; k < rings.length; k++) {
    if (k > 0) holes.push(flat.length / 2);
    const r = rings[k];
    for (let i = 0; i < r.length; i += 3) flat.push(r[i + i0], r[i + i1]);
  }
  const tri = earcut(flat, holes, 2);
  // make each triangle's winding agree with the polygon normal
  const all = rings.length === 1 ? rings[0] : Float64Array.from(rings.flatMap(r => [...r]));
  for (let t = 0; t < tri.length; t += 3) {
    const a = tri[t] * 3, b = tri[t + 1] * 3, c = tri[t + 2] * 3;
    const ux = all[b] - all[a], uy = all[b + 1] - all[a + 1], uz = all[b + 2] - all[a + 2];
    const vx = all[c] - all[a], vy = all[c + 1] - all[a + 1], vz = all[c + 2] - all[a + 2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    if (cx * n[0] + cy * n[1] + cz * n[2] < 0) { const s = tri[t + 1]; tri[t + 1] = tri[t + 2]; tri[t + 2] = s; }
  }
  return { tri, all };
}

/** Build the drawable geometry and the footprint of one building. */
export function buildBuilding(rec) {
  const groundH = parseFloat(rec.attrs.HoeheGrund);
  const roofH = parseFloat(rec.attrs.HoeheDach);
  const eaveH = parseFloat(rec.attrs.NiedrigsteTraufeDesGebaeudes);
  const polys = rec.polys.map(p => ({ type: p.type, rings: p.rings.map(localise) }));
  let minY = Infinity, maxY = -Infinity;
  for (const p of polys) for (const r of p.rings) for (let i = 1; i < r.length; i += 3) { minY = Math.min(minY, r[i]); maxY = Math.max(maxY, r[i]); }
  const ground = Number.isFinite(groundH) ? groundH - ORIGIN.h : minY;
  const top = Number.isFinite(roofH) ? roofH - ORIGIN.h : maxY;
  const eave = Number.isFinite(eaveH) ? eaveH - ORIGIN.h : top;

  const pos = [], nrm = [], fac = [], idx = [];
  const footprint = [];
  let flipped = 0, walls = 0;
  for (const p of polys) {
    if (p.type === 'GroundSurface') { footprint.push(p.rings.map(r => { const o = []; for (let i = 0; i < r.length; i += 3) o.push([r[i], r[i + 2]]); return o; })); continue; }
    const kind = KIND[p.type] ?? 2;
    const nn = newell(p.rings[0]);
    if (!nn) continue;
    let n = nn.slice(0, 3);
    if (kind === 0 && n[1] < -0.05) { n = n.map(v => -v); flipped++; } // roofs face up
    if (kind === 1) {
      walls++;
      n[1] = 0; const L = Math.hypot(n[0], n[2]) || 1; n[0] /= L; n[2] /= L; // walls are vertical
      for (const r of p.rings) for (let i = 1; i < r.length; i += 3) if (r[i] < minY + 0.05) r[i] = minY - SKIRT;
    }
    const { tri, all } = triangulate(p.rings, nn);
    if (!tri.length) continue;
    // facade frame for walls: horizontal tangent along the wall, seen from outside left -> right
    let tx = 0, tz = 0, u0 = Infinity, u1 = -Infinity;
    if (kind === 1) {
      tx = n[2]; tz = -n[0]; // (outward normal) x up: the viewer's right
      for (let i = 0; i < all.length; i += 3) { const u = all[i] * tx + all[i + 2] * tz; u0 = Math.min(u0, u); u1 = Math.max(u1, u); }
    }
    // the polygon's own top above the building's ground, packed with the kind: w = kind + 4 * round(top * 8)
    let top = 0;
    for (let i = 1; i < all.length; i += 3) top = Math.max(top, all[i] - ground);
    const packed = kind + 4 * Math.max(0, Math.round(top * 8));
    const base = pos.length / 3;
    for (let i = 0; i < all.length; i += 3) {
      pos.push(all[i], all[i + 1], all[i + 2]);
      nrm.push(n[0], n[1], n[2]);
      if (kind === 1) fac.push(all[i] * tx + all[i + 2] * tz - u0, all[i + 1] - ground, u1 - u0, packed);
      else fac.push(0, all[i + 1] - ground, 0, packed);
    }
    for (const t of tri) idx.push(base + t);
  }

  // footprint fallback: the wall bottoms' convex outline is not reliable, so use the roof outline projected down
  if (!footprint.length) for (const p of polys) if (p.type === 'RoofSurface') footprint.push(p.rings.map(r => { const o = []; for (let i = 0; i < r.length; i += 3) o.push([r[i], r[i + 2]]); return o; }));

  return {
    pos, nrm, fac, idx, footprint, ground, top, eave,
    height: rec.measuredHeight || top - ground,
    stats: { flipped, walls, tris: idx.length / 3 },
  };
}
