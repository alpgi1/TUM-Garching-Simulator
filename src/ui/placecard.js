// placecard.js: the name of a place at the top of the screen when the player walks into it, or right after a teleport
// there. The innermost zone wins (the higher tier, then the smaller zone); a place shows at most once in 90 seconds when
// walked into; a new card replaces the old one with a short cross-fade; none while the full map is open.
import { KIND } from './map/vectors.js';
import { el } from './panel.js';

const COOLDOWN = 90, IN = 0.4, STAY = 4, OUT = 0.6, SWAP = 0.2;

export class PlaceCards {
  constructor() {
    this.name = el('div.name');
    this.sub = el('div.sub');
    this.root = el('div#placecard.card', { role: 'status', 'aria-live': 'polite' }, this.name, this.sub);
    document.body.append(this.root);
    this.current = null;                               // the place the player is in now
    this.seen = new Map();                             // place id -> time its card was last shown
    this.time = 0;
    this.timers = [];
    this.showing = null;
    this.paused = false;
  }

  /** The two lines of a place's card: its name, then its German name (when it differs) and its kind. */
  static lines(p) {
    const kind = KIND[p.kind] ?? '', de = p.de && p.de !== p.name ? p.de : null;
    return [p.name, [de, kind].filter(Boolean).join(' · ')];
  }

  /** Call every frame with the place the player is in (MapData.placeAt) and whether they walk or ride. */
  update(dt, p, moving) {
    this.time += dt;
    const was = this.current;
    this.current = p;
    if (!p || p === was || !moving || this.paused) return;
    const last = this.seen.get(p.id);
    if (last !== undefined && this.time - last < COOLDOWN) return;
    this.show(p);
  }

  /** Right after a teleport to a place: its card, whatever the cooldown. */
  arrive(p, o) { this.current = p; this.show(p, o); }

  /** Show a place's card; stay: until the next one (for screenshots). */
  show(p, { stay = false } = {}) {
    if (this.paused) return;
    this.seen.set(p.id, this.time);
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
    const r = this.root, later = (s, fn) => this.timers.push(setTimeout(fn, s * 1000));
    const put = () => {
      const [a, b] = PlaceCards.lines(p);
      this.name.textContent = a; this.sub.textContent = b;
      this.showing = p.id;
      r.classList.remove('swap', 'out');
      void r.offsetWidth;                              // start the fade from where it is
      r.classList.add('on');
      if (!stay) later(IN + STAY, () => { r.classList.add('out'); r.classList.remove('on'); later(OUT, () => { this.showing = null; }); });
    };
    if (r.classList.contains('on')) {                   // a card is up: fade it quickly, then the new one
      r.classList.add('swap'); r.classList.remove('on', 'out');
      later(SWAP, put);
    } else put();
  }

  /** Take the card away at once (the full map opens). */
  hide() {
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
    this.root.classList.remove('on');
    this.showing = null;
  }
}
