// mll.mjs: the Maier-Leibnitz-Laboratorium (MLL), the accelerator laboratory of LMU and TUM at Am Coulombwall 6, with the
// annexes round it, modelled by hand; and in the same file its neighbour to the north, the Chair of Urban Water Systems
// Engineering at Am Coulombwall 3 (`sww`). Form, sizes and sources: docs/buildings/mll.md and docs/buildings/sww.md.
// Heights are world metres (470 m above sea level = 0).
//
// The MLL: a two-storey block of storey-high precast panels in light exposed-aggregate concrete, 1.6 m wide. On its west
// front the panels run from the ground to the roof at the north end (a roller door in them) and at the south corner;
// between, a band of panels under the roof edge, a set-back window band, a second band of panels and under it the glazed
// ground floor 1.5 m back, with the entrance and its hanging canopy. A sunken court in the roof. South of it the lower hall
// in light corrugated sheet; east of it a lower annex in steps, the garages and the UCN hut under red sheet roofs; north of
// it the yard with two long white tanks (most likely the insulating gas of the tandem accelerator), a red-roofed cabin, a
// white container and a shed.
import { Model, offset } from './kit.mjs';

/** The plan's own frame: u along bearing 98.1 degrees from origin o, v at right angles to the south. */
function frameAt(o, deg) {
  const A = deg * Math.PI / 180, E = [Math.cos(A), Math.sin(A)], S = [-Math.sin(A), Math.cos(A)];
  const W = (u, v) => [o[0] + u * E[0] + v * S[0], o[1] + u * E[1] + v * S[1]];
  return {
    A, E, S, W,
    Wp: r => r.map(p => W(...p)),
    at: (u, v, y) => { const p = W(u, v); return [p[0], y, p[1]]; },
    rect: (u0, v0, u1, v1) => [W(u0, v0), W(u1, v0), W(u1, v1), W(u0, v1)],     // clockwise on the map
    U: (x, z) => (x - o[0]) * E[0] + (z - o[1]) * E[1],
    V: (x, z) => (x - o[0]) * S[0] + (z - o[1]) * S[1],
  };
}

/** A straight wall from a to b (frame points), its outside on the left: P(s, y, d) is s along, at y, d behind the face. */
function frameOf(F, a, b) {
  const pa = F.W(...a), pb = F.W(...b), len = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]), t = [(pb[0] - pa[0]) / len, (pb[1] - pa[1]) / len], n = [t[1], -t[0]];
  return { pa, pb, len, P: (s, y, d = 0) => [pa[0] + t[0] * s - n[0] * d, y, pa[1] + t[1] * s - n[1] * d] };
}

/** A flat plate on such a wall from s0 to s1 and y0 to y1, d behind its face (negative: in front), facing out. */
function plate(m, f, s0, s1, y0, y1, d, mat) {
  m.face([f.P(s1, y0, d), f.P(s0, y0, d), f.P(s0, y1, d), f.P(s1, y1, d)], mat, [[s1 - s0, 0], [0, 0], [0, y1 - y0], [s1 - s0, y1 - y0]]);
}

/** A face whose normal is turned towards `want` (a world direction). */
function faceOn(m, pts, mat, uvs, want) {
  const [a, b, c] = pts, n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
  if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) m.face(pts.slice().reverse(), mat, uvs && uvs.slice().reverse());
  else m.face(pts, mat, uvs);
}

// ================================================================ the MLL
const m = new Model('mll', { replaces: ['DEBY_LOD2_5323124', 'DEBY_LOD2_5323125', 'DEBY_LOD2_5323151', 'DEBY_LOD2_5323150', 'DEBY_LOD2_5323149'] });
// from the main block's north-west corner; its north face runs along bearing 98.2 degrees, its west face along 7.98
const F = frameAt([710.8, -635.6], 8.1), { W, Wp, at, rect } = F;

