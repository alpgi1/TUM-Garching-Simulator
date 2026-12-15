// ias.mjs: the TUM Institute for Advanced Study (Fritsch + Tschaidse, 2010), modelled by hand. Form, sizes and sources:
// docs/buildings/ias.md. Heights are world metres (470 m above sea level = 0).
//
// A box of three storeys clad in silver expanded metal, lifted over a glazed ground floor on a plinth above
// Lichtenbergstraße, a deep three-storey loggia cut into its south face, a glazed roof storey under a thin roof whose
// south-west part is a slatted pergola over the roof terrace. Laid out in a frame turned like the campus grid: origin at
// the north-west corner, u along the long side (bearing 98.1 degrees), v across it (about south), in metres.
import { Model, DEG } from './kit.mjs';

const m = new Model('ias', { replaces: ['DEBY_LOD2_8486677'] });
const FOOT = -1.0;                                     // walls start below the ground (the yard on the north lies at 2.2)

const C = Math.cos(8.1 * DEG), S = Math.sin(8.1 * DEG);
const w = (u, v) => [266.8 + u * C - v * S, -431.5 + u * S + v * C];
const P = (u, y, v) => { const [x, z] = w(u, v); return [x, y, z]; };
const rect = (u0, v0, u1, v1) => [w(u0, v0), w(u1, v0), w(u1, v1), w(u0, v1)];       // clockwise on the map
const pts = list => list.map(([u, v]) => w(u, v));
const ALONG = 8.1 * DEG;

const U = 39.1, V = 20.9;                              // the box
const G = 7.5, BOX = 10.9, ROOF = 22.1, PAR = 22.4;    // plinth and ground floor, underside of the box, box roof, parapet
const SILL = [12.87, 16.24, 19.6], HEAD = [14.6, 17.97, 21.4];
const TOP = 25.9, EDGE = 26.35;                        // the roof storey: top of the glass, edge of its roof

/** An upright quad from a to b (frame [u, v]), seen from the left of a -> b on the map; d moves it to that side. */
function quad(a, b, y0, y1, mat, d = 0) {
  const [ax, az] = w(...a), [bx, bz] = w(...b), L = Math.hypot(bx - ax, bz - az), nx = (bz - az) / L * d, nz = -(bx - ax) / L * d;
  m.face([[bx + nx, y0, bz + nz], [ax + nx, y0, az + nz], [ax + nx, y1, az + nz], [bx + nx, y1, bz + nz]], mat, [[L, y0], [0, y0], [0, y1], [L, y1]]);
}
/** Glass railing 1.1 m high along a path in the frame from height y (or [y at the start, y at the end]), a rail on top,
 * posts every 1.5 m (thin). */
function rail(path, y, h = 1.1) {
  const [ys, ye] = Array.isArray(y) ? y : [y, y], n = path.length - 1;
  for (let i = 0; i < n; i++) {
    const a = path[i], b = path[i + 1], ya = ys + (ye - ys) * i / n, yb = ys + (ye - ys) * (i + 1) / n;
    const [ax, az] = w(...a), [bx, bz] = w(...b), L = Math.hypot(bx - ax, bz - az), t = h - 0.06;
    const q = [[bx, yb, bz], [ax, ya, az], [ax, ya + t, az], [bx, yb + t, bz]], uv = [[L, 0], [0, 0], [0, 1], [L, 1]];
    m.face(q, 'railGlass', uv); m.face(q.slice().reverse(), 'railGlass', uv.slice().reverse());
    m.beam(P(a[0], ya + h - 0.03, a[1]), P(b[0], yb + h - 0.03, b[1]), 0.05, 0.06, 'darkSteel');
    const K = Math.max(1, Math.round(L / 1.5));
    m.thin(() => { for (let k = 0; k <= K; k++) { const f = k / K, u = a[0] + (b[0] - a[0]) * f, v = a[1] + (b[1] - a[1]) * f, yy = ya + (yb - ya) * f; m.beam(P(u, yy, v), P(u, yy + h, v), 0.04, 0.04, 'darkSteel', { ends: false }); } });
  }
}

