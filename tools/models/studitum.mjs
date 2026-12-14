// studitum.mjs: StudiTUM Garching, the student house (Staatliches Bauamt München 2, 2017-2019), modelled by hand. A white
// rendered block of a tall ground floor and two storeys, a bronze frame round the gallery window on the north side,
// a roof terrace round a set-back top storey, and at the west end a screen of bronze expanded metal in front of an
// escape stair and a small paved terrace. Sizes and sources: docs/buildings/studitum.md.
// Heights are world metres (470 m above sea level = 0).
import { DEG, Model } from './kit.mjs';

const m = new Model('studitum', { replaces: ['DEBY_LOD2_108180804'] });
const FOOT = 3;                                        // walls start below the ground (4.4 north and west, 4.9 south)

// The building's own frame: s along (east), t across (north). The long sides run 8.15 degrees off east.
const C = [143.45, -404.1], E = [Math.cos(8.15 * DEG), Math.sin(8.15 * DEG)], N = [E[1], -E[0]];
const W = ([s, t]) => [C[0] + s * E[0] + t * N[0], C[1] + s * E[1] + t * N[1]];
const path = pts => pts.map(W);
const P3 = (st, y) => { const [x, z] = W(st); return [x, y, z]; };
const T = (x, z) => (x - C[0]) * N[0] + (z - C[1]) * N[1];            // t of a world point
const rect = (s0, t0, s1, t1) => path([[s0, t1], [s1, t1], [s1, t0], [s0, t0]]);

const HS = 17, HT = 7;                                 // the main block: half length and half width
const DECK = 17.6, TOP = 19;                           // roof terrace and parapet
const STAFF = { w: -6.95, e: 10.35, n: 4.1, roof: 20.95, top: 21.5 };   // the top storey, flush with the south side
const ZONE = -19.75, OPEN = 1.4, SCREEN = 16.9;        // the screen's line, the north end of its opening, its top

// punched windows of the two upper storeys (centres along s, 1.9 m wide), the same on the south side
const COLS = [-14.25, -11.3, -8.4, -5.35, -2.3, 4.6, 7.7], ROWS = [[11.7, 13.85], [15, 17.2]];
const win = (u, y0, y1, w = 1.9) => ({ s0: u - w / 2, s1: u + w / 2, y0, y1, depth: 0.2, mat: 'studiWindow', side: 'studiRender', sill: 'studiBronze' });

// ---------------------------------------------------------------- the main block
{
  // north: the entrance set back under the bronze frame, two rows of windows (path from the west end, u = s + 17)
  const north = [{ s0: 11, s1: 25.8, y0: 4.4, y1: 7.9, depth: 1.1, mat: 'studiGlass', side: 'studiRender', sill: 'plate' },
    ...COLS.flatMap(c => ROWS.map(([a, b]) => win(c + HS, a, b)))];
  m.wall(path([[-HS, HT], [HS, HT]]), FOOT, TOP, 'studiRender', { openings: north, v0: 4.4 });
  // east: three columns of large windows on the gallery level and both storeys (u = 7 - t), closer to the north corner
  const east = [2, 4.9, 7.8].flatMap(c => [[7.7, 10.5], ...ROWS].map(([a, b]) => win(c, a, b, 2.4)));
  m.wall(path([[HS, HT], [HS, -HT]]), FOOT, TOP, 'studiRender', { openings: east, v0: 4.4 });
  // south (no photo): the hall's tall windows below the same two rows, glass doors to the sunken terrace; the top
  // storey stands flush on this side, so the wall runs up to its parapet there (u = 17 - s on each part)
  const south = (s0, s1, y1, rows) => {
    const open = COLS.filter(c => c < s0 - 1 && c > s1 + 1).flatMap(c => rows.filter(([a]) => a > 6 || c < 5 || c > 9.5).map(([a, b]) => win(s0 - c, a, b)));
    if (s0 > 9.3 && s1 < 5.2) open.push({ s0: s0 - 9.3, s1: s0 - 5.2, y0: 4.9, y1: 7.6, depth: 0.2, mat: 'studiGlass', side: 'studiRender', sill: 'plate' });
    m.wall(path([[s0, -HT], [s1, -HT]]), FOOT, y1, 'studiRender', { openings: open, v0: 4.4 });
  };
  const hall = [[5.4, 9.9], ...ROWS];                 // (no hall window over the terrace doors)
  south(HS, STAFF.e, TOP, hall);
  south(STAFF.e, STAFF.w, STAFF.top, [...hall, [18.3, 20.4]]);
  south(STAFF.w, -HS, TOP, hall);
  // west, painted olive behind the screen: two French doors on the terrace, windows above them (u = t + 7)
  const pane = (s0, s1, y0, y1, door) => ({ s0, s1, y0, y1, depth: 0.15, mat: door ? 'glassDoor' : 'studiWindow', side: 'studiOlive', sill: door ? 'plate' : 'studiBronze' });
  const west = [[1.75, 4.15], [4.85, 7.25]].flatMap(([a, b]) => [pane(a, b, 4.4, 7, true), pane(a, b, 8.05, 10.55)]).concat(ROWS.map(([y0, y1]) => pane(5, 7.1, y0, y1)));
  m.wall(path([[-HS, -HT], [-HS, HT]]), FOOT, TOP, 'studiOlive', { openings: west, v0: 4.4 });
  m.foot.push(rect(-HS, -HT, HS, HT));
  // the roof terrace: a timber deck inside a broad parapet lined with bronze sheet
  m.roof(rect(-HS, -HT, HS, HT), DECK, TOP - DECK, { top: 'studiDeck', wall: 'studiBronze', cap: 'greySteel', t: 0.9 });
  m.thin(() => m.wall(path([[-HS - 0.02, HT + 0.02], [HS + 0.02, HT + 0.02], [HS + 0.02, -HT - 0.02], [-HS - 0.02, -HT - 0.02]]), TOP - 0.12, TOP + 0.02, 'studiBronze', { closed: true }));   // the coping's edge
}

