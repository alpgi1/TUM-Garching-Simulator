// Run from the repository root with node tools/check/courses.mjs.
// Use the real Player and collisions. Stub the canvas painting, not the
// courtyard planters, parking or the U6 street furniture.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Group, PerspectiveCamera, Vector3 } from 'three';
import { loadWorld } from './world.mjs';
import { Player } from '../../src/player/index.js';
import { decodePack } from '../../src/data/pack.js';
import { galileo } from '../../src/autumn/galileo.js';
import { faculty } from '../../src/autumn/faculty.js';
import { station } from '../../src/autumn/station.js';
import { parkedCars } from '../../src/autumn/parked.js';
import { parkedBikes } from '../../src/autumn/parking.js';
import { planting } from '../../src/autumn/planting.js';
import { lectureVisit, nearLobby } from '../../src/autumn/lectureVisit.js';
import { transfers } from '../../src/autumn/transfer.js';
import { concourse } from '../../src/autumn/platformHall.js';
import { buildCourt } from '../../src/autumn/court.js';
import { createStations } from '../../src/world/stations.js';
import { courses, gridSpot } from '../../src/online/courses.js';
import { createRings } from '../../src/online/rings.js';

const { world, models, manifest, terrain } = loadWorld();
const scene = new Group(), camera = new PerspectiveCamera(65, 1.8, 0.2, 9000);
const load = f => decodePack(Uint8Array.from(gunzipSync(readFileSync('data/pack/' + f))).buffer);
galileo(scene, world, null, false);
faculty(scene, world, null, null);
station(scene, world, null, false);
concourse(scene, world, null, { seconds: 39600 }, false);
parkedBikes(scene, world, load(manifest.props), models);
const lots = JSON.parse(readFileSync('assets/autumn/parking-rows.json'));
parkedCars(scene, world, lots, { weekday: 4, seconds: 39600 });
planting(scene, world, JSON.parse(readFileSync('assets/autumn/planting.json')));

// The GPU forest is unavailable in Node. Use the maximum trunk size
// for every tree around the two tracks, with square rather than round bounds.
const trees = load(manifest.trees).arrays.xyz;
for (let i = 0; i < trees.length; i += 3) {
  const x = trees[i], y0 = trees[i + 1], z = trees[i + 2];
  if (x < 185 || x > 320 || z < -410 || z > -50) continue;
  world.addBox({ x, z, y0: y0 - 0.1, y1: y0 + 5, hx: 0.6, hz: 0.6, yaw: 0 });
}
const canvas = new Proxy({
  getImageData: () => ({ data: new Uint8Array(128 * 128 * 4) }),
  classList: { add() {}, remove() {} },
}, { get: (o, k) => o[k] ?? (() => canvas) });
globalThis.addEventListener = () => {};
globalThis.Path2D = class { constructor() { return canvas; } };
globalThis.document = { createElement: () => canvas, body: canvas };
const player = new Player({ dom: new EventTarget(), world, camera });
const app = { scene, player, world, camera };
const bike = player.bike;
buildCourt(scene, world, false);
createStations(terrain, { world, fits: (x, y, z, yaw) => bike.fits(x, y, z, yaw) });
player.lecture = lectureVisit(app);
player.station = transfers(player);

const rings = createRings(app);
const gate = scene.getObjectByName('Campus race • checkpoint');
const arrow = scene.getObjectByName('Campus race • direction');
assert.equal(rings.stage('none', 0), false);
assert.equal(arrow.visible, false);
assert.ok(player.lecture.enter());
player.lecture.sit();
assert.ok(player.lecture.inside && player.lecture.seated);
assert.ok(rings.stage('bike', 0));
assert.ok(!player.lecture.inside && !player.lecture.seated);
assert.equal(camera.layers.mask, 1);
assert.equal(player.state, 'ride');
player.station.arrive();
assert.ok(player.station.underground());
assert.ok(rings.stage('foot', 0));
assert.equal(player.station.underground(), false);
assert.equal(player.state, 'walk');
bike.on('crash', () => assert.fail('Crashed on the bike path'));

for (const kind of ['bike', 'foot']) {
  const { points, seconds, start } = courses[kind];
  const mounted = kind === 'bike';
  const times = [];
  for (let slot = 0; slot < 8; slot++) {
    const dt = 1 / [30, 60, 24][slot % 3];
    // Simulate arriving with an E press from another interaction.
    player.input.press('interact');
    assert.ok(rings.stage(kind, slot));
    const s = gridSpot(kind, slot);
    const pos = mounted ? bike.pos : player.body.pos;
    assert.ok(Math.hypot(pos.x - s.x, pos.z - s.z) < 0.01);
    assert.ok(Math.abs(pos.y - s.y) < 0.28);
    assert.ok(Math.abs(player.follow.yaw - start.yaw) < 1e-4);
    assert.ok(Math.abs((s.x - start.x) * Math.sin(s.yaw) - (s.z - start.z) * Math.cos(s.yaw)) < 1e-5);
    assert.ok(gate.visible && arrow.visible);
    let i = 0, time = 0;
    player.input.held.add('KeyW');
    player.input.held.add('ShiftLeft');
    while (i < points.length && time < seconds) {
      const t = points[i], p = player.body.pos;
      rings.show(kind, i);
      assert.ok(gate.visible && gate.position.distanceTo(t) < 0.19);
      if (arrow.visible) {
        const heading = new Vector3(0, 1, 0).applyQuaternion(arrow.quaternion);
        assert.ok(heading.dot(new Vector3(t.x - p.x, 0, t.z - p.z).normalize()) > 0.999);
      }
      if (!mounted) player.follow.yaw = Math.atan2(t.x - p.x, p.z - t.z);
      player.update(dt);
      assert.equal(player.state, mounted ? 'ride' : 'walk');
      time += dt;
      if (Math.hypot(p.x - t.x, p.z - t.z) <= t.r && Math.abs(p.y - t.y) < 0.8) i++;
    }
    player.input.held.clear();
    assert.equal(i, points.length, 'Blocked at gate ' + i + ', lane ' + slot + ' of ' + kind);
    if (!mounted) assert.ok(nearLobby(player.body.pos));
    times.push(time);
    rings.clear();
    assert.ok(!gate.visible && !arrow.visible);
  }
  console.log(kind, '8 lanes • all checkpoints •', Math.min(...times).toFixed(2), 'to', Math.max(...times).toFixed(2), 'seconds');
}
