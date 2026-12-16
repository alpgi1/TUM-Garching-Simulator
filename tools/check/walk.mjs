// walk.mjs: walks the player over the baked campus in Node, without a GPU, and reports where it goes wrong.
//
//   node tools/check/walk.mjs [stairs] [approach] [random] [--runs 400] [--seed 1] [--model id] [--campus] [--autumn]
//
// The same Body and CollisionWorld as in the browser, fed from data/pack. Tree trunks are left out (the forest needs a
// renderer to be built); everything else that stops the player is there: LoD2 chunks, the hand-made models' solid
// parts, street furniture, hedges and walls, water, the stair pits.
//
//   stairs     down every flight of every stair pit to the landing and back up again; a pit that gives `routes` is
//              walked along them, others along z (U6) or x
//   approach   straight at every hand-made model from 48 directions
//   random     runs of 16 s with random turns, runs and jumps, each around a model picked at random (as in batch 4a);
//              --campus: anywhere
//   --autumn   include study furniture, outdoor seating, machines, parked cars and bicycles
//   --model    approach and random runs at this model only
//
// A run fails when the player ends up indoors, under a solid part, in water, below the ground, or cannot walk away.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { decodePack } from '../../src/data/pack.js';
import { Terrain, groundTexture } from '../../src/world/terrain.js';
import { chunkMesh } from '../../src/world/buildings.js';
import { CollisionWorld } from '../../src/player/collision.js';
import { Body } from '../../src/player/body.js';

const PACK = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'data', 'pack');
const load = f => decodePack(new Uint8Array(gunzipSync(readFileSync(join(PACK, f)))).buffer);
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : +args[i + 1]; };
const tests = args.filter((a, i) => !a.startsWith('--') && !(i && args[i - 1].startsWith('--') && !['--campus', '--autumn'].includes(args[i - 1])));
const only = args.includes('--model') ? args[args.indexOf('--model') + 1] : null;
const want = t => !tests.length || tests.includes(t), tracing = tests.includes('trace') || tests.includes('probe');

// ------------------------------------------------------------------ the world, as src/main.js builds it

const manifest = JSON.parse(readFileSync(join(PACK, 'manifest.json'), 'utf8'));
const terrain = new Terrain(load(manifest.terrain));
const groundTex = groundTexture(load(manifest.ground));
const modelPack = load(manifest.models);
const probeMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
const chunks = manifest.buildings.chunks.map(c => chunkMesh(load(c), probeMat));

/** The solid part of each hand-made model, as src/world/models.js makes it for the collision world. */
const { models, posQ } = modelPack.meta, solids = [], holes = [];
for (const m of models) {
  const g = new THREE.BufferGeometry(), idx = modelPack.arrays[`${m.id}.idx`];
  g.setAttribute('position', new THREE.BufferAttribute(modelPack.arrays[`${m.id}.pos`], 3));
  g.setIndex(new THREE.BufferAttribute(new idx.constructor(idx.subarray(0, m.solid)), 1));
  g.computeBoundingBox();
  const o = new THREE.Mesh(g, probeMat);
  o.position.set(...m.origin); o.scale.setScalar(1 / posQ); o.updateMatrix();
  const b = g.boundingBox.clone().applyMatrix4(o.matrix);
  solids.push(o);
  m.box = b;
  for (const h of m.holes) { const xs = h.poly.map(p => p[0]), zs = h.poly.map(p => p[1]); holes.push({ x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), floor: h.floor }); }
}
terrain.meshStep = 2;                                   // as terrain.buildMeshes sets them
terrain.holes = holes;
const world = new CollisionWorld({ terrain, ground: groundTex, chunks: [...chunks, ...solids], props: load(manifest.props), forest: { eachTrunk() {} }, campus: manifest.campus });

if (args.includes('--autumn')) {
  const { buildMagistrale } = await import('../../src/autumn/magistrale.js');
  const { miSquare } = await import('../../src/autumn/miSquare.js');
  const { parkedCars } = await import('../../src/autumn/parked.js');
  const { parkedBikes } = await import('../../src/autumn/parking.js');
  const { planting } = await import('../../src/autumn/planting.js');
  const { galileo } = await import('../../src/autumn/galileo.js');
  const { dining } = await import('../../src/autumn/dining.js');
  const { station } = await import('../../src/autumn/station.js');
  const layout = new THREE.Group();
  buildMagistrale(layout, world);
  miSquare(layout, world, null, false);
  galileo(layout, world, null, false);
  dining(layout, world, null, false);
  station(layout, world, null, false);
  parkedBikes(layout, world, load(manifest.props), models);
  const lots = JSON.parse(readFileSync(new URL('../../assets/autumn/parking-rows.json', import.meta.url)));
  parkedCars(layout, world, lots, { weekday: 4, seconds: 39600 });
  planting(layout, world, JSON.parse(readFileSync(new URL('../../assets/autumn/planting.json', import.meta.url))));
}

