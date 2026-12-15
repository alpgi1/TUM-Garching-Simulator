// zei.mjs: the Center for Energy and Information (ZEI), Lichtenbergstraße 4a (TUM, completed 2017), modelled by hand.
// Form, sizes and sources: docs/buildings/zei.md. Heights are world metres (470 m above sea level = 0).
//
// A deep-blue box of a ground floor and two upper floors, clad in glossy panels with light joints about a metre apart, with
// ribbon windows in light frames; the ground floor in light grey panels and a dark curtain wall, under a dark band. A
// set-back top storey on the northern half, an atrium roof with skylights in the middle, and a steel louvre canopy on posts
// about 1.3 m over the parapet: a U round the atrium roof, cantilevered 4 m over the south face, with rows of solar panels
// on its southern part. Laid out in a frame turned like the campus grid: origin at the north-west corner, u along the north
// face (bearing 98.1 degrees, about east), v at right angles (about south), in metres.
import { Model, DEG } from './kit.mjs';

const m = new Model('zei', { replaces: ['DEBY_LOD2_105263801'] });

const A = 8.13 * DEG, C = Math.cos(A), S = Math.sin(A);
const w = (u, v) => [-11.8 + u * C - v * S, -499.7 + u * S + v * C];
const P = (u, y, v) => { const [x, z] = w(u, v); return [x, y, z]; };
const local = (x, z) => [(x + 11.8) * C + (z + 499.7) * S, -(x + 11.8) * S + (z + 499.7) * C];
const rect = (u0, v0, u1, v1) => [w(u0, v0), w(u1, v0), w(u1, v1), w(u0, v1)];        // clockwise on the map

const U = 36.5, V = 40.3;                          // the box (LoD2 and the laser agree)
const FOOT = 0.8, SILL = 4.25;                     // walls start below the ground (4.3-4.45); doors reach down into it
// the ground floor: glazing 4.4-6.7 with a transom pane up to the blue, light panels up to 7.0 under a dark band (photos)
const GLASS0 = 4.4, GLASS1 = 6.7, GFTOP = 7.0, BLUE = 7.33;
const PARA = 17.7, ROOF = 16.9;                    // parapet (laser and photo) and roof (laser)
const R1 = [9.4, 11.3], R2 = [13.45, 15.4];        // window rows on floors 1 and 2 (MEP photo, solved camera)
const PANE = 1.16;                                 // the ribbon windows' panes
// the light horizontal joints of the blue panels (photo; the window sills and heads are on joints)
const JOINTS = [8.36, 9.4, 10.35, 11.3, 12.4, 13.45, 14.4, 15.4, 16.5];
const DG = [3.85, 2.2, 34.3, 17.8], DGROOF = 21.5, DGTOP = 21.9;     // the top storey (laser, aerial photo)

/** A wall from frame point a to b (outside to the left of a -> b on the map). */
const wallF = (a, b, y0, y1, mat, openings = [], o = {}) => m.wall([w(...a), w(...b)], y0, y1, mat, { openings, ...o });
const outward = (a, b) => { const du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv); return { t: [du / L, dv / L], n: [dv / L, -du / L], L }; };
/** A flat upright strip on the face of a -> b, s0..s1 along it, d in front (joints laid on a wall). */
function strip(a, b, s0, s1, y0, y1, mat = 'mensaAlu', d = 0.015) {
  const { t, n } = outward(a, b), q = s => [a[0] + t[0] * s + n[0] * d, a[1] + t[1] * s + n[1] * d];
  const [p0, p1] = [w(...q(s0)), w(...q(s1))];
  m.face([[p1[0], y0, p1[1]], [p0[0], y0, p0[1]], [p0[0], y1, p0[1]], [p1[0], y1, p1[1]]], mat, [[s1 - s0, 0], [0, 0], [0, y1 - y0], [s1 - s0, y1 - y0]]);
}
/** Ribbon windows: one opening per span [s0, s1] and row. */
const ribbons = (spans, rows, mat = 'zeiWindow') => spans.flatMap(([s0, s1]) => rows.map(([y0, y1]) => ({ s0, s1, y0, y1, depth: 0.12, mat, side: 'mensaAlu' })));
/**
 * The ground floor of a face: glazed spans (curtain wall from 4.4 up to the blue, a frame at 6.7 under the transom pane),
 * doors cut into them, and the dark band over the light panels everywhere else.
 */
