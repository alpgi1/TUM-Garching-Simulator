// manchot.mjs: the Jürgen Manchot lecture hall building ("Interimshörsäle II", Lichtenbergstraße 2b, TUM 2018, Deubzer
// König + Rimmel), modelled by hand. Form, sizes and sources: docs/buildings/manchot.md. Heights are world metres (470 m
// above sea level = 0).
//
// A square timber box of 30.7 by 30.6 m, clad all round in level larch boards. The walls are ruled surfaces: straight along
// the concrete plinth and swelling in and out towards the parapet, six waves to a face with the crests at the corners, so
// that the top edge waves against the sky. Two pairs of tall glazed doors in fresh larch reveals on the north (main
// entrance), west and east faces, one on the south; a flat membrane roof behind the parapet with ventilation plant and
// eleven roof lights. Laid out in a frame turned like the campus grid: origin at the north-west corner, u along the north
// face (bearing 98.1 degrees, about east), v at right angles (about south), in metres.
import { Model, DEG, clockwise } from './kit.mjs';

const m = new Model('manchot', { replaces: ['DEBY_LOD2_108180813'] });

const A = 8.13 * DEG, C = Math.cos(A), S = Math.sin(A);
const w = (u, v) => [83.4 + u * C - v * S, -476.3 + u * S + v * C];
const P = (u, y, v) => { const [x, z] = w(u, v); return [x, y, z]; };
const rect = (u0, v0, u1, v1) => [w(u0, v0), w(u1, v0), w(u1, v1), w(u0, v1)];        // clockwise on the map

const U = 30.7, V = 30.6;                          // the box (LoD2, laser and OSM agree)
const Y0 = 0.7;                                    // walls start below the ground (4.1-4.5)
const YS = 4.5;                                    // the warp starts here (the floor level)
const PLINTH = 4.3;                                // top of the concrete plinth (photo a)
const TOP = 14.4, ROOF = 12.8;                     // parapet and roof (laser)
const WAVES = 6, AMP = 0.38, MID = 0.02;           // the warp at the parapet: crests 0.40 out at the corners, troughs 0.36 in
const IN = 0.65;                                   // inner face of the parapet
const MID_ROW = 9.5;                               // an extra row of vertices for smoother shading

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** A quad facing `dir` (the corner order is fixed here). */
const quad = (pts, mat, uvs, nrms, dir) => {
  const n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]));
  if (dot(n, dir) >= 0) m.face(pts, mat, uvs, nrms);
  else m.face(pts.slice().reverse(), mat, uvs.slice().reverse(), nrms && nrms.slice().reverse());
};

// ---------------------------------------------------------------- the faces
// Each face runs clockwise on the map from corner a; t along it, n out. At height y a point of the face sits d(s) * k(y)
// in front of the straight line and is drawn along the face by e(s) * k(y), so that neighbouring faces meet at the corners.
const CORNERS = [[0, 0], [U, 0], [U, V], [0, V]];
const FACES = CORNERS.map((a, i) => {
  const b = CORNERS[(i + 1) % 4], du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv);
  return { a, t: [du / L, dv / L], n: [dv / L, -du / L], L };
});
const k = y => (y - YS) / (TOP - YS);
const d = (F, s) => MID + AMP * Math.cos(2 * Math.PI * WAVES * s / F.L);
const e = (F, s) => (MID + AMP) * (2 * s / F.L - 1);
/** World point on face F, s along it, at height y; kk: share of the warp (0 on the plinth); back: metres behind the line. */
const at = (F, s, y, kk = Math.max(0, k(y)), back = 0) => {
  const o = d(F, s) * kk - back, g = e(F, s) * kk;
  return P(F.a[0] + F.t[0] * (s + g) + F.n[0] * o, y, F.a[1] + F.t[1] * (s + g) + F.n[1] * o);
};
const flatN = F => unit(sub(P(F.a[0] + F.n[0], 0, F.a[1] + F.n[1]), P(F.a[0], 0, F.a[1])));
const tangent = F => unit(sub(P(F.a[0] + F.t[0], 0, F.a[1] + F.t[1]), P(F.a[0], 0, F.a[1])));
/** The outward normal of the warped part (the warp grows linearly with height). */
const normalAt = (F, s, y) => {
  const h = 0.01, ps = sub(at(F, s + h, y, k(y)), at(F, s - h, y, k(y))), py = sub(at(F, s, y + h, k(y + h)), at(F, s, y - h, k(y - h)));
  return unit(cross(py, ps));
};

