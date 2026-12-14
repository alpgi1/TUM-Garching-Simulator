// roads.mjs: what OpenStreetMap does not say about the roads: how wide they really are, the round corners of their
// junctions, the strips between a road and the footway beside it, and where their kerbs and zebra crossings are.
//
// Widths and crossings are read off the 20 cm aerial photo. Width: from stations along a way, look left and right until
// the ground turns green. Trees hide edges and squares have none, so a way only changes width when most of its stations
// agree.
import { ORIGIN, SOURCES } from '../config.mjs';
import { GroundRaster, VEHICLE, paintRoads } from './ground.mjs';
import { fromFile } from 'geotiff';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

/** Reads the aerial photo around the campus as one image. at(x, z) gives [r, g, b] in 0..255 or null. */
export async function loadPhoto(dir, box) {
  const files = SOURCES.dop20.files.map(f => join(dir, f));
  if (!files.every(existsSync)) return null;
  const res = 0.2, w = Math.round((box.x1 - box.x0) / res), h = Math.round((box.z1 - box.z0) / res), data = new Uint8Array(w * h * 3);
  for (const f of files) {
    const img = await (await fromFile(f)).getImage(), [be, bs, bE, bn] = img.getBoundingBox();
    const e0 = Math.max(box.x0 + ORIGIN.e, be), e1 = Math.min(box.x1 + ORIGIN.e, bE), n1 = Math.min(ORIGIN.n - box.z0, bn), n0 = Math.max(ORIGIN.n - box.z1, bs);
    if (e0 >= e1 || n0 >= n1) continue;
    const c0 = Math.round((e0 - be) / res), r0 = Math.round((bn - n1) / res), ww = Math.round((e1 - e0) / res), hh = Math.round((n1 - n0) / res);
    const part = await img.readRasters({ window: [c0, r0, c0 + ww, r0 + hh], samples: [0, 1, 2], interleave: true });
    const ox = Math.round((e0 - ORIGIN.e - box.x0) / res), oz = Math.round((ORIGIN.n - n1 - box.z0) / res);
    for (let j = 0; j < hh; j++) data.set(part.subarray(j * ww * 3, (j + 1) * ww * 3), ((oz + j) * w + ox) * 3);
  }
  return { at: (x, z) => {
    const i = Math.floor((x - box.x0) / res), j = Math.floor((z - box.z0) / res);
    if (i < 0 || j < 0 || i >= w || j >= h) return null;
    const k = (j * w + i) * 3;
    return [data[k], data[k + 1], data[k + 2]];
  } };
}

const green = c => (2 * c[1] - c[0] - c[2]) / (c[0] + c[1] + c[2] + 30) > 0.055;
const pct = (a, p) => a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))];

/** Points every `step` metres along a polyline with the unit direction there, leaving out `trim` metres at the ends. */
export function stations(pts, step = 2, trim = 0) {
  const out = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  let s = trim, run = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az);
    if (L < 1e-6) continue;
    const ux = (bx - ax) / L, uz = (bz - az) / L;
    for (; s <= run + L && s <= total - trim; s += step) out.push({ x: ax + ux * (s - run), z: az + uz * (s - run), ux, uz, s });
    run += L;
  }
  return out;
}

/** Offset a polyline sideways (positive = to the right of its direction). */
export function offsetLine(pts, o) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0] - (b[1] - a[1]) / L * o, p[1] + (b[0] - a[0]) / L * o];
  });
}

