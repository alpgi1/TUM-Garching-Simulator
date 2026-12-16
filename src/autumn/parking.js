// Fill a repeatable subset of the surveyed Sheffield stands. The original
// racks and rental stations keep their own geometry and collision.
import * as T from 'three/webgpu';
import { parkedGeometry } from '../world/bike.js';
import { random, point } from './shapes.js';

const paints = [0x424e54, 0x356c70, 0xb84f30, 0x294e69, 0x71664a, 0xe0c791];
const white = point(1, 1, 1),
  axis = point(0, 1, 0);

export function parkedBikes(parent, world, props, models) {
  // Some rows extend across a stair approach. Reserve a turning circle at
  // every stair entrance recorded by the model, including the north court.
  const entrances = models.flatMap(m => m.holes.flatMap(h => (h.routes ?? []).map(r => r.path[0])));
  const groups = paints.map(() => []);
  const rows = [],
    rng = random(5919);
  const a = props.arrays.points,
    p = point();
  for (let i = 0; i < a.length; i += 5) {
    if (a[i + 4] !== 3 || rng() > 0.53) continue;
    const turn = a[i + 3] + (rng() < 0.5 ? Math.PI : 0);
    const x = a[i] + Math.sin(turn) * 0.23,
      z = a[i + 2] + Math.cos(turn) * 0.23;
    const y = world.terrain.surfaceAt(x, z);
    if (Math.abs(y - a[i + 1]) > 0.16) continue;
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
    if (!ok) continue;
    const id = Math.floor(rng() * groups.length);
    if (entrances.some(([u, v]) => (x - u) ** 2 + (z - v) ** 2 < 2.45 ** 2)) continue;
    world.addBox({ x, z, yaw: Math.PI / 2 - direction, hx: 0.884, hz: 0.182, y0: y, y1: y + 1.04 });
    const m = new T.Matrix4().compose(point(x, y, z), new T.Quaternion().setFromAxisAngle(axis, direction), white);
    const bike = { x, y, z, m, id };
    rows.push(bike);
    groups[id].push(bike);
  }

  const material = new T.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.49, metalness: 0.26 });
  const meshes = groups.map((items, id) => {
    const g = parkedGeometry(true, { x: 0, y: 0, z: 0, yaw: Math.PI / 2, steer: (id - 3) * 0.06, crank: id * 1.52, lean: -0.08 });
    const paint = new T.Color(paints[id]),
      cols = g.attributes.color;
    for (let i = 0; i < cols.count; i++) {
      if (cols.getZ(i) > cols.getX(i) * 2 && cols.getZ(i) > 0.2) cols.setXYZ(i, paint.r, paint.g, paint.b);
    }
    const o = new T.InstancedMesh(g, material, items.length);
    o.name = 'Campus • parked bikes ' + id;
    o.count = 0;
    o.frustumCulled = false;
    o.castShadow = o.receiveShadow = true;
    o.instanceMatrix.setUsage(T.DynamicDrawUsage);
    parent.add(o);
    return o;
  });
  const here = point(Infinity, 0, 0);
  function update(camera) {
    if (here.distanceToSquared(camera.position) < 0.49) return;
    here.copy(camera.position);
    for (const o of meshes) o.count = 0;
    for (const { x, y, z, id, m } of rows) {
      const o = meshes[id];
      if ((x - here.x) ** 2 + (y - here.y) ** 2 + (z - here.z) ** 2 < 78 ** 2) o.setMatrixAt(o.count++, m);
    }
    for (const o of meshes) {
      o.visible = o.count > 0;
      if (o.visible) o.instanceMatrix.needsUpdate = true;
    }
  }
  return { update, rows, meshes };
}
