// physics.mjs: the Physics Department, modelled by hand. Physics I (1969-72): a low block of four wings
// round three courtyards, its library on columns in front; Physics II, a ring of two storeys under a metal roof, and
// the bridge that links it to Physics I; Physics III (Cukrowicz Nachbaur, 2020-25), a ring of galvanised metal panels
// on a storey of fins. Form, sizes and sources: docs/buildings/physics.md. Heights are world metres (470 m above sea
// level = 0).
import earcut from 'earcut';
import { Model, clockwise, offset } from './kit.mjs';

const DEEP = -1.8;                                     // walls start below the lowest ground around (1.7 m)

/** A model whose slabs measure their texture coordinates from a point near it: 600 m from the world origin they
 *  would not fit the packed coordinates (int16 at 1/64 m). Otherwise Model.slab as it is. */
class Local extends Model {
  constructor(id, o, origin) { super(id, o); this.origin = origin; }
  slab(poly, y, mat, { down = false, holes = [], along = 0 } = {}) {
    const ring = clockwise(poly), all = [...ring], at = [], [ox, oz] = this.origin;
    for (const h of holes) { at.push(all.length); all.push(...clockwise(h).reverse()); }
    const f = typeof y === 'function' ? y : () => y, t = earcut(all.flat(), at.length ? at : undefined), c = Math.cos(along), s = Math.sin(along);
    const V = all.map(([x, z]) => [x, f(x, z), z]), U = all.map(([x, z]) => [(x - ox) * c + (z - oz) * s, -(x - ox) * s + (z - oz) * c]);
    for (let i = 0; i < t.length; i += 3) {
      let [a, b, d] = [t[i], t[i + 1], t[i + 2]];
      const n = cross(sub(V[b], V[a]), sub(V[d], V[a]));
      if ((n[1] < 0) !== down) [b, d] = [d, b];
      this.face([V[a], V[b], V[d]], mat, [U[a], U[b], U[d]]);
    }
  }
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** A face turned so that its front looks along dir. */
function faceTo(m, pts, mat, uvs, dir) {
  const n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])), ok = n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2] >= 0;
  ok ? m.face(pts, mat, uvs) : m.face(pts.slice().reverse(), mat, uvs?.slice().reverse());
}
/** Same blinds on every bake: a small fixed random sequence. */
function rng(seed) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
/** A local frame: u along E, w along N (both unit, map [x, z]); rect(u0, w0, u1, w1) is clockwise on the map. */
function frame(O, E) {
  const L = Math.hypot(...E), e = [E[0] / L, E[1] / L], n = [e[1], -e[0]];
  const P = (u, w) => [O[0] + e[0] * u + n[0] * w, O[1] + e[1] * u + n[1] * w];
  const U = (x, z) => (x - O[0]) * e[0] + (z - O[1]) * e[1];
  const rect = (u0, w0, u1, w1) => [P(u0, w1), P(u1, w1), P(u1, w0), P(u0, w0)];
  return { P, U, rect, e, n, yaw: Math.atan2(e[1], e[0]) * 180 / Math.PI };
}
/** A sloping roof face between an eave edge (a, b) and the points it rises to; seams run up the slope. */
function slope(m, pts, mat) {
  const [a, b] = pts, L = Math.hypot(b[0] - a[0], b[2] - a[2]), dx = (b[0] - a[0]) / L, dz = (b[2] - a[2]) / L;
  const uvs = pts.map(p => [(p[0] - a[0]) * dx + (p[2] - a[2]) * dz, Math.hypot(Math.abs((p[0] - a[0]) * dz - (p[2] - a[2]) * dx), p[1] - a[1])]);
  faceTo(m, pts, mat, uvs, [0, 1, 0]);
}

// ================================================================ Physics I
// u runs east along the long sides (8.1 degrees north of east), w north; origin at the south-west corner. The block is
// 150.8 x 73.8 m: a south and a north wing 12 m deep, four cross wings of 19 m and three courtyards between them.
const F1 = frame([489.9, -438.4], [149.3, 21.2]), { P } = F1, rect = F1.rect;
const m1 = new Local('physics1', { replaces: ['DEBY_LOD2_5323136', 'DEBY_LOD2_5323121'] }, [560, -460]);

