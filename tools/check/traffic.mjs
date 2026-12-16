import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { GROUND } from '../../src/look/palette.js';
import { streetFlow, publicRoads, acceleration, busTimes } from '../../src/autumn/trafficFlow.js';
import { roadTraffic, line230, destination230 } from '../../src/autumn/traffic.js';
import { loadWorld } from './world.mjs';
import { extras } from '../../src/autumn/extras.js';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { decodePack } from '../../src/data/pack.js';

const clock = { seconds: 39600, weekday: 4 },
  roads = publicRoads(),
  dt = 0.05;
assert.equal(busTimes(4).arrivals.length, 51);
assert.equal(busTimes(0).departures.length, 45);
assert.equal(busTimes(6).arrivals[0], (6 * 60 + 43) * 60);
assert.ok(acceleration(8, 10, 5, 0) < 0);
assert.ok(acceleration(8, 10, 50, 10) > 0);
const { world } = loadWorld();
const sample = new T.Vector3();
for (const lane of [roads.main, roads.reverse, roads.branch]) {
  let n = 0,
    asphalt = 0;
  for (let s = 0; s < lane.length; s += 0.5) {
    const { x, z } = lane.pose(s, 1.55, {}),
      y = world.terrain.surfaceAt(x, z);
    const name = GROUND[world.classAt(x, z)][0];
    n++;
    asphalt += Number(name === 'asphalt');
    const moved = world.pushOut(sample.set(x, y, z), 0.95, y + 0.18, y + 1.86);
    assert.ok(moved < 0.001, 'Obstructed lane at ' + x + ', ' + z);
  }
  console.log(n, 'lane samples', asphalt, 'asphalt');
  assert.ok(asphalt / n > 0.98);
}

// Signed clearance of oriented vehicle rectangles on both axes of both cars.
function separation(a, b) {
  const x = a.x - b.x,
    z = a.z - b.z;
  if (Math.abs(x) > 14 || Math.abs(z) > 14) return Infinity;
  const dot = Math.abs(a.dx * b.dx + a.dz * b.dz),
    cross = Math.abs(a.dx * b.dz - a.dz * b.dx);
  return Math.max(
    Math.abs(x * a.dx + z * a.dz) - (a.length + b.length * dot + b.width * cross) * 0.5,
    Math.abs(x * a.dz - z * a.dx) - (a.width + b.width * dot + b.length * cross) * 0.5,
    Math.abs(x * b.dx + z * b.dz) - (b.length + a.length * dot + a.width * cross) * 0.5,
    Math.abs(x * b.dz - z * b.dx) - (b.width + a.width * dot + a.length * cross) * 0.5,
  );
}
const f = streetFlow(clock),
  stops = new Map(),
  signs = [];
assert.ok(f.cars.length >= 11 && f.cars.length <= 26);
let closest = Infinity,
  yields = 0,
  restarts = 0;
for (let frame = 0; frame < (21 * 60) / dt; frame++) {
  f.advance(dt);
  if (f.bus.active) {
    const sign = destination230(f.bus);
    if (signs.at(-1) !== sign) signs.push(sign);
  }
  if (f.bus.dwell > 0) stops.set(f.bus.stop, f.bus.dwell);
  for (let i = 0; i < f.cars.length; i++) {
    const v = f.cars[i];
    if (v.active === false) continue;
    assert.ok(v.speed >= 0 && v.speed < 14);
    if (v.route === roads.main && Math.abs(v.s - roads.main.junction) < 32 && v.blocked) yields++;
    if (!v.bus && v.s < 0.3) restarts++;
    for (let j = 0; j < i; j++) {
      const w = f.cars[j];
      if (w.active !== false) closest = Math.min(closest, separation(v, w));
    }
  }
}
console.log('21 minutes, separation', closest, 'm, yield frames', yields, 'restarts', restarts, 'stops', stops);
assert.ok(closest > 0.1 && yields > 0 && restarts > 0);
assert.ok(stops.get(0) > 19.8 && stops.get(1) > 27 && stops.get(2) > 29.8);

// Only services taking passengers advertise a destination. An inbound
// vehicle keeps its GTFS headsign until the alighting doors close.
const incoming = ['230', 'Garching,', 'Forschungszentrum (U)'],
  empty = ['', 'MVV-Betriebsfahrt'],
  leaving = ['230', 'Haar (S)', 'über Ismaning'];
assert.deepEqual(signs, [incoming, empty, leaving, incoming]);
const endOfService = streetFlow({ seconds: 217, weekday: 4 }).bus;
assert.equal(endOfService.stop, 3);
assert.equal(endOfService.run.depart, null);
assert.deepEqual(destination230(endOfService), empty);