// ---------------------------------------------------------------- the box: expanded metal, windows with shelves over them
// Windows of two panes, 1.5 m wide at a pitch of 1.81 m, sills 12.87, 16.24, 19.6, heads 14.6, 17.97, 21.4 (laser in the
// south face, night photo). South: a closed field in the west with three small windows stacked over each other, the
// loggia, eight windows a row in the east. The other faces have no photo: the same windows all along, as the shelves seen
// on the west (photo) and the east (laser) suggest.
const box = rect(0, 0, U, V);
m.foot.push(box);
{
  const row = (s0, s1, out) => { const n = Math.floor((s1 - s0 + 0.31) / 1.81), off = s0 + (s1 - s0 - (n * 1.81 - 0.31)) / 2;
    for (let k = 0; k < n; k++) for (let r = 0; r < 3; r++) out.push({ s0: off + k * 1.81, s1: off + k * 1.81 + 1.5, y0: SILL[r], y1: HEAD[r], depth: 0.2, mat: 'iasWindow', side: 'greySteel' });
    return out; };
  // north (s = u), east (s = v), south (s = U - u), west (s = V - v)
  m.wall([box[0], box[1]], BOX, PAR, 'iasMesh', { openings: row(1.0, U - 1.0, []), v0: BOX });
  m.wall([box[1], box[2]], BOX, PAR, 'iasMesh', { openings: row(1.0, V - 1.0, []), v0: BOX });
  const south = row(U - 38.4 - 0.155, U - 23.9 + 0.155, []);
  for (let r = 0; r < 3; r++) south.push({ s0: U - 7.47, s1: U - 6.07, y0: SILL[r], y1: HEAD[r], depth: 0.2, mat: 'iasWindow', side: 'greySteel' });
  south.push({ s0: U - 21.1, s1: U - 8.6, y0: 12.0, y1: 21.4, depth: 0, mat: 'none' });          // the loggia
  m.wall([box[2], box[3]], BOX, PAR, 'iasMesh', { openings: south, v0: BOX });
  m.wall([box[3], box[0]], BOX, PAR, 'iasMesh', { openings: row(2.0, V - 2.0, []), v0: BOX });
  m.roof(box, ROOF, PAR - ROOF, { top: 'sedum', wall: 'iasMesh', cap: 'whiteSteel', t: 0.3 });
  // the shelves of perforated metal over the window rows: 0.4 m on the south and north, 1 m on the east (laser 15.1, 18.4),
  // 0.8 m sloping blades on the west (photo)
  m.thin(() => {
    for (let r = 0; r < 3; r++) {
      const y = HEAD[r] + 0.15, ye = HEAD[r] + 0.48;
      m.block(rect(23.6, V, 38.7, V + 0.4), y, y + 0.05, { side: 'greySteel', top: 'chemistryGrille', bottom: 'chemistryGrille' });
      m.block(rect(0.8, -0.4, U - 0.8, 0), y, y + 0.05, { side: 'greySteel', top: 'chemistryGrille', bottom: 'chemistryGrille' });
      m.block(rect(U, 0.7, U + 1.0, V - 0.7), ye, ye + 0.05, { side: 'greySteel', top: 'chemistryGrille', bottom: 'chemistryGrille' });
      const a = [0, V - 1.7], b = [0, 1.7], up = (p, du, y) => P(p[0] + du, y, p[1]);
      m.face([up(a, 0, y + 0.1), up(b, 0, y + 0.1), up(b, -0.8, y - 0.15), up(a, -0.8, y - 0.15)], 'chemistryGrille', [[0, 0], [17.5, 0], [17.5, 0.8], [0, 0.8]]);
      m.face([up(a, -0.8, y - 0.15), up(b, -0.8, y - 0.15), up(b, 0, y + 0.1), up(a, 0, y + 0.1)], 'chemistryGrille', [[0, 0.8], [17.5, 0.8], [17.5, 0], [0, 0]]);
    }
  });
}

