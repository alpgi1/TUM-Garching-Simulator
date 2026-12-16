// Distances, directions and timetable for the pedestrian network.
// No rendering dependencies in the simulation. Every route is reversible.
import { ARRIVE_AT, mensaLevel, ubahnSlot } from '../audio/director.js';
import { random } from './shapes.js';
import { campusDay, gaitProfile, lectureActivity, lunchHour, waveSize } from './calendarFlow.js';
export { servingLunch } from './calendarFlow.js';

const clamp = (a, b, c) => Math.min(c, Math.max(b, a));
const meters = ([x, z], [a, b]) => Math.hypot(x - a, z - b);
const length = pts => pts.slice(1).reduce((sum, p, i) => sum + meters(p, pts[i]), 0);

export function graph(routes) {
  const neighbours = new Map(),
    edges = [];
  function add(a, b, pts) {
    const offsets = [0];
    for (let i = 1; i < pts.length; i++) offsets[i] = offsets[i - 1] + meters(pts[i], pts[i - 1]);
    const edge = { a, b, pts, offsets, length: offsets.at(-1), id: edges.length };
    edges.push(edge);
    if (!neighbours.has(a)) neighbours.set(a, []);
    neighbours.get(a).push(edge);
  }
  for (const { a, b, pts } of routes) {
    add(a, b, pts);
    add(b, a, pts.slice().reverse());
  }
  return { neighbours, edges, length: routes.reduce((s, e) => s + length(e.pts), 0) };
}

// A walker's segment is also a good starting point for the two samples
// either side of their shoulders, even through corners. Always pick the
// segment ending at an exact vertex, just as at a route's first sample.
function segment(edge, d, hint) {
  const { offsets } = edge;
  let i = Math.min(hint, offsets.length - 1);
  while (i > 1 && offsets[i - 1] >= d) i--;
  while (i < offsets.length - 1 && offsets[i] < d) i++;
  return i;
}

function pointOn(edge, d, i, out) {
  const { pts, offsets } = edge;
  const from = pts[i - 1],
    to = pts[i],
    len = offsets[i] - offsets[i - 1];
  const t = (d - offsets[i - 1]) / len;
  out.x = from[0] + (to[0] - from[0]) * t;
  out.z = from[1] + (to[1] - from[1]) * t;
}

export function sample(edge, distance, out) {
  const d = clamp(distance, 0, edge.length);
  const i = segment(edge, d, 1);
  pointOn(edge, d, i, out);
  const from = edge.pts[i - 1],
    to = edge.pts[i],
    len = edge.offsets[i] - edge.offsets[i - 1];
  out.dx = (to[0] - from[0]) / len;
  out.dz = (to[1] - from[1]) / len;
  return out;
}

export function population(seconds, weekday, date) {
  return dailyPopulation(seconds, campusDay(weekday, date, Math.floor(seconds / 86400)));
}

function dailyPopulation(seconds, day) {
  const h = (seconds / 3600) % 24;
  const lunch = lunchHour(day, h) ? mensaLevel(h, day.weekday) * (day.term ? 1 : 0.65) : 0;
  const light = clamp(Math.min(h - 6.15, 21.5 - h) / 1.8, 0, 1);
  const change = h > 7.5 && h < 19 ? lectureActivity(day, h) * Math.max(0, 1 - Math.abs(((seconds + 450) % 1800) - 450) / 330) : 0;
  const base = day.holiday || (day.closed && !day.term) ? 25 : !day.workday ? 45 : day.term ? 122 : 78;
  return { lunch, change, walkers: Math.round(9 + base * light + 32 * lunch + 22 * change) };
}

