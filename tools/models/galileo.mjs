// galileo.mjs: Galileo (Nickl & Partner, built 2016-2019): conference centre, two hotels, shops and restaurants opposite
// the U6 exits, modelled by hand. Form, sizes and sources: docs/buildings/galileo.md. Heights are world metres.
//
// The building is drawn in its own frame: u along its length (northwards), v across it (eastwards), from the south-west
// corner. Five tall bars and wings (29.65) step down to lower wings round four courtyards; the ground floor opens in
// two-storey arcades and one-storey passages that lead from the streets into the courtyards. The facades are white
// panels with tall windows, each storey with its own irregular rhythm, many windows with a taupe strip beside them.
import { Model } from './kit.mjs';

const m = new Model('galileo', { replaces: ['DEBY_LOD2_107614322', 'DEBY_LOD2_107614323'] });
const FOOT = 3.6, G = 5.1;                             // walls start below the ground; ground and ground floor at 5.1

const TH = 8.42 * Math.PI / 180, AU = [Math.sin(TH), -Math.cos(TH)], AV = [Math.cos(TH), Math.sin(TH)], O = [270.9, -156.1];
const W = (u, v) => [O[0] + u * AU[0] + v * AV[0], O[1] + u * AU[1] + v * AV[1]];
const P3 = (u, y, v) => { const [x, z] = W(u, v); return [x, y, z]; };
const rect = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
/** A way down a pit for the walk check (tools/check/walk.mjs), from (u, v) points to world. */
const route = (name, ...uv) => ({ name, path: uv.map(([u, v]) => W(u, v).map(c => +c.toFixed(2))) });
const world = poly => poly.map(([u, v]) => W(u, v));
const inside = (poly, u, v) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [p, q] = poly[j]; if ((b > v) !== (q > v) && u < (p - a) * (v - b) / (q - b) + a) c = !c; }
  return c;
};
const LEN = 198.3, WID = 42.75;

// a seeded random sequence, so that every bake draws the same facades
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------------------------------------------------------------- massing: roofs (laser 2022), courtyards, open ground floors
const TALL = 29.35, LOW_S = 22.8, LOW_N = 21.0, POD = 9.5, PAR = 0.3;     // roof surfaces; the coping stands 0.3 higher
const ROOFS = [
  { poly: [[0, 0], [34, 0], [34, 15.75], [15.75, 15.75], [15.75, WID], [0, WID]], y: TALL },          // south bar and west wing 1
  { poly: rect(34, 0, 39.5, 15.75), y: LOW_S },
  { poly: rect(15.75, 26.75, 39.5, WID), y: LOW_S },
  { poly: rect(31.25, 15.75, 39.5, 26.75), y: POD },
  { poly: [[39.5, 0], [55.5, 0], [55.5, 26.75], [74.25, 26.75], [74.25, WID], [39.5, WID]], y: TALL },   // Courtyard hotel
  { poly: [[55.5, 0], [81, 0], [81, 26.75], [72, 26.75], [72, 15.75], [55.5, 15.75]], y: LOW_S },
  { poly: rect(55.5, 15.75, 63.75, 26.75), y: POD },
  { poly: rect(74.25, 26.75, 81, WID), y: 22.1 },
  { poly: [[81, 0], [126.5, 0], [126.5, 15.75], [93.5, 15.75], [93.5, WID], [81, WID]], y: TALL },       // offices over the arcade
  { poly: [[93.5, 15.75], [126.5, 15.75], [126.5, 26.75], [125.25, 26.75], [125.25, WID], [93.5, WID]], y: 22.3 },   // congress centre
  { poly: [[143.5, 0], [159.5, 0], [159.5, WID], [125.25, WID], [125.25, 26.75], [143.5, 26.75]], y: TALL },
  { poly: rect(126.5, 0, 143.5, 15.75), y: LOW_N },
  { poly: rect(159.5, 0, 166, 15.75), y: LOW_N },
  { poly: rect(159.5, 26.75, 182.25, WID), y: LOW_N },
  { poly: [[166, 0], [LEN, 0], [LEN, WID], [182.25, WID], [182.25, 15.75], [166, 15.75]], y: TALL },     // north bar
];
const COURTS = [rect(15.75, 15.75, 31.25, 26.75), rect(63.75, 15.75, 72, 26.75), rect(126.5, 15.75, 143.5, 26.75), rect(159.5, 15.75, 182.25, 26.75)];
const D2 = 12.85, S1 = 9.35;                           // soffits of the two-storey and the one-storey openings
const VOIDS = [
  { poly: rect(15.75, 0, 31.25, 15.75), soffit: D2 },                                                    // Stellaris forecourt
  { poly: rect(63.75, 0, 73.7, 0.3), soffit: D2 },                                                     // the hotel lobby's glass front
  { poly: [[73.7, 0], [135.5, 0], [135.5, 15.75], [126.5, 15.75], [126.5, 4.5], [73.7, 4.5]], soffit: D2 },   // west arcade
  { poly: rect(126.5, 26.75, 143.5, WID), soffit: D2 },                                                  // east hall
  { poly: rect(159.5, 0, 182.25, 15.75), soffit: D2 },                                                   // colonnade
  { poly: rect(0, 21.1, 15.75, 26.75), soffit: S1 },
  { poly: rect(23.7, 26.75, 31.25, WID), soffit: S1 },
  { poly: [[49.6, 32.7], [63.75, 32.7], [63.75, 26.75], [72, 26.75], [72, 32.7], [73.3, 32.7], [73.3, WID], [49.6, WID]], soffit: S1 },   // hotel entrance
  { poly: rect(143.5, 15.75, 159.5, 26.75), soffit: S1 },
  { poly: rect(182.25, 21.3, LEN, 26.75), soffit: S1 },
];
const topAt = (u, v) => { const r = ROOFS.find(r => inside(r.poly, u, v)); return r ? r.y + PAR : null; };
/** The solid part of the building above a point: [bottom, top], or null in courtyards and outside. */
function solid(u, v) {
  if (u < 0 || u > LEN || v < 0 || v > WID || COURTS.some(c => inside(c, u, v))) return null;
  const top = topAt(u, v), o = VOIDS.find(o => inside(o.poly, u, v));
  return top === null ? null : [o ? o.soffit : FOOT, top];
}
const kindAt = (u, v) => (u < 0 || u > LEN || v < 0 || v > WID) ? 'out' : COURTS.some(c => inside(c, u, v)) ? 'court' : VOIDS.some(o => inside(o.poly, u, v)) ? 'void' : 'in';