// window rows between bands of exposed-aggregate concrete; the window wall sits 0.85 m back. Each band panel of 6.28 m
// has two windows of 1.92 m, a wide and a narrow pier of dark vertical boards; external blinds in light grey.
const D1 = 0.85, MOD = 6.28, WIN = [[0, 1.92], [3.64, 5.56]], R0 = [4.4, 5.9], R1 = [7.0, 9.5], R2 = [10.7, 13.3];
let seed1 = 7;
/**
 * One straight front from a to b ([u, w] in the frame; the outside lies to the left going from a to b on the map).
 * rows: [y0, y1, spans] with spans as [[from, to]] metres along the front (default: all but the corners).
 */
function front1(a, b, rows, { top = 15.1, blinds = 0.5, door = null } = {}) {
  const A = P(...a), B = P(...b), L = Math.hypot(B[0] - A[0], B[1] - A[1]), dx = (B[0] - A[0]) / L, dz = (B[1] - A[1]) / L;
  const at = (s, d) => [A[0] + dx * s - dz * d, A[1] + dz * s + dx * d];          // d metres behind the face
  const openings = [], r = rng(seed1++ * 7919), mod = L / Math.max(1, Math.round(L / MOD)), k = mod / MOD;
  for (const [y0, y1, spans = [[D1, L - D1]]] of rows) for (const [s0, s1] of spans) {
    openings.push({ s0, s1, y0, y1, depth: D1, mat: 'none', side: 'physicsBand' });
    const win = [];
    for (let j = Math.floor(s0 / mod); j * mod < s1; j++) for (const [w0, w1] of WIN) {
      const p0 = Math.max(j * mod + w0 * k, s0 + 0.1) - s0, p1 = Math.min(j * mod + w1 * k, s1 - 0.1) - s0, c = s0 + (p0 + p1) / 2, q = r(), o = { s0: p0, s1: p1, depth: 0.004 };
      if (p1 - p0 < 0.4) continue;
      if (door && y0 === R1[0] && c > door[0] && c < door[1]) win.push({ ...o, y0, y1, mat: 'glassDoor' });
      else if (q < blinds * 0.55) win.push({ ...o, y0, y1, mat: 'physicsBlind' });
      else if (q < blinds) { const ym = y1 - (y1 - y0) * (0.25 + 0.5 * r()); win.push({ ...o, y0, y1: ym, mat: 'physicsGlass' }, { ...o, y0: ym, y1, mat: 'physicsBlind' }); }
      else win.push({ ...o, y0, y1, mat: 'physicsGlass' });
    }
    m1.wall([at(s0, D1), at(s1, D1)], y0, y1, 'physicsBoard', { openings: win });
  }
  m1.wall([A, B], DEEP, top, 'physicsBand', { openings, v0: DEEP });
}
/** The four fronts of a rectangle [u0, w0, u1, w1], outside (out = 1) or facing into a courtyard (out = -1). */
function fronts(r, out, rows, opts = {}) {
  const [u0, w0, u1, w1] = r, c = [[u0, w1], [u1, w1], [u1, w0], [u0, w0]], seq = out > 0 ? c : c.slice().reverse();
  for (let i = 0; i < 4; i++) front1(seq[i], seq[(i + 1) % 4], typeof rows === 'function' ? rows(i) : rows, opts);
}

