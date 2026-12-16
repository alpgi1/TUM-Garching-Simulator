// mw.mjs: the mechanical engineering building (Henn, 1994-97), modelled by hand. Form, sizes and sources:
// docs/buildings/mw.md. Heights are world metres (470 m above sea level = 0).
import { Model, arc, clockwise, offset, polar, smooth, walk } from './kit.mjs';

const m = new Model('mw', { replaces: ['DEBY_LOD2_62017', 'DEBY_LOD2_5284427', 'DEBY_LOD2_5284428', 'DEBY_LOD2_41731347', 'DEBY_LOD2_41731141', 'DEBY_LOD2_41731337',
  'DEBY_LOD2_41731339', 'DEBY_LOD2_41731341', 'DEBY_LOD2_41731343', 'DEBY_LOD2_41731345'] });
const FOOT = 3.6;                                      // walls start below the ground

// ---------------------------------------------------------------- the faculty street and its butterfly roof
const ROOF = { n: -279.6, s: -265.3, valley: -272.5, w: -37.6, e: z => 212.9 + (z + 279.6) * 0.133 };
const roofY = z => z < ROOF.valley ? 24.9 - (z - ROOF.n) / (ROOF.valley - ROOF.n) * 0.95 : 23.95 + (z - ROOF.valley) / (ROOF.s - ROOF.valley) * 0.8;
{
  const { n, s, valley, w, e } = ROOF, t = 0.28;
  for (const [a, b] of [[n, valley], [valley, s]]) {
    const A = [w, roofY(a), a], B = [e(a), roofY(a), a], C = [e(b), roofY(b), b], D = [w, roofY(b), b], low = p => [p[0], p[1] - t, p[2]], uv = [[a, 0], [a, e(a) - w], [b, e(b) - w], [b, 0]];
    m.face([A, D, C, B], 'ribLight', [uv[0], uv[3], uv[2], uv[1]]);
    m.face([low(A), low(B), low(C), low(D)], 'ribDark', uv.map(([u, v]) => [v, u]));
  }
  // fascia all round, a little deeper than the sheet
  const rim = [[w, n], [e(n), n], [e(valley), valley], [e(s), s], [w, s], [w, valley]];
  m.wall(rim, (x, z) => roofY(z) - 0.42, (x, z) => roofY(z) + 0.05, 'whiteSteel', { closed: true });
  // trusses under the open east end and along both edges: bottom chord 21.4
  const low = 21.4, step = 3.6, first = 211.2;
  m.thin(() => {
    for (const z of [n + 0.75, valley, s - 0.75]) {
      const top = roofY(z) - 0.4, count = z === valley ? 5 : 14;
      m.beam([first + 0.6, low, z], [first - step * count, low, z], 0.16, 0.2, 'whiteSteel');
      m.beam([first + 1, top, z], [first - step * count, top, z], 0.16, 0.2, 'whiteSteel');
      for (let i = 0; i <= count; i++) {
        const x = first - i * step;
        m.tube([x, low, z], [x, top, z], 0.06, 'whiteSteel', 6);
        if (i < count) { m.tube([x, top, z], [x - step / 2, low, z], 0.045, 'whiteSteel', 6); m.tube([x - step / 2, low, z], [x - step, top, z], 0.045, 'whiteSteel', 6); }
      }
    }
    for (let i = 0; i <= 5; i++) {                     // ribs across
      const x = first - i * step, zs = [n + 0.75, valley, s - 0.75];
      m.beam([x, low, zs[0]], [x, low, zs[2]], 0.14, 0.18, 'whiteSteel');
      for (const [a, b] of [[zs[0], zs[1]], [zs[1], zs[2]]]) { const c = (a + b) / 2; m.tube([x, roofY(a) - 0.4, a], [x, low, c], 0.045, 'whiteSteel', 6); m.tube([x, low, c], [x, roofY(b) - 0.4, b], 0.045, 'whiteSteel', 6); }
      m.beam([x, roofY(zs[0]) - 0.4, zs[0]], [x, roofY(valley) - 0.36, valley], 0.1, 0.16, 'whiteSteel');
      m.beam([x, roofY(valley) - 0.36, valley], [x, roofY(zs[2]) - 0.4, zs[2]], 0.1, 0.16, 'whiteSteel');
    }
  });
  // glass band above the neighbouring roofs on both sides, glass ends
  const top = z => roofY(z) - 0.3, north = [[w + 0.7, n + 0.9], [202, n + 0.9]], south = [[202, s - 0.9], [w + 0.7, s - 0.9]];
  m.wall(north, 16, top(n + 0.9), 'glassWhite', { v0: 5.95 });
  m.wall(south, 16, top(s - 0.9), 'glassWhite', { v0: 5.95 });
  m.wall([[w + 0.7, s - 0.9], [w + 0.7, n + 0.9]], FOOT, (x, z) => top(z), 'glassWhite', { v0: 5.95 });
  // the entrance front: a tall glass wall between the louvred wing and the drum
  m.wall([[202, n + 0.9], [202, -270.8]], 8.45, (x, z) => top(z), 'glassTall', { v0: 8.45 });
  // One open bay. Keep the two jambs, the transom and the three neighbouring pairs of doors.
  for (const [a,b] of [[-278.7,-276.5],[-274.6,-270.8]]) m.wall([[202,a],[202,b]],5,8.45,'glassDoor',{v0:5.95});
  // Level the faculty road over the interpolated ground, with a shallow apron to the court.
  const west = w + .7, floor = 6.01;
  m.block([[west,-278.7],[202,-278.7],[202,-266.2],[west,-266.2]],4.1,floor,{top:'mwStone',side:'concrete'});
  m.slab([[202,-278.64],[205.8,-278.64],[205.8,-270.8],[202,-270.8]], x=>floor-(x-202)*.053, 'mwStone');
  for(const z of [-278.64,-270.8]) m.wall([[202,z],[205.8,z]],4.8,x=>floor-(x-202)*.053,'concrete');
  // Return walls and galleries. Preserve the drum where it cuts into the east end.
  for (const [z,end,d] of [[-278.7,202,1],[-266.2,187,-1]]) {
    m.box([(west+end)/2,10.05,z],[end-west,11.94,.18],'magiWall');
    for (const y of [10.08,14.05,18.02]) m.box([(west+end)/2,y,z+d*1.04],[end-west,.32,2.1],'magiWall');
  }
  m.box([194.5,12.9,-270.71],[15,14,.18],'magiWall');
  m.box([187,12.9,-268.4],[.18,14,4.63],'magiWall');
  for (const x of [165,110,55,0]) for(const y of [10.08,14.05]) m.box([x,y,-272.45],[2.25,.3,8.34],'magiWall');

  m.wall([[202, -270.8], [202, s - 0.9]], 21.4, (x, z) => top(z), 'glassTall', { v0: 8.45 });
  for (const z of [-278.4, -276.5, -274.6, -272.7, -270.9]) m.beam([202.06, 5.9, z], [202.06, 24, z], 0.12, 0.12, 'greySteel', { ends: false });
  // sloping canopy over the doors
  m.slab([[202, -278.4], [204.9, -278.4], [204.9, -271.6], [202, -271.6]], (x) => 9.8 - (x - 202) * 0.5, 'darkSteel');
  m.slab([[202, -278.4], [204.9, -278.4], [204.9, -271.6], [202, -271.6]], (x) => 9.68 - (x - 202) * 0.5, 'darkSteel', { down: true });
  m.wall([[204.9, -278.4], [204.9, -271.6]], 8.23, 8.35, 'darkSteel');
  // the A-shaped pair of struts that carries the corner
  for (const foot of [[208.4, 5.85, -277.1], [206.7, 5.85, -278.6]]) m.tube(foot, [208.5, 21.4, -278.7], 0.11, 'whiteSteel', 10);
  // white block that closes the gap between the louvred wing and the roof
  m.block([[190, -283.2], [203, -283.2], [203, -279], [190, -279]], 17.6, 21.9, { side: 'plaster', top: 'gravel' });
}