function ground(L, glazed, doors = []) {
  const out = [], cuts = [];
  for (const [s0, s1] of glazed) {
    const ds = doors.filter(([d0, d1]) => d0 >= s0 && d1 <= s1).sort((p, q) => p[0] - q[0]);
    let s = s0;
    for (const [d0, d1] of ds) {
      if (d0 > s + 1e-3) out.push({ s0: s, s1: d0, y0: GLASS0, y1: BLUE, depth: 0.15, mat: 'zeiCurtain', side: 'darkSteel' });
      out.push({ s0: d0, s1: d1, y0: SILL, y1: GLASS1, depth: 0.15, mat: 'glassDoor', side: 'darkSteel' });
      out.push({ s0: d0, s1: d1, y0: GLASS1, y1: BLUE, depth: 0.15, mat: 'zeiCurtain', side: 'darkSteel' });
      s = d1;
    }
    if (s1 > s + 1e-3) out.push({ s0: s, s1, y0: GLASS0, y1: BLUE, depth: 0.15, mat: 'zeiCurtain', side: 'darkSteel' });
    cuts.push([s0, s1]);
  }
  // the dark band between the light panels and the blue
  let s = 0;
  for (const [s0, s1] of cuts.sort((p, q) => p[0] - q[0])) { if (s0 > s + 1e-3) out.push({ s0: s, s1: s0, y0: GFTOP, y1: BLUE, depth: 0.06, mat: 'darkSteel', side: 'darkSteel' }); s = s1; }
  if (L > s + 1e-3) out.push({ s0: s, s1: L, y0: GFTOP, y1: BLUE, depth: 0.06, mat: 'darkSteel', side: 'darkSteel' });
  return out;
}
/** The light joints of a face: every joint height, broken where a window crosses it; the flashings at the blue's foot and top. */
function joints(a, b, wins) {
  const { L } = outward(a, b);
  for (const y of JOINTS) {
    const cut = wins.filter(o => o.y0 + 0.05 < y && o.y1 - 0.05 > y).map(o => [o.s0, o.s1]).sort((p, q) => p[0] - q[0]);
    let s = -0.02;
    for (const [s0, s1] of cut) { if (s0 > s + 0.05) strip(a, b, s, s0, y - 0.02, y + 0.02); s = Math.max(s, s1); }
    if (L + 0.02 > s + 0.05) strip(a, b, s, L + 0.02, y - 0.02, y + 0.02);
  }
  strip(a, b, -0.03, L + 0.03, BLUE - 0.03, BLUE + 0.04, 'mensaAlu', 0.03);
  strip(a, b, -0.03, L + 0.03, PARA - 0.09, PARA, 'mensaAlu', 0.03);
}

