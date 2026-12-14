// mesh.mjs: LoD2 building record -> local-metre triangles with normals and facade coordinates.
//
// Per vertex we keep: position (x, y, z), normal, and a facade vector aFac = (u, v, wallWidth, kind + 4 * top * 8):
//   walls  (kind 1): u runs along the wall in metres from its left edge, v is the height above the building's ground
//                    (HoeheGrund), wallWidth is the wall's horizontal length (so the shader can centre window bays);
//   roofs  (kind 0): v only (the shader works in world space);
//   other  (kind 2): closure / ceiling surfaces, and the outer face of added parapets (u along the parapet);
//   trim   (kind 3): parapet copings and inner faces, drawn as metal flashing.
//   top is the polygon's highest point above the building's ground, in eighths of a metre: windows stop below it.
//
// LoD2 flat roofs end flush with the walls, which is what makes them read as blocks. Every outer edge of a flat roof
// gets a parapet: the wall carried up by PARAPET.h, a coping PARAPET.t wide and the parapet's inner face.
// Ground surfaces are not drawn (never seen from outside) but become the footprint used for collision and naming.
import earcut from 'earcut';
import { ORIGIN } from '../config.mjs';

const KIND = { RoofSurface: 0, WallSurface: 1, ClosureSurface: 2, OuterCeilingSurface: 2, OuterFloorSurface: 2 };
const SKIRT = 1.2; // walls continue this far below the building's ground so no gap shows on uneven terrain
const PARAPET = { h: 0.55, t: 0.3, minArea: 15, flat: 0.985 };
const GEAR = { perArea: 260, max: 14, margin: 2.2, minArea: 120 };   // rooftop plant: one box per perArea m²

/** Small deterministic random numbers from a string seed (mulberry32). */
function rng(seed) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Even-odd point-in-polygon on x/z for a polygon given as rings of xyz. */
export function insideXZ(rings, x, z) {
  let inside = false;
  for (const r of rings) {
    const n = r.length / 3;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const xi = r[i * 3], zi = r[i * 3 + 2], xj = r[j * 3], zj = r[j * 3 + 2];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
    }
  }
  return inside;
}

/** Ring without the closing repeat and without consecutive duplicates, as [[x, y, z], ...]. */
export function ringPoints(r) {
  const pts = [];
  for (let i = 0; i < r.length; i += 3) {
    const p = [r[i], r[i + 1], r[i + 2]], q = pts[pts.length - 1];
    if (!q || Math.hypot(p[0] - q[0], p[2] - q[2]) > 0.02) pts.push(p);
  }
  if (pts.length > 1 && Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][2] - pts.at(-1)[2]) <= 0.02) pts.pop();
  return pts;
}

