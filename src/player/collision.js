// collision.js: what the player and the camera bump into.
//
// Three kinds of things, each in the form that is cheapest to ask:
//   the ground     the height grid, read at the height it is drawn at
//   buildings      a bounding volume hierarchy (three-mesh-bvh) over each LoD2 chunk, in the chunk's own quantised
//                  units, so the triangles are the drawn ones and nothing is stored twice
//   small things   lamps, benches, hedges, tree trunks: upright cylinders and turned boxes in a hash grid
//
// Nobody is pushed by the ground: the player stands on support(), the highest surface within a step's reach, and is
// pushed sideways by everything that reaches above that step (pushOut). So kerbs, benches and bridge decks are walked
// or jumped onto, walls are not.
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';

const CELL = 8;                                   // hash grid, metres
const _box = new THREE.Box3(), _tri = new THREE.Vector3(), _cap = new THREE.Vector3(), _d = new THREE.Vector3();
const _seg = new THREE.Line3(), _ray = new THREE.Ray();

// footprint of each kind of street furniture around its own origin: boxes [x, z, half x, half z, top], or a post
// (see the shapes in src/world/props.js)
const PROP = {
  lamp: { r: 0.07, top: 4.23 },
  bin: { r: 0.215, top: 1 },
  bench: { boxes: [[0, 0, 1, 0.25, 0.425]] },
  bike: { boxes: [[0, 0, 0.4, 0.03, 0.8]] },
  picnic: { boxes: [[0, 0, 0.9, 0.36, 0.77], [0, 0.6, 0.9, 0.14, 0.47], [0, -0.6, 0.9, 0.14, 0.47]] },
  block: { boxes: [[0, 0, 0.2, 0.2, 0.5]] },
  benchBack: { boxes: [[0, 0, 0.92, 0.25, 0.465], [0, -0.24, 0.92, 0.065, 0.88]] },
  benchBlock: { boxes: [[0, 0, 1, 0.25, 0.45]] },
};
const KINDS = ['lamp', 'bench', 'bin', 'bike', 'picnic', 'block', 'benchBack', 'benchBlock'];

export class CollisionWorld {
  /**
   * @param {object} o  { terrain, ground (the ground texture), chunks (building meshes), props (pack), forest, campus }
   */
  constructor({ terrain, ground, chunks, props, forest, campus }) {
    this.terrain = terrain;
    this.campus = campus;
    const g = ground.userData;
    this.ground = { data: ground.image.data, ...g, water: g.classes.indexOf('water'), building: g.classes.indexOf('building') };
    this.chunks = [];
    this.addMeshes(chunks);
    this.grid = new Map();
    this.count = 0;
    this.#props(props);
    forest.eachTrunk((x, y, z, r, h) => this.#add({ x, z, r, y0: y, y1: y + h * 0.5 }));
  }

  addMeshes(chunks) {
    const ready = chunks.map(mesh => {
      const bvh = new MeshBVH(mesh.geometry);     // sorts the index in place, so before the mesh is first drawn
      const b = mesh.geometry.boundingBox, s = mesh.scale.x, o = mesh.position;
      return { bvh, s, o, min: b.min.clone().multiplyScalar(s).add(o), max: b.max.clone().multiplyScalar(s).add(o) };
    });
    this.chunks.push(...ready);
  }

  // -------------------------------------------------------------- small things

  #add(s) {
    s.reach = s.r ?? Math.hypot(s.hx, s.hz);
    this.count++;
    const i0 = Math.floor((s.x - s.reach) / CELL), i1 = Math.floor((s.x + s.reach) / CELL);
    const j0 = Math.floor((s.z - s.reach) / CELL), j1 = Math.floor((s.z + s.reach) / CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const k = i * 4096 + j;
      if (!this.grid.has(k)) this.grid.set(k, []);
      this.grid.get(k).push(s);
    }
  }

