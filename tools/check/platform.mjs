// Routes, transitions, train timing and stair access on all three levels.
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { loadWorld } from './world.mjs';
import { Body } from '../../src/player/body.js';
import { wrongSpot } from '../../src/player/safe.js';
import { stationFrame, trainAt, gates, passage, destination, below, floorY } from '../../src/world/platform.js';
import { concourse } from '../../src/autumn/platformHall.js';
import { station } from '../../src/autumn/station.js';

const { world } = loadWorld(),
  scene = new T.Group();
station(scene, world, null, false);
const update = concourse(scene, world, null, { seconds: 11 * 3600 }, false);
const person = new Body(world),
  p = person.pos;
let distance = 0;
for (const gate of gates) {
  for (const underground of [true, false]) {
    const spot = destination(gate, underground);
    person.place(spot.x, spot.y, spot.z, spot.yaw);
    for (let j = 0; j < 35; j++) person.update(1 / 60, { x: 0, z: 0 });
    assert.equal(passage(p)?.id, gate.id);
    assert.equal(below(p.x, p.y, p.z), underground);
    assert.equal(wrongSpot(world, person), null);
    assert.ok(p.distanceTo(spot) < 0.05, JSON.stringify({ spot, p }));
    update(0, { position: p });
    assert.equal(scene.getObjectByName('U6 • platform').visible, underground);
    console.log(gate.id, underground ? 'platform' : 'landing', p.toArray());
  }
}
for (const d of [-1, 1]) {
  const [x, z] = stationFrame.w(d * 1.78, 9);
  person.place(x, floorY, z, 0);
  for (const end of [129, 9]) {
    const [a, b] = stationFrame.w(d * 1.78, end);
    let done = false;
    for (let j = 0; j < 4000; j++) {
      const dist = Math.hypot(a - p.x, b - p.z);
      if (dist < 0.15) {
        done = true;
        break;
      }
      const prev = p.clone();
      person.update(1 / 60, { x: (a - p.x) / dist, z: (b - p.z) / dist, run: true, jump: j === 120 });
      distance += Math.hypot(p.x - prev.x, p.z - prev.z);
      assert.ok(p.y >= floorY - 0.02 && p.y < 0.2);
      assert.equal(wrongSpot(world, person), null);
    }
    assert.ok(done, 'stuck at ' + stationFrame.l(p.x, p.z));
  }
  const [ax, az] = stationFrame.w(d * 8, 9);
  for (let j = 0; j < 90; j++) person.update(1 / 60, { x: (ax - x) / 6.22, z: (az - z) / 6.22, run: true, jump: j === 30 });
  assert.ok(Math.abs(stationFrame.l(p.x, p.z)[0]) < 3.6);
}
const hour = 11 * 3600;
assert.equal(trainAt(hour), null);
assert.equal(trainAt(2 * 3600 + 120), null);
assert.ok(trainAt(hour + 30).z > trainAt(hour + 41).z);
assert.equal(trainAt(hour + 42).doors, 0);
assert.equal(trainAt(hour + 50).doors, 1);
assert.equal(trainAt(hour + 300).doors, 0);
assert.ok(trainAt(hour + 306).z > trainAt(hour + 300).z);
for (const dt of [25, 25, 270, 10, 320]) {
  update(dt, { position: p });
  scene.updateMatrixWorld(true);
  const train = scene.getObjectByName('U6 • six cars');
  assert.ok(train.matrixWorld.elements.every(Number.isFinite));
}
console.log('Walked', distance.toFixed(1), 'metres, both platform sides, six landing spots and the terminal timetable passed');