const OUT = [0, 0, 150.8, 73.8], COURTS = [[19, 12, 44, 62], [63, 12, 88, 62], [107, 12, 131, 62]];
{
  // the outside: the south front has the sunken lawn in front of its west and east parts, the entrance terrace between
  front1([0, 73.8], [150.8, 73.8], [R0, R1, R2], { blinds: 0.35 });                    // north
  front1([150.8, 73.8], [150.8, 0], [R0, R1, R2], { blinds: 0.5 });                     // east
  front1([150.8, 0], [0, 0], [[...R0, [[D1, 50.8], [107.6, 150.8 - D1]]], R1, R2], { blinds: 0.7, door: [98.3, 103.3] });   // south
  front1([0, 0], [0, 73.8], [R0, R1, R2], { blinds: 0.55 });                            // west
  fronts(COURTS[0], -1, [R1, R2]);
  fronts(COURTS[1], -1, [R1, R2]);
  fronts(COURTS[2], -1, [R0, R1, R2]);

  // the roof at 14.5 behind a coping 0.9 m deep; three light wells in the third cross wing
  const outer = rect(...OUT), inner = offset(outer, -0.9, true);
  const wells = [[94.5, 54, 100, 58], [94.5, 28.5, 100, 33], [94.5, 16, 100, 20]];
  const courtCaps = COURTS.map(([u0, w0, u1, w1]) => rect(u0 - 0.9, w0 - 0.9, u1 + 0.9, w1 + 0.9));
  const wellCaps = wells.map(([u0, w0, u1, w1]) => rect(u0 - 0.3, w0 - 0.3, u1 + 0.3, w1 + 0.3));
  m1.slab(inner, 14.5, 'physicsRoof', { holes: [...courtCaps, ...wellCaps] });
  m1.slab(outer, 15.1, 'physicsBand', { holes: [inner] });
  m1.wall(inner, 14.5, 15.1, 'physicsBand', { closed: true, back: true });
  COURTS.forEach((c, i) => {
    m1.slab(courtCaps[i], 15.1, 'physicsBand', { holes: [rect(...c)] });
    m1.wall(courtCaps[i], 14.5, 15.1, 'physicsBand', { closed: true });
  });
  wells.forEach((w, i) => {
    const r = rect(...w), into = r.slice().reverse(), sides = [w[2] - w[0], w[3] - w[1]];
    for (let k = 0; k < 4; k++) {
      const a = into[k], b = into[(k + 1) % 4], L = sides[k % 2 ? 0 : 1];
      m1.wall([a, b], 10.7, 15, 'physicsBand', { openings: [{ s0: 0.6, s1: L - 0.6, y0: 11, y1: 13.3, depth: 0.12, mat: 'physicsGlass' }] });
    }
    m1.slab(r, 10.7, 'gravel');
    m1.wall(wellCaps[i], 14.5, 15, 'whiteSteel', { closed: true });
    m1.slab(wellCaps[i], 15, 'whiteSteel', { holes: [r] });
  });

  // skylight strips along three of the cross wings, rising to the east
  for (const [u0, u1] of [[10, 14.5], [50.5, 55.3], [141, 145.4]]) {
    const r = rect(u0, 12.4, u1, 61.4), y = (x, z) => 15.35 + (F1.U(x, z) - u0) / (u1 - u0) * 0.65;
    m1.wall(r, 14.5, y, 'whiteSteel', { closed: true });
    m1.slab(r, y, 'physicsSky', { along: F1.yaw * Math.PI / 180 });
  }

  // upstands over the joints: light lines that cut the roof into fields
  m1.thin(() => {
    const bar = (u0, w0, u1, w1) => { const [ax, az] = P(u0, w0), [bx, bz] = P(u1, w1); m1.beam([ax, 14.75, az], [bx, 14.75, bz], 0.4, 0.5, 'whiteSteel', { ends: false }); };
    for (const u of [19, 31, 44, 63, 75, 88, 107, 119, 131]) { bar(u, 0.9, u, 11.1); bar(u, 62.9, u, 72.9); }
    const wings = [[0.9, 18.1, [10, 14.5]], [44.9, 62.1, [50.5, 55.3]], [88.9, 106.1, null], [131.9, 149.9, [141, 145.4]]];
    for (const [a, b, sky] of wings) for (const w of [12, 37, 62]) {
      if (sky) { bar(a, w, sky[0] - 0.1, w); bar(sky[1] + 0.1, w, b, w); } else bar(a, w, b, w);
    }
    for (const [u, w] of [[25, 6], [70, 6.5], [113, 5.5], [56, 68], [99, 67], [140, 68.5], [6, 45], [146, 25]]) { const [x, z] = P(u, w); m1.box([x, 15.05, z], [1.6, 1.1, 1.2], 'greySteel', F1.yaw); }
  });

  // first courtyard: a hall of one storey fills its northern half
  {
    const h = [19, 30.3, 44, 56.2];
    front1([h[0], h[3]], [h[2], h[3]], [R1], { top: 11 });
    front1([h[2], h[1]], [h[0], h[1]], [R1], { top: 11 });
    m1.roof(rect(...h), 10.6, 0.4, { top: 'physicsRoof', wall: 'physicsBand', cap: 'physicsBand', t: 0.4 });
    m1.foot.push(rect(...h));
  }

  // second courtyard: two lecture halls under tent roofs of metal sheet that come down to the courtyard
  const tent = (outline, eave, r0, r1) => {
    const rd = sub(r1, r0), rl = rd[0] * rd[0] + rd[2] * rd[2];
    const on = ([x, z]) => { const t = Math.max(0, Math.min(1, ((x - r0[0]) * rd[0] + (z - r0[2]) * rd[2]) / rl)); return { t, p: [r0[0] + rd[0] * t, r0[1] + rd[1] * t, r0[2] + rd[2] * t] }; };
    const ring = clockwise(outline), pts = ring.map(p => ({ e: [p[0], eave(p), p[1]], r: on(p) }));
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if (Math.abs(a.r.t - b.r.t) < 1e-3) slope(m1, [a.e, b.e, a.r.p], 'physicsHall');
      else slope(m1, [a.e, b.e, b.r.p, a.r.p], 'physicsHall');
    }
    m1.foot.push(ring);
  };
  const big = [[558.7, -469.0], [559.7, -482.5], [568.5, -484.0], [576.3, -481.8], [578.0, -477.0], [575.0, -472.0], [570.5, -469.0]];
  tent(big, ([x]) => (x < 560 ? 8.3 : 6.3), [559.6, 9.2, -477], [573.5, 13.1, -477.3]);
  const small = [[558.7, -469.0], [570.5, -469.0], [571.7, -464.0], [569.0, -460.3], [564.5, -459.3], [561.0, -460.5], [558.0, -463.5]];
  tent(small, ([x, z]) => (x < 559 && z > -466 ? 7.6 : x < 559 ? 7.2 : 6.3), [560, 8.6, -464], [568.2, 12.2, -463.6]);

  // footprints: wings only, so the courtyards keep their gardens and trees
  for (const r of [[0, 0, 150.8, 12], [0, 62, 150.8, 73.8], [0, 12, 19, 62], [44, 12, 63, 62], [88, 12, 107, 62], [131, 12, 150.8, 62]]) m1.foot.push(rect(...r));
}