// ---------------------------------------------------------------- the loggia
// Cut 3.5 m deep into the south face over three storeys (floor 12.0 to the soffit at 21.4), u 8.6 to 21.1 at the face; its
// sides clad in the same metal splay inwards (the back is 10 m wide, night photo). The back is glazed in black frames with
// black slab edges at the floors; a railing across the front at floor 1; the soffit lit.
{
  const F0 = [8.6, V], F1 = [21.1, V], B0 = [10.5, V - 3.5], B1 = [20.4, V - 3.5], Y0 = 12.0, Y1 = 21.4;
  quad(B0, F0, Y0, Y1, 'iasMesh');                    // west side, seen from the east
  quad(F1, B1, Y0, Y1, 'iasMesh');                    // east side, seen from the west
  const len = B1[0] - B0[0];
  const [bx0, bz0] = w(...B1), [bx1, bz1] = w(...B0);
  m.wall([[bx0, bz0], [bx1, bz1]], Y0, Y1, 'black', { openings: [
    { s0: 0.05, s1: len - 0.05, y0: Y0 + 0.05, y1: 14.6, depth: 0.1, mat: 'iasLoggia', side: 'black' },
    { s0: 0.05, s1: len - 0.05, y0: 15.45, y1: 17.95, depth: 0.1, mat: 'iasLoggia', side: 'black' },
    { s0: 0.05, s1: len - 0.05, y0: 18.8, y1: Y1 - 0.05, depth: 0.1, mat: 'iasLoggia', side: 'black' }] });
  const floor = pts([F0, F1, B1, B0]);
  m.slab(floor, Y0, 'iasPaving');
  m.slab(floor, Y1, 'whitePanel', { down: true });
  m.thin(() => {
    rail([F1, F0], Y0);
    for (const y of [15.4, 18.75]) m.block(pts([[B0[0] + 0.1, B0[1]], [B1[0] - 0.1, B1[1]], [B1[0] - 0.1, B1[1] + 0.35], [B0[0] + 0.1, B0[1] + 0.35]]), y - 0.3, y, { side: 'black', top: 'black', bottom: 'black' });
  });
}

