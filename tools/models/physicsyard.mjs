// physicsyard.mjs: the small buildings round the car park P1 east of Physics III, modelled by hand from the laser points
// (2022), the aerial photo (2025), LoD2 and OpenStreetMap; no photograph of any of them has been found, so their fronts
// are plain readings of their use. Form, sizes and sources: docs/buildings/p1.md, "The neighbours". Heights are world
// metres (470 m above sea level = 0).
//
//   physicsyard            the supply station south of the car park's yard (a long concrete box half sunk into the
//                          slope, a green roof behind a parapet) with two upright tanks and their vaporisers
//   physicsyardcontainer   "TUM Physik Container": two storeys of office modules in two rows south of the station
//   physicsyardbikes       the two bicycle shelters south of Physics I (roofs on posts, open beneath: no footprint)
import earcut from 'earcut';
import { Model, clockwise } from './kit.mjs';

/** A model whose slabs measure their texture coordinates from a point near it (as in physics.mjs). */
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
/** A local frame: u along E, w along its left normal (north here); rect(u0, w0, u1, w1) is clockwise on the map. */
function frame(O, E) {
  const L = Math.hypot(...E), e = [E[0] / L, E[1] / L], n = [e[1], -e[0]];
  const P = (u, w) => [O[0] + e[0] * u + n[0] * w, O[1] + e[1] * u + n[1] * w];
  const U = (x, z) => (x - O[0]) * e[0] + (z - O[1]) * e[1], W = (x, z) => (x - O[0]) * n[0] + (z - O[1]) * n[1];
  const rect = (u0, w0, u1, w1) => [P(u0, w1), P(u1, w1), P(u1, w0), P(u0, w0)];
  return { P, U, W, rect, e, n, yaw: Math.atan2(e[1], e[0]) * 180 / Math.PI, along: Math.atan2(e[1], e[0]) };
}

// the car park's frame (p1.mjs): u east along its long fronts, w north, origin at its south-west corner
const F = frame([667.3, -502.8], [55.1, 7.9]), { P, rect } = F;
const pts = list => list.map(q => P(...q));