// ---------------------------------------------------------------- the bronze frame round the gallery window (north)
{
  const [a, b, out] = [-16, 16.2, HT + 0.45];
  m.wall(path([[a, out], [b, out]]), 7.9, 10.85, 'studiBronze', { openings: [{ s0: 0.3, s1: b - a - 0.3, y0: 8.4, y1: 10.35, depth: 0.3, mat: 'studiGlass', side: 'studiBronze', sill: 'studiBronze' }] });
  m.wall(path([[a, HT], [a, out]]), 7.9, 10.85, 'studiBronze');
  m.wall(path([[b, out], [b, HT]]), 7.9, 10.85, 'studiBronze');
  m.slab(rect(a, HT, b, out), 10.85, 'studiBronze');
  m.slab(rect(a, HT, b, out), 7.9, 'studiBronze', { down: true });
}

// ---------------------------------------------------------------- the top storey (no photo: plain, glass towards the terrace)
{
  const { w, e, n, roof, top } = STAFF;
  m.wall(path([[w, -HT], [w, n]]), DECK, top, 'studiRender', { openings: [{ s0: 7.4, s1: 8.6, y0: DECK, y1: 20, depth: 0.15, mat: 'glassDoor' }] });
  m.wall(path([[w, n], [e, n]]), DECK, top, 'studiRender', { openings: [{ s0: 1, s1: e - w - 1, y0: DECK + 0.1, y1: 20.4, depth: 0.15, mat: 'studiGlass', side: 'studiRender' }] });
  m.wall(path([[e, n], [e, -HT]]), DECK, top, 'studiRender', { openings: [{ s0: 2.5, s1: 3.7, y0: DECK, y1: 20, depth: 0.15, mat: 'glassDoor' }] });
  m.roof(rect(w, -HT, e, n), roof, top - roof, { top: 'bitumen', wall: 'studiRender', cap: 'greySteel', t: 0.3 });
  m.block(rect(3.2, -5.9, 6.2, -3.4), roof, 21.9, { side: 'studiRender', top: 'greySteel' });     // stair and lift overrun
}

