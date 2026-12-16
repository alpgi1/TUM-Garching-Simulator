import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { lights } from 'three/tsl';
import { updateWallDissolve, dissolveWall } from '../../src/look/wallDissolve.js';

const camera = new T.PerspectiveCamera();
camera.position.set(1, 1.02, 4);
const player = { body: { shown: new T.Vector3(1, 0, 0) }, avatar: { group: { visible: true } } };
const ray = updateWallDissolve(player, camera);
assert.deepEqual(ray.toArray(), [0, 0, -4, 1 / 16]);
const axis = new T.Vector3().copy(ray);
for (const [z, t] of [
  [4, 0],
  [2, 0.5],
  [0, 1],
  [-1, 1.25],
])
  assert.equal(Math.abs(axis.dot(new T.Vector3(1, 1.02, z).sub(camera.position)) * ray.w), t);
for (const alternative of [{ free: true }, { slide: { active: true } }, { avatar: null }, { avatar: { group: { visible: false } } }]) {
  assert.equal(updateWallDissolve({ ...player, ...alternative }, camera).lengthSq(), 0);
}
camera.position.z = 0.2;
assert.equal(updateWallDissolve(player, camera).lengthSq(), 0);
camera.position.z = 4;
updateWallDissolve(player, camera);

const glass = new T.MeshPhysicalNodeMaterial({ transparent: true });
assert.equal(dissolveWall(glass).maskNode, null);
const wall = dissolveWall(new T.MeshStandardNodeMaterial());
assert.equal(wall.transparent, false);
assert.equal(wall.depthWrite, true);
assert.equal(wall.maskShadowNode.value, true);
const cutout = new T.MeshStandardNodeMaterial();
cutout.maskNode = wall.maskNode;
assert.equal(dissolveWall(cutout).maskShadowNode, wall.maskNode);
const scene = new T.Scene();
const mesh = new T.Mesh(new T.BoxGeometry(), wall);
for (const forceWebGL of [true, false]) {
  const renderer = new T.WebGPURenderer({ canvas: { width: 720, height: 450 }, forceWebGL });
  renderer._bindings = undefined;
  renderer.hasFeature = () => false;
  renderer.hasCompatibility = () => true;
  const b = renderer.backend.createNodeBuilder(mesh, renderer);
  b.camera = camera;
  b.scene = scene;
  b.lightsNode = lights([new T.DirectionalLight()]);
  b.build();
  assert.match(b.fragmentShader, /discard/);
  assert.match(b.fragmentShader, /52\.9829/);
}
console.log('Wall projection, camera exclusions, depth, glass, opaque shadow, GLSL and WGSL passed');