// ---------------------------------------------------------------- faces
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** A quad, turned so that it faces n. */
function quad(pts, mat, uvs, n) {
  const a = sub(pts[1], pts[0]), b = sub(pts[2], pts[0]), c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  if (c[0] * n[0] + c[1] * n[1] + c[2] * n[2] < 0) { pts = pts.slice().reverse(); uvs = uvs.slice().reverse(); }
  m.face(pts, mat, uvs);
}
/** A vertical strip of wall: a and b in (u, v), outside on the right of a -> b. */
function line(a, b) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [t[1], -t[0]];
  const at = (s, y, out = 0) => P3(a[0] + t[0] * s + n[0] * out, y, a[1] + t[1] * s + n[1] * out);
  const nw = (() => { const p = W(n[0], n[1]), q = W(0, 0); return [p[0] - q[0], 0, p[1] - q[1]]; })();
  const tw = (() => { const p = W(t[0], t[1]), q = W(0, 0); return [p[0] - q[0], 0, p[1] - q[1]]; })();
  /** A piece from s0 to s1 and y0 to y1, `out` metres in front of the line; u and v of the pattern at the corners. */
  const rect = (s0, s1, y0, y1, mat, [ua, ub], [va, vb], out = 0) => quad([at(s1, y0, out), at(s0, y0, out), at(s0, y1, out), at(s1, y1, out)], mat, [[ub, va], [ua, va], [ua, vb], [ub, vb]], nw);
  /** An opening set back by d with reveals of `side` (no sill when it starts at the ground). */
  const hole = (s0, s1, y0, y1, d, mat, us, side = 'galileoPanel') => {
    rect(s0, s1, y0, y1, mat, us, [y0 - G, y1 - G], -d);
    quad([at(s0, y0, 0), at(s0, y0, -d), at(s0, y1, -d), at(s0, y1, 0)], side, [[0, y0], [d, y0], [d, y1], [0, y1]], tw);
    quad([at(s1, y0, 0), at(s1, y0, -d), at(s1, y1, -d), at(s1, y1, 0)], side, [[0, y0], [d, y0], [d, y1], [0, y1]], tw.map(x => -x));
    quad([at(s0, y1, 0), at(s1, y1, 0), at(s1, y1, -d), at(s0, y1, -d)], side, [[s0, 0], [s1, 0], [s1, d], [s0, d]], [0, -1, 0]);
    if (y0 > G + 0.05) quad([at(s0, y0, 0), at(s1, y0, 0), at(s1, y0, -d), at(s0, y0, -d)], side, [[s0, 0], [s1, 0], [s1, d], [s0, d]], [0, 1, 0]);
  };
  return { L, rect, hole };
}

