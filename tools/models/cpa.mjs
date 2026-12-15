// cpa.mjs: the Center for Functional Protein Assemblies (CPA), Ernst-Otto-Fischer-Straße 8 (2022), modelled by hand. Form,
// sizes and sources: docs/buildings/cpa.md. Heights are world metres (470 m above sea level = 0).
//
// A four-storey box round a court, clad in small square panels in a pixel pattern of white and blue (an artwork by Ina Rena
// Rosenthal), with groups of windows in dark frames: the first and third upper floors have the same rhythm, the second
// floor sits half a step along and wraps its end windows round the corners. The south front opens on the ground floor
// into the glazed entrance hall. On the roof a plant storey in light grey panels along the north, a raised part with
// domed skylights west of the court, coolers and solar panels east of it. Two small sheds stand by the south-east corner,
// a container and two tanks in the yard off the north-east corner.
import { Model, clockwise, offset } from './kit.mjs';

// DEBY_LOD2_107614232 is the white shed at the south-east corner (Commons photo 2022); the grey shed beside it and the
// north-east yard are not in LoD2 (OpenStreetMap, laser)
const m = new Model('cpa', { replaces: ['DEBY_LOD2_108180803', 'DEBY_LOD2_107614232'] });

// the plan's own frame: u along the long faces (east, turned 7.84 degrees south), v across (south), from the north-west
// corner of LoD2 (laser and aerial photo)
const A = 7.84 * Math.PI / 180, O = [271.5, -746.2], E = [Math.cos(A), Math.sin(A)], S = [-Math.sin(A), Math.cos(A)];
const W = (u, v) => [O[0] + u * E[0] + v * S[0], O[1] + u * E[1] + v * S[1]], Wp = ring => ring.map(([u, v]) => W(u, v));
const at = (u, v, y) => { const p = W(u, v); return [p[0], y, p[1]]; };
const local = ([x, z]) => { const dx = x - O[0], dz = z - O[1]; return [dx * E[0] + dz * E[1], dx * S[0] + dz * S[1]]; };
const rnd = (...k) => { let h = 7; for (const x of k) h = Math.sin(h * 91.7 + x * 12.9898) * 43758.5453; return h - Math.floor(h); };

const U0 = -0.1, U1 = 66.25, V0 = -0.2, V1 = 37.45;  // the panel faces (laser)
const LU = U1 - U0, LV = V1 - V0;
const GROUND = 4.05, FOOT = GROUND - 3.6;
const FLOOR = [4.1, 8.3, 12.6, 16.85], ROOF = 21.05, TOP = 21.8;
const SILL = [4.5, 9.0, 13.3, 17.55], HEAD = [6.75, 11.05, 15.35, 19.6];
const PITCH = 7.232, GW = 5.942, WRAP = 3.65, DEPTH = 0.25, PANE = 1.2;
const CT = { u0: 25.5, u1: 40.65, v0: 17.9, v1: 29.4 };   // the court
const CTOP = 21.7;
const PL = { u0: 1.45, u1: 64.8, v0: 1.35, v1: 14.45, top: 27.05, roof: 26.35 };   // the plant storey

/** A face whose normal is turned towards `want` (a world direction). */
function face(pts, mat, uvs, want) {
  const a = pts[0], b = pts[1], c = pts[2], n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
  if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) m.face(pts.slice().reverse(), mat, uvs && uvs.slice().reverse());
  else m.face(pts, mat, uvs);
}
const outward = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return [dz / l, 0, -dx / l]; };

/**
 * A window set into a wall: path is the outer edge in map metres (two points, or three round a corner), the wall's outside
 * on its left as in kit walls. Glass `depth` behind the face with its frame bars every PANE metres, centred in each straight
 * leg (`bars` moves them), sill, head and jambs in `side`. blind: [s0, s1] along the path, a lowered blind in front.
 */