  #props(pack) {
    const P = pack.arrays.points;
    for (let i = 0; i < P.length; i += 5) {
      const [x, y, z, a, k] = P.subarray(i, i + 5), shape = PROP[KINDS[k]];
      if (shape.r) { this.#add({ x, z, r: shape.r, y0: y, y1: y + shape.top }); continue; }
      const c = Math.cos(a), s = Math.sin(a);
      for (const [lx, lz, hx, hz, top] of shape.boxes) this.#add({ x: x + lx * c + lz * s, z: z - lx * s + lz * c, hx, hz, c, s, y0: y, y1: y + top });
    }
    const L = pack.arrays.lines;                  // hedges and low walls
    for (let i = 0; i < L.length; i += 8) {
      const [x0, z0, x1, z1, y0, y1, kind, h] = L.subarray(i, i + 8), len = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0);
      const foot = Math.min(y0, y1);
      this.#add({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: len / 2 + (kind ? 0 : 0.2), hz: kind ? 0.15 : 0.45, c: Math.cos(a), s: Math.sin(a), y0: foot - 0.2, y1: foot + h, solid: true });
    }
  }

  /**
   * Add a solid box standing on the ground after the world is built (a parked bike): its middle x, z, the compass yaw
   * of its long side, half length hx and half width hz, from y0 up to y1.
   */
  addBox({ x, z, yaw, hx, hz, y0, y1 }) {
    this.#add({ x, z, hx, hz, c: Math.sin(yaw), s: Math.cos(yaw), y0, y1 });
  }

  /** Calls fn(shape) for the small things whose grid cells touch the square of half width r around x, z. */
  #near(x, z, r, fn) {
    const i0 = Math.floor((x - r) / CELL), i1 = Math.floor((x + r) / CELL), j0 = Math.floor((z - r) / CELL), j1 = Math.floor((z + r) / CELL);
    const stamp = this.stamp = (this.stamp || 0) + 1;                       // a shape can lie in several cells
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const list = this.grid.get(i * 4096 + j);
      if (list) for (const s of list) if (s.stamp !== stamp) { s.stamp = stamp; fn(s); }
    }
  }

  // -------------------------------------------------------------- ground

  classAt(x, z) {
    const g = this.ground, i = Math.floor((x - g.x0) / g.res), j = Math.floor((z - g.z0) / g.res);
    return i < 0 || j < 0 || i >= g.nx || j >= g.nz ? -1 : g.data[(j * g.nx + i) * 2];
  }

  isWater(x, z) { return this.classAt(x, z) === this.ground.water; }
  isInside(x, z) { return this.classAt(x, z) === this.ground.building; }

  // -------------------------------------------------------------- questions

  /**
   * The highest surface at x, z that is not above `reach` (a height), and never below the ground. Looks 5 cm higher
   * than asked: pushOut lets the capsule over anything whose top is under its own reach, and a sloping top (a seat that
   * leans back) may rise above that a little further in, where the feet must still find it.
   */
  support(x, z, reach) {
    reach += 0.05;
    let y = this.lower?.contains(x, reach, z) ? this.lower.floor : this.terrain.surfaceAt(x, z);
    this.#near(x, z, 0, s => {
      if (s.y1 > reach || s.y1 <= y) return;
      if (s.r !== undefined) { if (Math.hypot(x - s.x, z - s.z) < s.r) y = s.y1; return; }
      const dx = x - s.x, dz = z - s.z;
      if (Math.abs(dx * s.c - dz * s.s) < s.hx && Math.abs(dx * s.s + dz * s.c) < s.hz) y = s.y1;
    });
    const hit = this.#cast(_cap.set(x, reach, z), _d.set(0, -1, 0), reach - y, THREE.FrontSide);
    return hit < Infinity ? reach - hit : y;
  }

  /** Room above a point before the next ceiling (up to far). */
  headroom(x, y, z, far) { return this.#cast(_cap.set(x, y, z), _d.set(0, 1, 0), far, THREE.DoubleSide); }

  /**
   * Whether a point is inside a building: looking straight up, the first thing above is the back of a roof. (Canopies
   * and overhangs show their underside.) Walls keep the player out; this catches the few gaps between them.
   */
  indoors(x, y, z) { return !this.lower?.contains(x, y, z) && this.headroom(x, y, z, 90) < Infinity && this.hitNormal.y > 0; }

  /**
   * Push an upright capsule out of walls and things. p is changed in x and z only.
   * @param {number} y0  lowest height that counts (feet plus step height)
   * @param {number} y1  top of the head
   * @returns {number}   how far it moved
   */
  pushOut(p, r, y0, y1) {
    const px = p.x, pz = p.z;
    for (let pass = 0; pass < 4; pass++) {
      let moved = 0;
      const shove = (dx, dz) => { p.x += dx; p.z += dz; moved += Math.abs(dx) + Math.abs(dz); };
      this.#near(p.x, p.z, r, s => {
        if (s.y1 <= y0 || s.y0 >= y1) return;
        const dx = p.x - s.x, dz = p.z - s.z;
        if (s.r !== undefined) {
          const d = Math.hypot(dx, dz), over = r + s.r - d;
          if (over > 0) d > 1e-4 ? shove(dx / d * over, dz / d * over) : shove(over, 0);
          return;
        }
        // in the box's own frame: nearest point of the box, or the nearest side when the centre is inside
        const lx = dx * s.c - dz * s.s, lz = dx * s.s + dz * s.c;
        const ox = Math.abs(lx) - s.hx, oz = Math.abs(lz) - s.hz;
        let mx = 0, mz = 0;
        if (ox <= 0 && oz <= 0) { if (ox > oz) mx = Math.sign(lx || 1) * (r - ox); else mz = Math.sign(lz || 1) * (r - oz); }
        else {
          const ex = Math.max(ox, 0), ez = Math.max(oz, 0), d = Math.hypot(ex, ez);
          if (d >= r) return;
          mx = Math.sign(lx) * ex / d * (r - d); mz = Math.sign(lz) * ez / d * (r - d);
        }
        shove(mx * s.c + mz * s.s, -mx * s.s + mz * s.c);
      });
      for (const c of this.chunks) {
        if (p.x + r < c.min.x || p.x - r > c.max.x || p.z + r < c.min.z || p.z - r > c.max.z || y1 < c.min.y || y0 > c.max.y) continue;
        // the capsule in the chunk's units
        const k = 1 / c.s, R = r * k;
        _seg.start.set((p.x - c.o.x) * k, (Math.min(y0 + r, y1 - r) - c.o.y) * k, (p.z - c.o.z) * k);
        _seg.end.set(_seg.start.x, (y1 - r - c.o.y) * k, _seg.start.z);
        _box.setFromPoints([_seg.start, _seg.end]).expandByScalar(R);
        c.bvh.shapecast({
          intersectsBounds: b => b.intersectsBox(_box),
          intersectsTriangle: t => {
            const d = t.closestPointToSegment(_seg, _tri, _cap);
            if (d >= R) return false;
            _d.subVectors(_cap, _tri);
            let h = Math.hypot(_d.x, _d.z);
            if (d > 1e-6 && Math.abs(_d.y) > d * 0.94) return false;        // right above or below: a floor or a ceiling
            if (h < 1e-6) {                                                 // the axis lies in the wall: leave by its front
              const a = t.a, b = t.b, q = t.c;
              _d.set((b.y - a.y) * (q.z - a.z) - (b.z - a.z) * (q.y - a.y), 0, (b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x));
              h = Math.hypot(_d.x, _d.z);
              if (h < 1e-6) return false;
            }
            // far enough sideways that the distance, which may also have a vertical part, becomes R
            const v = _cap.y - _tri.y, need = Math.sqrt(Math.max(R * R - v * v, 0)) - (d > 1e-6 ? Math.hypot(_cap.x - _tri.x, _cap.z - _tri.z) : 0);
            if (need <= 0) return false;
            const mx = _d.x / h * need, mz = _d.z / h * need;
            _seg.start.x += mx; _seg.end.x += mx; _seg.start.z += mz; _seg.end.z += mz;
            shove(mx * c.s, mz * c.s);
            return false;
          },
        });
      }
      if (moved < 1e-4) break;
    }
    return Math.hypot(p.x - px, p.z - pz);
  }

  /**
   * The first building or model surface along a ray (dir a unit vector) within far, or null:
   * { distance, point, normal }, the normal turned to face where the ray came from.
   */
  raycast(from, dir, far) {
    const d = this.#cast(from, dir, far, THREE.DoubleSide);
    if (d === Infinity) return null;
    const normal = this.hitNormal.clone();
    if (normal.dot(dir) > 0) normal.negate();
    return { distance: d, point: from.clone().addScaledVector(dir, d), normal };
  }

  /** Distance along a ray to the nearest building triangle, or Infinity. */
  #cast(from, dir, far, side) {
    if (far <= 0) return Infinity;
    let best = far, found = false;
    for (const c of this.chunks) {
      _box.min.copy(c.min); _box.max.copy(c.max);
      _ray.origin.copy(from); _ray.direction.copy(dir);
      if (!_box.containsPoint(from)) {
        const hit = _ray.intersectBox(_box, _tri);
        if (!hit || hit.distanceTo(from) > best) continue;
      }
      const k = 1 / c.s;
      _ray.origin.sub(c.o).multiplyScalar(k);
      const hit = c.bvh.raycastFirst(_ray, side, 0, best * k);
      if (hit && hit.distance * c.s < best) { best = hit.distance * c.s; found = true; this.hitNormal = hit.face.normal; }
    }
    return found ? best : Infinity;
  }

  /** How far a camera can go from `from` along the unit vector `dir`: stopped by buildings, hedges and walls, and the ground. */
  clearance(from, dir, far, margin = 0.25) {
    const below = this.lower?.contains(from.x, from.y, from.z);
    let best = this.#cast(from, dir, far + margin, THREE.DoubleSide) - margin;
    best = Math.min(best, far);
    for (let t = 0.3; t < best; t += 0.15) {
      const x = from.x + dir.x * t, y = from.y + dir.y * t, z = from.z + dir.z * t;
      let blocked = below ? y < this.lower.floor + margin || y > 1.73 : y < this.terrain.surfaceAt(x, z) + margin;
      if (!blocked) this.#near(x, z, margin, s => {
        if (blocked || (!s.solid && !below) || y > s.y1 + margin) return;
        const dx = x - s.x, dz = z - s.z;
        blocked = Math.abs(dx * s.c - dz * s.s) < s.hx + margin && Math.abs(dx * s.s + dz * s.c) < s.hz + margin;
      });
      if (blocked) { best = t - 0.15; break; }
    }
    return Math.max(best, 0);
  }

  /**
   * The free standing spot nearest to x, z: on the campus, dry, outside buildings and not touching anything, with 40 cm
   * to spare above the head (a spot where the ground rises under an overhang can leave just room to stand and none to
   * walk away: batch 5d, the ESO Supernova's south side).
   * ok(x, y, z), if given, can turn down a spot for reasons of its own (a stair pit, say).
   */
  freeSpot(x, z, r = 0.3, height = 1.8, ok = null) {
    const c = this.campus, p = new THREE.Vector3();
    x = Math.min(Math.max(x, c.x0 + 2), c.x1 - 2); z = Math.min(Math.max(z, c.z0 + 2), c.z1 - 2);
    for (let ring = 0; ring < 160; ring++) {
      const n = ring ? Math.ceil(ring * 4) : 1, d = ring * 0.75;
      for (let k = 0; k < n; k++) {
        const a = k / n * Math.PI * 2, px = x + Math.sin(a) * d, pz = z - Math.cos(a) * d;
        if (px < c.x0 + 1 || px > c.x1 - 1 || pz < c.z0 + 1 || pz > c.z1 - 1 || this.isWater(px, pz) || this.isInside(px, pz)) continue;
        const y = this.terrain.surfaceAt(px, pz);
        p.set(px, y, pz);
        if (this.pushOut(p, r + 0.1, y + 0.3, y + height) > 0.01 || this.headroom(px, y + 0.4, pz, height + 0.4) < height || this.indoors(px, y + 1, pz)) continue;
        if (ok && !ok(px, y, pz)) continue;
        return { x: px, y, z: pz };
      }
    }
    return { x, y: this.terrain.surfaceAt(x, z), z };
  }
}
