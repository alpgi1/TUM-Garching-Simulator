// ride.mjs (prototype for tools/check/ride.mjs): the bike of bike.mjs, on a flat test ground and on the baked campus.
//
//   node proto/ride.mjs <pack dir> [flat] [random] [--runs 300] [--seed 1]
//
// flat    numbers on an endless flat ground of one cover: time to speed, top speed by cover, braking and coasting
//         distance, turning circle and lean at full lock
// random  rides of 20 s with random steering, pedalling, sprints, brakes and hops, around the spawn and around every
//         hand-made model; a ride fails when the bike ends up indoors, in water, in a stair pit, under the ground or
//         inside a solid part. Also counts crashes and time spent stuck while pedalling.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import * as THREE from 'three';
import { decodePack } from '../../../src/data/pack.js';
import { Terrain, groundTexture } from '../../../src/world/terrain.js';
import { chunkMesh } from '../../../src/world/buildings.js';
import { CollisionWorld } from '../../../src/player/collision.js';
import { BikeBody, CRR, STEP } from './bike.mjs';

const PACK = process.argv[2];
const args = process.argv.slice(3), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : +args[i + 1]; };
const want = t => !args.filter(a => !a.startsWith('--')).length || args.includes(t);
const DT = 1 / 60;

// ------------------------------------------------------------------ flat

if (want('flat')) {
  const classes = Object.keys(CRR);
  const flat = cls => ({
    ground: { classes }, campus: { x0: -1e6, x1: 1e6, z0: -1e6, z1: 1e6 }, terrain: { surfaceAt: () => 0, holes: [] },
    classAt: () => classes.indexOf(cls), isWater: () => false, support: () => 0, pushOut: () => 0,
    headroom: () => Infinity, indoors: () => false,
  });
  const ride = (cls, want, secs, until) => {
    const b = new BikeBody(flat(cls)); b.place(0, 0, 0, 0);
    let t = 0;
    for (; t < secs; t += DT) { b.update(DT, typeof want === 'function' ? want(b, t) : want); if (until?.(b, t)) break; }
    return { b, t };
  };
  const at5 = ride('asphalt', { push: 1, steer: 0, run: false }, 30, b => b.v >= 5).t;
  console.log(`0 to 5 m/s on asphalt: ${at5.toFixed(1)} s`);
  console.log('top speed after 40 s (cruise / sprint), m/s:');
  for (const c of ['asphalt', 'paving', 'path', 'sett', 'gravel', 'dirt', 'lawn', 'meadow', 'field', 'wood'])
    console.log(`  ${c.padEnd(8)} ${ride(c, { push: 1, steer: 0, run: false }, 40).b.v.toFixed(2)} / ${ride(c, { push: 1, steer: 0, run: true }, 40).b.v.toFixed(2)}`);
  // braking and coasting from cruise
  for (const [name, w] of [['brake', -1], ['coast', 0]]) {
    const b = new BikeBody(flat('asphalt')); b.place(0, 0, 0, 0); b.v = 5.5;
    let t = 0;
    for (; t < 120 && b.v > (w ? 0.05 : 1); t += DT) b.update(DT, { push: w, steer: 0, run: false });
    console.log(`${name} from 5.5 m/s on asphalt to ${w ? 'a stop' : '1 m/s'}: ${(-b.pos.z).toFixed(1)} m in ${t.toFixed(1)} s`);
  }
  console.log('full lock (radius, lean):');
  for (const v of [1.5, 3, 4.5, 5.5, 7]) {
    const b = new BikeBody(flat('asphalt')); b.place(0, 0, 0, 0); b.v = v;
    for (let t = 0; t < 4; t += DT) { const keep = b.v; b.update(DT, { push: 0, steer: 1, run: false }); b.v = keep; }
    console.log(`  ${v} m/s: ${(v / b.rate).toFixed(1)} m, ${(b.lean * 180 / Math.PI).toFixed(0)} degrees`);
  }
}

// ------------------------------------------------------------------ random rides on the campus