// ---------------------------------------------------------------- the entrance terrace on the south side
{
  // the terrace (the ground at 6.5) between the sunken lawn and a planter of board-marked concrete; four steps up
  m1.block(rect(43.4, -11.4, 44, -0.02), DEEP, 7.25, { side: 'physicsPlanter', top: 'darkConcrete' });
  m1.block(rect(54.5, -12.5, 63.2, -11.2), DEEP, 7.3, { side: 'physicsPlanter', top: 'sedum' });
  m1.block(rect(60.2, -11.2, 63.2, -3.5), DEEP, 7.1, { side: 'physicsPlanter', top: 'sedum' });
  for (let i = 0; i < 4; i++) m1.block(rect(44, -12.2 + 0.45 * i, 54.5, -11.75 + 0.45 * i), 4.5, 5.97 + 0.15 * i, { side: 'concrete', top: 'concrete' });
  // the name board on the band above the doors
  const [x, z] = P(50.2, -0.05);
  m1.thin(() => m1.box([x, 10.1, z], [2.3, 0.85, 0.06], 'white', F1.yaw));
}

// ---------------------------------------------------------------- the library: a box on a thick slab on round columns
{
  const box = [87.5, -31.5, 107, -12], slabR = rect(86.5, -32.5, 108, -11), under = offset(slabR, -0.5, true);
  m1.slab(slabR, 10.7, 'physicsBand');
  m1.wall(slabR, 10.1, 10.7, 'physicsBand', { closed: true });
  m1.wall(under, 9.6, 10.1, 'physicsBand', { closed: true, lean: 1 });
  m1.slab(under, 9.6, 'physicsBand', { down: true });
  // six bays a side: louvres in front of the lower part of the windows, dark panels above
  const c = rect(...box);
  for (let k = 0; k < 4; k++) {
    const a = c[k], b = c[(k + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), w = L / 6, open = [];
    for (let i = 0; i < 6; i++) {
      if (k === 0 && i >= 2 && i <= 3) continue;                       // where the neck joins the north side
      const o = { s0: i * w + 0.18, s1: (i + 1) * w - 0.18, depth: 0.16, side: 'physicsLib' };
      open.push({ ...o, y0: 10.9, y1: 12.5, mat: 'physicsLouvre' }, { ...o, y0: 12.5, y1: 14.5, mat: 'physicsGlass' });
    }
    m1.wall([a, b], 10.7, 18, 'physicsLib', { openings: open, v0: 10.7 });
  }
  m1.roof(c, 17.3, 0.7, { top: 'gravel', wall: 'physicsLib', cap: 'greySteel', t: 0.4 });
  m1.thin(() => {
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const [x, z] = P(90 + i * 3.6, -14.5 - j * 3.6); m1.box([x, 17.55, z], [0.9, 0.5, 0.9], 'whitePanel', F1.yaw); }
    for (const u of [95.7, 99.2]) { const [x, z] = P(u, -20); m1.box([x, 18.2, z], [1.5, 1.8, 2.2], 'greySteel', F1.yaw); }
  });
  // columns and a small glazed stair hall under the slab; the rest stays open to walk through
  for (const u of [91, 97.25, 103.5]) for (const w of [-15.5, -21.75, -28]) if (u !== 97.25 || w !== -21.75) { const [x, z] = P(u, w); m1.column(x, z, 0.55, 3, 9.65, 'physicsBand', 16); }
  m1.wall(rect(95.25, -23.75, 99.25, -19.75), 3, 9.65, 'glassTall', { closed: true, openings: [{ s0: 1.2, s1: 2.8, y0: 5.4, y1: 7.8, depth: 0.05, mat: 'glassDoor' }] });
  m1.foot.push(slabR);

  // the neck to the main block, one storey above the passage
  const neck = rect(94, -12, 100.5, -0.02);
  const win = L => [{ s0: 0.4, s1: L - 0.4, y0: 10.9, y1: 13.1, depth: 0.12, mat: 'glassWhite' }];
  m1.wall([neck[3], neck[0]], 9.9, 13.9, 'physicsBand', { openings: win(12) });
  m1.wall([neck[1], neck[2]], 9.9, 13.9, 'physicsBand', { openings: win(12) });
  m1.slab(neck, 9.9, 'physicsBand', { down: true });
  m1.slab(neck, 13.9, 'physicsBand');
}

