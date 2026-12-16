// Distinguish an opaque back from a deliberate opening on the actual pack,
// and exercise the follow camera's finite near plane without a GPU.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three/webgpu';
import { lights } from 'three/tsl';
import { MeshBVH } from 'three-mesh-bvh';
import { pack } from '../web/split.mjs';
import { KIT, KIT_INDEX } from '../../src/look/kitmaterials.js';
import { NF, SF } from '../../src/world/magistrale.js';
import { W } from '../../src/world/mensa.js';
import { FollowCamera } from '../../src/player/camera.js';
import { CollisionWorld } from '../../src/player/collision.js';
globalThis.location = { search: '?look=autumn' };
const { buildModels } = await import('../../src/world/models.js');
const manifest = JSON.parse(readFileSync('data/pack/manifest.json'));
const source = pack(manifest.models);
const original = new T.MeshStandardNodeMaterial();
const { group, solids, materials } = buildModels(source, null, null, null, { mat: original });
group.updateMatrixWorld(true);
const drawings = [],
  linings = [];
let triangles = 0,
  bytes = 0;

function visual(mesh, side) {
  // Use world metres even when a chunk has a 1/256 m vertex grid. MeshBVH
  // sorts the index in place, so give the test its own copy.
  const g = new T.BufferGeometry(),
    src = mesh.geometry;
  const pos = src.attributes.position.array;
  const v = new T.Vector3(),
    out = new Float32Array(pos.length);
  for (let i = 0; i < pos.length; i += 3) v.fromArray(pos, i).applyMatrix4(mesh.matrixWorld).toArray(out, i);
  g.setAttribute('position', new T.BufferAttribute(out, 3));
  g.setIndex(src.index.clone());
  return { side, kit: src.attributes.aKit, bvh: new MeshBVH(g), name: mesh.name };
}

for (const { id, solid } of source.meta.models) {
  const body = group.getObjectByName('model_' + id);
  if (solid) {
    const blocking = solids.find(o => o.name === body.name);
    assert.deepEqual(blocking.geometry.index.array, source.arrays[id + '.idx'].subarray(0, solid));
  }
  const lining = body.getObjectByName(body.name + '_lining');
  if (!lining) continue;
  const { geometry: g, material: m } = lining;
  assert.equal(g.attributes.position, body.geometry.attributes.position);
  assert.equal(g.attributes.normal, body.geometry.attributes.normal);
  assert.equal(g.attributes.aKit, body.geometry.attributes.aKit);
  assert.equal(m, materials.lining);
  assert.equal(m.side, T.BackSide);
  assert.equal(lining.castShadow, false);
  assert.equal(m.polygonOffset, true);
  assert.ok(lining.matrixWorld.equals(body.matrixWorld));
  // Backing triangles must be an ordered subset of the original drawable
  // triangles. This rules out a newly filled hole between window jambs.
  let start = 0;
  const src = body.geometry.index.array;
  for (let k = 0; k < g.index.count; k += 3) {
    const a = g.index.array[k],
      b = g.index.array[k + 1],
      c = g.index.array[k + 2];
    while (start < src.length && (src[start] !== a || src[start + 1] !== b || src[start + 2] !== c)) start += 3;
    assert.ok(start < src.length);
    start += 3;
    const i = g.attributes.aKit.getZ(a);
    assert.notEqual(KIT[i].pattern, 'glass');
    assert.ok(![KIT_INDEX.railGlass, KIT_INDEX.magiBars, KIT_INDEX.magiHidden].includes(i));
  }
  triangles += g.index.count / 3;
  bytes += g.index.array.byteLength;
  if (['mi', 'mi-hall', 'mi-magistrale', 'mw', 'mensa'].includes(id)) {
    drawings.push(visual(body, T.FrontSide));
    linings.push(visual(lining, T.BackSide));
  }
}
assert.equal(linings.length, 5);
const probe = group.getObjectByName('model_mi-magistrale_lining');
const camera = new T.PerspectiveCamera(62, 16 / 9, 0.2, 9000);
for (const forceWebGL of [true, false]) {
  const renderer = new T.WebGPURenderer({ canvas: { width: 720, height: 450 }, forceWebGL });
  renderer._bindings = undefined;
  renderer.hasFeature = () => false;
  renderer.hasCompatibility = () => true;
  const builder = renderer.backend.createNodeBuilder(probe, renderer);
  builder.camera = camera;
  builder.scene = new T.Scene();
  builder.lightsNode = lights([new T.DirectionalLight()]);
  builder.build();
  assert.match(builder.vertexShader, /aKit/);
  assert.match(builder.fragmentShader, /discard/);
}
console.log('Interior indices', { triangles, bytes });