const L = 58.3, D = 48.3;                      // the main block: u 0-L, v 0-D (LoD2, laser)
const G = 4.25, FOOT = G - 3.6;                // the ground all round (laser 4.2-4.3) and where walls start
const ROOF = 13.2, TOP = 13.65;                // roof membrane and the top of the coping
const GF = 6.9, WIN = [8.5, 11.45];            // the soffit over the ground floor; the window band (photo from the west, posed)
const BAND = [12.8, 46.4];                     // v range of the banded part of the west front; panels run full height outside it
const RECESS = 1.5;                            // how far the ground floor's glass sits back
const PANEL = 'mllAggregate';

/** A box on the frame: u0-u1, v0-v1, y0-y1. */
const box = (u0, v0, u1, v1, y0, y1, side, top = side) => m.block(rect(u0, v0, u1, v1), y0, y1, { side, top });

// ---------------------------------------------------------------- the main block
// the west front, from the south corner to the north (s = D - v); the panel joints every 1.6 m from the north corner
{
  const f = frameOf(F, [0, D], [0, 0]), s = v => D - v;
  m.wall([f.pa, f.pb], FOOT, TOP, PANEL, {
    u0: -(D - 30 * 1.6),
    openings: [
      { s0: s(6.15), s1: s(1.7), y0: G - 0.3, y1: G + 3.0, depth: 0.12, mat: 'mllRoller', side: PANEL },
      { s0: s(BAND[1]), s1: s(BAND[0]), y0: G - 0.3, y1: GF, depth: RECESS, mat: 'none', side: PANEL, sill: PANEL },
      { s0: s(BAND[1]), s1: s(BAND[0]), y0: WIN[0], y1: WIN[1], depth: 0.45, mat: 'mllWindow', side: PANEL, sill: 'greySteel' },
    ],
  });
  // behind the arcade (photo of the entrance): glass between dark sill panels and a dark band of louvres under the soffit,
  // and the entrance (OpenStreetMap entrance at v 16.7) of glass doors; dark columns in the glass line
  const DOOR = [16.6, 19.8], SILL = G + 0.85, HEAD = G + 2.1;
  for (const [v0, v1] of [[BAND[0], DOOR[0]], [DOOR[1], BAND[1]]]) {
    plate(m, f, s(v1), s(v0), G - 0.3, SILL, RECESS, 'black');
    plate(m, f, s(v1), s(v0), SILL, HEAD, RECESS, 'mllGlassGF');
  }
  plate(m, f, s(DOOR[1]), s(DOOR[0]), G - 0.3, HEAD, RECESS, 'glassDoor');
  plate(m, f, s(BAND[1]), s(BAND[0]), HEAD, GF, RECESS, 'black');
  for (const v of [DOOR[1], 26.4, 33.6, 40.0]) m.block(rect(RECESS - 0.3, v - 0.18, RECESS, v + 0.18), G - 0.3, GF, { side: 'black', top: null });
  // the canopy over the entrance, 2.2 m deep, hung from the band above on two rods (laser: top 6.8, v 16.6-19.75); its
  // lettering "BESCHLEUNIGERLABORATORIUM" is not drawn
  m.thin(() => {
    m.block(rect(-2.2, 16.6, 0, 19.75), 6.55, 6.8, { side: 'mensaAlu', top: 'mensaAlu', bottom: 'mensaAlu' });
    for (const v of [16.75, 19.6]) m.tube(at(-2.05, v, 6.8), at(0, v, 8.3), 0.025, 'greySteel', 6);
  });
}
// the north front: panels, one steel door to the yard
m.wall(Wp([[0, 0], [L, 0]]), FOOT, TOP, PANEL, { u0: 0, openings: [{ s0: 38.6, s1: 39.8, y0: G - 0.3, y1: G + 2.3, depth: 0.1, mat: 'greySteel', side: PANEL }] });
// the east front: hidden by the annex, the garages and the hut up to their roofs
m.wall(Wp([[L, 0], [L, D]]), FOOT, TOP, PANEL);
// the south front (s = L - u): the window band of the west front turns the corner (assumed); a door to the yard
m.wall(Wp([[L, D], [0, D]]), FOOT, TOP, PANEL, {
  u0: -(L - 36 * 1.6),
  openings: [
    { s0: L - 20.5, s1: L - 1.9, y0: WIN[0], y1: WIN[1], depth: 0.45, mat: 'mllWindow', side: PANEL, sill: 'greySteel' },
    { s0: L - 12.3, s1: L - 11.1, y0: G - 0.3, y1: G + 2.3, depth: 0.1, mat: 'greySteel', side: PANEL },
  ],
});

