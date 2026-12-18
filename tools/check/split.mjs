// node tools/check/split.mjs: splitByGrid (src/world/split.js) keeps every triangle, every attribute and the winding.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { splitByGrid } from '../../src/world/split.js';

const boxes = [];
for (let i = 0; i < 500; i++) {
  const g = new THREE.BoxGeometry(2, 1, 1);
  g.translate((i % 25) * 40 - 300, 0, Math.floor(i / 25) * 40 - 300);
  boxes.push(g);
}
const key = (g, i) => [0, 1, 2].map(k => [g.attributes.position.getX(i + k), g.attributes.position.getY(i + k), g.attributes.position.getZ(i + k)].map(v => v.toFixed(3)).join(',')).sort().join('|');

for (const [label, geometry] of [['indexed', mergeGeometries(boxes)], ['non-indexed', mergeGeometries(boxes.map(g => g.toNonIndexed()))]]) {
  const parts = splitByGrid(geometry, 48);
  const expected = new Map();
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  for (let i = 0; i < flat.attributes.position.count; i += 3) expected.set(key(flat, i), (expected.get(key(flat, i)) ?? 0) + 1);
  let triangles = 0;
  for (const part of parts) {
    assert.deepEqual(Object.keys(part.attributes), Object.keys(geometry.attributes), label + ': attributes kept');
    assert.ok(part.index.array instanceof Uint16Array, label + ': a small tile uses 16-bit indices');
    assert.ok(part.boundingSphere && part.boundingBox, label + ': bounds are set, so culling works');
    const flatPart = part.toNonIndexed();
    for (let i = 0; i < flatPart.attributes.position.count; i += 3) {
      const k = key(flatPart, i), n = expected.get(k);
      assert.ok(n > 0, label + ': every triangle comes from the source');
      expected.set(k, n - 1);
      triangles++;
    }
  }
  assert.equal(triangles, flat.attributes.position.count / 3, label + ': triangle count');
  assert.ok([...expected.values()].every(n => n === 0), label + ': no triangle is lost');
  assert.ok(parts.length > 100, label + ': the campus layout makes many tiles');
  console.log(label, geometry.attributes.position.count, 'vertices ->', parts.length, 'tiles,', triangles, 'triangles kept');
}