// ---------------------------------------------------------------- the white drum with its round roof
{
  const [cx, cz, R] = [200, -250.6, 19.7], base = 5.2, sOf = a => ((a + 360) % 360) / 360 * 2 * Math.PI * R;
  // the ring starts at north and runs clockwise, 2.5 degrees a step; metres along it = angle * R
  const ring = arc(cx, cz, R, 0, 357.5, 143), w = walk([...ring, ring[0]]), k = w.total / (2 * Math.PI * R), S = a => sOf(a) * k;
  const open = [];
  const add = (a0, a1, o) => { let [p, q] = [Math.min(a0, a1), Math.max(a0, a1)]; if (q < 0) { p += 360; q += 360; } if (p < 0) { open.push({ ...o, s0: S(p + 360), s1: w.total }); p = 0; } open.push({ ...o, s0: S(p), s1: S(q) }); };
  add(-2, 55.4, { y0: 5.95, y1: 13.05, depth: 1.7, mat: 'glassTall', side: 'plaster', sill: 'plate' });   // double-height hall
  for (const c of [50.2, 32.8, 15.1]) for (const d of [2.4, -3.7]) add(c + d - 1.95, c + d + 1.95, { y0: 13.86, y1: 16.81, depth: 0.28, mat: 'glassDark', side: 'plaster' });
  for (const c of [-12, -24, -36, -48]) add(c - 1.6, c + 1.6, { y0: 18.2, y1: 19.6, depth: 0.25, mat: 'glassDark' });
  for (let a = 210; a < 300; a += 15) for (const y of [8, 11.4, 14.8]) add(a, a + 4, { y0: y, y1: y + 1.6, depth: 0.25, mat: 'glassDark' });
  m.wall(ring, base, 22.1, 'plaster', { closed: true, round: true, openings: open, v0: base });
  for (const a of [50.2, 32.8, 15.1, -2]) { const [x, z] = polar(cx, cz, R - 0.5, a); m.column(x, z, 0.3, 5.4, 13.1, 'white', 18); }
  // parapet, the ring of roof behind it, the dark set-back storey
  const inner = arc(cx, cz, R - 0.45, 0, 355, 71), [rx, rz] = [199, -251.8], plane = (x, z) => 26.1 - 0.063 * (x - rx) - 0.063 * (z - rz);
  m.slab(ring, 22.1, 'greySteel', { holes: [inner] });
  m.wall(inner, 21.3, 22.1, 'plaster', { closed: true, back: true, round: true });
  m.slab(inner, 21.3, 'gravel');
  const disc = arc(rx, rz, 16.8, 0, 345, 23), under = arc(rx, rz, 16.1, 0, 345, 23);
  m.wall(under, 21.3, (x, z) => plane(x, z) - 0.3, 'seamDark', { closed: true });
  m.slab(disc, plane, 'solar', { along: 0.6 });
  m.slab(disc, (x, z) => plane(x, z) - 0.35, 'darkSteel', { down: true });
  m.wall(disc, (x, z) => plane(x, z) - 0.35, (x, z) => plane(x, z) + 0.06, 'darkSteel', { closed: true });
  // lettering: one thin bar per letter block would be wrong up close, so the line is cut into words of separate strokes
  lettering('TECHNISCHE UNIVERSITÄT MÜNCHEN · FAKULTÄT FÜR MASCHINENWESEN · EBERHARD-VON-KUENHEIM-BAU', { at: a => polar(cx, cz, R + 0.03, a), from: 5.9, to: 55.4, y: 20, h: 0.6, r: R, bold: 'FAKULTÄT FÜR MASCHINENWESEN' });

  // the grey shell wrapped round the south-east side, leaning outwards
  const [ox, oz] = [200.2, -250.9], A0 = 60, A1 = 199, shell = arc(ox, oz, 24.9, A0, A1, 56), sw = walk(shell), lean = 0.7 / 12.9, wins = [];
  for (let s = 5.5, i = 0; s < sw.total - 3; s += 2.2, i++) for (const [j, y] of [[0, 8.7], [1, 11.15], [0, 13.4]]) if (i % 2 === j) wins.push({ s0: s - 0.45, s1: s + 0.45, y0: y, y1: y + 0.9, depth: 0.12, mat: 'glassDark' });
  m.wall(shell, FOOT, 17.6, 'greyPanel', { lean, round: true, openings: wins, v0: 5.3 });
  const top = arc(ox, oz, 24.9 + lean * 14, A0, A1, 56), in1 = arc(ox, oz, 24.9 + lean * 14 - 0.4, A0, A1, 56);
  m.slab([...top, ...in1.slice().reverse()], 17.6, 'greySteel');
  m.wall(in1, 16.7, 17.6, 'greyPanel', { back: true, round: true });
  m.slab([...arc(ox, oz, 25.2, A0 + 2, A1, 55), ...arc(cx, cz, R - 0.1, A0 + 2, A1, 55).reverse()], 16.7, 'gravel');
  // the shell runs on past its north end wall, which is dark glass
  m.wall(shell.slice(0, 3), FOOT, 17.6, 'greyPanel', { lean, back: true, round: true });
  {
    const [ax, az] = polar(cx, cz, R - 0.2, 57.5), [bx, bz] = polar(ox, oz, 24.85, 62), [tx, tz] = polar(ox, oz, 24.85 + lean * 11.5, 62), L = Math.hypot(bx - ax, bz - az);
    m.face([[bx, 5, bz], [ax, 5, az], [ax, 16.5, az], [tx, 16.5, tz]], 'glassTall', [[L, -0.95], [0, -0.95], [0, 10.55], [L + 0.6, 10.55]]);
  }
  m.wall([polar(ox, oz, 24.9 + 0.35, A1), polar(cx, cz, R - 0.2, A1)], FOOT, 17.6, 'greyPanel', { v0: 5.3, openings: [{ s0: 1.4, s1: 3.2, y0: 5.4, y1: 7.6, depth: 0.2, mat: 'glassDoor' }] });
  for (const a of [85, 112, 138, 188]) { const [x, z] = polar(ox, oz, 22.6, a); m.box([x, 17, z], [1.4, 0.7, 1.4], 'whitePanel', a); }
}

