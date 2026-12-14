// prints.mjs: the two prints on the student's hoodie, drawn here as white line work on black (used as a mask).
//
// Left half: the chest, three block letters. Right half: the back, a loose pen sketch of the university's old clock tower
// in the city with the name under it. Both are drawn from scratch as strokes below; nothing is traced from a photo.
export const PRINT_SIZE = 1024;

/** Small deterministic random numbers, so the sketch is the same every time. */
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const wob = k => (rnd() - 0.5) * 2 * k;

/** A hand-drawn line: a little off, a little bent, sometimes drawn twice. */
function pen(points, { w = 5, wobble = 3, twice = 0.35 } = {}) {
  const once = () => {
    const p = points.map(([x, y]) => [x + wob(wobble), y + wob(wobble)]);
    let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
    for (let i = 1; i < p.length; i++) {
      const mx = (p[i - 1][0] + p[i][0]) / 2 + wob(wobble * 1.4), my = (p[i - 1][1] + p[i][1]) / 2 + wob(wobble * 1.4);
      d += `Q${mx.toFixed(1)} ${my.toFixed(1)} ${p[i][0].toFixed(1)} ${p[i][1].toFixed(1)}`;
    }
    return `<path d="${d}" stroke-width="${(w * (0.75 + rnd() * 0.5)).toFixed(1)}"/>`;
  };
  return once() + (rnd() < twice ? once() : '');
}

/** The tower seen on its corner: a left and a right face, storeys between cornices, a clock on each face. */
function tower() {
  const out = [];
  // the corner edges: x at the left, middle and right, with the faces running away to both sides
  const L = 232, M = 486, R = 792;
  const left = (t, y) => [M + (L - M) * t, y - 34 * t * (y < 420 ? -1 : 1) * (Math.abs(y - 420) / 420)];       // perspective: high lines fall, low lines rise
  const right = (t, y) => [M + (R - M) * t, y - 46 * t * (y < 420 ? -1 : 1) * (Math.abs(y - 420) / 420)];
  const level = (y, o) => { out.push(pen([left(1.04, y), left(0.5, y), left(0, y)], o)); out.push(pen([right(0, y), right(0.5, y), right(1.04, y)], o)); };
  const plumb = (face, t, y0, y1, o) => out.push(pen([face(t, y0), face(t, (y0 + y1) / 2), face(t, y1)], o));
  const rect = (face, t0, t1, y0, y1, o) => out.push(pen([face(t0, y0), face(t1, y0), face(t1, y1), face(t0, y1), face(t0, y0)], o));

  // parapet, attic, cornices
  level(84, { w: 6 }); level(112, { w: 5 }); level(128, { w: 4 });
  for (const f of [left, right]) { plumb(f, 0, 60, 130, { w: 6 }); plumb(f, 1, 60, 130, { w: 6 }); plumb(f, 0.5, 72, 112, { w: 4 }); }
  level(286, { w: 6 }); level(306, { w: 7, twice: 0.8 }); level(330, { w: 4 });
  // the corners, top to base
  for (const [y0, y1] of [[128, 290], [326, 700]]) { plumb(left, 0, y0, y1, { w: 7, twice: 0.9 }); plumb(left, 1, y0, y1, { w: 7, twice: 0.9 }); plumb(right, 1, y0, y1, { w: 7, twice: 0.9 }); }
  // upper storey: a row of narrow windows between pilasters
  for (const t of [0.1, 0.34, 0.62, 0.88]) { plumb(left, t, 138, 282, { w: 4 }); plumb(right, t, 138, 282, { w: 4 }); }
  for (const t of [0.16, 0.4, 0.68]) { rect(left, t, t + 0.12, 160, 250, { w: 4, twice: 0.2 }); rect(right, t, t + 0.13, 160, 250, { w: 4, twice: 0.2 }); }
  // clocks
  for (const [f, rx] of [[left, 46], [right, 62]]) {
    const [cx, cy] = f(0.5, 430), ring = r => { const p = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI * 2 + 0.4; p.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * 66 * r]); } return p; };
    out.push(pen(ring(1), { w: 6, wobble: 2, twice: 1 }), pen(ring(0.78), { w: 3, wobble: 2 }));
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; out.push(pen([[cx + Math.cos(a) * rx * 0.8, cy + Math.sin(a) * 53], [cx + Math.cos(a) * rx * 0.95, cy + Math.sin(a) * 62]], { w: 4, wobble: 1, twice: 0 })); }
    out.push(pen([[cx, cy], [cx + rx * 0.4, cy - 30]], { w: 6, wobble: 1 }), pen([[cx, cy], [cx - rx * 0.12, cy + 42]], { w: 5, wobble: 1 }));
    out.push(pen([f(0.12, 345), f(0.12, 690)], { w: 4 }), pen([f(0.88, 345), f(0.88, 690)], { w: 4 }));
  }
  // tall windows under the clocks
  for (const t of [0.17, 0.43, 0.7]) for (const f of [left, right]) {
    rect(f, t, t + 0.15, 560, 686, { w: 4 });
    plumb(f, t + 0.075, 566, 684, { w: 3, twice: 0 });
    out.push(pen([f(t, 612), f(t + 0.15, 612)], { w: 3, twice: 0 }));
  }
  // base, then the roofs of the wings running off to both sides
  level(704, { w: 7, twice: 1 }); level(724, { w: 4 });
  for (const t of [0.08, 0.3, 0.55, 0.8]) { plumb(left, t, 728, 792, { w: 4 }); plumb(right, t, 728, 792, { w: 4 }); }
  out.push(pen([[60, 742], [150, 748], [300, 772], [486, 812]], { w: 6, twice: 1 }), pen([[486, 812], [640, 786], [800, 764], [964, 752]], { w: 6, twice: 1 }));
  out.push(pen([[48, 690], [120, 694], [224, 706]], { w: 5 }), pen([[800, 702], [880, 694], [968, 688]], { w: 5 }));
  for (const x of [60, 92, 120]) out.push(pen([[x, 694], [x + 3, 744]], { w: 4 }));
  for (const x of [856, 900, 952]) out.push(pen([[x, 696], [x - 2, 756]], { w: 4 }));
  out.push(pen([[70, 792], [260, 806], [486, 846]], { w: 4 }), pen([[520, 842], [700, 824], [930, 806]], { w: 4, twice: 0 }));
  out.push(pen([[110, 852], [300, 864]], { w: 4 }), pen([[360, 868], [450, 872]], { w: 4 }), pen([[560, 872], [700, 866], [900, 858]], { w: 4 }));
  return out.join('');
}

