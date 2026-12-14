// u6.mjs: the three entrances of the U6 station Garching-Forschungszentrum: folded concrete roofs with a lawn on top
// that rise out of the ground, high enough at one end to walk under. Shapes from the laser points; the stairs go down
// to a closed grille. See docs/buildings/u6.md.
import { Model } from './kit.mjs';

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** The point `inset` metres in from A towards B (both [x, z]), `up` metres above y. */
const inward = ([a, ya], [b, yb], inset, up) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = inset / L; return [a[0] + (b[0] - a[0]) * t, ya + (yb - ya) * t + up, a[1] + (b[1] - a[1]) * t]; };

/**
 * One roof. west, east: the outer knife edges as [[x, z], y] at the same four stations: open end, valley, ridge, foot.
 * pit: { x0, x1, top, dir, land }: the stairs start at z = top and run down along dir (+1 south, -1 north); land: how
 * far the landing reaches beyond them.
 */
function shell(id, replaces, west, east, pit, { sign }) {
  const m = new Model(id, { replaces });
  const south = west[0][0][1] < west[3][0][1];             // the open end is in the north
  // a quad given as left to right, then back; turned so that its front faces up (or down)
  const up = (q, mat, uv, dir = 1) => {
    const [a, b, , d] = q, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], ny = u[2] * v[0] - u[0] * v[2];
    ny * dir > 0 ? m.face(q, mat, uv) : m.face(q.slice().reverse(), mat, uv?.slice().reverse());
  };
  const flat = q => q.map(p => [p[0], p[2]]);
  const n = west.length, ring = [];
  for (let k = 0; k < n; k++) {
    const W = west[k], E = east[k], foot = k === n - 1 ? 0.25 : 1;
    ring.push({
      w0: inward(W, E, 0, 0), w1: inward(W, E, 1.35, 1.0 * foot), w2: inward(W, E, 2.2, 0.2 * foot), w3: inward(W, E, 2.2, -0.75),
      e0: inward(E, W, 0, 0), e1: inward(E, W, 1.35, 1.0 * foot), e2: inward(E, W, 2.2, 0.2 * foot), e3: inward(E, W, 2.2, -0.75),
    });
  }
  // the open end has a rim of its own: the lawn starts 2 m in
  const a = ring[0], b = ring[1], L = Math.hypot(b.w0[0] - a.w0[0], b.w0[2] - a.w0[2]), t1 = 1.2 / L, t2 = 2 / L;
  const r1 = { w: mix(a.w1, b.w1, t1), e: mix(a.e1, b.e1, t1) }, r2 = { w: mix(a.w2, b.w2, t2), e: mix(a.e2, b.e2, t2) };
  const A0 = { w: a.w0, e: a.e0 };
  up([A0.w, A0.e, r1.e, r1.w], 'concrete', flat([A0.w, A0.e, r1.e, r1.w]));
  up([r1.w, r1.e, r2.e, r2.w], 'concrete', flat([r1.w, r1.e, r2.e, r2.w]));
  for (let k = 0; k + 1 < n; k++) {
    const p = ring[k], q = ring[k + 1], l0 = k ? p.w2 : r2.w, l1 = k ? p.e2 : r2.e, w1 = k ? p.w1 : r1.w, e1 = k ? p.e1 : r1.e;
    const lawn = [l0, l1, q.e2, q.w2];
    up(lawn, 'lawn', flat(lawn));
    for (const s of [[p.w0, w1, q.w1, q.w0], [w1, l0, q.w2, q.w1], [p.e0, e1, q.e1, q.e0], [e1, l1, q.e2, q.e1]]) up(s, 'concrete', flat(s));
    // underside: up from the knife edge to the thick plate, then flat across
    const uw = k ? p.w3 : mix(a.w3, b.w3, t2), ue = k ? p.e3 : mix(a.e3, b.e3, t2), under = [[p.w0, uw, q.w3, q.w0], [uw, ue, q.e3, q.w3], [ue, p.e0, q.e0, q.e3]];
    if (!k) under.push([p.w0, p.e0, ue, uw]);                       // the same slope across the open end
    for (const s of under) up(s.map(v => [v[0], v[1] - 0.06, v[2]]), 'concrete', flat(s), -1);
  }
  { const e = [a.e0, a.w0, [a.w0[0], a.w0[1] - 0.07, a.w0[2]], [a.e0[0], a.e0[1] - 0.07, a.e0[2]]]; m.face(south ? e : e.reverse(), 'concrete'); }
  // knife edges
  for (let k = 0; k + 1 < n; k++) for (const [s, f] of [['w0', !south], ['e0', south]]) {
    const p = ring[k][s], q = ring[k + 1][s], e = [p, q, [q[0], q[1] - 0.07, q[2]], [p[0], p[1] - 0.07, p[2]]];
    m.face(f ? e.reverse() : e, 'concrete');
  }
  // flat piers
  const deck = (k, t, s) => { const p = mix(ring[k][`${s}3`], ring[k + 1][`${s}3`], t); return [p[0], p[1] - 0.05, p[2]]; };
  // (none where it would stand in the stair pit)
  const ground = 4.2, d = south ? 1 : -1, pz = [pit.top, pit.top + pit.dir * (18 * 0.29 + pit.land)];
  const inPit = (x, z) => x > pit.x0 - 0.8 && x < pit.x1 + 0.8 && z > Math.min(...pz) - 0.8 && z < Math.max(...pz) + 0.8;
  // Three a side, nearly upright (Commons photos of A, B and C): near the open end, its foot a little towards the open end,
  // under the valley, and under the ridge.
  for (const s of ['w', 'e']) for (const [k, t, slant] of [[0, 0.16, -0.4], [1, 0, 0], [1, 0.92, 0.15]]) {
    const top = deck(k, t, s), foot = [top[0], ground, top[2] + slant * d];
    if (inPit(foot[0], foot[2]) || inPit(top[0], top[2])) continue;
    m.beam(foot, top, 0.38, 1.25, 'concrete', { ends: false });
  }
  // railing on top, along the fold above the open side
  m.thin(() => {
    const line = [r2.w, r2.e].map(p => [p[0], p[1], p[2]]), N = 9;
    for (let i = 0; i <= N; i++) { const p = mix(line[0], line[1], i / N); m.tube(p, [p[0], p[1] + 1.05, p[2]], 0.022, 'greySteel', 5); }
    for (const h of [0.35, 0.7, 1.05]) m.tube([line[0][0], line[0][1] + h, line[0][2]], [line[1][0], line[1][1] + h, line[1][2]], 0.02, 'greySteel', 5);
  });

  // stairs, escalators, landing
  const { x0, x1, top, dir, land, glass = 0.98 } = pit, y0 = 5.08, steps = 18, rise = 0.152, tread = 0.29, run = steps * tread, floor = y0 - steps * rise, end = top + dir * (run + land), Z = s => top + dir * s;
  const face = (q, mat, uv) => { dir > 0 ? m.face(q, mat, uv) : m.face(q.slice().reverse(), mat, uv?.slice().reverse()); };
  const flights = [[x0 + 0.25, x1 - 3.1, 'plate'], [x1 - 2.75, x1 - 1.75, 'rubber'], [x1 - 1.35, x1 - 0.35, 'rubber']];
  for (const [a0, a1, mat] of flights) for (let i = 0; i < steps; i++) {
    const y = y0 - i * rise, z = Z(i * tread), z1 = Z((i + 1) * tread), yl = y - rise;
    face([[a1, yl, z], [a0, yl, z], [a0, y, z], [a1, y, z]], mat === 'plate' ? 'concrete' : mat, [[a1, 0], [a0, 0], [a0, rise], [a1, rise]]);
    face([[a0, yl, z], [a1, yl, z], [a1, yl, z1], [a0, yl, z1]].reverse(), mat, [[a0, z], [a1, z], [a1, z1], [a0, z1]].reverse());
  }
  // cheeks between and beside the flights, sloping with them, with black handrails
  const cheek = (a0, a1, h, mat) => {
    const P = (x, s) => [x, (s <= 0 ? y0 : s >= run ? floor : y0 - s / run * (y0 - floor)) + h, Z(s)];
    for (const [s0, s1] of [[0, run], [run, run + 0.6]]) {
      face([P(a0, s0), P(a1, s0), P(a1, s1), P(a0, s1)].reverse(), mat);
      for (const [x, f] of [[a0, 1], [a1, 0]]) { const q = [P(x, s0), P(x, s1), [x, floor - 0.2, Z(s1)], [x, floor - 0.2, Z(s0)]]; face(f ? q : q.slice().reverse(), mat); }
    }
    face([[a0, floor - 0.2, Z(run + 0.6)], [a1, floor - 0.2, Z(run + 0.6)], P(a1, run + 0.6), P(a0, run + 0.6)], mat);
    m.thin(() => { const x = (a0 + a1) / 2, p = P(x, 0), q = P(x, run); m.tube([x, p[1] + 0.06, p[2]], [x, q[1] + 0.06, q[2]], 0.05, 'black', 8); });
  };
  cheek(x0, x0 + 0.25, 0.9, 'concrete'); cheek(x1 - 3.1, x1 - 2.75, 0.95, 'greySteel'); cheek(x1 - 1.75, x1 - 1.35, 0.95, 'greySteel'); cheek(x1 - 0.35, x1, 0.95, 'greySteel');
  // landing, side walls, the closed grille and the dark hall behind it
  const zs = [Math.min(top, end), Math.max(top, end)];
  m.slab([[x0, zs[0]], [x1, zs[0]], [x1, zs[1]], [x0, zs[1]]], floor, 'plate');
  for (const [x, f] of [[x0, 1], [x1, 0]]) { const q = [[x, floor - 0.3, top], [x, floor - 0.3, end], [x, y0 + 0.02, end], [x, y0 + 0.02, top]]; face(f ? q.slice().reverse() : q, 'concrete', (f ? q.slice().reverse() : q).map(p => [p[2], p[1]])); }
  face([[x1, floor, end], [x0, floor, end], [x0, y0 + 0.02, end], [x1, y0 + 0.02, end]], 'darkConcrete', [[x1, 0], [x0, 0], [x0, 2.8], [x1, 2.8]]);
  m.beam([x0, floor + 2.5, end - dir * 0.12], [x1, floor + 2.5, end - dir * 0.12], 0.2, 0.3, 'greySteel');
  m.box([(x0 + x1) / 2, floor + 2.5, end - dir * 0.24], [2.6, 0.26, 0.04], 'blue');
  m.thin(() => { for (let x = x0 + 0.1; x < x1; x += 0.16) m.beam([x, floor, end - dir * 0.12], [x, floor + 2.4, end - dir * 0.12], 0.03, 0.03, 'greySteel', { ends: false }); });
  // round the pit: glass below a steel rail, at B a glass wall taller than a person (pit.glass, its height)
  const guard = [[[x0, top], [x0, end]], [[x0, end], [x1, end]], [[x1, end], [x1, top]]], railTop = glass + 0.07;
  for (const [[ax, az], [bx, bz]] of guard) {
    m.beam([ax, y0 + railTop, az], [bx, y0 + railTop, bz], 0.07, 0.05, 'greySteel');
    const q = [[ax, y0, az], [bx, y0, bz], [bx, y0 + glass, bz], [ax, y0 + glass, az]], uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
    m.face(q, 'railGlass', uv); m.face(q.slice().reverse(), 'railGlass', uv);
    const K = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / (glass > 1.5 ? 1.25 : 1.6)));
    for (let i = 0; i <= K; i++) m.beam([ax + (bx - ax) * i / K, y0 - 0.1, az + (bz - az) * i / K], [ax + (bx - ax) * i / K, y0 + railTop, az + (bz - az) * i / K], 0.05, 0.05, 'greySteel', { ends: false });
  }
  m.holes.push({ poly: [[x0, zs[0]], [x1, zs[0]], [x1, zs[1]], [x0, zs[1]]], floor: floor });

  // light asphalt under the roof, as far as one can walk
  m.ground.push({ cls: 'path', poly: [west[0][0], west[1][0], west[2][0], mix(west[2][0], west[3][0], 0.75), mix(east[2][0], east[3][0], 0.75), east[2][0], east[1][0], east[0][0]] });

  // the blue U on its post, ticket machines, benches, lights under the roof
  if (sign) { const [x, z] = sign; m.column(x, z, 0.06, 4.8, 8.2, 'greySteel', 10); uSign(m, x, 8.7, z); }
  const mid = k => mix(ring[k].w3, ring[k].e3, 0.5);
  for (let i = 0; i < 3; i++) { const t = 0.2 + i * 0.3, p = mix(mid(0), mid(1), t), q = [p[0], p[1] - 0.12, p[2]]; m.thin(() => m.box(q, [7, 0.06, 0.14], 'lit', 11)); }
  return m;
}