function recess(path, y0, y1, { depth = DEPTH, mat = 'cpaGlass', side = 'darkSteel', sill = side, vy = y => y - y0, bars = null, blind = null, floor = true } = {}) {
  const inner = offset(path, -depth, false);
  let along = 0;
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i], b = path[i + 1], p = inner[i], q = inner[i + 1], n = outward(a, b), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const k = Math.max(1, Math.round((len - 1.0) / PANE)), u0 = bars ?? PANE - (len - k * PANE) / 2;   // bars centred on this leg
    const lq = Math.hypot(q[0] - p[0], q[1] - p[1]), s = i === 0 ? 0 : len - lq;          // the inner leg starts later after a corner
    face([[q[0], y0, q[1]], [p[0], y0, p[1]], [p[0], y1, p[1]], [q[0], y1, q[1]]], mat,
      [[u0 + s + lq, vy(y0)], [u0 + s, vy(y0)], [u0 + s, vy(y1)], [u0 + s + lq, vy(y1)]], n);
    if (floor) face([[a[0], y0, a[1]], [b[0], y0, b[1]], [q[0], y0, q[1]], [p[0], y0, p[1]]], sill, [[0, 0], [len, 0], [len, depth], [0, depth]], [0, 1, 0]);
    face([[a[0], y1, a[1]], [b[0], y1, b[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], side, [[0, 0], [len, 0], [len, depth], [0, depth]], [0, -1, 0]);
    if (blind) m.thin(() => {
      const b0 = Math.max(blind[0] - along, 0), b1 = Math.min(blind[1] - along, lq);
      if (b1 - b0 > 0.1) {
        const P = t => [p[0] + (q[0] - p[0]) * t / lq + n[0] * 0.06, p[1] + (q[1] - p[1]) * t / lq + n[2] * 0.06];
        const c = P(b0), d = P(b1);
        face([[d[0], y0 + 0.02, d[1]], [c[0], y0 + 0.02, c[1]], [c[0], y1, c[1]], [d[0], y1, d[1]]], 'physicsBlind', [[b1, 0], [b0, 0], [b0, y1 - y0], [b1, y1 - y0]], n);
      }
    });
    along += lq;
  }
  // the jambs at the two ends, facing into the opening
  const ends = [[path[0], inner[0], path[1]], [path.at(-1), inner.at(-1), path.at(-2)]];
  for (const [o, i, toward] of ends) {
    const d = [toward[0] - o[0], 0, toward[1] - o[1]];
    face([[o[0], y0, o[1]], [i[0], y0, i[1]], [i[0], y1, i[1]], [o[0], y1, o[1]]], side, [[0, 0], [depth, 0], [depth, y1 - y0], [0, y1 - y0]], d);
  }
}

// ---------------------------------------------------------------- the outer faces: pixel panels and window groups
// The ring runs clockwise on the map from the north-west corner: north, east, south, west. Along each face t counts from
// its first corner. Window rhythm from the frontal south photo (NavigaTUM 5415_0, 38.4 px/m): groups 5.94 m wide every
// 7.23 m, 1.28 m from the corners of the long faces (1.39 m on the short ones) on the first and third upper floors; on the
// second floor and the ground floor half a step along, with narrow groups at the ends (on the second floor round the
// corners). Sills and heads from the same photo: 9.0-11.05, 13.3-15.35, 17.55-19.6; ground floor 4.5-6.75.
const ring = [[U0, V0], [U1, V0], [U1, V1], [U0, V1]], WR = Wp(ring);
const sides = [{ len: LU, s: 0 }, { len: LV, s: LU }, { len: LU, s: LU + LV }, { len: LV, s: 2 * LU + LV }];
const TOTAL = 2 * (LU + LV);
const sideAt = (k, t) => { const a = WR[k], b = WR[(k + 1) % 4], l = sides[k].len; return [a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l]; };
const openings = [];
const hole = (s0, s1, y0, y1) => openings.push({ s0, s1, y0, y1, depth: 0, mat: 'none' });

