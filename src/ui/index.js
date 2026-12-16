// index.js: the UI shell put together: the minimap with its compass, the full map (M), place cards, the credits, getting
// unstuck (hold R, or the button on the map) and the share link.
//
//   const ui = createUI(app, { data, tiles });   once the player exists
//   ui.update(dt)                                 every frame the world runs (not while the map is open)
//
// app.paused is true while a panel that stops the 3D view is open (the full map); src/main.js then skips the frame.
// The bike (4b.2): the minimap widens while riding (minimap.riding) and shows where the bike was left (a 'bike' marker,
// on the rim when it is out of view). Hooks for later: settings.volume and settings.muted (the sounds, 4b.3).
import { Panels } from './panel.js';
import { Settings } from './settings.js';
import { Minimap } from './minimap.js';
import { FullMap } from './fullmap.js';
import { PlaceCards } from './placecard.js';
import { Credits } from './credits.js';
import { shareLink } from './share.js';
import { soundControls } from './sound.js';

const HOLD = 1;                                        // seconds R is held for unstuck
const REACHED = 8;                                     // metres from a pin that count as there

export function createUI(app, { data, tiles, settings = new Settings() }) {
  const { player, camera } = app, input = player.input;
  const where = () => { const p = player.free ? camera.position : player.body.pos; return { x: p.x, z: p.z, yaw: player.view.yaw }; };
  let arrival = null;                                  // the last teleport to a place: { id, x, z }, for ?p= links
  let holdFrom = null, holdDone = false, hold = 0;

  const panels = new Panels({
    input,
    onChange: open => {
      app.paused = open.some(p => p.pause);
      minimap.hidden = open.length > 0;
      cards.paused = open.length > 0;
      if (open.length) cards.hide();
      // a spot chosen on the map but not gone to stays on the minimap as a pin
      if (!fullmap.isOpen && fullmap.target && !fullmap.target.place) minimap.markers = [...minimap.markers.filter(m => m.kind !== 'pin'), { kind: 'pin', x: fullmap.target.x, z: fullmap.target.z }];
    },
  });

  /** Teleport: to a place's door spot or a spot, looking along yaw (radians; null keeps the camera's direction). */
  const go = ({ x, z, yaw = null, place = null, card = true }) => {
    const s = player.place(x, z, yaw ?? player.view.yaw);
    arrival = place ? { id: place.id, x: s.x, z: s.z } : null;
    minimap.markers = minimap.markers.filter(m => m.kind !== 'pin');
    if (place && card) cards.arrive(place);
    return s;
  };
  const unstuck = () => {
    panels.closeAll();
    arrival = null;
    return player.unstuck();
  };
  const link = () => {
    if (player.study?.inside) return shareLink(location.href, { visit: 'rechnerhalle' });
    if (player.lecture?.inside) return shareLink(location.href, { visit: 'mw2001' });
    const me = where(), deg = 180 / Math.PI;
    const there = arrival && Math.hypot(me.x - arrival.x, me.z - arrival.z) < 2;
    return shareLink(location.href, there ? { place: arrival.id } : { at: { x: me.x, z: me.z, yaw: me.yaw * deg, pitch: player.view.pitch * deg } });
  };

  const credits = new Credits({ panels });
  const minimap = new Minimap({ data, tiles, settings, onClick: () => fullmap.open() });
  const fullmap = new FullMap({ data, tiles, panels, settings, where, onGo: go, onUnstuck: unstuck, onCredits: () => credits.open(), link });
  const cards = new PlaceCards();

  // the sound settings (batch 4b.3) in the map's footer, before the credit line
  fullmap.panel.root.querySelector('footer .credit')?.before(soundControls({ settings, keys: { map: () => panels.closeAll(), north: () => settings.set('north', !settings.get('north')) } }));

  input.on('map', () => (panels.any ? panels.closeAll() : fullmap.open()));
  input.on('north', () => settings.set('north', !settings.get('north')));

  const ui = {
    panels, settings, minimap, fullmap, cards, credits, data, tiles, go, unstuck, link,
    holdShown: null,                                   // a fixed ring for screenshots (sim.hold)
    get place() { const me = where(); return data.placeAt(me.x, me.z); },

    /** A place by id, for links and the debug handles. */
    byId: id => data.byId[id] ?? null,

    /** Go to a place's door spot (share links, sim.teleport); card: show its place card. */
    goPlace(id, { card = true } = {}) {
      const p = data.byId[id];
      if (!p) return null;
      const [x, z, yaw] = p.door ?? [p.x, p.z, null];
      return go({ x, z, yaw: yaw == null ? null : yaw * Math.PI / 180, place: p, card });
    },

    update(dt) {
      if (app.paused) return;
      const me = where(), here = data.placeAt(me.x, me.z);
      // hold R: the ring fills in a second, then the player is put back on a good spot
      // (timed by the clock, not by frames: a slow frame must not stretch the second)
      if (!panels.any && !player.free && input.has('KeyR')) {
        const now = performance.now();
        holdFrom ??= now;
        hold = holdDone ? 0 : (now - holdFrom) / 1000;
        if (!holdDone && hold >= HOLD) { holdDone = true; hold = 0; unstuck(); }
      } else { holdFrom = null; holdDone = false; hold = 0; }
      minimap.hold = ui.holdShown ?? Math.min(hold / HOLD, 1);
      // without the minimap, it shows up while R is held: the ring is on it
      minimap.root.classList.toggle('holding', minimap.hold > 0);
      if (minimap.markers.length) minimap.markers = minimap.markers.filter(m => m.kind !== 'pin' || Math.hypot(m.x - me.x, m.z - me.z) > REACHED);
      // the bike where it stands (not while riding it, nor right beside it, under the arrow)
      const bike = player.bike?.pos, mark = minimap.markers.find(m => m.kind === 'bike');
      minimap.riding = !!player.riding;
      if (!bike || player.riding || Math.hypot(bike.x - me.x, bike.z - me.z) < 6) { if (mark) minimap.markers = minimap.markers.filter(m => m !== mark); }
      else if (!mark) minimap.markers = [...minimap.markers, { kind: 'bike', x: bike.x, z: bike.z }];
      else { mark.x = bike.x; mark.z = bike.z; }
      minimap.update(dt, me, here?.name ?? null);
      cards.update(dt, here, !player.free && player.body.speed > 0.3);
    },

    /** After loading: the card of the place the player starts in. */
    start() { const p = ui.place; if (p) setTimeout(() => cards.arrive(p), 900); },
  };
  return ui;
}
