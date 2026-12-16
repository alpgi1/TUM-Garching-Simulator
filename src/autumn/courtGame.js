// The rectangle is OSM way 479320868. The hoop and key dimensions use a
// regulation court fitted to the surveyed tartan rectangle. Mesh and chain
// hardware follows the OSM tags. The two targets share one physics routine.
import * as T from 'three/webgpu';
import { batch, point } from './shapes.js';

const X = 21.153,
  Z = -32.241,
  heading = 0.1384,
  cos = Math.cos(heading),
  sin = Math.sin(heading);
const ring = 0.225,
  radius = 0.119,
  gravity = 9.81,
  end = 12.21;
export const courtPoint = (u, v) => [X + u * cos - v * sin, Z + u * sin + v * cos];
export const courtLocal = ({ x, z }) => [(x - X) * cos + (z - Z) * sin, -(x - X) * sin + (z - Z) * cos];
export const onCourt = p => {
  const [u, v] = courtLocal(p);
  return Math.abs(u) <= 8.8 && Math.abs(v) <= 14.3;
};
export const courtBearing = heading;
export const targetPower = 0.72;
export function charge(t) {
  return 1 - Math.abs((t % 2) - 1);
}

export function hoops(terrain) {
  const level = (u, v) => {
    const [x, z] = courtPoint(u, v);
    return terrain.surfaceAt(x, z);
  };
  return [-1, 1].map(side => ({ side, v: side * end, y: level(0, side * end) + 3.05 }));
}

// Elevation is solved for a flight time determined by distance. The player
// controls the horizontal range. Fixed microsteps prevent tunnelling.
export function shoot(from, goal, power, origin) {
  const [x, z] = courtLocal(origin ?? from),
    dx = -x,
    dz = goal.v - z;
  const distance = Math.hypot(dx, dz),
    flight = 1.13 + distance * 0.029;
  // The gold band is a clean release at every distance. Score according
  // to the feet and calculate the flight from the palms.
  const error = Math.sign(power - targetPower) * Math.max(0, Math.abs(power - targetPower) - 0.03);
  const speed = (1 + error * 0.59) / flight;
  const y = origin?.y ?? from.y + 1.65;
  const [u, v] = courtLocal(from);
  return {
    x,
    y,
    z,
    dx: dx * speed,
    dz: dz * speed,
    dy: (goal.y - y) / flight + gravity * flight * 0.5,
    age: 0,
    goal,
    scored: false,
    done: false,
    points: Math.hypot(u, v - goal.v) >= 6.75 ? 3 : 2,
  };
}
export function advance(ball, dt, ground) {
  const n = Math.max(1, Math.ceil(dt * 240)),
    h = dt / n,
    goal = ball.goal;
  for (let i = 0; i < n && !ball.done; i++) {
    const prevY = ball.y,
      prevZ = ball.z;
    ball.x += h * ball.dx;
    ball.z += h * ball.dz;
    ball.y += ball.dy * h - gravity * h * h * 0.5;
    ball.dy -= gravity * h;
    ball.age += h;
    const side = goal.side,
      board = goal.v + side * (0.39 - radius);
    if (
      Math.abs(ball.x) < 0.91 + radius &&
      ball.y > goal.y - 0.17 - radius &&
      ball.y < goal.y + 0.89 + radius &&
      (prevZ - board) * side <= 0 &&
      (ball.z - board) * side > 0
    ) {
      ball.dz *= -0.69;
      ball.z = board - side * 0.001;
    }
    const radial = Math.hypot(ball.x, ball.z - goal.v);
    const rimGap = Math.hypot(radial - ring, ball.y - goal.y);
    if (rimGap < radius + 0.009 && radial > 1e-6 && rimGap > 1e-6) {
      const u = (radial - ring) / rimGap / radial;
      const nx = ball.x * u,
        nz = (ball.z - goal.v) * u,
        ny = (ball.y - goal.y) / rimGap;
      const v = Math.min(0, nx * ball.dx + ny * ball.dy + nz * ball.dz) * 1.58;
      ball.dx -= nx * v;
      ball.dy -= ny * v;
      ball.dz -= nz * v;
      const push = radius + 0.009 - rimGap;
      ball.x += nx * push;
      ball.y += ny * push;
      ball.z += nz * push;
    }
    if (prevY >= goal.y && ball.y < goal.y && radial <= ring - radius) {
      ball.scored = true;
      ball.dx *= 0.32;
      ball.dz *= 0.32;
    }
    const floor = ground(ball.x, ball.z) + radius;
    if (ball.y < floor && ball.dy < 0) {
      ball.y = floor;
      ball.dy *= -0.66;
      ball.dx *= 0.72;
      ball.dz *= 0.72;
    }
    ball.done = ball.age > 3.1 || Math.abs(ball.x) > 8.9 || Math.abs(ball.z) > 14.4;
  }
  return ball;
}

