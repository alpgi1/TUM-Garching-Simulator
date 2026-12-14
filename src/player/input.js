// input.js: keyboard and mouse turned into what the player wants to do, so that another device (a gamepad, a touch
// screen) only has to fill in the same fields.
//
//   move    { x, y }  right and forward, -1..1
//   run     held
//   look    { x, y }  radians to turn since the last take()
//   zoom    wheel steps since the last take()
//   pressed(name)     true once per key press: 'jump', 'camera', ...
const KEYS = {
  KeyW: ['y', 1], ArrowUp: ['y', 1], KeyS: ['y', -1], ArrowDown: ['y', -1],
  KeyD: ['x', 1], ArrowRight: ['x', 1], KeyA: ['x', -1], ArrowLeft: ['x', -1],
};
const ACTIONS = { Space: 'jump', KeyF: 'camera' };
const LOOK = 0.0024;                                   // radians per pixel of mouse travel

export class Input {
  constructor(dom) {
    this.held = new Set();
    this.once = new Map();                             // action -> time it was pressed
    this.look = { x: 0, y: 0 };
    this.zoom = 0;
    this.override = null;                              // { x, y, run } from a script, in place of the keys
    let drag = false;

    // Click to hold the mouse; where the browser will not (an embedded view), dragging looks around as well.
    dom.addEventListener('pointerdown', e => { drag = true; if (e.pointerType === 'mouse') dom.requestPointerLock?.()?.catch?.(() => {}); });
    addEventListener('pointerup', () => { drag = false; });
    addEventListener('mousemove', e => {
      if (document.pointerLockElement !== dom && !drag) return;
      this.look.x += e.movementX * LOOK;
      this.look.y -= e.movementY * LOOK;
    });
    dom.addEventListener('wheel', e => { this.zoom += Math.sign(e.deltaY) * Math.min(1, Math.abs(e.deltaY) / 60); e.preventDefault(); }, { passive: false });

    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea')) return;   // browser shortcuts
      if (e.code in KEYS || e.code in ACTIONS) e.preventDefault();                                // no page scrolling
      if (!e.repeat && ACTIONS[e.code]) this.once.set(ACTIONS[e.code], performance.now());
      this.held.add(e.code);
    });
    addEventListener('keyup', e => {
      if (e.key === 'Meta') this.held.clear();         // macOS sends no keyup for keys let go while Command is down
      this.held.delete(e.code);
    });
    addEventListener('blur', () => { this.held.clear(); drag = false; });
  }

  get move() {
    if (this.override) return { x: this.override.x ?? 0, y: this.override.y ?? 0 };
    let x = 0, y = 0;
    for (const code of this.held) { const k = KEYS[code]; if (k) k[0] === 'x' ? x += k[1] : y += k[1]; }
    x = Math.sign(x); y = Math.sign(y);                // W and the up arrow together are still one step forward
    return x && y ? { x: x * Math.SQRT1_2, y: y * Math.SQRT1_2 } : { x, y };
  }

  get run() { return this.override ? !!this.override.run : this.held.has('ShiftLeft') || this.held.has('ShiftRight'); }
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