/** Letters of simple strokes along an arc, readable from in front. bold: a part of the text in heavier strokes. */
function lettering(text, { at, from, to, y, h, r, bold = '' }) {
  const b0 = bold ? text.indexOf(bold) : -1, b1 = b0 + bold.length;
  const GLYPH = {
    A: 'a0 m4 m4 c0 b2 d2', Ä: 'a0 m3.4 m3.4 c0 b1.4 d1.4 b4.4 b4.6 d4.4 d4.6', B: 'a0 a4 a4 b4 b4 c3.2 c3.2 c2.4 c2.4 a2 a2 c1.5 c1.5 c.6 c.6 a0', C: 'c4 a4 a4 a0 a0 c0', D: 'a0 a4 a4 b4 b4 c3 c3 c1 c1 b0 b0 a0', E: 'c4 a4 a4 a0 a0 c0 a2 b2', F: 'c4 a4 a4 a0 a2 b2',
    H: 'a0 a4 c0 c4 a2 c2', I: 'm0 m4', K: 'a0 a4 c4 a2 a2 c0', L: 'a4 a0 a0 c0', M: 'a0 a4 a4 m1.5 m1.5 c4 c4 c0', N: 'a0 a4 a4 c0 c0 c4', O: 'a0 a4 a4 c4 c4 c0 c0 a0', R: 'a0 a4 a4 c4 c4 c2 c2 a2 m2 c0', S: 'c4 a4 a4 a2 a2 c2 c2 c0 c0 a0', T: 'a4 c4 m4 m0',
    U: 'a4 a0 a0 c0 c0 c4', Ü: 'a3.4 a0 a0 c0 c0 c3.4 b4.4 b4.6 d4.4 d4.6', V: 'a4 m0 m0 c4', W: 'a4 b0 b0 m3 m3 d0 d0 c4', '-': 'a2 c2', '·': 'm1.9 m2.1',
  };
  const X = { a: 0, b: 0.25, m: 0.5, d: 0.75, c: 1 }, widths = [...text].map(ch => ch === ' ' ? 0.55 : 'I·'.includes(ch) ? 0.35 : 'MW'.includes(ch) ? 1 : 0.72), total = widths.reduce((a, b) => a + b + 0.28, 0);
  const span = (to - from) * Math.PI / 180 * r, sx = span / total;           // letters squeezed to fit the measured length
  let u = 0;
  m.thin(() => [...text].forEach((ch, i) => {
    const g = GLYPH[ch];
    if (g) {
      const q = g.split(' ').map(t => [X[t[0]], +t.slice(1) / 4]);
      // the line reads left to right from outside, which is against the compass direction
      const P = ([x, v], out = 0) => { const s = (u + x * widths[i]) * sx, a = to - s / r * 180 / Math.PI, [px, pz] = at(a); const n = [Math.sin(a * Math.PI / 180), -Math.cos(a * Math.PI / 180)]; return [px + n[0] * out, y + v * h, pz + n[1] * out]; };
      for (let k = 0; k + 1 < q.length; k += 2) if (q[k][0] !== q[k + 1][0] || q[k][1] !== q[k + 1][1]) {
        const a = P(q[k]), b = P(q[k + 1]), n = P(q[k], 1), nn = [n[0] - a[0], 0, n[2] - a[2]], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), t = i >= b0 && i < b1 ? 0.05 : 0.03;
        // a flat stroke in the wall's plane: side = d x n
        const s = [(d[1] * nn[2] - d[2] * nn[1]) / L * t, (d[2] * nn[0] - d[0] * nn[2]) / L * t, (d[0] * nn[1] - d[1] * nn[0]) / L * t];
        const quad = [[a[0] + s[0], a[1] + s[1], a[2] + s[2]], [b[0] + s[0], b[1] + s[1], b[2] + s[2]], [b[0] - s[0], b[1] - s[1], b[2] - s[2]], [a[0] - s[0], a[1] - s[1], a[2] - s[2]]].map(p => [p[0] + nn[0] * 0.02, p[1], p[2] + nn[2] * 0.02]);
        m.face(quad, 'letters', null, [nn, nn, nn, nn]);
      }
    }
    u += widths[i] + 0.28;
  }));
}

