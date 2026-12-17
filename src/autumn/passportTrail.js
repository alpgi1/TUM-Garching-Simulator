// Second collection. Stay in the authored, walkable aisles rather than
// placing triggers inside the models. Each starting point is a guide stop.
import { NF, FLOOR } from '../world/magistrale.js';
import { RECHNER } from '../world/rechner.js';
import { stationFrame, floorY } from '../world/platform.js';
import { W, upper } from '../world/mensa.js';
import { galFrame } from './galileo.js';

function spot([x, z], y, radius) {
  return { x, y, z, radius };
}
export const hiddenPlaces = [
  {
    id: 'beads', code: 'MI · 05', title: 'Before Java', stop: 'mi',
    hint: 'Turn back from the slides. Opposite the coffee counter, look up for a calculator made of wood. Stand by its blue doors.',
    note: 'An abacus hangs above the eastern Rechnerhalle entrance. Just beyond those doors you can try the Java exercise.',
    ...spot(NF.w(RECHNER.doors[1].u, -10.35), FLOOR, 2.25),
  },
  {
    id: 'glow', code: 'MW · EG', title: 'Liquid light', stop: 'mw',
    hint: 'Go through the glass entrance into Faculty Street. Three pools of amber light share one cabinet before the lift.',
    note: 'Three illuminated vessels sit in the exhibit. Look closely at the ticks on the glass and the rippled edges of the light.',
    ...spot([194.5, -273.25], 6.01, 2.45),
  },
  {
    id: 'shade', code: 'GALILEO', title: 'One open sky', stop: 'terrace',
    hint: 'Stay below street level. Find the only open parasol among the wooden chairs and step into its shade.',
    note: 'Two of the three parasols are folded. The open one sits between the first two tables by the lower landing.',
    ...spot(galFrame.w(203.08, 8.23), 0.6, 1.65),
  },
  {
    id: 'stars', code: 'U6 · C', title: 'Last stars', stop: 'platform',
    hint: 'Follow the platform lights past the middle lift. Walk to the foot of the stairs at exit C, the far end of the island.',
    note: 'There are three exits on this platform. The two end staircases each have eleven visible steps. Try counting them.',
    ...spot(stationFrame.w(0, 128.15), floorY, 2.8),
  },
  {
    id: 'trays', code: 'MENSA', title: 'Last plate', stop: 'mensa',
    hint: 'On the dining level, walk down the west aisle beside the long tables. Find the tray return in the south-west corner.',
    note: 'At the return, look back along the south side. A second return sits at the opposite end of the dining hall.',
    ...spot(W(11.25, 65.33), upper, 2.45),
  },
  {
    id: 'prism', code: 'MI · 09', title: 'Mirror twins', stop: 'mi',
    hint: 'Pass the slides on the north side and follow the aisle west. Find two golden triangles facing one another in a display window.',
    note: 'The ix-quadrat windows put a pair of triangles beside four wireframe solids. Their edges hint at the shapes inside.',
    ...spot(NF.w(-48.2, -9.93), FLOOR, 2.65),
  },
];

const storageKey = 'garching.hidden-places.1';
export function trail(player, announce, available = () => true) {
  const earned = new Set();
  let stored = true, active, candidate, seconds = 0;
  function merge() {
    try {
      const ids = JSON.parse(localStorage.getItem(storageKey));
      if (Array.isArray(ids)) for (const t of hiddenPlaces) if (ids.includes(t.id)) earned.add(t.id);
    } catch { stored = false; }
  }
  merge();
  function reset() {
    candidate = undefined;
    seconds = 0;
  }
  player.onPlace(reset);
  function update(dt) {
    if (earned.size === hiddenPlaces.length || dt <= 0) return;
    if (player.free || player.state !== 'walk' || player.slide?.active || !player.body.grounded) return reset();
    const p = player.body.pos;
    const target = hiddenPlaces.find(t => Math.abs(p.y - t.y) < 0.38 &&
      Math.hypot(p.x - t.x, p.z - t.z) <= t.radius && !earned.has(t.id) && available(t));
    if (!target) return reset();
    if (target !== candidate) {
      reset();
      candidate = target;
    }
    seconds += Math.min(0.1, dt);
    if (seconds < 0.18) return;
    merge();
    earned.add(target.id);
    if (active === target) active = undefined;
    try {
      localStorage.setItem(storageKey, JSON.stringify([...earned]));
      stored = true;
    } catch { stored = false; }
    announce(target.id, earned.size);
    reset();
  }
  return {
    targets: hiddenPlaces, earned, update,
    get stored() { return stored; },
    get active() { return active; },
    track(id) {
      active = hiddenPlaces.find(t => t.id === id && !earned.has(id) && available(t));
      return !!active;
    },
  };
}

// Angles use the same zero as FollowCamera (towards negative z).
export function bearing(p, yaw, target) {
  const dx = target.x - p.x, dz = target.z - p.z, dy = target.y - p.y;
  const angle = Math.atan2(dx, -dz) - yaw;
  const flat = Math.hypot(dx, dz);
  return {
    angle,
    label: flat < 12 && Math.abs(dy) > 1 ? dy > 0 ? 'Level above' : 'Level below'
      : flat <= target.radius ? 'On foot' : Math.ceil(flat) + ' m',
  };
}