// ---------------------------------------------------------------- the ground floor and the plinth
// Glazed from the plinth (7.5) to the underside of the box (10.9). Along the south it stands 2 m back behind round columns
// as far as u 21.4 (a covered walk, OSM), and at the south-west corner the box stands over an open colonnade 5.7 m wide (its
// depth of 6 m is a guess). The basement shows on the north above the service yard (2.2-4.0).
{
  const g = pts([[0, 0], [U, 0], [U, V], [21.4, V], [21.4, V - 2.0], [5.7, V - 2.0], [5.7, V - 6.0], [0, V - 6.0]]);
  // north: the basement under the ground floor, a row of windows over the yard
  m.wall([g[0], g[1]], FOOT, G, 'concrete', { openings: [3, 9, 15, 21, 27, 33].map(s => ({ s0: s, s1: s + 3.2, y0: 4.6, y1: 6.9, depth: 0.15, mat: 'iasWindow', side: 'concrete' })) });
  m.wall(g.slice(1), FOOT, G, 'concrete');
  m.wall([g[7], g[0]], FOOT, G, 'concrete');
  const doors = { 4: [{ s0: 3.4, s1: 5.6, y0: G, y1: G + 2.5, depth: 0.12, mat: 'glassDoor', side: 'greySteel' }],      // main entrance (OSM)
    7: [{ s0: V - 6.0 - 6.5, s1: V - 6.0 - 4.4, y0: G, y1: G + 2.5, depth: 0.12, mat: 'glassDoor', side: 'greySteel' }] };   // west entrance
  for (let i = 0; i < g.length; i++) m.wall([g[i], g[(i + 1) % g.length]], G, BOX, 'glassWhite', { openings: doors[i] ?? [], v0: G });
  m.slab(pts([[0, V], [21.4, V], [21.4, V - 2.0], [5.7, V - 2.0], [5.7, V - 6.0], [0, V - 6.0]]), BOX, 'galileoSoffit', { down: true });
  // the covered walk and the colonnade: paved at the plinth's height
  m.block(pts([[0, V], [21.4, V], [21.4, V - 2.0], [5.7, V - 2.0], [5.7, V - 6.0], [0, V - 6.0]]), FOOT, G, { side: 'concrete', top: 'iasPaving' });
  for (const [u, v] of [[0.6, V - 0.35], [3.0, V - 0.35], [4.5, V - 4.2], [7.6, V - 0.35], [14.8, V - 0.35]]) { const [x, z] = w(u, v); m.column(x, z, 0.14, G, BOX, 'whiteSteel', 10); }

  // the broad steps down to Lichtenbergstraße: 16 risers from the street (4.95) to the plinth over 4.2 m (OSM, laser), the
  // flight 0.3 m further out than measured so that its treads stay above the terrain's ramp
  const N = 16, R = (G - 4.95) / N, D = 4.2 / N, FOOTV = V + 4.5;
  for (let k = 1; k < N; k++) m.block(rect(-6.0, FOOTV - k * D, 19.0, FOOTV - (k - 1) * D), FOOT, 4.95 + k * R, { side: 'concrete', top: 'iasPaving' });
  m.block(rect(-6.0, V, 19.0, FOOTV - (N - 1) * D), FOOT, G, { side: 'concrete', top: 'iasPaving' });
  // west of the steps a raised bastion of the plinth with a railing (laser 7.6, railing 8.6), between this flight and the
  // next one further west
  m.block(rect(-17.0, V - 1.4, -6.0, V + 4.6), FOOT, G, { side: 'concrete', top: 'iasPaving' });
  rail([[-6.0, V + 0.1], [-6.0, V + 4.6], [-17.0, V + 4.6], [-17.0, V + 0.1]], G);
  // the terrace in front of the east part, on a concrete retaining wall with the stainless water wall facing the street,
  // a strip along the east face, the stair up from the north yard beside it (28 steps, OSM)
  const terrace = pts([[19.0, V], [U, V], [U, 9.5], [40.6, 9.5], [40.6, V + 4.25], [19.0, V + 4.25]]);
  m.block(terrace, FOOT, G, { side: 'concrete', top: 'iasPaving' });
  m.thin(() => {
    for (let k = 0; k < 5; k++) { const s0 = 38.3 - k * 2.18; quad([s0, V + 4.25], [s0 - 2.13, V + 4.25], 4.9, 7.0, 'iasSteel', 0.03); }
  });
  const NS = 28, SR = (G - 4.0) / NS, SD = 8.9 / NS;
  for (let k = 1; k <= NS; k++) m.block(rect(U, 0.6 + (k - 1) * SD, 40.6, 0.6 + k * SD), FOOT, 4.0 + k * SR, { side: 'concrete', top: 'iasPaving' });
  rail([[19.0, V + 0.05], [19.0, V + 4.25], [40.6, V + 4.25], [40.6, 9.5]], G);
  rail([[40.6, 9.5], [40.6, 0.6]], [G, 4.0]);
}

