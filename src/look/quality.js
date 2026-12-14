// quality.js: keeps the frame rate up on slower machines by changing the render resolution.
//
// Frame times come from the animation loop (GPU timestamps are not reliable everywhere). When the average frame of the
// last second and a half is slower than about 56 fps, the pixel ratio steps down (the average, not the median: with vsync a
// struggling GPU shows as a mix of 17 and 33 ms frames, and the median hides it); when it has stayed at the display's rate
// for a while, it tries one step up again. A step up that makes things slow again is undone, and further steps up
// wait longer each time, so the resolution does not keep bouncing.
//
// ?dpr=1.5 sets the highest pixel ratio (default 1.5, never above the screen's own), ?quality=fixed turns this off.

const STEP = 0.25, MIN_DPR = 0.75;
const SLOW_MS = 17.8;               // below about 56 fps: dropped frames on a 60 Hz display
const SMOOTH_MS = 17.0;             // every frame on time at 60 Hz (or better)
const WINDOW_S = 1.5;               // seconds of frames per decision (at least 20 frames)
const UP_AFTER_S = 6;               // seconds of smooth frames before trying a higher resolution

export class AutoQuality {
  constructor(renderer, { maxDpr, enabled = true, onChange = () => {} }) {
    this.renderer = renderer;
    this.max = maxDpr;
    this.dpr = maxDpr;
    this.enabled = enabled;
    this.onChange = onChange;
    this.times = [];
    this.span = 0;
    this.smoothFor = 0;
    this.cooldown = 3;              // let the first frames (shader compiles, uploads) pass
    this.upBlockedFor = 0;
    this.backoff = 20;
    this.lastUp = -1;
  }

  setDpr(dpr) {
    this.dpr = Math.max(MIN_DPR, Math.min(this.max, Math.round(dpr / STEP) * STEP));
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(innerWidth, innerHeight);
    this.times.length = 0;
    this.span = 0;
    this.onChange(this.dpr);
  }

  /** Call once per animation frame with the real time since the last frame, in seconds. */
  frame(dt) {
    if (!this.enabled || document.visibilityState !== 'visible') return;
    if (dt > 0.25) { this.times.length = 0; this.span = 0; return; }    // a stall or a tab switch says nothing about the GPU
    this.cooldown -= dt;
    this.upBlockedFor -= dt;
    this.times.push(dt * 1000);
    this.span += dt;
    if (this.span < WINDOW_S || this.times.length < 20 || this.cooldown > 0) return;
    const mean = this.times.reduce((a, b) => a + b, 0) / this.times.length;
    const span = this.span;
    this.times.length = 0;
    this.span = 0;
    if (mean > SLOW_MS && this.dpr > MIN_DPR) {
      // a step up that did not hold: go back, and wait longer before the next try
      if (this.lastUp >= 0 && performance.now() - this.lastUp < 4000) { this.upBlockedFor = this.backoff; this.backoff *= 2; }
      this.lastUp = -1;
      this.smoothFor = 0;
      this.cooldown = 1;
      this.setDpr(this.dpr - STEP);
      return;
    }
    this.smoothFor = mean < SMOOTH_MS ? this.smoothFor + span : 0;
    if (this.smoothFor > UP_AFTER_S && this.dpr < this.max && this.upBlockedFor <= 0) {
      this.smoothFor = 0;
      this.cooldown = 1;
      this.lastUp = performance.now();
      this.setDpr(this.dpr + STEP);
    }
  }
}