// ---------------------------------------------------------------- the louvred wing
{
  const east = smooth([[191.6, -342], [196.6, -333.3], [200.2, -321.7], [202.4, -310], [203.5, -298.3], [203.5, -288], [203.2, -279.2]], 2.9);
  const west = [[178.2, -279.2], [181.2, -321.8], [183, -338.2]], outline = [...east, ...west], W = walk(east);
  // ground floor set back behind white columns: dark glass, every third bay a light panel
  const back = offset(east, -2.6), B = walk(back), panes = [];
  for (let s = 0.4, i = 0; s + 1.9 < B.total; s += 2, i++) panes.push({ s0: s, s1: s + 1.8, y0: 5.3, y1: 9.1, depth: 0.1, mat: i % 4 === 3 ? 'whitePanel' : 'glassDark', side: 'darkSteel' });
  m.wall(back, 4.4, 9.5, 'darkSteel', { openings: panes, round: true });
  for (let s = W.total - 2.1; s > 0.5; s -= 6) { const p = W.at(s); m.column(p.x - p.nx * 0.55, p.z - p.nz * 0.55, 0.28, 4.6, 9.5, 'white', 16); }
  m.slab([...east, ...back.slice().reverse()], 9.5, 'white', { down: true });
  // three storeys behind the louvres: white bands and glass
  const face = offset(east, -0.55), F = walk(face), strips = [10.5, 13.35, 16.1].map((y, i) => ({ s0: 0.15, s1: F.total - 0.15, y0: y - 0.1, y1: y + (i === 2 ? 1.2 : 1.85), depth: 0.12, mat: 'ribbon', side: 'greySteel' }));
  m.wall(face, 9.5, 17.7, 'whitePanel', { openings: strips, round: true, v0: 9.5 });
  m.slab([...east, ...face.slice().reverse()], 17.7, 'greySteel');
  m.slab([...east, ...face.slice().reverse()], 17.55, 'greySteel', { down: true });
  m.wall(east, 17.55, 18.1, 'whitePanel', { round: true });
  m.thin(() => {
    for (let k = 0; k < 25; k++) {                     // blades, tilted a little
      const y = 9.7 + k * 0.33;
      for (let i = 1; i < east.length; i++) {
        const a = W.at(0), [ax, az] = east[i - 1], [bx, bz] = east[i], L = Math.hypot(bx - ax, bz - az), nx = (bz - az) / L, nz = -(bx - ax) / L, o = 0.04, d = 0.24;
        const P = (x, z, out, yy) => [x + nx * out, yy, z + nz * out]; void a;
        const hi0 = P(ax, az, o - d, y + 0.1), hi1 = P(bx, bz, o - d, y + 0.1), lo0 = P(ax, az, o, y), lo1 = P(bx, bz, o, y), e0 = P(ax, az, o, y - 0.035), e1 = P(bx, bz, o, y - 0.035);
        m.face([lo1, lo0, hi0, hi1], 'louvre', [[L, 0], [0, 0], [0, d], [L, d]]);
        m.face([e1, e0, lo0, lo1], 'louvre', [[L, 0], [0, 0], [0, 0.035], [L, 0.035]]);
        m.face([e0, e1, hi1, hi0], 'louvre', [[0, 0], [L, 0], [L, d], [0, d]]);
      }
    }
    for (let s = 0.05; s < W.total; s += 3) { const p = W.at(s); m.beam([p.x + p.nx * 0.07, 9.5, p.z + p.nz * 0.07], [p.x + p.nx * 0.07, 17.9, p.z + p.nz * 0.07], 0.1, 0.1, 'greySteel', { ends: false }); }
  });
  // the other sides and the roof with its row of skylights
  m.wall([...west, east[0]], FOOT, 18.1, 'whitePanel', { v0: 5, openings: bands([...west, east[0]], [6.2, 9.6, 13.2], 1.8) });
  m.roof(outline, 17.7, 0.4, { wall: 'whitePanel' });
  for (let z = -320; z < -293; z += 3.3) m.box([186.8, 18, z], [1.1, 0.7, 1.1], 'whitePanel');
  m.foot.push(outline);
}