/** The window groups of one face: [t0, t1, floor]. */
function groups(k) {
  const len = sides[k].len, n = Math.round((len - GW) / PITCH) + 1, mg = (len - (n - 1) * PITCH - GW) / 2, out = [];
  for (const f of [1, 3]) for (let j = 0; j < n; j++) out.push([mg + j * PITCH, mg + j * PITCH + GW, f]);
  for (const f of [0, 2]) for (let j = 0; j < n - 1; j++) out.push([mg + PITCH / 2 + j * PITCH, mg + PITCH / 2 + j * PITCH + GW, f]);
  out.push([0.35, WRAP - 0.05, 0], [len - WRAP + 0.05, len - 0.35, 0]);      // narrow ones on the ground floor
  return out;
}

// the entrance hall: the south front's ground floor glazed from u 2.0 to 18.13, set 0.8 m back, the doors at u 10.05-12.4
const ENTRY = { t0: U1 - 18.13, t1: U1 - 2.0, depth: 0.8, door: [U1 - 12.4, U1 - 10.05], head: 6.75 };
// the west face's stair door (OpenStreetMap) at the start of its third ground-floor group
const WDOOR = 1.2;

sides.forEach((side, k) => {
  for (const [t0, t1, f] of groups(k)) {
    if (k === 2 && f === 0 && t1 > ENTRY.t0 - 0.1) continue;               // inside the entrance hall
    const door = k === 3 && f === 0 && Math.abs(t0 - (side.len - 18.45)) < 1.5;
    hole(side.s + t0, side.s + t1, door ? GROUND : SILL[f], HEAD[f]);
    const blind = rnd(k, t0, f) < 0.25 ? (rnd(t0, f, k) < 0.5 ? [0, PANE * (1 + Math.floor(rnd(f, k, t0) * 2.5))] : [t1 - t0 - PANE * (1 + Math.floor(rnd(f, k, t0) * 2.5)), t1 - t0]) : null;
    if (door) {
      recess([sideAt(k, t0), sideAt(k, t0 + WDOOR)], GROUND, HEAD[0], { mat: 'glassDoor', floor: false, bars: 0 });
      recess([sideAt(k, t0 + WDOOR), sideAt(k, t1)], GROUND, HEAD[0], { floor: false, vy: y => y - SILL[0] });
    } else recess([sideAt(k, t0), sideAt(k, t1)], SILL[f], HEAD[f], { blind: f > 0 ? blind : null });
  }
});
// the second floor's corner windows: one opening round each corner
for (let k = 0; k < 4; k++) {
  const c = sides[k].s, prev = (k + 3) % 4;
  if (k === 0) { hole(0, WRAP, SILL[2], HEAD[2]); hole(TOTAL - WRAP, TOTAL, SILL[2], HEAD[2]); } else hole(c - WRAP, c + WRAP, SILL[2], HEAD[2]);
  recess([sideAt(prev, sides[prev].len - WRAP), WR[k], sideAt(k, WRAP)], SILL[2], HEAD[2]);
}
// the entrance: the hall's glass with a frame at the doors' head (6.18), the doors, a soffit and the jambs
{
  const { t0, t1, depth } = ENTRY, s0 = sides[2].s;
  hole(s0 + t0, s0 + t1, FOOT, ENTRY.head);
  const vy = y => (y - GROUND) * 1.39 / (6.18 - GROUND);
  recess([sideAt(2, t0), sideAt(2, t1)], FOOT, ENTRY.head, { depth, floor: false, side: 'galileoSoffit', vy, bars: 0.4 });
  const fr = frame(sideAt(2, ENTRY.door[0]), sideAt(2, ENTRY.door[1]));
  m.thin(() => fr.plate(0, fr.len, GROUND, 6.18, depth - 0.03, 'glassDoor'));
}
m.wall(clockwise(WR), FOOT, TOP, 'cpaPanel', { closed: true, openings, u0: -0.076, v0: HEAD[3] - 28 * 0.705 });

/**
 * A few pale sky-blue and near-white panels among the blue ones (photos): about one in ten whole panels on a closed wall
 * (path, u0, v0 and openings as given to its `wall`), in small clusters, laid 8 mm proud of it inside the joints.
 * skip(point, y0, y1) leaves out panels hidden by something in front.
 */
