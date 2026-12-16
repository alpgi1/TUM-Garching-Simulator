// Physical traversal and framing through the game's camera without a renderer.
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { Body } from '../../src/player/body.js';
import { FollowCamera } from '../../src/player/camera.js';
import { NF } from '../../src/world/magistrale.js';
import { buildMagistrale } from '../../src/autumn/magistrale.js';
import { fieldStart, fieldSubjects, checkFrame, approach, eyeHeight } from '../../src/autumn/fieldStudy.js';
import { loadWorld } from './world.mjs';

const { world } = loadWorld();
const scene = new T.Group();
const body = new Body(world);
const camera = new T.PerspectiveCamera(62, 16 / 9, 0.1, 200);
const follow = new FollowCamera(camera, world);
const notes = fieldSubjects();
function aim(subject) {
  const { spot, focus } = subject;
  camera.position.copy(spot);
  camera.position.y += eyeHeight;
  const d = focus.clone().sub(camera.position);
  const yaw = Math.atan2(d.x, -d.z);
  const pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
  camera.rotation.set(pitch, -yaw, 0, 'YXZ');
  return [yaw, pitch];
}

for (const detailed of [false, true]) {
  if (detailed) buildMagistrale(scene, world);
  for (const subject of fieldSubjects(detailed)) {
    const { spot, name } = subject;
    for (const aspect of [0.46, 1, 1.77, 2.4]) {
      camera.aspect = aspect;
      camera.fov = 62;
      camera.updateProjectionMatrix();
      const [yaw, pitch] = aim(subject);
      const frame = (pos = spot, geometry = world) => checkFrame(camera, pos, subject, geometry);
      assert.equal(frame().score, 100, name);
      assert.equal(frame(fieldStart).reason, 'walk');
      assert.equal(frame(spot.clone().setY(11.1)).reason, 'walk');
      assert.equal(frame(spot, { raycast: () => ({ distance: 0.8 }) }).reason, 'blocked');
      camera.rotation.y -= 0.045;
      assert.ok(frame().ready && frame().score < 100);
      camera.rotation.y -= Math.PI;
      assert.equal(frame().reason, 'aim');
      camera.rotation.set(pitch + 0.5, -yaw, 0, 'YXZ');
      assert.equal(frame().reason, 'aim');
      for (const [fov, reason] of [[20, 'back'], [115, 'closer']]) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
        aim(subject);
        assert.equal(frame().reason, reason);
      }
    }
  }
}
camera.aspect = 16 / 9;
camera.fov = 62;
camera.updateProjectionMatrix();

// A student may stop the instant the marker disappears, or go all the way
// to its centre. Both routes should lead to a usable shot around the desks.
for (const run of [false, true]) {
  body.place(fieldStart.x, fieldStart.y, fieldStart.z, 0);
  for (const [i, subject] of notes.entries()) {
    let left = 2400;
    while (left-- > 0) {
      const target = approach(body.pos, i, subject);
      const dx = target.x - body.pos.x,
        dz = target.z - body.pos.z,
        distance = Math.hypot(dx, dz);
      if (target === subject.spot && distance < (run ? 0.12 : subject.radius)) break;
      body.update(1 / 60, { x: dx / distance, z: dz / distance, run, jump: false });
      assert.ok(Math.abs(body.pos.y - fieldStart.y) < 0.1);
    }
    assert.ok(left > 0, 'Blocked at ' + NF.l(body.pos.x, body.pos.z));
    const eye = body.pos.clone();
    eye.y += eyeHeight;
    const direction = subject.focus.clone().sub(eye);
    const yaw = Math.atan2(direction.x, -direction.z);
    const pitch = Math.atan2(direction.y, Math.hypot(direction.x, direction.z));
    follow.snap(body, yaw, pitch);
    camera.position.copy(eye);
    const grade = checkFrame(camera, body.pos, subject, world);
    assert.ok(grade.ready, subject.name + ' ' + grade.reason);
    assert.ok(grade.score >= 80 && (run || grade.score < 100));
    console.log(run ? 'Centre' : 'Edge', subject.name, grade.score);
  }
}
