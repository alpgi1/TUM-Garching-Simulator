// slide.mjs: the slide record (batch 6) in Node, without a GPU: the hall's inside walked, the slides ridden, the records
// and the sounds' logic. Reports what goes wrong.
//
//   node tools/check/slide.mjs [ride] [routes] [edges] [random] [bike] [records] [sounds] [--runs 120] [--seed 1] [--trace n]
//
//   ride      both slides ridden by SlideRide (src/player/slide.js) with each control held all the way: the times, the
//             speeds and the push of the wall must stay in the ranges of docs/plans/6-slide.md; the two slides must take
//             the same time; where the mat stops on the floor a walker must be able to stand up and walk away
//   routes    from each way into the hall (the north porch, the west porch, the east door) to each stair, up it over
//             the bridges to the slide's platform, and back down and out again
//   edges     running and jumping at every edge a walker could fall from: the galleries' railings on all three upper
//             floors, both sides of the bridges, the stairs' sides, the platforms; nobody may fall or get stuck
//   random    runs of 12 s with random turns, runs and jumps from random spots on the floor, the galleries and the
//             bridges (as in tools/check/walk.mjs, random): nobody ends up indoors, inside a solid part, on air, falls
//             (lands more than 2.6 m below where it jumped or stepped off: a jump down a flight is no fall), or cannot
//             walk away
//   bike      the bike at the foot of every flight, pedalling up it: it must stay on the hall's floor
//   records   the local records (src/ui/slide.js, Records) with a stand-in for localStorage
//   sounds    the slides' sound logic (src/audio/slide.js): silent when not sliding, rising with speed
import * as THREE from 'three';
import { loadWorld } from './world.mjs';
import { buildMagistrale } from '../../src/autumn/magistrale.js';
import { Body } from '../../src/player/body.js';
import { BikeBody } from '../../src/player/bike.js';
import { wrongSpot } from '../../src/player/safe.js';
import { SlideRide, rideTime, MU_FLOOR } from '../../src/player/slide.js';
import { Records } from '../../src/ui/slide.js';
import { SlideLogic } from '../../src/audio/slide.js';
import {
  NF, SF, southV, GW, FLOOR, LEVELS, N_EDGE, S_EDGE, S_WEST, N_EAST, BRIDGES, STAIRS, SLIDES, PLATFORMS, slidePath, sampleAt, platformSpot,
} from '../../src/world/magistrale.js';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : +args[i + 1]; };
// --furnished is a switch, all other options take a value.
const tests = args.filter((a, i) => !a.startsWith('--') && !(i && args[i - 1].startsWith('--') && args[i - 1] !== '--furnished'));
const want = t => !tests.length || tests.includes(t);
const DT = 1 / 60;
const fails = [];
let rand = opt('--seed', 1) >>> 0 || 1;
const random = () => ((rand = (rand * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const at = b => { const [u, v] = NF.l(b.pos.x, b.pos.z); return `(u ${u.toFixed(2)}, v ${v.toFixed(2)}, y ${b.pos.y.toFixed(2)})`; };

const needWorld = ['routes', 'edges', 'random', 'bike', 'ride'].some(want);
const { world } = needWorld ? loadWorld() : {};
if (needWorld && args.includes('--furnished')) buildMagistrale(new THREE.Group(), world);
const wrong = b => wrongSpot(world, b);

/** Whether the body can still walk away: tries eight directions for a second each (as walk.mjs). */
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

/** A body standing at north frame (u, v), on whatever is under level + 0.3. */
function bodyAt(u, v, level) {
  const [x, z] = NF.w(u, v), b = new Body(world);
  b.place(x, world.support(x, z, level + 0.3), z, 0);
  return b;
}
/** World direction { x, z } of a north frame direction (du, dv). */
const dirN = (du, dv) => { const [x0, z0] = NF.w(0, 0), [x1, z1] = NF.w(du, dv), l = Math.hypot(x1 - x0, z1 - z0); return { x: (x1 - x0) / l, z: (z1 - z0) / l }; };
const dirS = (du, dv) => { const [x0, z0] = SF.w(0, 0), [x1, z1] = SF.w(du, dv), l = Math.hypot(x1 - x0, z1 - z0); return { x: (x1 - x0) / l, z: (z1 - z0) / l }; };

// ------------------------------------------------------------------ ride

if (want('ride')) {
  console.log('ride (held all the way; time to the trough\'s end, speed there, top speed, most push of the wall, slide out):');
  const free0 = [];
  for (let i = 0; i < SLIDES.length; i++) {
    const p = slidePath(i, 0.05);
    console.log(`  ${SLIDES[i].id}: ${p.length.toFixed(2)} m of line, tube ${p.mouth.toFixed(2)} m, drop ${p.top.H.toFixed(2)} m over ${p.top.D.toFixed(2)} m, ${p.top.slope.toFixed(1)} deg at the top`);
    const runs = {};
    for (const [name, c] of [['as it comes', {}], ['lying back', { back: true }], ['braking', { brake: true }], ['leaning left', { lean: -1 }], ['leaning right', { lean: 1 }]]) {
      const r = runs[name] = rideTime(i, c, { path: p });
      console.log(`    ${name.padEnd(14)} ${r.time.toFixed(2)} s  ${r.endSpeed.toFixed(2)} m/s  top ${r.vmax.toFixed(2)} m/s  ${r.gmax.toFixed(2)} g  out ${r.slideOut.toFixed(2)} m`);
      if (r.gmax > 3) fails.push(`ride ${SLIDES[i].id} ${name}: ${r.gmax.toFixed(2)} g`);
      if (r.vmax > 13) fails.push(`ride ${SLIDES[i].id} ${name}: top speed ${r.vmax.toFixed(2)} m/s`);
    }
    const r = runs['as it comes'], b = runs['lying back'], k = runs.braking;
    free0.push(r.time);
    if (r.time < 4 || r.time > 6.5) fails.push(`ride ${SLIDES[i].id}: ${r.time.toFixed(2)} s as it comes (4-6.5 s)`);
    if (!(b.time < r.time)) fails.push(`ride ${SLIDES[i].id}: lying back is not faster`);
    if (!(k.time > r.time + 2)) fails.push(`ride ${SLIDES[i].id}: braking does not slow the ride`);
    if (r.slideOut > 5) fails.push(`ride ${SLIDES[i].id}: slides ${r.slideOut.toFixed(2)} m over the floor`);
    // the push off with Shift: a little faster; with the time kept to the hundredth, the clock starts at the push
    const hard = rideTime(i, {}, { path: p, push: true });
    if (!(hard.time <= r.time)) fails.push(`ride ${SLIDES[i].id}: the hard push is not faster`);
    // where the fastest run stops on the floor: a walker can stand up there and walk away
    const q = sampleAt(p, p.end), h = Math.hypot(q.tx, q.tz);
    for (const out of [0, b.slideOut, r.slideOut]) {
      const x = q.x + q.tx / h * out, z = q.z + q.tz / h * out, w = new Body(world);
      w.place(x, world.support(x, z, q.y + 0.3), z, Math.atan2(q.tx, -q.tz));
      const bad = wrong(w);
      if (bad || Math.abs(w.pos.y - FLOOR) > 0.1) fails.push(`ride ${SLIDES[i].id}: standing up ${out.toFixed(1)} m after the trough: ${bad ?? `at ${w.pos.y.toFixed(2)}`}`);
      else if (!free(w)) fails.push(`ride ${SLIDES[i].id}: cannot walk away ${out.toFixed(1)} m after the trough`);
    }
    // frame rate: the same ride at 30 and 144 steps a second
    const t30 = rideTime(i, {}, { path: p, dt: 1 / 30 }).time, t144 = rideTime(i, {}, { path: p, dt: 1 / 144 }).time;
    if (Math.abs(t30 - t144) > 0.05) fails.push(`ride ${SLIDES[i].id}: ${t30.toFixed(3)} s at 30 fps, ${t144.toFixed(3)} s at 144 fps`);
    console.log(`    at 30 / 144 steps a second: ${t30.toFixed(3)} / ${t144.toFixed(3)} s; floor friction ${MU_FLOOR}`);
  }
  if (Math.abs(free0[0] - free0[1]) > 0.05) fails.push(`ride: the slides differ by ${Math.abs(free0[0] - free0[1]).toFixed(2)} s`);
  // the trough's wall: a hard lean never rolls the rider over its rim
  const r = new SlideRide(slidePath(0, 0.05));
  r.push(true);
  let roll = 0;
  while (r.phase === 'tube' || r.phase === 'trough') { r.step(1 / 120, { lean: 1, back: true }); if (r.phase === 'trough') roll = Math.max(roll, Math.abs(r.roll)); }
  if (roll > 1.0) fails.push(`ride: rolls ${(roll * 180 / Math.PI).toFixed(0)} deg up the trough's wall`);
  console.log(`  most roll in the trough, leaning hard: ${(roll * 180 / Math.PI).toFixed(0)} deg`);
}

// ------------------------------------------------------------------ routes

/** Walk a north frame path [[u, v], ...] from its first point (standing on whatever is under `level` + 0.3). */
function follow(b, pts, run, test) {
  let i = 0, bad = null, t = 0;
  for (; t < 240 && i < pts.length; t += DT) {
    const [x, z] = NF.w(...pts[i]), dx = x - b.pos.x, dz = z - b.pos.z, d = Math.hypot(dx, dz);
    if (d < (i < pts.length - 1 ? 0.35 : 0.2)) { i++; continue; }
    b.update(DT, { x: dx / d, z: dz / d, run, jump: false });
    bad ??= wrong(b);
  }
  if (bad) fails.push(`${test}: ${bad} at ${at(b)}`);
  if (i < pts.length) fails.push(`${test}: stuck at ${at(b)} on the way to (${pts[i].join(', ')})`);
  return { t, ok: !bad && i === pts.length };
}

const STAIR_PATHS = {
  west: [[-52, -1], [-49.8, -1], [-40, -1], [-39.3, -1], [-38, -1], [-30, -1], [-29.8, -1], [-28, -1], [-21, -1], [-20.1, -1], [-20.1, 1.5]],
  east: [[53, -4.3], [50.9, -4.4], [41.7, -4.9], [40.1, -5.0], [38.5, -5.1], [32.3, -5.4], [30.8, -5.5], [29.2, -5.6], [23.2, -6.0], [21.8, -6.0], [21.8, 3.5]],
};
// across the hall: north of the run-outs and the mats' table (the tubes come down to the floor in its middle)
const DOORS = {
  'north porch': { to: { west: [[57.8, -8], [20, -10.6], [-20, -10.6], [-52, -6], [-52, -1]], east: [[57.8, -8], [53, -4.3]] }, path: [[57.8, -22], [57.8, -15], [57.8, -8]] },
  'west porch': { to: { west: [[-70, -5], [-52, -1]], east: [[-70, -5], [-52, -8], [-20, -10.6], [20, -10.6], [45, -8], [53, -4.3]] }, path: [[-86, -6.6], [-79, -6.6], [-72, -6.6], [-70, -5]] },
  'east door': { to: { west: [[66, 4], [55, -9], [20, -10.6], [-20, -10.6], [-52, -6], [-52, -1]], east: [[66, 4], [53, -4.3]] }, path: [[80, 10], [74, 10], [66, 4]] },
};

if (want('routes')) {
  for (const [door, d] of Object.entries(DOORS)) {
    for (const [i, S] of SLIDES.entries()) {
      const test = `routes ${door} to the ${S.id} slide`, b = bodyAt(...d.path[0], 7);
      const [pu, pv] = NF.l(platformSpot(i).x, platformSpot(i).z);
      const up = [...d.path.slice(1), ...d.to[S.id].slice(1), ...STAIR_PATHS[S.id], [pu, pv]];
      const a = follow(b, up, true, `${test}, going up`);
      const top = b.pos.y;
      if (a.ok && Math.abs(top - LEVELS[2]) > 0.05) fails.push(`${test}: ended at ${top.toFixed(2)}, the platform is at ${LEVELS[2]}`);
      const c = a.ok ? follow(b, [...up.slice(0, -1)].reverse().concat([d.path[0]]), false, `${test}, going down`) : { t: 0, ok: false };
      console.log(`${test.padEnd(42)} up ${a.ok ? `in ${a.t.toFixed(1)} s to ${top.toFixed(2)}` : 'FAILED'}, ${c.ok ? `down and out again in ${c.t.toFixed(1)} s` : 'not down again'}`);
    }
  }
}

// ------------------------------------------------------------------ edges

/** A watch on a body: after each update, whether it just landed more than 2.6 m below where it left the ground (a jump
 * down a flight drops 2 m at most; a storey is 3.6 m). */
function falls(b) {
  let from = b.grounded ? null : b.pos.y;
  return () => {
    if (!b.grounded) { from ??= b.pos.y; return null; }
    const drop = from === null ? 0 : from - b.pos.y;
    from = null;
    return drop > 2.6 ? `fell ${drop.toFixed(1)} m` : null;
  };
}

/**
 * Run (and jump) from a spot in a direction for `secs`: it must not fall (falls(), below),
 * nor end up anywhere wrong, and must be able to walk away.
 */
function runAt(test, b, dir, secs = 2.5) {
  let bad = null;
  const fall = falls(b);
  for (let t = 0; t < secs && !bad; t += DT) {
    b.update(DT, { x: dir.x, z: dir.z, run: true, jump: t % 0.7 < DT });
    bad = wrong(b) ?? fall();
  }
  if (bad) fails.push(`${test}: ${bad} at ${at(b)}`);
  else if (!free(b)) fails.push(`${test}: cannot walk away at ${at(b)}`);
  return !bad;
}

if (want('edges')) {
  let n = 0;
  {                                                    // the watch itself: a body let go over the hall's middle falls
    const [x, z] = NF.w(-10, -3), b = new Body(world), fall = falls(b);
    b.place(x, LEVELS[2], z, 0); b.grounded = false;
    let what = null;
    for (let t = 0; t < 3 && !what; t += DT) { b.update(DT, { x: 0, z: 0, run: false, jump: false }); what = fall(); }
    if (!what) fails.push('edges: a body let go 11.8 m over the floor is not seen to fall');
  }
  const stairV = STAIRS.map(st => { const uA = st.flights[0][0], uB = st.flights.at(-1)[1]; return u => st.v[0] + (st.v[1] - st.v[0]) * (u - uA) / (uB - uA); });
  const nearBridge = (u, pad) => BRIDGES.some(q => Math.abs(u - q.u) < q.w / 2 + pad);
  for (const [L, y] of LEVELS.entries()) {
    // the north galleries: from their middle straight at the railing (and past it into the hall, where the railings are)
    for (let u = GW + 1.5; u < N_EAST - 1; u += 2.5) {
      if (nearBridge(u, 0.4)) continue;
      runAt(`edges north gallery ${L + 1} at u ${u.toFixed(1)}`, bodyAt(u, N_EDGE - 1, y), dirN(0, 1)); n++;
    }
    // the north galleries' east end: along it at the railing across
    runAt(`edges north gallery ${L + 1} east end`, bodyAt(N_EAST - 4, N_EDGE - 1, y), dirN(1, 0)); n++;
    // the south galleries
    for (let uSouth = S_WEST + 1.5; uSouth < 74; uSouth += 2.5) {
      const [x, z] = SF.w(uSouth, S_EDGE + 1), [u] = NF.l(x, z);
      if (nearBridge(u, 0.6)) continue;
      const b = new Body(world);
      b.place(x, world.support(x, z, y + 0.3), z, 0);
      if (Math.abs(b.pos.y - y) > 0.05) continue;       // past the south galleries' end (the gable)
      runAt(`edges south gallery ${L + 1} at u ${u.toFixed(1)}`, b, dirS(0, -1)); n++;
    }
    runAt(`edges south gallery ${L + 1} west end`, (() => { const [x, z] = SF.w(S_WEST + 4, S_EDGE + 1), b = new Body(world); b.place(x, world.support(x, z, y + 0.3), z, 0); return b; })(), dirS(-1, 0)); n++;
    // the bridges: from their middle at both railings, away from where the stairs and platforms join them
    for (const q of BRIDGES.filter(q => q.level === L)) {
      for (let v = N_EDGE + 0.6; v < southV(q.u) - 0.4; v += 1.2) {
        for (const side of [-1, 1]) {
          const joins = stairV.some(f => Math.abs(v - f(q.u)) < 1.6) || PLATFORMS.some(P => P.bridge === q && (P.east ? side > 0 : side < 0) && v > P.north - 0.6);
          if (joins) continue;
          const b = bodyAt(q.u, v, y);
          if (Math.abs(b.pos.y - y) > 0.05) { fails.push(`edges bridge ${q.u} (${L + 1}) at v ${v.toFixed(1)}: no deck (${b.pos.y.toFixed(2)})`); continue; }
          runAt(`edges bridge ${q.u} (${L + 1}) at v ${v.toFixed(1)} to ${side > 0 ? '+u' : '-u'}`, b, dirN(side, 0)); n++;
        }
      }
    }
  }
  // the stairs' sides: from the middle of each flight, across it both ways
  for (const [k, st] of STAIRS.entries()) {
    st.flights.forEach(([ua, ub], f) => {
      const ya = f ? LEVELS[f - 1] : FLOOR, yb = LEVELS[f];
      for (const t of [0.2, 0.5, 0.8]) {
        const u = ua + (ub - ua) * t, v = stairV[k](u);
        const du = ub - ua, dv = stairV[k](ub) - stairV[k](ua), l = Math.hypot(du, dv);
        for (const side of [-1, 1]) {
          const c = bodyAt(u, v, ya + (yb - ya) * t + 0.15);
          runAt(`edges ${st.id} stair flight ${f + 1} at ${t} to ${side > 0 ? 'the left' : 'the right'}`, c, dirN(-dv / l * side, du / l * side), 2); n++;
        }
      }
    });
  }
  // the platforms: from the start spot every way, and at the tube's back
  for (let i = 0; i < SLIDES.length; i++) {
    const s = platformSpot(i);
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2, b = new Body(world);
      b.place(s.x, s.y, s.z, 0);
      runAt(`edges ${SLIDES[i].id} platform, heading ${k * 45}`, b, { x: Math.sin(a), z: -Math.cos(a) }); n++;
    }
  }
  console.log(`edges: ${n} runs at railings`);
}

// ------------------------------------------------------------------ random

if (want('random')) {
  const runs = opt('--runs', 120);
  let done = 0, tries = 0, updates = 0;
  const levels = [FLOOR, ...LEVELS];
  while (done < runs && tries++ < runs * 50) {
    const L = done % 4, y = levels[L];
    const u = GW + 1 + random() * 152, v = -12.3 + random() * 26;
    const [x, z] = NF.w(u, v), sy = world.support(x, z, y + 0.3);
    if (Math.abs(sy - y) > (L ? 0.04 : 0.1) || world.indoors(x, sy + 0.9, z)) continue;
    // under the hall's roof (not outside the gables nor in the wings)
    if (world.headroom(x, sy + 2, z, 30) === Infinity) continue;
    const b = new Body(world);
    b.place(x, sy, z, random() * Math.PI * 2);
    if (wrong(b) || world.pushOut(b.pos.clone(), 0.3, sy + 0.35, sy + 1.84) > 0.01) continue;
    let a = random() * Math.PI * 2, run = false, next = 0, bad = null;
    const fall = falls(b);
    for (let t = 0; t < 12 && !bad; t += DT, updates++) {
      if (t >= next) { a += (random() - 0.5) * 2.5; run = random() < 0.5; next = t + 1 + random() * 3; }
      b.update(DT, { x: Math.sin(a), z: -Math.cos(a), run, jump: random() < 0.01 });
      bad = wrong(b) ?? fall();
      if (done === opt('--trace', -1) && Math.round(t * 60) % 6 === 0) console.log(t.toFixed(2), at(b), b.grounded ? '' : `air ${b.vel.y.toFixed(1)}`, run ? 'run' : '');
    }
    if (bad) fails.push(`random ${done} (level ${L}): ${bad} at ${at(b)}`);
    else if (!free(b)) fails.push(`random ${done} (level ${L}): cannot walk away at ${at(b)}`);
    done++;
  }
  console.log(`random: ${done} runs of 12 s in the hall (floor and all three upper floors), ${updates} updates`);
}

// ------------------------------------------------------------------ bike

/** As tools/check/ride.mjs: a wheel indoors, under the ground or inside a solid part. */
function bikeWrong(b) {
  if (world.indoors(b.pos.x, b.pos.y + 0.9, b.pos.z)) return 'indoors';
  for (const [x, y, z] of b.wheels) {
    if (y < world.terrain.surfaceAt(x, z) - 0.15) return 'below the ground';
    const up = world.headroom(x, y + 0.05, z, 0.6);
    if (b.grounded && up > 0.1 && up < 0.6 && world.hitNormal.y > 0) return 'inside a solid part';
  }
  return null;
}

if (want('bike')) {
  let n = 0;
  for (const st of STAIRS) {
    const uA = st.flights[0][0], uB = st.flights.at(-1)[1], vAt = u => st.v[0] + (st.v[1] - st.v[0]) * (u - uA) / (uB - uA);
    const dir = Math.sign(st.flights[0][1] - uA);
    for (const off of [-0.5, 0, 0.5]) {
      const u0 = uA - dir * 6, [x, z] = NF.w(u0, vAt(uA) + off), d = dirN(dir, 0);
      const b = new BikeBody(world);
      b.place(x, world.support(x, z, FLOOR + 0.3), z, Math.atan2(d.x, -d.z));
      let high = 0, bad = null;
      for (let t = 0; t < 6; t += DT) {
        b.update(DT, { push: 1, steer: 0, run: true, hop: t % 1 < DT });
        high = Math.max(high, b.pos.y);
        bad ??= bikeWrong(b);
      }
      n++;
      if (bad) fails.push(`bike at the ${st.id} stair (${off}): ${bad} at ${at(b)}`);
      if (high > FLOOR + 0.6) fails.push(`bike at the ${st.id} stair (${off}): climbed to ${high.toFixed(2)}`);
    }
  }
  // and nowhere upstairs is a spot it would be called to (buildings are not, src/player/collision.js freeSpot)
  let called = 0;
  for (const [L, y] of LEVELS.entries()) for (const q of BRIDGES.filter(q => q.level === L)) {
    const [x, z] = NF.w(q.u, -3), s = world.freeSpot(x, z);
    n++;
    if (s.y > FLOOR + 1) { called++; fails.push(`bike: a free spot on the bridge ${q.u} at ${s.y.toFixed(2)}`); }
    void y;
  }
  console.log(`bike: ${n} tries at the stairs and the bridges, ${called} free spots upstairs`);
}

// ------------------------------------------------------------------ records

if (want('records')) {
  const store = new Map(), storage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) };
  const r = new Records(storage), check = (ok, what) => { if (!ok) fails.push(`records: ${what}`); };
  const a = r.add('west', 5.2, 1);
  check(a.rank === 1 && a.before === null, 'the first run is not first');
  const b = r.add('west', 5.6, 2);
  check(b.rank === 2 && b.before === 5.2, 'a slower run is not second');
  const c = r.add('west', 4.91, 3);
  check(c.rank === 1 && c.before === 5.2 && r.best('west') === 4.91, 'a faster run is not the new best');
  for (let k = 0; k < 20; k++) r.add('west', 6 + k * 0.1, 10 + k);
  check(r.list('west').length === 10, `keeps ${r.list('west').length} runs, not 10`);
  const slow = r.add('west', 9.99, 99);
  check(slow.rank === null && slow.before === 4.91, 'a run outside the kept ones has a rank');
  check(r.best('east') === null, 'the east slide has a best before any run');
  const again = new Records(storage);
  check(again.best('west') === 4.91 && again.list('west').length === 10, 'the records do not come back from storage');
  check(new Records({ getItem: () => '{broken', setItem() {} }).best('west') === null, 'broken storage is not ignored');
  check(new Records(null).add('east', 5, 1).rank === 1, 'no storage at all fails');
  again.clear();
  check(new Records(storage).best('west') === null, 'clear does not forget');
  console.log('records: 10 checks');
}

