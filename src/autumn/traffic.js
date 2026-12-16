// Render the public street simulation. Reuse the parking-lot shapes, rigs
// from the existing extras library and an original low-floor bus study.
import * as T from 'three/webgpu';
import { batch, point } from './shapes.js';
import { carBody, vehicleMaterial } from './carBody.js';
import { streetFlow, busSize } from './trafficFlow.js';

const { smoothstep, clamp } = T.MathUtils;
const tau = Math.PI * 2;
const liveries = [0xf1eddd, 0x243849, 0x9e4439, 0xc0c5c6, 0x3e5548, 0x82858a, 0x314555, 0x545e68];
const luminous = 0xffddb4,
  blue = 0x1870a3,
  green = 0x74a83f,
  white = 0xe6eae6,
  windowBlue = 0x263e50,
  black = 0x18202b;
function display(parent) {
  if (typeof OffscreenCanvas === 'undefined') return () => {};
  const canvas = new OffscreenCanvas(512, 80),
    ctx = canvas.getContext('2d');
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshBasicNodeMaterial({ map });
  for (const [x, y, z, turn] of [
    [6.104, 2.5, 0, Math.PI / 2],
    [2.5, 2.39, 1.281, 0],
  ]) {
    const o = new T.Mesh(new T.PlaneGeometry(2.11, 0.324), mat);
    o.position.set(x, y, z);
    o.rotation.y = turn;
    parent.add(o);
  }
  let last;
  return text => {
    if (last === text) return;
    last = text;
    ctx.fillStyle = '#17212b';
    ctx.fillRect(0, 0, 512, 80);
    ctx.font = 'bold 64px sans-serif';
    ctx.fillStyle = '#ffc560';
    ctx.fillText('230', 10, 63);
    ctx.font = 'bold 41px sans-serif';
    ctx.fillText(text, 156, 56, 341);
    map.needsUpdate = true;
  };
}