function pale(path, u0, v0, open, y0, y1, salt, skip = () => false) {
  const PW = 0.6, PH = 0.705, PG = 0.012, pts = [...path, path[0]];
  let s = 0;
  m.thin(() => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = outward(a, b);
      const P = (t, y) => [a[0] + (b[0] - a[0]) * t / len + n[0] * 0.008, y, a[1] + (b[1] - a[1]) * t / len + n[2] * 0.008];
      for (let ci = Math.ceil(u0 / PW); (ci + 1) * PW - u0 <= len; ci++) {
        const t0 = ci * PW - u0 + PG / 2, t1 = (ci + 1) * PW - u0 - PG / 2;
        for (let cj = Math.ceil((y0 - v0) / PH); v0 + (cj + 1) * PH <= y1; cj++) {
          const ya = v0 + cj * PH + PG / 2, yb = v0 + (cj + 1) * PH - PG / 2;
          if (rnd(Math.floor(ci / 2), Math.floor(cj / 2), i, salt) > 0.16 || rnd(ci, cj, i, salt + 1) > 0.6) continue;   // in small clusters
          if (open.some(o => o.s0 < s + t1 + 0.05 && o.s1 > s + t0 - 0.05 && o.y0 < yb + 0.05 && o.y1 > ya - 0.05)) continue;
          const mid = P((t0 + t1) / 2, ya);
          if (skip([mid[0], mid[2]], ya, yb)) continue;
          face([P(t1, ya), P(t0, ya), P(t0, yb), P(t1, yb)], 'cpaPanelPale', [[u0 + t1, ya - v0], [u0 + t0, ya - v0], [u0 + t0, yb - v0], [u0 + t1, yb - v0]], n);
        }
      }
      s += len;
    }
  });
}
pale(clockwise(WR), -0.076, HEAD[3] - 28 * 0.705, openings, GROUND + 0.1, TOP, 17);

/** A straight run from a to b (map points), its outside on the left: P(s, y, d) is s along, at y, d behind the face. */
function frame(a, b) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], n = [t[1], -t[0]];
  const P = (s, y, d = 0) => [a[0] + t[0] * s - n[0] * d, y, a[1] + t[1] * s - n[1] * d];
  return { len, t, n, P, plate: (s0, s1, y0, y1, d, mat) => m.face([P(s1, y0, d), P(s0, y0, d), P(s0, y1, d), P(s1, y1, d)], mat, [[s1 - s0, 0], [0, 0], [0, y1 - y0], [s1 - s0, y1 - y0]]) };
}

// ---------------------------------------------------------------- the roof: parapet, membrane, the court's rim
const inner = offset(clockwise(WR), -0.45, true);
const court = clockwise(Wp([[CT.u0, CT.v0], [CT.u1, CT.v0], [CT.u1, CT.v1], [CT.u0, CT.v1]])), courtRim = offset(court, 0.5, true);
m.slab(WR, TOP, 'mensaAlu', { holes: [inner] });
m.wall(inner, ROOF, TOP, 'frm2White', { closed: true, back: true });
m.slab(inner, ROOF, 'frm2Membrane', { holes: [courtRim] });
m.slab(courtRim, CTOP, 'mensaAlu', { holes: [court] });
m.wall(courtRim, ROOF, CTOP, 'frm2White', { closed: true });

