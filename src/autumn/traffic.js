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
  blue = 0x003057,
  green = 0xc4d600,
  white = 0xe6eae6,
  windowBlue = 0x263e50,
  black = 0x18202b;

// MVV 2026 A 05, p. 17. Keep the arriving destination through unloading.
// Empty repositioning trips and the last empty run have no route number.
const inbound = ['230', 'Garching,', 'Forschungszentrum (U)'],
  outbound = ['230', 'Haar (S)', 'über Ismaning'],
  transfer = ['', 'MVV-Betriebsfahrt'];

export function destination230(bus) {
  if (bus.stop === 0 || (bus.stop === 1 && bus.dwell < 26)) return inbound;
  if (bus.stop === 2 && bus.dwell > 0) return outbound;
  if (bus.stop === 3 && bus.run?.depart != null) return outbound;
  return transfer;
}

function boardCanvas(width, height) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  return Object.assign(document.createElement('canvas'), { width, height });
}

function display(parent) {
  if (typeof OffscreenCanvas === 'undefined' && typeof document === 'undefined') return () => {};
  // Draw at diode resolution and expand the lit cells only on a change of
  // service. The front and kerb boards share one mipmapped texture.
  const cols = 192,
    rows = 32,
    pitch = 4;
  const mask = boardCanvas(cols, rows).getContext('2d', { willReadFrequently: true });
  const canvas = boardCanvas(cols * pitch, rows * pitch),
    ctx = canvas.getContext('2d');
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshBasicNodeMaterial({ map });
  for (const [x, y, z, turn] of [
    [6.119, 2.478, 0, Math.PI / 2],
    [2.5, 2.39, 1.283, 0],
  ]) {
    const o = new T.Mesh(new T.PlaneGeometry(2.11, 0.352), mat);
    o.name = '230 • destination';
    o.position.set(x, y, z);
    o.rotation.y = turn;
    parent.add(o);
  }
  let last;
  mask.textAlign = 'center';
  return board => {
    if (last === board) return;
    last = board;
    const [number, top, bottom] = board;
    mask.clearRect(0, 0, cols, rows);
    if (number) {
      mask.font = 'bold 27px sans-serif';
      mask.fillText(number, 27, 26, 48);
      mask.font = 'bold 14px sans-serif';
      mask.fillText(top, 122, 12, 134);
      mask.fillText(bottom, 122, 27, 134);
    } else {
      mask.font = 'bold 19px sans-serif';
      mask.fillText(top, cols / 2, 23, cols - 12);
    }
    const dots = mask.getImageData(0, 0, cols, rows).data;
    ctx.fillStyle = '#0c1114';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffe260';
    for (let i = 0; i < cols * rows; i++) {
      const alpha = dots[i * 4 + 3];
      if (alpha < 36) continue;
      ctx.globalAlpha = Math.min(1, alpha / 154);
      ctx.fillRect((i % cols) * pitch, Math.floor(i / cols) * pitch, 3.5, 3.5);
    }
    ctx.globalAlpha = 1;
    map.needsUpdate = true;
  };
}

