import { commuter } from './commuter.js';
// Fill a repeatable subset of the surveyed Sheffield stands. The original
// racks and rental stations keep their own geometry and collision.
import * as T from 'three/webgpu';
import { NF } from '../world/magistrale.js';
import { bikeMaterial, KIND, OX, parkedGeometry } from '../world/bike.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { uniform } from 'three/tsl';
import { random, point } from './shapes.js';

const paints = [0x424e54, 0x356c70, 0xb84f30, 0x294e69, 0x71664a, 0xe0c791];
const white = point(1, 1, 1),
  axis = point(0, 1, 0);

// The low-poly rental has a flat side insert at ±73 mm. Restore just
// the two decal quads on nearby instances, using the rideable bike's
// shared texture and ?marks=0 toggle. Its high-detail mesh stays unloaded.
function rental(id) {
  const lean = -0.08;
  const bike = parkedGeometry(true, { x: 0, y: 0, z: 0, yaw: Math.PI / 2, steer: (id - 3) * 0.06, crank: id * 1.52, lean });
  const panels = [-1, 1].map(side => {
    const g = new T.PlaneGeometry(0.28, 0.08);
    if (side < 0) g.rotateY(Math.PI);
    g.translate(OX - 0.07, 0.575, side * 0.075).rotateX(lean);
    const uv = g.attributes.uv;
    const finish = new T.Float32BufferAttribute(new Float32Array(16), 4);
    for (let i = 0; i < 4; i++) {
      uv.setY(i, uv.getY(i) * 0.5);
      finish.setXYZW(i, 0.65, 0, KIND.decal, 0);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(12).fill(1), 3));
    g.setAttribute('aM', finish);
    return g;
  });
  return mergeGeometries([bike, ...panels]);
}

export function parkedBikes(parent, world, props, models) {
  // Some rows extend across a stair approach. Reserve a turning circle at
  // every stair entrance recorded by the model, including the north court.
  const entrances = models.flatMap(m => m.holes.flatMap(h => (h.routes ?? []).map(r => r.path[0])));
  const groups = paints.map(() => []);
  const rows = [],
    rng = random(5919);
  const a = props.arrays.points,
    p = point();
  function place(i, rng) {
    const turn = a[i + 3] + (rng() < 0.5 ? Math.PI : 0);
    const x = a[i] + Math.sin(turn) * 0.23,
      z = a[i + 2] + Math.cos(turn) * 0.23;
    const y = world.terrain.surfaceAt(x, z);
    if (Math.abs(y - a[i + 1]) > 0.16) return false;
    const direction = turn + (rng() - 0.5) * 0.084;
    const c = Math.cos(direction),
      s = Math.sin(direction);
    let ok = true;
    for (const d of [0, 0.38, -0.38, 0.79, -0.79]) {
      p.set(x + c * d, y, z - s * d);
      if (Math.abs(world.terrain.surfaceAt(p.x, p.z) - y) > 0.067 || world.pushOut(p, 0.134, y + 0.15, y + 1.12) > 0.001) {
        ok = false;
        break;
      }
    }
    if (!ok) return false;
    const id = Math.floor(rng() * groups.length);
    if (entrances.some(([u, v]) => (x - u) ** 2 + (z - v) ** 2 < 2.45 ** 2)) return false;
    world.addBox({ x, z, yaw: Math.PI / 2 - direction, hx: 0.884, hz: 0.182, y0: y, y1: y + 1.04 });
    const m = new T.Matrix4().compose(point(x, y, z), new T.Quaternion().setFromAxisAngle(axis, direction), white);
    const bike = { x, y, z, m, id };
    rows.push(bike);
    groups[id].push(bike);
    return true;
  }

  // The surveyed points are stands, not an occupancy count. Keep the
  // seeded campus layout, then try the empty stands near the busiest doors
  // in shuffled order to represent a roughly half-full teaching day.
  const radius = 105;
  const courts = [
    ['MW', 211, -270],
    ['MI', ...NF.w(83, -38)],
  ].map(([site, x, z]) => ({ site, x, z, empty: [], full: 0 }));
  let stands = 0;
  for (let i = 0; i < a.length; i += 5) {
    if (a[i + 4] !== 3) continue;
    stands++;
    const occupied = rng() <= 0.53 && place(i, rng);
    const court = courts.find(c => (c.x - a[i]) ** 2 + (c.z - a[i + 2]) ** 2 < radius ** 2);
    if (!court) continue;
    if (occupied) court.full++;
    else court.empty.push(i);
  }
  // This counts occupied stand models, including those outside the current
  // view. It is independent of the frame budget and of live rental data.
  const occupancy = {};
  const refill = random(860);
  for (const court of courts) {
    const total = court.empty.length + court.full;
    const target = Math.round(total * 0.51);
    while (court.empty.length && court.full < target) {
      const [i] = court.empty.splice(Math.floor(refill() * court.empty.length), 1);
      if (place(i, refill)) court.full++;
    }
    occupancy[court.site] = { stands: total, occupied: court.full, radius };
  }
  occupancy.campus = { stands, occupied: rows.length };
  parent.userData.simulatedBikeParking = occupancy;

  const material = new T.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.49, metalness: 0.26 });
  const labels = bikeMaterial({ fade: uniform(1), spin: uniform(0), stand: uniform(1) });
  const colors = paints.map(c => new T.Color(c));
  const meshes = groups.map((items, id) => {
    let g;
    const shared = id % 3 === 0;
    if (shared) {
      g = rental(id);
      g.name = 'Rental step-through';
      const paint = colors[id],
        cols = g.attributes.color;
      for (let i = 0; i < cols.count; i++) {
        if (cols.getZ(i) > cols.getX(i) * 2 && cols.getZ(i) > 0.2) cols.setXYZ(i, paint.r, paint.g, paint.b);
      }
    } else g = commuter(paints[id], id % 3 === 2);
    const o = new T.InstancedMesh(g, shared ? labels : material, items.length);
    o.name = 'Campus • parked bikes ' + id;
    o.count = 0;
    o.castShadow = o.receiveShadow = true;
    o.instanceMatrix.setUsage(T.DynamicDrawUsage);
    parent.add(o);
    return o;
  });
  // Thin wheel spokes and the pannier trim fall below a pixel first.
  // Keep the frame colour as the bike transitions to the distant batch.
  const distant = new T.InstancedMesh(commuter(0xffffff, false, true), material, rows.length);
  distant.name = 'Campus • parked bikes distant';
  distant.instanceMatrix.setUsage(T.DynamicDrawUsage);
  distant.receiveShadow = true;
  distant.count = 0;
  parent.add(distant);
  meshes.push(distant);
  const here = point(Infinity, 0, 0);
  function update(camera) {
    if (here.distanceToSquared(camera.position) < 0.49) return;
    here.copy(camera.position);
    for (const o of meshes) o.count = 0;
    for (const { x, y, z, id, m } of rows) {
      const d = (x - here.x) ** 2 + (y - here.y) ** 2 + (z - here.z) ** 2;
      if (d >= 78 ** 2) continue;
      const o = d < 32 ** 2 ? meshes[id] : distant;
      if (o === distant) o.setColorAt(o.count, colors[id]);
      o.setMatrixAt(o.count++, m);
    }
    for (const o of meshes) {
      o.visible = o.count > 0;
      if (o.visible) {
        o.computeBoundingSphere();
        o.instanceMatrix.needsUpdate = true;
        if (o.instanceColor) o.instanceColor.needsUpdate = true;
      }
    }
  }
  return { update, rows, meshes, occupancy };
}
