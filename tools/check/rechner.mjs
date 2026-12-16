// Actual MI floor, populated fittings and dynamic doors, including the
// unobstructed walk between the two new destinations on opposite walls.
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { loadWorld } from './world.mjs';
import { decodePack } from '../../src/data/pack.js';
import { Body } from '../../src/player/body.js';
import { NF, SF, FLOOR as F } from '../../src/world/magistrale.js';
import { inRechner, RECHNER } from '../../src/world/rechner.js';
import { buildMagistrale } from '../../src/autumn/magistrale.js';
import { computerPlace } from '../../src/autumn/rechnerDesks.js';
import { extras } from '../../src/autumn/extras.js';

const { world } = loadWorld();
const pack = decodePack(Uint8Array.from(gunzipSync(readFileSync('assets/character/student.bin.gz'))).buffer);
const spawn = extras(pack),
  scene = new T.Group();
let occupied = 0;
const update = buildMagistrale(scene, world, undefined, null, (kit, ...args) => {
  if (args[0] <= 6) occupied++;
  spawn(kit, ...args);
});
const lab = scene.getObjectByName('MI • Rechnerhalle');
assert.ok(lab && occupied === 15);
const body = new Body(world);
const player = { body, free: false };
const cam = new T.PerspectiveCamera();
const set = (u, v) => {
  const [x, z] = NF.w(u, v);
  body.place(x, F, z, 0);
  cam.position.set(x, F + 1.6, z);
  update(cam, 1, player);
};
set(31.82, -8);
assert.ok(!lab.visible && !inRechner(body.pos));
set(31.82, -11);
assert.ok(lab.visible && !inRechner(body.pos));
set(31.82, -15);
assert.ok(lab.visible && inRechner(body.pos));
set(31.82, -8);
assert.ok(!lab.visible);
const nearCafe = (u, v) => NF.l(...SF.w(u, v));
let metres = 0;
function walk(path) {
  set(...path[0]);
  for (const [u, v] of path.slice(1)) {
    const [x, z] = NF.w(u, v);
    for (let i = 0; ; i++) {
      const p = body.pos,
        dx = x - p.x,
        dz = z - p.z,
        d = Math.hypot(dx, dz);
      if (d < 0.09) break;
      assert.ok(i < 500, 'Blocked at ' + NF.l(p.x, p.z) + ' heading to ' + [u, v]);
      const prev = p.clone();
      body.update(1 / 60, { x: dx / d, z: dz / d, run: true, jump: false });
      metres += prev.distanceTo(p);
      assert.ok(Math.abs(p.y - F) < 0.055 && !world.indoors(p.x, p.y + 1, p.z));
      assert.ok(world.headroom(p.x, p.y + 0.03, p.z, 2) > 1.94);
    }
  }
}
const seat = [computerPlace.standU, computerPlace.v];
const aisle = [seat[0], -15.15];
const front = [31.82, -15.15];
const cafe = [
  [36, -1.7],
  [31.68, 4.21],
].map(p => nearCafe(...p));
walk([...cafe, [31.82, -9], front, aisle, seat]);
assert.ok(inRechner(body.pos));
walk([seat, aisle, front, [31.82, -9], cafe[1], nearCafe(31.68, 1), nearCafe(24.62, 1), nearCafe(24.62, 5.25)]);
assert.ok(!inRechner(body.pos));
for (const { u } of RECHNER.doors) {
  walk([[u, -9], [u, -15.15], aisle, seat]);
  walk([seat, aisle, [u, -15.15], [u, -9]]);
}
for (const u of [20.85, 26.1, 31.2, 35.84]) {
  walk([
    [u, -15.15],
    [u, -28.5],
    [u, -15.15],
  ]);
}
walk([
  [20.85, -28.5],
  [35.84, -28.5],
  [20.85, -28.5],
]);
console.log(Math.round(metres), 'm walked, coffee bar, wing 8, both lab doors, six aisles and laptop passed');