// ---------------------------------------------------------------- the court: the same panels, windows on every floor
// (no photo: the window groups are a guess in the outer faces' sizes); a one-storey wing fills its west side (laser 8.55)
{
  const cr = court.slice().reverse(), copen = [], WING = 28.9;          // counter-clockwise: the outside faces the court
  const cl = [];
  for (let i = 0; i < 4; i++) { const a = cr[i], b = cr[(i + 1) % 4]; cl.push(Math.hypot(b[0] - a[0], b[1] - a[1])); }
  let s = 0;
  cr.forEach((a, i) => {
    const b = cr[(i + 1) % 4], len = cl[i], n = len > 13 ? 2 : 1, gap = (len - n * GW) / (n + 1);
    const west = local([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])[0] < CT.u0 + 1;
    for (let f = 0; f < 4; f++) {
      if (west && f === 0) continue;
      for (let j = 0; j < n; j++) {
        let t0 = gap + j * (GW + gap), t1 = t0 + GW;
        const wingEnd = len > 13 && f === 0;                              // the wing covers the west 3.4 m of the long sides
        if (wingEnd) { const lo = local(a)[0] < local(b)[0]; if (lo) t0 = Math.max(t0, WING - CT.u0 + 0.6); else t1 = Math.min(t1, len - (WING - CT.u0) - 0.6); }
        copen.push({ s0: s + t0, s1: s + t1, y0: SILL[f], y1: HEAD[f], depth: 0, mat: 'none' });
        const P = t => [a[0] + (b[0] - a[0]) * t / len, a[1] + (b[1] - a[1]) * t / len];
        recess([P(t0), P(t1)], SILL[f], HEAD[f]);
      }
    }
    s += len;
  });
  m.wall(cr, FOOT, CTOP, 'cpaPanel', { closed: true, openings: copen, u0: 0, v0: HEAD[3] - 28 * 0.705 });
  pale(cr, 0, HEAD[3] - 28 * 0.705, copen, GROUND + 0.1, CTOP, 29, (p, y0) => y0 < 9.05 && local(p)[0] < WING + 0.1);
  // the wing: glass to the court, a flat roof with a light edge
  const wing = clockwise(Wp([[CT.u0, CT.v0], [WING, CT.v0], [WING, CT.v1], [CT.u0, CT.v1]]));
  const wf = frame(W(WING, CT.v0), W(WING, CT.v1));
  m.wall([wf.P(0, 0), wf.P(wf.len, 0)].map(p => [p[0], p[2]]), FOOT, 8.98, 'frm2White', {
    openings: [{ s0: 0.4, s1: wf.len - 0.4, y0: GROUND, y1: 8.1, depth: 0.15, mat: 'cpaGlass', side: 'darkSteel' }], v0: GROUND,
  });
  m.slab(offset(wing, -0.3, true), 8.55, 'frm2Membrane');
  m.slab(wing, 8.98, 'mensaAlu', { holes: [offset(wing, -0.3, true)] });
  m.wall(offset(wing, -0.3, true), 8.55, 8.98, 'frm2White', { closed: true, back: true });
}