// Openings, s along each face from its first corner (photos a and b, solved cameras; OSM entrances). The doors come in two
// pairs in one recess, parted by a post of fresh larch (photo b); panes: the leaves' spans, piers: the posts.
// north (main entrance, OSM; no photo): two pairs in the middle, like the side doors
// east (photo a): two pairs at the south end, a grating landing before them; south (photos a and b): one tall door
// west (photo b): two pairs at the south end, and a low vent of open boards further north
const DOOR = { mat: 'manchotDoor', depth: 0.35, side: 'cosLarch' };
const OPENINGS = [
  [{ s0: 12.6, s1: 17.7, y0: 4.5, y1: 7.5, panes: [[12.6, 14.95], [15.35, 17.7]], piers: [[14.95, 15.35]], ...DOOR }],
  [{ s0: 25.7, s1: 30.2, y0: 4.25, y1: 7.45, panes: [[25.7, 27.8], [28.2, 30.2]], piers: [[27.8, 28.2]], ...DOOR }],
  [{ s0: 15.9, s1: 17.9, y0: 4.35, y1: 7.42, ...DOOR }],
  [{ s0: 0.5, s1: 5.25, y0: 4.45, y1: 7.45, panes: [[0.5, 2.5], [2.9, 5.25]], piers: [[2.5, 2.9]], ...DOOR },
    { s0: 11.8, s1: 17.2, y0: 4.98, y1: 5.4, mat: 'darkSteel', depth: 0.08, side: 'manchotLarch', slats: [5.08, 5.22] }],
];

FACES.forEach((F, i) => {
  const opens = OPENINGS[i], N0 = flatN(F), T = tangent(F), STEPS = WAVES * 10;
  const cuts = new Set(Array.from({ length: STEPS + 1 }, (_, j) => j * F.L / STEPS));
  for (const o of opens) { cuts.add(o.s0); cuts.add(o.s1); }
  const S = [...cuts].sort((a, b) => a - b).filter((s, j, a) => j === 0 || s - a[j - 1] > 1e-3);
  for (let j = 0; j + 1 < S.length; j++) {
    const a = S[j], b = S[j + 1], mid = (a + b) / 2, here = opens.filter(o => o.s0 < mid && o.s1 > mid);
    const rows = [...new Set([Y0, PLINTH, YS, MID_ROW, TOP, ...here.flatMap(o => [o.y0, o.y1])])].sort((p, q) => p - q);
    for (let r = 0; r + 1 < rows.length; r++) {
      const y0 = rows[r], y1 = rows[r + 1], ym = (y0 + y1) / 2;
      if (here.some(o => ym > o.y0 && ym < o.y1)) continue;
      const up = ym > YS, mat = ym > PLINTH ? 'manchotLarch' : 'concrete', vb = ym > PLINTH ? YS : 0;
      const nr = up ? [normalAt(F, b, y0), normalAt(F, a, y0), normalAt(F, a, y1), normalAt(F, b, y1)] : undefined;
      quad([at(F, b, y0), at(F, a, y0), at(F, a, y1), at(F, b, y1)], mat, [[b, y0 - vb], [a, y0 - vb], [a, y1 - vb], [b, y1 - vb]], nr, N0);
    }
    // reveals of the openings in this column: head and sill
    for (const o of here) {
      const Q = (s, y) => at(F, s, y, 0, o.depth);
      quad([at(F, a, o.y1), at(F, b, o.y1), Q(b, o.y1), Q(a, o.y1)], o.side, [[a, 0], [b, 0], [b, o.depth], [a, o.depth]], undefined, [0, -1, 0]);
      quad([at(F, a, o.y0), at(F, b, o.y0), Q(b, o.y0), Q(a, o.y0)], o.side, [[a, 0], [b, 0], [b, o.depth], [a, o.depth]], undefined, [0, 1, 0]);
    }
  }
  // the panes set back in the openings, the posts between them, the slats of the vent, and the side reveals
  for (const o of opens) {
    const Q = (s, y, back = o.depth) => at(F, s, y, 0, back), h = o.y1 - o.y0;
    for (const [a, b] of o.panes ?? [[o.s0, o.s1]]) quad([Q(b, o.y0), Q(a, o.y0), Q(a, o.y1), Q(b, o.y1)], o.mat, [[b - a, 0], [0, 0], [0, h], [b - a, h]], undefined, N0);
    for (const [a, b] of o.piers ?? []) {
      quad([Q(b, o.y0, 0.12), Q(a, o.y0, 0.12), Q(a, o.y1, 0.12), Q(b, o.y1, 0.12)], o.side, [[b - a, 0], [0, 0], [0, h], [b - a, h]], undefined, N0);
      for (const [s, dir] of [[a, T.map(x => -x)], [b, T]]) quad([Q(s, o.y0, 0.12), Q(s, o.y1, 0.12), Q(s, o.y1), Q(s, o.y0)], o.side, [[0, 0], [0, h], [0.23, h], [0.23, 0]], undefined, dir);
    }
    m.thin(() => { for (const y of o.slats ?? []) quad([Q(o.s1, y, 0.03), Q(o.s0, y, 0.03), Q(o.s0, y + 0.06, 0.03), Q(o.s1, y + 0.06, 0.03)], 'manchotLarch', [[o.s1, 0], [o.s0, 0], [o.s0, 0.06], [o.s1, 0.06]], undefined, N0); });
    for (const [s, dir] of [[o.s0, T], [o.s1, T.map(x => -x)]]) {
      // the reveal follows the warp of the wall face; split at the warp's start
      const ys = [o.y0, ...(o.y0 < YS && o.y1 > YS ? [YS] : []), o.y1];
      for (let r = 0; r + 1 < ys.length; r++) quad([at(F, s, ys[r]), at(F, s, ys[r + 1]), Q(s, ys[r + 1]), Q(s, ys[r])], o.side, [[0, ys[r]], [0, ys[r + 1]], [o.depth, ys[r + 1]], [o.depth, ys[r]]], undefined, dir);
    }
  }
});
m.foot.push(rect(0, 0, U, V));

