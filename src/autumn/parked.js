import { crowdShadow } from './crowdMesh.js';
// Private, stationary vehicles on the surveyed open lots. Headings are
// perpendicular to the measured row. Keep the aisles and footpaths open.
import * as T from 'three/webgpu';
import { GROUND } from '../look/palette.js';
import { random, point } from './shapes.js';
import { carBody, vehicleMaterial, styles } from './carBody.js';
import { fittings } from './fittings.js';

const colors = [
  0x233143, 0x3f4449, 0x736f68, 0xcac6bf, 0x535a62, 0xf3f1e7, 0x29333a, 0xeeeee8, 0xb5bfca, 0x7c878b, 0x24436b, 0x993836, 0x765547,
  0x286969,
];
// Art-directed mix. Delivery vans are less common than compact cars.
const fleet = [0, 0, 0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 5];
const allowed = new Set(['parking', 'paving', 'asphalt', 'redpaver', 'greypaver', 'gravel', 'darkpaver', 'sett']);
const up = point(0, 1, 0),
  unit = point(1, 1, 1);

export function attendance({ weekday, seconds }) {
  const h = (seconds / 3600) % 24;
  const busy = T.MathUtils.smoothstep(h, 6, 9) * (1 - T.MathUtils.smoothstep(h, 16.5, 22));
  return 0.165 + (weekday > 0 && weekday < 6 ? 0.62 : 0.154) * busy;
}

export function parkedCars(scene, world, lots, clock) {
  const cars = [],
    groups = styles.map(() => []);
  const demand = attendance(clock);
  const p = point();
  const rig = new T.Group();
  rig.name = 'Campus • open lots';
  scene.add(rig);
  for (const { way, rows } of lots) {
    const rng = random(way);
    for (const [x0, z0, x1, z1, n, occupancy] of rows) {
      const row = Math.atan2(z1 - z0, x1 - x0);
      for (let i = 0; i < n; i++) {
        // Always consume the same random stream, so a dawn car can stay
        // exactly where it was as the lot fills around it.
        const slot = rng(),
          id = fleet[Math.floor(rng() * fleet.length)],
          color = colors[Math.floor(rng() * colors.length)];
        const heading = Math.PI / 2 - row + (rng() < 0.53 ? Math.PI : 0) + (rng() - 0.5) * 0.042;
        const shift = (rng() - 0.5) * 0.154;
        if (slot >= occupancy * demand) continue;
        const x = T.MathUtils.lerp(x0, x1, i / (n - 1)) + Math.cos(heading) * shift;
        const z = T.MathUtils.lerp(z0, z1, i / (n - 1)) - Math.sin(heading) * shift;
        const y = world.terrain.surfaceAt(x, z);
        const [, w, d, h] = styles[id];
        const c = Math.cos(heading),
          s = Math.sin(heading);
        let clear = true;
        for (const a of [-0.42, 0, 0.42])
          for (const b of [-0.34, 0.34]) {
            p.set(x + a * w * c + b * d * s, y, z - a * w * s + b * d * c);
            if (
              !allowed.has(GROUND[world.classAt(p.x, p.z)]?.[0]) ||
              Math.abs(world.terrain.surfaceAt(p.x, p.z) - y) > 0.083 ||
              world.pushOut(p, 0.435, y + 0.19, y + h) > 0.001
            )
              clear = false;
          }
        if (!clear) continue;
        world.addBox({ x, z, hx: w * 0.49, hz: d * 0.493, yaw: Math.PI / 2 - heading, y0: y, y1: y + h });
        const matrix = new T.Matrix4().compose(point(x, y, z), new T.Quaternion().setFromAxisAngle(up, heading), unit);
        const car = { x, y, z, color: new T.Color(color), matrix, id, heading, way };
        cars.push(car);
        groups[id].push(car);
      }
    }
  }
  const material = vehicleMaterial();
  const shadow = fittings(rig, world, 'Parking • contacts');
  for (const { x, y, z, heading, id } of cars) {
    const [, w, d] = styles[id];
    shadow.shadow(x, y + 0.006, z, w * 1.52, d * 1.97, heading);
  }
  shadow.finish();
  const batches = [];
  for (const [id, list] of groups.entries())
    if (list.length) {
      for (const low of [false, true]) {
        const g = carBody(id, low);
        const colors = new T.InstancedBufferAttribute(new Float32Array(list.length * 3), 3);
        colors.setUsage(T.DynamicDrawUsage);
        g.setAttribute('aPaint', colors);
        const o = new T.InstancedMesh(g, material, list.length);
        o.castShadow = !low;
        o.receiveShadow = true;
        if (!low) {
          g.setIndex(
            new T.BufferAttribute(
              Uint16Array.from({ length: g.attributes.position.count }, (_, i) => i),
              1,
            ),
          );
          crowdShadow(o, 330);
        }
        o.count = 0;
        o.name = styles[id][0] + (low ? ' • distant' : ' • close');
        o.instanceMatrix.setUsage(T.DynamicDrawUsage);
        rig.add(o);
        batches.push({ o, colors, list, low });
      }
    }
  const last = point(Infinity, 0, 0);
  function update(camera) {
    const pos = camera.position;
    if (pos.distanceToSquared(last) < 0.64) return;
    last.copy(pos);
    let count = 0;
    for (const { o, colors, list, low } of batches) {
      let n = 0;
      for (const v of list) {
        const d = (v.x - pos.x) ** 2 + (v.z - pos.z) ** 2 + (v.y - pos.y) ** 2;
        if (d > 146 ** 2 || low !== d > 53 ** 2) continue;
        o.setMatrixAt(n, v.matrix);
        colors.setXYZ(n++, v.color.r, v.color.g, v.color.b);
      }
      count += n;
      o.count = n;
      o.visible = n > 0;
      if (n) {
        o.computeBoundingSphere();
        colors.needsUpdate = o.instanceMatrix.needsUpdate = true;
      }
    }
    rig.visible = count > 0;
  }
  return { cars, update, rig };
}