// storeys: the hotels in the south have seven, the offices and the congress centre in the north six (section drawing)
const HOTEL = [4.55, 8.1, 11.3, 14.5, 17.75, 20.9].map(h => G + h), OFFICE = [4.55, 7.95, 11.75, 15.8, 19.95].map(h => G + h);
// The rhythm along a storey, measured on the west elevation (Huthmacher's photo 1, middle bar, four storeys) and on the
// hotel front of the south-west photo (rectified, three storeys): glass and dark grey strips take 0.5-0.65 of the length,
// strips about 0.15 of it, one strip beside nearly every window and a few on their own. w: window widths, wide: the
// wide ones and their odds; p: the panels between, a few of them narrow; sw: strip widths, so: odds of a strip beside
// a window, alone: odds of a strip on its own. Office and Courtyard hotel windows and strips are (almost) as tall as the
// storey, between thin joints at the floor lines (band); each storey has its own rhythm, so window and panel meet at
// every floor line. The Stellaris hotel (u < 34) has lower windows, often in pairs, that sit higher or lower in the
// storey, many of them on its floor line or under the next (snap), so that seen from afar every height of the wall is
// about half glass (photo at its entrance, rectified: glass 0.41, strips 0.11 at every height). v0: the glass shader's
// rooms (12 m tall in the material, v0 a multiple of it) start at the storey line and reach far above the window head,
// so that from the street one sees the dim back wall of a room rather than a bright band of ceiling and lamps along
// the top of every window (in daylight the real glass reads as an even, light grey-blue).
const WIN = {
  stellaris: { mat: 'galileoHotel', v0: 48, w: [1.0, 1.5], wide: [1.6, 2.0], odds: 0.12, p: [0.3, 0.9], narrow: 0.25,
    sw: [0.3, 0.45], so: 0.85, alone: 0.12, band: 0, h: [0.74, 0.88], snap: 0.7 },
  hotel: { mat: 'galileoHotel', v0: 48, w: [0.75, 1.3], wide: [1.5, 1.9], odds: 0.12, p: [0.3, 1.0], narrow: 0.1,
    sw: [0.3, 0.45], so: 0.9, alone: 0.12, band: 0.08, h: [0.92, 1] },
  office: { mat: 'galileoWindow', v0: 48, w: [0.7, 1.35], wide: [1.6, 2.4], odds: 0.22, p: [0.35, 1.3], narrow: 0.12,
    sw: [0.3, 0.45], so: 0.85, alone: 0.15, band: 0.08, h: [1, 1] } };
// the window material draws its frame line (the strip colour) 0.9 m wide at u = 0 and u = 40; a window quad whose u
// starts or ends inside it shows a strip as wide as it reaches in
const HALF = 0.45;

/** One storey's row of windows and panels along a wall: an irregular rhythm, as on the real facades. */
function rhythm(L, rnd, kind) {
  const k = WIN[kind], out = [], sw = () => k.sw[0] + rnd() * (k.sw[1] - k.sw[0]);
  let s = Math.min(L, 0.3 + rnd() * 1.2);
  out.push({ s0: 0, s1: s });
  for (;;) {
    if (rnd() < k.alone) {                             // a strip on its own
      const w = sw();
      if (s + w + 0.35 > L) break;
      out.push({ s0: s, s1: s + w, win: true, strip: w, side: -1, glass: 0 }); s += w;
    } else {
      const g = rnd() < k.odds ? k.wide[0] + rnd() * (k.wide[1] - k.wide[0]) : k.w[0] + rnd() * (k.w[1] - k.w[0]);
      const strip = rnd() < k.so ? sw() : 0, w = g + strip;
      if (s + w + 0.35 > L) break;
      out.push({ s0: s, s1: s + w, win: true, strip, side: rnd() < 0.5 ? -1 : 1, glass: g }); s += w;
    }
    const p = rnd() < k.narrow ? 0.15 + rnd() * 0.2 : k.p[0] + rnd() * (k.p[1] - k.p[0]);
    if (s + p > L - 0.35) break;
    out.push({ s0: s, s1: s + p }); s += p;
  }
  if (s < L) out.push({ s0: s, s1: L });
  // neighbouring panels become one
  return out.reduce((a, x) => { const l = a[a.length - 1]; if (l && !l.win && !x.win) l.s1 = x.s1; else a.push({ ...x }); return a; }, []);
}