/** Set every way's width (r.w), and note red paving (r.red), from the photo. Returns a summary. */
export function measureRoads(roads, photo, box) {
  const FAR = 8, STEP = 0.2;
  const sum = { measured: 0, kept: 0, red: 0 };
  for (const r of roads) {
    if (r.tunnel || /^(water|rail|barrier)_/.test(r.kind) || r.kind === 'steps') continue;
    if (!r.pts.some(([x, z]) => x > box.x0 && x < box.x1 && z > box.z0 && z < box.z1)) continue;
    const st = stations(r.pts, 2, Math.min(4, r.w)), left = [], right = [], warm = [];
    for (const p of st) {
      const look = side => {
        for (let o = 0.2, run = 0; o < FAR; o += STEP) {
          const c = photo.at(p.x - p.uz * o * side, p.z + p.ux * o * side);
          if (!c) return null;
          run = green(c) ? run + 1 : 0;
          if (run === 3) return o - 2 * STEP;
        }
        return FAR;
      };
      const mid = photo.at(p.x, p.z);
      if (!mid || green(mid)) continue;
      const l = look(-1), q = look(1);
      if (l === null || q === null) continue;
      left.push(l); right.push(q);
      const lum = mid[0] + mid[1] + mid[2];
      if (lum > 270) warm.push((mid[0] - mid[2]) / lum);
    }
    if (warm.length > 4 && pct(warm, 0.5) > 0.055 && r.surface !== 'asphalt') { r.red = true; sum.red++; }
    if (left.length < Math.max(3, st.length * 0.4)) { sum.kept++; continue; }
    const L = pct(left, 0.6), R = pct(right, 0.6), w = L + R;
    const lo = r.w * 0.6, hi = r.w * (VEHICLE.has(r.kind) ? 1.4 : 1.9);
    if (L >= FAR - 0.5 || R >= FAR - 0.5 || w < lo || w > hi) { sum.kept++; continue; }
    r.w = Math.round(w * 20) / 20;
    sum.measured++;
  }
  return `${sum.measured} widths measured, ${sum.kept} kept, ${sum.red} in red paving`;
}

/** Car parks and squares paved in red, from the photo. */
export function measureAreas(areas, photo) {
  let n = 0;
  for (const a of areas) if (a.kind === 'parking' || a.kind === 'paving') {
    const xs = a.rings[0].map(p => p[0]), zs = a.rings[0].map(p => p[1]), warm = [];
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    for (let i = 0; i < 400; i++) {
      const x = x0 + (x1 - x0) * ((i * 0.618034) % 1), z = z0 + (z1 - z0) * (i / 400), c = photo.at(x, z);
      if (c && !green(c) && c[0] + c[1] + c[2] > 270 && inRing(a.rings[0], x, z)) warm.push((c[0] - c[2]) / (c[0] + c[1] + c[2]));
    }
    if (warm.length > 20 && pct(warm, 0.5) > 0.05) { a.red = true; n++; }
  }
  return n;
}
const inRing = (r, x, z) => { let k = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) k = !k; return k; };

