// Construct fitted clothing as rings in the rig's bind pose. Blend weights follow
// consecutive joints, so the knees fold with the two-bone stair and pedal solves.
import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function tailor(avatar, id, parts, jacketCut) {
  const [coat, denim] = avatar.palette;
  const joints = avatar.mesh.skeleton.bones;
  const base = avatar.mesh.geometry;
  const attributes = base.attributes;
  const keep = [];
  // Replace the calf geometry. Leave the shoes, pelvis and the sweater inside the coat.
  for (let i = 0; i < base.index.count; i += 3) {
    const j = base.index.getX(i);
    if (parts[attributes.aPart.getX(j)] === 'skin' && attributes.position.getY(j) < 0.87) continue;
    keep.push(...base.index.array.subarray(i, i + 3));
  }
  base.setIndex(keep);
  const pos = [],
    colour = [],
    bone = [],
    weight = [],
    part = [],
    tri = [];
  const shape = [1, 0.94, 1.1, 1.06, 0.92][id % 5];
  const parka = jacketCut != null ? jacketCut === 1 : [1, 4, 6, 9, 12].includes(id),
    padded = jacketCut != null ? jacketCut === 0 : [0, 3, 7, 10].includes(id);
  const count = id === 0 ? 32 : 20;
  const joint = name => joints.findIndex(b => b.name === name);
  function ringStack(rows, paint, track, kind) {
    const begin = pos.length / 3,
      index = parts.indexOf(kind);
    for (const [j, row] of rows.entries()) {
      const [y, cx, cz, rx, rz, tone] = row;
      const top = track.findIndex(r => r[0] >= y);
      const [y0, b0] = track[Math.max(0, top - 1)],
        [y1, b1] = track[top];
      const blend = y1 === y0 ? 0 : T.MathUtils.smoothstep(y, y0, y1);
      const lo = joint(b0),
        hi = joint(b1);
      for (let i = 0; i < count; i++) {
        const a = (i * Math.PI * 2) / count;
        const ripple = Math.sin(5 * a + 11 * y) * 0.019 + Math.sin(9 * a - 16 * y) * 0.013;
        const seam = i === 0 || i === count / 2;
        const r = 1 + ripple - (seam ? 0.025 : 0);
        pos.push(cx + rx * r * Math.sin(a), y + 0.005 * Math.cos(a * 2 + y * 14), cz + rz * r * Math.cos(a));
        const c = new T.Color(paint).multiplyScalar(tone * (1 + 3 * ripple) * (seam ? 0.76 : 1));
        colour.push(c.r, c.g, c.b);
        bone.push(lo, hi, 0, 0);
        weight.push(1 - blend, blend, 0, 0);
        part.push(index);
        if (j > 0) {
          const x = begin + (j - 1) * count + i,
            z = begin + (j - 1) * count + ((i + 1) % count);
          tri.push(x, z, x + count, z, z + count, x + count);
        }
      }
    }
    if (id === 0 && kind === 'hoodie') {
      // Bind the woven placket and zipper teeth to the same ring pair as
      // the jacket seam. Keep them just proud of the padding on deep bends.
      const seam = (j, offset, width, depth, paint) => {
        const vertex = begin + j * count,
          k = vertex * 3;
        const [x, y, z] = pos.slice(k, k + 3);
        const first = pos.length / 3;
        for (const side of [-1, 1]) {
          pos.push(x + offset + side * width, y, z + depth);
          colour.push(paint.r, paint.g, paint.b);
          part.push(index);
          bone.push(...bone.slice(vertex * 4, vertex * 4 + 4));
          weight.push(...weight.slice(vertex * 4, vertex * 4 + 4));
        }
        if (j > 0) tri.push(first - 2, first - 1, first, first - 1, first + 1, first);
      };
      for (const [offset, w, d] of [
        [0, 0.013, 0.008],
        [0, 0.002, 0.009],
      ]) {
        for (let j = 0; j < rows.length; j++) {
          const tint = w > 0.01 ? new T.Color(coat).multiplyScalar(0.43) : new T.Color(j % 2 ? 0xa58055 : 0xd9bb81);
          seam(j, offset, w, d, tint);
        }
      }
    }
  }
  for (const sign of [-1, 1]) {
    const side = sign === 1 ? '.L' : '.R';
    const width = [1, 0.94, 1.12, 1, 1.08][id % 5];
    const rows = [
      [0.089, 0.121, 0.06, 0.044, 0.046, 0.53],
      [0.108, 0.121, 0.06, 0.055, 0.06, 0.7],
      [0.137, 0.121, 0.061, 0.055, 0.058, 0.8],
      [0.141, 0.121, 0.061, 0.063, 0.071, 1.31],
      [0.154, 0.121, 0.06, 0.067, 0.07, 1.26],
      [0.17, 0.121, 0.06, 0.065, 0.067, 0.69],
      [0.19, 0.122, 0.061, 0.071, 0.071, 1.04],
      [0.23, 0.12, 0.061, 0.062, 0.066, 0.93],
      [0.32, 0.118, 0.068, 0.064, 0.072, 1],
      [0.439, 0.112, 0.076, 0.073, 0.079, 0.97],
      [0.48, 0.112, 0.08, 0.066, 0.078, 0.77],
      [0.5, 0.11, 0.08, 0.074, 0.079, 1.03],
      [0.536, 0.11, 0.079, 0.071, 0.083, 1.1],
      [0.57, 0.108, 0.073, 0.074, 0.085, 0.99],
      [0.61, 0.107, 0.068, 0.082, 0.099, 0.93],
      [0.68, 0.103, 0.057, 0.091, 0.115, 1.1],
      [0.77, 0.098, 0.048, 0.095, 0.123, 0.93],
      [0.89, 0.09, 0.047, 0.099, 0.12, 0.82],
    ].map(([y, x, z, w, d, t]) => [y, sign * x, z, w * width, d, t]);
    ringStack(
      rows,
      denim,
      [
        [0, 'LowerLeg' + side],
        [0.454, 'LowerLeg' + side],
        [0.613, 'UpperLeg' + side],
        [0.8, 'UpperLeg' + side],
        [1, 'Hips'],
      ],
      'shorts',
    );
  }
  const hem = parka ? 0.902 : 0.978;
  const jacket = [
    [hem, 0, 0.05, 0.19, 0.153, 0.62],
    [hem + 0.024, 0, 0.05, 0.194, 0.154, 0.78],
    [hem + 0.034, 0, 0.05, 0.201, 0.158, 1.09],
    [1.046, 0, 0.05, 0.197, 0.159, 1],
    [1.09, 0, 0.05, 0.187, 0.153, 0.86],
  ];
  for (let i = 0; i < 3; i++) {
    const y = 1.1 + 0.091 * i;
    if (padded)
      jacket.push(
        [y, 0, 0.05, 0.184, 0.146, 0.73],
        [y + 0.021, 0, 0.05, 0.197, 0.158, 1.01],
        [y + 0.056, 0, 0.05, 0.197, 0.156, 1.08],
        [y + 0.081, 0, 0.05, 0.189, 0.147, 0.91],
      );
    else jacket.push([y, 0, 0.05, 0.186, 0.153, 1 - 0.08 * i]);
  }
  jacket.push(
    [1.38, 0, 0.05, 0.192, 0.148, 1],
    [1.435, 0, 0.05, 0.204, 0.137, 1.09],
    [1.49, 0, 0.05, 0.175, 0.125, 1.19],
    [1.523, 0, 0.05, 0.106, 0.102, 0.84],
  );
  // Flare the hem around the thighs during the longer strides.
  for (const row of jacket) {
    row[3] *= shape;
    if (parka && row[0] < 1) {
      row[3] = Math.max(row[3], 0.212);
      row[4] += 0.023;
    }
  }
  ringStack(
    jacket,
    coat,
    [
      [0.8, 'Hips'],
      [1.04, 'Abdomen'],
      [1.19, 'Torso'],
      [1.38, 'Chest'],
      [1.54, 'Chest'],
    ],
    'hoodie',
  );
  const g = new T.BufferGeometry();
  for (const [name, values, n] of [
    ['position', pos, 3],
    ['color', colour, 3],
    ['skinWeight', weight, 4],
    ['aPart', part, 1],
  ]) {
    g.setAttribute(name, new T.Float32BufferAttribute(values, n));
  }
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(bone, 4));
  g.setIndex(tri);
  g.computeVertexNormals();
  avatar.mesh.geometry = mergeGeometries([base, g]);
  avatar.mesh.name = 'student';
  avatar.mesh.geometry.name = parka ? 'Long parka' : padded ? 'Quilted jacket' : 'Worker jacket';
}