/** Panels and windows of one storey, from y0 to y1 (the window head), with a white band below (storey line). */
function storey(f, y0, y1, kind, rnd) {
  const k = WIN[kind], band = k.band;
  if (band > 0) f.rect(0, f.L, y0, y0 + band, 'galileoPanel', [0, f.L], [0, band]);
  for (const x of rhythm(f.L, rnd, kind)) {
    if (!x.win) { const r = rnd() * 1.2; f.rect(x.s0, x.s1, y0 + band, y1, 'galileoPanel', [r, r + x.s1 - x.s0], [0.3, 0.3 + y1 - y0 - band]); continue; }
    const w = x.s1 - x.s0, us = x.glass === 0 ? [HALF - w, HALF] : x.strip === 0 ? [5, 5 + w] : x.side < 0 ? [HALF - x.strip, HALF - x.strip + w] : [40 - HALF + x.strip - w, 40 - HALF + x.strip];
    // windows differ in height and sit higher or lower in the storey, so no two neighbours line up (photos)
    const H = y1 - y0 - band, h = x.glass === 0 ? H : H * (k.h[0] + rnd() * (k.h[1] - k.h[0])), sit = rnd();
    const b0 = y0 + band + (H - h) * (sit < (k.snap ?? 0) / 2 ? 0 : sit < (k.snap ?? 0) ? 1 : rnd()), b1 = b0 + h, r = rnd() * 1.2;
    if (b0 > y0 + band + 0.02) f.rect(x.s0, x.s1, y0 + band, b0, 'galileoPanel', [r, r + w], [0.3, 0.3 + b0 - y0 - band]);
    if (b1 < y1 - 0.02) f.rect(x.s0, x.s1, b1, y1, 'galileoPanel', [r, r + w], [0.3 + b1 - y0, 0.3 + H]);
    f.rect(x.s0, x.s1, b0, b1, k.mat, us, [k.v0 + b0 - y0, k.v0 + b1 - y0]);
  }
}

/** The ground storey on a street or a courtyard: wide shop windows set back 15 cm between panels. */
function shopfront(f, y0, y1, rnd) {
  const top = y1 - 0.45;
  let s = 0;
  const parts = [];
  s = Math.min(f.L, 0.4 + rnd() * 1.4); parts.push([0, s, false]);
  for (;;) {
    const w = 1.5 + rnd() * 2.2;
    if (s + w + 0.4 > f.L) break;
    parts.push([s, s + w, true]); s += w;
    const p = 0.5 + rnd() * 1.6;
    if (s + p > f.L - 0.4) break;
    parts.push([s, s + p, false]); s += p;
  }
  if (s < f.L) parts.push([s, f.L, false]);
  for (const [a, b, win] of parts) {
    if (!win) { f.rect(a, b, FOOT, y1, 'galileoPanel', [rnd(), rnd() + b - a], [0.3, 0.3 + y1 - FOOT]); continue; }
    f.rect(a, b, FOOT, G, 'galileoPanel', [0, b - a], [0.3, 0.3 + G - FOOT]);
    f.rect(a, b, top, y1, 'galileoPanel', [0, b - a], [0.3, 0.3 + y1 - top]);
    const n = Math.max(1, Math.round((b - a) / 1.5));
    f.hole(a, b, G, top, 0.15, 'galileoCurtain', [0, n * 1.5]);
  }
}

/** A glass wall inside an arcade or passage, from the ground to the soffit, mullions every 1.5 m, a double door. */
function curtain(f, y1) {
  const n = Math.max(1, Math.round(f.L / 1.5)), U = s => s * n * 1.5 / f.L;
  const door = f.L > 4.5 ? [f.L / 2 - 1.1, f.L / 2 + 1.1] : null, dh = G + 2.35;
  if (!door) { f.rect(0, f.L, FOOT, y1, 'galileoCurtain', [U(0), U(f.L)], [FOOT - G, y1 - G]); return; }
  f.rect(0, door[0], FOOT, y1, 'galileoCurtain', [U(0), U(door[0])], [FOOT - G, y1 - G]);
  f.rect(door[1], f.L, FOOT, y1, 'galileoCurtain', [U(door[1]), U(f.L)], [FOOT - G, y1 - G]);
  f.rect(door[0], door[1], dh, y1, 'galileoCurtain', [U(door[0]), U(door[1])], [dh - G, y1 - G]);
  f.rect(door[0], door[1], G, dh, 'glassDoor', [0, 2.2], [0, 2.35], 0.01);
  f.rect(door[0], door[1], FOOT, G, 'galileoCurtain', [U(door[0]), U(door[1])], [FOOT - G, 0]);
}

/** One wall of the building from y0 to y1, facing `nb` (outside, a courtyard or an opening in the ground floor). */
function facade(a, b, y0, y1, kind, nb, rnd) {
  const f = line(a, b);
  if (f.L < 0.05) return;
  if (y0 <= FOOT + 0.01 && nb === 'void') { curtain(f, y1); return; }
  const floors = kind === 'office' ? OFFICE : HOTEL, cuts = [y0, ...floors.filter(h => h > y0 + 0.3 && h < y1 - 0.3), y1];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const c0 = cuts[i], c1 = cuts[i + 1], top = i + 2 === cuts.length, head = top ? c1 - 0.65 : c1;
    const draw = () => {
      if (c0 <= FOOT + 0.01) shopfront(f, c0, c1, rnd);
      else if (head - c0 < 2.0) f.rect(0, f.L, c0, c1, 'galileoPanel', [0, f.L], [0, c1 - c0]);
      else {
        // a storey taller than 4.6 m (the congress hall's upper walls) gets two rows
        if (head - c0 > 4.6) { const mid = c0 + (head - c0) / 2; storey(f, c0, mid, kind, rnd); storey(f, mid, head, kind, rnd); } else storey(f, c0, head, kind, rnd);
        if (top) f.rect(0, f.L, head, c1, 'galileoPanel', [0, f.L], [0, c1 - head]);
      }
    };
    if (c0 > G + 5) m.thin(draw); else draw();
  }
}

