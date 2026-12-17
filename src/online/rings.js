import * as T from 'three/webgpu';
import { courses, gridSpot } from './courses.js';

// Keep the race on the ordinary character controller. put() closes the
// auditorium, train, slide and solo story through their onPlace callbacks.
// Parking and mounting also handle a rider who was partway through braking.
function lineUp(app, kind, slot) {
  const { player, world, camera } = app;
  if (!Object.hasOwn(courses, kind)) return false;
  const bike = kind === 'bike';
  const { x, z, yaw } = gridSpot(kind, slot);
  const position = world.freeSpot(x, z, 0.33, 1.8);
  player.safe.clear();
  player.input.once.delete('interact');
  player.input.once.delete('jump');
  player.follow.want = bike ? 4.1 : 3.65;
  player.put(position, yaw, -0.13);
  camera.layers.set(0);
  app.passport?.hidden.track();
  if (bike) {
    if (!player.parkBike(x, z, yaw, 1) || !player.mount()) return false;
    player.follow.snap(player.body, yaw, -0.16, { on: 1, rate: 0 });
  }
  return true;
}

const unlit = (color) => new T.MeshBasicMaterial({ color, side: T.DoubleSide });
function add(group, geometry, material, y = 0) {
  const mesh = new T.Mesh(geometry, material);
  mesh.position.y = y;
  group.add(mesh);
  return mesh;
}

// A two-tone chevron has a visible edge over both shadow and pale concrete.
function chevron(parent, ink, inset) {
  const path = new T.Shape();
  path.moveTo(-0.49, -0.26);
  path.lineTo(-0.49, 0.02);
  path.lineTo(0, 0.34);
  path.lineTo(0.49, 0.02);
  path.lineTo(0.49, -0.26);
  path.lineTo(0, 0.04);
  path.closePath();
  const geometry = new T.ShapeGeometry(path);
  const card = new T.Group();
  add(card, geometry, ink).scale.set(1.11, 1.26, 1);
  add(card, geometry, inset).position.z = 0.012;
  parent.add(card);
  return card;
}

export function createRings(app) {
  const { scene, player } = app;
  const gate = new T.Group();
  gate.name = 'Campus race • checkpoint';
  gate.visible = false;
  const ink = unlit(0x133846),
    light = unlit(0xfff5cc),
    accent = unlit(0xffb83b);
  const halo = new T.Group();
  const outline = add(halo, new T.TorusGeometry(1, 0.057, 6, 64), ink);
  const rim = add(halo, new T.TorusGeometry(1, 0.038, 6, 64), accent);
  rim.position.z = 0.032;
  outline.renderOrder = 1;
  rim.renderOrder = 2;
  halo.rotation.x = -Math.PI * 0.5;
  gate.add(halo);
  const badge = new T.Group();
  const pointer = chevron(badge, ink, accent);
  pointer.rotation.z = Math.PI;
  const flag = new T.Group();
  add(flag, new T.PlaneGeometry(1.16, 0.76), ink);
  const square = new T.PlaneGeometry(0.21, 0.21);
  for (let i = 0; i < 15; i += 2)
    add(flag, square, light).position.set(((i % 5) - 2) * 0.21, (1 - Math.floor(i / 5)) * 0.21, 0.014);
  badge.add(flag);
  gate.add(badge);
  const arrow = chevron(scene, ink, accent);
  arrow.name = 'Campus race • direction';
  arrow.visible = false;
  scene.add(gate);

  function clear() {
    gate.visible = arrow.visible = false;
  }

  // Called on updates. The low arrow turns towards the checkpoint even
  // when the player has turned around. No events or render loops of its own.
  function show(kind, index) {
    const points = courses[kind]?.points;
    const t = points?.[index];
    if (!t) return clear();
    const foot = kind === 'foot';
    const finish = index === points.length - 1;
    const indoor = foot && index >= 2;
    const p = player.body.pos;
    const dx = t.x - p.x,
      dz = t.z - p.z,
      distance = Math.hypot(dx, dz);
    gate.visible = true;
    gate.position.set(t.x, t.y + (indoor ? 0.08 : 0.16), t.z);
    const radius = Math.min(t.r * 0.79, indoor ? 1.23 : 2);
    halo.scale.set(radius, radius, 1);
    badge.position.y = indoor ? 1.85 : foot ? 2.45 : 2.77;
    badge.scale.setScalar(indoor ? 0.72 : foot ? 1.06 : 1.35);
    badge.quaternion.copy(app.camera.quaternion);
    pointer.visible = !finish;
    flag.visible = finish;
    accent.color.setHex(finish ? 0x5dffe0 : 0xffb83b);
    const ahead = foot ? 1.9 : 3;
    arrow.visible = distance > Math.max(t.r, ahead + 0.45);
    if (!arrow.visible) return;
    const x = p.x + (dx / distance) * ahead,
      z = p.z + (dz / distance) * ahead;
    const floor = app.world.support(x, z, p.y + 0.55);
    arrow.position.set(x, Math.max(floor, p.y - 0.38) + 0.16, z);
    arrow.rotation.set(-Math.PI * 0.5, 0, -Math.atan2(dx, -dz), 'XYZ');
    arrow.scale.setScalar(foot ? 0.84 : 1.24);
  }

  return {
    stage(kind, slot = 0) {
      clear();
      const ok = lineUp(app, kind, slot);
      if (ok) show(kind, 0);
      return ok;
    },
    show,
    clear,
  };
}