// A car can wrap to the west entry just as the last inbound trip starts.
const midnight = streetFlow({ seconds: 0, weekday: 4 });
for (let i = 0; i < 60 / dt; i++) {
  midnight.advance(dt);
  if (midnight.bus.active) for (const v of midnight.cars) if (!v.bus) assert.ok(separation(v, midnight.bus) > 0.1);
}
assert.ok(midnight.bus.active);

// Player, walker and cyclist enter the MW zebra separately. Traffic recovers.
for (let id = 0; id < 3; id++) {
  const isolated = streetFlow(clock);
  const v = isolated.cars[0],
    s = v.route.nearest([240.31, -268.6]).s;
  isolated.cars.splice(1);
  v.s = s - 29;
  v.speed = 10;
  v.route.pose(v.s, 1.55, v);
  const p = v.route.pose(s, 1.55, { pace: 0 });
  p.dx = 0;
  p.dz = 0;
  for (let k = 0; k < 200; k++) isolated.advance(dt, id === 0 ? p : null, id === 1 ? [p] : [], id === 2 ? [p] : []);
  assert.ok(v.speed < 0.1 && v.s + v.length / 2 < s - 1 && v.s > s - 10);
  for (let k = 0; k < 140; k++) isolated.advance(dt);
  assert.ok(v.s > s + 5);
}

// Inspect the outermost painted surface, including the continuous offside belt
// behind the doorways. MVV 2026 Anlage A 05 specifies these two sRGB colours.
const shell = line230(new T.Group()).root.getObjectByName('230 • coachwork');
function paint(origin, direction) {
  const ray = new T.Raycaster(new T.Vector3(...origin), new T.Vector3(...direction));
  const [hit] = ray.intersectObject(shell);
  return new T.Color().fromBufferAttribute(shell.geometry.attributes.color, hit.face.a).getHex();
}
for (const d of [-1, 1]) {
  const inward = [0, 0, -d];
  assert.equal(paint([1, 0.6, d * 2], inward), 0x003057);
  assert.equal(paint([1, 0.93, d * 2], inward), 0xc4d600);
  assert.equal(paint([1, 2.77, d * 2], inward), 0xc4d600);
}
assert.equal(paint([4.65, 0.93, -2], [0, 0, 1]), 0xc4d600);
assert.equal(paint([-7, 1.16, 0], [1, 0, 0]), 0x003057);
assert.equal(paint([7, 0.89, 0], [-1, 0, 0]), 0xc4d600);

// Full front entrance and a 60 mm contrast strip at the second door.
const floor = (x, z) => paint([x, 1, z], [0, -1, 0]);
assert.equal(floor(4.65, 0.6), 0xc4d600);
assert.equal(floor(-0.6, 1.21), 0xc4d600);
assert.equal(floor(-0.6, 1.2), 0x525457);
for (const x of [4.65, -0.6]) {
  const centre = new T.Raycaster(new T.Vector3(x, 1.33, 2), new T.Vector3(0, 0, -1));
  assert.ok(centre.intersectObject(shell)[0].distance > 1.4);
}

const scene = new T.Group(),
  camera = { position: new T.Vector3(225, 6, -144) },
  player = { body: { pos: new T.Vector3(225, 6, -160) } };
const pack = decodePack(Uint8Array.from(gunzipSync(readFileSync('assets/character/student.bin.gz'))).buffer);
const rig = roadTraffic(scene, world, player, [], [], { ...clock, seconds: 40595 }, extras(pack));
rig.update(0.05, camera);
assert.ok(rig.bus.root.visible);
assert.ok(rig.bus.root.children.some(v => v.name === '230 • sliding doors' && v.position.x > 0.6));
assert.ok(rig.bus.root.children.some(v => v.visible && v.material.userData.seatedOrStanding));
rig.rig.updateMatrixWorld(true);
rig.rig.traverse(o => assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
const lamps = rig.bus.root.getObjectByName('230 • entrance lighting');
assert.ok(lamps.visible && lamps.material.opacity > 0);
const vertex = lamps.geometry.attributes.position;
for (let i = 0; i < vertex.count; i++) {
  const corner = new T.Vector3().fromBufferAttribute(vertex, i).applyMatrix4(lamps.matrixWorld);
  const height = corner.y - world.terrain.surfaceAt(corner.x, corner.z);
  assert.ok(height > 0.01 && height < 0.03, 'Entrance lights should follow the sloping kerb');
}
const version = vertex.version;
rig.update(0.05, camera);
assert.equal(vertex.version, version);
rig.bus.animate({ stop: 3, dwell: 0 }, true);
assert.equal(lamps.visible, false);
camera.position.set(-3000, 10, 2000);
rig.update(0.05, camera);
assert.equal(rig.rig.visible, false);
console.log('Traffic, junction, crossing, bus stop, destination display, entrance, passenger and culling checks passed');
