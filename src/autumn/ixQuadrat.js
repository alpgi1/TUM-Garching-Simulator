// The ix-quadrat entrance on the north side of the Magistrale. See docs/buildings/mi.md.
// The mapped frontage is skew to the main hall, so build it in its own local frame.
import * as T from 'three/webgpu';
import { FLOOR, N_BACK } from '../world/magistrale.js';
import { point } from './shapes.js';

const angle = Math.atan2(0.91, 9.85);
const c = Math.cos(angle),
  s = Math.sin(angle);
const x0 = -47.36,
  z0 = -11.69; // OSM 2092245139, centre of the hall door
const blue = 0x216fac,
  grey = 0x92a3ae,
  brass = 0xf0af32,
  dark = 0x223846;

export function exhibition(kit) {
  function at(x, y, d) {
    return point(x0 + x * c - d * s, FLOOR + y, z0 + x * s + d * c);
  }
  function box(col, x, y, d, w, h, depth, lit = false) {
    const p = at(x, y, d);
    (lit ? kit.lamp : kit.box)(col, p.x, p.y, p.z, w, h, depth, -angle);
  }
  // Narrow glazing bars, a blue transom and paired door leaves beneath the gallery.
  const centre = at(1.18, 0, 0);
  kit.solid(centre.x, centre.z, 9.89, 0.19, FLOOR, 4.18, -angle);
  box(0x465d66, -1.44, 2.1, -0.078, 4.62, 4.2, 0.045);
  box(0x364959, 3.49, 2.1, -0.667, 5.24, 4.2, 0.045);
  box(0x617b89, 3.49, 3.33, -0.041, 5.24, 1.68, 0.042);
  box(grey, 0.87, 1.5, -0.319, 0.021, 2.05, 0.674);
  for (const x of [-3.75, 6.11]) {
    const end = at(x, 0, 0);
    const depth = end.z - N_BACK;
    kit.box(grey, end.x, FLOOR + 2.1, end.z - depth / 2, 0.055, 4.2, depth);
    kit.solid(end.x, end.z - depth / 2, 0.067, depth, FLOOR, 4.18);
  }
  for (const x of [-3.75, -2.31, -0.87, 0, 0.87, 2.18, 3.49, 4.8, 6.11]) box(blue, x, 2.1, 0.051, 0.068, 4.2, 0.092);
  for (const h of [0.11, 2.52, 3.37, 4.14]) box(blue, 1.18, h, 0.051, 9.89, 0.085, 0.092);
  for (const side of [-1, 1]) {
    box(0x728a94, side * 0.431, 1.318, -0.019, 0.793, 2.32, 0.031);
    box(grey, side * 0.431, 0.209, 0.017, 0.802, 0.128, 0.045);
    box(grey, side * 0.118, 1.18, 0.117, 0.037, 0.58, 0.047);
    for (const y of [0.92, 1.44]) box(grey, side * 0.118, y, 0.056, 0.037, 0.032, 0.109);
  }
  const board = at(0, 2.945, 0.109);
  kit.sign('ixQuadrat', board.x, board.y, board.z, 1.602, 0.783, -angle);

  // Original studies of symmetry. A pair of mirrored yellow triangles at
  // left and four wireframe polyhedra in the right-hand bays. Display cases stay closed.
  for (const [x, w] of [
    [-2.31, 2.81],
    [3.49, 5.16],
  ]) {
    const depth = x < 0 ? 0.15 : 0.74;
    box(dark, x, 0.365, 0.078 - depth / 2, w, 0.73, depth);
    box(0xf4ddaf, x, 0.759, 0.091 - depth / 2, w, 0.048, depth);
    box(0xffefd7, x, 2.408, 0.088 - depth / 2, w - 0.2, 0.032, depth, true);
  }
  for (const [i, x] of [-3.03, -1.59, 1.525, 2.835, 4.145, 5.455].entries()) {
    const y = 1.514,
      depth = i < 2 ? 0.016 : -0.296;
    const post = (a, b, colour, r) => kit.pole(colour, at(x + a.x, y + a.y, depth + a.z), at(x + b.x, y + b.y, depth + b.z), r);
    const tint = [brass, brass, 0xdc4832, 0xa0cbcf, brass, 0xe47245][i];
    box(0xf3ebda, x, 0.889, depth, 0.403, 0.182, 0.101);
    box(dark, x, 0.91, depth + 0.058, 0.263, 0.036, 0.009);
    post(point(0, -0.55, 0), point(0, -0.284, 0), grey, 0.014);
    if (i < 2) {
      for (let j = 0; j < 3; j++) {
        const node = k => {
          const a = (k * Math.PI * 2) / 3 + 0.21;
          return point((i === 0 ? 1 : -1) * 0.477 * Math.cos(a), 0.477 * Math.sin(a), 0);
        };
        post(node(j), node(j + 1), tint, 0.032);
      }
    } else {
      const shape =
        i === 2
          ? new T.TetrahedronGeometry(0.485)
          : i === 3
            ? new T.OctahedronGeometry(0.455)
            : i === 4
              ? new T.IcosahedronGeometry(0.445)
              : new T.DodecahedronGeometry(0.445);
      const lines = new T.EdgesGeometry(shape);
      const vertices = lines.attributes.position;
      const node = k =>
        point(0, 0, 0)
          .fromBufferAttribute(vertices, k)
          .applyEuler(new T.Euler(0.32, 0.54, 0.21))
          .multiply(point(1, 1, 0.72));
      for (let j = 0; j < vertices.count; j += 2) post(node(j), node(j + 1), tint, 0.014);
      lines.dispose();
      shape.dispose();
    }
  }
}

export const exhibitPrint = [
  'ixQuadrat',
  '#15364d',
  (ctx, text) => {
    text('ix-quadrat', 21, 67, 68, '#fff6dd');
    text('Mathematik', 22, 141, 34, '#aad8dd', 400);
    text('00.09.011', 22, 198, 34, '#fff6dd');
    ctx.translate(402, 156);
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(32, -62);
      ctx.lineTo(69, -49);
      ctx.lineTo(27, -13);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? '#f2af3e' : '#d86144';
      ctx.fill();
    }
  },
];