/** Continuous window bands along a wall: one at each height, broken near the ends. */
function bands(path, ys, h, { mat = 'ribbon', inset = 0.5, depth = 0.12, side = 'greySteel', closed = false } = {}) {
  const pts = closed ? [...path, path[0]] : path, out = [];
  let s = 0;
  for (let i = 1; i < pts.length; i++) {
    const L = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (L > 3) for (const y of ys) out.push({ s0: s + inset, s1: s + L - inset, y0: y, y1: y + h, depth, mat, side });
    s += L;
  }
  return out;
}

/** An office block of white sheet panels with window bands on every floor. */
function office(poly, { top = 21.3, floors = 5, base = 5.1, parapet = 0.5, roof = 'gravel', solar = null } = {}) {
  const ring = clockwise(poly), H = (top - base) / floors, ys = Array.from({ length: floors }, (_, i) => base + i * H + 1);
  m.wall(ring, FOOT, top + parapet, 'whitePanel', { closed: true, v0: base, openings: bands(ring, ys, 1.75, { closed: true }) });
  m.roof(ring, top, parapet, { top: roof, wall: 'whitePanel' });
  if (solar) for (const [a, b] of solar) m.slab([[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]]], (x, z) => top + 0.25 + (b[1] - z) * 0.09, 'solar');
  m.foot.push(ring);
}

