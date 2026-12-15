// Small, single-material batches. All dimensions in metres.
import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const point = (x, y, z) => new T.Vector3(x, y, z);
export function random(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}

export function batch() {
  const parts = [];
  function add(shape, color, x, y, z, turn = 0) {
    const g = shape.index ? shape.toNonIndexed() : shape;
    const c = new T.Color(color),
      attr = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3);
    for (let i = 0; i < attr.count; i++) attr.setXYZ(i, c.r, c.g, c.b);
    g.deleteAttribute('uv');
    g.setAttribute('color', attr);
    parts.push(g.rotateY(turn).translate(x, y, z));
  }
  function box(c, x, y, z, w, h, d, turn = 0, r = 0) {
    add(r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d), c, x, y, z, turn);
  }
  function rod(c, a, b, r, tip = r, sides = 8) {
    const dir = b.clone().sub(a),
      m = a.clone().lerp(b, 0.5);
    const g = new T.CylinderGeometry(tip, r, dir.length(), sides);
    add(g.applyQuaternion(new T.Quaternion().setFromUnitVectors(point(0, 1, 0), dir.normalize())), c, m.x, m.y, m.z);
  }
  function mesh(name, parent, lit = true) {
    const material = lit
      ? new T.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.78 })
      : new T.MeshBasicNodeMaterial({ vertexColors: true });
    const o = new T.Mesh(mergeGeometries(parts), material);
    o.name = name;
    o.castShadow = o.receiveShadow = lit;
    parent.add(o);
    return o;
  }
  return { add, box, rod, mesh };
}