// Entry lighting (A 05, p. 15). Two soft pools in one draw, fitted to the
// kerb once per opening. The bay at stand 3 slopes up across the rear door.
function entryLights(root, terrain) {
  const pos = [],
    colors = [],
    indices = [];
  for (const x of [-0.6, 4.65]) {
    const start = pos.length / 3;
    for (let i = 0; i <= 6; i++)
      for (let j = 0; j <= 6; j++) {
        const u = (j - 3) / 3,
          v = (i - 3) / 3;
        const a = clamp(1 - u ** 4 - v ** 2, 0, 1) ** 2;
        pos.push(x + u * 1.08, 0, 1.76 + v * 0.96);
        colors.push(a, 0.82 * a, 0.56 * a);
        const k = start + i * 7 + j;
        if (i && j) indices.push(k - 8, k - 1, k, k - 8, k, k - 7);
      }
  }
  const geometry = new T.BufferGeometry(),
    positions = new T.Float32BufferAttribute(pos, 3);
  geometry.setAttribute('position', positions);
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  const material = new T.MeshBasicNodeMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const lamp = new T.Mesh(geometry, material),
    p = point(),
    fittedAt = point();
  lamp.visible = false;
  lamp.name = '230 • entrance lighting';
  root.add(lamp);
  return intensity => {
    if (intensity > 0 && (!lamp.visible || fittedAt.distanceToSquared(root.position) > 0.01)) {
      fittedAt.copy(root.position);
      for (let i = 0; i < positions.count; i++) {
        p.set(positions.getX(i), 0, positions.getZ(i)).applyQuaternion(root.quaternion).add(root.position);
        positions.setY(i, terrain.surfaceAt(p.x, p.z) + 0.019 - p.y);
      }
      positions.needsUpdate = true;
      geometry.computeBoundingSphere();
    }
    lamp.visible = intensity > 0;
    material.opacity = 0.16 * intensity;
  };
}

