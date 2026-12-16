// Public streets only. See docs/buildings/traffic.md for the OSM centre lines,
// GTFS sample period and the distinction between stop times and simulated dwell.
import * as T from 'three/webgpu';
import { styles } from './carBody.js';

const anna = [
  [-582.3, 134.04],
  [-508.32, 144.22],
  [-443.26, 153.34],
  [-346.14, 166.47],
  [-298.84, 173.79],
  [-205.3, 187.7],
  [-134.64, 198.14],
  [-71.55, 207.32],
  [40.82, 223.31],
  [75.43, 228.49],
  [87.24, 230.36],
  [120.73, 235.36],
  [128.01, 234.74],
  [134.37, 231.84],
  [139.13, 227.66],
  [143.45, 216.22],
];
const boltz = [
  [151.06, 184.06],
  [166.59, 111.82],
  [175.4, 71.56],
  [200.52, -34.89],
  [205.05, -56.07],
  [207.27, -67.5],
  [210.36, -80.86],
  [215.7, -107.7],
  [221.9, -148.82],
  [226.02, -176.11],
  [230.06, -202.41],
  [240.31, -268.6],
  [247.25, -317.19],
  [251.73, -350.79],
  [254.82, -370.83],
  [257.4, -387.2],
];
const turn = [
  [257.6, -392.6],
  [256.4, -396.7],
  [253.3, -400.6],
  [249.3, -402.4],
];
const licht = [
  [244.1, -403.3],
  [233.4, -404.9],
  [192.67, -411.06],
  [153.44, -416.78],
  [111.5, -422.74],
  [74.97, -428.13],
  [52.13, -431.14],
  [20.06, -435.71],
  [-22.59, -441.71],
  [-47.7, -445.32],
  [-78.43, -450.01],
  [-154.15, -461.63],
  [-200.64, -468],
  [-237.13, -472.89],
  [-307.82, -482.38],
  [-380.36, -493.88],
];
const spur = [
  [354.9, -675.9],
  [343.24, -593.18],
  [339.28, -564.37],
  [336.93, -547.17],
  [331.11, -510.48],
  [323.25, -455.21],
  [321.12, -439.62],
  [316.76, -407.79],
  [315.79, -400.24],
  [313.6, -395.2],
  [309.4, -393.9],
  [303.78, -394.35],
  [272.47, -399.12],
  [259.55, -400.98],
];
const zebra = [
  [210.36, -80.86],
  [240.31, -268.6],
  [233.4, -404.9],
  [-78.43, -450.01],
  [323.25, -455.21],
  [303.78, -394.35],
  [339.28, -564.37],
];
const smooth = T.MathUtils.smoothstep;
const clamp = T.MathUtils.clamp;
const lerp = T.MathUtils.lerp;
const full = [...anna, ...boltz, ...turn, ...licht];

// Each lane has its own metre table. Never scan road geometry in a frame.
function road(points) {
  const path = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)));
  path.arcLengthDivisions = 3600;
  const length = path.getLength(),
    n = Math.ceil(length);
  const samples = path.getSpacedPoints(n);
  // Both directions bend slightly around a surveyed roadside object at
  // Lichtenbergstraße (25,-436) and the lamp near the northern zebra.
  for (const p of samples) {
    p.z += 1.24 * (1 - smooth(Math.hypot(p.x - 25, p.z + 435), 4, 22));
    p.x += 0.99 * (1 - smooth(Math.hypot(p.x - 323, p.z + 458), 4, 19));
  }
  function nearest([x, z]) {
    let best = Infinity,
      at = 0;
    for (let i = 0; i < samples.length; i++) {
      const d = (samples[i].x - x) ** 2 + (samples[i].z - z) ** 2;
      if (d < best) {
        best = d;
        at = i;
      }
    }
    return { d: best, s: (at * length) / n };
  }
  const crossing = zebra
    .map(nearest)
    .filter(p => p.d < 4)
    .map(p => p.s);
  const turns = turn
    .concat([
      [132, 232],
      [313.6, -395.2],
    ])
    .map(nearest)
    .filter(p => p.d < 7)
    .map(p => p.s);
  const junction = nearest([244.1, -403.3]).s;
  function pose(s, side, out) {
    const u = clamp((s * n) / length, 0, n),
      i = Math.min(n - 1, Math.floor(u)),
      f = u - i;
    const a = samples[i],
      b = samples[i + 1];
    const l = samples[Math.max(0, i - 1)],
      r = samples[Math.min(n, i + 2)];
    const dx = lerp(b.x - l.x, r.x - a.x, f),
      dz = lerp(b.z - l.z, r.z - a.z, f);
    const k = 1 / Math.sqrt(dx * dx + dz * dz);
    out.dx = dx * k;
    out.dz = dz * k;
    out.x = lerp(a.x, b.x, f) - out.dz * side;
    out.z = lerp(a.z, b.z, f) + out.dx * side;
    return out;
  }
  return { length, crossing, turns, junction, nearest, pose };
}