// ================================================================ Physics II and the bridge
const m2 = new Local('physics2', { replaces: ['DEBY_LOD2_5323119', 'DEBY_LOD2_41731131', 'DEBY_LOD2_41731133', 'DEBY_LOD2_41731385'] }, [550, -540]);
{
  const ring = clockwise([[531.3, -574.3], [545.9, -572.3], [545.4, -568.5], [552.1, -567.5], [557.5, -571.4], [563.2, -570.5], [564.1, -569.7],
    [574.4, -568.2], [568.3, -525.1], [553.6, -527.2], [554.2, -531], [547.5, -532], [546.9, -528.2], [525.2, -531.3]]);
  const court = [[543.9, -557.7], [557.7, -555.7], [555.7, -541.9], [541.9, -543.8]];       // clockwise: NW, NE, SE, SW
  const outer = [[531.3, -574.3], [574.4, -568.2], [568.3, -525.1], [525.2, -531.3]];
  const EAVE = 11.2, RIDGE = 12.8, ROWS = [[4.5, 6.3], [8.2, 10]];
  /** Windows 1.5 m wide at a pitch of 3 m on both floors, centred on each front. */
  const windows = L => { const n = Math.floor((L - 1.2) / 3), s = (L - n * 3) / 2, out = []; for (let i = 0; i < n; i++) for (const [y0, y1] of ROWS) out.push({ s0: s + i * 3 + 0.75, s1: s + i * 3 + 2.25, y0, y1, depth: 0.2, mat: 'glassDark' }); return out; };
  const doorway = (L, top) => [{ s0: 0.3, s1: L - 0.3, y0: 3.4, y1: 7.1, depth: 0.12, mat: 'glassDoor' }, ...top];
  const key = (a, b) => `${a[0]},${a[1]}>${b[0]},${b[1]}`;
  const special = {
    [key([545.4, -568.5], [552.1, -567.5])]: L => doorway(L, [{ s0: 0.3, s1: 2.9, y0: 7.6, y1: 10.7, depth: 0.04, mat: 'physics2Red' }, { s0: 2.9, s1: L - 0.3, y0: 7.6, y1: 10.7, depth: 0.12, mat: 'glassTall' }]),
    [key([552.1, -567.5], [557.5, -571.4])]: L => doorway(L, [{ s0: 0.3, s1: L - 0.3, y0: 7.6, y1: 10.7, depth: 0.12, mat: 'glassTall' }]),
    [key([554.2, -531], [547.5, -532])]: L => doorway(L, [{ s0: 0.3, s1: L - 0.3, y0: 7.6, y1: 10.7, depth: 0.12, mat: 'glassTall' }]),
  };
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    m2.wall([a, b], 0, 11.05, 'plaster', { openings: special[key(a, b)]?.(L) ?? (L > 4 ? windows(L) : []) });
  }
  const inward = court.slice().reverse();
  for (let i = 0; i < 4; i++) {
    const a = inward[i], b = inward[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    m2.wall([a, b], 0, 11.05, 'plaster', { openings: i === 0 ? [{ s0: 0.6, s1: L - 0.6, y0: 3.5, y1: 10.3, depth: 0.15, mat: 'glassTall' }] : windows(L) });
  }
  // the ring roof: hipped all round, standing seams, eaves 0.4 m out
  const eo = offset(outer, 0.4, true), ei = offset(court, -0.4, true), ridge = eo.map((p, i) => [(p[0] + ei[i][0]) / 2, (p[1] + ei[i][1]) / 2]);
  const Y = (p, y) => [p[0], y, p[1]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    slope(m2, [Y(eo[i], EAVE), Y(eo[j], EAVE), Y(ridge[j], RIDGE), Y(ridge[i], RIDGE)], 'physics2Roof');
    slope(m2, [Y(ei[j], EAVE), Y(ei[i], EAVE), Y(ridge[i], RIDGE), Y(ridge[j], RIDGE)], 'physics2Roof');
  }
  m2.wall(eo, EAVE - 0.25, EAVE, 'whiteSteel', { closed: true });
  m2.wall(ei.slice().reverse(), EAVE - 0.25, EAVE, 'whiteSteel', { closed: true });
  m2.slab(eo, EAVE - 0.25, 'whiteSteel', { down: true, holes: [ring] });
  m2.slab(court, EAVE - 0.25, 'whiteSteel', { down: true, holes: [ei] });
  // the north entrance: two storeys deep under the roof, a gallery across at the upper floor
  const gallery = [[545.9, -572.3], [545.4, -568.5], [552.1, -567.5], [557.5, -571.4]];
  m2.slab(gallery, 7.5, 'plaster');
  m2.slab(gallery, 7.2, 'plaster', { down: true });
  m2.wall([[557.5, -571.4], [545.9, -572.3]], 7.2, 7.5, 'plaster');
  for (const [x, z] of [[548.6, -572.05], [554.6, -571.6]]) m2.column(x, z, 0.18, 3, 7.2, 'white', 12);
  // the roof lights on the west wing
  m2.thin(() => { for (const z of [-546, -538]) m2.box([529.6, 12.1, z], [1.2, 0.5, 1.6], 'greySteel', 8); });
  m2.foot.push(
    [[531.3, -574.3], [545.9, -572.3], [545.4, -568.5], [552.1, -567.5], [557.5, -571.4], [563.2, -570.5], [564.1, -569.7], [574.4, -568.2], court[1], court[0]],
    [[574.4, -568.2], [568.3, -525.1], court[2], court[1]],
    [[568.3, -525.1], [553.6, -527.2], [554.2, -531], [547.5, -532], [546.9, -528.2], [525.2, -531.3], court[3], court[2]],
    [[525.2, -531.3], [531.3, -574.3], court[0], court[3]]);

  // the bridge from the first floor of Physics I into the south entrance of Physics II, open underneath
  const A = [546.9, -504.95], B = [550.88, -531.56], L = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], hw = 1.6;
  const side = (s, k) => [A[0] + d[0] * s + d[1] * hw * k, A[1] + d[1] * s - d[0] * hw * k];
  const deck = [side(0, -1), side(0, 1), side(L, 1), side(L, -1)];
  const band = n => [{ s0: 0.3, s1: n - 0.3, y0: 7.9, y1: 9.5, depth: 0.1, mat: 'ribbon' }];
  m2.wall([side(0, 1), side(L, 1)], 6.8, 10, 'whitePanel', { openings: band(L) });
  m2.wall([side(L, -1), side(0, -1)], 6.8, 10, 'whitePanel', { openings: band(L) });
  m2.slab(deck, 6.8, 'whitePanel', { down: true });
  m2.slab(deck, 10, 'greySteel');
}

