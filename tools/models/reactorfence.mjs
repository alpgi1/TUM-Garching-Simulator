// reactorfence.mjs: the security fence round the reactor site (the Atom-Ei, FRM II, the Zyklotron and the support buildings).
// The site is closed to the public, so the fence is a collision line: its bars and posts stop the player, all gates are shut.
//
// Line: OpenStreetMap ways 200723590 (from the Zyklotron round the south, east and north to the gate building), 253517564
// (the west side, from the Zyklotron to the gate building) and the short spur 449987542; each main line starts a little
// inside the Zyklotron's wall and ends a little inside the gate building's (frm2gate.mjs), so there is no gap. The laser
// finds the top 2.5-2.8 m above the ground. Look (Atomei.JPG): panels of flat upright bars in dark grey-green between square
// posts, a top and a bottom rail (also the 2009 photo from the north), and on every post a Y of two arms with strands of
// barbed wire. See
// docs/buildings/reactor-fence.md. Heights are world metres (470 m above sea level = 0); the ground under every post was
// sampled from the baked terrain (data/pack, 2026-12-15) and is kept here in centimetres.
import { Model, DEG } from './kit.mjs';

const m = new Model('reactorfence');
const PANEL = 2.5, PITCH = 0.18, BAR = 0.07, TOP = 2.2, RAIL = 0.06, POST = 0.1, DOWN = 0.3, ARM = 0.6, LEAN = 30 * DEG;
const WIRES = [0.5, 1];                         // strands along each arm, as shares of its length
const MAT = 'reactorfenceGreen';

// side: where the public is, seen along the line (1 right, -1 left, 0 both)
const LINES = [
  { side: 1, pts: [                              // way 200723590
    [412.6, -261], [412.8, -260.2], [415.6, -259.8], [416.3, -259.7], [421.2, -259.1], [430.7, -257.9],
    [430.8, -279.8], [434.2, -279.4], [436.9, -279], [439.8, -278.5], [443.3, -278], [482, -272.4], [473.3, -210.2],
    [492.7, -207.5], [491.8, -202.3], [499.2, -201.3], [513.1, -199.6], [516.4, -199.1], [519.5, -198.7],
    [523.3, -198.2], [527.2, -197.7], [531.3, -197.1], [539.5, -199.5], [575.9, -209.7], [616.2, -221],
    [634.5, -358.5], [629.2, -360.1], [554.5, -381.9], [553.4, -382.3], [549.7, -383.4], [543.8, -385.4],
    [542.3, -385.9], [506.3, -397.7], [487.9, -403.7], [445, -417.8], [380.9, -425.8], [360.9, -428.8],
    [358.7, -415.4], [358.9, -414]], g: [
    432, 430, 430, 430, 429, 425, 426, 434, 434, 438, 443, 440, 440, 442, 439, 436, 436, 438, 437, 437, 439, 437,
    435, 433, 431, 428, 424, 419, 417, 420, 424, 429, 429, 432, 435, 432, 430, 431, 435, 435, 437, 439, 439, 438,
    435, 437, 436, 437, 436, 435, 435, 438, 439, 438, 436, 437, 436, 435, 433, 434, 436, 435, 435, 435, 436, 437,
    438, 440, 439, 436, 437, 438, 439, 439, 445, 459, 454, 454, 464, 474, 480, 463, 434, 433, 431, 433, 432, 431,
    433, 433, 433, 433, 431, 429, 430, 430, 427, 429, 431, 432, 429, 421, 417, 415, 413, 414, 414, 415, 418, 416,
    416, 414, 413, 412, 412, 410, 412, 414, 412, 408, 407, 406, 405, 405, 405, 407, 409, 412, 413, 411, 410, 409,
    410, 413, 418, 414, 408, 416, 418, 417, 416, 415, 415, 414, 413, 412, 413, 416, 414, 413, 413, 412, 410, 408,
    406, 408, 409, 409, 411, 413, 415, 413, 413, 412, 410, 411, 407, 410, 413, 415, 414, 415, 415, 417, 418, 417,
    417, 413, 415, 411, 409, 408, 408, 407, 409, 407, 403, 398, 396, 395, 399, 399, 407, 412, 414, 414, 411, 410,
    412, 416, 418, 420, 420, 420, 417, 416, 420, 425, 430, 433, 433, 434, 438, 445, 453, 455, 456, 462, 465, 474,
    477, 479, 479, 487, 489, 494, 500, 502, 504, 508, 511, 516, 528, 531, 528, 527, 527, 530, 534, 533, 530, 526,
    529, 532, 532, 528, 522, 520, 517, 512, 508, 502, 496, 495, 493, 490, 487, 481, 480, 476, 474, 475, 473, 468,
    463, 459, 461, 453, 449, 447, 445, 445, 446, 445, 446, 441, 436, 432, 430, 426, 426, 429, 427, 428, 430, 433,
    435, 434, 434, 433, 432, 432, 434, 433, 432, 432, 433, 435, 434, 434, 433, 432, 429, 429, 430, 431, 434, 440,
    440, 440, 440, 437, 433, 437, 440, 440, 439, 438, 437, 437] },
  { side: -1, pts: [                             // way 253517564
    [364.6, -271.2], [361.9, -271.6], [359, -272], [351.9, -273], [352.2, -275.3], [358.2, -318.9], [364.4, -361.7],
    [360.7, -362.3], [362.1, -371.8], [363.4, -379.7], [363.8, -383.4], [364.5, -386.4], [364.3, -388.6]], g: [
    432, 428, 425, 421, 421, 424, 426, 430, 430, 426, 420, 418, 417, 417, 420, 419, 421, 423, 424, 425, 425, 424,
    424, 423, 424, 419, 417, 418, 421, 422, 424, 425, 424, 421, 419, 417, 417, 417, 417, 419, 426, 426, 427, 429,
    423, 424, 431, 431, 424, 422, 421, 428, 436, 433, 430, 431, 430, 432, 436, 440] },
  { side: 0, pts: [[527.2, -197.7], [521.4, -184.8], [520.9, -183.8]], g: [429, 431, 428, 426, 426, 427, 427, 426] },   // way 449987542
];

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(q => q / l); };
const UP = [0, 1, 0];

