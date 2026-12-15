// ride.mjs: rides the bike over the baked campus in Node, without a GPU, and reports where it goes wrong.
//
//   node tools/check/ride.mjs [flat] [approach] [stairs] [water] [random] [mount] [determinism] [--runs 300] [--seed 1]
//                             [--model id] [--campus] [--trace n]
//
// The same BikeBody (src/player/bike.js) and CollisionWorld as in the browser, fed from data/pack (tools/check/world.mjs).
//
//   flat         on an endless flat ground of one cover: time to speed, top speeds, braking and coasting, the turning
//                circle and lean at full lock; fails outside the tolerances of docs/plans/4b.md, section 4.10
//   approach     sprinting (with hops) at every hand-made model from 48 directions; then it must be able to ride away
//   stairs       at every stair pit from all four sides: the bike stops at the edge, never with a wheel in the pit
//   water        at the streams where paths and roads meet them: it stops at the bank, or crosses on a bridge deck
//   random       rides of 20 s with random steering, pedalling, sprints, brakes and hops around the spawn and every model
//                (--campus: anywhere on the campus)
//   mount        getting off at 1000 random spots: the walker lands where it can stand and walk away; calling the bike
//                to 1000 spots: it fits there and keeps clear of the walker
//   determinism  one recorded ride ends at the same place at 30, 60 and 144 frames per second
//
// A ride fails when a wheel ends up indoors, in water, in a stair pit, below the ground or inside a solid part.
import * as THREE from 'three';
import { loadWorld } from './world.mjs';
import { BikeBody, WHEELBASE, CRUISE, SPRINT } from '../../src/player/bike.js';
import { Body } from '../../src/player/body.js';
import { SURFACE } from '../../src/world/surface.js';
import { wrongSpot } from '../../src/player/safe.js';
import { getOffSpot, callSpot, axisDistance } from '../../src/player/riding.js';
import { RADIUS } from '../../src/player/body.js';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : +args[i + 1]; };
const tests = args.filter((a, i) => !a.startsWith('--') && !(i && args[i - 1].startsWith('--') && args[i - 1] !== '--campus'));
const want = t => !tests.length || tests.includes(t);
const only = args.includes('--model') ? args[args.indexOf('--model') + 1] : null;
const DT = 1 / 60, DEG = 180 / Math.PI;
const fails = [];
let rand = opt('--seed', 1) >>> 0 || 1;
const random = () => ((rand = (rand * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const at = b => `(${b.pos.x.toFixed(2)}, ${b.pos.y.toFixed(2)}, ${b.pos.z.toFixed(2)})`;

// ------------------------------------------------------------------ flat

if (want('flat')) {
  const classes = Object.keys(SURFACE);
  const flat = cls => ({
    ground: { classes }, campus: { x0: -1e6, x1: 1e6, z0: -1e6, z1: 1e6 }, terrain: { surfaceAt: () => 0, holes: [] },
    classAt: () => classes.indexOf(cls), isWater: () => false, isInside: () => false, support: () => 0, pushOut: () => 0,
    headroom: () => Infinity, indoors: () => false,
  });
  const ride = (cls, w, secs, until) => {
    const b = new BikeBody(flat(cls)); b.place(0, 0, 0, 0);
    let t = 0;
    for (; t < secs; t += DT) { b.update(DT, w); if (until?.(b, t)) break; }
    return { b, t };
  };
  const check = (ok, what) => { if (!ok) fails.push(`flat: ${what}`); return ok ? '' : '  OUT OF TOLERANCE'; };
  const at5 = ride('asphalt', { push: 1, steer: 0, run: false }, 30, b => b.v >= 5).t;
  console.log(`0 to 5 m/s on asphalt: ${at5.toFixed(2)} s${check(at5 >= 3.5 && at5 <= 4.5, `0 to 5 m/s took ${at5.toFixed(2)} s (3.5-4.5)`)}`);
  console.log('top speed after 40 s (cruise / sprint), m/s:');
  for (const c of ['asphalt', 'paving', 'path', 'sett', 'gravel', 'dirt', 'lawn', 'meadow', 'field', 'wood']) {
    const cruise = ride(c, { push: 1, steer: 0, run: false }, 40).b.v, sprint = ride(c, { push: 1, steer: 0, run: true }, 40).b.v;
    const tol = c === 'asphalt' ? check(Math.abs(cruise - CRUISE) <= 0.05 && Math.abs(sprint - SPRINT) <= 0.05, `asphalt cruise ${cruise.toFixed(2)} / sprint ${sprint.toFixed(2)}`) : '';
    console.log(`  ${c.padEnd(8)} ${cruise.toFixed(2)} / ${sprint.toFixed(2)}${tol}`);
  }
  for (const [name, w] of [['brake', -1], ['coast', 0]]) {
    const b = new BikeBody(flat('asphalt')); b.place(0, 0, 0, 0); b.v = 5.5;
    let t = 0;
    for (; t < 120 && b.v > (w ? 0.05 : 1); t += DT) b.update(DT, { push: w, steer: 0, run: false });
    const d = -b.pos.z;
    console.log(`${name} from 5.5 m/s on asphalt to ${w ? 'a stop' : '1 m/s'}: ${d.toFixed(1)} m in ${t.toFixed(1)} s${w ? check(d <= 4.5, `braking took ${d.toFixed(2)} m (at most 4.5)`) : ''}`);
  }
  console.log('full lock (radius, lean):');
  for (const v of [1.5, 3, 4.5, 5.5, 7]) {
    const b = new BikeBody(flat('asphalt')); b.place(0, 0, 0, 0); b.v = v;
    let lean = 0;
    for (let t = 0; t < 4; t += DT) { const keep = b.v; b.update(DT, { push: 0, steer: 1, run: false }); b.v = keep; lean = Math.max(lean, Math.abs(b.lean)); }
    const r = v / b.rate;
    const tol = check(lean * DEG <= 26, `lean ${(lean * DEG).toFixed(1)} degrees at ${v} m/s`) + (v === 5.5 ? check(r >= 6 && r <= 8, `radius ${r.toFixed(1)} m at 5.5 m/s (6-8)`) : '');
    console.log(`  ${v} m/s: ${r.toFixed(1)} m, ${(b.lean * DEG).toFixed(0)} degrees${tol}`);
  }
}

// ------------------------------------------------------------------ the campus

const needWorld = ['approach', 'stairs', 'water', 'random', 'mount', 'determinism'].some(want);
const { world, terrain, manifest, models, holes } = needWorld ? (() => { const t0 = performance.now(), w = loadWorld(); console.log(`\ncollision world: ${(performance.now() - t0).toFixed(0)} ms, ${w.models.length} models`); return w; })() : {};
const inHole = (x, z) => holes.find(o => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1);

/** What is wrong with the bike where it stands, checked at each wheel at the height that wheel stands on. */
function wrong(b) {
  if (world.indoors(b.pos.x, b.pos.y + 0.9, b.pos.z)) return 'indoors';
  for (const [x, y, z] of b.wheels) {
    if (b.grounded && world.isWater(x, z) && y - terrain.surfaceAt(x, z) < 0.25) return 'in water';
    if (inHole(x, z)) return 'in a stair pit';
    if (y < terrain.surfaceAt(x, z) - 0.15) return `below the ground (${(terrain.surfaceAt(x, z) - y).toFixed(2)})`;
    const up = world.headroom(x, y + 0.05, z, 0.6);
    if (b.grounded && up > 0.1 && up < 0.6 && world.hitNormal.y > 0) return `inside a solid part (${up.toFixed(2)})`;
  }
  return null;
}

/** A bike standing near x, z (null if there is no room within a few metres). */
function bikeNear(x, z, yaw) {
  const b = new BikeBody(world), s = b.findSpot(x, z, yaw, 6);
  if (!s) return null;
  b.place(s.x, s.y, s.z, s.yaw);
  return b;
}

const ride = (b, w, secs, each) => { for (let t = 0; t < secs; t += DT) { b.update(DT, typeof w === 'function' ? w(t) : w); if (each?.(t)) return true; } return false; };

/**
 * Whether a stopped bike can get going again: pedal at full lock either way (or straight) for two seconds, or first back
 * up for two seconds with the bars turned the other way (a three-point turn); one of them must take it a metre from
 * where it stood. If none does from its own heading, the rider may get off and turn it: the same from 8 headings where
 * it fits.
 */
function canRideAway(b) {
  const keep = { x: b.pos.x, y: b.pos.y, z: b.pos.z, yaw: b.yaw };
  const away = () => Math.hypot(b.pos.x - keep.x, b.pos.z - keep.z) > 1;
  const tryFrom = yaw => {
    for (const back of [false, true]) for (const steer of [0, -1, 1]) {
      b.place(keep.x, keep.y, keep.z, yaw);
      if (back) ride(b, { push: -1, steer: -steer, run: false, hop: false }, 2);
      if (ride(b, { push: 1, steer, run: false, hop: false }, 2, away)) return true;
    }
    return false;
  };
  let ok = tryFrom(keep.yaw) ? 'own' : null;
  for (let k = 1; k < 8 && !ok; k++) { const yaw = keep.yaw + k * Math.PI / 4; if (b.fits(keep.x, keep.y, keep.z, yaw) && tryFrom(yaw)) ok = 'turned'; }
  b.place(keep.x, keep.y, keep.z, keep.yaw);
  return ok;
}

const focus = needWorld ? models.filter(m => !only || m.id === only) : [];
if (only && !focus.length) throw new Error(`no model ${only}; try ${models.map(m => m.id).join(', ')}`);

// ------------------------------------------------------------------ approach

if (want('approach')) {
  let n = 0, turned = 0, none = 0;
  const t0 = performance.now();
  for (const m of focus) {
    const cx = (m.box.min.x + m.box.max.x) / 2, cz = (m.box.min.z + m.box.max.z) / 2, R = Math.hypot(m.box.max.x - m.box.min.x, m.box.max.z - m.box.min.z) / 2 + 10;
    for (let k = 0; k < 48; k++) {
      const a = k / 48 * Math.PI * 2, s = world.freeSpot(cx + Math.sin(a) * R, cz - Math.cos(a) * R, 0.6);
      const b = bikeNear(s.x, s.z, Math.atan2(cx - s.x, -(cz - s.z)));
      if (!b) { none++; continue; }
      n++;
      let bad = null;
      ride(b, t => {
        const yaw = Math.atan2(cx - b.pos.x, -(cz - b.pos.z)), d = Math.atan2(Math.sin(yaw - b.yaw), Math.cos(yaw - b.yaw));
        return { push: 1, steer: Math.max(-1, Math.min(1, d * 2)), run: true, hop: t % 2.5 < DT };
      }, R / 6 + 6, () => (bad = wrong(b)));
      if (bad) { fails.push(`approach ${m.id} ${k}: ${bad} at ${at(b)}`); continue; }
      const away = canRideAway(b);
      if (!away) fails.push(`approach ${m.id} ${k}: cannot ride away from ${at(b)}`);
      else if (away === 'turned') turned++;
    }
  }
  console.log(`approach: ${n} rides at ${focus.length} models (${none} starts without room), ${turned} rode away only after turning the bike; ${((performance.now() - t0) / 1000).toFixed(1)} s`);
}

// ------------------------------------------------------------------ stairs

if (want('stairs')) {
  let n = 0, stopped = 0;
  for (const h of holes) {
    const cx = (h.x0 + h.x1) / 2, cz = (h.z0 + h.z1) / 2;
    // from each side, at the middle and near both ends of that side, straight at the pit
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const f of [-0.35, 0, 0.35]) {
      const across = dx ? (h.z1 - h.z0) : (h.x1 - h.x0), half = dx ? (h.x1 - h.x0) / 2 : (h.z1 - h.z0) / 2;
      const sx = cx - dx * (half + 5) + (dz ? f * across : 0), sz = cz - dz * (half + 5) + (dx ? f * across : 0);
      const yaw = Math.atan2(dx, -dz), b = bikeNear(sx, sz, yaw);
      if (!b || Math.abs(Math.atan2(Math.sin(b.yaw - yaw), Math.cos(b.yaw - yaw))) > 0.5) continue;
      n++;
      let bad = null;
      ride(b, { push: 1, steer: 0, run: true, hop: false }, 5, () => (bad = wrong(b)));
      if (bad) fails.push(`stairs ${cx.toFixed(0)},${cz.toFixed(0)} from ${dx},${dz}: ${bad} at ${at(b)}`);
      else if (b.speed < 0.5) stopped++;
    }
  }
  console.log(`stairs: ${n} rides at ${holes.length} stair pits, ${stopped} stopped before them (the rest went past or around)`);
}

// ------------------------------------------------------------------ water

if (want('water')) {
  // water cells with a paved cell beside them: where roads and paths meet the streams (bridges, fords, banks)
  const g = world.ground, cls = g.classes, paved = new Set(['asphalt', 'paving', 'path', 'parking', 'slab', 'sett', 'darksett', 'redpaver', 'darkpaver', 'greypaver', 'gravel', 'dirt'].map(c => cls.indexOf(c)));
  const c = manifest.campus, spots = [];
  for (let j = 1; j < g.nz - 1; j += 2) for (let i = 1; i < g.nx - 1; i += 2) {
    if (g.data[(j * g.nx + i) * 2] !== g.water) continue;
    for (const [di, dj] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) {
      const ii = i + di, jj = j + dj;
      if (ii < 0 || jj < 0 || ii >= g.nx || jj >= g.nz || !paved.has(g.data[(jj * g.nx + ii) * 2])) continue;
      const x = g.x0 + (i + 0.5) * g.res, z = g.z0 + (j + 0.5) * g.res;
      if (x > c.x0 + 5 && x < c.x1 - 5 && z > c.z0 + 5 && z < c.z1 - 5) spots.push({ x, z, dx: Math.sign(di), dz: Math.sign(dj) });          // (dx, dz): towards the paved side
    }
  }
  // spread over the campus: at most one per 6 m cell
  const seen = new Set(), pick = spots.filter(s => { const k = `${Math.floor(s.x / 6)},${Math.floor(s.z / 6)}`; if (seen.has(k)) return false; seen.add(k); return true; });
  let n = 0, crossed = 0, stopped = 0;
  for (const s of pick) {
    const sx = s.x + s.dx * 4, sz = s.z + s.dz * 4, yaw = Math.atan2(-s.dx, s.dz), b = bikeNear(sx, sz, yaw);
    if (!b || Math.hypot(b.pos.x - sx, b.pos.z - sz) > 2) continue;
    n++;
    let bad = null, over = false;
    ride(b, { push: 1, steer: 0, run: false, hop: false }, 3, () => { over ||= world.isWater(b.pos.x, b.pos.z); return (bad = wrong(b)); });
    if (bad) fails.push(`water at ${s.x.toFixed(1)},${s.z.toFixed(1)}: ${bad} at ${at(b)}`);
    else if (over) crossed++; else if (b.speed < 0.3) stopped++;
  }
  console.log(`water: ${n} rides at ${pick.length} places where paving meets water; ${stopped} stopped at the bank, ${crossed} on a bridge over it`);
}

// ------------------------------------------------------------------ random rides

if (want('random')) {
  const runs = opt('--runs', 300), c = manifest.campus;
  const spawn = { box: new THREE.Box3(new THREE.Vector3(230, 0, -300), new THREE.Vector3(300, 0, -230)) };
  const campus = { box: new THREE.Box3(new THREE.Vector3(c.x0 + 20, 0, c.z0 + 20), new THREE.Vector3(c.x1 - 20, 0, c.z1 - 20)) };
  const places = args.includes('--campus') ? [campus] : [spawn, ...focus];
  const reasons = {}, surf = {};
  let skipped = 0, steps = 0, bonks = 0, stuck = 0, pedal = 0, dist = 0, ms = 0;
  for (let r = 0; r < runs; r++) {
    const box = places[r % places.length].box.clone().expandByVector(new THREE.Vector3(20, 0, 20));
    const s = world.freeSpot(box.min.x + random() * (box.max.x - box.min.x), box.min.z + random() * (box.max.z - box.min.z), 0.6);
    const b = bikeNear(s.x, s.z, random() * Math.PI * 2);
    if (!b) { skipped++; continue; }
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
      const cv = b.surface(b.pos.x, b.pos.z); surf[cv] = (surf[cv] ?? 0) + 1;
      if (b.bonk > 2.5) bonks++;
      if (w.push > 0) { pedal++; if (b.speed < 0.5 && t > 2) { stuck++; slow += DT; const why = b.stopped ?? (b.hit > 1e-3 ? 'wall' : b.v < 0 ? 'rolling back' : 'starting'); reasons[why] = (reasons[why] ?? 0) + 1; } else slow = 0; }
      // stuck while pedalling: what a player does next, turn the bars and back up
      if (slow > 1.5) { w.steer = -Math.sign(w.steer || 1); w.push = -1; next = t + 1; slow = 0; }
      bad = wrong(b);
      hist.push(`${t.toFixed(2)} pos ${b.pos.x.toFixed(2)} ${b.pos.y.toFixed(2)} ${b.pos.z.toFixed(2)} yf ${b.yf.toFixed(2)} yr ${b.yr.toFixed(2)} v ${b.v.toFixed(2)} ${b.grounded ? '' : 'air'} hit ${(b.hit ?? 0).toFixed(3)} ${b.stopped ?? ''} steer ${w.steer.toFixed(2)} push ${w.push}`);
      if (hist.length > (opt("--trace", 0) ? 60 : 1)) hist.shift();
    }
    if (bad && fails.length < opt('--trace', 0)) console.log(`ride ${r}: ${bad}\n  ` + hist.join('\n  '));
    if (bad) fails.push(`random ${r}: ${bad} at ${at(b)}`);
  }
  console.log(`random: ${runs} rides of 20 s${args.includes('--campus') ? ' anywhere on the campus' : ''}, ${(dist / 1000).toFixed(1)} km, ${steps} frames, ${(ms / steps * 1000).toFixed(0)} µs a frame (2 steps of 1/120 s)`);
  console.log(`no room for a bike at ${skipped} starts; crashes (more than 2.5 m/s lost at once): ${bonks}; stuck while pedalling: ${(stuck / Math.max(1, pedal) * 100).toFixed(1)} % of pedalling frames`);
  console.log('stuck frames by cause:', JSON.stringify(reasons));
  console.log('ground covers ridden (share of frames):', Object.entries(surf).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k} ${(v / steps * 100).toFixed(0)}%`).join(', '));
}

// ------------------------------------------------------------------ getting off, calling the bike

/** Whether the walker can walk away: eight directions for a second each (as in walk.mjs). */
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

if (want('mount')) {
  const c = manifest.campus, n = opt('--spots', 1000);
  const anywhere = () => world.freeSpot(c.x0 + 20 + random() * (c.x1 - c.x0 - 40), c.z0 + 20 + random() * (c.z1 - c.z0 - 40), 0.6);
  // getting off: a bike at a random spot, ridden for a moment (so it stands where riding takes it), then the walker
  const sides = { 1: 0, '-1': 0, 0: 0, free: 0 };
  let off = 0;
  for (let i = 0; i < n; i++) {
    const s = i % 2 ? anywhere() : (() => { const m = focus[i % focus.length].box; return world.freeSpot(m.min.x - 10 + random() * (m.max.x - m.min.x + 20), m.min.z - 10 + random() * (m.max.z - m.min.z + 20), 0.6); })();
    const b = bikeNear(s.x, s.z, random() * Math.PI * 2);
    if (!b) continue;
    ride(b, { push: 1, steer: random() * 2 - 1, run: false, hop: false }, random() * 2);
    ride(b, { push: -1, steer: 0, run: false, hop: false }, 1.5, () => b.speed < 0.05);
    off++;
    let spot = getOffSpot(world, b);
    if (spot) sides[spot.side]++;
    else { spot = world.freeSpot(b.pos.x, b.pos.z); sides.free++; }    // as the player does when no side is free
    const w = new Body(world);
    w.place(spot.x, spot.y, spot.z, b.yaw);
    for (let k = 0; k < 6; k++) w.update(1 / 60, { x: 0, z: 0, run: false, jump: false });
    const bad = wrongSpot(world, w);
    if (bad) fails.push(`get off ${i}: the walker is ${bad} at (${spot.x.toFixed(2)}, ${spot.z.toFixed(2)}), bike at ${at(b)}`);
    else if (!free(w)) fails.push(`get off ${i}: the walker cannot walk away from (${spot.x.toFixed(2)}, ${spot.z.toFixed(2)})`);
  }
  console.log(`get off: ${off} spots; left ${sides[1]}, right ${sides[-1]}, behind ${sides[0]}, nearest free spot ${sides.free}`);
  // calling the bike
  let called = 0, none = 0, far = 0;
  const bike = new BikeBody(world);
  for (let i = 0; i < n; i++) {
    const s = i % 2 ? anywhere() : (() => { const m = focus[i % focus.length].box; return world.freeSpot(m.min.x - 10 + random() * (m.max.x - m.min.x + 20), m.min.z - 10 + random() * (m.max.z - m.min.z + 20)); })();
    const yaw = random() * Math.PI * 2, spot = callSpot(bike, s, yaw);
    if (!spot) { none++; continue; }
    called++;
    if (Math.hypot(spot.x - s.x, spot.z - s.z) > 3) far++;
    if (!bike.fits(spot.x, spot.y, spot.z, spot.yaw)) fails.push(`call ${i}: the bike does not fit at (${spot.x.toFixed(2)}, ${spot.z.toFixed(2)})`);
    const d = axisDistance(s.x, s.z, spot, spot.yaw);
    if (d < RADIUS + 0.3) fails.push(`call ${i}: the bike stands ${d.toFixed(2)} m from the walker`);
  }
  console.log(`call the bike: ${called} of ${n} spots (${none} without room within 12 m), ${far} more than 3 m from the walker`);
}

// ------------------------------------------------------------------ determinism

if (want('determinism')) {
  const plan = [];                                    // input changes on whole sixths of a second, as frames at 30, 60, 144 fps all land there
  for (let t = 0; t < 20; t += 1 / 6) plan.push({ push: random() < 0.15 ? -1 : 1, steer: Math.round((random() * 2 - 1) * 4) / 4, run: random() < 0.4, hop: random() < 0.05 });
  const ends = [30, 60, 144].map(fps => {
    const b = bikeNear(243, -268, -Math.PI / 2);
    const per = fps / 6;
    for (let f = 0; f < 20 * fps; f++) {
      const w = plan[Math.floor(f / per)], first = f % per === 0;
      b.update(1 / fps, { ...w, hop: w.hop && first });
    }
    return { fps, x: b.pos.x, y: b.pos.y, z: b.pos.z, yaw: b.yaw };
  });
  const d = Math.max(...ends.map(e => Math.hypot(e.x - ends[0].x, e.y - ends[0].y, e.z - ends[0].z)));
  console.log(`determinism: ends ${ends.map(e => `${e.fps} fps (${e.x.toFixed(3)}, ${e.z.toFixed(3)})`).join(', ')}; largest difference ${(d * 1000).toFixed(3)} mm`);
  if (d > 1e-3) fails.push(`determinism: the ends differ by ${(d * 1000).toFixed(1)} mm`);
}

console.log(fails.length ? `\n${fails.length} problems:\n${fails.slice(0, 40).join('\n')}${fails.length > 40 ? `\n... and ${fails.length - 40} more` : ''}` : '\nno problems');
process.exitCode = fails.length ? 1 : 0;
