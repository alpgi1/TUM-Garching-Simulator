// split.js: cut one merged static mesh into tiles, so the renderer can skip the tiles outside the view.
//
// A mesh is culled as a whole by its bounding sphere. The campus hedges are one mesh, 1.2 km by 1.6 km, so every pass
// (the depth pass, the lit pass and each shadow cascade) drew all 207 000 triangles whatever the camera saw.
import * as THREE from 'three';

/**
 * Triangles go to the tile that holds their centre. Vertices are copied per tile (a vertex shared by two tiles is
 * stored twice), every attribute is kept, and the index type narrows to 16 bits where the tile allows it.
 * @param {THREE.BufferGeometry} geometry  indexed or not, in the space the tiles are cut in (x and z)
 * @param {number} cell                    tile edge in metres
 * @returns {THREE.BufferGeometry[]}
 */
export function splitByGrid(geometry, cell) {
  const pos = geometry.attributes.position, source = geometry.index?.array ?? null;
  const triangles = (source ? source.length : pos.count) / 3, tiles = new Map();
  const at = i => (source ? source[i] : i);
  for (let t = 0; t < triangles; t++) {
    const a = at(t * 3), b = at(t * 3 + 1), c = at(t * 3 + 2);
    const x = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3, z = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
    const key = (Math.floor(x / cell) + 4096) * 8192 + Math.floor(z / cell) + 4096;
    let list = tiles.get(key);
    if (!list) tiles.set(key, list = []);
    list.push(t);
  }
  const names = Object.keys(geometry.attributes), slot = new Int32Array(pos.count).fill(-1), out = [];
  for (const list of tiles.values()) {
    const order = [], index = [];
    for (const t of list) for (let k = 0; k < 3; k++) {
      const v = at(t * 3 + k);
      if (slot[v] < 0) { slot[v] = order.length; order.push(v); }
      index.push(slot[v]);
    }
    const g = new THREE.BufferGeometry();
    for (const name of names) {
      const a = geometry.attributes[name], n = a.itemSize, data = new a.array.constructor(order.length * n);
      for (let i = 0; i < order.length; i++) for (let c = 0; c < n; c++) data[i * n + c] = a.array[order[i] * n + c];
      g.setAttribute(name, new THREE.BufferAttribute(data, n, a.normalized));
    }
    g.setIndex(new THREE.BufferAttribute(order.length > 65535 ? Uint32Array.from(index) : Uint16Array.from(index), 1));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    for (const v of order) slot[v] = -1;
    out.push(g);
  }
  return out;
}
