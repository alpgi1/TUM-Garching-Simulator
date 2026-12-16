// Each entry has a playable starting point in the campus guide. Unlocks
// come from the simulation, never from selecting a stop.
import { canteen, flight, floor, upper } from '../world/mensa.js';

export const tasks = [
  [
    'maple',
    'MW',
    'Under the maples',
    'mw',
    'Walk to the glass doors of Mechanical Engineering. The guided walk in the menu also takes you there.',
    'The entrance curves around the courtyard. Look for reflections of the students in the glass.',
  ],
  [
    'rail',
    'U6',
    'Below the city',
    'u6',
    'Walk down to a U6 landing. Press E at the prompt to change levels.',
    'The stars on the ceiling mark the end of the line. All three station exits lead back to the surface.',
  ],
  [
    'lens',
    'GALILEO',
    'A different angle',
    'terrace',
    'On the sunken terrace, open Photo with C. Zoom in or out to frame a view.',
    'The stairs double as seats. Notice how the light reaches the lower courtyard.',
  ],
  [
    'lunch',
    'MENSA',
    'Lunch break',
    'stairs',
    'From the foyer, go straight up the main stairs. Continue to the upper landing.',
    'The dining room loops around the courtyard. Take a lap past the long tables.',
  ],
  [
    'pedal',
    'RAD',
    'Two wheels',
    'square',
    'Call the bike with E, then press E beside it to ride. Cycle 100 m anywhere on campus.',
    'The cycle paths connect the squares. Ring the bell with Q as you ride.',
  ],
  [
    'chute',
    'MI',
    'Parabolic flight',
    'mi',
    'Take a mat at the bottom with E. Climb to an upper platform and finish a slide run.',
    'Your times for the two tubes are kept separately. Try the other side next.',
  ],
].map(([id, code, title, stop, hint, note]) => ({ id, code, title, stop, hint, note }));

const key = 'garching.stamps.1';
export function savedStamps() {
  try {
    const ids = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(ids)) return new Set(ids.filter(id => tasks.some(t => t.id === id)));
  } catch {}
  return new Set();
}

export function journal(player, announce) {
  const earned = savedStamps();
  let riding = null,
    metres = 0,
    stair = false,
    slide = player.slide?.last,
    stored = true;
  function stamp(id) {
    if (earned.has(id)) return;
    earned.add(id);
    try {
      for (const old of savedStamps()) earned.add(old);
      localStorage.setItem(key, JSON.stringify([...earned]));
    } catch {
      stored = false;
    }
    announce(id, earned.size);
  }
  player.onPlace(() => {
    riding = null;
    stair = false;
  });
  function update(dt) {
    if (dt <= 0 || earned.size === tasks.length) return;
    if (player.slide?.last && player.slide.last !== slide) {
      slide = player.slide.last;
      stamp('chute');
    }
    if (player.free || player.slide?.active) {
      riding = null;
      stair = false;
      return;
    }
    if (player.state === 'ride' && !earned.has('pedal')) {
      const { x, z } = player.bike.pos;
      if (riding) {
        const d = Math.hypot(x - riding.x, z - riding.z);
        if (d < dt * 28 + 0.03) metres += d;
        if (metres >= 100) stamp('pedal');
      } else riding = {};
      riding.x = x;
      riding.z = z;
    } else riding = null;
    if (player.state !== 'walk') {
      stair = false;
      return;
    }
    const { x, y, z } = player.body.pos;
    if (!player.body.grounded) return;
    if (x > 200 && x < 207.5 && z > -279 && z < -269 && y > 4 && y < 8) stamp('maple');
    if (!earned.has('lunch') && x > 270 && x < 300 && z < -530 && z > -580) {
      const [u, v] = canteen.l(x, z);
      if (u >= flight.west - 0.3 && u <= flight.east + 0.3) {
        if (v > flight.foot - 0.8 && v < flight.foot + 5 && Math.abs(y - floor) < 0.25) stair = true;
        if (stair && v < flight.top + 0.3 && v > flight.top - 4 && Math.abs(y - upper) < 0.25) stamp('lunch');
      } else stair = false;
    } else stair = false;
  }
  return {
    earned,
    update,
    get metres() {
      return Math.min(100, Math.floor(metres));
    },
    get stored() {
      return stored;
    },
    transfer() {
      stamp('rail');
    },
    frame() {
      const { x, y, z } = player.body.pos;
      if (player.state === 'walk' && !player.free && Math.hypot(x - 313.632, z + 355.522) < 14 && Math.abs(y - 0.6) < 1) stamp('lens');
    },
  };
}
