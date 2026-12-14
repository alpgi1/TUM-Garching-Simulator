// swing.mjs: swings the player over the baked campus in Node, without a GPU, and reports where it goes wrong.
//
//   node tools/check/swing.mjs [places] [chains] [random] [--runs 300] [--seed 1] [--show n (print random run n)]
//   node tools/check/swing.mjs trace --x 79 --z -230 --yaw 0 --pitch 10 [--hold 2] [--keys w] [--chain 3]
//
// The same Body, Swing and CollisionWorld as in the browser (?swing), fed from data/pack; tree trunks are left out.
//
//   places   at every place in the manifest, looking in 12 directions: shoot a web, swing for a while holding W, let go,
//            fly and land
//   chains   from the places, five webs in a row, each shot along the way it flies (Spider-Man down a street)
//   random   anywhere near a building: random aim, keys (W, A, D, Shift), hold times, jumps off the web, chains
//
// A run fails when the player ends up indoors, under a solid part, inside a wall, below the ground, with a broken number,
// does not come down within 20 s of letting go, or cannot walk away from where it lands.
import * as THREE from 'three';
import { loadWorld } from './world.mjs';
import { Body, HEIGHT, RADIUS } from '../../src/player/body.js';
import { Swing, WEB } from '../../src/player/swing.js';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : +args[i + 1]; };
const tests = args.filter((a, i) => !a.startsWith('--') && !(i && args[i - 1].startsWith('--')));
const want = t => !tests.length || tests.includes(t);
const { world, terrain, manifest, holes } = loadWorld();
const DEG = Math.PI / 180, DT = 1 / 60;

// ------------------------------------------------------------------ checks (as in walk.mjs, and inside walls)

const inHole = (x, z) => holes.find(o => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1);
const _t = new THREE.Vector3();

function wrong(b) {
  const { x, y, z } = b.pos;
  if (![x, y, z, b.vel.x, b.vel.y, b.vel.z].every(Number.isFinite)) return 'not a number';
  if (world.indoors(x, y + 0.9, z)) return 'indoors';
  const h = inHole(x, z);
  if (h && y < h.floor - 0.05) return `below the landing (${y.toFixed(2)} < ${h.floor.toFixed(2)})`;
  if (!h && y < terrain.surfaceAt(x, z) - 0.15) return `below the ground (${(terrain.surfaceAt(x, z) - y).toFixed(2)} m)`;
  const up = world.headroom(x, y + 0.05, z, 0.6);
  if (b.grounded && up > 0.1 && up < 0.6 && world.hitNormal.y > 0) return `inside a solid part (${(up + 0.05).toFixed(2)} m)`;
  if (b.grounded && b.floor(x, z, y + 0.05) < y - 0.3) return 'standing on air';
  // into a wall: the body's own capsule would be pushed out by more than 10 cm
  _t.copy(b.pos);
  const deep = world.pushOut(_t, RADIUS, y + 0.3, y + HEIGHT);
  if (deep > 0.1 && !b.web?.climbing) return `${deep.toFixed(2)} m into a wall`;
  return null;
}

function free(b) {
  const keep = b.pos.clone(), yaw = b.yaw;
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2;
    b.place(keep.x, keep.y, keep.z, yaw);
    for (let i = 0; i < 60; i++) b.update(DT, { x: Math.sin(a), z: -Math.cos(a), run: false, jump: false });
    if (Math.hypot(b.pos.x - keep.x, b.pos.z - keep.z) > 0.3) { b.place(keep.x, keep.y, keep.z, yaw); return true; }
  }
  b.place(keep.x, keep.y, keep.z, yaw);
  return false;
}