// the roof: membrane, coping, the sunken court (LoD2 and laser: floor 8.55, a white rim)
const R = rect(0, 0, L, D), Rin = offset(R, -0.5, true);
const CT = { u0: 16.1, v0: 23.05, u1: 34.2, v1: 37.35 }, C = rect(CT.u0, CT.v0, CT.u1, CT.v1);
const CI = { u0: CT.u0 + 0.45, v0: CT.v0 + 0.45, u1: CT.u1 - 0.45, v1: CT.v1 - 0.45 }, Cin = rect(CI.u0, CI.v0, CI.u1, CI.v1);
const FLOOR = 8.55;
m.slab(Rin, ROOF, 'atomeiRoof', { holes: [C] });
m.slab(R, TOP, 'concrete', { holes: [Rin] });
m.wall(Rin, ROOF, TOP, PANEL, { closed: true, back: true });
m.slab(C, TOP - 0.05, 'whiteSteel', { holes: [Cin] });
m.wall(C, ROOF, TOP - 0.05, 'whiteSteel', { closed: true });
// the court's faces, seen from inside it: a window band on the upper floor (assumed)
for (const [a, b] of [[[CI.u1, CI.v0], [CI.u0, CI.v0]], [[CI.u0, CI.v0], [CI.u0, CI.v1]], [[CI.u0, CI.v1], [CI.u1, CI.v1]], [[CI.u1, CI.v1], [CI.u1, CI.v0]]]) {
  const f = frameOf(F, a, b);
  m.wall([f.pa, f.pb], FLOOR - 0.3, TOP - 0.05, PANEL, { openings: [{ s0: 0.8, s1: f.len - 0.8, y0: 9.4, y1: WIN[1], depth: 0.2, mat: 'mllWindow', side: PANEL, sill: 'greySteel' }] });
}
m.slab(Cin, FLOOR, 'gravel');
m.thin(() => {
  // planting in the court (aerial photo: a green patch in the north-west corner, two planters)
  m.slab(rect(CI.u0 + 0.5, CI.v0 + 0.5, CI.u0 + 6, CI.v0 + 5), FLOOR + 0.03, 'sedum');
  box(24.5, 28.5, 27.5, 30.0, FLOOR, FLOOR + 0.55, 'concrete', 'sedum');
  box(29.0, 31.5, 31.0, 34.5, FLOOR, FLOOR + 0.55, 'concrete', 'sedum');
  // on the roof: a plant box (laser 14.9), a brown skylight strip and a brown box, white hatches (aerial photo)
  box(7.6, 18.4, 14.2, 23.2, ROOF, 14.9, 'ribDark', 'darkSteel');
  box(34.6, 13.4, 36.2, 17.0, ROOF, 13.85, 'mensaRust');
  box(19.8, 40.2, 26.4, 41.8, ROOF, 14.1, 'mensaRust');
  for (const [u, v] of [[15.7, 18.1], [12.2, 24.0], [25.3, 16.7], [12.0, 38.6], [11.7, 42.9], [15.7, 43.9], [23.4, 42.6], [30.9, 44.4]]) box(u - 0.55, v - 0.55, u + 0.55, v + 0.55, ROOF, ROOF + 0.4, 'whiteSteel');
  box(58.0, -1.6, 60.0, -0.4, 8.6, 10.1, 'greySteel');      // a vent on the annex's north step (laser 10.1)
});

