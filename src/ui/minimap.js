// minimap.js: the round map at the top left, with the compass on its rim, and under it the bearing and the place the
// player is in. Heading-up by default (the camera's view points up), north-up with N. It is drawn only when something
// changed (moved half a pixel or turned half a degree), at most 30 times a second.
import { MapView, drawVectors, drawArrow, drawPin, drawBike, BLUE, INK, FONT } from './map/vectors.js';
import { el } from './panel.js';

const SIZE = 176;                                     // CSS pixels across
const SPAN = { walk: 180, ride: 260 };                // metres across; eased over a second when it changes
const POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

export const bearing = deg => { const d = ((Math.round(deg) % 360) + 360) % 360; return `${POINTS[Math.round(d / 45) % 8]} ${d}°`; };

export class Minimap {
  /**
   * @param {object} o  data (MapData), tiles (BaseTiles), settings, onClick (opens the full map)
   */
  constructor({ data, tiles, settings, onClick }) {
    Object.assign(this, { data, tiles, settings });
    this.canvas = el('canvas', { width: SIZE, height: SIZE, title: 'Map (M)', onclick: onClick });
    this.bearing = el('b');
    this.place = el('span');
    this.root = el('div#minimap', {}, this.canvas, el('div.where.card', {}, this.bearing, this.place));
    document.body.append(this.root);
    this.span = SPAN.walk;
    this.want = SPAN.walk;
    this.markers = [];                                // { kind: 'pin' | 'bike', x, z }: drawn on the rim when outside
    this.hold = 0;                                    // 0..1: the unstuck ring around the arrow
    this.last = null;
    this.wait = 0;
    this.redraws = { n: 0, ms: 0 };
    this.shown = settings.get('minimap');
    this.root.classList.toggle('off', !this.shown);
    settings.on(k => { if (k === 'minimap') { this.shown = settings.get('minimap'); this.root.classList.toggle('off', !this.shown); } this.last = null; });
  }

  /** The bike (4b.2) widens the view while riding. */
  set riding(on) { this.want = on ? SPAN.ride : SPAN.walk; }

  set hidden(on) { this.root.classList.toggle('hidden', on); }

  /**
   * @param {number} dt
   * @param {{ x, z, yaw }} at  the player's place and the camera's yaw (radians, compass)
   * @param {string|null} placeName
   */
  update(dt, at, placeName) {
    this.wait -= dt;
    if (this.span !== this.want) {
      const k = 1 - Math.exp(-4 * dt);
      this.span += (this.want - this.span) * k;
      if (Math.abs(this.span - this.want) < 0.2) this.span = this.want;
    }
    if (!this.shown && this.hold <= 0) return;           // (it shows up while R is held: the ring is on it)
    const north = this.settings.get('north'), ppm = SIZE / this.span;
    const rot = north ? 0 : -at.yaw;
    const marks = this.markers.map(m => `${m.kind}${Math.round(m.x * ppm)},${Math.round(m.z * ppm)}`).join();
    const key = { x: at.x, z: at.z, yaw: at.yaw, span: this.span, hold: this.hold, name: placeName, north, marks };
    const l = this.last;
    const changed = !l || l.north !== north || l.name !== placeName || l.marks !== key.marks || Math.abs(l.span - key.span) > 0.05 || Math.abs(l.hold - key.hold) > 0.01 ||
      Math.hypot(l.x - at.x, l.z - at.z) * ppm >= 0.5 || Math.abs(l.yaw - at.yaw) * 180 / Math.PI >= 0.5 || this.pending;
    if (!changed || this.wait > 0) return;
    this.wait = 1 / 30;
    this.last = key;
    const t0 = performance.now();
    this.draw(at, rot, ppm, placeName);
    const ms = performance.now() - t0;
    this.redraws.n++; this.redraws.ms += ms;
    this.redraws.last = ms;
  }

  draw(at, rot, ppm, placeName) {
    const dpr = Math.min(devicePixelRatio || 1, 3), px = Math.round(SIZE * dpr);
    if (this.canvas.width !== px) { this.canvas.width = this.canvas.height = px; }
    const ctx = this.canvas.getContext('2d'), R = SIZE / 2;
    const view = new MapView({ cx: at.x, cz: at.z, ppm, rot, w: SIZE, h: SIZE });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.save();
    ctx.beginPath(); ctx.arc(R, R, R, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#f3f0e9'; ctx.fillRect(0, 0, SIZE, SIZE);
    this.pending = this.tiles.draw(ctx, view, dpr, 4);
    const inside = b => [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1]].every(([x, y]) => Math.hypot(x - R, y - R) < R - 16);
    const arrow = { x0: R - 11, y0: R - 11, x1: R + 11, y1: R + 11 };
    drawVectors(ctx, view, this.data, { obstacles: [arrow], inside, streets: true });
    // markers: where they are, or on the rim towards them
    for (const m of this.markers) {
      let x = view.sx(m.x, m.z), y = view.sy(m.x, m.z);
      const d = Math.hypot(x - R, y - R), out = d > R - 12;
      if (out) { x = R + (x - R) / d * (R - 12); y = R + (y - R) / d * (R - 12); }
      if (m.kind === 'pin') drawPin(ctx, x, y + (out ? 8 : 0), out ? 16 : 20);
      else if (m.kind === 'bike') drawBike(ctx, x, y, out ? 15 : 17, true);
    }
    // the player: pointing up in heading-up mode, along its facing in north-up
    drawArrow(ctx, R, R, this.settings.get('north') ? at.yaw : 0, 15);
    if (this.hold > 0) {                              // the unstuck ring: a white track, filled in TUM blue
      ctx.beginPath(); ctx.arc(R, R, 17, 0, Math.PI * 2); ctx.lineWidth = 6; ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = 0.9; ctx.stroke(); ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(R, R, 17, -Math.PI / 2, -Math.PI / 2 + this.hold * Math.PI * 2);
      ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.strokeStyle = BLUE; ctx.stroke();
    }
    ctx.restore();
    this.#rim(ctx, R, rot);
    this.bearing.textContent = bearing(at.yaw * 180 / Math.PI);
    this.place.textContent = placeName ?? '';
  }

  /** The compass: ticks every 30 degrees and the four letters on the edge, N in blue. */
  #rim(ctx, R, rot) {
    ctx.save();
    ctx.translate(R, R);
    ctx.rotate(rot);
    ctx.strokeStyle = INK; ctx.lineCap = 'round';
    for (let k = 0; k < 12; k++) {
      if (k % 3 === 0) continue;
      const a = k * Math.PI / 6, s = Math.sin(a), c = -Math.cos(a);
      ctx.beginPath(); ctx.moveTo(s * (R - 2), c * (R - 2)); ctx.lineTo(s * (R - 7), c * (R - 7));
      ctx.lineWidth = 1.4; ctx.globalAlpha = 0.45; ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ['N', 'E', 'S', 'W'].forEach((t, k) => {
      const a = k * Math.PI / 2, x = Math.sin(a) * (R - 10), y = -Math.cos(a) * (R - 10);
      ctx.save();
      ctx.translate(x, y); ctx.rotate(-rot);           // letters stay upright
      ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
      ctx.fillStyle = t === 'N' ? BLUE : '#ffffff'; ctx.globalAlpha = t === 'N' ? 1 : 0.92; ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = t === 'N' ? '#ffffff' : INK; ctx.font = `700 10.5px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(t, 0, 0.5);
      ctx.restore();
    });
    ctx.restore();
  }
}