// ---------------------------------------------------------------- the institutes: tapering blocks on both sides of the street
const N = [[[4.7, -364.7], [19.7, -362.5], [30, -279.2], [-6.7, -279.2]], [[62.2, -356.3], [76.7, -354.7], [86.2, -279.2], [51.3, -279.2]], [[118.7, -348.3], [133.7, -346.7], [142, -279.2], [109.7, -279.2]]];
const Sth = [[[-31.1, -265.7], [-0.7, -265.7], [-9.3, -205.7], [-23.8, -207.2]], [[25.1, -265.7], [57.3, -265.7], [48, -197.7], [32.7, -199.9]], [[80.7, -265.7], [115.6, -265.7], [105.1, -189.2], [90, -190.8]], [[137.3, -265.7], [173.3, -265.7], [161.6, -181], [147.1, -182.8]]];
N.forEach(p => office(p));
Sth.forEach((p, i) => office(p, { solar: [[[[-26, -247], [-14, -244]], [[-13, -247], [-5, -244]], [[-25, -236], [-14, -233]]], [[[33, -244], [40, -240]], [[42, -244], [50, -240]], [[34, -220], [39.5, -209]], [[41, -220], [47, -209]]], [[[87, -243], [97, -239]], [[99, -243], [109, -239]], [[89, -230], [97, -222]], [[99, -230], [107, -222]]], null][i] }));
office([[173.7, -323.3], [181.7, -322.3], [175.8, -279.2], [167.8, -279.2]]);
m.block([[180.7, -317.5], [185.8, -317], [185.8, -295.3], [178.4, -296.3]], 17.5, 21, { side: 'whitePanel', top: 'gravel' });
m.block([[-23.3, -261.2], [-11.6, -261.2], [-12.6, -251.7], [-22.3, -251.7]], 21, 24, { side: 'ribLight', top: 'gravel' });