// ---------------------------------------------------------------- the plant storey and the roof's furniture
{
  const P = clockwise(Wp([[PL.u0, PL.v0], [PL.u1, PL.v0], [PL.u1, PL.v1], [PL.u0, PL.v1]]));
  m.wall(P, ROOF, PL.top, 'frm2Hall', { closed: true, v0: ROOF });
  m.roof(P, PL.roof, PL.top - PL.roof, { top: 'frm2Membrane', wall: 'frm2White', cap: 'mensaAlu', t: 0.9 });
  // louvred vents near the top (Commons photo: two on the east end, more along the south)
  m.thin(() => {
    const vent = (a, b, s, w) => frame(a, b).plate(s - w / 2, s + w / 2, 25.3, 26.2, -0.03, 'louvre');
    vent(W(PL.u1, PL.v0), W(PL.u1, PL.v1), 3.5, 1.1);
    vent(W(PL.u1, PL.v0), W(PL.u1, PL.v1), 9.5, 1.1);
    for (const u of [8, 21, 34, 47, 58]) vent(W(PL.u1, PL.v1), W(PL.u0, PL.v1), PL.u1 - u, 1.1);
  });
  // a raised part west of the court with three domed skylights and a plant box (laser 22.25, domes 22.8, box 25.2)
  m.block(Wp([[7.5, 16.75], [19.25, 16.75], [19.25, 30.25], [7.5, 30.25]]), ROOF - 0.2, 22.25, { side: 'frm2White', top: 'frm2Membrane' });
  for (const [u, v] of [[9.5, 19.75], [14.75, 20.5], [10.0, 25.5]]) m.tube(at(u, v, 22.25), at(u, v, 22.85), 0.7, 'whitePanel', 10, { caps: true, r1: 0.4 });
  m.block(Wp([[14.5, 25.5], [17.75, 25.5], [17.75, 29.2], [14.5, 29.2]]), 22.25, 25.2, { side: 'frm2Hall', top: 'chemistryGrille' });
  // coolers east of the court in two rows of fans, a taller unit between them (laser 24.3 and 25.1)
  for (const [u0, u1] of [[45, 51], [55.5, 61.75]]) {
    m.block(Wp([[u0, 17.75], [u1, 17.75], [u1, 20.75], [u0, 20.75]]), ROOF - 0.2, 24.3, { side: 'chemistryGrille', top: 'darkSteel' });
    m.thin(() => { for (let u = u0 + 0.9; u < u1 - 0.5; u += 1.55) for (const v of [18.5, 20.0]) m.tube(at(u, v, 24.3), at(u, v, 24.45), 0.62, 'greySteel', 10); });
  }
  m.block(Wp([[51, 15.75], [55.5, 15.75], [55.5, 20.75], [51, 20.75]]), ROOF - 0.2, 25.1, { side: 'frm2Hall', top: 'frm2Membrane' });
  // solar panels in low rows facing south (aerial photo; laser 21.3), two fields with a walkway between them
  m.thin(() => {
    for (const [u0, u1] of [[44.5, 53], [54, 62.5]]) for (let v = 22; v < 35.6; v += 1.5) {
      m.face([at(u0, v + 1.0, 21.2), at(u1, v + 1.0, 21.2), at(u1, v, 21.5), at(u0, v, 21.5)], 'solar', [[0, 0], [u1 - u0, 0], [u1 - u0, 1.05], [0, 1.05]]);
      m.face([at(u0, v, 21.5), at(u1, v, 21.5), at(u1, v, ROOF), at(u0, v, ROOF)], 'greySteel', [[0, 0.45], [u1 - u0, 0.45], [u1 - u0, 0], [0, 0]]);
    }
    // lightning rods on the parapet (frontal photo) and on the plant storey
    for (const u of [11.6, 13.7, 27.0, 28.5, 37.2, 39.0, 47.9, 49.5, 56.7, 63.4]) m.tube(at(u, V1 - 0.25, TOP), at(u, V1 - 0.25, TOP + 1.8), 0.02, 'whiteSteel', 4);
    for (const [u, v] of [[2.0, 2.0], [64.2, 2.0], [2.0, 13.8], [64.2, 13.8], [33, 1.8]]) m.tube(at(u, v, PL.top), at(u, v, PL.top + 2.2), 0.02, 'whiteSteel', 4);
  });
}

