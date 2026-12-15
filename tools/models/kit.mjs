// kit.mjs: the building blocks of the hand-made models: walls with openings, slabs, beams, columns, stairs.
//
// Everything is in world metres (x east, y up, z south). Outlines run clockwise as seen on a map (north up), so the
// outside of a wall from A to B lies on the side of (dz, -dx). Each triangle carries a material of
// src/look/kitmaterials.js and coordinates u (along), v (up) in metres that the shader's patterns follow.
import earcut from 'earcut';
import { KIT_INDEX } from '../../src/look/kitmaterials.js';

export const DEG = Math.PI / 180;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(...a), unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Point on a circle at a compass angle (degrees, 0 = north, clockwise). */
export const polar = (cx, cz, r, deg) => [cx + r * Math.sin(deg * DEG), cz - r * Math.cos(deg * DEG)];
/** Points along an arc, clockwise for a1 > a0. */
export const arc = (cx, cz, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => polar(cx, cz, r, a0 + (a1 - a0) * i / n));
/** Signed area in x/z: positive when clockwise on the map. */
export const turn = p => p.reduce((a, [x, z], i) => { const [u, v] = p[(i + 1) % p.length]; return a + x * v - u * z; }, 0) / 2;
export const clockwise = p => (turn(p) > 0 ? p : p.slice().reverse());

/** A path moved sideways to its outside by d (mitred corners). */
export function offset(path, d, closed = false) {
  const n = path.length;
  return path.map((p, i) => {
    const a = closed ? path[(i + n - 1) % n] : path[Math.max(0, i - 1)], b = closed ? path[(i + 1) % n] : path[Math.min(n - 1, i + 1)];
    const e1 = unit([p[0] - a[0], 0, p[1] - a[1]]), e2 = unit([b[0] - p[0], 0, b[1] - p[1]]);
    const n1 = i === 0 && !closed ? null : [e1[2], -e1[0]], n2 = i === n - 1 && !closed ? null : [e2[2], -e2[0]];
    if (!n1 || !n2) { const m = n1 || n2; return [p[0] + m[0] * d, p[1] + m[1] * d]; }
    const mx = n1[0] + n2[0], mz = n1[1] + n2[1], k = 2 / Math.max(0.5, mx * mx + mz * mz);
    return [p[0] + mx * k * d, p[1] + mz * k * d];
  });
}

/** A smooth curve (Catmull-Rom) through points, one point about every `step` metres. */
export function smooth(pts, step) {
  const out = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, f = q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3);
      out.push([f(0), f(1)]);
    }
  }
  return [...out, pts.at(-1)];
}

/** Walks a path: at(s) gives { x, z, nx, nz } (outside normal), total its length. */
export function walk(path) {
  const seg = path.slice(1).map((b, i) => { const a = path[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, b, L, nx: (b[1] - a[1]) / L, nz: -(b[0] - a[0]) / L }; });
  const total = seg.reduce((t, g) => t + g.L, 0);
  return { total, at(s) { let i = 0; while (i < seg.length - 1 && s > seg[i].L) s -= seg[i++].L; const g = seg[i], t = s / g.L; return { x: g.a[0] + (g.b[0] - g.a[0]) * t, z: g.a[1] + (g.b[1] - g.a[1]) * t, nx: g.nx, nz: g.nz }; } };
}

export class Model {
  /**
   * @param {string} id
   * @param {{ replaces: string[] }} o   LoD2 buildings this model stands in for
   */
  constructor(id, { replaces = [] } = {}) {
    // foot: closed outlines; holes: stair pits; ground: { cls, poly } ground cover painted by the bake; trees: { at: [x, z],
    // r, kind: 'conifer' | 'broadleaf' } sets the kind of the surveyed trees within r metres (the bake guesses otherwise);
    // noWalls: polygons; an OpenStreetMap wall line lying wholly inside one is dropped, because the model draws that wall itself;
    // level: { poly, y, margin = 2 } sets the ground to height y inside poly, blending back to the laser's over margin metres
    // (where the 2 m terrain grid smears a bank or an old mound into a forecourt the model needs flat)
    Object.assign(this, { id, replaces, pos: [], nrm: [], uv: [], mat: [], idx: [], loose: [], foot: [], holes: [], ground: [], trees: [], noWalls: [], level: [] });
    this.uvAt = null;                                  // flat parts take uvs from map metres around here (the packed uvs are int16)
    this.solid = true;
  }

