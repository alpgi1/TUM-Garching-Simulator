// Run from the repository root with Node. The entire MW model is loaded
// from the production pack, including the old return wall at the drum.
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import { loadWorld } from './world.mjs';
import { Body } from '../../src/player/body.js';
import { faculty } from '../../src/autumn/faculty.js';
import { landings, stairs } from '../../src/autumn/mwLandings.js';

const { world } = loadWorld(),
  root = new T.Group();
const boxes = [],
  poses = [],
  signs = [];
const tick = faculty(
  root,
  {
    addBox(b) {
      boxes.push(b);
      world.addBox(b);
    },
  },
  (k, id, x, y, z) => poses.push({ id, x, y, z }),
  {
    panels(p) {
      signs.push(...p);
      return new T.Group();
    },
  },
);
assert.equal(root.children.length, 8);
assert.equal(signs.filter(s => s.key === 'council' && s.x > 166.34 && s.x < 173.76).length, 1);
assert.equal(signs.filter(s => s.key === 'readout').length, 1);
assert.equal(signs.filter(s => s.key === 'eastExit').length, 1);
assert.equal(poses.filter(p => landings.includes(p.y)).length, 6);
assert.ok(poses.filter(p => p.id < 7).length >= 24);

const m = new T.Matrix4(),
  s = new T.Vector3(),
  p = new T.Vector3();
let runs = 0,
  rims = 0,
  vessels = 0,
  triangles = 0,
  submissions = 0;
root.traverse(o => {
  if (!o.isInstancedMesh) return;
  submissions++;
  assert.ok(o.instanceMatrix.array.every(Number.isFinite));
  const g = o.geometry;
  triangles += ((g.index?.count ?? g.attributes.position.count) / 3) * o.count;
  if (g.type === 'LatheGeometry') vessels += o.count;
  if (g.type === 'TorusGeometry' && g.parameters.tube === 0.037) rims += o.count;
  for (let i = 0; i < o.count; i++) {
    o.getMatrixAt(i, m);
    p.setFromMatrixPosition(m);
    s.setFromMatrixScale(m);
    if (g.type === 'BoxGeometry' && Math.abs(s.x - 0.285) < 0.0001 && Math.abs(s.z - 1.27) < 0.0001) runs++;
    if (
      g.type === 'BoxGeometry' &&
      p.y - s.y / 2 < 8.15 &&
      p.y + s.y / 2 > 6.05 &&
      p.x + s.x / 2 > 187.4 &&
      p.x - s.x / 2 < 192.1 &&
      p.z + s.z / 2 > -274 &&
      p.z - s.z / 2 < -271
    )
      assert.fail('Overlapping the drum transfer at ' + p.toArray());
  }
});
assert.equal(vessels, 6); // One glass and one light core for each vessel.
assert.equal(rims, 9);
assert.equal(runs, 198);
assert.ok(triangles < 240000 && submissions < 60);
for (const [a, b] of stairs) {
  assert.ok(boxes.some(box => Math.abs((a + b) / 2 - box.x) < 0.001 && box.hz > 1.39));
  assert.ok(boxes.every(box => Math.abs((a + b) / 2 - box.x) > box.hx || Math.abs(box.z + 272.45) > box.hz + 0.85));
}

tick({ position: new T.Vector3(199, 7.6, -274) });
assert.ok(root.children[0].visible && !root.children[7].visible);
tick({ position: new T.Vector3(0, 7, 0) });
assert.ok(root.children.every(b => !b.visible));

const body = new Body(world);
const route = [
  [206, -275.55],
  [198, -275.55],
  [189.75, -273.05],
  [189.75, -271.78],
  [189.75, -273.05],
  [194.5, -273],
  [183, -273],
  [175, -272.45],
  [167.5, -269.5],
  [165, -272.45],
];
for (const fps of [30, 60, 120]) {
  const [x, z] = route[0];
  body.place(x, world.support(x, z, 7), z);
  for (const [x, z] of [...route.slice(1), ...route.slice(0, -1).reverse()]) {
    const p = body.pos;
    let limit = fps * 5;
    for (;;) {
      const dx = x - p.x,
        dz = z - p.z,
        d = Math.hypot(dx, dz);
      if (d < 0.14) break;
      assert.ok(--limit > 0, fps + ' Hz blocked at ' + p.toArray() + ' going to ' + [x, z]);
      body.update(1 / fps, { x: dx / d, z: dz / d, run: true, jump: false });
      if (p.x < 202) assert.ok(Math.abs(p.y - 6.01) < 0.032);
    }
  }
}
console.log({ runs, rims, vessels, poses: poses.length, signs: signs.length, submissions, triangles });
console.log('MW entrance, drum transfer, display and student council approaches passed at 30, 60 and 120 Hz');