// ---------------------------------------------------------------- the screen of expanded metal at the west end
{
  // west side: open below 10.6 m from the south corner to the escape stair; south side: open below the same line
  const gate = [{ s0: 0, s1: OPEN + HT, y0: FOOT, y1: 10.6, depth: 0, mat: 'none' }];
  for (const back of [false, true]) {
    const d = back ? 0.04 : 0;
    m.wall(path([[ZONE + d, -HT + d], [ZONE + d, HT - 0.3]]), FOOT, SCREEN, 'studiMesh', { openings: gate, back });
    m.wall(path([[-HS, -HT + d], [ZONE + d, -HT + d]]), 10.6, SCREEN, 'studiMesh', { back });
    m.wall(path([[-HS, OPEN + d], [ZONE + d, OPEN + d]]), FOOT, 10.6, 'studiMesh', { back });     // closes off the stair
  }
  // the north side is rendered, as the block it continues
  m.block(rect(ZONE, HT - 0.3, -HS, HT), FOOT, TOP, { side: 'studiRender', top: 'greySteel' });
  // the screen's bronze corner post covers the block's west end
  const [cx, cz] = W([ZONE + 0.02, HT - 0.16]);
  m.box([cx, (FOOT + TOP) / 2, cz], [0.1, TOP - FOOT, 0.34], 'studiBronze', 8.15);
  m.thin(() => {
    // the open frame on top, the lintel over the opening
    for (const t of [-HT, -4.6, -2.3, 0, 2.3, 4.6, HT - 0.3]) m.beam(P3([ZONE, t], SCREEN), P3([ZONE, t], TOP), 0.1, 0.1, 'studiBronze', { ends: false });
    m.beam(P3([-HS - 0.1, -HT], SCREEN), P3([-HS - 0.1, -HT], TOP), 0.1, 0.1, 'studiBronze', { ends: false });
    for (const y of [SCREEN, (SCREEN + TOP) / 2, TOP]) {
      m.beam(P3([ZONE, -HT], y), P3([ZONE, HT - 0.3], y), 0.1, 0.1, 'studiBronze');
      m.beam(P3([ZONE, -HT], y), P3([-HS, -HT], y), 0.1, 0.1, 'studiBronze');
    }
    for (const t of [-4.6, -2.3, 0, 2.3, 4.6]) m.beam(P3([ZONE, t], TOP), P3([-HS, t], TOP), 0.08, 0.1, 'studiBronze');
    m.beam(P3([ZONE, OPEN], 10.5), P3([ZONE, -HT], 10.5), 0.14, 0.2, 'studiBronze');
    m.beam(P3([ZONE, -HT], 10.5), P3([-HS, -HT], 10.5), 0.14, 0.2, 'studiBronze');
    // the escape stair behind the screen: flights in two lanes, landings at the north end, and walkways along the
    // wall over the terrace on the storeys (laser)
    const levels = [4.4, 7.6, 10.85, 12.55, 14.25, 15.9, 17.6], mid = -18.4;
    for (let k = 0; k + 1 < levels.length; k++) {
      const [y0, y1] = [levels[k], levels[k + 1]], north = k % 2 === 0, [t0, t1] = north ? [1.6, 5] : [5, 1.6];
      const lane = north ? rect(ZONE + 0.1, 1.6, mid, 5) : rect(mid, 1.6, -HS, 5), y = (x, z) => y0 + (y1 - y0) * (T(x, z) - t0) / (t1 - t0);
      m.slab(lane, y, 'greySteel');
      m.slab(lane, (x, z) => y(x, z) - 0.15, 'greySteel', { down: true });
      const land = north ? rect(ZONE + 0.1, 5, -HS, HT - 0.3) : rect(mid, -2.5, -HS, 1.6);
      m.slab(land, y1, 'greySteel');
      m.slab(land, y1 - 0.12, 'greySteel', { down: true });
    }
  });
  // the paved terrace inside the screen and in front of it, and the paved strip west of it from the north pavement to
  // the path in the south (aerial photo)
  m.ground.push({ cls: 'slab', poly: [[119.3, -415.6], [127.3, -415.6], W([-HS, HT]), W([-HS, -HT]), [125.5, -399], [118.5, -399]] });
  // the flat paved yard east of the house inside the hedge (laser 4.4, like the street) and the paved strip along the
  // south wall in front of the western part
  m.ground.push({ cls: 'slab', poly: rect(HS, -7.3, 23, 6.8) });
  m.ground.push({ cls: 'slab', poly: rect(-13, -9.2, -1.5, -HT) });
}

export default m;
