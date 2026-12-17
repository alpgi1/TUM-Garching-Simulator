// Run from the repository root with node tools/check/passport.mjs.
// Every hidden stamp must be physically reachable from the guide stop,
// using the packed collision meshes, furniture and the player's real Body.
import assert from 'node:assert/strict';
import { Group } from 'three/webgpu';
import { loadWorld } from './world.mjs';
import { Body } from '../../src/player/body.js';
import { NF } from '../../src/world/magistrale.js';
import { stationFrame } from '../../src/world/platform.js';
import { W } from '../../src/world/mensa.js';
import { stops } from '../../src/world/stops.js';
import { faculty } from '../../src/autumn/faculty.js';
import { galileo } from '../../src/autumn/galileo.js';
import { dining } from '../../src/autumn/dining.js';
import { concourse } from '../../src/autumn/platformHall.js';
import { buildMagistrale } from '../../src/autumn/magistrale.js';
import { trail, hiddenPlaces, bearing } from '../../src/autumn/passportTrail.js';
import { hiddenSheet, printStamp } from '../../src/autumn/stamps.js';

const { world } = loadWorld(), scene = new Group();
faculty(scene, world, null, null);
galileo(scene, world, null, false);
dining(scene, world, null, false);
concourse(scene, world, null, { seconds: 39600 }, false);
buildMagistrale(scene, world);

let raw = '["maple","made-up"]';
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true, value: { getItem: () => raw, setItem: (_, s) => (raw = s) },
});
const body = new Body(world);
let reset;
const player = { body, state: 'walk', onPlace: fn => { reset = fn; } };
const calls = [];
const hunt = trail(player, (id, n) => calls.push([id, n]));
assert.equal(hunt.earned.size, 0);
assert.equal(hunt.track('maple'), false);
assert.equal(bearing({x:0, y:0, z:0}, Math.PI/2, {x:3, y:0, z:0}).angle, 0);
const first = hiddenPlaces[0];
assert.equal(bearing({...first, y: first.y + 4}, 0, first).label, 'Level below');
const routes = {
  beads: [NF.w(31.82, -0.5)],
  glow: [[206, -275.55], [198, -275.55]],
  shade: [],
  stars: [stationFrame.w(-1.78, 123)],
  trays: [W(5.87, 64.9)],
  prism: [NF.w(17.85, -10.3), NF.w(-42, -10.3)],
};
let metres = 0;
const dt = 1/60;
for (const [i, t] of hiddenPlaces.entries()) {
  const stop = stops.find(s => s.id === t.stop);
  body.place(t.x, t.y, t.z);
  for (const changes of [{free:true}, {state:'ride'}, {slide:{active:true}}, {state:'walk', free:false, slide:null}]) {
    Object.assign(player,{state:'walk', free:false, slide:null},changes);
    if (!player.free && player.state === 'walk' && !player.slide) body.pos.y += 3;
    for (let k=0;k<30;k++) hunt.update(dt);
    assert.ok(!hunt.earned.has(t.id));
  }
  assert.equal(hunt.track(t.id), true);
  reset();
  const spawn = stop.y == null ? world.freeSpot(stop.x, stop.z, 0.33, 1.8) : stop;
  body.place(spawn.x, spawn.y, spawn.z, stop.yaw);
  for (let k=0;k<30;k++) hunt.update(dt);
  assert.equal(hunt.earned.size,i);
  for(const [x,z] of [...routes[t.id], [t.x,t.z]]) {
    let steps = 2000;
    for(;;) {
      const dx=x-body.pos.x, dz=z-body.pos.z, d=Math.hypot(dx,dz);
      if (d<0.09) break;
      assert.ok(--steps, 'Blocked at '+t.id+' '+body.pos.toArray()+' target '+[x,z]);
      const prev=body.pos.clone();
      body.update(dt, { x:dx/d,z:dz/d,run:true,jump:false });
      metres += prev.distanceTo(body.pos);
      hunt.update(dt);
    }
  }
  assert.ok(hunt.earned.has(t.id));
  assert.equal(hunt.active, undefined);
  assert.equal(hunt.track(t.id), false);
  assert.equal(calls.length,i+1);
  assert.deepEqual(calls[i],[t.id,i+1]);
}
assert.deepEqual(trail(player,()=>{}).earned,hunt.earned);
assert.equal(new Set(hiddenPlaces.map(printStamp)).size, 6);
assert.equal((hiddenSheet(hiddenPlaces).match(/aria-hidden="true"/g)||[]).length,6);
raw='bad';
assert.equal(trail(player,()=>{}).earned.size, 0);
Object.defineProperty(globalThis,'localStorage',{ get(){ throw Error('unavailable'); } });
const fallback = trail(player,()=>{});
assert.equal(fallback.stored,false);
body.place(first.x,first.y,first.z);
for(let k=0;k<30;k++) fallback.update(dt);
assert.ok(fallback.earned.has(first.id));
console.log(Math.round(metres),'m across six stamp routes, floor and camera checks, save, fallback and illustrations passed');