// ---------------------------------------------------------------- the south hall
// u 22.2-52.4, v D-78.8, roof 12.0 behind a thin parapet (laser); light corrugated sheet (photo from the west); a roller door
// on the south where the driveway ends, steel doors west and east (assumed)
const SB = { u0: 22.2, u1: 52.4, v1: 78.8 }, SBROOF = 12.0, SBTOP = 12.25;
{
  const e = SB.v1 - D, so = e + (SB.u1 - SB.u0);          // where the south and the west wall begin along the path
  m.wall(Wp([[SB.u1, D], [SB.u1, SB.v1], [SB.u0, SB.v1], [SB.u0, D]]), FOOT, SBTOP, 'ribLight', {
    openings: [
      { s0: 11.7, s1: 12.9, y0: G - 0.3, y1: G + 2.3, depth: 0.08, mat: 'greySteel', side: 'greySteel' },
      { s0: e + (SB.u1 - 44.5), s1: e + (SB.u1 - 38.5), y0: G - 0.3, y1: G + 4.5, depth: 0.12, mat: 'mllRoller', side: 'greySteel' },
      { s0: so + (SB.v1 - 71.2), s1: so + (SB.v1 - 70.0), y0: G - 0.3, y1: G + 2.3, depth: 0.08, mat: 'greySteel', side: 'greySteel' },
    ],
  });
  m.roof(rect(SB.u0, D, SB.u1, SB.v1), SBROOF, SBTOP - SBROOF, { top: 'frm2Membrane', wall: 'ribLight', cap: 'whiteSteel', t: 0.25 });
  m.thin(() => m.slab(rect(35.9, D + 0.3, 38.1, SB.v1 - 0.3), SBROOF + 0.04, 'mensaRoof'));     // the darker strip down the middle
}

// ---------------------------------------------------------------- the east annex, the garages and the UCN hut
/** A flat-roofed part: walls from the foot to the coping, roof y, coping h above it. */
function part(poly, y, h, { side = PANEL, top = 'atomeiRoof', cap = 'concrete', openings = [] } = {}) {
  m.wall([...poly, poly[0]], FOOT, y + h, side, { openings });
  m.roof(poly, y, h, { top, wall: side, cap, t: 0.3 });
}
// the annex in three steps (laser: 8.8, 9.85, 8.8); the light coping on the north and east (aerial photo); a roller door and
// a steel door on the east, one on the north (assumed)
part(rect(57.1, -3.6, 69.7, 0), 8.6, 0.25, { cap: 'whiteSteel', openings: [{ s0: 5.9, s1: 7.1, y0: G - 0.3, y1: G + 2.3, depth: 0.1, mat: 'greySteel', side: PANEL }] });
m.block(rect(55.1, -1.4, 57.1, 0), FOOT, 8.85, { side: PANEL, top: 'atomeiRoof' });
part(rect(L, -0.4, 69.7, 13.6), 9.6, 0.25, { cap: 'whiteSteel', openings: [
  { s0: 11.4 + 4.4, s1: 11.4 + 8.9, y0: G - 0.3, y1: G + 4.0, depth: 0.12, mat: 'mllRoller', side: PANEL },
  { s0: 11.4 + 11.2, s1: 11.4 + 12.4, y0: G - 0.3, y1: G + 2.3, depth: 0.1, mat: 'greySteel', side: PANEL },
] });
part(rect(L, 13.6, 69.7, 18.8), 8.6, 0.25, { top: 'bitumen', cap: 'whiteSteel' });

/** Height of a red sheet roof: mono-pitch or gable, as a function of the map point. */
const GAR = { u0: L, u1: 65.3, v0: 18.8, v1: 26.7, y0: 7.8, y1: 7.3 };
const garY = (x, z) => GAR.y0 + (GAR.y1 - GAR.y0) * (F.U(x, z) - GAR.u0) / (GAR.u1 - GAR.u0);
const HUT = { u0: L, u1: 70.0, v0: 26.7, v1: 55.0, ridge: 64.15, top: 9.15, eave: 7.4 };
const slope = (HUT.top - HUT.eave) / (HUT.ridge - HUT.u0);
const hutY = (x, z) => HUT.top - slope * Math.abs(F.U(x, z) - HUT.ridge);
const ALONG = F.A + Math.PI / 2;               // the sheet's ribs run down the slope