// every wall where the building is taller or lower than its neighbour, from a grid of all the edges above
{
  const US = [0, 15.75, 23.7, 31.25, 34, 39.5, 49.6, 55.5, 63.75, 72, 73.3, 73.7, 74.25, 81, 93.5, 125.25, 126.5, 135.5, 143.5, 159.5, 166, 182.25, LEN];
  const VS = [0, 0.3, 4.5, 15.75, 21.1, 21.3, 26.75, 32.7, WID];
  const minus = (A, B) => { if (!A) return []; if (!B) return [A]; const r = []; if (B[0] > A[0] + 0.01) r.push([A[0], Math.min(A[1], B[0])]); if (B[1] < A[1] - 0.01) r.push([Math.max(A[0], B[1]), A[1]]); return r.filter(([p, q]) => q > p + 0.01); };
  const runs = [];      // { axis, at, s0, s1, dir, y0, y1, nb, kind }
  const kindOf = u => (u < 34 ? 'stellaris' : u < 81 ? 'hotel' : 'office');
  const edge = (axis, at, s0, s1, pa, pb) => {         // pa, pb: centres of the cells on the low and the high side
    const A = solid(...pa), B = solid(...pb);
    for (const [y0, y1] of minus(A, B)) runs.push({ axis, at, s0, s1, dir: 1, y0, y1, nb: kindAt(...pb), kind: kindOf(pa[0]) });
    for (const [y0, y1] of minus(B, A)) runs.push({ axis, at, s0, s1, dir: -1, y0, y1, nb: kindAt(...pa), kind: kindOf(pb[0]) });
  };
  const mid = (list, i) => (list[i] + list[i + 1]) / 2;
  for (let i = 0; i < US.length; i++) for (let j = 0; j + 1 < VS.length; j++) {
    const v = mid(VS, j); edge('u', US[i], VS[j], VS[j + 1], [i ? mid(US, i - 1) : -1, v], [i + 1 < US.length ? mid(US, i) : LEN + 1, v]);
  }
  for (let j = 0; j < VS.length; j++) for (let i = 0; i + 1 < US.length; i++) {
    const u = mid(US, i); edge('v', VS[j], US[i], US[i + 1], [u, j ? mid(VS, j - 1) : -1], [u, j + 1 < VS.length ? mid(VS, j) : WID + 1]);
  }
  // join runs along the same line that continue each other
  runs.sort((p, q) => p.axis.localeCompare(q.axis) || p.at - q.at || p.dir - q.dir || p.y0 - q.y0 || p.y1 - q.y1 || p.nb.localeCompare(q.nb) || p.kind.localeCompare(q.kind) || p.s0 - q.s0);
  const joined = [];
  for (const r of runs) {
    const l = joined[joined.length - 1];
    if (l && l.axis === r.axis && l.at === r.at && l.dir === r.dir && l.y0 === r.y0 && l.y1 === r.y1 && l.nb === r.nb && l.kind === r.kind && Math.abs(l.s1 - r.s0) < 1e-6) l.s1 = r.s1;
    else joined.push({ ...r });
  }
  let seed = 1;
  for (const r of joined) {
    // outside on the right: a u-line facing +u runs towards +v, a v-line facing +v runs towards -u
    const [a, b] = r.axis === 'u' ? (r.dir > 0 ? [[r.at, r.s0], [r.at, r.s1]] : [[r.at, r.s1], [r.at, r.s0]]) : (r.dir > 0 ? [[r.s1, r.at], [r.s0, r.at]] : [[r.s0, r.at], [r.s1, r.at]]);
    facade(a, b, r.y0, r.y1, r.kind, r.nb, rng(seed++ * 7919));
  }
}

// ---------------------------------------------------------------- roofs, soffits, columns
m.thin(() => {
  for (const r of ROOFS) m.roof(world(r.poly), r.y, PAR, { top: 'galileoRoof', wall: 'galileoPanel', cap: 'whiteSteel', t: r.y === POD ? 0.4 : 0.8 });
});
for (const o of VOIDS) m.slab(world(o.poly), o.soffit, 'galileoSoffit', { down: true });