/** Round corners where vehicle roads meet: for each pair of neighbouring arms, the area between their edges and an arc. */
export function junctionFillets(roads, box) {
  const nodes = new Map(), key = p => `${p[0].toFixed(2)},${p[1].toFixed(2)}`, out = [];
  for (const r of roads) if (!r.tunnel && VEHICLE.has(r.kind)) r.pts.forEach((p, i) => {
    const k = key(p);
    if (!nodes.has(k)) nodes.set(k, { p, arms: [] });
    for (const q of [r.pts[i - 1], r.pts[i + 1]]) if (q) {
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (L > 0.3) nodes.get(k).arms.push({ ux: (q[0] - p[0]) / L, uz: (q[1] - p[1]) / L, w: r.w / 2, a: Math.atan2(q[1] - p[1], q[0] - p[0]), main: !/service|track/.test(r.kind) });
    }
  });
  for (const { p, arms } of nodes.values()) {
    if (arms.length < 3 || p[0] < box.x0 || p[0] > box.x1 || p[1] < box.z0 || p[1] > box.z1) continue;
    arms.sort((a, b) => a.a - b.a);
    arms.forEach((A, i) => {
      const B = arms[(i + 1) % arms.length];
      let th = B.a - A.a;
      if (th <= 0) th += Math.PI * 2;
      if (th < 0.5 || th > 2.6) return;
      const R = A.main && B.main ? 7 : 4, half = th / 2;
      // the edge of A towards B is A's line moved by its half width along +90 degrees; B's edge by -90
      const ax = p[0] - A.uz * A.w, az = p[1] + A.ux * A.w, bx = p[0] + B.uz * B.w, bz = p[1] - B.ux * B.w;
      const det = A.ux * B.uz - A.uz * B.ux;
      if (Math.abs(det) < 0.2) return;
      const t = ((bx - ax) * B.uz - (bz - az) * B.ux) / det, cx = ax + A.ux * t, cz = az + A.uz * t;   // corner of the two edges
      const len = R / Math.tan(half), m = half + A.a, d = R / Math.sin(half), ox = cx + Math.cos(m) * d, oz = cz + Math.sin(m) * d;
      const poly = [[p[0], p[1]], [cx + A.ux * len, cz + A.uz * len]];
      const a0 = Math.atan2(cz + A.uz * len - oz, cx + A.ux * len - ox), a1 = Math.atan2(cz + B.uz * len - oz, cx + B.ux * len - ox);
      let da = a1 - a0;
      while (da > Math.PI) da -= 2 * Math.PI;
      while (da < -Math.PI) da += 2 * Math.PI;
      for (let k = 1; k <= 8; k++) poly.push([ox + Math.cos(a0 + da * k / 8) * R, oz + Math.sin(a0 + da * k / 8) * R]);
      out.push(poly);
    });
  }
  return out;
}

const isWay = r => !r.tunnel && !VEHICLE.has(r.kind) && !/^(water|rail|barrier)_|^steps$/.test(r.kind);

/** Calls fn(way, road, station, foot, gap) where a footway runs beside a road; gap = metres between their edges. */
function beside(roads, box, fn) {
  const cell = 12, grid = new Map(), at = (x, z) => `${Math.floor(x / cell)},${Math.floor(z / cell)}`;
  for (const r of roads) if (!r.tunnel && VEHICLE.has(r.kind)) for (let i = 1; i < r.pts.length; i++) {
    const a = r.pts[i - 1], b = r.pts[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6) || 1, seen = new Set();
    for (let k = 0; k <= n; k++) seen.add(at(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n));
    for (const k of seen) { if (!grid.has(k)) grid.set(k, []); grid.get(k).push({ r, a, b }); }
  }
  for (const w of roads) if (isWay(w)) for (const p of stations(w.pts, 1)) {
    if (p.x < box.x0 || p.x > box.x1 || p.z < box.z0 || p.z > box.z1) continue;
    let best = null;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const { r, a, b } of grid.get(at(p.x + i * cell, p.z + j * cell)) || []) {
      const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / L2));
      const fx = a[0] + dx * t, fz = a[1] + dz * t, gap = Math.hypot(fx - p.x, fz - p.z) - r.w / 2 - w.w / 2;
      if (!best || gap < best.gap) best = { r, gap, foot: [fx, fz], along: Math.abs(dx * p.ux + dz * p.uz) / Math.sqrt(L2) };
    }
    if (best) fn(w, best.r, p, best.foot, best.gap, best.along);
  }
}

/** Slivers of green, at most `max` metres wide, between a footway and the road it follows: paved in reality. */
export function pavedGaps(roads, box, max = 1.3) {
  const out = [];
  let last = null;
  beside(roads, box, (way, road, p, foot, gap, along) => {
    const ok = gap > -0.6 && gap < max && along > 0.9;
    if (ok && last && last.way === way && Math.hypot(last.p.x - p.x, last.p.z - p.z) < 1.8) out.push({ way, poly: [[last.p.x, last.p.z], [p.x, p.z], foot, last.foot] });
    last = ok ? { way, p, foot } : null;
  });
  return out;
}

/**
 * Kerbs: the outline of the carriageways where paving or lawn meets them, as lines [x, z, height], lowered where a
 * footway crosses. Along a line with direction (ux, uz), the footway is on the side of (uz, -ux). Traced (marching squares) on a raster that knows only road and not road.
 * @param carve  (raster) => void   paints hand-drawn carriageways on top
 */
