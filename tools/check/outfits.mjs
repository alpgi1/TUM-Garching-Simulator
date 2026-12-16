import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as T from 'three/webgpu';
import { decodePack } from '../../src/data/pack.js';
import { collection, outfit, palette, preset, readOutfit, saveOutfit } from '../../src/autumn/outfits.js';
import { student, refit } from '../../src/autumn/students.js';

const pack = decodePack(Uint8Array.from(gunzipSync(readFileSync('assets/character/student.bin.gz'))).buffer);
const { avatar, bag } = student(pack, 0);
const { mesh } = avatar;
const original = mesh.geometry.attributes.color.array.slice();
assert.deepEqual(palette(outfit()), avatar.palette);
assert.deepEqual(outfit({ jacket: -1, head: 3.1, gear: 6, jeans: '1', coat: 999 }), outfit());
const previous = outfit({ skin: 6, hair: 5 });
const { skeleton } = mesh;
let count = 0;
for (const set of collection) {
  const style = preset(set, previous);
  assert.equal(style.skin, 6);
  assert.equal(style.hair, 5);
  avatar.group.traverse(o => {
    if (o.isMesh) {
      o.layers.enable(1);
      o.geometry.addEventListener('dispose', () => count++);
    }
  });
  refit(avatar, pack, style);
  assert.equal(avatar.mesh.skeleton, skeleton);
  assert.equal(avatar.group.getObjectByName('Canvas daypack'), bag);
  assert.deepEqual(avatar.palette, palette(style));
  avatar.group.traverse(o => {
    if (!o.isMesh) return;
    assert.ok(o.layers.isEnabled(1));
    assert.ok(o.geometry.attributes.color.array.every(Number.isFinite));
  });
  const hat = avatar.group.getObjectByName('Hair and hats');
  for (const x of [-0.043, 0.043]) {
    const ray = new T.Raycaster(new T.Vector3(x, 0.109, 0.4), new T.Vector3(0, 0, -1), 0, 0.29);
    // The small catchlight is part of the face at z = 114 mm.
    for (const hit of ray.intersectObject(hat)) {
      const tint = new T.Color().fromBufferAttribute(hat.geometry.attributes.color, hit.face.a);
      assert.equal(tint.getHex(), 0xfde5be, set[0] + ' covers pupils');
    }
  }
}
assert.equal(count, 4 * collection.length);
refit(avatar, pack, outfit());
assert.deepEqual(mesh.geometry.attributes.color.array, original);
let value = '{';
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: () => value,
    setItem: (_, s) => {
      value = s;
    },
  },
});
assert.deepEqual(readOutfit(), outfit());
assert.ok(saveOutfit(previous));
assert.deepEqual(readOutfit(), previous);
Object.defineProperty(globalThis, 'localStorage', {
  get: () => {
    throw new Error('unavailable');
  },
});
assert.equal(saveOutfit(previous), false);
assert.deepEqual(readOutfit(), outfit());
console.log('Outfits, bone layers, pupil clearance, disposal and local recovery passed');