export function newell(r) { // polygon normal (unnormalised area-weighted) of a flat xyz ring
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
export function localise(ring) {
  const out = new Float64Array(ring.length);
  for (let i = 0; i < ring.length; i += 3) {
    out[i] = ring[i] - ORIGIN.e;
    out[i + 1] = ring[i + 2] - ORIGIN.h;
    out[i + 2] = -(ring[i + 1] - ORIGIN.n);
  }
  return out;
}

/** Triangulate one (possibly holed) planar polygon. Returns index triples into the concatenated ring vertices. */
export function triangulate(rings, n) {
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

/**
 * Build the drawable geometry and the footprint of one building.
 * @param {(x, z) => number} heightAt   the ground, which walls must reach
 * @param {(a, b) => boolean} [entered] bridges only: whether a road runs over the deck's edge from a to b ([x, y, z]).
 *   Such an edge gets a ramp down to the road in place of the parapet, and a bridge carries no rooftop plant.
 */
export function buildBuilding(rec, heightAt, entered = null) {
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
      // (a ramp or a sunken yard can lie further below the building's ground than the skirt reaches)
      for (const r of p.rings) for (let i = 1; i < r.length; i += 3) if (r[i] < minY + 0.05) r[i] = Math.min(minY - SKIRT, heightAt(r[i - 1], r[i + 1]) - 0.5);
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

  // --- parapets on flat roofs
  const pushQuad = (q, n, kind, facs, topY) => {
    // q: four [x, y, z] corners in order; facs: per-corner [u, width]; winding made to face n
    const base = pos.length / 3, packed = kind + 4 * Math.max(0, Math.round((topY - ground) * 8));
    q.forEach((p, i) => { pos.push(...p); nrm.push(...n); fac.push(facs[i][0], p[1] - ground, facs[i][1], packed); });
    const [a, b, c] = q;
    const cx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
    const cy = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    const cz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (cx * n[0] + cy * n[1] + cz * n[2] >= 0) idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    else idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
  };
  const roofs = polys.filter(p => p.type === 'RoofSurface'), topY0 = (a, b) => Math.max(a[1], b[1]);
  // edges shared by two roof polygons (steps between roof levels, splits of one roof) get no parapet
  const key = (p, q) => { const a = `${p[0].toFixed(1)},${p[2].toFixed(1)}`, b = `${q[0].toFixed(1)},${q[2].toFixed(1)}`; return a < b ? a + '|' + b : b + '|' + a; };
  const edgeUse = new Map();
  for (const p of roofs) for (const r of p.rings) { const pts = ringPoints(r); pts.forEach((a, i) => { const k = key(a, pts[(i + 1) % pts.length]); edgeUse.set(k, (edgeUse.get(k) || 0) + 1); }); }
  let parapets = 0;
  for (const p of roofs) {
    const nn = newell(p.rings[0]);
    if (!nn || Math.abs(nn[1]) < PARAPET.flat || nn[3] < PARAPET.minArea) continue;
    for (const r of p.rings) {
      const pts = ringPoints(r), m = pts.length;
      if (m < 3) continue;
      // inward normal of each edge (towards the roof), found by testing a point just to one side
      const inward = pts.map((a, i) => {
        const b = pts[(i + 1) % m], dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1;
        const nx = -dz / L, nz = dx / L, mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2;
        return insideXZ(p.rings, mx + nx * 0.05, mz + nz * 0.05) ? [nx, nz] : [-nx, -nz];
      });
      // inner corner of the parapet at each vertex, mitred between its two edges
      const inner = pts.map((a, i) => {
        const n1 = inward[(i - 1 + m) % m], n2 = inward[i];
        let mx = n1[0] + n2[0], mz = n1[1] + n2[1];
        const L = Math.hypot(mx, mz) || 1; mx /= L; mz /= L;
        const k = PARAPET.t / Math.max(mx * n2[0] + mz * n2[1], 0.35);
        return [a[0] + mx * k, a[1], a[2] + mz * k];
      });
      for (let i = 0; i < m; i++) {
        const j = (i + 1) % m, a = pts[i], b = pts[j];
        if (edgeUse.get(key(a, b)) !== 1) continue;
        const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
        if (len < 0.3) continue;
        const [ix, iz] = inward[i], out = [-ix, 0, -iz], H = PARAPET.h;
        const at = (q, dy) => [q[0], q[1] + dy, q[2]];
        if (entered?.(a, b)) {
          const run = Math.max(1.5, Math.min(6, 7 * (Math.max(a[1], b[1]) - heightAt((a[0] + b[0]) / 2 - ix * 2, (a[2] + b[2]) / 2 - iz * 2))));
          const [ao, bo] = [a, b].map(q => { const x = q[0] - ix * run, z = q[2] - iz * run; return [x, heightAt(x, z) - 0.03, z]; });
          const up = newell(Float64Array.from([...a, ...b, ...bo, ...ao])).slice(0, 3).map((v, _, n) => n[1] < 0 ? -v : v), flat = [[0, 0], [0, 0], [0, 0], [0, 0]];
          pushQuad([a, b, bo, ao], up, 0, flat, topY0(a, b));
          const ex = (b[0] - a[0]) / len, ez = (b[2] - a[2]) / len;
          pushQuad([a, ao, at(ao, -0.5), at(a, -1.5)], [-ex, 0, -ez], 3, flat, topY0(a, b));
          pushQuad([b, bo, at(bo, -0.5), at(b, -1.5)], [ex, 0, ez], 3, flat, topY0(a, b));
          continue;
        }
        const ai = inner[i], bi = inner[j], topY = Math.max(a[1], b[1]) + H;
        pushQuad([a, b, at(b, H), at(a, H)], out, 2, [[0, len], [len, len], [len, len], [0, len]], topY);     // outer face
        pushQuad([at(a, H), at(b, H), at(bi, H), at(ai, H)], [0, 1, 0], 3, [[0, len], [len, len], [len, len], [0, len]], topY); // coping
        pushQuad([ai, bi, at(bi, H), at(ai, H)], [ix, 0, iz], 3, [[0, len], [len, len], [len, len], [0, len]], topY);      // inner face
        parapets++;
      }
    }
  }

  // --- rooftop plant on flat roofs: air handlers and vents (metal trim), stair and lift housings (wall)
  const box = (cx, cy, cz, sx, sy, sz, ang, kind) => {
    const c = Math.cos(ang), sn = Math.sin(ang);
    const P = (x, y, z) => [cx + x * c - z * sn, cy + y, cz + x * sn + z * c];
    const hx = sx / 2, hz = sz / 2, H = sy;
    const sides = [
      [[-hx, 0, hz], [hx, 0, hz], [hx, H, hz], [-hx, H, hz], [0, 0, 1], sx],
      [[hx, 0, -hz], [-hx, 0, -hz], [-hx, H, -hz], [hx, H, -hz], [0, 0, -1], sx],
      [[hx, 0, hz], [hx, 0, -hz], [hx, H, -hz], [hx, H, hz], [1, 0, 0], sz],
      [[-hx, 0, -hz], [-hx, 0, hz], [-hx, H, hz], [-hx, H, -hz], [-1, 0, 0], sz],
    ];
    const topY = cy + H;
    for (const [a1, b1, c1, d1, n, w] of sides) {
      const nw = [n[0] * c - n[2] * sn, 0, n[0] * sn + n[2] * c];
      pushQuad([P(...a1), P(...b1), P(...c1), P(...d1)], nw, kind, [[0, w], [w, w], [w, w], [0, w]], topY);
    }
    pushQuad([P(-hx, H, -hz), P(hx, H, -hz), P(hx, H, hz), P(-hx, H, hz)], [0, 1, 0], 3, [[0, sx], [sx, sx], [sx, sx], [0, sx]], topY);
  };
  const rand = rng(rec.id || String(ground));
  let gear = 0;
  if (!entered) for (const p of roofs) {
    const nn = newell(p.rings[0]);
    if (!nn || Math.abs(nn[1]) < PARAPET.flat || nn[3] < GEAR.minArea) continue;
    const pts = ringPoints(p.rings[0]);
    // align the plant with the roof's longest edge
    let ang = 0, best = 0;
    pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[2] - a[2]); if (L > best) { best = L; ang = Math.atan2(b[2] - a[2], b[0] - a[0]); } });
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, ySum = 0;
    for (const q of pts) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[2]); z1 = Math.max(z1, q[2]); ySum += q[1]; }
    const y = ySum / pts.length;
    const want = Math.min(GEAR.max, Math.floor(nn[3] / GEAR.perArea) + (rand() < 0.6 ? 1 : 0));
    const placed = [];
    for (let tries = 0; placed.length < want && tries < want * 25; tries++) {
      const big = placed.length === 0 && nn[3] > 500 && rand() < 0.7;          // one stair/lift housing on big roofs
      const sx = big ? 3 + rand() * 2.5 : 1.2 + rand() * 2.2, sz = big ? 3.5 + rand() * 2 : 1 + rand() * 3.2;
      const sy = big ? 2.6 + rand() * 0.6 : 0.7 + rand() * 1.3;
      const cx = x0 + rand() * (x1 - x0), cz = z0 + rand() * (z1 - z0);
      const r = Math.hypot(sx, sz) / 2 + GEAR.margin;
      // inside the roof with a margin, and clear of the others
      let ok = true;
      for (let k = 0; k < 8 && ok; k++) { const t = k * Math.PI / 4; ok = insideXZ(p.rings, cx + Math.cos(t) * r, cz + Math.sin(t) * r); }
      if (!ok || placed.some(q => Math.hypot(q[0] - cx, q[1] - cz) < r + q[2])) continue;
      placed.push([cx, cz, r - GEAR.margin]);
      box(cx, y, cz, sx, sy, sz, ang, big ? 2 : 3);
      gear++;
    }
  }

  // footprint fallback: the wall bottoms' convex outline is not reliable, so use the roof outline projected down
  if (!footprint.length) for (const p of polys) if (p.type === 'RoofSurface') footprint.push(p.rings.map(r => { const o = []; for (let i = 0; i < r.length; i += 3) o.push([r[i], r[i + 2]]); return o; }));

  return {
    pos, nrm, fac, idx, footprint, ground, top, eave,
    height: rec.measuredHeight || top - ground,
    stats: { flipped, walls, parapets, gear, tris: idx.length / 3 },
  };
}