/** Three block letters on a strict grid: bars of one width, the gaps as wide as the bars. */
function letters() {
  const u = 92, x0 = (PRINT_SIZE - 10 * u) / 2, y0 = 330, h = 4.4 * u;
  const bar = (x, y, w, hh) => `<rect x="${(x0 + x * u).toFixed(1)}" y="${(y0 + y * u).toFixed(1)}" width="${(w * u).toFixed(1)}" height="${(hh * u).toFixed(1)}"/>`;
  const H = h / u;
  return [
    bar(0, 0, 3, 1), bar(1, 0, 1, H),                                           // T, its bar running into the U
    bar(3, 0, 1, H), bar(3, H - 1, 3, 1), bar(5, 0, 1, H),                      // U
    bar(5, 0, 5, 1), bar(7, 0, 1, H), bar(9, 0, 1, H),                          // M, hanging from the U's right stroke
  ].join('');
}

export function printsSvg() {
  seed = 7;
  const S = PRINT_SIZE;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${S * 2}" height="${S}" viewBox="0 0 ${S * 2} ${S}">
    <rect width="${S * 2}" height="${S}" fill="#000"/>
    <g fill="#fff">${letters()}</g>
    <g transform="translate(${S} 0)" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round">${tower()}</g>
    <text x="${S * 1.5}" y="956" fill="#fff" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="60" letter-spacing="1">Technische Universität München</text>
  </svg>`;
}