// ------------------------------------------------------------------ checks

const inHole = (x, z) => holes.find(o => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1);

/** What is wrong with standing at the body's place, or null. */
function wrong(b) {
  const { x, y, z } = b.pos;
  if (world.indoors(x, y + 0.9, z)) return 'indoors';
  if (b.grounded && world.isWater(x, z) && y - terrain.surfaceAt(x, z) < 0.25) return 'in water';
  const h = inHole(x, z);
  if (h && y < h.floor - 0.05) return `below the landing (${y.toFixed(2)} < ${h.floor.toFixed(2)})`;
  if (!h && y < terrain.surfaceAt(x, z) - 0.15) return `below the ground (${(terrain.surfaceAt(x, z) - y).toFixed(2)} m)`;
  // a solid part right above the feet that faces up: the feet are inside it
  // (by more than 15 cm: on a slope the capsule's centre may stand a few centimetres below the surface; and only on the
  // ground: a jump next to something low passes through its edge for a moment before landing on it, as in batch 4a)
  const up = world.headroom(x, y + 0.05, z, 0.6);
  if (b.grounded && up > 0.1 && up < 0.6 && world.hitNormal.y > 0) return `inside a solid part (${(up + 0.05).toFixed(2)} m)`;
  // standing on something: what is under the feet must be there
  if (b.grounded && b.floor(x, z, y + 0.05) < y - 0.3) return 'standing on air';
  return null;
}

/** Whether the body can still walk away: tries eight directions for a second each. */
function free(b) {
  const keep = b.pos.clone(), yaw = b.yaw;
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2;
    b.place(keep.x, keep.y, keep.z, yaw);
    for (let i = 0; i < 60; i++) b.update(1 / 60, { x: Math.sin(a), z: -Math.cos(a), run: false, jump: false });
    if (Math.hypot(b.pos.x - keep.x, b.pos.z - keep.z) > 0.3) { b.place(keep.x, keep.y, keep.z, yaw); return true; }
  }
  b.place(keep.x, keep.y, keep.z, yaw);
  return false;
}