const trainStops = ['north', 'mid', 'south'];
const northward = new Set(['front', 'ias', 'mensa', 'court', 'tent', 'terrace']);
export function footTraffic(data, clock) {
  const { edges, neighbours } = graph(data.routes);
  // Choices are properties of the incoming edge. Preserve their order and
  // consume the same number of random draws on every change of direction.
  const onward = edges.map(edge => {
    const opts = neighbours.get(edge.b);
    const next = opts.length > 1 ? opts.filter(e => e.b !== edge.a) : opts;
    return { next, toLunch: next.filter(e => northward.has(e.b)) };
  });
  const rng = random(129740);
  const people = [];
  let serial = 0;
  const choose = arr => arr[Math.min(arr.length - 1, Math.floor(rng() * arr.length))];
  let offset = Math.floor(clock.seconds / 86400);
  let day = campusDay(clock.weekday, clock.date, offset);
  const initial = dailyPopulation(clock.seconds, day);
  function newPerson(edge, distance, wave = false) {
    const scale = 0.9 + 0.124 * rng();
    const w = {
      edge,
      distance,
      segment: 1,
      ...gaitProfile(serial, rng()),
      pace: 1.27,
      scale,
      phase: rng() * 9,
      side: 0,
      dx: 1,
      dz: 0,
      x: 0,
      z: 0,
      lane: 0.238 + 0.05 * rng(),
      wave,
      serial: serial++,
      look: 1 + Math.floor(rng() * 8),
      turn: 0,
      fade: wave ? 0 : 1,
      cool: 0,
    };
    sample(edge, distance, w);
    w.x -= w.dz * w.lane;
    w.z += w.dx * w.lane;
    w.yaw = Math.atan2(w.dx, -w.dz);
    people.push(w);
  }
  // Preserve the activity around the central square. Distribute the same
  // headcount over a longer network with a lighter tail at research entrances.
  const weights = data.routes.map(({ density = 1 }, i) => edges[2 * i].length * density);
  const total = weights.reduce((sum, d) => sum + d, 0);
  // Stratify the initial positions in metres, to give long paths their
  // share and avoid clusters immediately after loading the scene.
  let end = 0;
  for (let i = 0; i < edges.length; i += 2) {
    const edge = edges[i],
      weight = weights[i / 2],
      n = initial.walkers;
    const last = i + 2 === edges.length ? n : Math.floor(((end + weight) * n) / total);
    for (let k = Math.floor((end * n) / total); k < last; k++) {
      const t = clamp(((((k + 0.79 + rng() * 0.19) * total) / n - end) * edge.length) / weight, 1, edge.length - 1);
      const reverse = rng() < 0.5;
      newPerson(edges[i + Number(reverse)], reverse ? edge.length - t : t);
    }
    end += weight;
  }
  let t = clock.seconds,
    slots = 0,
    waveNo = -1,
    released = 0;
  const current = ubahnSlot(t);
  if (current) {
    waveNo = current.n;
    slots = waveSize(day, current.n * current.period);
    released = clamp(Math.floor((current.phase - ARRIVE_AT - 16) * 0.69), 0, slots);
  }
  const prev = {},
    next = {},
    target = {};
  const near = [];
  function advance(dt, eye, body, court = []) {
    t += dt;
    near.length = 0;
    if (t >= (offset + 1) * 86400) {
      offset = Math.floor(t / 86400);
      day = campusDay(clock.weekday, clock.date, offset);
    }
    const { lunch, walkers } = dailyPopulation(t, day);
    const slot = ubahnSlot(t);
    if (slot) {
      if (slot.n !== waveNo) {
        waveNo = slot.n;
        slots = waveSize(day, slot.n * slot.period);
        released = 0;
      }
      if (released < slots && slot.phase >= ARRIVE_AT + 16 + released / 0.69) {
        const outgoing = neighbours.get(trainStops[released % 3]);
        newPerson(choose(outgoing), 0.131, true);
        released++;
      }
    }
    // A long walk can span the start or end of lunch. Reconcile off camera
    // and never make an existing pedestrian disappear in front of the player.
    let ordinary = 0;
    for (const w of people) if (!w.wave) ordinary++;
    if (ordinary < walkers) {
      const edge = choose(edges);
      const [x, z] = edge.pts[0];
      if ((x - eye.x) ** 2 + (z - eye.z) ** 2 > 100 ** 2) newPerson(edge, 0.131);
    }
    for (let i = people.length - 1; i >= 0; i--) {
      const w = people[i];
      if ((w.wave ? w.cool > 95 : ordinary > walkers) && (w.x - eye.x) ** 2 + (w.z - eye.z) ** 2 > 95 ** 2) {
        if (!w.wave) ordinary--;
        people.splice(i, 1);
        continue;
      }
      w.cool += dt;
      w.fade = Math.min(1, w.fade + dt * 1.72);
      const close = (w.x - eye.x) ** 2 + (w.z - eye.z) ** 2 < 88 ** 2;
      if (close) near.push(w);
      w.distance += dt * w.pace;
      w.phase += (dt * w.pace) / w.scale;
      while (w.distance >= w.edge.length) {
        w.distance -= w.edge.length;
        const { next, toLunch } = onward[w.edge.id];
        w.segment = 1;
        w.edge = choose(toLunch.length && rng() < 0.61 * lunch ? toLunch : next);
      }
      const edge = w.edge,
        d = w.distance;
      const cursor = (w.segment = segment(edge, d, w.segment));
      pointOn(edge, d, cursor, target);
      const back = Math.max(0, d - 0.715),
        front = Math.min(edge.length, d + 0.737);
      pointOn(edge, back, segment(edge, back, cursor), prev);
      pointOn(edge, front, segment(edge, front, cursor), next);
      const head = Math.atan2(next.x - prev.x, prev.z - next.z);
      let err = head - w.yaw;
      err = Math.atan2(Math.sin(err), Math.cos(err));
      w.yaw += clamp(err, -dt * 5.15, dt * 5.15);
      w.dx = Math.sin(w.yaw);
      w.dz = -Math.cos(w.yaw);
      w.x = target.x - w.dz * (w.lane + w.side);
      w.z = target.z + w.dx * (w.lane + w.side);
      if (!close) {
        w.side = 0;
        w.pace = w.speed;
      }
    }
    // Slow behind the person in front. Defer the lateral pass until both
    // centre positions are known, so iteration order has no steering bias.
    const steer = 1 - Math.exp(-dt * 5.68),
      hurry = 1 - Math.exp(-dt * 7);
    for (const w of near) {
      let side = 0,
        pace = w.speed;
      for (let i = 0; i < near.length + court.length; i++) {
        const q = i < near.length ? near[i] : court[i - near.length];
        if (w === q) continue;
        const x = q.x - w.x,
          z = q.z - w.z;
        if (x * x + z * z > 5.76) continue;
        const ahead = x * w.dx + z * w.dz,
          right = z * w.dx - x * w.dz;
        if (ahead < -0.15) continue;
        const same = w.dx * q.dx + w.dz * q.dz;
        // Project perpendicular traffic before it reaches our lane. One
        // walker yields, the other owns the crossing until they clear it.
        if (Math.abs(same) < 0.62 && ahead > 0.05) {
          const approaching = -(x * q.dx + z * q.dz);
          if (
            approaching > 0 &&
            (q.serial < 0 || approaching < ahead - 0.12 || (Math.abs(approaching - ahead) <= 0.12 && q.serial < w.serial))
          ) {
            const ours = ahead / w.speed;
            const theirs = approaching / (q.speed ?? 1.3);
            if (Math.abs(ours - theirs) < 0.73 && ours < 1.85)
              pace = Math.min(pace, clamp((ahead - 0.57) / (theirs + 0.45), 0.12, w.speed));
          }
        }
        if (Math.abs(right) > 0.64) continue;
        if (same > 0.62 && ahead > 0.02 && Math.abs(right) < 0.48) {
          pace = Math.min(pace, clamp((ahead - 0.5) * 1.6, 0.18, w.speed));
        }
        const sign = Math.abs(right) < 0.02 ? (same < 0 || w.serial < q.serial ? 1 : -1) : right < 0 ? 1 : -1;
        side += sign * Math.max(0, 1 - ahead * 0.56) * (0.63 - Math.abs(right));
      }
      if (body) {
        const x = body.pos.x - w.x,
          z = body.pos.z - w.z,
          right = z * w.dx - x * w.dz,
          ahead = x * w.dx + z * w.dz;
        if (ahead > -0.68 && ahead < 2.8 && Math.abs(right) < 1.02) {
          const dir = Math.abs(w.side) > 0.27 ? Math.sign(w.side) : right <= 0 ? 1 : -1;
          side += dir * (1.12 - Math.abs(right)) * clamp(2.12 - ahead * 0.85, 0, 1);
        }
      }
      w.side += (clamp(side, -0.81, 0.81) - w.side) * steer;
      w.pace += (pace - w.pace) * hurry;
    }
    return near;
  }
  return { advance, people, initial };
}