export function line230(parent, person) {
  const root = new T.Group();
  root.name = '230 • regional bus';
  root.visible = false;
  parent.add(root);
  const displayText = display(root),
    body = batch(),
    { box, rod } = body;
  const l = busSize.length * 0.5,
    w = busSize.width * 0.5;
  box(black, 0, 0.54, 0, 11.98, 0.49, 2.25);
  box(white, 0, 2.74, 0, 12.12, 0.24, 2.51);
  box(blue, 0, 2.643, 0, 12.16, 0.098, 2.546);
  box(white, -0.44, 2.918, 0, 6.37, 0.282, 1.8);
  box(blue, -0.44, 2.94, 0, 6.39, 0.088, 1.819);
  for (let i = 0; i < 9; i++) box(black, -3.42 + i * 0.151, 2.933, 0.917, 0.056, 0.139, 0.032);
  // Separate doorway openings keep the lower step and the interior visible.
  for (const [a, b] of [
    [-6.055, -1.24],
    [0.04, 4.01],
    [5.29, 6.055],
  ]) {
    const x = (a + b) * 0.5;
    box(white, x, 0.834, 0, b - a, 1.04, 2.501);
    box(green, x, 0.461, 0, b - a, 0.31, 2.546);
    box(blue, x, 0.67, 0, b - a, 0.123, 2.541);
    box(windowBlue, x, 1.887, 0, b - a, 1.423, 2.51);
    box(black, x, 1.19, 0, b - a, 0.081, 2.543);
  }
  for (const x of [-0.6, 4.65]) {
    box(black, x, 1.46, -0.076, 1.285, 2.22, 2.36);
    box(white, x, 0.352, -0.01, 1.27, 0.125, 2.52);
    box(luminous, x, 2.471, 1.122, 1.14, 0.033, 0.052);
    box(blue, x, 2.48, 1.252, 1.28, 0.222, 0.052);
    box(white, x, 0.34, -1.229, 1.29, 0.49, 0.068);
    for (const a of [-0.592, 0.592]) box(0xe4b84b, x + a, 1.35, 1.146, 0.035, 1.9, 0.03);
  }
  for (const d of [-1, 1]) {
    const z = d * 1.261;
    for (const x of [-5.98, -4.58, -2.95, -1.25, 0.04, 1.49, 2.95, 4, 5.3, 6.012]) box(black, x, 1.888, z, 0.079, 1.426, 0.032);
    for (const x of [-5.24, -3.83, -2.18, 0.755, 2.22, 3.47]) box(0x567487, x, 2.439, z, 1.04, 0.106, 0.019);
    box(0xe7eeed, 5.29, 2.54, d * 1.375, 0.09, 0.08, 0.51);
    box(black, 5.25, 2.31, d * 1.56, 0.122, 0.456, 0.15);
    for (const x of [-3.02, 2.98]) {
      const disc = (r, shift, h, c, n) => rod(c, point(x, 0.476, d * shift), point(x, 0.476, d * (shift + h)), r, r, n);
      disc(0.48, 0.942, 0.337, 0x21242a, 16);
      disc(0.306, 1.275, 0.035, 0x9eaab0, 14);
      disc(0.131, 1.306, 0.035, 0x545d67, 10);
    }
    for (const end of [-1, 1]) {
      box(black, end * (l - 0.04), 0.493, d * 0.55, 0.079, 0.218, 1.1);
      box(end > 0 ? luminous : 0xbc3324, end * (l - 0.04), 0.734, d * 0.919, 0.085, 0.134, 0.457);
    }
  }
  box(windowBlue, l - 0.021, 1.72, 0, 0.045, 1.661, 2.449);
  box(black, l - 0.021, 2.478, 0, 0.06, 0.346, 2.46);
  box(blue, l - 0.02, 0.794, 0, 0.05, 0.22, 1.2);
  box(white, l - 0.02, 0.504, 0, 0.064, 0.125, 0.51);
  box(blue, -l + 0.02, 1.51, 0, 0.042, 0.28, 2.3);
  for (let i = 0; i < 7; i++) box(black, -l + 0.02, 1.34 - 0.066 * i, 0, 0.045, 0.033, 1.61);
  body.mesh('230 • coachwork', root).castShadow = false;

  const leaves = [];
  for (const sign of [-1, 1]) {
    const leaf = batch();
    for (const x of [-0.6, 4.65]) {
      leaf.box(black, x + sign * 0.318, 1.317, 1.268, 0.634, 1.998, 0.043);
      leaf.box(windowBlue, x + sign * 0.318, 1.44, 1.3, 0.55, 1.604, 0.026);
      leaf.box(0xd3dabf, x + sign * 0.084, 1.45, 1.32, 0.031, 0.469, 0.015);
    }
    const m = leaf.mesh('230 • sliding doors', root);
    m.castShadow = false;
    leaves.push({ m, sign });
  }
  const passengers = [];
  if (person)
    for (const id of [8, 11, 7, 9]) {
      const proxy = {
        shadow() {},
        place(g, _color, _x, _y, _z, _sx, _sy, _sz, _turn, mat) {
          const actor = new T.Mesh(g, mat);
          actor.receiveShadow = true;
          root.add(actor);
          passengers.push(actor);
        },
      };
      person(proxy, id, 0, 0, 0, 0);
    }
  function animate(bus, near) {
    const alight = bus.stop === 1;
    displayText(bus.stop === 0 ? 'Forschungszentrum' : alight ? 'Endstation' : 'Haar (S)');
    const open =
      smoothstep(bus.dwell, 0, 1.1) *
      (1 - smoothstep(bus.dwell, alight ? 24 : bus.stop === 0 ? 17 : 27, alight ? 26 : bus.stop === 0 ? 19 : 29));
    for (const { m, sign } of leaves) {
      m.position.x = sign * 0.642 * open;
      m.position.z = 0.087 * open;
    }
    for (let i = 0; i < passengers.length; i++) {
      const actor = passengers[i];
      const t = (bus.dwell - 1.42 - i * 2.7) / 2.43;
      actor.visible = near && open > 0.94 && t > 0 && t < 1;
      if (!actor.visible) continue;
      const u = alight ? t : 1 - t;
      const step = Math.sin(t * tau * 4);
      const x = (alight ? -0.6 : 4.65) - 2 * smoothstep(u, 0.53, 1);
      const z = 0.61 + 2.35 * u;
      const scale = smoothstep(u, 0, 0.23) * (1 - smoothstep(u, 0.88, 1));
      actor.position.set(x, 0.04 + 0.32 * (1 - smoothstep(u, 0.16, 0.56)) + 0.035 * step, z);
      actor.rotation.y = (alight ? Math.PI : 0) + smoothstep(u, 0.53, 0.73) * 0.86;
      actor.scale.setScalar((0.93 + 0.018 * i) * scale);
    }
  }
  return { root, animate };
}