if (want('random')) {
  const load = f => decodePack(new Uint8Array(gunzipSync(readFileSync(join(PACK, f)))).buffer);
  const manifest = JSON.parse(readFileSync(join(PACK, 'manifest.json'), 'utf8'));
  const terrain = new Terrain(load(manifest.terrain));
  const groundTex = groundTexture(load(manifest.ground));
  const modelPack = load(manifest.models);
  const probeMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const chunks = manifest.buildings.chunks.map(c => chunkMesh(load(c), probeMat));
  const { models, posQ } = modelPack.meta, solids = [], holes = [];
  for (const m of models) {
    const g = new THREE.BufferGeometry(), idx = modelPack.arrays[`${m.id}.idx`];
    g.setAttribute('position', new THREE.BufferAttribute(modelPack.arrays[`${m.id}.pos`], 3));
    g.setIndex(new THREE.BufferAttribute(new idx.constructor(idx.subarray(0, m.solid)), 1));
    g.computeBoundingBox();
    const o = new THREE.Mesh(g, probeMat);
    o.position.set(...m.origin); o.scale.setScalar(1 / posQ); o.updateMatrix();
    m.box = g.boundingBox.clone().applyMatrix4(o.matrix);
    solids.push(o);
    for (const h of m.holes) { const xs = h.poly.map(p => p[0]), zs = h.poly.map(p => p[1]); holes.push({ x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), floor: h.floor }); }
  }
  terrain.meshStep = 2; terrain.holes = holes;
  const t0 = performance.now();
  const world = new CollisionWorld({ terrain, ground: groundTex, chunks: [...chunks, ...solids], props: load(manifest.props), forest: { eachTrunk() {} }, campus: manifest.campus });
  console.log(`collision world: ${(performance.now() - t0).toFixed(0)} ms, ${models.length} models`);

  const inHole = (x, z) => holes.find(o => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1);
  // checked at each wheel, at the height that wheel stands on (the middle of a bike across a step is in the air)
  const wrong = b => {
    if (world.indoors(b.pos.x, b.pos.y + 0.9, b.pos.z)) return 'indoors';
    for (const [x, y, z] of b.wheels) {
      if (b.grounded && world.isWater(x, z) && y - terrain.surfaceAt(x, z) < 0.25) return 'in water';
      if (inHole(x, z)) return 'in a stair pit';
      if (y < terrain.surfaceAt(x, z) - 0.15) return `below the ground (${(terrain.surfaceAt(x, z) - y).toFixed(2)})`;
      const up = world.headroom(x, y + 0.05, z, 0.6);
      if (b.grounded && up > 0.1 && up < 0.6 && world.hitNormal.y > 0) return `inside a solid part (${up.toFixed(2)})`;
    }
    return null;
  };
  let rand = opt('--seed', 1) >>> 0 || 1;
  const random = () => ((rand = (rand * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const runs = opt('--runs', 300), fails = [], focus = [{ box: new THREE.Box3(new THREE.Vector3(230, 0, -300), new THREE.Vector3(300, 0, -230)) }, ...models];
  const reasons = {};
  let skipped = 0, steps = 0, bonks = 0, stuck = 0, pedal = 0, dist = 0, ms = 0;
  const surf = {};
  for (let r = 0; r < runs; r++) {
    const box = focus[r % focus.length].box.clone().expandByVector(new THREE.Vector3(20, 0, 20));
    const s = world.freeSpot(box.min.x + random() * (box.max.x - box.min.x), box.min.z + random() * (box.max.z - box.min.z), 0.6);
    const b = new BikeBody(world);
    let yaw = random() * Math.PI * 2, k = 0;
    while (k++ < 16 && !b.fits(s.x, s.y, s.z, yaw)) yaw += Math.PI / 8;
    if (k > 16) { skipped++; continue; }
    b.place(s.x, s.y, s.z, yaw);
    const hist = [];
    let w = { push: 1, steer: 0, run: false, hop: false }, next = 0, bad = null, slow = 0;
    for (let t = 0; t < 20 && !bad; t += DT) {
      if (t >= next) {
        const k = random();
        w = { push: k < 0.08 ? -1 : k < 0.15 ? 0 : 1, steer: (random() - 0.5) * 2 * (random() < 0.4 ? 1 : 0.4), run: random() < 0.4, hop: false };
        next = t + 0.5 + random() * 2.5;
      }
      w.hop = random() < 0.003;
      const a = performance.now(), x0 = b.pos.x, z0 = b.pos.z;
      b.update(DT, w);
      ms += performance.now() - a; steps++;
      dist += Math.hypot(b.pos.x - x0, b.pos.z - z0);
      const c = b.surface(b.pos.x, b.pos.z); surf[c] = (surf[c] ?? 0) + 1;
      if (Math.abs(b.bonk) > 2.5) bonks++; b.bonk = 0;
      if (w.push > 0) { pedal++; if (b.speed < 0.5 && t > 2) { stuck++; slow += DT; const why = b.stopped ?? (b.hit > 1e-3 ? 'wall' : b.v < 0 ? 'rolling back' : 'starting'); reasons[why] = (reasons[why] ?? 0) + 1; } else slow = 0; }
      // stuck while pedalling: what a player does next, turn the bars and try again
      if (slow > 1.5) { w.steer = -Math.sign(w.steer || 1); w.push = -1; next = t + 1; slow = 0; }
      bad = wrong(b);
      hist.push(`${t.toFixed(2)} pos ${b.pos.x.toFixed(2)} ${b.pos.y.toFixed(2)} ${b.pos.z.toFixed(2)} yf ${b.yf.toFixed(2)} yr ${b.yr.toFixed(2)} v ${b.v.toFixed(2)} ${b.grounded ? '' : 'air'} hit ${(b.hit ?? 0).toFixed(3)} ${b.stopped ?? ''} steer ${w.steer.toFixed(2)} push ${w.push}`);
      if (hist.length > 12) hist.shift();
    }
    if (bad && fails.length < opt('--trace', 0)) console.log(`ride ${r}: ${bad}\n  ` + hist.join('\n  '));
    if (bad) fails.push(`ride ${r}: ${bad} at (${b.pos.x.toFixed(1)}, ${b.pos.y.toFixed(1)}, ${b.pos.z.toFixed(1)})`);
  }
  console.log(`random: ${runs} rides of 20 s, ${(dist / 1000).toFixed(1)} km, ${steps} frames, ${(ms / steps * 1000).toFixed(0)} µs a frame (2 steps of 1/120 s)`);
  console.log(`no room for a bike at ${skipped} starts; crashes (more than 2.5 m/s lost at once): ${bonks}; stuck while pedalling: ${(stuck / pedal * 100).toFixed(1)} % of pedalling frames`);
  console.log('stuck frames by cause:', JSON.stringify(reasons));
  console.log('ground covers ridden (share of frames):', Object.entries(surf).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k} ${(v / steps * 100).toFixed(0)}%`).join(', '));
  console.log(fails.length ? `\n${fails.length} problems:\n${fails.slice(0, 30).join('\n')}` : '\nno problems');
}
