// ndb.mjs: the NDB building (Naturwissenschaftliche Didaktik und Bauchemie, "Modulbau NDB 2", Lichtenbergstraße 2c), a
// modular research building of 2025-2026 west of the Centre for Building Materials, modelled by hand. Form, sizes and
// sources: docs/buildings/ndb.md. Heights are world metres (470 m above sea level = 0).
//
// A long box of four storeys clad in light grey panels, rows of windows with blue reveals, a glazed roof storey set back
// on the middle; at the south end a block whose tall ground floor (two storeys high) hides behind dark blue horizontal
// louvres wrapping the south-east corner, the entrance cut into them on the east. Laid out in a frame turned like the
// campus grid: origin at the south-west corner, u along the short side (bearing 98.1 degrees, east), v along the long
// side (south); the building lies at negative v.
import { Model, DEG } from './kit.mjs';

const m = new Model('ndb', { replaces: ['DEBY_LOD2_108899871'] });
const FOOT = -1.0;                                     // walls start below the ground (3.2-3.9 around, 4.6 at the street)

const C = Math.cos(8.1 * DEG), S = Math.sin(8.1 * DEG);
const w = (u, v) => [126.8 + u * C - v * S, -439.1 + u * S + v * C];
const P = (u, y, v) => { const [x, z] = w(u, v); return [x, y, z]; };
const rect = (u0, v0, u1, v1) => [w(u0, v0), w(u1, v0), w(u1, v1), w(u0, v1)];       // clockwise on the map

const U = 16.1, V = 78.1;                              // the box (LoD2 108899871)
const F = [3.9, 8.0, 12.1, 16.2], ROOF = 20.3, PAR = 21.1;   // floors of 4.1 m; roof and parapet (LoD2 20.3-21.1)
const HALL = -27.0;                                    // the south block: v from -27 to 0, its ground floor to F[2]
const SILL = 1.0, WIN = 1.95;                          // windows: sill over the floor, height
const T = 0.4, Y1 = F[2] - 0.1, E0 = -14.5, E1 = -6.5, EY = F[1] + 0.4;   // louvres: depth, top; the entrance: v, top of its glass

/** Windows of width wd at a pitch along s from s0 to s1 (centred), on the given floors. */
function row(s0, s1, pitch, wd, floors, out = []) {
  const n = Math.floor((s1 - s0 - wd) / pitch) + 1, off = s0 + (s1 - s0 - (n - 1) * pitch - wd) / 2;
  for (let k = 0; k < n; k++) for (const f of floors) out.push({ s0: off + k * pitch, s1: off + k * pitch + wd, y0: f + SILL, y1: f + SILL + WIN, depth: 0.25, mat: 'ndbWindow', side: 'ndbBlue', sill: 'greySteel' });
  return out;
}
/** Blue flaps standing out at 45 degrees from the left jamb of every window of a wall from a to b (frame). */
function flaps(a, b, opens) {
  const [ax, az] = w(...a), [bx, bz] = w(...b), L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L, nx = dz, nz = -dx;
  m.thin(() => {
    for (const o of opens) {
      const x = ax + dx * o.s0, z = az + dz * o.s0, e = [x - dx * 0.32 + nx * 0.32, z - dz * 0.32 + nz * 0.32];
      const q = [[x, o.y0, z], [e[0], o.y0, e[1]], [e[0], o.y1, e[1]], [x, o.y1, z]], uv = [[0, 0], [0.45, 0], [0.45, WIN], [0, WIN]];
      m.face(q, 'ndbBlue', uv); m.face(q.slice().reverse(), 'ndbBlue', uv.slice().reverse());
    }
  });
}