// ================================================================ the supply station (LoD2 108698310, OSM 988698314)
// NavigaTUM lists a delivery zone and a truck bay, the house connections, stores, the ventilation plant, waste, a server
// room, toilets and an assembly room. Fair-faced concrete; the roof (laser 7.6) is green, brown in the aerial photo, behind
// a parapet with a light coping (8.0). The yard on the north is at 3.0-3.3; on the south the slope rises from 3.2 at the
// west end to 6.1 at the east end, so the east end is half buried.
export const station = new Local('physicsyard', { replaces: ['DEBY_LOD2_108698310'] }, [690, -480]);
{
  const m = station, S0 = -0.25, S1 = 55.3, SN = -15.2, SS = -25.05, ROOF = 7.6, COPE = 8.0, BASE = -0.5;
  const door = (s0, s1, y0, y1, mat = 'greySteel') => ({ s0, s1, y0, y1, depth: 0.1, mat, side: 'mensaGalv' });
  const grille = (s0, s1, y0, y1) => ({ s0, s1, y0, y1, depth: 0.06, mat: 'louvre', side: 'mensaGalv' });
  // the north front on the yard (s from the west end): steel doors, the truck bay's sectional door, air grilles
  const n = u => u - S0;
  m.wall(pts([[S0, SN], [S1, SN]]), BASE, COPE, 'concrete', { v0: BASE, openings: [
    door(n(5.6), n(6.8), 2.97, 5.1), grille(n(9.0), n(11.5), 5.6, 7.0), door(n(14.2), n(16.0), 3.17, 5.6),
    grille(n(19.5), n(23.0), 4.0, 7.0), door(n(28.0), n(32.0), 3.16, 6.9, 'nmrSiding'), door(n(34.0), n(35.2), 3.17, 5.3),
    grille(n(40.0), n(43.0), 5.6, 7.0), door(n(47.5), n(48.7), 3.26, 5.4), grille(n(51.0), n(53.5), 5.6, 7.0)] });
  // the east end, against the slope
  m.wall(pts([[S1, SN], [S1, SS]]), BASE, COPE, 'concrete', { v0: BASE });
  // the south front over the slope (s from the east end): a door at each paved pad, and beside it an exhaust hood under the
  // coping (laser: 1 m wide, 0.7 m deep, at 7.05-7.5) over a grille
  const s = u => S1 - u;
  m.wall(pts([[S1, SS], [S0, SS]]), BASE, COPE, 'concrete', { v0: BASE, openings: [
    grille(s(40.5), s(39.5), 6.0, 7.0), door(s(38.8), s(37.6), 3.9, 6.0), grille(s(16.4), s(15.4), 6.0, 7.0), door(s(19.0), s(17.2), 3.56, 5.8)] });
  // the west end: a door under a small canopy (laser 5.3, 1.3 m out)
  const wv = w => w - SS;
  m.wall(pts([[S0, SS], [S0, SN]]), BASE, COPE, 'concrete', { v0: BASE, openings: [door(wv(-21.0), wv(-19.9), 2.86, 5.0)] });
  m.roof(rect(S0, SS, S1, SN), ROOF, COPE - ROOF, { top: 'physics3Roof', wall: 'concrete', cap: 'mensaGalv', t: 0.3 });
  m.foot.push(rect(S0, SS, S1, SN));
  m.thin(() => {
    m.block(rect(-1.5, -21.15, S0, -19.75), 5.2, 5.32, { side: 'mensaGalv', top: 'mensaGalv', bottom: 'mensaGalv' });
    for (const u of [15.4, 39.5]) m.block(rect(u, SS - 0.7, u + 1.0, SS), 7.05, 7.5, { side: 'mensaGalv', top: 'mensaGalv', bottom: 'louvre' });
    // on the roof: a hatch and two vent boxes (laser 8.75, 8.75, 8.45), two roof lights, a vent pipe (aerial photo, laser)
    m.block(rect(23.2, -18.7, 24.6, -16.9), ROOF, 8.75, { side: 'frm2White', top: 'greySteel' });
    m.block(rect(23.4, -24.1, 24.5, -23.2), ROOF, 8.75, { side: 'greySteel', top: 'greySteel' });
    m.block(rect(28.0, -24.1, 29.2, -23.3), ROOF, 8.45, { side: 'greySteel', top: 'greySteel' });
    for (const r of [[9.1, -18.5, 10.3, -17.3], [12.3, -19.6, 13.5, -18.6]]) m.block(rect(...r), ROOF, 7.85, { side: 'frm2White', top: 'whitePanel' });
    const [x, z] = P(3.2, -20.8);
    m.column(x, z, 0.08, ROOF, 9.0, 'mensaGalv', 6);
  });

  // the two upright tanks south of the west end (laser: 2.1 m across, 3.25 to 11.0, domed to 11.35; white in the aerial
  // photo), their two finned vaporisers (laser 7.0-7.4) and a valve cabinet
  for (const u of [2.15, 4.85]) {
    const [x, z] = P(u, -28.35);
    m.column(x, z, 1.05, 2.9, 11.0, 'whiteSteel', 16);
    m.thin(() => m.tube([x, 11.0, z], [x, 11.35, z], 1.05, 'whiteSteel', 16, { caps: true, r1: 0.35 }));
  }
  for (const u0 of [6.8, 8.5]) m.block(rect(u0, -28.9, u0 + 1.1, -27.5), 2.9, 7.3, { side: 'ribLight', top: 'mensaGalv' });
  { const [x, z] = P(3.5, -26.2); m.box([x, 3.25 + 0.7, z], [1.6, 1.4, 0.6], 'greySteel', F.yaw); }
  m.thin(() => {
    for (const u of [2.15, 4.85]) { const a = P(u, -27.25), b = P(u, -25.1); m.tube([a[0], 4.2, a[1]], [b[0], 4.2, b[1]], 0.05, 'mensaGalv', 6); }
    const a = P(7.35, -27.4), b = P(9.05, -27.4), c = P(7.35, -25.3);
    m.tube([a[0], 6.8, a[1]], [b[0], 6.8, b[1]], 0.05, 'mensaGalv', 6);
    m.tube([a[0], 6.8, a[1]], [c[0], 6.8, c[1]], 0.05, 'mensaGalv', 6);
  });

  // the ground: asphalt between the station and the road on its west, paved pads on its south (one round the tanks), and
  // the paths that run from them across the meadow to the container (aerial photo; not in OpenStreetMap)
  m.ground.push({ cls: 'asphalt', poly: rect(-4.0, SS, S0, -15.1) });
  m.ground.push({ cls: 'paving', poly: pts([[-4.0, SS], [20.6, SS], [20.6, -29.6], [12.0, -29.6], [12.0, -30.3], [-4.0, -30.3]]) });
  m.ground.push({ cls: 'paving', poly: rect(35.6, -29.5, 42.6, SS) });
  m.ground.push({ cls: 'paving', poly: pts([[15.7, -29.6], [17.3, -29.6], [21.0, -44.5], [19.5, -44.5]]) });
  m.ground.push({ cls: 'paving', poly: pts([[36.2, -29.5], [37.9, -29.5], [22.2, -44.6], [20.7, -44.6]]) });
  m.ground.push({ cls: 'paving', poly: pts([[9.8, -43.5], [21.0, -44.0], [21.0, -45.2], [9.8, -44.7]]) });
}

