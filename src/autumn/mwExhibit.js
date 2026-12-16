// A visual interpretation of the illuminated vessels in the two Commons
// close-ups. The display is scenery. No part is a working instrument.
import * as T from 'three/webgpu';
import { point as p } from './shapes.js';

const F = 6.01,
  frame = 0x263e48,
  silver = 0x9ca9aa,
  ring = 0x224557,
  brass = 0xc8873c;
const bowl = new T.LatheGeometry(
  [
    [0, 0],
    [0.09, 0.02],
    [0.15, 0.07],
    [0.18, 0.145],
    [0.18, 0.7],
    [0.162, 0.76],
    [0.09, 0.79],
    [0, 0.79],
  ].map(([r, h]) => new T.Vector2(r, h)),
  20,
);
const glass = new T.MeshStandardNodeMaterial({
  transparent: true,
  opacity: 0.29,
  roughness: 0.14,
  metalness: 0.26,
  depthWrite: false,
});
// A soft hot edge and the dark meniscus are baked on the revolved profile.
// The glass skin stays independent, so its highlights move with the viewer.
const liquid = bowl.clone();
const colors = [],
  normal = liquid.attributes.normal;
for (let i = 0; i < normal.count; i++) {
  const h = liquid.attributes.position.getY(i);
  const a = Math.atan2(normal.getX(i), normal.getZ(i));
  const edge = Math.pow(Math.cos(3 * a + 0.35), 8);
  const brightness = (0.62 + edge * 0.84 + Math.cos(a) * 0.19) * (h > 0.69 ? 0.58 : 1);
  colors.push(brightness, brightness, brightness);
}
liquid.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
const glow = new T.MeshBasicNodeMaterial({ vertexColors: true });
const wheel = new T.TorusGeometry(0.081, 0.014, 5, 14);

export function exhibit(k, x, z) {
  const { box, place, solid, shadow, pole, sign, lamp } = k;
  solid(x, z, 3.52, 1.03, F, 2.29);
  shadow(x, F, z, 5.6, 2.4);
  box(frame, x, F + 0.158, z, 3.53, 0.316, 1);
  box(0x263746, x, F + 1.3, z + 0.443, 3.44, 1.95, 0.058);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const a = x + sx * 1.715,
        b = z + sz * 0.436;
      pole(silver, p(a, F + 0.31, b), p(a, F + 2.24, b), 0.029);
      for (const h of [0.34, 2.21]) box(silver, a, F + h, z, 0.041, 0.049, 0.92);
    }
  for (const h of [0.35, 0.54, 1.75, 2.07, 2.2])
    pole(silver, p(x - 1.71, F + h, z + 0.23), p(x + 1.71, F + h, z + 0.23), 0.036);
  for (let j = 0; j < 9; j++) {
    const a = x - 1.5 + j * 0.37;
    const h = F + 0.56 + (j % 4) * 0.31;
    pole(j % 3 ? silver : brass, p(a, h, z + 0.28), p(a, F + 2.2, z + 0.28), 0.027);
    pole(silver, p(a, h, z + 0.28), p(a, h, z - 0.09), 0.027);
    if (j > 4) {
      place(wheel, j % 2 ? brass : 0x2a7195, a, h, z - 0.09, 1, 1, 1);
      box(silver, a, h, z - 0.09, 0.16, 0.013, 0.013);
      box(silver, a, h, z - 0.09, 0.013, 0.16, 0.013);
    }
  }
  for (let i = 0; i < 3; i++) {
    const a = x - 1.245 + 0.635 * i,
      b = z - 0.13;
    const s = [1.48, 1.07, 1.14][i],
      y = F + 0.603;
    place(bowl, 0xd7eee9, a, y, b, 1.29, s, 1.29, 0, glass);
    place(liquid, [0xffc256, 0xffe092, 0xffd675][i], a, y + 0.018, b, 0.987, s * 0.82, 0.987, 0, glow);
    pole(silver, p(a, F + 0.367, b), p(a, y, b), 0.037);
    pole(silver, p(a, y + s * 0.779, b), p(a, F + 2.21, b), 0.041);
    for (const h of [0.64, 0.706]) pole(ring, p(a, y + s * h, b), p(a, y + s * h + 0.038, b), 0.255);
    for (const d of [-1, 1]) {
      box(silver, a + 0.17 * d, y + s * 0.67, b - 0.18, 0.021, 0.19, 0.021);
      lamp(0xfff4d0, a + d * 0.147, y + s * 0.38, b - 0.181, 0.01, s * 0.44, 0.012);
    }
    for (let n = 0; n < 13; n++)
      box(ring, a, y + s * (0.17 + n * 0.036), b - 0.235, n % 3 ? 0.031 : 0.064, 0.008, 0.012);
    // Front manifold and its threaded joint beneath each bowl.
    pole(brass, p(a, F + 0.49, b), p(a + 0.19, F + 0.49, b - 0.237), 0.041);
    pole(ring, p(a + 0.19, F + 0.49, b - 0.237), p(a + 0.19, F + 0.49, b - 0.309), 0.069);
    box(silver, a, F + 1.972, b, 0.265, 0.176, 0.25);
    box(frame, a, F + 1.972, b - 0.129, 0.23, 0.133, 0.018);
    lamp(0x8db5a8, a, F + 1.972, b - 0.14, 0.197, 0.098, 0.007);
  }
  for (const d of [-1, 1]) {
    const a = x + 0.795 + d * 0.292;
    pole(silver, p(a, F + 0.34, z - 0.272), p(a, F + 2.21, z - 0.272), 0.024);
    for (const h of [0.646, 1.163, 1.47, 1.82]) {
      pole(brass, p(a, F + h, z - 0.272), p(a, F + h, z + 0.23), 0.025);
      pole(ring, p(a, F + h - 0.03, z - 0.272), p(a, F + h + 0.03, z - 0.272), 0.039);
    }
    box(silver, a, F + 1.858, z - 0.31, 0.28, 0.273, 0.164);
    box(frame, a, F + 1.89, z - 0.401, 0.19, 0.094, 0.018);
    lamp(0xffbb60, a, F + 1.89, z - 0.413, 0.132, 0.035, 0.006);
  }
  box(silver, x + 0.795, F + 1.267, z - 0.358, 0.705, 0.508, 0.102);
  sign('readout', x + 0.795, F + 1.332, z - 0.412, 0.67, 0.336, Math.PI);
  pole(0x037269, p(x + 0.795, F + 1.091, z - 0.41), p(x + 0.795, F + 1.091, z - 0.446), 0.041);
  box(frame, x, F + 2.25, z, 3.5, 0.077, 0.95);
  lamp(0xffe8ab, x, F + 2.2, z - 0.33, 3.35, 0.019, 0.167);
  sign('display', x, F + 0.156, z - 0.506, 0.611, 0.288, Math.PI);
}