// the garages (OpenStreetMap "garages"): two doors to the paved yard east, a roof sloping east
{
  const g = rect(GAR.u0, GAR.v0, GAR.u1, GAR.v1), e = GAR.u1 - GAR.u0;
  m.wall([...g, g[0]], FOOT, garY, 'ribLight', { openings: [0.5, 4.3].map(s0 => ({ s0: e + s0, s1: e + s0 + 3.2, y0: G - 0.3, y1: G + 2.45, depth: 0.12, mat: 'mllRoller', side: 'greySteel' })) });
  const top = rect(GAR.u0, GAR.v0, GAR.u1 + 0.35, GAR.v1);
  m.slab(top, garY, 'mllRedRoof', { along: ALONG });
  m.thin(() => {
    m.slab(rect(GAR.u1, GAR.v0, GAR.u1 + 0.35, GAR.v1), (x, z) => garY(x, z) - 0.12, 'greySteel', { down: true });
    const e = frameOf(F, [GAR.u1 + 0.35, GAR.v0], [GAR.u1 + 0.35, GAR.v1]), y = GAR.y1 - 0.35 / 7 * 0.5;
    plate(m, e, 0, e.len, y - 0.12, y, 0, 'greySteel');
  });
}
// the UCN hut (OpenStreetMap "UCN-Hütte", NavigaTUM "UCN-Testanlage (Container)"): a gable roof on light sheet walls,
// against the main block's east front; ridge 9.15 north-south (LoD2, laser); doors east (assumed)
{
  const e = frameOf(F, [HUT.u1, HUT.v0], [HUT.u1, HUT.v1]);
  m.wall([e.pa, e.pb], FOOT, HUT.eave, 'ribLight', { openings: [
    { s0: 2.4, s1: 6.4, y0: G - 0.3, y1: G + 3.0, depth: 0.12, mat: 'mllRoller', side: 'greySteel' },
    { s0: 19.0, s1: 20.2, y0: G - 0.3, y1: G + 2.3, depth: 0.08, mat: 'greySteel', side: 'greySteel' },
  ] });
  m.wall(Wp([[HUT.u1, HUT.v1], [HUT.u0, HUT.v1], [HUT.u0, D]]), FOOT, HUT.eave, 'ribLight');
  m.wall(Wp([[HUT.u0, HUT.v0], [HUT.u1, HUT.v0]]), FOOT, HUT.eave, 'ribLight');
  // the gables
  for (const [v, want] of [[HUT.v1, [F.S[0], 0, F.S[1]]], [HUT.v0, [-F.S[0], 0, -F.S[1]]]]) {
    faceOn(m, [at(HUT.u0, v, HUT.eave), at(HUT.u1, v, HUT.eave), at(HUT.ridge, v, HUT.top)], 'ribLight', [[0, 0], [HUT.u1 - HUT.u0, 0], [HUT.ridge - HUT.u0, HUT.top - HUT.eave]], want);
  }
  // the roof, 35 cm over the east wall and the south gable
  const o = 0.35;
  m.slab(rect(HUT.u0, HUT.v0, HUT.ridge, HUT.v1 + o), hutY, 'mllRedRoof', { along: ALONG });
  m.slab(rect(HUT.ridge, HUT.v0, HUT.u1 + o, HUT.v1 + o), hutY, 'mllRedRoof', { along: ALONG });
  m.thin(() => {
    m.slab(rect(HUT.u1, HUT.v0, HUT.u1 + o, HUT.v1 + o), (x, z) => hutY(x, z) - 0.12, 'greySteel', { down: true });
    m.slab(rect(HUT.u0, HUT.v1, HUT.ridge, HUT.v1 + o), (x, z) => hutY(x, z) - 0.12, 'greySteel', { down: true });
    m.slab(rect(HUT.ridge, HUT.v1, HUT.u1, HUT.v1 + o), (x, z) => hutY(x, z) - 0.12, 'greySteel', { down: true });
    const ye = HUT.top - slope * (HUT.u1 + o - HUT.ridge);
    const fe = frameOf(F, [HUT.u1 + o, HUT.v0], [HUT.u1 + o, HUT.v1 + o]);
    plate(m, fe, 0, fe.len, ye - 0.12, ye, 0, 'greySteel');
    for (const [a, b, y0, y1] of [[[HUT.u1 + o, HUT.v1 + o], [HUT.ridge, HUT.v1 + o], ye, HUT.top], [[HUT.ridge, HUT.v1 + o], [HUT.u0, HUT.v1 + o], HUT.top, HUT.eave]]) {
      const pa = at(a[0], a[1], y0), pb = at(b[0], b[1], y1);
      faceOn(m, [pa, pb, [pb[0], y1 - 0.12, pb[2]], [pa[0], y0 - 0.12, pa[2]]], 'greySteel', null, [F.S[0], 0, F.S[1]]);
    }
  });
}