export function buildCourtGame(scene, world) {
  const { terrain } = world,
    net = batch(),
    lines = batch(),
    equipment = batch();
  const level = (u, v) => terrain.surfaceAt(...courtPoint(u, v));
  const at = (u, v, h = 0) => {
    const [x, z] = courtPoint(u, v);
    return point(x, level(u, v) + h, z);
  };
  const targets = hoops(terrain);
  const group = new T.Group();
  group.name = 'Sports • basketball';
  scene.add(group);
  const white = 0xfff0cc,
    metal = 0x485c5d;
  function stripe(ax, az, bx, bz) {
    const n = Math.ceil(Math.hypot(ax - bx, az - bz) / 0.65);
    const p = i => at(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n, 0.022);
    for (let i = 0; i < n; i++) lines.rod(white, p(i), p(i + 1), 0.027, 0.027, 4);
  }
  function arc(r, v, start, count, side) {
    const xy = i => [r * Math.cos(start + (i * Math.PI) / 32), v + side * r * Math.sin(start + (i * Math.PI) / 32)];
    for (let i = 0; i < count; i++) stripe(...xy(i), ...xy(i + 1));
  }
  stripe(-7.5, 0, 7.5, 0);
  arc(1.8, 0, 0, 64, 1);
  for (const { side: s, y, v } of targets) {
    const [px, pz] = courtPoint(0, v + s * 1.78),
      [bx, bz] = courtPoint(0, v + s * 0.39);
    const [rx, rz] = courtPoint(0, v),
      p = (u, d, h) => {
        const [x, z] = courtPoint(u, v + d * s);
        return point(x, y + h, z);
      };
    equipment.rod(metal, point(px, terrain.surfaceAt(px, pz), pz), p(0, 1.78, 0.42), 0.074);
    equipment.rod(metal, p(0, 1.78, 0.39), p(0, 0.42, 0.39), 0.057);
    equipment.rod(metal, p(0, 1.78, -0.31), p(0, 0.42, 0.35), 0.034);
    world.addBox({ x: px, z: pz, hx: 0.09, hz: 0.09, yaw: 0, y0: y - 3.23, y1: y + 0.43 });
    world.addBox({ x: bx, z: bz, hx: 0.91, hz: 0.035, yaw: Math.PI / 2 + heading, y0: y - 0.16, y1: y + 0.89 });
    for (let i = 0; i <= 20; i++)
      equipment.rod(metal, p(-0.9 + i * 0.09, 0.39, -0.16), p(-0.9 + i * 0.09, 0.39, 0.89), i % 20 ? 0.005 : 0.024, undefined, 4);
    for (let i = 0; i <= 12; i++)
      equipment.rod(
        metal,
        p(-0.9, 0.39, -0.16 + (1.05 * i) / 12),
        p(0.9, 0.39, -0.16 + (1.05 * i) / 12),
        i % 12 ? 0.005 : 0.024,
        undefined,
        4,
      );
    for (const k of [-1, 1]) equipment.rod(white, p(0.3 * k, 0.36, 0), p(0.3 * k, 0.36, 0.45), 0.02);
    for (const a of [0, 0.45]) equipment.rod(white, p(-0.3, 0.36, a), p(0.3, 0.36, a), 0.02);
    equipment.add(new T.TorusGeometry(ring, 0.012, 6, 36).rotateX(Math.PI / 2), 0xe75927, rx, y, rz);
    equipment.rod(0xe75927, p(0, 0.22, 0), p(0, 0.4, 0), 0.024);
    const knot = (i, h) => {
      const a = ((i + h * 0.5) * Math.PI) / 6,
        r = 0.222 - 0.027 * h;
      return point(rx + r * Math.cos(a), y - 0.115 * h, rz + r * Math.sin(a));
    };
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 3; j++) for (const k of [0, -1]) net.rod(0xc4c5be, knot(i, j), knot(i + k, j + 1), 0.004, 0.004, 3);
    stripe(-7.5, 14 * s, 7.5, 14 * s);
    stripe(7.5 * s, -14, 7.5 * s, 14);
    for (const u of [-2.45, 2.45]) stripe(u, 14 * s, u, 8.2 * s);
    stripe(-2.45, 8.2 * s, 2.45, 8.2 * s);
    arc(1.8, 8.2 * s, 0, 32, -s);
    arc(6.75, v, 0, 32, -s);
    for (const u of [-6.75, 6.75]) stripe(u, v, u, 14 * s);
  }
  lines.mesh('Court • painted keys', group).castShadow = false;
  net.mesh('Court • chain nets', group).castShadow = false;
  equipment.mesh('Court • hoops', group);
  const leather = batch();
  leather.add(new T.SphereGeometry(radius, 24, 16), 0xe77129, 0, 0, 0);
  for (const [a, b] of [
    [0, 0],
    [Math.PI / 2, 0],
    [0, Math.PI / 2],
  ])
    leather.add(new T.TorusGeometry(radius, 0.0033, 5, 32).rotateX(a).rotateY(b), 0x382621, 0, 0, 0);
  const ball = leather.mesh('Court • ball', group);
  ball.visible = false;
  group.visible = false;
  return { ball, targets, level, group };
}
