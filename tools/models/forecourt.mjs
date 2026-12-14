// forecourt.mjs: the things that stand between the mechanical engineering building and the U6: Daniel Buren's striped
// frames, the flagpoles, the long concrete and terracotta seats, the standing stone, the sign cube, the bus stop.
// Positions and sizes from the laser points and the aerial photo, see docs/buildings/mw.md.
import { Model } from './kit.mjs';

const m = new Model('forecourt');

/** A square frame of striped bars in a north-south plane: 3.95 m wide and high, bars 43 x 40 cm. */
function frame(x, z0, bottom, ground) {
  const s = 3.95, b = 0.435, d = 0.4, z1 = z0 + s, top = bottom + s;
  // stripes are upright and 8.7 cm wide everywhere: u runs along z on the broad faces, along x on the narrow ones
  const bar = (za, zb, ya, yb) => {
    const x0 = x - d / 2, x1 = x + d / 2, U = z => z - z0;
    m.face([[x1, ya, zb], [x1, ya, za], [x1, yb, za], [x1, yb, zb]], 'buren', [[U(zb), ya], [U(za), ya], [U(za), yb], [U(zb), yb]]);
    m.face([[x0, ya, za], [x0, ya, zb], [x0, yb, zb], [x0, yb, za]], 'buren', [[U(za), ya], [U(zb), ya], [U(zb), yb], [U(za), yb]]);
    m.face([[x0, ya, za], [x0, yb, za], [x1, yb, za], [x1, ya, za]], 'buren', [[0, ya], [0, yb], [d, yb], [d, ya]]);
    m.face([[x1, ya, zb], [x1, yb, zb], [x0, yb, zb], [x0, ya, zb]], 'buren', [[d, ya], [d, yb], [0, yb], [0, ya]]);
    m.face([[x0, yb, za], [x0, yb, zb], [x1, yb, zb], [x1, yb, za]], 'buren', [[U(za), 0], [U(zb), 0], [U(zb), d], [U(za), d]]);
    m.face([[x0, ya, zb], [x0, ya, za], [x1, ya, za], [x1, ya, zb]], 'buren', [[U(zb), 0], [U(za), 0], [U(za), d], [U(zb), d]]);
  };
  bar(z0, z1, top - b, top); bar(z0, z1, bottom, bottom + b);
  bar(z0, z0 + b, bottom + b, top - b); bar(z1 - b, z1, bottom + b, top - b);
  if (bottom - ground > 0.15) for (const z of [z0 + 0.35, z1 - 0.35]) m.box([x, (bottom + ground - 0.2) / 2, z], [0.2, bottom - ground + 0.2, 0.2], 'darkSteel');
}
frame(226.48, -274.3, 6.52, 5.9);
frame(251.62, -274.25, 5.2, 5.2);

/** A long low seat with a top that leans towards one side. */
function seat([ax, az], [bx, bz], w, hL, hR, y, mat) {
  const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, nx = uz, nz = -ux, P = (s, o, h) => [ax + ux * s + nx * o * w / 2, y + h, az + uz * s + nz * o * w / 2];
  const q = (a, b, c, d, u0, v0) => m.face([a, b, c, d], mat, [[0, 0], [u0, 0], [u0, v0], [0, v0]]);
  q(P(L, 1, -0.3), P(0, 1, -0.3), P(0, 1, hR), P(L, 1, hR), L, hR); q(P(0, -1, -0.3), P(L, -1, -0.3), P(L, -1, hL), P(0, -1, hL), L, hL);
  q(P(0, -1, hL), P(L, -1, hL), P(L, 1, hR), P(0, 1, hR), L, w);
  m.face([P(0, 1, -0.3), P(0, -1, -0.3), P(0, -1, hL), P(0, 1, hR)], mat); m.face([P(L, -1, -0.3), P(L, 1, -0.3), P(L, 1, hR), P(L, -1, hL)], mat);
}
seat([208.05, -341.3], [208.05, -332], 1.1, 0.95, 0.55, 5.05, 'darkConcrete');
seat([209.6, -334], [209.6, -324.5], 1.1, 0.95, 0.55, 5.1, 'darkConcrete');
for (const [a, b, y] of [[[222.1, -217.3], [221.4, -209.7], 5], [[220.1, -200.8], [217.3, -183.4], 4.8], [[216.4, -177.5], [214.8, -165.6], 4.8], [[213.4, -155.3], [212.7, -150.2], 4.9], [[212.1, -147], [211.4, -141.6], 4.9], [[210.2, -135.7], [208.2, -121.5], 4.9], [[202.2, -90], [200.2, -80.6], 4.8], [[198.6, -75], [196.5, -62.6], 4.8]])
  seat(a, b, 0.95, 0.5, 0.42, y, 'terracotta');