// ---------------------------------------------------------------- the yard north of the block
// two white tanks lying along u, 2.8 m across (laser: tops 7.8, axes at v -13.95 and -10.0; the second moved 10 cm north
// to leave a way past the cabin), on concrete saddles
for (const v of [-13.95, -10.1]) {
  const y = 6.4, r = 1.4;
  m.tube(at(40.4, v, y), at(57.8, v, y), r, 'whiteSteel', 14);
  m.tube(at(40.4, v, y), at(39.6, v, y), r, 'whiteSteel', 14, { caps: true, r1: 0.7 });
  m.tube(at(57.8, v, y), at(58.6, v, y), r, 'whiteSteel', 14, { caps: true, r1: 0.7 });
  for (const u of [42.5, 49.1, 55.7]) box(u - 0.3, v - 0.9, u + 0.3, v + 0.9, G - 0.3, y - 1.0, 'concrete');
}
// a cabin under a red roof, a white 40-foot container and a shed with a roof sloping south (aerial photo; laser 7.9, 7.0,
// 8.2 to 7.2); two containers by the north-west corner (aerial photo of 2025)
box(43.0, -7.95, 51.55, -5.1, FOOT, 7.9, 'greyPanel', 'mllRedRoof');
box(51.55, -7.6, 63.8, -5.1, G - 0.3, 7.0, 'ribLight', 'whiteSteel');
{
  const shed = rect(42.1, -5.1, 54.5, -2.2), y = (x, z) => 8.2 - (F.V(x, z) + 5.1) / 2.9;
  m.wall([...shed, shed[0]], FOOT, y, 'greyPanel', { openings: [{ s0: 12.4 + 2.9 + 5.0, s1: 12.4 + 2.9 + 6.2, y0: G - 0.3, y1: G + 2.2, depth: 0.08, mat: 'greySteel', side: 'greySteel' }] });
  m.slab(shed, y, 'ribDark', { along: F.A });
}
box(11.5, -7.5, 13.95, -1.5, G - 0.3, G + 2.6, 'louvre');
box(13.95, -7.5, 16.4, -1.5, G - 0.3, G + 2.6, 'mllContainer', 'ribDark');
// two light boxes south-west of the block (laser of 2022 and aerial photo)
box(2.2, 51.4, 4.6, 53.6, G - 0.3, G + 2.6, 'whitePanel', 'whiteSteel');
box(8.0, 51.4, 10.8, 53.6, G - 0.3, G + 2.6, 'whitePanel', 'whiteSteel');

