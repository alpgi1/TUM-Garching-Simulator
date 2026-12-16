// Fast structural, posing and layout checks to complement slide.mjs --furnished.
import { loadWorld } from './world.mjs';
import { Body } from '../../src/player/body.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as T from 'three/webgpu';
import { decodePack } from '../../src/data/pack.js';
import { extras } from '../../src/autumn/extras.js';
import { buildMagistrale } from '../../src/autumn/magistrale.js';
import { FLOOR, NF, SF, LEVELS, sampleAt, slidePath } from '../../src/world/magistrale.js';

const pack = decodePack(Uint8Array.from(gunzipSync(readFileSync('assets/character/student.bin.gz'))).buffer);
const spawn = extras(pack);
const root = new T.Group(),
  boxes = [],
  poses = new Set();
const world = { addBox: q => boxes.push(q) };
let sitting = 0,
  standing = 0;
const signs = [];
const atlas = {
  panels: panels => {
    signs.push(...panels);
    return new T.Group();
  },
};
const update = buildMagistrale(root, world, atlas, (kit, id, x, y, z, angle, scale) => {
  spawn(kit, id, x, y, z, angle, scale);
  if (id <= 6) sitting++;
  else standing++;
});
const hit = (x, z) =>
  boxes.filter(b => {
    const dx = x - b.x,
      dz = z - b.z,
      a = Math.sin(b.yaw),
      c = Math.cos(b.yaw);
    return Math.abs(dx * a - dz * c) < b.hx && Math.abs(dx * c + dz * a) < b.hz;
  });
assert.equal(hit(...SF.w(-5, 2.58)).length, 2);
assert.equal(hit(...NF.w(-36, -5.43)).length, 2);
for (let u = -47; u <= 47; u += 0.25) assert.equal(hit(...NF.w(u, -10.6)).length, 0);
for (const b of boxes) assert.ok(b.y0 >= FLOOR && b.y1 > b.y0);
const hall = root.children[0];
// Inspect what a viewer sees in the actual instanced geometry. These
// apertures also need visual clearance where the collision mesh is open.
hall.updateMatrixWorld(true);
const section = hall.getObjectByName('MI • north').children.filter(o => o.geometry?.type === 'BoxGeometry');
function line(a, b) {
  const point = ([u, y, v]) => {
    const [x, z] = NF.w(u, v);
    return new T.Vector3(x, y, z);
  };
  const eye = point(a),
    delta = point(b).sub(eye);
  return new T.Raycaster(eye, delta.clone().normalize(), 0, delta.length()).intersectObjects(section, false).length;
}
for (const y of [FLOOR + 0.18, FLOOR + 0.94, FLOOR + 1.85])
  for (const offset of [-0.79, 0, 0.79]) {
    assert.equal(line([57.8 + offset, y, -10], [57.8 + offset, y, -15]), 0, 'north portal obstructed');
    assert.equal(line([-73, y, -6.65 + offset], [-80, y, -6.65 + offset]), 0, 'west portal obstructed');
    assert.equal(line([75, y, 9.87 + offset], [78, y, 9.87 + offset]), 0, 'east portal obstructed');
  }
for (const x of [49, 52, 61, 65, 68]) {
  assert.ok(line([x, FLOOR + 0.023, -11.92], [x, FLOOR + 0.023, -12.86]), 'gap below north glazing');
}
assert.ok(line([72.91, 7, -12.12], [72.91, 7, -12.8]), 'open joint between inclined glazing and lecture hall');
assert.ok(line([74, 13.43, 1], [77, 13.43, 1]), 'missing drum return');
assert.ok(line([-76, 22.26, -10.51], [-78, 22.26, -10.51]), 'missing west gable return');
assert.ok(line([13.36, FLOOR + 1.5, -11], [13.36, FLOOR + 1.5, -12.29]), 'meeting room has no backing');
assert.ok(hit(...NF.w(15.43, -11.48)).length);
assert.ok(hit(...NF.w(-18, -8.18)).length);
for (const [key, x] of [
  ['room7024', 15.43],
  ['room7014', -11.01],
  ['room9022', -20.08],
  ['room5011', 22.79],
  ['room5011', 31.82],
]) {
  assert.ok(
    signs.some(s => s.key === key && Math.abs(s.x - x) < 0.01),
    'missing room ' + key,
  );
}

const entrance = signs.filter(s => s.key === 'ixQuadrat');
assert.equal(entrance.length, 1);
assert.ok(Math.hypot(entrance[0].x + 47.36, entrance[0].z + 11.69) < 0.12);
// The sculpture hangs over the western bay. Check the centre of its struts
// independently of the shorter connecting wires and roof hangers.
const centre = new T.Vector3(),
  matrix = new T.Matrix4(),
  scale = new T.Vector3();
let struts = 0;
hall.getObjectByName('MI • north').traverse(o => {
  if (!o.isInstancedMesh || o.geometry.type !== 'CylinderGeometry') return;
  for (let i = 0; i < o.count; i++) {
    o.getMatrixAt(i, matrix);
    scale.setFromMatrixScale(matrix);
    if (Math.abs(scale.y - 2.58) > 0.001 || Math.abs(scale.x - 0.039) > 0.001) continue;
    centre.add(new T.Vector3().setFromMatrixPosition(matrix));
    struts++;
  }
});
assert.equal(struts, 30);
assert.ok(centre.divideScalar(struts).distanceTo(new T.Vector3(-51, 17.4, -5.4)) < 0.001);
update({ position: new T.Vector3(222, 6, -271) });
assert.ok(!hall.visible);
update({ position: new T.Vector3(2, 7, 81) });
assert.ok(hall.visible);
let fittingsCalls = 0,
  calls = 0,
  triangles = 0;
