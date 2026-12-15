// frm2gate.mjs: FRM II's gate building (UYE gate and UYG gate extension, TUM building 5207), the way in to the reactor
// site: a single-storey pavilion under a flat roof that overhangs it by about 2 m all round, with a glazed roof light. The
// fence (reactorfence.mjs) runs into its north wall near the north-west corner and into its south wall near the south-east
// corner, so its west and south faces are public and its north and east faces look into the site.
//
// Roof, edge and roof light from the laser and the aerial photo, the walls on LoD2 107614301. No ground photo is known: the
// faces (light panels, windows to the car park and the vehicle gate, the glass entrance on the west where OpenStreetMap has
// it) are a guess. See docs/buildings/frm2-gate.md. Heights are world metres (470 m above sea level = 0).
//
// Laid out in the building's own frame: u along its long side (compass 8.3 degrees, about north), v across it (about east),
// in metres from the roof's south-west corner.
import { Model, DEG } from './kit.mjs';

const m = new Model('frm2gate', { replaces: ['DEBY_LOD2_107614301', 'DEBY_LOD2_31360854'] });
const O = [351.5, -388], B = 8.3 * DEG, G = 4.35, FOOT = G - 3.6;        // ground 4.3-4.4
const W = (u, v) => [O[0] + u * Math.sin(B) + v * Math.cos(B), O[1] - u * Math.cos(B) + v * Math.sin(B)];
const Wp = pts => pts.map(([u, v]) => W(u, v));
const P = (u, v, y) => { const [x, z] = W(u, v); return [x, y, z]; };

// the walls (LoD2 107614301) and the roof (LoD2 31360854; laser: top 8.05-8.15, the edge from about 7.9)
const U0 = 1.82, U1 = 27.3, V0 = 2.17, V1 = 13.19, SOFFIT = 7.62, ROOF = 8.08, EDGE = 8.2;
const RU = 29.1, RV = 15.46;

// ---------------------------------------------------------------- walls
// light panels; windows from 0.9 m to the soffit band; doors at full height. s runs along each wall from
// the corner it starts at; the fence meets the north wall at s 1.0-1.4 and the south wall at s 0.3-0.7.
const WIN = (s0, s1) => ({ s0, s1, y0: G + 0.9, y1: SOFFIT - 0.45, depth: 0.12, mat: 'frm2gateGlass', side: 'greySteel', sill: 'greySteel' });
const DOOR = (s0, s1) => ({ s0, s1, y0: G - 0.05, y1: SOFFIT - 0.45, depth: 0.15, mat: 'frm2gateGlass', side: 'greySteel', sill: 'darkConcrete' });
const FACES = [
  // west, to the car park: the entrance with the guard (OSM entrance at u 12.6) between two long windows
  { path: [[U0, V0], [U1, V0]], openings: [WIN(0.9, 9.6), DOOR(9.9, 12.3), WIN(12.6, 24.5)] },
  // north, into the site past the fence
  { path: [[U1, V0], [U1, V1]], openings: [WIN(2.4, 6.3), WIN(6.6, 10.2)] },
  // east, into the site: windows and the way through
  { path: [[U1, V1], [U0, V1]], openings: [WIN(1.0, 9.5), DOOR(10.6, 13.0), WIN(13.3, 24.6)] },
  // south, to the vehicle gate: the guard's window
  { path: [[U0, V1], [U0, V0]], openings: [WIN(1.3, 10.1)] },
];
for (const f of FACES) m.wall(Wp(f.path), FOOT, SOFFIT, 'whitePanel', { openings: f.openings });

// ---------------------------------------------------------------- the roof
// a white edge all round from the soffit to a low upstand; the underside white; the roof itself light grey (aerial photo)
const RING = Wp([[0, 0], [RU, 0], [RU, RV], [0, RV]]);
m.slab(RING, SOFFIT, 'white', { down: true });
m.wall(RING, SOFFIT, EDGE, 'white', { closed: true });
m.roof(RING, ROOF, EDGE - ROOF, { top: 'frm2Membrane', wall: 'white', cap: 'white', t: 0.3 });

m.thin(() => {
  // the roof light (aerial photo: white frames, 7 by 2 panes; laser: top about 8.95)
  const SK = [[11, 4], [16, 4], [16, 11], [11, 11]], TOPY = 8.95;
  m.wall(Wp(SK), ROOF, TOPY - 0.08, 'white', { closed: true });
  m.wall(Wp(SK), TOPY - 0.08, TOPY, 'greySteel', { closed: true });
  m.face([P(11, 4, TOPY), P(11, 11, TOPY), P(16, 11, TOPY), P(16, 4, TOPY)], 'frm2gateSkylight', [[0, 0], [7, 0], [7, 5], [0, 5]]);
  // two vents (aerial photo)
  for (const [u, v] of [[24.05, 2.6], [6.4, 5.65]]) { const [x, z] = W(u, v); m.box([x, ROOF + 0.3, z], [0.5, 0.6, 0.5], 'greySteel', 8.3); }
});

// ---------------------------------------------------------------- footprint and ground
m.foot.push(Wp([[U0, V0], [U1, V0], [U1, V1], [U0, V1]]));
// paving under the overhang
for (const q of [[[0, 0], [RU, 0], [U1, V0], [U0, V0]], [[RU, 0], [RU, RV], [U1, V1], [U1, V0]], [[RU, RV], [0, RV], [U0, V1], [U1, V1]], [[0, RV], [0, 0], [U0, V0], [U0, V1]]]) {
  m.ground.push({ cls: 'paving', poly: Wp(q) });
}

export default m;