// ---------------------------------------------------------------- the box
// South face (from the south-east corner west, s = U - u): ribbons on both floors from the east corner to about a third of
// the way (the lower one ends a pane earlier), one window on floor 2 near the west end; on the ground floor the curtain
// wall of the entrance and the forum (u 18-33) with two doors, light panels at both ends (photos MEP and 5414_1).
const FACES = { south: [[U, V], [0, V]], east: [[U, 0], [U, V]], north: [[0, 0], [U, 0]], west: [[0, V], [0, 0]] };
{
  const [a, b] = FACES.south, wins = [...ribbons([[0, 18 * PANE]], [R1]), ...ribbons([[0, 19 * PANE], [U - 8.3, U - 5.8]], [R2])];
  wallF(a, b, FOOT, BLUE, 'zeiPanel', ground(U, [[U - 33.0, U - 18.0]], [[U - 30.0, U - 29.0], [U - 27.0, U - 26.0]]));
  wallF(a, b, BLUE, PARA, 'zeiBlue', wins, { v0: BLUE });
  m.thin(() => joints(a, b, wins));
}
// East face (from the north-east corner south, s = v): the ribbons turn the south-east corner for four panes; further north
// a ribbon on each floor (MEP photo; the construction photo 5414_0 shows the openings); on the ground floor light panels
// at the south end and glazing with a door in the middle. North of v 14 no photo: ribbons as on the west face.
{
  const [a, b] = FACES.east, wins = ribbons([[V - 4 * PANE, V], [15.2, 15.2 + 13 * PANE], [2.0, 2.0 + 10 * PANE]], [R1, R2]);
  wallF(a, b, FOOT, BLUE, 'zeiPanel', ground(V, [[14.0, 30.0]], [[22.0, 24.0]]));
  wallF(a, b, BLUE, PARA, 'zeiBlue', wins, { v0: BLUE });
  m.thin(() => joints(a, b, wins));
}
// North face: no photo. Offices: ribbons on both upper floors, ground-floor windows and a door to the footpath.
{
  const [a, b] = FACES.north, wins = ribbons([[1.43, 1.43 + 29 * PANE]], [R1, R2]);
  wallF(a, b, FOOT, BLUE, 'zeiPanel', [...ribbons([[1.43, 1.43 + 13 * PANE], [20.0, 20.0 + 13 * PANE]], [[5.0, 6.95]]),
    { s0: 17.3, s1: 19.3, y0: SILL, y1: GLASS1, depth: 0.15, mat: 'glassDoor', side: 'darkSteel' },
    { s0: 0, s1: U, y0: GFTOP, y1: BLUE, depth: 0.06, mat: 'darkSteel', side: 'darkSteel' }]);
  wallF(a, b, BLUE, PARA, 'zeiBlue', wins, { v0: BLUE });
  m.thin(() => joints(a, b, wins));
}
// West face (from the south-west corner north, s = V - v): no photo. As the east face without the corner windows (the photo
// shows the south face's west end closed): glazing on the ground floor and ribbons along the wing and the northern block.
{
  const [a, b] = FACES.west, wins = ribbons([[V - 15.2 - 13 * PANE, V - 15.2], [V - 2.0 - 10 * PANE, V - 2.0]], [R1, R2]);
  wallF(a, b, FOOT, BLUE, 'zeiPanel', ground(V, [[V - 30.0, V - 14.0]]));
  wallF(a, b, BLUE, PARA, 'zeiBlue', wins, { v0: BLUE });
  m.thin(() => joints(a, b, wins));
}
m.foot.push(rect(0, 0, U, V));
// a light well about 4 m deep along the north face (laser: 0.1-0.5 just outside the wall from u 4 to 25), here covered by a
// grating level with the path
m.slab(rect(0.3, -1.4, 28.0, -0.02), 4.46, 'chemistryGrille', { along: A });
// the roof over everything at 16.9 with the parapet and its light coping
m.roof(rect(0, 0, U, V), ROOF, PARA - ROOF, { top: 'frm2Membrane', wall: 'frm2Membrane', cap: 'mensaAlu', t: 0.3 });