// blue glass roofs over the halls between office wings, rising in a curve towards the street
function atrium(x0, x1, zFar, zNear, w = 1, y0 = 21.6, rise = 2.6) {
  const n = 7, P = t => [zFar + (zNear - zFar) * (1 - Math.cos(t * Math.PI / 2)), y0 + rise * Math.sin(t * Math.PI / 2)], X = t => [x0 - w * t, x1 + w * t];
  let v = 0;
  for (let i = 0; i < n; i++) {
    const [z0, ya] = P(i / n), [z1, yb] = P((i + 1) / n), [a0, b0] = X(i / n), [a1, b1] = X((i + 1) / n), d = Math.hypot(z1 - z0, yb - ya), south = zNear < zFar;
    const q = [[a0, ya, z0], [b0, ya, z0], [b1, yb, z1], [a1, yb, z1]], uv = [[a0, v], [b0, v], [b1, v + d], [a1, v + d]];
    south ? m.face(q, 'glassBlue', uv) : m.face([q[1], q[0], q[3], q[2]], 'glassBlue', [uv[1], uv[0], uv[3], uv[2]]);
    for (const [a, c, flip] of [[a0, a1, !south], [b0, b1, south]]) { const t = [[a, y0 - 0.4, z0], [c, y0 - 0.4, z1], [c, yb, z1], [a, ya, z0]]; m.face(flip ? t.reverse() : t, 'whitePanel'); }
    v += d;
  }
  m.wall(zNear < zFar ? [[x0 - w, zNear], [x1 + w, zNear]] : [[x1 + w, zNear], [x0 - w, zNear]], y0 - 0.4, y0 + rise, 'glassWhite');
  m.wall(zNear < zFar ? [[x1, zFar], [x0, zFar]] : [[x0, zFar], [x1, zFar]], y0 - 0.4, y0, 'whitePanel');
}
for (const [x0, x1] of [[1.7, 21.3], [60.3, 77.5], [118.3, 133.3]]) atrium(x0, x1, -295, -280);
for (const [x0, x1] of [[33.3, 48.9], [89.3, 106.7], [145.6, 164.9]]) atrium(x0, x1, -251.6, -265.2);
atrium(178.8, 192, -291.3, -280, 0.5, 17.9, 2.2);

// low buildings between them
const link = (poly, y) => { const r = clockwise(poly); m.wall(r, FOOT, y + 0.35, 'whitePanel', { closed: true, v0: 5, openings: bands(r, y > 14 ? [6, 9.4, 12.8] : [6], 1.9, { closed: true }) }); m.roof(r, y, 0.35, { wall: 'whitePanel' }); m.foot.push(r); };
link([[-12.5, -287.5], [-5.6, -287.5], [-6.5, -279.2], [-12.5, -279.2]], 16);
link([[28.2, -295.7], [53, -294], [51.3, -279.2], [30, -279.2]], 16.4);
link([[140.5, -294.2], [158.3, -293], [158.3, -279.2], [142, -279.2]], 16.4);
link([[5.1, -265.7], [24, -265.7], [23.3, -249.4], [5.1, -249.4]], 16.4);
link([[64.4, -265.7], [80.4, -265.7], [80.2, -248.3], [64.9, -248.3]], 16.4);
link([[121.8, -265.7], [135.6, -265.7], [136.2, -249], [121.8, -250.6]], 16.4);
{ // the glass link from the last institute to the drum, and the two round lecture rooms on the north side
  m.wall([[182.6, -251.7], [172, -251.7]], FOOT, 19, 'glassBlue', { v0: 5 });
  m.slab([[172, -265.7], [184, -265.7], [182.6, -251.7], [172, -251.7]], 19, 'glassBlue');
  m.foot.push([[172, -265.7], [188, -265.7], [182.6, -251.7], [172, -251.7]]);
  for (const [cx, cz, r, y, a0, a1] of [[-26.7, -289.7, 15.2, 18.5, -139, 139], [98, -283, 9, 16.2, -112, 112]]) {
    const p = arc(cx, cz, r, a0, a1, 40), win = []; const t = walk(p).total;
    for (let s = 3; s < t - 4; s += 5) for (const yy of r > 10 ? [7.2, 11, 14.6] : [8.5]) win.push({ s0: s, s1: s + 1.4, y0: yy, y1: yy + 1.5, depth: 0.2, mat: 'glassDark' });
    m.wall(p, FOOT, y + 0.5, 'plaster', { round: true, openings: win });
    m.roof(p, y, 0.5);
    m.foot.push(p);
  }
}

