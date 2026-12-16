import { NF, FLOOR as F, N_BACK as Z } from '../../src/world/magistrale.js';
import { RECHNER } from '../../src/world/rechner.js';
import { rechnerDoors, doorPrints } from '../../src/autumn/rechnerDoors.js';
import { loadWorld } from './world.mjs';
import { Body } from '../../src/player/body.js';
import { FollowCamera } from '../../src/player/camera.js';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
// node tools/check/rechnerDoors.mjs [--walk]
// Add --walk to exercise all 72 crossing paths in the baked campus as well.
const walk = process.argv.includes('--walk');
const world = walk ? loadWorld().world : { addBox() {} };

const parent = new T.Group();
const signs = [];
const { update, group } = rechnerDoors(parent, world, {
  panels(items) {
    signs.push(...items);
    return new T.Group();
  },
});
assert.equal(signs.filter(s => s.key === 'room5011').length, 2);
assert.equal(signs.filter(s => s.key === 'rechName').length, 2);
assert.ok(
  signs.every(s =>
    doorPrints
      .map(([k]) => k)
      .concat('room5011')
      .includes(s.key),
  ),
);
const me = walk ? new Body(world) : { pos: new T.Vector3() };
const player = { body: me, free: false };
const cam = new T.PerspectiveCamera(62, 1.6, 0.2, 1000);
const follow = walk && new FollowCamera(cam, world);
const locate = (u, v, y = F + 1) => {
  const [x, z] = NF.w(u, v);
  return new T.Vector3(x, y, z);
};
const hit = (u, y, v0, v1) => {
  const a = locate(u, v0, F + y),
    b = locate(u, v1, F + y),
    d = b.sub(a);
  return new T.Raycaster(a, d.clone().normalize(), 0, d.length()).intersectObject(group, true).length;
};
for (const { u, height } of RECHNER.doors) {
  const door = group.children.find(o => o.position.x === u);
  const left = door.children[0],
    right = door.children[1];
  function turn() {
    assert.equal(Math.abs(left.rotation.y), Math.abs(right.rotation.y));
    return left.rotation.y;
  }
  cam.position.copy(locate(u, Z + 6));
  me.pos.copy(locate(u, Z + 5, F));
  update(cam, 1, player);
  parent.updateMatrixWorld(true);
  assert.equal(turn(), 0);
  for (const dx of [-0.98, -0.19, 0, 0.52, 0.945])
    for (let y of [0.042, 1, 1.84, height - 0.01]) assert.ok(hit(u + dx, y, Z + 1, Z - 1), [u + dx, y, Z]);
  cam.position.copy(locate(u, Z + 0.4));
  update(cam, 2, player);
  assert.equal(turn(), 0);
  cam.position.copy(locate(u, Z - 0.4));
  update(cam, 2, player);
  assert.equal(turn(), 0);
  update(cam, 2);
  assert.equal(turn(), 0);
  me.pos.copy(locate(u, Z, F));
  player.free = true;
  update(cam, 2, player);
  assert.equal(turn(), 0);
  player.free = false;
  update(cam, 0.016, player);
  parent.updateMatrixWorld(true);
  assert.equal(turn(), Math.PI / 2);
  for (const dx of [-0.79, -0.19, 0, 0.52, 0.79])
    for (let y of [0.042, 1, 1.84, height - 0.01]) assert.equal(hit(u + dx, y, Z + 1, Z - 1), 0, [u + dx, y, Z]);
  for (let dir of [-1, 1]) {
    me.pos.copy(locate(u, Z + dir * 4.05, F));
    cam.position.copy(locate(u, Z - dir * 2));
    update(cam, 2, player);
    assert.equal(turn(), Math.PI / 2);
    cam.position.copy(locate(u, Z + dir * 0.24));
    update(cam, 2, player);
    assert.equal(turn(), Math.PI / 2);
    cam.position.copy(locate(u, Z + dir * 1.35));
    update(cam, 2, player);
    assert.equal(turn(), 0);
    me.pos.copy(locate(u, Z, F));
    update(cam, 0.016, player);
    assert.equal(turn(), Math.PI / 2);
  }
  if (!walk) continue;
  let passes = 0;
  for (const dir of [-1, 1])
    for (const fps of [30, 60, 120])
      for (const run of [false, true])
        for (const width of [-0.33, 0, 0.33]) {
          const a = locate(u + width, Z + dir * 3.78, F);
          const yaw = (NF.deg * Math.PI) / 180 + (dir === 1 ? 0 : Math.PI);
          me.place(a.x, F, a.z, yaw);
          follow.snap(me, yaw, -0.03);
          update(cam, 1, player);
          for (let i = 0; i < 7 * fps; i++) {
            me.update(1 / fps, { x: Math.sin(yaw), z: -Math.cos(yaw), run, jump: false });
            follow.update(1 / fps, me, { x: 0, y: 0 }, 0);
            update(cam, 1 / fps, player);
            const [, z] = NF.l(me.pos.x, me.pos.z);
            const [, cz] = NF.l(cam.position.x, cam.position.z);
            assert.ok(Math.abs(me.pos.y - F) < 0.01, 'height');
            if (Math.abs(z - Z) < 0.65) assert.equal(turn(), Math.PI / 2);
            if ((z - Z) * (cz - Z) < 0 && Math.abs(z - Z) > 2.35) assert.equal(turn(), Math.PI / 2);
            if ((z - Z) * dir < -3) {
              passes++;
              break;
            }
          }
        }
  console.log('Walks', u, passes);
  assert.equal(passes, 36);
}
console.log('Door swing, clearance, delayed camera and labels passed');