// round columns of exposed concrete in the two-storey openings (photos; grid of the plans)
for (const [u, v] of [[19.9, 2.2], [27.2, 2.2], [19.9, 9.6], [27.2, 9.6], [130.8, 1.2], [130.8, 8.6], [130.6, 31.5], [135.9, 31.5], [130.6, 41.2], [135.9, 41.2],
  [166.7, 1.2], [174.2, 1.2], [166.7, 8.6], [174.2, 8.6]]) {
  const [x, z] = W(u, v);
  m.column(x, z, 0.4, FOOT, D2, 'concrete', 12);
}

// a flat canopy in front of the east hall, over the pavement (laser: 10.0-10.1, u 126.5-143.2, out to v 46.1)
m.block(world(rect(126.5, 42.75, 143.2, 46.1)), 9.75, 10.1, { side: 'whiteSteel', top: 'greySteel', bottom: 'galileoSoffit' });

// the congress hall rises 2.3 m above its roof, with rows of rooflights (aerial photo)
m.thin(() => {
  const hall = rect(94.5, 19, 123, 40);
  m.wall(world([...hall].reverse()), 22.3, 24.9, 'galileoPanel', { closed: true });
  m.roof(world(hall), 24.6, PAR, { top: 'galileoRoof', wall: 'galileoPanel', cap: 'whiteSteel', t: 0.6 });
  for (const u of [100.5, 108.5, 116.5]) for (const v of [23, 29.5, 36]) { const [x, z] = W(u, v); m.box([x, 24.85, z], [1.6, 0.5, 1.6], 'glassWhite', 8.42); }
});

// plant on the roofs, from the laser points: ventilators in rows, louvred enclosures, light boxes and ducts (aerial photo)
m.thin(() => {
  const plant = (u0, u1, v0, v1, y, h, mat) => { const [x, z] = W((u0 + u1) / 2, (v0 + v1) / 2); m.box([x, y + h / 2, z], [v1 - v0, h, u1 - u0], mat, 8.42); };
  const T = TALL;
  for (const [u0, u1, v0, v1, h, mat] of [[1, 14, 3.9, 6.3, 1.6, 'whiteSteel'], [17, 33, 3.9, 6.3, 1.6, 'whiteSteel'], [25, 33.3, 8.5, 14.5, 3.3, 'louvre'], [17, 24, 9, 12.5, 2, 'whiteSteel'],
    [9, 12, 15, 23, 1.8, 'whiteSteel'], [42.5, 48.5, 3.5, 39, 2.2, 'whiteSteel'], [49, 51.5, 13, 27, 3.4, 'louvre'], [52, 55, 30, 37, 2.2, 'whiteSteel'], [57, 69, 35, 39, 2, 'whiteSteel'],
    [84, 92, 15.5, 35, 3.5, 'louvre'], [93, 100, 3, 11.5, 2.5, 'whiteSteel'], [101.5, 110, 7.5, 11.5, 3.3, 'louvre'], [144, 152.5, 35, 38.5, 2.2, 'whiteSteel'], [147, 155, 10.5, 25, 1.2, 'whiteSteel'],
    [186.5, 189.5, 12, 26, 1.2, 'whiteSteel']]) plant(u0, u1, v0, v1, T, h, mat);
});