// ---------------------------------------------------------------- the roof storey, its roof and the pergola
// Glazed in white frames from the box roof to 25.9 under a thin roof (edge 26.35) that overhangs 0.7 m to the north; its
// east end runs at a slant behind a sloping grille; to the south-west a roof terrace under a pergola of steel slats running
// north-south at 26.0 on two posts at the front (laser, photos).
{
  const glass = pts([[4.9, 0], [17.9, 0], [17.9, 5.4], [33.6, 5.4], [30.4, 20.5], [20.3, 20.5], [20.3, 15.5], [4.9, 15.5]]);
  m.wall(glass, PAR, TOP, 'glassWhite', { closed: true, v0: PAR, openings: [                    // a closed core at the south-west
    { s0: 49.535 + 6.5, s1: 49.535 + 10.1, y0: PAR, y1: TOP, depth: 0.02, mat: 'greyPanel', side: 'greyPanel' }] });
  m.wall([...glass.slice(1), glass[0]], ROOF, PAR, 'greySteel');                 // a kerb inside the parapet (not on the north)
  const roof = pts([[3.8, -0.7], [18.3, -0.7], [18.3, 5.0], [34.3, 5.0], [30.75, 21.3], [20.3, 21.3], [20.3, 15.2], [3.8, 15.2]]);
  m.block(roof, TOP, EDGE, { side: 'greySteel', top: 'gravel', bottom: 'galileoSoffit' });
  m.foot.push(glass);
  for (const [u0, v0, u1, v1, y] of [[10.5, 3.0, 14.5, 6.5, 27.4], [23.5, 9.0, 27.0, 12.0, 27.2]]) m.block(rect(u0, v0, u1, v1), EDGE - 0.1, y, { side: 'louvre', top: 'greySteel' });
  // the terrace: paving under the pergola, a railing at the box's edge
  m.slab(pts([[0.3, 15.2], [20.3, 15.2], [20.3, V - 0.3], [0.3, V - 0.3]]), ROOF + 0.02, 'iasPaving', { along: ALONG });
  m.thin(() => {
    rail([[0.4, 15.4], [0.4, V - 0.4], [20.3, V - 0.4]], PAR - 0.3);
    // the sloping grille along the slanted east end
    const e0 = [34.3, 5.0], e1 = [30.75, 21.3], out = 1.0, n = [0.977, 0.213];
    const lo = p => P(p[0] + n[0] * out, 23.9, p[1] + n[1] * out), hi = p => P(p[0], EDGE - 0.05, p[1]);
    m.face([lo(e1), lo(e0), hi(e0), hi(e1)], 'chemistryGrille', [[16.7, 0], [0, 0], [0, 2.6], [16.7, 2.6]]);
    m.face([hi(e1), hi(e0), lo(e0), lo(e1)], 'chemistryGrille', [[16.7, 2.6], [0, 2.6], [0, 0], [16.7, 0]]);
    // the pergola: girders every 1.85 m, slats every 0.3 m, an edge beam, two posts
    for (let u = 1.75; u <= 20.31; u += 1.856) m.beam(P(u, 25.85, 15.2), P(u, 25.85, 21.3), 0.1, 0.25, 'darkSteel');
    for (let u = 1.9; u < 20.3; u += 0.3) m.beam(P(u, 25.97, 15.2), P(u, 25.97, 21.3), 0.04, 0.06, 'greySteel', { ends: false });
    m.beam(P(1.75, 25.85, 21.3), P(20.3, 25.85, 21.3), 0.12, 0.3, 'darkSteel');
    m.beam(P(1.75, 25.85, 15.2), P(1.75, 25.85, 21.3), 0.12, 0.3, 'darkSteel');
    for (const u of [4.8, 18.7]) m.tube(P(u, ROOF, 21.0), P(u, 25.7, 21.0), 0.06, 'greySteel', 8);
  });
}

// ---------------------------------------------------------------- ground cover
m.ground.push({ cls: 'slab', poly: pts([[-6.0, V], [19.0, V], [19.0, V + 4.5], [-6.0, V + 4.5]]) });           // the broad steps
m.ground.push({ cls: 'paving', poly: pts([[-17.0, V], [-6.0, V], [-6.0, V + 4.6], [-17.0, V + 4.6]]) });       // the bastion
m.ground.push({ cls: 'paving', poly: pts([[-14.0, 0.3], [0, 0.3], [0, V], [-6.0, V], [-6.0, V + 1.0], [-14.0, V + 1.0]]) });   // the plinth west, café seats
m.ground.push({ cls: 'paving', poly: pts([[19.0, V], [40.6, V], [40.6, V + 4.25], [19.0, V + 4.25]]) });
m.ground.push({ cls: 'paving', poly: pts([[U, 0.4], [40.8, 0.4], [40.8, V], [U, V]]) });

export default m;
