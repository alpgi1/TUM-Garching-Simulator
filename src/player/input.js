// input.js: keyboard and mouse turned into what the player wants to do, so that another device (a gamepad, a touch
// screen) only has to fill in the same fields.
//
//   move    { x, y }  right and forward, -1..1
//   run     held
//   look    { x, y }  radians to turn since the last take()
//   zoom    wheel steps since the last take()
//   pressed(name)     true once per key press: 'jump', 'camera', ...
//   on(name, fn)      fn(name) at once on a key press, also while a panel holds the keys (for map, north, escape)
//   block(on)         a panel is open: the player's keys do nothing until it closes
const KEYS = {
  KeyW: ['y', 1], ArrowUp: ['y', 1], KeyS: ['y', -1], ArrowDown: ['y', -1],
  KeyD: ['x', 1], ArrowRight: ['x', 1], KeyA: ['x', -1], ArrowLeft: ['x', -1],
};
const ACTIONS = { Space: 'jump', KeyF: 'camera', KeyE: 'interact', KeyQ: 'bell', KeyM: 'map', KeyN: 'north', KeyR: 'unstuck', Escape: 'escape' };
const PANEL_KEYS = new Set(['map', 'north', 'escape']);          // still heard while a panel is open
const LOOK = 0.0024;                                   // radians per pixel of mouse travel

export class Input {
  constructor(dom) {
    this.held = new Set();
    this.mouseWeb = false;
    dom.addEventListener('contextmenu', e => e.preventDefault());
    dom.addEventListener('mousedown', e => { if (!this.blocked && e.button === 2) this.mouseWeb = true; });
    addEventListener('mouseup', e => { if (e.button === 2) this.mouseWeb = false; });
    this.once = new Map();                             // action -> time it was pressed
    this.look = { x: 0, y: 0 };
    this.zoom = 0;
    this.override = null;                              // { x, y, run } from a script, in place of the keys
    this.blocked = false;
    this.listeners = new Map();
    let drag = false;

    // Click to hold the mouse; where the browser will not (an embedded view), dragging looks around as well.
    dom.addEventListener('pointerdown', e => { if (e.button !== 0 || e.pointerType === 'touch' || this.blocked) return; drag = true; if (e.pointerType === 'mouse') dom.requestPointerLock?.()?.catch?.(() => {}); });
    addEventListener('pointerup', () => { drag = false; });
    addEventListener('mousemove', e => {
      if (document.pointerLockElement !== dom && !drag) return;
      this.look.x += e.movementX * LOOK;
      this.look.y -= e.movementY * LOOK;
    });
    dom.addEventListener('wheel', e => { this.zoom += Math.sign(e.deltaY) * Math.min(1, Math.abs(e.deltaY) / 60); e.preventDefault(); }, { passive: false });

    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea')) return;   // browser shortcuts
      const action = ACTIONS[e.code];
      if (this.blocked) { if (!e.repeat && PANEL_KEYS.has(action)) { e.preventDefault(); this.#emit(action); } return; }
      if (e.code in KEYS || e.code in ACTIONS) e.preventDefault();                                // no page scrolling
      if (!e.repeat && action) { this.once.set(action, performance.now()); this.#emit(action); }
      this.held.add(e.code);
    });
    addEventListener('keyup', e => {
      if (e.key === 'Meta') this.held.clear();         // macOS sends no keyup for keys let go while Command is down
      this.held.delete(e.code);
    });
    addEventListener('blur', () => { this.mouseWeb = false; this.held.clear(); this.once.clear(); drag = false; });
  }

  get move() {
    if (this.override) return { x: this.override.x ?? 0, y: this.override.y ?? 0 };
    let x = 0, y = 0;
    for (const code of this.held) { const k = KEYS[code]; if (k) k[0] === 'x' ? x += k[1] : y += k[1]; }
    if (!x && !y && this.touch && !this.blocked) return { x: this.touch.x, y: this.touch.y };
    x = Math.sign(x); y = Math.sign(y);                // W and the up arrow together are still one step forward
    return x && y ? { x: x * Math.SQRT1_2, y: y * Math.SQRT1_2 } : { x, y };
  }

  on(name, fn) { if (!this.listeners.has(name)) this.listeners.set(name, []); this.listeners.get(name).push(fn); }
  #emit(name) { for (const fn of this.listeners.get(name) ?? []) fn(name); }

  /** While a panel is open the keys are its own: nothing held, nothing looked at. */
  block(on) {
    this.touch?.reset();
    this.blocked = on; this.mouseWeb = false;
    this.held.clear(); this.once.clear();
    this.look = { x: 0, y: 0 }; this.zoom = 0;
  }

  get web() { return !this.blocked && (this.override ? !!this.override.web : this.mouseWeb || !!this.touch?.web || this.held.has('KeyX')); }
  get run() { return this.override ? !!this.override.run : !!this.touch?.run || this.held.has('ShiftLeft') || this.held.has('ShiftRight'); }
  has(code) { return this.held.has(code); }
  press(name) { this.once.set(name, performance.now()); }

  /** True once per press; a press older than `within` ms is forgotten. */
  pressed(name, within = 150) {
    const t = this.once.get(name);
    if (t === undefined) return false;
    this.once.delete(name);
    return performance.now() - t < within;
  }

  takeLook() { const l = this.look; this.look = { x: 0, y: 0 }; return l; }
  takeZoom() { const z = this.zoom; this.zoom = 0; return z; }
}
