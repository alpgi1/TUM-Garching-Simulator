// The four people at MW follow the open bands between the planters and
// the racks. Place a rounded turn at each end of the forecourt. The same
// neighbourhood records are read by the longer campus routes.
const groups = [
  [216.8, -268.64, 163],
  [210.62, -268.9, 64],
  [211.64, -269.31, -114],
  [210.39, -276.45, 85],
  [211.63, -276.41, -89],
  [211.05, -277.3, 173],
  [204.13, -271.44, -51],
  [203.29, -272.06, 127],
];
const lanes = [
  [205.96, 242, -273.58, 0.77, 1.23, 0.343],
  [205.96, 242, -273.58, 0.77, 1.2, 0.628],
  [213.6, 242, -270.72, 0.57, 1.21, 0.456],
  [213.6, 242, -270.72, 0.57, 1.07, 0.928],
];
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
function route(person) {
  const [left, right, z, r, v, phase] = person.lane;
  const len = right - left,
    arc = Math.PI * r,
    loop = 2 * (len + arc);
  const d = (phase * loop + person.t * v) % loop;
  if (d < len) {
    person.x = right - d;
    person.z = z - r;
    person.yaw = -Math.PI / 2;
  } else if (d < len + arc) {
    const a = (d - len) / r;
    person.x = left - r * Math.sin(a);
    person.z = z - r * Math.cos(a);
    person.yaw = -Math.PI / 2 - a;
  } else if (d < 2 * len + arc) {
    person.x = left + d - len - arc;
    person.z = z + r;
    person.yaw = Math.PI / 2;
  } else {
    const a = (d - 2 * len - arc) / r;
    person.x = right + r * Math.sin(a);
    person.z = z + r * Math.cos(a);
    person.yaw = Math.PI / 2 - a;
  }
  // Two curved approaches clear the long transverse fixture at x = 226.4.
  const bend = z < -272 ? -2.07 : 1.55;
  const across = person.x - 226.4;
  const t = clamp((Math.abs(across) - 0.95) / 4.3, 0, 1);
  person.z += bend * (1 - t * t * (3 - 2 * t));
  const grade = (-bend * Math.sign(across) * 6 * t * (1 - t)) / 4.3;
  person.dx = Math.sin(person.yaw);
  person.dz = -Math.cos(person.yaw) + grade * person.dx;
  person.arc = Math.hypot(person.dx, person.dz);
  person.dx /= person.arc;
  person.dz /= person.arc;
  person.yaw = Math.atan2(person.dx, -person.dz);
}

export function courtPaths() {
  const people = groups.map(([x, z, deg], i) => ({ x, z, serial: -1 - i, yaw: (deg * Math.PI) / 180, dx: 0, dz: 0, speed: 0 }));
  const walking = lanes.map((lane, i) => {
    const p = { lane, t: 0, serial: -1 - people.length - i, yield: 0, pace: 1, speed: lane[4] };
    route(p);
    return p;
  });
  people.push(...walking);
  function advance(dt, player) {
    // Decide together from the previous positions. Right-hand passing keeps
    // walkers from mirroring each other on a head-on approach.
    for (const p of walking) {
      let side = 0,
        pace = 1;
      const consider = (q, width) => {
        const x = q.x - p.x,
          z = q.z - p.z;
        const ahead = x * p.dx + z * p.dz,
          lateral = z * p.dx - x * p.dz;
        if (ahead < -0.62 || ahead > 2.65 || Math.abs(lateral) > width) return;
        const weight = clamp(1.75 - ahead * 0.69, 0, 1);
        const direction = Math.abs(p.yield) > 0.18 ? Math.sign(p.yield) : lateral > 0.05 ? -1 : 1;
        side += direction * weight * clamp(width - Math.abs(lateral) + Math.abs(p.yield), 0, width);
        if (ahead > 0.05 && Math.abs(lateral) < 0.56) pace = Math.min(pace, clamp((ahead - 0.5) * 1.3, 0, 1));
      };
      for (const q of people) if (q !== p) consider(q, 0.8);
      if (player) consider(player, 1.04);
      p.yield += (clamp(side, -0.85, 0.85) - p.yield) * (1 - Math.exp(-dt * 5.5));
      p.pace += (pace - p.pace) * (1 - Math.exp(-dt * 8));
    }
    for (const p of walking) {
      const x = p.x,
        z = p.z,
        yaw = p.yaw;
      p.t += (dt * p.pace) / p.arc;
      route(p);
      p.x -= p.dz * p.yield;
      p.z += p.dx * p.yield;
      if (Math.abs(p.x - 226.4) < 1.9) {
        if (p.lane[2] < -272) p.z = Math.min(p.z, -274.66);
        else p.z = Math.max(p.z, -269.96);
      }
      // Keep a shoulder-width gap even if the player cuts through the queue.
      for (const q of people) {
        if (p === q) continue;
        const dx = p.x - q.x,
          dz = p.z - q.z,
          d2 = dx * dx + dz * dz;
        if (d2 >= 0.62 ** 2 || d2 < 1e-10) continue;
        const k = 0.62 / Math.sqrt(d2) - 1;
        p.x += dx * k;
        p.z += dz * k;
      }
      if (dt > 0) {
        const vx = (p.x - x) / dt,
          vz = (p.z - z) / dt;
        p.speed = Math.min(2.3, Math.hypot(vx, vz));
        const target = p.speed > 0.2 ? Math.atan2(vx, -vz) : p.yaw;
        const angle = Math.atan2(Math.sin(target - yaw), Math.cos(target - yaw));
        p.yaw = yaw + clamp(angle, -3.3 * dt, 3.3 * dt);
      }
    }
  }
  return { people, advance };
}