// ---------------------------------------------------------------- the box
const box = rect(0, -V, U, 0);
m.foot.push(box);
const NW = [0, -V], NE = [U, -V], SE = [U, 0], SW = [0, 0];
{
  const upper = [F[2], F[3]], all = F;
  // east (s = v + V): the long north part on all floors, the south block above its tall ground floor; the entrance in
  // the louvres: a glass wall in brown frames with double doors (visualisation, photo 2026)
  const east = row(0.8, V + HALL - 0.6, 2.4, 1.3, all);
  row(V + HALL + 0.6, V - 0.8, 2.4, 1.3, upper, east);
  const flapped = east.slice();
  const g0 = V + E0, g1 = V + E1, d0 = (g0 + g1) / 2 - 1.2, d1 = d0 + 2.4, glass = { depth: 0.2, mat: 'ndbGlass', side: 'ndbFrame', sill: 'greySteel' };
  east.push({ s0: g0, s1: d0, y0: F[0], y1: EY, ...glass }, { s0: d1, s1: g1, y0: F[0], y1: EY, ...glass }, { s0: d0, s1: d1, y0: F[0] + 2.5, y1: EY, ...glass },
    { s0: d0, s1: d1, y0: F[0], y1: F[0] + 2.5, depth: 0.2, mat: 'glassDoor', side: 'ndbFrame' });
  m.wall([w(...NE), w(...SE)], FOOT, PAR, 'ndbPanel', { openings: east, v0: FOOT });
  flaps(NE, SE, flapped);
  // south (s = U - u): four wide windows a floor over the louvres
  const south = row(1.0, U - 1.0, 3.6, 2.7, upper);
  m.wall([w(...SE), w(...SW)], FOOT, PAR, 'ndbPanel', { openings: south, v0: FOOT });
  // west (s = -v): the same as the east; the south block's ground floor with a few tall windows (no photo)
  const west = row(0.8, -HALL - 0.6, 2.4, 1.3, upper);
  for (const s of [3.0, 9.6, 16.2, 22.8]) west.push({ s0: s, s1: s + 2.4, y0: F[0] + 0.6, y1: F[1] + 2.6, depth: 0.25, mat: 'ndbGlass', side: 'ndbBlue', sill: 'greySteel' });
  row(-HALL + 0.6, V - 0.8, 2.4, 1.3, all, west);
  m.wall([w(...SW), w(...NW)], FOOT, PAR, 'ndbPanel', { openings: west, v0: FOOT });
  flaps(SW, NW, west.filter(o => o.mat === 'ndbWindow'));
  // north (s = u)
  const north = row(1.0, U - 1.0, 2.4, 1.3, all);
  m.wall([w(...NW), w(...NE)], FOOT, PAR, 'ndbPanel', { openings: north, v0: FOOT });
  m.roof(box, ROOF, PAR - ROOF, { top: 'gravel', wall: 'ndbPanel', cap: 'greySteel', t: 0.3 });
}

// ---------------------------------------------------------------- the louvres and the entrance
// Dark blue horizontal louvres 0.4 m in front of the south block's tall ground floor, on the south and the east; on the
// east the entrance: a glass wall in brown frames with double doors, the louvres over it.
{
  const screen = (poly, y0, y1) => m.block(poly, y0, y1, { side: 'ndbLouvre', top: 'greySteel', bottom: 'ndbLouvre' });
  screen([w(-0.01, 0), w(U + T, 0), w(U + T, T), w(-0.01, T)], FOOT, Y1);                   // south
  screen(rect(U, HALL + 0.6, U + T, E0), FOOT, Y1);                                          // east, north of the entrance
  screen(rect(U, E0, U + T, E1), EY + 0.3, Y1);                                              // over the entrance
  screen(rect(U, E1, U + T, 0), FOOT, Y1);                                                   // east, south of it
}

// ---------------------------------------------------------------- the roof storey
// Glazed in narrow grey frames, set back 1.6 m from the long faces, from v -53 to -24 (photo 2026 with a solved camera);
// roof at 23.4 (LoD2), the lift overrun at its south end; plant on the main roof to the north.
{
  const V0 = -53.0, V1 = -24.0, dg = rect(1.6, V0, U - 1.6, V1), TOP = 23.4;
  const L1 = V1 - V0, L2 = U - 3.2;
  const band = (len) => [{ s0: 0.3, s1: len - 0.3, y0: ROOF + 0.4, y1: TOP - 0.45, depth: 0.12, mat: 'ndbWindow', side: 'greySteel', sill: 'greySteel' }];
  m.wall([dg[0], dg[1]], ROOF, TOP + 0.4, 'ndbPanel', { openings: band(L2), v0: ROOF });
  m.wall([dg[1], dg[2]], ROOF, TOP + 0.4, 'ndbPanel', { openings: band(L1), v0: ROOF });
  m.wall([dg[2], dg[3]], ROOF, TOP + 0.4, 'ndbPanel', { openings: band(L2), v0: ROOF });
  m.wall([dg[3], dg[0]], ROOF, TOP + 0.4, 'ndbPanel', { openings: band(L1), v0: ROOF });
  m.roof(dg, TOP, 0.4, { top: 'gravel', wall: 'ndbPanel', cap: 'greySteel', t: 0.25 });
  m.block(rect(9.4, -27.6, 13.8, -24.4), TOP, 25.0, { side: 'ndbPanel', top: 'greySteel' });
  for (const [v0, v1] of [[-70.0, -65.0], [-63.0, -59.5]]) m.block(rect(4.0, v0, 11.5, v1), ROOF, ROOF + 1.8, { side: 'louvre', top: 'greySteel' });
}

// ---------------------------------------------------------------- ground cover
// The paved forecourt before the entrance (visualisation).
m.ground.push({ cls: 'paving', poly: [w(U + 0.4, -30.0), w(U + 6.0, -30.0), w(U + 6.0, 1.0), w(U + 0.4, 1.0)] });

export default m;