// ---------------------------------------------------------------- footprints and ground
m.foot.push(Wp([[0, 0], [L, 0], [L, D], [0, D], [0, BAND[1]], [RECESS, BAND[1]], [RECESS, BAND[0]], [0, BAND[0]]]));
m.foot.push(rect(SB.u0, D, SB.u1, SB.v1));
m.foot.push(Wp([[55.1, -1.4], [57.1, -1.4], [57.1, -3.6], [69.7, -3.6], [69.7, 18.8], [L, 18.8], [L, 0], [55.1, 0]]));
m.foot.push(rect(GAR.u0, GAR.v0, GAR.u1, GAR.v1), rect(HUT.u0, HUT.v0, HUT.u1, HUT.v1));
m.foot.push(rect(42.1, -5.1, 54.5, -2.2), rect(43.0, -7.95, 51.55, -5.1), rect(51.55, -7.6, 63.8, -5.1));
// paving in front of the west front up to where its trees begin, and in the arcade; gravel round the tanks; the paved yard
// east of the garages and the way along the hut (aerial photo)
m.ground.push({ cls: 'paving', poly: rect(-4.6, -1.0, 0, 33.0) }, { cls: 'paving', poly: rect(0, BAND[0], RECESS, BAND[1]) });
m.ground.push({ cls: 'gravel', poly: rect(38.5, -16.5, 64.5, -3.6) }, { cls: 'gravel', poly: rect(38.5, -3.6, 57.1, 0) });
m.ground.push({ cls: 'paving', poly: rect(GAR.u1, GAR.v0, 73.5, 29.0) }, { cls: 'paving', poly: rect(HUT.u1, 29.0, 72.8, 57.0) }, { cls: 'paving', poly: rect(69.7, -3.6, 71.5, GAR.v0) });

export default m;