// ------------------------------------------------------------------ sounds

if (want('sounds')) {
  const logic = new SlideLogic(), frame = (s, events = []) => { const out = { events: [], beds: {} }; logic.update(DT, s, events, out); return out; };
  const off = frame(null);
  for (const [k, bed] of Object.entries(off.beds)) if (bed.gain !== 0) fails.push(`sounds: ${k} is not silent when not sliding`);
  const slow = frame({ speed: 2, inTube: true, braking: 0, phase: 'tube', g: 1 }), fast = frame({ speed: 10, inTube: true, braking: 0, phase: 'tube', g: 1.5 });
  for (const k of ['slideHiss', 'slideAir', 'slideTube']) if (!(fast.beds[k].gain > slow.beds[k].gain)) fails.push(`sounds: ${k} does not rise with speed`);
  if (frame({ speed: 6, inTube: false, braking: 0, phase: 'trough', g: 1 }).beds.slideTube.gain !== 0) fails.push('sounds: the tube roars outside the tube');
  const ev = frame({ speed: 0, inTube: true, braking: 0, phase: 'tube', g: 1 }, [{ type: 'push' }, { type: 'land', v: 5 }]).events.map(e => e.synth);
  if (ev.join() !== 'squeal,thump,rattle') fails.push(`sounds: push and land give ${ev.join()}`);
  for (const o of [slow, fast]) for (const [k, bed] of Object.entries(o.beds)) if (!(bed.gain >= 0 && bed.gain <= 1)) fails.push(`sounds: ${k} gain ${bed.gain}`);
  console.log('sounds: beds and events');
}

console.log(fails.length ? `\n${fails.length} problems:\n${fails.join('\n')}` : '\nno problems');
process.exitCode = fails.length ? 1 : 0;
void THREE;