hall.traverse(o => {
  if (!o.isInstancedMesh) return;
  calls++;
  if (o.parent.name === 'MI • north' || o.parent.name === 'MI • south') fittingsCalls++;
  const g = o.geometry;
  triangles += ((g.index?.count ?? g.attributes.position.count) / 3) * o.count;
  assert.ok(o.instanceMatrix.array.every(Number.isFinite));
  if (!o.material.userData.seatedOrStanding || poses.has(g)) return;
  poses.add(g);
  assert.ok(g.attributes.normal.array.every(Number.isFinite));
  const { min, max } = g.boundingBox;
  assert.ok(Math.abs(min.y) < 0.001);
  assert.ok(max.y > 1.13 && max.y < 2.1);
  assert.ok(max.x < 1.1 && min.x > -0.6);
  assert.ok(max.z < 0.65 && min.z > -0.65);
});
console.log({ sitting, standing, poses: poses.size, fittingsCalls, calls, triangles, solids: boxes.length });
assert.equal(poses.size, 12);
assert.ok(sitting >= 30 && standing >= 10 && fittingsCalls > 0 && fittingsCalls < 40 && calls < 65);

// The southern counter moved inside the mapped room. Keep the centre of
// the door clear, both side windows solid, and the counter reachable.
assert.ok(hit(...SF.w(5.35, 9.71)).some(b => b.y0 === FLOOR));
for (const x of [16.36, 16.98]) assert.ok(hit(...SF.w(x, 6.6)).length);
for (const u of [-50.8, -47.36, -41.55]) {
  const v = -11.69 + ((u + 47.36) * 0.91) / 9.85;
  assert.ok(hit(...NF.w(u, v)).length, 'missing ix-quadrat glazing or door');
}
assert.ok(hit(...NF.w(-59.41, -12.25)).length, 'missing hall map');
const { world: physical } = loadWorld();
buildMagistrale(new T.Group(), physical);
const body = new Body(physical);
function walk(start, points, y) {
  const [x, z] = SF.w(...start);
  body.place(x, y, z, 0);
  let length = 0;
  let min = Infinity;
  for (const [u, v] of points) {
    const [targetX, targetZ] = SF.w(u, v);
    let steps = 500;
    for (;;) {
      const p = body.pos,
        dx = targetX - p.x,
        dz = targetZ - p.z,
        d = Math.hypot(dx, dz);
      if (d < 0.09) break;
      assert.ok(--steps > 0, 'Blocked at ' + SF.l(p.x, p.z) + ' on way to ' + [u, v]);
      const last = p.clone();
      body.update(1 / 60, { x: dx / d, z: dz / d, run: true, jump: false });
      length += last.distanceTo(p);
      assert.ok(Math.abs(y - p.y) < 0.055, 'wrong floor at ' + SF.l(p.x, p.z) + ' ' + p.y);
      assert.ok(!physical.indoors(p.x, p.y + 0.95, p.z), 'inside a solid at ' + SF.l(p.x, p.z));
      min = Math.min(min, physical.headroom(p.x, p.y + 0.1, p.z, 10) + 0.1);
    }
  }
  assert.ok(min > 1.91);
  return [length.toFixed(2), min.toFixed(2)];
}
console.log(
  'Door to counter and back [m, clearance]',
  walk(
    [6.33, 1.25],
    [
      [6.33, 8.52],
      [0.75, 8.01],
      [10.61, 8.01],
      [6.33, 8.4],
      [6.33, 1.25],
    ],
    FLOOR,
  ),
);
for (const x of [2.91, 8.6]) {
  const [w, d] = SF.w(x, 6.46);
  const pos = new T.Vector3(w, FLOOR, d);
  assert.ok(physical.pushOut(pos, 0.33, FLOOR + 0.32, FLOOR + 1.79) > 0.1, 'missing glazed wall');
}
for (const y of LEVELS)
  console.log(
    'Central gallery',
    y,
    walk(
      [-14, 4.55],
      [
        [15, 4.55],
        [-14, 4.55],
      ],
      y,
    ),
  );

const approach = u => SF.l(...NF.w(u, -10.18));
console.log('Map and ix-quadrat frontage', walk(approach(-63), [approach(-38), approach(-63)], FLOOR));
const lanes = [];
for (const [i, side] of [
  [0, 1],
  [1, -1],
]) {
  const path = slidePath(i, 0.05);
  // OSM 380373189 and 380373190 confirm the lane order at NF u = 0.
  let distance = Infinity;
  for (let s = 0; s <= path.end; s += 0.05) {
    const point = sampleAt(path, s);
    const [u, v] = NF.l(point.x, point.z);
    if (Math.abs(u) < distance) {
      distance = Math.abs(u);
      lanes[i] = v;
    }
  }
  assert.ok(distance < 0.04);
  const a = sampleAt(path, 0);
  const b = sampleAt(path, path.mouth);
  const c = sampleAt(path, path.end);
  assert.ok(Math.abs(a.y - LEVELS[2] - 0.45) < 0.001);
  assert.ok(Math.abs(c.y - FLOOR - 0.04) < 0.001);
  const [u, v] = NF.l(b.x, b.z);
  const [end] = NF.l(c.x, c.z);
  assert.ok(Math.abs(v - (-6.75 + i * 1.6)) < 0.01);
  assert.ok((end - u) * side > 5.1);
  assert.ok(Math.abs(a.ty) < 0.03 && Math.abs(c.ty) < 0.01);
}
assert.ok(lanes[0] < lanes[1], 'west entry must finish in the northern lane');
console.log('MI cafeteria aisle and both slide lips passed');