/** A blue cube with a white U on all four sides. */
function uSign(m, x, y, z) {
  const s = 1.05;
  m.box([x, y, z], [s, s, s], 'blue', 8);
  m.thin(() => {
    for (let k = 0; k < 4; k++) {
      const a = (8 + k * 90) * Math.PI / 180, ux = Math.cos(a), uz = Math.sin(a), nx = uz, nz = -ux, P = (u, v) => [x + ux * u + nx * (s / 2 + 0.012), y + v, z + uz * u + nz * (s / 2 + 0.012)];
      const quad = (a0, b0, a1, b1) => m.face([P(a1, b0), P(a0, b0), P(a0, b1), P(a1, b1)], 'white');
      quad(-0.32, -0.12, -0.15, 0.36); quad(0.15, -0.12, 0.32, 0.36);
      for (let i = 0; i < 8; i++) { const t0 = Math.PI + i / 8 * Math.PI, t1 = Math.PI + (i + 1) / 8 * Math.PI, o = (r, t) => P(Math.cos(t) * r, -0.12 + Math.sin(t) * r); m.face([o(0.32, t1), o(0.32, t0), o(0.15, t0), o(0.15, t1)], 'white'); }
    }
  });
}

export const shellB = shell('u6-b', ['DEBY_LOD2_5284521', 'DEBY_LOD2_5284523'],
  [[[236.3, -205.4], 12.0], [[236.2, -186.3], 10.25], [[236, -175.2], 12.45], [[236.9, -158.6], 4.95]],
  [[[252.9, -202], 12.05], [[253.1, -182.8], 10.25], [[252.9, -172], 12.45], [[251.6, -155.4], 5.05]],
  { x0: 241, x1: 249, top: -178.5, dir: 1, land: 6, glass: 2.6 }, { sign: [239.2, -208] });
export const shellA = shell('u6-a', ['DEBY_LOD2_104552957'],
  [[[256.2, -265.3], 10.4], [[256, -255.5], 8.5], [[256, -251.5], 9.3], [[256.6, -238.4], 4.95]],
  [[[269, -262.5], 10.4], [[269.1, -252.7], 8.5], [[269, -248.7], 9.3], [[268.3, -235.4], 5.05]],
  { x0: 259.2, x1: 266.4, top: -256, dir: 1, land: 4.5 }, { sign: [254, -268.2] });
export const shellC = shell('u6-c', ['DEBY_LOD2_104553085'],
  [[[218.6, -82.6], 10.2], [[220, -91], 8.35], [[220.9, -97.2], 8.95], [[222.4, -104.8], 4.95]],
  [[[233.7, -80.3], 10.2], [[233.5, -88.8], 8.35], [[233.3, -95], 8.95], [[232.2, -102.6], 4.95]],
  { x0: 218.3, x1: 225.5, top: -81.8, dir: -1, land: 9 }, { sign: [235.4, -76] });