// ---------------------------------------------------------------- the sheds by the south-east corner and the yard
{
  // the white shed (LoD2 107614232): a white front with a double door to the south, horizontally ribbed sides, a roof
  // falling to the north (laser 7.2 to 6.8) behind a grilled fascia
  const lod = [[338.3, -690.9], [338.9, -694.8], [342.8, -694.2], [342.2, -690.3]].map(local);
  const u0 = Math.min(...lod.map(p => p[0])), u1 = Math.max(...lod.map(p => p[0])), v0 = Math.min(...lod.map(p => p[1])), v1 = Math.max(...lod.map(p => p[1]));
  const yAt = v => 6.8 + (v - v0) / (v1 - v0) * 0.4, base = 3.95 - 0.6;
  const corners = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], c = Wp(corners);
  const wallRib = (a, b, ya, yb) => {                                   // ribs run along the wall
    const fa = W(...a), fb = W(...b), l = Math.hypot(fb[0] - fa[0], fb[1] - fa[1]);
    face([[fb[0], base, fb[1]], [fa[0], base, fa[1]], [fa[0], ya, fa[1]], [fb[0], yb, fb[1]]], 'ribLight', [[0, l], [0, 0], [ya - base, 0], [yb - base, l]], outward(fa, fb));
  };
  wallRib([u1, v0], [u1, v1], yAt(v0) - 0.3, yAt(v1) - 0.3);              // east
  wallRib([u0, v1], [u0, v0], yAt(v1) - 0.3, yAt(v0) - 0.3);              // west
  wallRib([u0, v0], [u1, v0], yAt(v0) - 0.3, yAt(v0) - 0.3);              // north
  const fs = frame(W(u1, v1), W(u0, v1));
  m.wall([W(u1, v1), W(u0, v1)], base, yAt(v1) - 0.3, 'white', { v0: base });
  for (const [a, b] of [[[u0, v0], [u1, v0]], [[u1, v0], [u1, v1]], [[u1, v1], [u0, v1]], [[u0, v1], [u0, v0]]]) m.wall([W(...a), W(...b)], (x, z) => yAt(local([x, z])[1]) - 0.3, (x, z) => yAt(local([x, z])[1]), 'chemistryGrille', { v0: 0 });
  m.slab(c, (x, z) => yAt(local([x, z])[1]), 'greySteel');
  m.thin(() => fs.plate(fs.len / 2 - 0.95, fs.len / 2 + 0.95, GROUND - 0.05, GROUND + 2.05, -0.03, 'greySteel'));
  m.foot.push(clockwise(c));
  // the grey shed (OpenStreetMap 1376891690, laser 6.95 with a 0.2 m rim): light grey panels
  const g = clockwise(Wp([[71.85, 31.55], [76.75, 31.55], [76.75, 37.75], [71.85, 37.75]]));
  m.block(g, 3.35, 6.95, { side: 'frm2Hall', top: 'frm2Membrane' });
  m.slab(g, 7.15, 'mensaAlu', { holes: [offset(g, -0.2, true)] });
  m.wall(offset(g, -0.2, true), 6.95, 7.15, 'frm2White', { closed: true, back: true });
  m.wall(g, 6.95, 7.15, 'mensaAlu', { closed: true });
  m.foot.push(g);
  // the yard off the north-east corner: a container and two upright tanks on a concrete pad (laser 6.1 and 8.1)
  const box = clockwise(Wp([[72.9, 3.35], [75.6, 3.35], [75.6, 6.75], [72.9, 6.75]]));
  m.block(box, 3.4, 6.12, { side: 'whitePanel', top: 'greySteel' });
  m.foot.push(box);
  for (const v of [10.45, 13.45]) m.column(...W(76.65, v), 0.95, 3.9, 8.1, 'whiteSteel', 12);
  m.ground.push({ cls: 'paving', poly: Wp([[72.0, 7.0], [79.5, 7.0], [79.5, 17.5], [72.0, 17.5]]) });
}

// ---------------------------------------------------------------- footprint and ground
// the outline split round the court, with the entrance hall's recess cut out of it; the recess and an apron before it, as
// far as the path from the street at u 18-20, are paved
{
  const e0 = U1 - ENTRY.t1, e1 = U1 - ENTRY.t0, back = V1 - ENTRY.depth;
  m.foot.push(clockwise(Wp([[U0, V0], [U1, V0], [U1, CT.v0], [U0, CT.v0]])));
  m.foot.push(clockwise(Wp([[U0, CT.v1], [U1, CT.v1], [U1, V1], [e1, V1], [e1, back], [e0, back], [e0, V1], [U0, V1]])));
  m.foot.push(clockwise(Wp([[U0, CT.v0], [CT.u0, CT.v0], [CT.u0, CT.v1], [U0, CT.v1]])));
  m.foot.push(clockwise(Wp([[CT.u1, CT.v0], [U1, CT.v0], [U1, CT.v1], [CT.u1, CT.v1]])));
  m.foot.push(clockwise(Wp([[CT.u0, CT.v0], [28.9, CT.v0], [28.9, CT.v1], [CT.u0, CT.v1]])));     // the court's wing
  m.ground.push({ cls: 'paving', poly: Wp([[e0 - 0.5, back], [e1 + 0.5, back], [e1 + 0.5, V1], [20.0, V1], [20.0, V1 + 2.3], [e0 - 0.5, V1 + 2.3]]) });
}

export default m;
