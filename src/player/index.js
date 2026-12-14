// index.js: the player: input, body, avatar and camera, put together.
//
// Click to hold the mouse, WASD or the arrows to walk, Shift to run, Space to jump, the wheel to stand closer or
// further back. With ?debug, F lets go of the player and flies (Space up, C down); F again drops the player there.
//
// Hooks for what comes later: onPlace(fn) hears every teleport, unstuck and placing (the bike, batch 4b.2, comes along);
// unstuck(fits) takes a test for the spot it goes to (the bike's room).
import { Body, RADIUS } from './body.js';
import { FollowCamera, FreeCamera } from './camera.js';
import { Input } from './input.js';
import { SafeTrail, inPit } from './safe.js';

export class Player {
  constructor({ camera, dom, world, avatar, debug = false }) {
    Object.assign(this, { world, avatar, debug, free: false });
    this.camera = camera;
    this.input = new Input(dom);
    this.body = new Body(world);
    this.follow = new FollowCamera(camera, world);
    this.flight = new FreeCamera(camera, world.terrain);
    this.safe = new SafeTrail(world);
    this.placed = [];
  }

  /** fn({ x, y, z, yaw, why }) after the player is put somewhere: why is 'place' (a teleport, the start) or 'unstuck'. */
  onPlace(fn) { this.placed.push(fn); }

  get view() { return this.free ? this.flight : this.follow; }

  /** Put the player at the free spot nearest to x, z (not in a stair pit), looking along yaw (radians), the camera behind. */
  place(x, z, yaw = this.body.yaw, pitch) {
    const s = this.world.freeSpot(x, z, RADIUS, 1.8, (px, py, pz) => !inPit(this.world, px, pz));
    this.safe.clear();
    return this.put(s, yaw, pitch, 'place');
  }

  /** Put the player exactly at s { x, y, z }. */
  put(s, yaw = this.body.yaw, pitch, why = 'place') {
    this.free = false;
    this.body.place(s.x, s.y, s.z, yaw);
    this.follow.snap(this.body, yaw, pitch);
    this.avatar?.update(0, this.body, this.world);
    if (this.avatar) this.avatar.group.visible = true;
    for (const fn of this.placed) fn({ x: s.x, y: s.y, z: s.z, yaw, why });
    return s;
  }

  /**
   * Out of a spot the player cannot leave: back along the trail of good spots, or to the nearest free one (safe.js).
   * fits(x, y, z, yaw), if given, must accept the spot as well. The camera keeps its direction.
   */
  unstuck(fits = null) {
    const s = this.safe.unstuck(this.body, fits);
    this.put(s, s.yaw, this.follow.pitch, 'unstuck');
    return s;
  }

  /** Let go of the player and hold the camera at a point. */
  fly(x, y, z, yaw = this.view.yaw, pitch = this.view.pitch) {
    this.free = true;
    this.camera.position.set(x, y, z);
    this.flight.set(yaw, pitch);
  }

  update(dt) {
    const { input, body } = this;
    if (input.pressed('camera') && this.debug) {
      const p = this.camera.position;
      if (this.free) this.place(p.x, p.z, this.flight.yaw); else this.fly(p.x, p.y, p.z);
    }
    if (this.free) {
      this.flight.update(dt, input);
      body.update(dt, { x: 0, z: 0, run: false, jump: false });
    } else {
      const m = input.move, sy = Math.sin(this.follow.yaw), cy = Math.cos(this.follow.yaw);
      body.update(dt, { x: sy * m.y + cy * m.x, z: -cy * m.y + sy * m.x, run: input.run, jump: input.pressed('jump') });
      this.follow.update(dt, body, input.takeLook(), input.takeZoom());
      this.safe.update(dt, body);
    }
    if (this.avatar) {
      this.avatar.update(dt, body, this.world);
      this.avatar.group.visible = this.free || this.follow.dist > 0.55;       // not from inside the head
    }
  }
}