// six flagpoles with plain blue flags
m.thin(() => [[240.1, -346.5], [239.5, -342], [238.9, -337.5], [238.3, -333], [237.7, -328.5], [237.1, -324]].forEach(([x, z], k) => {
  m.tube([x, 4.9, z], [x, 13.5, z], 0.055, 'white', 10, { r1: 0.035 });
  const n = 6, w = 1.25, top = 13.2, h = 3.6, P = (i, y) => { const t = i / n; return [x + 0.06 + t * w * 0.92, y - t * t * 0.1, z + Math.sin(t * 4.2 + k) * 0.13 * t - t * 0.25]; };
  for (let i = 0; i < n; i++) { const q = [P(i, top - h), P(i + 1, top - h), P(i + 1, top), P(i, top)]; m.face(q, 'blue'); m.face(q.slice().reverse(), 'blue'); }
}));

// standing stone
m.tube([236, 4.7, -364], [236.1, 8, -364.1], 0.55, 'darkConcrete', 7, { caps: true, r1: 0.35 });
// blue cube that names the building
m.box([229, 6.0, -285.5], [0.9, 1.1, 0.9], 'blue', 10);
m.thin(() => { for (const [dy, w, h] of [[0.4, 0.26, 0.07], [0.22, 0.6, 0.06], [0.11, 0.42, 0.06], [-0.4, 0.34, 0.04]]) { const c = Math.cos(10 * Math.PI / 180), s = Math.sin(10 * Math.PI / 180), o = (w - 0.74) / 2;
  m.box([229 - o * c + 0.452 * s, 6.0 + dy, -285.5 - o * s - 0.452 * c], [w, h, 0.01], 'white', 10); m.box([229 + 0.452 * c - o * s, 6.0 + dy, -285.5 + 0.452 * s + o * c], [0.01, h, w], 'white', 10); } });

