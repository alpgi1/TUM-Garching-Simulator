// Six small silhouette studies for the campus parking aisles. X points towards
// the headlights. Each horizontal ring describes the coachwork of one car.
// metres: length, width, height, sill, backlight foot and top, front glass,
// roof end at the windscreen, axle position, wheel radius.
import * as T from 'three/webgpu';
import { attribute, mix } from 'three/tsl';

export const styles = [
  ['city', 3.72, 1.66, 1.466, 0.86, -1.66, -1.38, 1.04, 0.42, 1.19, 0.293],
  ['saloon', 4.67, 1.81, 1.438, 0.872, -1.646, -1.044, 1.16, 0.334, 1.38, 0.325],
  ['estate', 4.716, 1.815, 1.48, 0.885, -2.12, -1.854, 1.19, 0.402, 1.397, 0.33],
  ['compact', 4.269, 1.79, 1.469, 0.91, -1.94, -1.531, 1.091, 0.339, 1.314, 0.317],
  ['crossover', 4.471, 1.85, 1.655, 1.01, -1.995, -1.518, 1.157, 0.481, 1.343, 0.356],
  ['van', 4.777, 1.895, 1.938, 1.1, -2.283, -2.199, 1.56, 0.937, 1.525, 0.346],
];
export function vehicleMaterial() {
  const m = new T.MeshStandardNodeMaterial({ metalness: 0.17 });
  const mask = attribute('aFinish', 'vec2');
  m.colorNode = mix(attribute('aDetail', 'vec3'), attribute('aPaint', 'vec3'), mask.x);
  m.roughnessNode = mask.y;
  return m;
}
const coat = [0xffffff, 0.326],
  glass = [0x284152, 0.134],
  tyre = [0x21252b, 0.86],
  trim = [0x1c2630, 0.47],
  metal = [0xbac5c7, 0.34],
  clear = [0xf1efdc, 0.23],
  ruby = [0xc1352c, 0.273],
  blue = [0x19577a, 0.51];
