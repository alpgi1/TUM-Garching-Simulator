import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { warehouse } from '../../src/autumn/warehouse.js';
import { propKinds } from '../../src/world/props.js';

const facade = {
  color: new T.DataArrayTexture(),
  normal: new T.DataArrayTexture(),
  index: key => (key === 'timber' ? 0 : 1),
  meta: { layers: [{ mean: [0.5, 0.5, 0.5] }, { mean: [0.5, 0.5, 0.5] }] },
};
const scene = new T.Scene();
const camera = new T.PerspectiveCamera(62, 16 / 9, 0.2, 9000);
const player = {
  fly(x, y, z, yaw, pitch) {
    camera.position.set(x, y, z);
    camera.rotation.set(pitch, -yaw, 0, 'YXZ');
    camera.updateMatrixWorld();
  },
};
for (const lod of ['near', 'far']) {
  const room = warehouse({ scene, camera, player }, new URLSearchParams({ warehouse: '', lod }), facade);
  assert.equal(room.items.length, 20);
  assert.equal(room.show(), 'all');
  const centres = new Set();
  for (const name of propKinds) {
    const mesh = room.stage.getObjectByName('props-' + name + '-' + lod);
    assert.ok(mesh.visible);
    assert.equal(mesh.geometry.instanceCount, 1);
    const [x, y, z] = mesh.geometry.attributes.iP.array;
    centres.add([x, z].join(','));
    for (const h of [0, name === 'lamp' ? 4.3 : 1.2]) {
      const p = new T.Vector3(x, y + h, z).project(camera);
      assert.ok(Math.max(Math.abs(p.x), Math.abs(p.y)) < 1, name);
    }
  }
  assert.equal(centres.size, propKinds.length);
  for (const name of ['props-doors', 'props-canopies', 'props-hedges', 'props-walls', 'Rental bicycle', 'Food machine']) {
    assert.ok(room.stage.getObjectByName(name)?.visible, name);
  }
  room.stage.updateMatrixWorld(true);
  const frustum = new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  );
  const bike = room.stage.getObjectByName('Rental bicycle');
  assert.ok(frustum.intersectsObject(bike), 'The parked bicycle must survive frustum culling on the platform.');
  assert.ok(bike.geometry.boundingSphere.center.y > 90);
  for (const name of room.items) {
    assert.equal(room.show(name), name);
    assert.ok(camera.position.toArray().every(Number.isFinite));
  }
  assert.equal(room.show('__proto__'), 'all');
  room.stage.removeFromParent();
}
console.log('Warehouse grid, prop pack, fixed near and far detail, and all 20 camera positions passed');