// bus stop: glass shelter, bench, timetable, the round green and yellow H sign
{
  const a = 8.4 * Math.PI / 180, at = (s, o) => [232.4 - Math.sin(a) * s + Math.cos(a) * o, -196 + Math.cos(a) * s + Math.sin(a) * o], y = 5.0;
  const bar = (p, q, y0, y1, w, h, mat = 'darkSteel') => { const [ax, az] = at(...p), [bx, bz] = at(...q); m.beam([ax, y0, az], [bx, y1, bz], w, h, mat); };
  const pole = (s, o, h, r, mat = 'greySteel') => { const [x, z] = at(s, o); m.column(x, z, r, y - 0.2, y + h, mat, 10); return [x, z]; };
  const [hx, hz] = pole(-3, 0.6, 2.9, 0.04);
  m.thin(() => { m.tube([hx - 0.03, y + 2.75, hz], [hx + 0.03, y + 2.75, hz], 0.27, 'green', 20, { caps: true }); m.tube([hx - 0.04, y + 2.75, hz], [hx + 0.04, y + 2.75, hz], 0.22, 'yellow', 20, { caps: true });
    for (const s of [-1, 1]) { for (const o of [-0.08, 0.08]) m.box([hx + s * 0.045, y + 2.75, hz + o], [0.012, 0.24, 0.045], 'green'); m.box([hx + s * 0.045, y + 2.75, hz], [0.012, 0.045, 0.16], 'green'); }
    m.box([hx, y + 1.5, hz], [0.05, 0.75, 0.5], 'white'); });
  void bar;
}
// East of exit A, in front of MW: a flight of stairs that goes down eastwards in an open pit, with railings, and the glass
// box of a lift. Both from the laser points (2022): the pit 6.5 x 6.5 m, its floor 3.5 m down; the box 3.9 m high.
{
  const x0 = 274.5, x1 = 281.2, z0 = -268.3, z1 = -261.8, y0 = 5.17, steps = 20, rise = 0.1725, tread = 0.3, floor = y0 - steps * rise;
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  /** A quad turned so that its front faces `want`. */
  const quad = (q, mat, want, uv) => {
    const u = sub(q[1], q[0]), v = sub(q[2], q[0]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    n[0] * want[0] + n[1] * want[1] + n[2] * want[2] >= 0 ? m.face(q, mat, uv) : m.face(q.slice().reverse(), mat, uv?.slice().reverse());
  };
  for (let i = 0; i < steps; i++) {
    const xa = x0 + i * tread, xb = xa + tread, y = y0 - i * rise, yl = y - rise;
    quad([[xa, yl, z0], [xa, yl, z1], [xa, y, z1], [xa, y, z0]], 'concrete', [-1, 0, 0], [[z0, yl], [z1, yl], [z1, y], [z0, y]]);
    quad([[xa, yl, z0], [xb, yl, z0], [xb, yl, z1], [xa, yl, z1]], 'plate', [0, 1, 0], [[xa, z0], [xb, z0], [xb, z1], [xa, z1]]);
  }
  const xl = x0 + steps * tread;
  m.slab([[xl, z0], [x1, z0], [x1, z1], [xl, z1]], floor, 'plate');
  // side walls and the dark door at the bottom
  quad([[x0, floor - 0.3, z0], [x1, floor - 0.3, z0], [x1, y0 + 0.02, z0], [x0, y0 + 0.02, z0]], 'concrete', [0, 0, 1], [[x0, 0], [x1, 0], [x1, 3.8], [x0, 3.8]]);
  quad([[x0, floor - 0.3, z1], [x1, floor - 0.3, z1], [x1, y0 + 0.02, z1], [x0, y0 + 0.02, z1]], 'concrete', [0, 0, -1], [[x0, 0], [x1, 0], [x1, 3.8], [x0, 3.8]]);
  quad([[x1, floor, z0], [x1, floor, z1], [x1, y0 + 0.02, z1], [x1, y0 + 0.02, z0]], 'darkConcrete', [-1, 0, 0], [[z0, 0], [z1, 0], [z1, 3.5], [z0, 3.5]]);
  m.thin(() => m.box([x1 - 0.03, floor + 1.1, (z0 + z1) / 2], [0.06, 2.2, 2.4], 'glassDoor'));
  // railings: steel rail on posts with glass below, open to the west where the stairs start
  for (const [[ax, az], [bx, bz]] of [[[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x1, z1], [x0, z1]]]) {
    m.beam([ax, y0 + 1.05, az], [bx, y0 + 1.05, bz], 0.07, 0.05, 'greySteel');
    const q = [[ax, y0, az], [bx, y0, bz], [bx, y0 + 0.98, bz], [ax, y0 + 0.98, az]], uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
    m.face(q, 'railGlass', uv); m.face(q.slice().reverse(), 'railGlass', uv);
    const K = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 1.6));
    for (let i = 0; i <= K; i++) m.beam([ax + (bx - ax) * i / K, y0 - 0.1, az + (bz - az) * i / K], [ax + (bx - ax) * i / K, y0 + 1.05, az + (bz - az) * i / K], 0.05, 0.05, 'greySteel', { ends: false });
  }
  // a handrail down the middle of the flight
  m.thin(() => m.tube([x0 + 0.2, y0 + 0.9, (z0 + z1) / 2], [xl, floor + 0.9, (z0 + z1) / 2], 0.03, 'greySteel', 6));
  m.holes.push({ poly: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], floor });

  // the lift: a glass box on a dark frame
  const L = [[276, -256], [278.5, -256], [278.5, -252.5], [276, -252.5]];
  m.block(L, 5.1, 9.0, { side: 'glassBlue', top: 'darkSteel' });
  m.thin(() => { for (const [x, z] of L) m.column(x, z, 0.06, 5.1, 9.05, 'darkSteel', 6); });
}
export default m;