export function traceKerbs({ roads, fillets, box, carve, classAt, kerbed, height = 0.06, skip = () => false }) {
  const R = new GroundRaster({ x0: box.x0, z0: box.z0, res: 0.5, nx: (box.x1 - box.x0) * 2, nz: (box.z1 - box.z0) * 2 });
  R.cls.fill(0);
  paintRoads(R, roads, fillets, 1);
  carve(R);
  const { nx, nz, res } = R, S = (i, j) => { const c = j * nx + i; return R.cls[c] ? R.edge[c] : -R.edge[c]; };
  // segments per cell, keyed by the grid edge they start on, all running the same way round the road
  const next = new Map(), key = (i, j, v) => (j * nx + i) * 2 + v, pos = new Map();
  const cut = (i, j, v) => {                              // the zero crossing on the edge from (i, j) to the right (v 0) or down (v 1)
    const k = key(i, j, v);
    if (!pos.has(k)) { const a = S(i, j), b = v ? S(i, j + 1) : S(i + 1, j), t = a / (a - b); pos.set(k, [R.x0 + (i + 0.5 + (v ? 0 : t)) * res, R.z0 + (j + 0.5 + (v ? t : 0)) * res]); }
    return k;
  };
  for (let j = 0; j + 1 < nz; j++) for (let i = 0; i + 1 < nx; i++) {
    const a = S(i, j) >= 0, b = S(i + 1, j) >= 0, c = S(i + 1, j + 1) >= 0, d = S(i, j + 1) >= 0, n = a + b * 2 + c * 4 + d * 8;
    if (n === 0 || n === 15) continue;
    const T = () => cut(i, j, 0), B = () => cut(i, j + 1, 0), L = () => cut(i, j, 1), Rt = () => cut(i + 1, j, 1), add = (p, q) => next.set(p, q);
    switch (n) {
      case 1: add(T(), L()); break; case 2: add(Rt(), T()); break; case 3: add(Rt(), L()); break; case 4: add(B(), Rt()); break;
      case 5: add(T(), L()); add(B(), Rt()); break; case 6: add(B(), T()); break; case 7: add(B(), L()); break; case 8: add(L(), B()); break;
      case 9: add(T(), B()); break; case 10: add(Rt(), T()); add(L(), B()); break; case 11: add(Rt(), B()); break; case 12: add(L(), Rt()); break;
      case 13: add(T(), Rt()); break; case 14: add(L(), T()); break;
    }
  }
  const starts = new Set(next.keys());
  for (const q of next.values()) starts.delete(q);
  const lines = [], used = new Set();
  const follow = k => { const line = []; while (k !== undefined && !used.has(k)) { used.add(k); line.push(pos.get(k)); k = next.get(k); } if (k !== undefined && line.length > 2 && pos.get(k) === line[0]) line.push(line[0]); return line; };
  for (const k of [...starts, ...next.keys()]) if (!used.has(k)) { const l = follow(k); if (l.length > 4) lines.push(l); }

  // where footways cross or meet the road: [x, z, half width]
  const drops = [];
  beside(roads, box, (way, road, p, foot, gap, along) => { if (gap < 0.2 - way.w / 2 && along < 0.85) drops.push([p.x, p.z, way.w / 2 + 0.2]); });
  const dropAt = ([x, z]) => { let d = 9; for (const [a, b, r] of drops) if (Math.abs(a - x) < 5 && Math.abs(b - z) < 5) d = Math.min(d, Math.hypot(a - x, b - z) - r); return d; };
  const out = [];
  for (const raw of lines) {
    const pts = thin(raw, 0.03);
    let run = [];
    const flush = () => { if (run.length > 2) out.push(run); run = []; };
    for (const p of stations(pts, 1)) {
      const ox = p.uz, oz = -p.ux, c = classAt(p.x + ox * 0.45, p.z + oz * 0.45);
      if (!kerbed.has(c) || skip(p.x, p.z)) { flush(); continue; }
      const d = dropAt([p.x, p.z]), t = Math.max(0, Math.min(1, (d - 0.2) / 1.2));
      run.push([p.x, p.z, 0.012 + (height - 0.012) * t * t * (3 - 2 * t)]);
    }
    flush();
  }
  // fewer points where nothing changes
  return out.map(run => run.filter((p, i) => {
    if (i === 0 || i === run.length - 1 || i % 4 === 0) return true;
    const a = run[i - 1], b = run[i + 1], turn = Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]));
    return turn > 0.004 || Math.abs(p[2] - a[2]) + Math.abs(p[2] - b[2]) > 1e-3;
  }));
}