// ---------------------------------------------------------------- on the roof
// The top storey: blue panels with a glass band all round (the photo shows glass at its east face's north end above the
// parapet); flat roof with two square skylights and a few vents (aerial photo).
{
  const [u0, v0, u1, v1] = DG, ring = [[u0, v1], [u0, v0], [u1, v0], [u1, v1]];
  for (let i = 0; i < 4; i++) {
    const a = ring[i], b = ring[(i + 1) % 4], { L } = outward(a, b);
    wallF(a, b, ROOF, DGTOP, 'zeiBlue', ribbons([[0.8, L - 0.8]], [[17.95, 20.9]]), { v0: ROOF });
    m.thin(() => { strip(a, b, -0.03, L + 0.03, DGTOP - 0.09, DGTOP, 'mensaAlu', 0.03); strip(a, b, -0.02, L + 0.02, 20.88, 20.92); });
  }
  m.roof(rect(u0, v0, u1, v1), DGROOF, DGTOP - DGROOF, { top: 'frm2Membrane', wall: 'frm2Membrane', cap: 'mensaAlu', t: 0.25 });
  for (const [a0, b0, a1, b1] of [[11.6, 8.5, 13.7, 11.0], [22.0, 8.5, 24.1, 11.0]]) m.block(rect(a0, b0, a1, b1), DGROOF, DGROOF + 0.4, { side: 'mensaAlu', top: 'physicsSky' });
}
m.thin(() => {
  for (const [u, v] of [[23.4, 5.8], [23.4, 12.1], [23.3, 15.6], [8.6, 14.3]]) m.block(rect(u - 0.45, v - 0.35, u + 0.45, v + 0.35), DGROOF, DGROOF + 1.0, { side: 'greySteel', top: 'darkSteel' });
  for (const u of [4.9, 6.1, 7.3]) m.block(rect(u - 0.25, 2.65, u + 0.25, 3.15), DGROOF, DGROOF + 0.7, { side: 'greySteel', top: 'darkSteel' });
  // the atrium roof: eight square skylights in two rows and two narrow roof lights along its west side
  for (const [a0, a1] of [[15.1, 17.2], [18.5, 20.7], [21.9, 24.1], [25.4, 27.6]]) for (const [b0, b1] of [[21.0, 23.3], [24.3, 26.6]])
    m.block(rect(a0, b0, a1, b1), ROOF, ROOF + 0.4, { side: 'mensaAlu', top: 'physicsSky' });
  for (const u of [6.0, 8.5]) m.block(rect(u - 0.2, 18.3, u + 0.2, 30.0), ROOF, ROOF + 0.3, { side: 'mensaAlu', top: 'miRoofGlass' });
});