  /** Parts made inside fn don't stop the player (thin or out of reach). */
  thin(fn) { const was = this.solid; this.solid = false; fn(); this.solid = was; return this; }

  /** A polygon of 3 or 4 points, counter-clockwise seen from its front, with uvs. nrms: one normal per point for smooth shading. */
  face(pts, mat, uvs, nrms) {
    const m = KIT_INDEX[mat];
    if (m === undefined) throw new Error(`${this.id}: no material ${mat}`);
    let n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]));
    if (len(n) < 1e-9) n = cross(sub(pts[2], pts[0]), sub(pts[3] ?? pts[1], pts[0]));
    if (len(n) < 1e-9) return;
    n = unit(n);
    const k = this.pos.length / 3;
    pts.forEach((p, i) => { this.pos.push(...p); this.nrm.push(...(nrms ? nrms[i] : n)); this.uv.push(...(uvs?.[i] ?? [0, 0])); this.mat.push(m); });
    const out = this.solid ? this.idx : this.loose;
    out.push(k, k + 1, k + 2);
    if (pts.length === 4) out.push(k, k + 2, k + 3);
  }

  /**
   * An upright wall along a path, seen from outside. y0 and y1: heights, or functions of (x, z).
   * openings: [{ s0, s1, y0, y1, depth, mat, side, sill, head }]: set-back panes of `mat` with reveals of `side`.
   * lean: metres the wall leans outwards per metre of height above y0. round: shade as a smooth curve.
   */
  wall(path, y0, y1, mat, { openings = [], closed = false, lean = 0, round = false, v0 = null, u0 = 0, back = false } = {}) {
    if (closed) path = [...path, path[0]];
    const w = walk(path), cuts = new Set([0, w.total]), f0 = typeof y0 === 'function' ? y0 : () => y0, f1 = typeof y1 === 'function' ? y1 : () => y1;
    let acc = 0;
    for (let i = 1; i < path.length; i++) { acc += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); if (i < path.length - 1) cuts.add(acc); }
    const base = typeof y0 === 'number' ? y0 : 0, vb = v0 ?? base;
    const sOf = []; { let s = 0; sOf.push(0); for (let i = 1; i < path.length; i++) { s += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); sOf.push(s); } }
    const normalAt = s => {                          // for round walls: the average of the neighbouring segments at a corner
      const a = w.at(Math.max(0, s - 1e-3)), b = w.at(Math.min(w.total, s + 1e-3)), q = closed && (s < 1e-3 || s > w.total - 1e-3) ? w.at(s < 1e-3 ? w.total - 1e-3 : 1e-3) : null;
      const x = a.nx + b.nx + (q ? q.nx : 0), z = a.nz + b.nz + (q ? q.nz : 0), l = Math.hypot(x, z) || 1;
      return [x / l, 0, z / l];
    };
    const P = (s, y, d = 0, inner = 0) => {           // inner: which segment to take at a corner (-1 the one before, +1 after)
      const o = lean * (y - base) - d;
      if (round) { const g = w.at(s), n = normalAt(s); return [g.x + n[0] * o, y, g.z + n[2] * o]; }      // no gap between segments that lean or sit back
      const g = w.at(Math.min(w.total, Math.max(0, s + inner * 1e-4)));
      return [g.x + g.nx * o, y, g.z + g.nz * o];
    };
    for (const o of openings) { cuts.add(Math.max(0, o.s0)); cuts.add(Math.min(w.total, o.s1)); }
    const S = [...cuts].sort((a, b) => a - b).filter((s, i, a) => i === 0 || s - a[i - 1] > 1e-3);
    for (let i = 0; i + 1 < S.length; i++) {
      const a = S[i], b = S[i + 1], mid = (a + b) / 2, here = openings.filter(o => o.s0 < mid && o.s1 > mid).sort((p, q) => p.y0 - q.y0);
      const start = sOf.findLast(c => c <= a + 1e-3);  // patterns begin anew at every corner, but run on round a curve
      const panel = (ya0, yb0, ya1, yb1, d, m) => {  // from (a: ya0..ya1) to (b: yb0..yb1)
        const pts = [P(b, yb0, d, -1), P(a, ya0, d, 1), P(a, ya1, d, 1), P(b, yb1, d, -1)], U = u0 - (round ? 0 : start), uvs = [[U + b, yb0 - vb], [U + a, ya0 - vb], [U + a, ya1 - vb], [U + b, yb1 - vb]];
        const ns = round ? [normalAt(b), normalAt(a), normalAt(a), normalAt(b)] : undefined;
        if (back) this.face(pts.slice().reverse(), m, uvs.slice().reverse(), ns && ns.slice().reverse().map(n => [-n[0], 0, -n[2]]));
        else this.face(pts, m, uvs, ns);
      };
      const ga = P(a, base), gb = P(b, base), la = f0(ga[0], ga[2]), lb = f0(gb[0], gb[2]), ha = f1(ga[0], ga[2]), hb = f1(gb[0], gb[2]);
      let ca = la, cb = lb;
      for (const o of here) {
        if (o.y0 > ca + 1e-3) panel(ca, cb, o.y0, o.y0, 0, mat);
        const D = o.depth ?? 0.15, m = o.mat ?? 'glassDark', side = o.side ?? mat;
        if (m !== 'none') {
          const pts = [P(b, o.y0, D, -1), P(a, o.y0, D, 1), P(a, o.y1, D, 1), P(b, o.y1, D, -1)];
          this.face(pts, m, [[b - o.s0, 0], [a - o.s0, 0], [a - o.s0, o.y1 - o.y0], [b - o.s0, o.y1 - o.y0]], round ? [normalAt(b), normalAt(a), normalAt(a), normalAt(b)] : undefined);
        }
        if (D > 0.005) {
          this.face([P(b, o.y0, 0, -1), P(a, o.y0, 0, 1), P(a, o.y0, D, 1), P(b, o.y0, D, -1)], o.sill ?? side, [[b - o.s0, 0], [a - o.s0, 0], [a - o.s0, D], [b - o.s0, D]]);
          this.face([P(a, o.y1, 0, 1), P(b, o.y1, 0, -1), P(b, o.y1, D, -1), P(a, o.y1, D, 1)], side, [[a - o.s0, 0], [b - o.s0, 0], [b - o.s0, D], [a - o.s0, D]]);
          if (Math.abs(a - o.s0) < 2e-3) this.face([P(a, o.y0, 0, 1), P(a, o.y1, 0, 1), P(a, o.y1, D, 1), P(a, o.y0, D, 1)], side, [[0, 0], [0, o.y1 - o.y0], [D, o.y1 - o.y0], [D, 0]]);
          if (Math.abs(b - o.s1) < 2e-3) this.face([P(b, o.y0, D, -1), P(b, o.y1, D, -1), P(b, o.y1, 0, -1), P(b, o.y0, 0, -1)], side, [[D, 0], [D, o.y1 - o.y0], [0, o.y1 - o.y0], [0, 0]]);
        }
        ca = cb = o.y1;
      }
      if (ha > ca + 1e-3 || hb > cb + 1e-3) panel(ca, cb, ha, hb, 0, mat);
    }
    return w;
  }

  /** A flat or sloping polygon seen from above (or from below with down). y: height or function of (x, z). holes: outlines. */
  slab(poly, y, mat, { down = false, holes = [], along = 0 } = {}) {
    const ring = clockwise(poly), all = [...ring], at = [];
    for (const h of holes) { at.push(all.length); all.push(...clockwise(h).reverse()); }
    const f = typeof y === 'function' ? y : () => y, t = earcut(all.flat(), at.length ? at : undefined), c = Math.cos(along), s = Math.sin(along);
    const [ox, oz] = this.uvAt ??= all[0].map(v => Math.round(v / 64) * 64);
    const V = all.map(([x, z]) => [x, f(x, z), z]), U = all.map(([x, z]) => [(x - ox) * c + (z - oz) * s, -(x - ox) * s + (z - oz) * c]);
    for (let i = 0; i < t.length; i += 3) {
      let [a, b, d] = [t[i], t[i + 1], t[i + 2]];
      const n = cross(sub(V[b], V[a]), sub(V[d], V[a]));
      if ((n[1] < 0) !== down) [b, d] = [d, b];
      this.face([V[a], V[b], V[d]], mat, [U[a], U[b], U[d]]);
    }
  }

  /** A block on an outline: walls, top and optionally the underside. */
  block(poly, y0, y1, { side = 'plaster', top = side, bottom = null, round = false, ...rest } = {}) {
    const ring = clockwise(poly);
    this.wall(ring, y0, y1, side, { closed: true, round, ...rest });
    if (top) this.slab(ring, y1, top);
    if (bottom) this.slab(ring, y0, bottom, { down: true });
  }

  /** Flat roof with a parapet: roof at y, coping at y + h on the inside of the outline. */
  roof(poly, y, h, { top = 'gravel', wall = 'plaster', cap = 'greySteel', t = 0.35 } = {}) {
    const ring = clockwise(poly), inner = offset(ring, -t, true);
    this.slab(inner, y, top);
    this.slab(ring, y + h, cap, { holes: [inner] });
    this.wall(inner, y, y + h, wall, { closed: true, back: true });
  }

  /** A straight bar from a to b, w wide (horizontal) and h high. */
  beam(a, b, w, h, mat, { ends = true } = {}) {
    const d = unit(sub(b, a)), up0 = Math.abs(d[1]) > 0.99 ? [1, 0, 0] : [0, 1, 0], s = unit(cross(d, up0)), up = cross(s, d), L = len(sub(b, a));
    const c = (p, i, j) => add(add(p, s, i * w / 2), up, j * h / 2);
    const A = [c(a, -1, -1), c(a, 1, -1), c(a, 1, 1), c(a, -1, 1)], B = [c(b, -1, -1), c(b, 1, -1), c(b, 1, 1), c(b, -1, 1)], ws = [w, h, w, h];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.face([A[j], A[i], B[i], B[j]], mat, [[0, ws[i]], [0, 0], [L, 0], [L, ws[i]]]); }
    if (ends) { this.face([A[0], A[1], A[2], A[3]], mat, [[0, 0], [w, 0], [w, h], [0, h]]); this.face([B[1], B[0], B[3], B[2]], mat, [[0, 0], [w, 0], [w, h], [0, h]]); }
  }

  /** A round bar or pipe from a to b. */
  tube(a, b, r, mat, n = 8, { caps = false, r1 = r } = {}) {
    const d = unit(sub(b, a)), ref = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], s = unit(cross(d, ref)), t = cross(s, d), L = len(sub(b, a));
    const dir = i => { const q = i / n * 2 * Math.PI; return add([s[0] * Math.cos(q), s[1] * Math.cos(q), s[2] * Math.cos(q)], t, Math.sin(q)); };
    for (let i = 0; i < n; i++) {
      const p = dir(i), q = dir(i + 1), u = i / n * 2 * Math.PI * r, v = (i + 1) / n * 2 * Math.PI * r;
      const f = [add(a, q, r), add(a, p, r), add(b, p, r1), add(b, q, r1)], flip = cross(sub(f[1], f[0]), sub(f[2], f[0])), out = add(p, q);
      const ok = flip[0] * out[0] + flip[1] * out[1] + flip[2] * out[2] > 0, N = [q, p, p, q], U = [[v, 0], [u, 0], [u, L], [v, L]];
      ok ? this.face(f, mat, U, N) : this.face(f.slice().reverse(), mat, U.slice().reverse(), N.slice().reverse());
    }
    if (caps) for (const [c, k, rr] of [[a, -1, r], [b, 1, r1]]) for (let i = 1; i + 1 < n; i++) { const T = [add(c, dir(0), rr), add(c, dir(i), rr), add(c, dir(i + 1), rr)], g = cross(sub(T[1], T[0]), sub(T[2], T[0])), ok = (g[0] * d[0] + g[1] * d[1] + g[2] * d[2]) * k > 0; this.face(ok ? T : T.reverse(), mat); }
  }

  /** An upright round column. */
  column(x, z, r, y0, y1, mat, n = 14) { this.tube([x, y0, z], [x, y1, z], r, mat, n, { caps: true }); }

  /** A box by centre and size, turned by yaw (degrees, 0 = its width runs east). */
  box([x, y, z], [w, h, d], mat, yaw = 0) {
    const c = Math.cos(yaw * DEG), s = Math.sin(yaw * DEG), P = (i, j) => [x + i * w / 2 * c - j * d / 2 * s, z + i * w / 2 * s + j * d / 2 * c];
    this.block([P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], y - h / 2, y + h / 2, { side: mat, top: mat, bottom: mat });
  }

  /** The finished arrays (solid triangles first, then the loose ones). */
  arrays() {
    const idx = Uint32Array.from([...this.idx, ...this.loose]);
    return { pos: this.pos, nrm: this.nrm, uv: this.uv, mat: this.mat, idx, solid: this.idx.length };
  }
}