/** Douglas-Peucker on an open or closed line. */
function thin(pts, tol) {
  const keep = new Uint8Array(pts.length), stack = [[0, pts.length - 1]];
  keep[0] = keep[pts.length - 1] = 1;
  if (pts[0] === pts.at(-1)) { const m = pts.length >> 1; keep[m] = 1; stack[0] = [0, m]; stack.push([m, pts.length - 1]); }
  while (stack.length) {
    const [a, b] = stack.pop(), [ax, az] = pts[a], dx = pts[b][0] - ax, dz = pts[b][1] - az, L = Math.hypot(dx, dz) || 1;
    let best = -1, bd = tol;
    for (let i = a + 1; i < b; i++) { const d = Math.abs(dx * (pts[i][1] - az) - dz * (pts[i][0] - ax)) / L; if (d > bd) { bd = d; best = i; } }
    if (best > 0) { keep[best] = 1; stack.push([a, best], [best, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

/**
 * Zebra crossings, read off the photo: where a footway crosses a road, the brightness across the road swings with the
 * stripes (half a metre light, half dark). Returns [{ x, z, ux, uz (along the road), w (road width), len }].
 */
export function findZebras(roads, photo, box) {
  const found = [];
  beside(roads, box, (way, road, p, foot, gap, along) => {
    if (gap > -way.w / 2 - road.w / 2 + 0.6 || along > 0.8) return;             // only at the middle of the road
    const seg = stations(road.pts, 0.5).reduce((b, s) => { const d = Math.hypot(s.x - foot[0], s.z - foot[1]); return !b || d < b.d ? { ...s, d } : b; }, null);
    let best = null;
    for (let o = -3; o <= 3; o += 0.5) {
      const prof = [];
      for (let a = -road.w / 2 + 0.3; a <= road.w / 2 - 0.3; a += 0.1) {
        let s = 0, n = 0;
        for (let l = -0.8; l <= 0.8; l += 0.2) { const c = photo.at(seg.x + seg.ux * (o + l) - seg.uz * a, seg.z + seg.uz * (o + l) + seg.ux * a); if (c) { s += (c[0] + c[1] + c[2]) / 3; n++; } }
        prof.push(n ? s / n : 0);
      }
      const mean = prof.reduce((a, b) => a + b, 0) / prof.length;
      for (let P = 0.8; P <= 1.15; P += 0.05) {
        let re = 0, im = 0;
        prof.forEach((v, i) => { const t = i * 0.1 / P * 2 * Math.PI; re += (v - mean) * Math.cos(t); im += (v - mean) * Math.sin(t); });
        const amp = 2 * Math.hypot(re, im) / prof.length;
        if (!best || amp > best.amp) best = { amp, o, P, phase: Math.atan2(im, re) };
      }
    }
    if (best && best.amp > 13) found.push({ x: seg.x + seg.ux * best.o, z: seg.z + seg.uz * best.o, ux: seg.ux, uz: seg.uz, w: road.w, amp: best.amp, pitch: best.P });
  });
  found.sort((a, b) => b.amp - a.amp);
  return found.filter((f, i) => found.findIndex(g => Math.hypot(g.x - f.x, g.z - f.z) < 9) === i);
}