let rand = opt('--seed', 1) >>> 0 || 1;
const random = () => ((rand = (rand * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const fails = [], stats = { runs: 0, webs: 0, missed: 0, steps: 0, top: 0, fastest: 0, far: 0, roofs: 0, ends: {}, kinds: {} };
const report = (test, what, b) => fails.push(`${test}: ${what} at (${b.pos.x.toFixed(2)}, ${b.pos.y.toFixed(2)}, ${b.pos.z.toFixed(2)})`);

// ------------------------------------------------------------------ the player, driven

function player(x, z, yaw) {
  const s = world.freeSpot(x, z), b = new Body(world);
  b.web = new Swing(world);
  b.place(s.x, s.y, s.z, yaw);
  return b;
}

/** The follow camera, roughly: behind the player at its heading and pitch, 3.7 m back. */
function camera(b, yaw, pitch) {
  const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
  const eye = b.pos.clone(); eye.y += 1.5;
  eye.addScaledVector(dir, -3.7);
  return { eye, dir };
}

/** Shoots a web along the camera; true if it stuck. */
function shoot(b, yaw, pitch) {
  const { eye, dir } = camera(b, yaw, pitch), a = b.web.find(eye, dir, b);
  if (!a) { stats.missed++; return false; }
  b.web.attach(b, a);
  stats.webs++; stats.kinds[a.kind] = (stats.kinds[a.kind] || 0) + 1;
  return true;
}

/**
 * Runs a plan: a list of { aim: [yaw, pitch] | 'ahead', hold: s, keys: { x, z, run }, jump, after: s } entries. Each
 * shoots a web (if it can), holds it, lets go (jumping off if asked) and flies for `after` seconds. Then the player has
 * 20 s to come down, and must be able to walk away. Returns the problem, or null.
 */
function run(name, b, plan, trace = false) {
  stats.runs++;
  const start = b.pos.clone();
  let bad = null, t = 0;
  const tick = keys => {
    b.update(DT, { x: keys?.x ?? 0, z: keys?.z ?? 0, run: !!keys?.run, jump: false });
    t += DT; stats.steps++;
    stats.top = Math.max(stats.top, b.pos.y - terrain.surfaceAt(b.pos.x, b.pos.z));
    stats.fastest = Math.max(stats.fastest, b.vel.length());
    if (trace && Math.round(t * 60) % 6 === 0) console.log(t.toFixed(2), b.pos.toArray().map(v => v.toFixed(2)).join(' '), `v ${b.vel.length().toFixed(1)}`, b.web.on ? `web ${b.web.len.toFixed(1)}${b.web.taut ? ' taut' : ''}${b.web.climbing ? ' climb' : ''}` : b.flying ? 'fly' : b.grounded ? (b.carry ? 'carry' : 'ground') : 'air', wrong(b) ?? '');
    bad ??= wrong(b);
  };
  for (const p of plan) {
    if (bad) break;
    let yaw, pitch;
    if (p.aim === 'ahead') { yaw = b.speed > 1 ? Math.atan2(b.vel.x, -b.vel.z) : b.yaw; pitch = 0.1; }
    else [yaw, pitch] = p.aim;
    if (!shoot(b, yaw, pitch)) { for (let i = 0; i < 30 && !bad; i++) tick(p.keys); continue; }
    if (trace) console.log(`web: ${b.web.kind} at ${b.web.anchor.toArray().map(v => v.toFixed(1)).join(' ')}, ${b.web.len.toFixed(1)} m, reels to ${b.web.target.toFixed(1)}`);
    for (let h = 0; h < p.hold && b.web.on && !bad; h += DT) tick(p.keys);
    if (b.web.on) b.web.release(b, !!p.jump);
    for (let a = 0; a < (p.after ?? 0) && !bad; a += DT) tick(p.keys);
    for (let a = 0; a < 1 && b.web.climbing && !bad; a += DT) tick(p.keys);   // a climb onto a roof finishes by itself
    stats.ends[b.web.ended] = (stats.ends[b.web.ended] || 0) + 1;
  }
  // down again
  for (let d = 0; d < 20 && !bad && !(b.grounded && !b.web.on && !b.carry); d += DT) tick(null);
  if (!bad && !(b.grounded && !b.web.on)) bad = 'did not come down';
  for (let d = 0; d < 1 && !bad; d += DT) tick(null);           // and stands
  if (bad) { report(name, bad, b); return bad; }
  if (!free(b)) { report(name, 'cannot walk away', b); return 'stuck'; }
  const ground = terrain.surfaceAt(b.pos.x, b.pos.z);
  if (b.pos.y > ground + 2.5) stats.roofs++;
  stats.far = Math.max(stats.far, Math.hypot(b.pos.x - start.x, b.pos.z - start.z));
  if (trace) console.log(`down at ${b.pos.toArray().map(v => v.toFixed(2)).join(' ')} (${(b.pos.y - ground).toFixed(1)} m above the ground), ${Math.hypot(b.pos.x - start.x, b.pos.z - start.z).toFixed(1)} m from the start`);
  return null;
}

const W = yaw => ({ x: Math.sin(yaw), z: -Math.cos(yaw) });

// ------------------------------------------------------------------ trace: one run, printed

if (tests.includes('trace')) {
  const yaw = opt('--yaw', 0) * DEG, pitch = opt('--pitch', 10) * DEG, keys = args.includes('--keys') ? W(yaw) : null;
  if (keys && args[args.indexOf('--keys') + 1].includes('shift')) keys.run = true;
  const b = player(opt('--x', 79), opt('--z', -230), yaw), plan = [{ aim: [yaw, pitch], hold: opt('--hold', 2), keys, jump: args.includes('--jump'), after: 0.5 }];
  for (let i = 1; i < opt('--chain', 1); i++) plan.push({ aim: 'ahead', hold: opt('--hold', 2), keys, after: 0.4 });
  console.log(run('trace', b, plan, true) ?? 'ok');
}

// ------------------------------------------------------------------ places

const places = manifest.places;
if (want('places') && !tests.includes('trace')) {
  for (const pl of places) for (let k = 0; k < 12; k++) {
    const yaw = k / 12 * Math.PI * 2, b = player(pl.x, pl.z, yaw);
    run(`${pl.id} ${k * 30}°`, b, [{ aim: [yaw, 0.15], hold: 1.5 + (k % 3), keys: W(yaw), after: 0 }]);
  }
  console.log(`places: ${places.length * 12} runs`);
}

// ------------------------------------------------------------------ chains

if (want('chains') && !tests.includes('trace')) {
  for (const pl of places) for (let k = 0; k < 4; k++) {
    const yaw = (k / 4 + 0.125) * Math.PI * 2, b = player(pl.x, pl.z, yaw);
    const plan = [{ aim: [yaw, 0.2], hold: 1.6, keys: W(yaw), after: 0.35 }];
    for (let i = 0; i < 4; i++) plan.push({ aim: 'ahead', hold: 1.2, keys: null, after: 0.35, jump: i === 3 });
    run(`chain ${pl.id} ${k}`, b, plan);
  }
  console.log(`chains: ${places.length * 4} runs`);
}

// ------------------------------------------------------------------ random

if (want('random') && !tests.includes('trace')) {
  const runs = opt('--runs', 300);
  for (let r = 0; r < runs; r++) {
    const pl = places[Math.floor(random() * places.length)];
    const yaw = random() * Math.PI * 2, b = player(pl.x + (random() - 0.5) * 80, pl.z + (random() - 0.5) * 80, yaw);
    const plan = [], n = 1 + Math.floor(random() * 4);
    for (let i = 0; i < n; i++) {
      const ky = yaw + (random() - 0.5) * 2, keys = random() < 0.7 ? { ...W(ky), run: random() < 0.25 } : null;
      plan.push({ aim: i ? (random() < 0.6 ? 'ahead' : [random() * Math.PI * 2, random() * 0.8]) : [yaw, random() * 0.7 - 0.1], hold: random() * 4, keys, jump: random() < 0.3, after: random() * 1.2 });
    }
    run(`random ${r}`, b, plan, r === opt('--show', -1));
  }
  console.log(`random: ${runs} runs`);
}

const pct = (a, b) => `${(100 * a / Math.max(1, b)).toFixed(0)}%`;
console.log(`\n${stats.runs} runs, ${stats.webs} webs (${pct(stats.webs, stats.webs + stats.missed)} of the shots stuck: ${Object.entries(stats.kinds).map(([k, v]) => `${v} ${k}`).join(', ')}), ` +
  `${(stats.steps * DT / 60).toFixed(0)} min simulated`);
console.log(`webs ended: ${Object.entries(stats.ends).map(([k, v]) => `${v} ${k}`).join(', ')}; ${stats.roofs} runs ended on a roof or higher ground`);
console.log(`highest ${stats.top.toFixed(1)} m above the ground, fastest ${stats.fastest.toFixed(1)} m/s, furthest ${stats.far.toFixed(0)} m from the start (web range ${WEB.range} m)`);
console.log(fails.length ? `\n${fails.length} problems:\n${fails.slice(0, 40).join('\n')}${fails.length > 40 ? '\n...' : ''}` : '\nno problems');
process.exitCode = fails.length ? 1 : 0;
