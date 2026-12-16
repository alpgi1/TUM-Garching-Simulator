// MSDF distances are linear data. The median recovers sharp corners, and
// the derivative sizes the transition in screen pixels on both renderers.
import * as T from 'three/webgpu';
import { texture, max, min, smoothstep, fwidth } from 'three/tsl';
import { loadJson } from '../data/pack.js';

let sheet, material;

export async function prepareLetters(loader) {
  const [metrics, atlas] = await Promise.all([
    loadJson('./assets/autumn/wayfinding.json'),
    loader.loadAsync('./assets/autumn/wayfinding.png'),
  ]);
  sheet = metrics;
  atlas.colorSpace = T.NoColorSpace;
  atlas.anisotropy = 4;
  const rgb = texture(atlas);
  const distance = max(min(rgb.r, rgb.g), min(max(rgb.r, rgb.g), rgb.b)).sub(0.48);
  const edge = fwidth(distance).mul(0.62).clamp(0.015, 0.47);
  material = new T.MeshBasicNodeMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  material.opacityNode = smoothstep(edge.negate(), edge, distance);
}

export const hasLettering = key => Boolean(sheet?.labels[key]);

export function glyphMesh(signs, metrics = sheet, paint = material) {
  if (!metrics) return null;
  const { cell, scale, left, bottom, cols, rows, labels, glyphs } = metrics;
  const positions = [],
    uv = [],
    indices = [],
    colors = [];
  for (const { key, x, y, z, w, h, turn = 0 } of signs) {
    const layout = labels[key];
    if (!layout) continue;
    const a = Math.cos(turn),
      b = Math.sin(turn);
    const color = new T.Color(key === 'cafe' || key === 'mensa' ? 0xff8a66 : 0xfffdf5);
    for (const [text, font, centre, size] of layout) {
      const letters = [...text].map(char => glyphs[font + '/' + char]);
      const width = letters.reduce((total, [, advance]) => total + advance, 0);
      const em = Math.min(size * h, (0.925 * w) / width);
      let cursor = (-width * em) / 2;
      const baseline = y + (centre - 0.5) * h - em * 0.35;
      for (const [i, advance] of letters) {
        const start = positions.length / 3;
        for (const [s, t] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ]) {
          // Stay one texel inside each tile, including on narrow letter pairs.
          const u = (1 + s * (cell - 2)) / cell,
            v = (1 + t * (cell - 2)) / cell;
          const along = cursor + em * ((u * cell) / scale - left);
          positions.push(x + along * a + 0.003 * b, baseline + em * ((v * cell) / scale - bottom), z - along * b + 0.003 * a);
          uv.push(((i % cols) + u) / cols, 1 - (Math.floor(i / cols) + 1 - v) / rows);
          colors.push(color.r, color.g, color.b);
        }
        indices.push(start, start + 1, start + 2, start + 2, start + 1, start + 3);
        cursor += advance * em;
      }
    }
  }
  if (!indices.length) return null;
  const geometry = new T.BufferGeometry();
  for (const [key, array, width] of [
    ['position', positions, 3],
    ['uv', uv, 2],
    ['color', colors, 3],
  ])
    geometry.setAttribute(key, new T.Float32BufferAttribute(array, width));
  geometry.setIndex(indices);
  const mesh = new T.Mesh(geometry, paint);
  mesh.name = 'Campus • distance field type';
  return mesh;
}