const ray = new T.Ray();
function nearest(list, side) {
  let best = 100,
    surface;
  for (const item of list) {
    const h = item.bvh.raycastFirst(ray, side ?? item.side, 0.09, best);
    if (!h || h.distance >= best) continue;
    best = h.distance;
    surface = KIT[item.kit.getZ(h.face.a)];
  }
  return { distance: best, surface };
}
const result = { probes: 0, apertures: 0, glass: 0, backs: 0, repaired: 0 };
function sweep([x, z], height) {
  ray.origin.set(x, height, z);
  for (let angle = 0; angle < 360; angle += 3)
    for (const slope of [-0.7, -0.32, -0.05, 0, 0.1, 0.25, 0.5, 0.75, 1, 1.3]) {
      result.probes++;
      const a = (angle * Math.PI) / 180;
      ray.direction.set(Math.sin(a), slope, Math.cos(a)).normalize();
      const d = nearest(drawings, T.DoubleSide);
      const f = nearest(drawings),
        inside = nearest(linings);
      // A real opening remains completely empty.
      if (!d.surface) {
        result.apertures++;
        assert.equal(inside.distance, 100);
        continue;
      }
      if (f.distance - d.distance <= 0.15) continue;
      if (d.surface.pattern === 'glass') {
        result.glass++;
        assert.ok(inside.distance > d.distance + 0.001);
      } else {
        result.backs++;
        if (Math.abs(inside.distance - d.distance) < 0.001) result.repaired++;
      }
    }
}
for (const [u, v] of [
  [-58, -4],
  [63, -5],
  [0, -4],
  [-28, -4],
  [36, -3],
])
  sweep(NF.w(u, v), 7.4);
sweep(SF.w(6, 9), 7.4);
sweep([193, -275.55], 7.6);
sweep([45, -274], 7.6);
sweep(W(40, 52), 6.4);
sweep(W(40, 38), 9.7);
console.log('Opaque and glass rays', result);
assert.ok(result.backs > 0 && result.apertures > 0 && result.glass > 0);
assert.equal(result.repaired, result.backs);

function wall(x, y, z, w, h, d) {
  const mesh = new T.Mesh(new T.BoxGeometry(w, h, d));
  mesh.position.set(x, y, z);
  return mesh;
}
function rig(chunks) {
  const world = new CollisionWorld({
    chunks,
    terrain: { surfaceAt: () => 0 },
    ground: { userData: { classes: [] }, image: { data: [] } },
    props: { arrays: { points: [], lines: [] } },
    forest: { eachTrunk() {} },
  });
  return new FollowCamera(camera, world);
}
const body = { shown: new T.Vector3(), speed: 0, yaw: 0, grounded: true };
const empty = rig([]);
empty.shoulder = 0.68;
empty.snap(body, 0, 0);
assert.equal(camera.position.x, 0.68);
assert.equal(empty.dist, 3.7);
const cameraCorners = () => {
  camera.updateMatrixWorld(true);
  return [-1, 1].flatMap(x => [-1, 1].map(y => new T.Vector3(x, y, -1).unproject(camera)));
};
const flat = rig([wall(0.325, 1, 1, 0.03, 4, 10)]);
for (const aspect of [9 / 16, 16 / 9, 2.4]) {
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  for (const shoulder of [0.22, 0.68])
    for (const yaw of [0, -0.015, -0.03, -0.05, -0.08, -0.13, -0.25, -0.6]) {
      flat.shoulder = shoulder;
      flat.snap(body, yaw, 0);
      assert.ok(camera.position.x < 0.31);
      assert.ok(
        cameraCorners().every(c => c.x < 0.31),
        'near plane passed side wall',
      );
      if (yaw === 0) assert.equal(flat.dist, 3.7);
    }
}
camera.aspect = 16 / 9;
camera.updateProjectionMatrix();
const close = rig([wall(0, 1.5, 1.1, 10, 5, 0.05)]);
close.snap(body, 0, 0);
assert.ok(close.dist > 0 && close.dist < 1);
assert.ok(cameraCorners().every(c => c.z < 1.075));
// A clear, person-sized doorway keeps the full camera arm at the centre.
const door = rig([wall(1.7, 1, 2, 2, 5, 0.05), wall(-1.7, 1, 2, 2, 5, 0.05)]);
door.shoulder = 0.68;
door.snap(body, 0, 0);
assert.equal(door.dist, 3.7);
// The avatar moved around a corner before the smoothing pivot caught up.
flat.pivot.set(0.92, 1.5, 0);
flat.update(1 / 60, body, { x: 0, y: 0 }, 0);
assert.ok(camera.position.x < 0.31 && cameraCorners().every(c => c.x < 0.31));
console.log('Both shoulders, corner sweep, doorway and pivot lag passed');

// A wide display, high pitch and a particularly narrow passage cannot
// always fit the original near rectangle between the two opposing walls.
camera.aspect = 2.4;
camera.updateProjectionMatrix();
const tunnel = rig([wall(0.335, 1, 1, 0.05, 12, 22), wall(-0.335, 1, 1, 0.05, 12, 22)]);
tunnel.shoulder = 0.68;
let compressed = 0;
for (let i = 0; i < 90; i++)
  for (const pitch of [-1.25, -0.9, -0.15, 0, 0.25, 0.6, 1, 1.28]) {
    tunnel.snap(body, ((i - 45) * Math.PI * 2) / 90, pitch);
    if (camera.near < 0.2) compressed++;
    assert.ok([camera.position, ...cameraCorners()].every(c => Math.abs(c.x) < 0.31));
  }
assert.ok(compressed > 0);
body.shown.z = 24;
tunnel.snap(body, 0, 0);
assert.equal(camera.near, 0.2);
console.log('720 tight-passage views and camera near-plane recovery passed');