// ---------------------------------------------------------------- roof
// The membrane roof (beige-grey in the aerial photo) 1.6 m below the parapet, the parapet's inner face and a grey metal cap over the waving top edge
const inner = clockwise(rect(IN, IN, U - IN, V - IN));
m.slab(inner, ROOF, 'manchotRoof', { along: A });
m.wall(inner, ROOF, TOP, 'manchotRoof', { closed: true, back: true });
const edge = FACES.flatMap(F => Array.from({ length: WAVES * 10 }, (_, j) => { const p = at(F, j * F.L / (WAVES * 10), TOP); return [p[0], p[2]]; }));
m.slab(clockwise(edge), TOP, 'greySteel', { holes: [inner] });

// Out of reach: the ventilation plant (aerial photo 2025, laser 2022): a frame of ducts round two air-handling units with
// high ducts across them, an L of ducts near the west and east parapets, pipes in the north-east; eleven roof lights; a
// lightning rod at each corner (photos a and b)
const boxF = (u0, v0, u1, v1, y1, mat, y0 = ROOF) => m.box(P((u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2), [u1 - u0, y1 - y0, v1 - v0], mat, 8.13);
m.thin(() => {
  for (const [u0, v0, u1, v1, y1] of [
    [2.2, 18.6, 3.6, 25.8, 14.5], [2.2, 25.8, 7.0, 27.2, 14.6],            // west L
    [25.2, 18.4, 26.6, 25.0, 14.4], [21.0, 25.0, 26.6, 26.4, 14.4],        // east L
    [6.3, 5.2, 7.8, 28.6, 14.2], [6.3, 3.3, 12.0, 5.2, 14.2],              // frame: west leg and north-west arm
    [15.6, 2.6, 20.2, 5.0, 14.2], [18.8, 5.0, 20.2, 28.0, 14.1],           // north-east arm and east leg
    [6.5, 27.8, 12.0, 29.6, 14.2], [15.8, 27.8, 21.0, 29.6, 14.2],         // south ducts
    [11.0, 5.2, 15.4, 7.6, 14.3],                                          // a box between the arms
  ]) boxF(u0, v0, u1, v1, y1, 'mensaGalv');
  boxF(9.2, 7.0, 13.2, 27.8, 15.6, 'ribLight');                            // air-handling units
  boxF(14.0, 9.0, 18.6, 27.8, 15.8, 'ribLight');
  for (const [v0, v1] of [[18.5, 19.6], [21.0, 22.4]]) boxF(6.3, v0, 19.6, v1, 16.1, 'mensaGalv', 15.2);
  for (const [u0, u1] of [[21.2, 21.6], [23.2, 23.6]]) boxF(u0, 1.6, u1, 7.0, 13.5, 'mensaGalv', 13.1);
  for (const [u, v] of [[1.7, 1.5], [28.8, 1.5], [1.7, 9.0], [4.6, 9.0], [14.0, 8.6], [23.4, 9.0], [28.8, 9.0], [1.5, 24.0], [4.6, 24.0], [23.5, 24.0], [28.8, 24.0]])
    boxF(u - 0.55, v - 0.55, u + 0.55, v + 0.55, 13.15, 'physicsSky');
  for (const [u, v] of [[1.3, 1.3], [U - 1.3, 1.3], [U - 1.3, V - 1.3], [1.3, V - 1.3]]) { const [x, z] = w(u, v); m.column(x, z, 0.02, ROOF, 17.2, 'mensaGalv', 4); }
});

// ---------------------------------------------------------------- at the doors
// A landing of metal grating before the east doors (OSM footway on a metal grid; photo a, aerial photo)
const landing = rect(U, 24.9, 34.4, V);
m.wall(landing, 3.9, 4.25, 'darkSteel', { closed: true });
m.slab(landing, 4.25, 'chemistryGrille', { along: A });

// ---------------------------------------------------------------- ground cover
// The car park with two disabled bays south-east of the building (photo a, aerial photo), and the light strips of gravel at
// the foot of the south and east faces (aerial photo; the north and west lie in the building's shadow there)
m.ground.push({ cls: 'parking', poly: rect(26.5, 31.6, 33.4, 39.5) });
m.ground.push({ cls: 'gravel', poly: rect(-0.6, V, U + 0.8, V + 1.0) });
m.ground.push({ cls: 'gravel', poly: rect(U, -0.6, U + 0.8, 24.9) });

export default m;