/** A face turned to look along dir; both ways if two. */
function quad(pts, mat, dir, uvs, two = false) {
  const ok = dot(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])), dir) >= 0;
  m.face(ok ? pts : pts.slice().reverse(), mat, ok ? uvs : uvs?.slice().reverse());
  if (two) m.face(ok ? pts.slice().reverse() : pts, mat, ok ? uvs?.slice().reverse() : uvs);
}

for (const { side, pts, g } of LINES) {
  const two = side === 0;
  // posts: every vertex, and evenly between, at most PANEL apart; seg: the segment a post ends
  const posts = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i], pts[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / PANEL));
    for (let k = i ? 1 : 0; k <= n; k++) posts.push({ x: a[0] + (b[0] - a[0]) * k / n, z: a[1] + (b[1] - a[1]) * k / n, seg: i });
  }
  if (posts.length !== g.length) throw new Error(`reactorfence: ${posts.length} posts, ${g.length} ground heights`);
  posts.forEach((p, j) => { p.g = g[j] / 100; });
  // each segment's direction and the side the public is on (for side 0: the right)
  const segs = pts.slice(1).map((b, i) => {
    const a = pts[i], d = unit([b[0] - a[0], 0, b[1] - a[1]]);
    return { d, n: side < 0 ? [d[2], 0, -d[0]] : [-d[2], 0, d[0]] };
  });
  // at a post: the mean of the segments it joins
  posts.forEach((p, j) => {
    const s = [segs[p.seg], segs[Math.min(p.seg + 1, segs.length - 1)]], last = j === posts.length - 1, first = j === 0;
    const use = first || last || posts[j + 1].seg === p.seg ? [segs[p.seg]] : s;
    p.t = unit(use.reduce((q, o) => add(q, o.d), [0, 0, 0]));
    p.n = unit(use.reduce((q, o) => add(q, o.n), [0, 0, 0]));
    p.arms = [1, -1].map(k => add(add([0, 0, 0], p.n, k * Math.sin(LEAN)), UP, Math.cos(LEAN)));
    p.base = [p.x, p.g + TOP + 0.04, p.z];
  });
  const armAt = (p, i, f) => add(p.base, p.arms[i], ARM * f);

  // panels: bars, top rail and bottom rail
  for (let j = 0; j + 1 < posts.length; j++) {
    const a = posts[j], b = posts[j + 1], { d, n } = segs[b.seg], Lp = Math.hypot(b.x - a.x, b.z - a.z);
    const at = (s, y, o = 0) => [a.x + d[0] * s + n[0] * o, y, a.z + d[2] * s + n[2] * o], gAt = s => a.g + (b.g - a.g) * s / Lp;
    const avail = Lp - POST, nb = Math.max(1, Math.round(avail / PITCH)), step = avail / nb;
    for (let k = 0; k < nb; k++) {
      const c = POST / 2 + step * (k + 0.5), s0 = c - BAR / 2, s1 = c + BAR / 2, y0 = gAt(c) - DOWN, y1 = gAt(c) + TOP - RAIL / 2;
      quad([at(s0, y0), at(s1, y0), at(s1, y1), at(s0, y1)], MAT, n, [[0, 0], [BAR, 0], [BAR, y1 - y0], [0, y1 - y0]], two);
    }
    const s0 = POST / 2, s1 = Lp - POST / 2;
    for (const o of two ? [0.02, -0.02] : [0.02]) {
      const dir = o > 0 ? n : n.map(q => -q);
      for (const [r0, r1] of [[TOP - RAIL, TOP], [0.08, 0.14]]) {
        quad([at(s0, gAt(s0) + r0, o), at(s1, gAt(s1) + r0, o), at(s1, gAt(s1) + r1, o), at(s0, gAt(s0) + r1, o)], MAT, dir, [[0, 0], [s1 - s0, 0], [s1 - s0, RAIL], [0, RAIL]]);
      }
    }
    m.thin(() => {
      quad([at(s0, gAt(s0) + TOP, -0.02), at(s1, gAt(s1) + TOP, -0.02), at(s1, gAt(s1) + TOP, 0.02), at(s0, gAt(s0) + TOP, 0.02)], MAT, UP, [[0, 0], [s1 - s0, 0], [s1 - s0, 0.04], [0, 0.04]]);
      // barbed wire along the arms
      for (const i of [0, 1]) for (const f of WIRES) {
        const pa = armAt(a, i, f), pb = armAt(b, i, f), L = Math.hypot(pb[0] - pa[0], pb[2] - pa[2]);
        quad([add(pa, UP, -0.005), add(pb, UP, -0.005), add(pb, UP, 0.005), add(pa, UP, 0.005)], 'greySteel', n, [[0, 0], [L, 0], [L, 0.01], [0, 0.01]], two);
      }
    });
  }

  // posts: square, the side away from the public left out; an arm on each
  for (const p of posts) {
    const c = (i, k, y) => [p.x + p.t[0] * i * POST / 2 + p.n[0] * k * POST / 2, y, p.z + p.t[2] * i * POST / 2 + p.n[2] * k * POST / 2];
    const y0 = p.g - DOWN, y1 = p.g + TOP + 0.04, h = y1 - y0, uv = [[0, 0], [POST, 0], [POST, h], [0, h]];
    quad([c(-1, 1, y0), c(1, 1, y0), c(1, 1, y1), c(-1, 1, y1)], MAT, p.n, uv);
    quad([c(1, 1, y0), c(1, -1, y0), c(1, -1, y1), c(1, 1, y1)], MAT, p.t, uv);
    quad([c(-1, -1, y0), c(-1, 1, y0), c(-1, 1, y1), c(-1, -1, y1)], MAT, p.t.map(q => -q), uv);
    if (two) quad([c(1, -1, y0), c(-1, -1, y0), c(-1, -1, y1), c(1, -1, y1)], MAT, p.n.map(q => -q), uv);
    quad([c(-1, -1, y1), c(1, -1, y1), c(1, 1, y1), c(-1, 1, y1)], MAT, UP, [[0, 0], [POST, 0], [POST, POST], [0, POST]]);
    m.thin(() => {                                // the Y: one arm leaning out, one in
      const w = add([0, 0, 0], p.t, 0.025);
      for (const [i, arm] of p.arms.entries()) {
        const e = armAt(p, i, 1), face = unit(sub(p.n, add([0, 0, 0], arm, dot(p.n, arm))));
        quad([add(p.base, w, -1), add(p.base, w), add(e, w), add(e, w, -1)], 'greySteel', face, [[0, 0], [0.05, 0], [0.05, ARM], [0, ARM]], two);
      }
    });
  }
}

export default m;