let rand = opt('--seed', 1) >>> 0 || 1;
const random = () => ((rand = (rand * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const fails = [];
const report = (test, what, b, extra = '') => fails.push(`${test}: ${what} at (${b.pos.x.toFixed(2)}, ${b.pos.y.toFixed(2)}, ${b.pos.z.toFixed(2)})${extra}`);

// ------------------------------------------------------------------ trace: one walk, printed (for debugging)

if (tests.includes('trace')) {
  const b = new Body(world), x = opt('--x', 0), z = opt('--z', 0), dx = opt('--dx', 0), dz = opt('--dz', 1);
  b.place(x, world.support(x, z, terrain.surfaceAt(x, z) + 1), z);
  for (let t = 0; t < opt('--t', 5); t += 1 / 60) {
    b.update(1 / 60, { x: dx, z: dz, run: false, jump: false });
    if (Math.round(t * 60) % 6 === 0) console.log(t.toFixed(2), b.pos.x.toFixed(2), b.pos.y.toFixed(2), b.pos.z.toFixed(2), b.grounded ? '' : 'air', wrong(b) ?? '');
  }
}

if (tests.includes('probe')) {                          // what is hit from a point along a direction
  const from = new THREE.Vector3(opt('--x', 0), opt('--y', 0), opt('--z', 0)), dir = new THREE.Vector3(opt('--dx', 0), opt('--dy', 1), opt('--dz', 0)).normalize();
  const ray = new THREE.Raycaster(from, dir, 0, opt('--far', 5));
  for (const o of [...chunks, ...solids]) { o.updateMatrixWorld(); for (const h of ray.intersectObject(o)) console.log(o.name || models[solids.indexOf(o)]?.id, h.distance.toFixed(2), h.point.toArray().map(v => v.toFixed(2)).join(' '), h.face.normal.toArray().map(v => v.toFixed(2)).join(' ')); }
}

// ------------------------------------------------------------------ stairs

/**
 * A pit's own way down, as the model gives it: `{ name, path: [[x, z], ...] }` from a point outside on the ground, over
 * the steps, to a point on the landing. Walk it down, then back up to the start.
 */
function walkRoute(m, h, { name, path }) {
  const test = `${m.id} ${name}`, [sx, sz] = path[0], b = new Body(world);
  b.place(sx, world.support(sx, sz, terrain.surfaceAt(sx, sz) + 1), sz, 0);
  const y0 = b.pos.y;
  const follow = (pts, run) => {
    let i = 0, bad = null, t = 0;
    for (; t < 40 && i < pts.length; t += 1 / 60) {
      const dx = pts[i][0] - b.pos.x, dz = pts[i][1] - b.pos.z, d = Math.hypot(dx, dz);
      if (d < (i < pts.length - 1 ? 0.4 : 0.2)) { i++; continue; }   // the last point exactly: the feet must be off the steps
      b.update(1 / 60, { x: dx / d, z: dz / d, run, jump: false });
      bad ??= wrong(b);
    }
    return { bad, reached: i === pts.length };
  };
  const down = follow(path.slice(1), false), low = b.pos.y;
  if (down.bad) report(test, `going down: ${down.bad}`, b);
  if (!down.reached || Math.abs(low - h.floor) > 0.05) report(test, `ended at ${low.toFixed(2)}, the landing is at ${h.floor.toFixed(2)}`, b);
  const up = follow(path.slice(0, -1).reverse(), true);
  if (up.bad) report(test, `going up: ${up.bad}`, b);
  if (!up.reached || Math.abs(b.pos.y - y0) > 0.3) report(test, 'did not come back up', b);
  console.log(`${test.padEnd(24)} down to ${low.toFixed(2)} (landing ${h.floor.toFixed(2)})  ${up.reached ? `up again to ${b.pos.y.toFixed(2)}` : 'STUCK'}${down.bad || up.bad ? `  ${down.bad || up.bad}` : ''}`);
}

if (want('stairs') && !tracing) {
  for (const m of models) for (const h of m.holes) {
    if (h.routes) { for (const r of h.routes) walkRoute(m, h, r); continue; }
    const xs = h.poly.map(p => p[0]), zs = h.poly.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs);
    // the open end is the side without a railing: the end nearer to the roof's open end is where the steps start
    // (u6.mjs: dir +1 starts at the north end of the pit). Find it by trying both.
    // U6 pits: the stairs on the west, two escalators on the east, all running along z. Others: one flight along x.
    const u6 = m.id.startsWith('u6'), zs0 = Math.min(...zs), zs1 = Math.max(...zs);
    const lanes = u6 ? [['stairs', x0 + 0.25 + (x1 - 3.1 - x0 - 0.25) / 2], ['escalator 1', x1 - 2.25], ['escalator 2', x1 - 0.85]] : [['stairs', (zs0 + zs1) / 2]];
    for (const [name, x] of lanes) {
      let done = false;
      for (const dir of [1, -1]) {
        if (done) break;
        const lo = u6 ? zs0 : x0, hi = u6 ? zs1 : x1, top = dir > 0 ? lo : hi, far = dir > 0 ? hi : lo;
        // positions as (across, along): world x, z for the U6, z, x for a flight along x
        const P = (a, l) => (u6 ? [a, l] : [l, a]), along = b => (u6 ? b.pos.z : b.pos.x), go = d => (u6 ? { x: 0, z: d } : { x: d, z: 0 });
        const b = new Body(world), [sx, sz] = P(x, top - dir * 3), y0 = terrain.surfaceAt(sx, sz);
        b.place(sx, world.support(sx, sz, y0 + 1), sz, 0);
        let low = Infinity, bad = null, t = 0;
        // down: walk along dir until the far wall
        for (; t < 20; t += 1 / 60) {
          b.update(1 / 60, { ...go(dir), run: false, jump: false });
          low = Math.min(low, b.pos.y);
          bad ??= wrong(b);
          if (Math.abs(along(b) - far) < 0.6) break;
        }
        if (low > h.floor + 0.3) continue;              // a railing stopped it: the steps start at the other end
        done = true;
        const down = { y: b.pos.y };
        if (bad) report(`${m.id} ${name}`, `going down: ${bad}`, b);
        if (Math.abs(down.y - h.floor) > 0.05) report(`${m.id} ${name}`, `ended at ${down.y.toFixed(2)}, the landing is at ${h.floor.toFixed(2)}`, b);
        // and back up
        let back = null;
        for (t = 0; t < 20; t += 1 / 60) {
          b.update(1 / 60, { ...go(-dir), run: true, jump: false });
          back ??= wrong(b);
          if ((along(b) - top) * dir < -2.5) break;
        }
        if (back) report(`${m.id} ${name}`, `going up: ${back}`, b);
        const out = (along(b) - top) * dir < -2.5;
        if (!out) report(`${m.id} ${name}`, 'did not come back up', b);
        console.log(`${m.id} ${name.padEnd(11)} down to ${down.y.toFixed(2)} (landing ${h.floor.toFixed(2)})  ${out ? `up again to ${b.pos.y.toFixed(2)}` : 'STUCK'}${bad || back ? `  ${bad || back}` : ''}`);
      }
      if (!done) { console.log(`${m.id} ${name}: could not get onto the steps from either end`); fails.push(`${m.id} ${name}: no way onto the steps`); }
    }
  }
}

// ------------------------------------------------------------------ approach

const focus = models.filter(m => !only || m.id === only);
if (only && !focus.length) throw new Error(`no model ${only}; try ${models.map(m => m.id).join(', ')}`);
if (want('approach') && !tracing) {
  let n = 0;
  for (const m of focus) {
    const cx = (m.box.min.x + m.box.max.x) / 2, cz = (m.box.min.z + m.box.max.z) / 2, R = Math.hypot(m.box.max.x - m.box.min.x, m.box.max.z - m.box.min.z) / 2 + 8;
    for (let k = 0; k < 48; k++, n++) {
      const a = k / 48 * Math.PI * 2, s = world.freeSpot(cx + Math.sin(a) * R, cz - Math.cos(a) * R);
      const b = new Body(world);
      b.place(s.x, s.y, s.z);
      const dx = cx - s.x, dz = cz - s.z, d = Math.hypot(dx, dz);
      let bad = null;
      for (let t = 0; t < R / 4 + 6 && !bad; t += 1 / 60) {
        b.update(1 / 60, { x: dx / d, z: dz / d, run: true, jump: t % 3 < 1 / 60 });
        bad = wrong(b);
      }
      if (bad) report(`approach ${m.id} ${k}`, bad, b);
      else if (!free(b)) report(`approach ${m.id} ${k}`, 'cannot walk away', b);
    }
  }
  console.log(`approach: ${n} walks`);
}

// ------------------------------------------------------------------ random

if (want('random') && !tracing) {
  const runs = opt('--runs', 400);
  const c = manifest.campus, campus = new THREE.Box3(new THREE.Vector3(c.x0 + 20, 0, c.z0 + 20), new THREE.Vector3(c.x1 - 20, 0, c.z1 - 20));
  let updates = 0;
  for (let r = 0; r < runs; r++) {
    const box = args.includes('--campus') ? campus : focus[Math.floor(random() * focus.length)].box.clone().expandByVector(new THREE.Vector3(15, 0, 15));
    const s = world.freeSpot(box.min.x + random() * (box.max.x - box.min.x), box.min.z + random() * (box.max.z - box.min.z));
    const b = new Body(world);
    b.place(s.x, s.y, s.z, random() * Math.PI * 2);
    let a = random() * Math.PI * 2, run = false, next = 0, bad = null;
    for (let t = 0; t < 16 && !bad; t += 1 / 60, updates++) {
      if (t >= next) { a += (random() - 0.5) * 2.5; run = random() < 0.5; next = t + 1 + random() * 3; }
      b.update(1 / 60, { x: Math.sin(a), z: -Math.cos(a), run, jump: random() < 0.01 });
      bad = wrong(b);
      if (r === opt('--show', -1) && Math.round(t * 60) % 15 === 0) console.log(t.toFixed(2), b.pos.toArray().map(v => v.toFixed(2)).join(' '), b.grounded ? '' : 'air', run ? 'run' : '', (a % 6.283).toFixed(2));
    }
    if (bad) report(`random ${r}`, bad, b);
    else if (!free(b)) report(`random ${r}`, 'cannot walk away', b);
  }
  console.log(`random: ${runs} runs of 16 s, ${updates} updates`);
}

console.log(fails.length ? `\n${fails.length} problems:\n${fails.join('\n')}` : '\nno problems');
process.exitCode = fails.length ? 1 : 0;