let streets;
export function publicRoads() {
  if (streets) return streets;
  const main = road(full),
    reverse = road(full.slice().reverse()),
    branch = road([...spur, ...licht]);
  const stops = [
    [40.82, 223.31],
    [200.52, -34.89],
    [221.9, -148.82],
  ].map(p => main.nearest(p).s - 4.65);
  return (streets = { main, reverse, branch, stops });
}

// Reference week 14–20 December 2026 in the MVV feed 20261210. Hours over 24
// are retained as service-day timestamps. seconds is the local Munich clock.
export function busTimes(weekday) {
  const sun = weekday === 0;
  const arrivals = [],
    departures = [];
  for (let m = sun ? 483 : weekday === 6 ? 403 : 363; m <= 1323; m += 20) arrivals.push(m * 60);
  arrivals.push(1383 * 60);
  if (!sun) arrivals.push(1443 * 60);
  for (let m = sun ? 437 : 377; m <= (sun ? 1277 : 1337); m += 20) departures.push(m * 60);
  if (sun) departures.push(1337 * 60);
  departures.push(1397 * 60);
  return { arrivals, departures };
}

function runs(weekday) {
  const trips = [];
  for (const day of [-1, 0, 1]) {
    const { arrivals, departures } = busTimes((weekday + day + 7) % 7);
    const shift = day * 86400;
    for (const a of arrivals) {
      const dep = departures.find(d => d > a);
      trips.push({ arrive: a + shift, depart: dep == null ? null : dep + shift });
    }
    for (const d of departures) if (d < arrivals[0]) trips.push({ arrive: null, depart: d + shift });
  }
  return trips.sort((a, b) => (a.arrive ?? a.depart) - (b.arrive ?? b.depart));
}

const lane = 1.55;
const bay = [6.13, 4.52, 2.025];
const speed = 10.7;
const width = 2.55,
  length = 12.19;
export const busSize = { width, length, height: 3.06 };
function position(v, s, roads, target) {
  let side = lane;
  if (v.bus) {
    for (let i = 0; i < 3; i++) side += (bay[i] - lane) * (1 - smooth(Math.abs(s - roads.stops[i]), 6, 30));
  }
  v.route.pose(s, side, target);
  return target;
}

// Desired headway is 1.35 s. Closing speed raises the braking distance.
// Keep a hard clearance even in the frame an obstruction appears.
export function acceleration(v, goal, gap, lead = 0) {
  const a = 1.85,
    brake = 2.4;
  const desired = 1.7 + Math.max(0, 1.35 * v + (v * (v - lead)) / (2 * Math.sqrt(a * brake)));
  return clamp(a * (1 - (v / goal) ** 4 - (desired / Math.max(0.01, gap)) ** 2), -7.5, a);
}