export function carBody(index, low = false) {
  const [name, length, width, h, belt, rear, topBack, fore, topFront, axle, r] = styles[index];
  const w = width / 2,
    l = length / 2;
  const positions = [],
    details = [],
    finish = [];
  function vertex(p, surface) {
    positions.push(...p);
    const c = new T.Color(surface[0]);
    details.push(c.r, c.g, c.b);
    finish.push(surface === coat ? 1 : 0, surface[1]);
  }
  function quad(a, b, c, d, s) {
    for (const p of [a, b, c, a, c, d]) vertex(p, s);
  }
  function part(g, x, y, z, s) {
    const base = g.index ? g.toNonIndexed() : g;
    const p = base.attributes.position;
    for (let i = 0; i < p.count; i++) vertex([x + p.getX(i), y + p.getY(i), z + p.getZ(i)], s);
  }
  function box(x, y, z, dx, dy, dz, s, tilt = 0) {
    part(new T.BoxGeometry(dx, dy, dz).rotateZ(tilt), x, y, z, s);
  }
  function post(a, b, s, radius) {
    const v = new T.Vector3(...a),
      end = new T.Vector3(...b);
    const dir = end.clone().sub(v);
    const g = new T.BoxGeometry(radius, dir.length(), radius).applyQuaternion(
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()),
    );
    part(g, ...v.lerp(end, 0.5).toArray(), s);
  }
  function ring(a, b, y, w, d = 0.13) {
    return [
      [a + d, y, w],
      [b - d, y, w],
      [b, y, w - d],
      [b, y, -w + d],
      [b - d, y, -w],
      [a + d, y, -w],
      [a, y, -w + d],
      [a, y, w - d],
    ];
  }
  function band(bottom, top, s) {
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      quad(bottom[i], bottom[j], top[j], top[i], s);
    }
  }
  function cap(edge, s) {
    for (let i = 2; i < 8; i++) for (const j of [0, i - 1, i]) vertex(edge[j], s);
  }
  const lower = ring(-l + 0.043, l - 0.062, 0.158, w - 0.077),
    mid = ring(-l, l, belt * 0.616, w),
    shoulder = ring(-l + 0.042, l - 0.067, belt * 0.931, w - 0.017, 0.194),
    sill = ring(rear, fore, belt, w - 0.067, 0.082),
    roof = ring(topBack, topFront, h - 0.055, w - 0.179, 0.082),
    crown = ring(topBack + 0.09, topFront - 0.12, h, w - 0.256, 0.09);
  if (low) band(lower, shoulder, coat);
  else {
    const stripe = ring(-l + 0.009, l - 0.026, 0.273, w - 0.009);
    band(lower, stripe, trim);
    band(stripe, mid, coat);
    band(mid, shoulder, coat);
  }
  cap([...lower].reverse(), trim);
  band(shoulder, sill, coat);
  band(sill, roof, glass);
  band(roof, crown, coat);
  cap(crown, coat);
  for (const sign of [-1, 1]) {
    const at = sign * l,
      z = sign * (w - 0.071),
      edge = sign * (w - 0.18);
    const radius = r;
    for (const end of [-1, 1]) {
      const x = end * axle;
      const disc = (rad, offset, depth, s, n) =>
        part(new T.CylinderGeometry(rad, rad, depth, n).rotateX(Math.PI / 2), x, r, z + sign * offset, s);
      disc(radius, 0, 0.191, tyre, low ? 7 : 16);
      if (low) continue;
      disc(radius * 0.684, 0.091, 0.034, metal, 14);
      disc(radius * 0.552, 0.113, 0.019, trim, 12);
      for (let k = 0; k < 3; k++) box(x, r, z + sign * 0.128, r * 0.992, 0.034, 0.017, metal, (k * Math.PI) / 3);
      disc(radius * 0.18, 0.138, 0.018, metal, 8);
    }
    if (low) continue;
    const lead = sign === 1;
    for (const side of [-1, 1]) {
      const flare = side * w * 0.671;
      box(at - sign * 0.052, belt * 0.798, flare, 0.106, 0.132, 0.421, lead ? clear : ruby, sign * 0.087);
      box(at - sign * 0.018, belt * 0.826, flare, 0.067, 0.044, 0.314, lead ? metal : clear);
    }
    box(at - sign * 0.018, belt * 0.525, 0, 0.071, 0.145, 0.523, clear);
    box(at + sign * 0.022, belt * 0.525, sign * 0.234, 0.012, 0.138, 0.047, blue);
    box(at - sign * 0.01, belt * 0.418, 0, 0.081, 0.049, 1.115, trim);
    if (lead) {
      box(at - 0.021, belt * 0.721, 0, 0.063, 0.113, 0.816, trim);
      box(at + 0.012, belt * 0.753, 0, 0.02, 0.017, 0.706, metal);
    }
    const back = topBack * 0.68,
      divider = topFront * 0.21 - 0.354;
    for (const [a, b, s, d] of [
      [rear + 0.06, topBack + 0.046, coat, 0.111],
      [fore - 0.04, topFront - 0.018, coat, 0.071],
      [divider, divider - 0.046, trim, 0.095],
      [back, back - 0.07, trim, 0.043],
    ]) {
      post([a, belt, z], [b, h - 0.059, edge], s, d);
    }
    post([fore - 0.045, belt, z], [rear + 0.047, belt, z], trim, 0.025);
    box(fore - 0.205, belt + 0.079, sign * (w + 0.046), 0.187, 0.102, 0.203, coat);
    box(fore - 0.294, belt + 0.078, sign * (w + 0.067), 0.019, 0.075, 0.144, glass);
    for (const x of [divider + 0.166, Math.max(back, rear + 0.286)])
      box(x, belt * 0.864, sign * (w - 0.009), 0.149, 0.026, 0.023, metal);
    box(divider, 0.607, sign * w, 0.012, 0.549, 0.009, trim);
    box(0, 0.267, sign * w, 1.88 * axle - 2 * r, 0.035, 0.025, trim);
    if (name === 'estate' || name === 'crossover')
      box((topBack + topFront) * 0.5, h + 0.019, sign * (w - 0.256), topFront - topBack - 0.29, 0.044, 0.047, metal);
  }
  const g = new T.BufferGeometry();
  for (const [key, values, size] of [
    ['position', positions, 3],
    ['aDetail', details, 3],
    ['aFinish', finish, 2],
  ])
    g.setAttribute(key, new T.Float32BufferAttribute(values, size));
  g.computeVertexNormals();
  return g;
}