// ---------------------------------------------------------------- stairs into the basement
const box3 = (u0, u1, v0, v1) => { const w = world(rect(u0, v0, u1, v1)), xs = w.map(p => p[0]), zs = w.map(p => p[1]); return [[Math.min(...xs), Math.min(...zs)], [Math.max(...xs), Math.min(...zs)], [Math.max(...xs), Math.max(...zs)], [Math.min(...xs), Math.max(...zs)]]; };
/** Steps down along u (dir +1: going down northwards) or v, between a0 and a1 across, from y0 at s0 to y1 at s1. */
function flight(axis, s0, s1, a0, a1, y0, y1, mat = 'concrete') {
  const n = Math.max(1, Math.round((y0 - y1) / 0.165)), rise = (y0 - y1) / n, run = (s1 - s0) / n, d = Math.sign(run);
  const pt = (s, y, a) => axis === 'u' ? P3(s, y, a) : P3(a, y, s), dirW = (() => { const p = axis === 'u' ? W(d, 0) : W(0, d), q = W(0, 0); return [p[0] - q[0], 0, p[1] - q[1]]; })();
  for (let i = 0; i < n; i++) {
    const sa = s0 + i * run, sb = sa + run, y = y0 - (i + 1) * rise;
    quad([pt(sa, y + rise, a0), pt(sa, y + rise, a1), pt(sa, y, a1), pt(sa, y, a0)], mat, [[a0, y + rise], [a1, y + rise], [a1, y], [a0, y]], dirW);   // riser faces down the flight
    quad([pt(sa, y, a0), pt(sb, y, a0), pt(sb, y, a1), pt(sa, y, a1)], 'plate', [[sa, a0], [sb, a0], [sb, a1], [sa, a1]], [0, 1, 0]);
  }
  // the solid under the steps, seen from the side
  for (const a of [a0, a1]) for (let i = 0; i < n; i++) {
    const sa = s0 + i * run, sb = sa + run, y = y0 - (i + 1) * rise, sideN = (() => { const p = axis === 'u' ? W(0, a === a0 ? -1 : 1) : W(a === a0 ? -1 : 1, 0), q = W(0, 0); return [p[0] - q[0], 0, p[1] - q[1]]; })();
    quad([pt(sa, y1 - 0.05, a), pt(sb, y1 - 0.05, a), pt(sb, y, a), pt(sa, y, a)], mat, [[sa, y1], [sb, y1], [sb, y], [sa, y]], sideN);
  }
}
/** Glass railing on posts along a path in (u, v), at ground height y. */
function rail(path, y, h = 1.05) {
  for (let i = 0; i + 1 < path.length; i++) {
    const [a, b] = [P3(path[i][0], y, path[i][1]), P3(path[i + 1][0], y, path[i + 1][1])];
    m.beam([a[0], y + h, a[2]], [b[0], y + h, b[2]], 0.06, 0.05, 'greySteel');
    const q = [a, b, [b[0], y + h - 0.08, b[2]], [a[0], y + h - 0.08, a[2]]], uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
    m.face(q, 'railGlass', uv); m.face(q.slice().reverse(), 'railGlass', uv.slice().reverse());
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]), K = Math.max(1, Math.round(L / 1.5));
    m.thin(() => { for (let k = 0; k <= K; k++) { const x = a[0] + (b[0] - a[0]) * k / K, z = a[2] + (b[2] - a[2]) * k / K; m.beam([x, y - 0.05, z], [x, y + h, z], 0.05, 0.05, 'greySteel', { ends: false }); } });
  }
}
/**
 * A pit open to the sky, rectangular in (u, v). The bake cuts the ground over its bounding box along the world axes and
 * levels the ground round it, so the rest of that box is closed again with paving at `fill`.
 */
function pit(u0, u1, v0, v1, floor, fill, routes) {
  m.holes.push({ poly: world(rect(u0, v0, u1, v1)), floor, routes });
  m.slab(box3(u0, u1, v0, v1), fill, 'plate', { holes: [world(rect(u0, v0, u1, v1))] });
  m.slab(world(rect(u0, v0, u1, v1)), floor, 'plate');
  // inner faces, facing into the pit: south, east, north, west
  const sides = [[[u0, v1], [u0, v0]], [[u1, v1], [u0, v1]], [[u1, v0], [u1, v1]], [[u0, v0], [u1, v0]]];
  for (const [a, b] of sides) { const f = line(b, a); f.rect(0, f.L, floor - 0.1, fill + 0.02, 'concrete', [0, f.L], [floor, fill]); }
}

// courtyard 4: a sunken light well with a stair, railings round it with a gap at the top of the stair
{
  const u0 = 132.7, u1 = 140.5, v0 = 18.3, v1 = 22.4, floor = 0.6;
  pit(u0, u1, v0, v1, floor, G, [route('courtyard 4 stair', [u0 - 3, 19.1], [u0 + 0.3, 19.1], [140.0, 19.1])]);
  flight('u', u0, u0 + 7.0, v0, v0 + 1.6, G, floor);
  rail([[u0, v0 + 1.6], [u0, v1], [u1, v1], [u1, v0], [u0 + 1.6, v0]], G);
  const L = line([u1, v1], [u1, v0]);
  L.rect(1.2, 3.4, floor, floor + 2.35, 'glassDoor', [0, 2.2], [0, 2.35], 0.02);
}
// courtyard 5: two escalators and a stair down to the basement entrance (OpenStreetMap: escalators up from u 165.1 to 172.1)
{
  const u0 = 164.2, u1 = 172.1, v0 = 18.7, v1 = 23.2, floor = 0.9;
  pit(u0, u1, v0, v1, floor, G, [['stair', 19.4], ['escalator 1', 20.65], ['escalator 2', 21.75]].map(([n, v]) => route(`courtyard 5 ${n}`, [u1 + 3, v], [u1 - 0.3, v], [u0 + 0.6, v])));
  flight('u', u1, u0 + 1.0, v0, v0 + 1.4, G, floor);
  for (const [a, b] of [[20.1, 21.2], [21.2, 22.3]]) flight('u', u1, u0 + 0.9, a, b, G, floor, 'darkSteel');
  m.thin(() => { for (const a of [20.1, 21.2, 22.3]) { const p = P3(u1 + 0.3, G + 0.95, a), q = P3(u0 + 0.9, floor + 0.95, a); m.beam(p, q, 0.12, 0.9, 'railGlass'); } });
  rail([[u1, v0], [u0, v0], [u0, v1], [u1, v1], [u1, 22.3]], G);
  const L = line([u0, v0], [u0, v1]);
  L.rect(0.3, 4.7, floor, floor + 2.35, 'glassDoor', [0, 4.4], [0, 2.35], 0.02);
}