export function streetFlow(clock) {
  const roads = publicRoads(),
    { main, reverse, branch, stops } = roads;
  const h = clock.seconds / 3600;
  const load = (clock.weekday === 0 || clock.weekday === 6 ? 0.69 : 1) * (0.32 + 0.68 * smooth(h, 5.5, 8) * (1 - smooth(h, 18, 23)));
  const cars = [],
    trips = runs(clock.weekday);
  let now = clock.seconds;
  function add(route, s, id, pace, bus = false) {
    const size = styles[id];
    const v = {
      route,
      s,
      id,
      bus,
      pace,
      speed: pace,
      serial: cars.length,
      length: bus ? length : size[1],
      width: bus ? width : size[2],
      blocked: false,
    };
    cars.push(position(v, s, roads, v));
    return v;
  }
  // Distinct route phases avoid an opening-frame queue at the merge.
  for (const [route, n, bias] of [
    [main, 10, 0.23],
    [reverse, 9, 0.72],
    [branch, 3, 0.43],
  ]) {
    const count = Math.round(n * load);
    for (let i = 0; i < count; i++) {
      const s = ((i + bias) / count) * route.length;
      add(route, s, [0, 3, 1, 2, 3, 5, 0, 1][cars.length % 8], 8.3 + ((i * 7 + cars.length * 3) % 11) * 0.46);
    }
  }
  const bus = add(main, 0, 0, speed, true);
  bus.active = false;
  // A long wait between arrival and departure takes place off the moving lane
  // in the first terminal bay. No live dispatch or through-vehicle ID is claimed.
  function startRun(run) {
    const { arrive: a, depart: d } = run;
    const away = a === null;
    const age = now - (away ? d - 52 : a);
    let stop = away ? 2 : 0;
    let s = away ? stops[1] : stops[0] + (age + 80) * speed;
    if (!away && age >= -80) {
      s = stops[0];
      if (age >= -60) {
        stop = 1;
        s = Math.min(stops[1], s + (age + 60) * speed);
      }
      if (age >= 0) s = stops[1];
    }
    if (d !== null && now >= d - 52) {
      stop = 2;
      s = Math.min(stops[2], stops[1] + (now - d + 52) * speed);
      if (now >= d) {
        stop = 3;
        s = stops[2] + (now - d) * speed;
      }
    } else if (d === null && age >= 27) {
      stop = 3;
      s = stops[1] + (age - 27) * speed;
    }
    if (s < 0 || s >= main.length) return;
    if (run.pending) s = 0;
    // A new run first appears outside campus. Delay its entry if the tail
    // of a car queue still occupies that stretch of lane.
    if (!away && now > clock.seconds && cars.some(c => c !== bus && c.route === main && Math.abs(c.s - s) < 18 && stop !== 1)) {
      run.pending = true;
      return;
    }
    Object.assign(bus, { active: true, s, stop, run, dwell: 0, speed });
    if (stop < 3 && s === stops[stop]) {
      bus.speed = 0;
      const sampled = [a - 80, a, d - 30][stop];
      bus.dwell = Math.max(0, now - sampled);
    }
    position(bus, s, roads, bus);
    run.used = true;
  }
  function dispatch() {
    if (bus.active) return;
    for (const run of trips) {
      if (run.used) continue;
      const start = run.arrive !== null ? run.arrive - 80 - stops[0] / speed : run.depart - 52;
      const end =
        run.depart !== null ? run.depart + (main.length - stops[2]) / speed : run.arrive + 27 + (main.length - stops[1]) / speed;
      if (now >= start && now < end) {
        startRun(run);
        break;
      }
    }
  }
  dispatch();
  // Keep the terminal and rear overhang clear when loading mid-journey.
  for (let i = cars.length - 2; i >= 0; i--) {
    const v = cars[i];
    if (
      cars.some(q => q !== v && q.active !== false && (q.x - v.x) ** 2 + (q.z - v.z) ** 2 < 12 ** 2 && q.dx * v.dx + q.dz * v.dz > 0.3)
    )
      cars.splice(i, 1);
  }
  function dwell(dt) {
    if (!bus.active || bus.stop >= 3) return;
    if (stops[bus.stop] - bus.s > 0.015) return;
    bus.speed = 0;
    bus.s = stops[bus.stop];
    bus.dwell += dt;
    const { arrive: a, depart: d } = bus.run;
    const release = [a - 60, d === null ? a + 27 : d - 52, d][bus.stop];
    if (bus.dwell >= [20, 27, 30][bus.stop] && now >= release) {
      bus.stop += bus.stop === 1 && d === null ? 2 : 1;
      bus.dwell = 0;
    }
  }
  // Every yield query already rejects offsets beyond 46 metres. Rebuild
  // that broad phase once per traffic tick from the current pedestrian and
  // cyclist positions. The nine neighbouring cells cover the exact square,
  // including crosswalks on either side of a cell boundary.
  const cell = 48,
    stride = 4096,
    bins = new Map(),
    occupied = [];
  function gather(agents, kind) {
    for (const a of agents) {
      const key = Math.floor(a.x / cell) + stride * Math.floor(a.z / cell);
      let bin = bins.get(key);
      if (!bin) {
        bin = { walkers: [], riders: [] };
        bins.set(key, bin);
      }
      if (!bin.walkers.length && !bin.riders.length) occupied.push(bin);
      bin[kind].push(a);
    }
  }
  // Walking and cycling trajectories are shared with the existing flow
  // simulation. Expand the yielding envelope at mapped zebra crossings.
  function drive(v, dt, player) {
    let gap = Infinity,
      lead = 0,
      goal = v.pace;
    const road = v.route,
      front = v.length * 0.5;
    const j = road.junction - v.s;
    for (const turn of road.turns) {
      const t = turn - v.s;
      if (t > -13 && t < 37) goal = Math.min(goal, 5.05 + Math.max(0, t - 8) * 0.26);
    }
    for (const q of cars) {
      if (q === v || q.active === false) continue;
      const other = q.route.junction - q.s;
      let ahead = q.s - v.s;
      if (q.route !== road) {
        if (road === reverse || q.route === reverse) continue;
        // A car coming from the right on Lichtenbergstraße has priority.
        // Once one driver commits, the other yields until its tail clears.
        if (j > 24) {
          const merge = road === main && j < 70 && other >= 14 && other < 14 + Math.max(24, q.speed * 4.5);
          if (merge && j - 20 - front < gap) {
            gap = Math.max(0, j - 20 - front);
            lead = 0;
          }
          continue;
        }
        if (other > 24) continue;
        ahead = j - other;
      }
      if (ahead <= 0 || ahead > 75) continue;
      if (q.bus && q.dwell > 0 && q.stop !== 2) continue;
      const room = ahead - front - q.length * 0.5;
      if (room < gap) {
        gap = room;
        lead = q.speed;
      }
    }
    let zebraAhead = Infinity;
    for (const s of road.crossing) {
      const d = s - v.s;
      if (d >= -1 && d < 42) zebraAhead = Math.min(zebraAhead, d);
    }
    function yieldTo(p, radius, rate) {
      const x = p.x - v.x,
        z = p.z - v.z;
      if (Math.abs(x) > 46 || Math.abs(z) > 46) return;
      const ahead = x * v.dx + z * v.dz;
      if (ahead < 0 || ahead > 45) return;
      const across = z * v.dx - x * v.dz;
      const inCrossing = Math.abs(ahead - zebraAhead) < 3;
      const threshold = v.width * 0.5 + radius;
      const eta = Math.min(2, ahead / Math.max(v.speed, 3));
      const drift = (p.dz * v.dx - p.dx * v.dz) * rate;
      const approaching = Number.isFinite(drift) && drift * across < 0 && Math.abs(across) < threshold + Math.abs(drift) * eta;
      if (Math.abs(across) > threshold && !approaching && !(inCrossing && Math.abs(across) < 3.15 && drift * across <= 0)) return;
      const room = (inCrossing ? Math.min(ahead, zebraAhead) - 1.4 : ahead) - front - radius;
      if (room < gap) {
        gap = room;
        lead = 0;
      }
    }
    if (player) yieldTo(player, 0.78, 1);
    if (occupied.length) {
      const middle = Math.floor(v.x / cell) + stride * Math.floor(v.z / cell);
      for (let z = middle - stride; z <= middle + stride; z += stride)
        for (let k = z - 1; k <= z + 1; k++) {
          const bin = bins.get(k);
          if (!bin) continue;
          for (const w of bin.walkers) yieldTo(w, 0.43, w.pace);
          for (const q of bin.riders) yieldTo(q, 0.77, q.pace);
        }
    }
    v.blocked = gap < 9;
    let speed = clamp(v.speed + dt * acceleration(v.speed, goal, gap, lead), 0, goal + 4);
    let remaining = Infinity;
    if (v.bus && v.stop < 3) {
      remaining = stops[v.stop] - v.s;
      speed = Math.min(speed, Math.sqrt(Math.max(0, remaining) * 3.25));
      if (v.dwell > 0) speed = 0;
    }
    v.next = Math.max(0, Math.min(speed, remaining / dt, (gap - 0.18) / dt));
  }
  function advance(dt, player = null, walkers = [], riders = []) {
    now += dt;
    dispatch();
    dwell(dt);
    for (const bin of occupied) bin.walkers.length = bin.riders.length = 0;
    occupied.length = 0;
    gather(walkers, 'walkers');
    gather(riders, 'riders');
    for (const v of cars) if (v.active !== false) drive(v, dt, player);
    for (const v of cars) {
      if (v.active === false) continue;
      v.speed = v.next;
      v.s += v.speed * dt;
      if (v.s >= v.route.length) {
        if (v.bus) {
          v.active = false;
          continue;
        }
        v.s = v.route.length;
        if (!cars.some(q => q !== v && q.active !== false && q.route === v.route && q.s < 15)) v.s = 0;
      }
      position(v, v.s, roads, v);
    }
  }
  return {
    cars,
    bus,
    roads,
    advance,
    get now() {
      return now;
    },
  };
}