export function line230(parent, person, terrain) {
  const root = new T.Group();
  root.name = '230 • regional bus';
  root.visible = false;
  parent.add(root);
  const illuminate = terrain && entryLights(root, terrain),
    displayText = display(root),
    body = batch(),
    { box, rod } = body;
  // Follow the 12 m design in MVV's 2026 tender, Anlage A 05, pp. 1–2.
  // Local +X is the windscreen, +Z is the kerb. Doorways interrupt the
  // belt on the kerb side only. Keep the whole shell in a single batch.
  const l = busSize.length * 0.5;
  box(black, 0, 0.278, 0, 11.98, 0.088, 2.25);
  box(black, 0, 2.624, 0, 12.12, 0.23, 2.51);
  box(green, 0, 2.773, 0, 12.16, 0.174, 2.546, 0, 0.063);
  box(green, 0.38, 2.918, 0, 2.54, 0.282, 1.82, 0, 0.117);
  box(blue, -4.95, 2.901, 0, 2.01, 0.258, 2.22, 0, 0.103);
  for (const d of [-1, 1]) {
    for (let i = 0; i < 9; i++) box(black, -5.56 + i * 0.151, 2.918, d * 1.11, 0.056, 0.111, 0.032);
  }

  function panel(a, b, z, width) {
    const x = (a + b) * 0.5;
    box(blue, x, 0.567, z, b - a, 0.524, width);
    box(green, x, 0.932, z, b - a, 0.213, width);
    box(black, x, 1.17, z, b - a, 0.27, width - 0.004);
    box(windowBlue, x, 1.902, z, b - a, 1.328, width - 0.023);
  }
  panel(-6.055, -1.24, 0, 2.54);
  panel(0.04, 4.01, 0, 2.54);
  panel(5.29, 6.055, 0, 2.54);
  for (const x of [-0.6, 4.65]) {
    panel(x - 0.64, x + 0.64, -1.21, 0.12);
    // Recesses leave room for the boarding actors to emerge. A 05, pp. 13–14
    // calls for a full green front apron, a 60 mm edge at the second door,
    // a contrasting first rail and a hairpin handle inside the first door.
    const front = x > 0;
    box(black, x, 1.46, -0.212, 1.28, 2.22, 0.28);
    box(front ? green : 0x525457, x, 0.329, 0.578, 1.28, 0.062, 1.376);
    if (!front) box(green, x, 0.361, 1.236, 1.28, 0.005, 0.06);
    box(luminous, x, 2.395, 1.09, 1.14, 0.033, 0.052);
    box(black, x, 2.48, 1.252, 1.28, 0.222, 0.052);
    for (const side of [-1, 1]) {
      const u = x + side * 0.571;
      rod(green, point(u, 0.36, 1.116), point(u, 2.388, 1.116), 0.02);
      rod(0xc0c6c3, point(u, 0.36, 0.295), point(u, 2.388, 0.295), 0.018);
      box(0x41494b, u, 1.327, 1.136, 0.062, 0.108, 0.042);
      rod(0xcd4336, point(u, 1.328, 1.15), point(u, 1.328, 1.164), 0.021);
    }
    if (front) {
      const u = x - 0.548;
      rod(green, point(u, 0.886, 1.115), point(u, 0.935, 0.857), 0.018);
      rod(green, point(u, 1.482, 1.115), point(u, 1.433, 0.857), 0.018);
      rod(green, point(u, 0.929, 0.857), point(u, 1.439, 0.857), 0.018);
    }
  }
  for (const d of [-1, 1]) {
    const z = d * 1.261;
    for (const x of [-4.58, -2.95, -1.25, 0.04, 1.49, 2.95, 4, 5.3]) box(black, x, 1.922, z, 0.079, 1.458, 0.032);
    for (const x of [-3.83, -2.18, 0.755, 2.22, 3.47]) box(0x567487, x, 2.439, z, 1.04, 0.106, 0.019);
    for (const x of [-5.98, 5.995]) box(green, x, 1.872, z, 0.121, 1.73, 0.028);
    for (const x of [-5.74, -3.86, -2.25, 0.42, 2.1, 3.78, 5.73]) box(0xffaf3f, x, 0.491, z, 0.111, 0.041, 0.031);
    box(black, -5.297, 1.873, z, 1.278, 1.633, 0.026);
    for (let i = 0; i < 12; i++) box(0x36434a, -5.319, 1.418 + i * 0.079, d * 1.275, 0.799, 0.033, 0.011);
    box(black, 5.69, 2.583, d * 1.375, 0.09, 0.08, 0.51);
    box(black, 5.68, 2.339, d * 1.56, 0.122, 0.456, 0.15);
    for (const x of [-3.02, 2.98]) {
      const disc = (r, shift, h, c, n) => rod(c, point(x, 0.476, d * shift), point(x, 0.476, d * (shift + h)), r, r, n);
      disc(0.48, 0.942, 0.337, 0x21242a, 16);
      disc(0.306, 1.275, 0.035, 0x9eaab0, 14);
      disc(0.131, 1.306, 0.035, 0x545d67, 10);
    }
    box(green, l - 0.024, 1.804, d * 1.218, 0.059, 1.781, 0.1);
    box(black, l - 0.021, 0.666, d * 0.985, 0.067, 0.248, 0.48);
    box(luminous, l - 0.018, 0.681, d * 0.998, 0.069, 0.083, 0.405);
    box(0xbc3324, -l + 0.013, 1.302, d * 1.125, 0.048, 0.51, 0.168);
    box(0xbc3324, -l + 0.015, 2.462, d * 1.12, 0.05, 0.145, 0.103);
  }
  box(blue, l - 0.023, 0.588, 0, 0.052, 0.54, 2.541);
  box(green, l - 0.022, 0.891, 0, 0.048, 0.097, 2.518);
  box(windowBlue, l - 0.021, 1.709, 0, 0.045, 1.55, 2.368);
  box(black, l - 0.021, 2.478, 0, 0.06, 0.401, 2.384);
  box(white, l - 0.02, 0.408, 0, 0.064, 0.125, 0.51);
  box(blue, -l + 0.02, 1.515, 0, 0.046, 2.416, 2.546);
  box(black, -l + 0.016, 2.174, 0, 0.048, 1.07, 2.261);
  box(windowBlue, -l + 0.012, 2.169, 0, 0.048, 0.807, 1.54);
  box(white, -l + 0.01, 0.496, 0, 0.038, 0.125, 0.51);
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
    displayText(destination230(bus));
    const open =
      smoothstep(bus.dwell, 0, 1.1) *
      (1 - smoothstep(bus.dwell, alight ? 24 : bus.stop === 0 ? 17 : 27, alight ? 26 : bus.stop === 0 ? 19 : 29));
    illuminate?.(near ? open : 0);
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
  const bus = line230(rig, person, world.terrain);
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