// ---------------------------------------------------------------- the sunken court at the north end (laser, photos, OSM)
// 4.3 m deep, floor at 0.6; concrete walls a metre above the ground round it; a stair of five flights down its west side
// between the outer wall and a second wall; raised beds; the basement storey of the north bar glazed behind it.
{
  const u0 = LEN, u1 = 222.6, v0 = -0.15, v1 = 21.3, floor = 0.6, fill = 4.85, top = 5.9;
  m.holes.push({ poly: world(rect(u0, v0, u1, v1)), floor, routes: [route('north court stair', [u1 + 3, 1.5], [u1 - 0.3, 1.5], [203, 1.5])] });
  m.slab(box3(u0, u1, v0, v1), fill, 'plate', { holes: [world(rect(u0, v0, u1, v1))] });
  m.slab(world(rect(u0, 0.15, u1 - 0.3, v1 - 0.3)), floor, 'plate');
  // walls: west and east 0.3 m thick along the long sides, north across the end, and the wall between stair and court
  const wall = (a0, a1, b0, b1, y0, y1) => m.block(world(rect(a0, b0, a1, b1)), y0, y1, { side: 'concrete', top: 'concrete' });
  wall(u0, u1, v0, 0.15, floor - 0.1, top);
  wall(u0, u1, v1 - 0.3, v1, floor - 0.1, top);
  wall(u1 - 0.3, u1, 3.4, v1 - 0.3, floor - 0.1, top);
  wall(203.5, u1, 2.9, 3.4, floor - 0.1, top);
  // the stair: flights and landings from the top at the north end (4.88) down to the court
  const S = [[u1, 220.4, 4.88, 3.91], [218.4, 216.5, 3.91, 3.11], [214.5, 212.8, 3.11, 2.29], [211.0, 209.2, 2.29, 1.48], [207.0, 205.0, 1.48, floor]];
  let prev = u1;
  for (const [a, b, ya, yb] of S) {
    if (prev > a + 0.01) m.block(world(rect(a, 0.15, prev, 2.9)), floor - 0.1, ya, { side: 'concrete', top: 'plate' });
    flight('u', a, b, 0.15, 2.9, ya, yb);
    prev = b;
  }
  m.thin(() => { const a = P3(222.3, 4.88 + 0.9, 2.75), b = P3(205, floor + 0.9, 2.75); m.tube(a, b, 0.025, 'greySteel', 6); });
  // raised beds with low concrete edges
  for (const [a0, a1, b0, b1] of [[205, 222.3, 3.4, 8.5], [216.5, 222.3, 8.5, 21.0], [205, 216.5, 19.4, 21.0]]) m.block(world(rect(a0, b0, a1, b1)), floor - 0.1, 1.05, { side: 'concrete', top: 'lawn' });
  // the basement storey of the north bar: glass with two doors, in front of the wall above ground
  const B = line([u0, 0.15], [u0, v1 - 0.3]);
  B.rect(0, B.L, floor - 0.1, G + 0.05, 'galileoCurtain', [0, Math.round(B.L / 1.5) * 1.5], [floor - 0.1 - G + 4.55, 4.55 + 0.05], 0.06);
  for (const s of [1.15, 16.05]) B.rect(s - 1.1, s + 1.1, floor, floor + 2.35, 'glassDoor', [0, 2.2], [0, 2.35], 0.08);
}

m.foot.push(...[rect(0, 0, 15.75, 21.1), rect(0, 26.75, 15.75, WID), rect(15.75, 26.75, 23.7, WID),
  [[31.25, 0], [63.75, 0], [63.75, 32.7], [49.6, 32.7], [49.6, WID], [31.25, WID]],
  [[73.7, 4.5], [126.5, 4.5], [126.5, WID], [73.3, WID], [73.3, 32.7], [72, 32.7], [72, 15.75], [73.7, 15.75]],
  rect(63.75, 0.3, 73.7, 15.75), rect(135.5, 0, 159.5, 15.75), rect(143.5, 26.75, LEN, WID), rect(182.25, 0, LEN, 21.3)].map(world));
for (const p of [...VOIDS.map(o => o.poly), ...COURTS]) m.ground.push({ cls: 'paving', poly: world(p) });
m.ground.push({ cls: 'paving', poly: world(rect(LEN, -3, 225.5, 24.5)) });

export default m;