// ---------------------------------------------------------------- the louvre canopy
// Light steel: north-south beams every 3.35 m (laser: tops 19.3-19.5) with edge members, cross beams, a front edge 4 m
// south of the south face, and slats running east-west (laser: 19.0), about 0.45 m apart (the photo shows them closer than
// the laser can), on posts over the roof. Over the south wing it spans the full width; over the side wings (u 0-5.1 and
// 31.3-36.5) it reaches back to the top storey.
// Solar panels in two blocks of five rows on the south wing part, tilted to the south (laser: 19.5 to 20.3).
m.thin(() => {
  const FRONT = 44.3, WREAR = 18.8, EREAR = 17.75, MREAR = 31.4, FIN = 18.985;
  const UB = Array.from({ length: 11 }, (_, k) => 1.65 + 3.35 * k);
  const rear = u => (u < 5.2 ? WREAR : u > 31.2 ? EREAR : MREAR);
  for (const u of [0.1, ...UB, U - 0.1]) m.beam(P(u, 19.2, rear(u)), P(u, 19.2, FRONT), 0.12, 0.5, 'mensaAlu');
  m.beam(P(-0.05, 19.33, FRONT), P(U + 0.05, 19.33, FRONT), 0.16, 0.34, 'mensaAlu');
  for (const v of [38.75, MREAR]) m.beam(P(0.1, 19.25, v), P(U - 0.1, 19.25, v), 0.1, 0.3, 'mensaAlu', { ends: false });
  for (const [u0, u1, v] of [[0.1, 5.1, 24.9], [31.3, U - 0.1, 24.9], [0.1, 5.1, WREAR], [31.3, U - 0.1, EREAR]]) m.beam(P(u0, 19.25, v), P(u1, 19.25, v), 0.1, 0.3, 'mensaAlu', { ends: false });
  // slats: 0.35 m blades turned 30 degrees, their south edges up (from above they nearly close, as in the aerial photo)
  const fin = (u0, u1, v) => {
    const a = 0.175 * Math.cos(30 * DEG), b = 0.175 * Math.sin(30 * DEG);
    const q = [P(u0, FIN - b, v - a), P(u1, FIN - b, v - a), P(u1, FIN + b, v + a), P(u0, FIN + b, v + a)], L = u1 - u0;
    m.face([q[0], q[3], q[2], q[1]], 'whiteSteel', [[0, 0], [0, 0.35], [L, 0.35], [L, 0]]);       // the upper side
    m.face(q, 'whiteSteel', [[0, 0], [L, 0], [L, 0.35], [0, 0.35]]);                                // the underside
  };
  for (let v = MREAR + 0.3; v < FRONT - 0.15; v += 0.45) fin(0.1, U - 0.1, v);
  for (let v = WREAR + 0.3; v < MREAR - 0.1; v += 0.45) fin(0.1, 5.1, v);
  for (let v = EREAR + 0.3; v < MREAR - 0.1; v += 0.45) fin(31.3, U - 0.1, v);
  // posts on the roof, under the beams
  const post = (u, v) => m.beam(P(u, ROOF, v), P(u, 18.95, v), 0.14, 0.14, 'mensaAlu', { ends: false });
  for (const u of UB) { post(u, 39.6); post(u, 32.0); }
  for (const u of [1.65, 5.0]) { post(u, 25.0); post(u, 19.3); }
  for (const u of [31.8, 35.15]) { post(u, 25.0); post(u, 18.3); }
  // solar panels: top and underside of each row
  for (const [u0, u1] of [[4.8, 20.6], [22.1, 31.6]]) for (let k = 0; k < 5; k++) {
    const vH = 32.2 + 1.75 * k, vL = vH + 1.3, y = (x, z) => 20.25 - 0.75 * (local(x, z)[1] - vH) / 1.3, poly = rect(u0, vH, u1, vL);
    m.slab(poly, y, 'solar', { along: A });
    m.slab(poly, (x, z) => y(x, z) - 0.04, 'darkSteel', { down: true });
  }
});

// ---------------------------------------------------------------- at the street
// The grey sign stele by the pavement south-east of the building, about 2.6 m tall (MEP photo, solved camera), and three
// banner flags on poles on the lawn east of it (blue, the TUM one first).
m.box([25.15, 5.4, -437.15], [0.45, 3.0, 0.25], 'concrete', 8.13);
m.thin(() => {
  for (const [x, z] of [[26.3, -441.2], [26.45, -443.6], [26.6, -446.0]]) {
    m.column(x, z, 0.05, 4.0, 10.4, 'mensaAlu', 6);
    const [dx, dz] = [-0.5 * C, -0.5 * S];
    m.box([x + dx, 8.55, z + dz], [0.9, 2.7, 0.02], 'blue', 8.13);
  }
});

// ---------------------------------------------------------------- ground cover
// Large concrete slabs along the south face under the canopy, and in front of the curtain wall out to the benches and the
// charging posts (photos 5414_1 and MEP; OSM benches and charging station at v 46-48)
m.ground.push({ cls: 'paving', poly: [w(-1.0, V), w(37.5, V), w(37.5, 44.3), w(-1.0, 44.3)] });
m.ground.push({ cls: 'paving', poly: [w(12.0, 44.3), w(37.5, 44.3), w(37.5, 48.0), w(12.0, 48.0)] });
// the paved fire-brigade access and bicycle stands along the east face (aerial photo 2025, MEP photo)
m.ground.push({ cls: 'paving', poly: [w(36.5, -2.5), w(43.5, -2.5), w(43.5, 44.3), w(36.5, 44.3)] });

export default m;