function contacts(parent, n) {
  const data = new Uint8Array(32 * 32 * 4);
  for (let i = 0; i < 1024; i++) {
    const x = ((i % 32) - 15.5) / 16,
      z = (Math.floor(i / 32) - 15.5) / 16;
    data[4 * i + 3] = 118 * clamp(1.3 - 1.9 * (x ** 4 + z ** 4), 0, 1);
  }
  const map = new T.DataTexture(data, 32, 32);
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  const mat = new T.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    map,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const o = new T.InstancedMesh(new T.PlaneGeometry().rotateX(-Math.PI / 2), mat, n);
  o.frustumCulled = false;
  o.name = 'Road • contact';
  parent.add(o);
  return o;
}

export function roadTraffic(scene, world, player, walkers, riders, clock, person) {
  const rig = new T.Group();
  rig.name = 'Campus • road traffic';
  scene.add(rig);
  const flow = streetFlow(clock),
    batches = [],
    paint = vehicleMaterial();
  const count = flow.cars.length;
  const pads = contacts(rig, count);
  const bus = line230(rig, person);
  const transform = new T.Object3D();
  const pedestrian = {};
  const color = liveries.map(k => new T.Color(k));
  for (const id of new Set(flow.cars.filter(v => !v.bus).map(v => v.id))) {
    for (const low of [false, true]) {
      const g = carBody(id, low);
      const colors = new T.InstancedBufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage);
      g.setAttribute('aPaint', colors);
      const o = new T.InstancedMesh(g, paint, count);
      o.instanceMatrix.setUsage(T.DynamicDrawUsage);
      o.frustumCulled = false;
      o.receiveShadow = true;
      o.count = 0;
      o.visible = false;
      o.name = 'Road • ' + id + (low ? ' distant' : ' close');
      rig.add(o);
      batches[id * 2 + Number(low)] = { o, colors };
    }
  }
  const activeBatches = batches.filter(Boolean);
  let elapsed = 0;
  const tick = 1 / 20;
  function update(dt, camera) {
    const me = player.body.pos;
    const near = !player.free && Math.abs(world.terrain.surfaceAt(me.x, me.z) - me.y) < 2.6;
    if (near) {
      pedestrian.x = me.x;
      pedestrian.z = me.z;
      pedestrian.dx = player.body.vel?.x ?? 0;
      pedestrian.dz = player.body.vel?.z ?? 0;
    }
    elapsed += Math.min(0.2, dt);
    while (elapsed >= tick) {
      flow.advance(tick, near ? pedestrian : null, walkers, riders);
      elapsed -= tick;
    }
    const eye = camera.position;
    pads.count = 0;
    bus.root.visible = false;
    for (const { o } of activeBatches) o.count = 0;
    for (const v of flow.cars) {
      if (v.active === false) continue;
      const d = (v.x - eye.x) ** 2 + (v.z - eye.z) ** 2;
      if (d > (v.bus ? 210 : 165) ** 2) continue;
      const scale = smoothstep(Math.min(v.s, v.route.length - v.s), 0, 12);
      if (scale <= 0) continue;
      const x = v.x + elapsed * v.speed * v.dx,
        z = v.z + elapsed * v.speed * v.dz;
      const offset = v.bus ? 3.1 : 1.26;
      const front = world.terrain.surfaceAt(x + v.dx * offset, z + v.dz * offset);
      const rear = world.terrain.surfaceAt(x - v.dx * offset, z - v.dz * offset);
      transform.position.set(x, 0.012 + (front + rear) / 2, z);
      transform.rotation.set(0, Math.atan2(-v.dz, v.dx), Math.atan2(front - rear, 2 * offset), 'YXZ');
      transform.scale.setScalar(scale);
      transform.updateMatrix();
      if (v.bus) {
        bus.root.visible = true;
        bus.root.position.copy(transform.position);
        bus.root.quaternion.copy(transform.quaternion);
        bus.root.scale.copy(transform.scale);
        bus.animate(v, d < 55 ** 2);
      } else {
        const { o, colors } = batches[v.id * 2 + Number(d > 49 ** 2)];
        const c = color[v.serial % color.length];
        colors.setXYZ(o.count, c.r, c.g, c.b);
        o.setMatrixAt(o.count++, transform.matrix);
      }
      transform.scale.set(v.length * 1.18 * scale, 1, v.width * 1.48 * scale);
      transform.updateMatrix();
      pads.setMatrixAt(pads.count++, transform.matrix);
    }
    for (const { o, colors } of activeBatches) {
      o.visible = o.count > 0;
      if (o.visible) colors.needsUpdate = o.instanceMatrix.needsUpdate = true;
    }
    pads.visible = rig.visible = pads.count > 0;
    if (pads.visible) pads.instanceMatrix.needsUpdate = true;
  }
  return { flow, rig, bus, update };
}