// ================================================================ the container (LoD2 108698311, OSM 171814006)
// Two rows of modules 6.45 m deep (the seam on the roof and in LoD2 at u 3.25), ten modules 2.415 m wide along the east row,
// two storeys (floors 3.15 and 5.95), the roof at 8.75-8.95 (higher over the seam) on a rim that stands 0.3-0.4 m out
// (laser). The east row reaches 1.65 m further north than the west one. White ribbed walls on a dark steel frame (assumed),
// a window to each module and storey; the entrance in the south end at the seam, where the path ends (OpenStreetMap).
export const container = new Local('physicsyardcontainer', { replaces: ['DEBY_LOD2_108698311'] }, [660, -455]);
{
  const m = container, CW = -3.2, CE = 9.7, CM = 3.25, CS = -67.55, CNW = -45.05, CNE = -43.4, CJ = 4.75;
  const F0 = 3.15, F1 = 5.95, TOP = 8.5, MOD = 2.415, BASE = -0.9, O = 0.3;
  const outline = pts([[CW, CS], [CW, CNW], [CJ, CNW], [CJ, CNE], [CE, CNE], [CE, CS]]);
  const win = (s0, s1, y0) => ({ s0, s1, y0, y1: y0 + 1.25, depth: 0.08, mat: 'glassDark', side: 'darkSteel' });
  const both = list => list.flatMap(([a, b]) => [win(a, b, F0 + 0.9), win(a, b, F1 + 0.9)]);
  const centres = (L, k) => Array.from({ length: k }, (_, i) => [MOD * (i + 0.5) - 0.5, MOD * (i + 0.5) + 0.5]).filter(([, b]) => b < L - 0.2);
  // each front: [from, to, openings]; a dark plinth below the floor, the ribbed walls above
  const fronts = [
    [[CW, CS], [CW, CNW], both(centres(CNW - CS, 10))],                                        // west
    [[CW, CNW], [CJ, CNW], [...both([[1.0, 2.2], [3.4, 4.6]]), win(5.0, 6.0, F1 + 0.9),
      { s0: 4.9, s1: 5.9, y0: F0, y1: F0 + 2.15, depth: 0.12, mat: 'greySteel', side: 'darkSteel' }]],    // north, west row: a door
    [[CJ, CNW], [CJ, CNE], []],
    [[CJ, CNE], [CE, CNE], both([[1.0, 2.2], [2.9, 4.1]])],                                     // north, east row
    [[CE, CNE], [CE, CS], both(centres(CNE - CS, 10))],                                         // east
    [[CE, CS], [CW, CS], [...both([[1.0, 2.2], [3.4, 4.6], [8.4, 9.6], [10.8, 12.0]]),
      { s0: 5.7, s1: 7.2, y0: F0, y1: F0 + 2.2, depth: 0.15, mat: 'glassDoor', side: 'darkSteel' }]],    // south: the entrance
  ];
  for (const [a, b, openings] of fronts) {
    const A = P(...a), B = P(...b);
    m.wall([A, B], BASE, F0 - 0.1, 'darkConcrete', { v0: BASE });
    m.wall([A, B], F0 - 0.1, TOP, 'exzRibbed', { openings, v0: F0 });
  }
  m.foot.push(outline);

  // the steel frame: rails round each floor and under the roof, posts at the modules' corners (seen, not touched)
  m.thin(() => {
    const ring = [...outline, outline[0]];
    for (const [y, h] of [[F0, 0.2], [F1, 0.2]]) for (let i = 0; i + 1 < ring.length; i++) {
      const [a, b] = [ring[i], ring[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / d * 0.03, nz = -(b[0] - a[0]) / d * 0.03;
      m.beam([a[0] + nx, y, a[1] + nz], [b[0] + nx, y, b[1] + nz], 0.08, h, 'darkSteel');
    }
    const post = (u, w, y0 = F0 - 0.1) => { const [x, z] = P(u, w); m.box([x, (y0 + TOP) / 2, z], [0.16, TOP - y0, 0.16], 'darkSteel', F.yaw); };
    for (let k = 0; k <= 10; k++) { if (CS + k * MOD <= CNW + 0.01) post(CW, CS + k * MOD); post(CE, CS + k * MOD); }
    post(CW, CNW); post(CJ, CNW); post(CJ, CNE); post(CM, CNW);
    post(CM, CS, F0 + 2.2);                          // over the entrance
  });

  // the roof: two halves falling 0.2 m from the seam to the rims, a dark fascia (0.3 m at the rims, 0.5 m at the seam), the
  // underside of the rim
  const ry = (x, z) => 8.95 - 0.2 * Math.min(1, Math.abs(F.U(x, z) - CM) / (CE + O - CM));
  const west = pts([[CW - O, CS - O], [CW - O, CNW + O], [CM, CNW + O], [CM, CS - O]]);
  const east = pts([[CM, CS - O], [CM, CNW + O], [CJ - O, CNW + O], [CJ - O, CNE + O], [CE + O, CNE + O], [CE + O, CS - O]]);
  m.slab(west, ry, 'whiteSteel');
  m.slab(east, ry, 'whiteSteel');
  const rim = pts([[CW - O, CS - O], [CW - O, CNW + O], [CJ - O, CNW + O], [CJ - O, CNE + O], [CE + O, CNE + O], [CE + O, CS - O]]);
  m.wall(rim, TOP - 0.05, ry, 'darkSteel', { closed: true });
  m.slab(rim, TOP - 0.05, 'darkSteel', { down: true });
}

// ================================================================ the bicycle shelters (LoD2 108698321, 108698320)
// Both are light roofs of ribbed sheet rising to the north, towards the paved way along Physics I, on two rows of posts.
// The west one (OSM 838663505, stands for 24) is in the 2022 laser points: 7.0 at the south edge, 7.25-7.3 at the north
// edge. The east one came later (aerial photo 2025, LoD2 7.53); its ground rises 0.8 m to the east, so its roof follows.
// The east one's stands are drawn by the props from OpenStreetMap; the west one's here.
export const shelters = new Local('physicsyardbikes', { replaces: ['DEBY_LOD2_108698321', 'DEBY_LOD2_108698320'] }, [505, -418]);
{
  const m = shelters;
  /** A shelter in its own frame: u along it from its north-west corner, w north (0 at the north edge, -D at the south). */
  const shelter = (S, L, D, roof, n, foot) => {
    const { P: Q } = S, y = (u, w) => roof(u, w), at = (u, w, dy = 0) => { const [x, z] = Q(u, w); return [x, y(u, w) + dy, z]; };
    const ry = (x, z) => roof(S.U(x, z), S.W(x, z)), ring = S.rect(-0.15, -D - 0.15, L + 0.15, 0.15);
    m.thin(() => {
      m.slab(ring, ry, 'atomeiCanopy', { along: S.along });
      m.slab(ring, (x, z) => ry(x, z) - 0.06, 'greySteel', { down: true });
      m.wall(ring, (x, z) => ry(x, z) - 0.14, ry, 'mensaGalv', { closed: true });
      for (const w of [-0.3, -D + 0.3]) m.beam(at(0, w, -0.2), at(L, w, -0.2), 0.1, 0.14, 'greySteel');
    });
    for (let i = 0; i < n; i++) {
      const u = 0.25 + i * (L - 0.5) / (n - 1);
      m.thin(() => m.beam(at(u, -D + 0.3, -0.2), at(u, -0.3, -0.2), 0.08, 0.14, 'greySteel'));
      for (const w of [-0.3, -D + 0.3]) { const [x, z] = Q(u, w); m.column(x, z, 0.05, foot, y(u, w) - 0.27, 'greySteel', 6); }
    }
    m.ground.push({ cls: 'paving', poly: S.rect(0, -D, L, 0) });
  };
  const west = frame([483.3, -414.3], [15.7, 2.3]), east = frame([507.4, -423.83], [17.86, 2.55]);
  shelter(west, 15.9, 3.2, (u, w) => 7.02 + (w + 3.2) / 3.2 * 0.26, 5, 3.6);
  // the west shelter's stands: OpenStreetMap draws it as a roof, so the props put none under it (capacity 24: twelve
  // stands across it, 1.25 m apart; the laser points show the bicycles in a row along its middle)
  for (let i = 0; i < 12; i++) {
    const u = 1.1 + i * 1.25, g = 4.36 + Math.max(0, u - 5) * 0.026 + 0.8, a = west.P(u, -1.2), b = west.P(u, -2.0);
    m.tube([a[0], g - 1.2, a[1]], [a[0], g, a[1]], 0.025, 'mensaGalv', 4);
    m.tube([b[0], g - 1.2, b[1]], [b[0], g, b[1]], 0.025, 'mensaGalv', 4);
    m.tube([a[0], g, a[1]], [b[0], g, b[1]], 0.025, 'mensaGalv', 4);
  }
  shelter(east, 18.04, 3.18, (u, w) => 7.40 + (w + 3.18) / 3.18 * 0.26 + u / 18.04 * 0.5, 6, 4.0);
}