// ================================================================ Physics III
// A ring 64.2 x 55.8 m round a courtyard; u east along the south front, w north from the south-west corner. A storey of
// galvanised fins in front of dark glass, above it galvanised panels (2.57 x 1.375 m) in three bands with two
// narrow window strips between them; plant rooms of ribbed sheet on the roof beside the courtyard.
const F3 = frame([588.2, -514.9], [63.5, 9.0]);
const m3 = new Local('physics3', { replaces: ['DEBY_LOD2_108698299'] }, [625, -538]);
{
  const { P: Q, rect: rect3 } = F3, OUT3 = [0, 0, 64.15, 55.75], CT = [18.6, 18.6, 45.6, 37.2];
  const outer = rect3(...OUT3), court = rect3(...CT);
  const FIN = 5.9, TOP = 18.6, ZONES = [[FIN, 8.65], [9.5, 13.625], [14.475, TOP]], STRIPS = [[8.65, 9.5], [13.625, 14.475]];
  /** One front: fins (outside) or dark panels (courtyard), the strips, the panel bands; door: [from, to] metres along it. */
  const front3 = (A, B, { court: inner = false, door = null } = {}) => {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]), mat = inner ? 'physics3Dark' : 'physics3Panel', ins = 0.3;
    const glass = door ? [{ s0: ins, s1: door[0] }, { s0: door[1], s1: L - ins }] : [{ s0: ins, s1: L - ins }];
    const g0 = inner ? 3.3 : 1.2, gd = inner ? 0.25 : 0.45;
    m3.wall([A, B], DEEP, FIN, mat, { v0: FIN, openings: [...glass.map(o => ({ ...o, y0: g0, y1: FIN, depth: gd, mat: 'physics3Glass', side: 'physics3Frame' })),
      ...(door ? [{ s0: door[0], s1: door[1], y0: 3.2, y1: FIN, depth: 1.6, mat: 'glassDoor', side: 'physics3Frame' }] : [])] });
    for (const [y0, y1] of ZONES) m3.wall([A, B], y0, y1, mat, { v0: y0 });
    for (const [y0, y1] of STRIPS) m3.wall([A, B], y0, y1, mat, { openings: [{ s0: ins, s1: L - ins, y0, y1, depth: 0.3, mat: 'physics3Win', side: 'physics3Frame' }] });
    if (inner) return;
    // fins: 0.12 m wide, 0.42 m deep, six to a panel
    const dx = (B[0] - A[0]) / L, dz = (B[1] - A[1]) / L, nrm = [dz, 0, -dx], at = (s, d, y) => [A[0] + dx * s - dz * d, y, A[1] + dz * s + dx * d];
    m3.thin(() => {
      for (let s = ins + 0.214; s < L - ins; s += 2.57 / 6) {
        if (door && s > door[0] - 0.2 && s < door[1] + 0.2) continue;
        const a = s - 0.06, b = s + 0.06, y0 = g0, y1 = FIN, h = y1 - y0;
        faceTo(m3, [at(a, 0, y0), at(b, 0, y0), at(b, 0, y1), at(a, 0, y1)], 'physics3Fin', [[0, 0], [0.12, 0], [0.12, h], [0, h]], nrm);
        faceTo(m3, [at(a, 0, y0), at(a, 0.42, y0), at(a, 0.42, y1), at(a, 0, y1)], 'physics3Fin', [[0, 0], [0.42, 0], [0.42, h], [0, h]], [-dx, 0, -dz]);
        faceTo(m3, [at(b, 0, y0), at(b, 0.42, y0), at(b, 0.42, y1), at(b, 0, y1)], 'physics3Fin', [[0, 0], [0.42, 0], [0.42, h], [0, h]], [dx, 0, dz]);
      }
    });
  };
  for (let i = 0; i < 4; i++) front3(outer[i], outer[(i + 1) % 4], { door: i === 3 ? [9.2, 11.8] : null });     // i = 3: the west front, entrance
  const inward = court.slice().reverse();
  for (let i = 0; i < 4; i++) front3(inward[i], inward[(i + 1) % 4], { court: true });

  // the roof: extensive green behind a parapet, the courtyard edged the same way
  const inner = offset(outer, -0.35, true), courtCap = offset(court, 0.35, true);
  m3.slab(inner, 17.3, 'physics3Roof', { holes: [courtCap] });
  m3.slab(outer, TOP, 'greySteel', { holes: [inner] });
  m3.wall(inner, 17.3, TOP, 'physics3Panel', { closed: true, back: true });
  m3.slab(courtCap, TOP, 'greySteel', { holes: [court] });
  m3.wall(courtCap, 17.3, TOP, 'physics3Panel', { closed: true });
  // plant rooms of ribbed sheet with green roofs beside the courtyard, one more box in the south-east
  for (const r of [[10, 6, 18.1, 45], [46.1, 11, 54, 45]]) m3.block(rect3(...r), 17.3, 20.9, { side: 'physics3Rib', top: 'sedum' });
  m3.block(rect3(52.5, 7.5, 58, 12.5), 17.3, 19.4, { side: 'greySteel', top: 'greySteel' });
  m3.thin(() => {
    for (const [u, w] of [[5, 48], [15, 49], [25, 49], [35, 49], [45, 49], [58, 49], [5, 5], [25, 6], [35, 6], [45, 6], [5, 20], [5, 30], [5, 40], [59, 20], [59, 30], [59, 40]]) {
      const [x, z] = Q(u, w); m3.box([x, 17.6, z], [1.4, 0.6, 1.4], 'whitePanel', F3.yaw);
    }
    // the courtyard: grilles 0.9 m deep along every front, as the laser shows them at every 2 m of height
    for (const y of [5.8, 7.8, 9.8, 11.9, 13.8, 15.8]) {
      const r = offset(court, -0.9, true);
      for (let i = 0; i < 4; i++) {
        const a = court[i], b = court[(i + 1) % 4], c = r[(i + 1) % 4], d = r[i], q = [[a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [d[0], y, d[1]]];
        faceTo(m3, q, 'physics3Fin', null, [0, 1, 0]);
        faceTo(m3, q.map(p => [p[0], p[1] - 0.06, p[2]]), 'physics3Fin', null, [0, -1, 0]);
      }
      m3.wall(r.slice().reverse(), y - 0.06, y, 'physics3Fin', { closed: true });
    }
  });
  m3.foot.push(...[0, 1, 2, 3].map(i => [outer[i], outer[(i + 1) % 4], court[(i + 1) % 4], court[i]]));
}

export { m1 as physics1, m2 as physics2, m3 as physics3 };
