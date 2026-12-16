// A six-car C2-inspired working for the terminal. X remains fixed. Two
// subgroups slide the door leaves along Z. The island side opens during the dwell.
import * as T from 'three/webgpu';
import { fittings } from './fittings.js';
import { carPitch, doorOffsets } from '../world/platform.js';
import { point } from './shapes.js';
const navy = 0x1d5192,
  dark = 0x101f30,
  rubber = 0x18232c,
  alloy = 0xb2b7bb,
  glass = 0x254054;
export function metro(parent, world, prints, person) {
  const consist = new T.Group();
  consist.name = 'U6 • six cars';
  parent.add(consist);
  consist.position.x = 5.277;
  const coach = fittings(consist, world, 'U6 • saloons', null, prints);
  const leaves = [-1, 1].map(d => fittings(consist, world, 'U6 • doors ' + d));
  const { box, pole, sign, lamp } = coach;
  const pitch = carPitch;
  for (let k = 0; k < 6; k++) {
    const z = (k - 2.5) * pitch;
    const end = k === 0 ? -1 : k === 5 ? 1 : 0;
    const centre = z - 0.43 * end;
    const length = pitch - 0.32 - 0.86 * Math.abs(end);
    box(rubber, 0, -0.493, centre, 2.42, 0.709, length - 0.27);
    box(alloy, 0, -0.101, centre, 2.864, 0.213, length);
    box(0x464b51, 0, 0.027, centre, 2.739, 0.05, length);
    box(0x959ba6, 0, 2.416, centre, 2.747, 0.247, length);
    box(0x364855, 0, 2.56, centre, 2.227, 0.114, length - 0.45);
    for (const d of [-1, 1]) {
      const axle = z + d * 6.24;
      box(rubber, 0, -0.648, axle, 2.657, 0.446, 2.997);
      for (const t of [-1, 1]) pole(0x39434a, point(-1.22, -0.632, axle + t), point(1.22, -0.632, axle + t), 0.36);
      lamp(0xfff4d7, 0.822 * d, 2.282, centre, 0.143, 0.035, length - 0.178);
    }
    if (k < 5) {
      const v = z + pitch * 0.5;
      box(rubber, 0, 1.159, v, 2.574, 2.462, 0.342);
      for (let j = -2; j <= 2; j++) box(0x495158, 0, 1.159, v + j * 0.064, 2.659, 2.406, 0.032);
    }
    // The platform-facing side has working doors. Seen through them are
    // the grey floor, blue benches, steel grab poles and opposite doors.
    box(0xbac3cc, 1.371, 1.156, centre, 0.117, 2.3, length);
    for (const v of doorOffsets) {
      const at = z + v;
      box(0x47555e, 1.302, 1.135, at, 0.09, 2.223, 1.48);
      for (const t of [-1, 1]) {
        box(0xe0dedc, 1.243, 1.062, at + t * 0.358, 0.088, 2.087, 0.69);
        box(glass, 1.194, 1.33, at + t * 0.358, 0.049, 0.944, 0.543);
        const leaf = leaves[(t + 1) / 2];
        leaf.box(navy, -1.407, 1.11, at + t * 0.357, 0.08, 2.213, 0.706);
        leaf.box(glass, -1.451, 1.347, at + t * 0.357, 0.01, 1.264, 0.569);
        leaf.box(rubber, -1.451, 1.079, at + t * 0.035, 0.024, 2.135, 0.025);
        leaf.box(alloy, -1.451, 0.295, at + t * 0.357, 0.012, 0.236, 0.685);
      }
      pole(alloy, point(0, 0.044, at), point(0, 2.287, at), 0.038);
      box(navy, -1.381, 2.273, at, 0.117, 0.123, 1.747);
      lamp(0xd0d7e3, -1.446, 0.028, at, 0.019, 0.062, 1.475);
    }
    for (const d of [-1, 1]) {
      for (const [distance, len] of [
        [2.955, 4.48],
        [end === d ? 7.562 : 8.007, end === d ? 1.873 : 2.772],
      ]) {
        const at = z + d * distance;
        box(alloy, -1.379, 0.258, at, 0.113, 0.598, len);
        box(navy, -1.38, 1.441, at, 0.123, 1.776, len);
        box(dark, -1.444, 1.451, at, 0.017, 1.377, len - 0.132);
        box(glass, -1.455, 1.463, at, 0.014, 1.206, len - 0.279);
        box(0x688196, -1.469, 1.96, at, 0.01, 0.025, len - 0.32);
        if (len > 3) {
          box(rubber, -1.468, 1.417, at, 0.016, 1.363, 0.064);
          box(0xf4f5f3, 1.273, 0.313, at, 0.145, 0.518, 3.97);
          for (let j = 0; j < 7; j++) {
            const u = at + (j - 3) * 0.534;
            box(0x244684, 1.052, 0.449, u, 0.516, 0.144, 0.517);
            box(0x344fa8, 1.218, 0.853, u, 0.13, 0.727, 0.521);
          }
        }
      }
    }
    if (person && k % 2) person(coach, 7 + (k % 6), 0.447, 0.053, z + 1.145, -2.606);
    if (!end) continue;
    // A short, faceted nose. The destination is drawn into a backlit blind.
    const Z = d => z + end * (pitch / 2 - d);
    box(alloy, 0, 0.948, Z(0.728), 2.696, 2.117, 1.073);
    box(dark, 0, 0.397, Z(0.21), 2.152, 0.942, 0.401);
    box(rubber, 0, -0.149, Z(0.281), 2.541, 0.227, 0.474);
    const q = new T.Quaternion().setFromAxisAngle(point(1, 0, 0), -end * 0.288);
    box(0x182635, 0, 1.468, Z(0.226), 2.197, 1.468, 0.144, q);
    box(0x303f50, 0, 1.431, Z(0.191), 2.097, 1.319, 0.136, q);
    box(rubber, 0, 2.199, Z(0.421), 2.048, 0.357, 0.234);
    sign('cab', 0, 2.21, Z(0.289), 1.944, 0.301, end === 1 ? 0 : Math.PI);
    for (const d of [-1, 1]) {
      box(navy, d * 1.339, 1.291, Z(0.862), 0.127, 1.586, 1.429);
      box(glass, d * 1.414, 1.518, Z(0.847), 0.054, 0.817, 0.774);
      box(0xe0e1df, d * 1.146, 1.316, Z(0.397), 0.219, 1.956, 0.324, q);
      for (let j = 0; j < 7; j++) lamp(end < 0 ? 0xfff3c4 : 0xfa4241, 1.157 * d, 0.272 + j * 0.061, Z(0.008), 0.119, 0.032, 0.067);
    }
  }
  coach.finish();
  for (const kit of leaves) kit.finish();
  const strips = fittings(consist, world, 'U6 • door strips');
  for (let k = 0; k < 6; k++)
    for (const v of doorOffsets)
      for (const t of [-1, 1]) {
        strips.lamp(0x60f5b3, -1.476, 1.122, (k - 2.5) * pitch + v + t * 0.737, 0.022, 2.163, 0.028);
      }
  strips.finish();
  return state => {
    consist.visible = !!state;
    if (!state) return;
    consist.position.z = state.z;
    leaves[0].group.position.z = -0.693 * state.doors;
    leaves[1].group.position.z = 0.693 * state.doors;
    strips.group.visible = state.doors > 0.04;
  };
}