// ================================================================ the Chair of Urban Water Systems Engineering
// Am Coulombwall 3 (LoD2 5323126, OpenStreetMap way 22998818, NavigaTUM building 5111): a flat-roofed block of a raised
// ground floor and one upper floor over a basement, a set-back top storey along its middle, rows of roof lights, and a
// single-storey entrance hall on the south with steps down to the footway. No photo of it was found: the faces are drawn
// in the plainest likely form (light concrete bands, window ribbons) and marked unsure in docs/buildings/sww.md.
export const sww = new Model('sww', { replaces: ['DEBY_LOD2_5323126'] });
{
  const s = sww, K = frameAt([720.4, -705.4], 8.1), { Wp: Wq, rect: rq } = K;
  const L2 = 59.6, D2 = 20.6, FOOT2 = 0.2;            // u 0-L2, v 0-D2 (LoD2); the ground falls from 4.3 south to 3.8 north
  const RF = 12.7, TP = 12.9, TOPB = { u0: 6.0, v0: 7.1, u1: 45.0, v1: 14.0, roof: 15.05, top: 15.35 };
  const RIB = [[4.45, 4.9], [6.0, 8.1], [9.6, 11.9]];  // basement lights (north only), raised ground floor, upper floor (assumed)
  const ribbons = (len, rows, m0 = 1.2) => rows.map(([y0, y1]) => ({ s0: m0, s1: len - m0, y0, y1, depth: 0.2, mat: 'swwWindow', side: 'concrete', sill: 'greySteel' }));
  // the long faces with rows of windows, the ends closed
  s.wall(Wq([[0, 0], [L2, 0]]), FOOT2, TP, 'concrete', { openings: ribbons(L2, RIB) });
  s.wall(Wq([[L2, 0], [L2, D2]]), FOOT2, TP, 'concrete');
  s.wall(Wq([[L2, D2], [0, D2]]), FOOT2, TP, 'concrete', { openings: ribbons(L2, RIB.slice(1)) });
  s.wall(Wq([[0, D2], [0, 0]]), FOOT2, TP, 'concrete');
  s.roof(rq(0, 0, L2, D2), RF, TP - RF, { top: 'atomeiRoof', wall: 'concrete', cap: 'concrete', t: 0.3 });
  // the top storey: window ribbons on its long faces
  const tb = rq(TOPB.u0, TOPB.v0, TOPB.u1, TOPB.v1), lb = TOPB.u1 - TOPB.u0, db = TOPB.v1 - TOPB.v0;
  s.wall([...tb, tb[0]], RF - 0.3, TOPB.top, 'concrete', { openings: [0, lb + db].map(o => ({ s0: o + 1.2, s1: o + lb - 1.2, y0: 13.3, y1: 14.7, depth: 0.2, mat: 'swwWindow', side: 'concrete', sill: 'greySteel' })) });
  s.roof(tb, TOPB.roof, TOPB.top - TOPB.roof, { top: 'atomeiRoof', wall: 'concrete', cap: 'concrete', t: 0.3 });
  // the entrance hall (aerial photo: the west half under a dark roof, the east half under glass; laser 8.75): glass on
  // the south with the doors at its west end, where the steps come down (OpenStreetMap)
  const P = { u0: 28.5, u1: 44.5, v1: 24.4 }, EG = 5.1;
  {
    s.wall(Wq([[P.u1, D2], [P.u1, P.v1], [P.u0, P.v1], [P.u0, D2]]), FOOT2, 8.75, 'concrete', { openings: [
      { s0: (P.v1 - D2) + (P.u1 - 41.5), s1: (P.v1 - D2) + (P.u1 - 35.2), y0: EG, y1: 8.1, depth: 0.15, mat: 'glassWhite', side: 'greySteel', sill: 'greySteel' },
      { s0: (P.v1 - D2) + (P.u1 - 35.0), s1: (P.v1 - D2) + (P.u1 - 32.8), y0: EG, y1: EG + 2.35, depth: 0.15, mat: 'glassDoor', side: 'greySteel', sill: 'greySteel' },
    ] });
    s.roof(rq(P.u0, D2, 35.2, P.v1), 8.5, 0.25, { top: 'bitumen', wall: 'concrete', cap: 'concrete', t: 0.25 });
    s.roof(rq(35.2, D2, P.u1, P.v1), 8.5, 0.25, { top: 'miRoofGlass', wall: 'concrete', cap: 'concrete', t: 0.25 });
    // steps down from the doors to the footway (OpenStreetMap: steps, incline down, v 23.7-25.8)
    for (let k = 0; k < 4; k++) s.block(rq(32.8, P.v1 + 0.35 * k, 35.0, P.v1 + 0.35 * (k + 1)), FOOT2 + 3.0, EG - 0.17 * (k + 1), { side: 'concrete', top: 'concrete' });
  }
  s.thin(() => {
    // roof lights: a row of glass ones north of the top storey, white domes south of it and over the east end (aerial photo)
    const light = (u, v, top, w = 1.2) => s.block(rq(u - w / 2, v - w / 2, u + w / 2, v + w / 2), RF, RF + 0.35, { side: 'whiteSteel', top });
    for (const u of [11.6, 19.4, 25.9, 32.5, 38.8]) light(u, 5.6, 'glassBlue');
    for (const u of [11.8, 19.4, 25.9, 32.5, 41.3, 47.7, 54.4]) light(u, 14.4, 'whiteSteel');
    for (const v of [2.6, 6.2, 9.7]) for (const u of [38.6, 42.4, 46.0, 49.5, 53.2, 56.7]) if (v < 3 || u > 45) light(u, v, 'whiteSteel');
    // vents on the top storey
    for (const [u, v] of [[21.8, 10.1], [23.0, 10.1], [24.2, 10.1], [21.8, 11.2], [23.0, 11.2]]) s.block(rq(u - 0.4, v - 0.4, u + 0.4, v + 0.4), TOPB.roof, TOPB.roof + 0.6, { side: 'greySteel', top: 'greySteel' });
    s.block(rq(32.1, 11.3, 33.3, 12.5), TOPB.roof, TOPB.roof + 0.35, { side: 'whiteSteel', top: 'whiteSteel' });
  });
  s.foot.push(rq(0, 0, L2, D2), rq(P.u0, D2, P.u1, P.v1));
}
