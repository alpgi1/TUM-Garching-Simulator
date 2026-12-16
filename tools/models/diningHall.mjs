// Mensa public circulation. Measurements, assumptions and photo sources
// in docs/buildings/mensa.md. The drawing fixes the stair opening between
// column lines. Only the public parts of the plan are accessible.
import { W, bay as b, floor, upper, flight } from '../../src/world/mensa.js';

export function diningHall(m) {
  const size = 75.6,
    x = 16 * b,
    pass = 5 * b,
    hall = 9 * b,
    north = 13 * b,
    south = 24 * b,
    end = 20 * b;
  const ceiling = 7.4,
    roof = 14.44,
    wall = 'concrete',
    paving = 'mensaFloor';
  const point = (u, y, v) => {
    const [x, z] = W(u, v);
    return [x, y, z];
  };
  const rect = (l, t, r, d) => [W(l, t), W(r, t), W(r, d), W(l, d)];
  const piece = (l, t, r, d, y, h, mat = wall) => m.box(point((l + r) / 2, y + h / 2, (t + d) / 2), [r - l, h, d - t], mat, 8);
  const slab = (l, t, r, d, y, mat, down = false) => m.slab(rect(l, t, r, d), y, mat, { down });
  const column = (u, v, y, top) => {
    const [px, pz] = W(u, v);
    m.column(px, pz, 0.171, y, top, 'darkSteel', 14);
  };
  const { west, east, foot, top, n } = flight;
  const slot = rect(west, top, east, foot);
  // Upper slab and its underside. The down-facing ceilings are needed by
  // CollisionWorld to recognise walkable spaces below another floor.
  const court = rect(pass, north, x, south);
  m.slab(rect(0, 0, size, size), upper, paving, { holes: [court, slot] });
  m.slab(rect(0.01, 0.01, size - 0.01, size - 0.01), roof, 'mensaSoffit', { down: true, holes: [court] });
  m.slab(rect(x, hall, size, size), ceiling, 'mensaSoffit', { down: true, holes: [slot] });
  slab(0, hall, pass, south, ceiling, 'mensaSoffit', true);
  slab(0, hall, pass, south, floor, paving);
  slab(x, hall, end, size, floor, paving);
  slab(end, hall, size, 11 * b, floor, paving);
  // Service rooms. Close their inner faces and continue the apron into
  // the east doorway. The lower corridor runs all the way to the courtyard.
  // Leave bays 5–7 clear for the covered north passage. The kitchen starts at bay 7.
  piece(7 * b, hall, x + 0.16, hall + 0.035, floor, ceiling - floor, 'darkSteel');
  piece(0, hall - 0.18, pass, hall, floor, ceiling - floor);
  piece(0, south, pass, south + 0.19, floor, ceiling - floor);
  piece(x, hall - 0.18, size, hall, floor, ceiling - floor);
  piece(end, 11 * b, size, 11 * b + 0.18, floor, ceiling - floor);
  piece(end, 11 * b, end + 0.2, size, floor, ceiling - floor);
  for (const s of [-1, 1]) {
    const u = size - 1.79,
      mid = 10 * b + (s * (b + 1.24)) / 2;
    piece(u - 0.046, mid - (b - 1.24) / 2, u + 0.046, mid + (b - 1.24) / 2, floor, ceiling - floor, 'glassDoor');
  }
  for (const v of [32.55, 37.77, 42.99, 48.21, 53.43, 58.65, 63.87, 69.09, 74.31]) column(43.06, v, floor, ceiling);
  for (const u of [1.32, 6.52, 11.73]) for (const v of [27.3, 32.56, 42.99, 53.42, 58.64]) column(u, v, floor, ceiling);

  // Wide, shallow stone steps. An upstand on each side supports a
  // charcoal handrail. The southern parapet protects the upper landing.
  const rise = (upper - floor) / n,
    run = (foot - top) / n;
  for (let i = 0; i < n; i++) {
    const v = foot - i * run,
      h = floor + rise * (i + 1);
    piece(west, v - run, east, v, floor - 0.04, h - floor + 0.04, paving);
    m.thin(() => piece(west, v - 0.03, east, v + 0.006, h - 0.036, 0.039, 'magiDark'));
  }
  for (const u of [west, east]) {
    piece(u - 0.125, top, u + 0.125, foot, floor, upper + 1.16 - floor);
    const offset = u === west ? 0.184 : -0.184;
    m.thin(() => {
      m.beam(point(u + offset, upper + 0.887, top), point(u + offset, floor + 1.03, foot), 0.091, 0.083, 'magiDark');
      for (let j = 0; j <= 10; j++) {
        const f = j / 10,
          y = upper + 0.887 - (upper - floor - 0.143) * f,
          v = top + (foot - top) * f;
        m.beam(point(u, y - 0.042, v), point(u + offset, y - 0.042, v), 0.036, 0.051, 'magiDark');
      }
    });
  }
  piece(west - 0.11, foot, east + 0.11, foot + 0.19, upper - 0.25, 1.41);
  // The concrete rim sits behind the opaque outer cladding. It reads
  // from inside, where the original outward facing panels were invisible.
  const rim = (l, t, r, d, y = 13.6) => piece(l, t, r, d, y, roof - y, 'mensaSoffit');
  rim(0.04, 0, size - 0.04, 0.19, 11.6);
  rim(0, size - 0.19, size, size);
  rim(0, 0, 0.19, size);
  rim(size - 0.19, 0, size, size);
  rim(pass - 0.12, north - 0.19, x + 0.12, north);
  rim(pass - 0.12, south, x + 0.12, south + 0.19);
  rim(pass - 0.19, north, pass, south);
  rim(x, north, x + 0.19, south);
  // Partition the two service cores flanking the serving counters.
  for (const [a, d] of [
    [0, pass],
    [end, size],
  ])
    piece(a, 0, d, hall, upper, roof - upper, 'mensaSoffit');
  // The upstairs plan has eight column axes across the full width.
  // The northern servery adds intermediate rows in the other direction.
  for (let i = 0; i < 15; i += 2)
    for (let j = 0; j < 15; j++) {
      if (j > 4 && j % 2) continue;
      const u = (0.5 + 2 * i) * b,
        v = (0.5 + 2 * j) * b;
      if (v < hall && (u < pass || u > end)) continue;
      if (v >= north && v <= south && ((u >= pass && u <= x) || (u >= west && u <= east && v <= foot))) continue;
      column(u, v, upper, 13.775);
    }
  // Transoms and glazing bars are visual detail, with continuous
  // collision supplied by the clear panes in the original facade.
  m.thin(() => {
    const grid = (u, v, toU, toV, y, head, step, doors = []) => {
      const len = Math.hypot(toU - u, toV - v),
        du = (toU - u) / len,
        dv = (toV - v) / len;
      const at = (s, h) => point(u + s * du, h, v + s * dv);
      const beam = (s, t, h, w) => m.beam(at(s, h), at(t, h), 0.095, w, 'mensaAlu');
      for (let i = 0; i <= len + 0.01; i += step) {
        if (!doors.some(c => Math.abs(i - c) < 1.22)) m.beam(at(i, y), at(i, head), 0.079, 0.106, 'mensaAlu');
      }
      beam(0, len, head - 0.054, 0.11);
      if (y === upper) {
        beam(0, len, 9.68, 0.083);
        beam(0, len, upper + 0.041, 0.08);
      } else {
        beam(0, len, 7.13, 0.14);
        for (const c of doors) {
          for (const d of [-1, 1]) m.beam(at(c + d * 1.25, y), at(c + d * 1.25, head), 0.105, 0.117, 'mensaAlu');
          beam(c - 1.28, c + 1.28, 7.23, 0.33);
        }
      }
    };
    for (const [u, v, w, d] of [
      [0.16, size, 0.16, hall],
      [size - 0.16, hall, size - 0.16, size],
      [0, size - 0.16, size, size - 0.16],
      [pass, north - 0.16, x, north - 0.16],
      [pass, south + 0.16, x, south + 0.16],
      [pass - 0.16, north, pass - 0.16, south],
      [x + 0.16, north, x + 0.16, south],
    ])
      grid(u, v, w, d, upper, 13.6, b);
    grid(0.16, hall, 0.16, south, floor, ceiling, b / 2);
    grid(pass - 0.16, hall, pass - 0.16, south, floor, ceiling, b / 2, [b, 8 * b, 14 * b]);
    grid(x + 0.16, size, x + 0.16, hall, floor, ceiling, b / 2, [2.5 * b, 6.5 * b, 16.5 * b, 19 * b]);
    grid(x, size - 0.16, end, size - 0.16, floor, ceiling, b / 2, [2 * b]);
  });
}