// ---------------------------------------------------------------- the two long workshops
function hall(poly, strip, annex, sky, green) {
  const ring = clockwise(poly);
  m.wall(ring, FOOT, 16.9, 'ribLight', { closed: true, v0: 5, openings: bands(ring, [6, 13.6], 2, { closed: true, mat: 'glassWhite', inset: 1 }) });
  m.roof(ring, 16.5, 0.4, { top: 'ribLight', wall: 'ribLight' });
  m.block(strip, 16.4, 19, { side: 'ribLight', top: 'ribLight' });
  const a = clockwise(annex);
  m.wall(a, FOOT, 10, 'whitePanel', { closed: true, v0: 5, openings: bands(a, [6.2], 2.4, { closed: true, inset: 1.2 }) });
  m.roof(a, 9.6, 0.4, { wall: 'whitePanel' });
  for (const g of green) m.block(g, 9.6, 10.6, { side: 'whitePanel', top: 'sedum' });
  const [p, q, n] = sky, dx = (q[0] - p[0]) / (n - 1), dz = (q[1] - p[1]) / (n - 1);
  for (let i = 0; i < n; i++) m.box([p[0] + dx * i, 16.8, p[1] + dz * i], [2, 1, 9.5], 'whitePanel', 8);
  m.foot.push(ring, a);
}
hall([[-19.2, -406.3], [168.5, -379.7], [163.7, -344.2], [-23.7, -370.7]], [[-15, -377.5], [156.7, -353.3], [156, -345.6], [-15.8, -370]],
  [[-27.5, -372], [167.5, -344], [165.8, -331.7], [-29.2, -360]], [[19.5, -382], [161.5, -362], 11], [[[26, -362], [55, -357.8], [54, -348.2], [25, -352.6]], [[83.5, -354], [112, -350], [111, -340], [82.5, -344.2]]]);
hall([[-39.3, -207.7], [162, -179.4], [153.6, -123.2], [88.4, -131.7], [90.9, -152.1], [-44.4, -171.2]], [[-32.9, -206.8], [161.8, -179], [160.7, -170.6], [-33.3, -199]],
  [[-42.2, -220.1], [188.9, -187.9], [186.7, -168.5], [181.8, -168.3], [182, -176.8], [162, -179.6], [-39.3, -207.9]], [[-37, -191], [147.5, -164.3], 14], [[[-2.5, -213.5], [26.5, -209], [25.5, -200.8], [-3.5, -205]], [[54, -205], [83, -201], [82, -192], [53, -196]], [[111, -197], [140, -193], [139, -184], [110, -188]]]);
m.block([[-1.5, -176], [8.5, -175], [7, -165], [-2.5, -166]], 16.4, 21.5, { side: 'greyPanel', top: 'gravel' });
{ const sx = [0, 1, 2, 3].map(i => [100.5 + i * 14.3, -142.5 + i * 2]); for (const [x, z] of sx) m.box([x, 16.8, z], [2, 1, 9.5], 'whitePanel', 8); }

// footprints of the street and the drum with its shell
m.foot.push([[ROOF.w + 0.7, -278.7], [202, -278.7], [202, -266.2], [ROOF.w + 0.7, -266.2]], arc(200, -250.6, 19.7, 0, 350, 35), [...arc(200.2, -250.9, 24.9, 61, 199, 40), ...arc(200, -250.6, 18, 61, 199, 20).reverse()]);

export default m;
