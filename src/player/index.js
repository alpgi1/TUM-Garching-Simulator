// index.js: the player: input, body, avatar and camera, put together.
//
// Click to hold the mouse, WASD or the arrows to walk, Shift to run, Space to jump, the wheel to stand closer or
// further back. With ?debug, F lets go of the player and flies (Space up, C down); F again drops the player there.
// With ?swing, E or the right mouse button shoots a web where the camera looks and holds it (see swing.js).
import * as THREE from 'three';
import { Body } from './body.js';
import { FollowCamera, FreeCamera } from './camera.js';
import { Input } from './input.js';
import { Swing } from './swing.js';

const _dir = new THREE.Vector3();

export class Player {
  constructor({ camera, dom, world, avatar, debug = false, swing = false }) {
    Object.assign(this, { world, avatar, debug, free: false });
    this.camera = camera;
    this.input = new Input(dom, { web: swing });
    this.body = new Body(world);
    if (swing) {
      this.web = this.body.web = new Swing(world);
      this.aim = null;                                 // where a web would stick now, or null
      this.webHeld = false; this.aimClock = 0;
      this.miss = 0;                                   // a web just shot at nothing: the crosshair says so for a moment
    }
    this.follow = new FollowCamera(camera, world);
    this.flight = new FreeCamera(camera, world.terrain);
  }

  get view() { return this.free ? this.flight : this.follow; }

  /** Put the player at the free spot nearest to x, z, looking along yaw (radians), the camera behind. */
  place(x, z, yaw = this.body.yaw, pitch) {
    const s = this.world.freeSpot(x, z);
    this.free = false;
    this.body.place(s.x, s.y, s.z, yaw);
    this.follow.snap(this.body, yaw, pitch);
    if (this.web) this.aimClock = 0;                   // look for a web anchor from here at the next frame
    this.avatar?.update(0, this.body, this.world);
    if (this.avatar) this.avatar.group.visible = true;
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
      let jump = input.pressed('jump');
      if (this.web) jump = this.#web(dt, jump);
      body.update(dt, { x: sy * m.y + cy * m.x, z: -cy * m.y + sy * m.x, run: input.run, jump });
      this.follow.update(dt, body, input.takeLook(), input.takeZoom());
    }
    if (this.avatar) {
      this.avatar.update(dt, body, this.world);
      this.avatar.group.visible = this.free || this.follow.dist > 0.55;       // not from inside the head
    }
  }

  /** The web: shot on pressing, let go on releasing, jumped off with Space. Returns whether the jump is still to do. */
  #web(dt, jump) {
    const { web, body, input, camera } = this, held = input.web;
    const look = () => this.web.find(camera.position, _dir.set(0, 0, -1).applyQuaternion(camera.quaternion), body);
    this.aimClock -= dt;
    if (!web.on && this.aimClock <= 0) { this.aim = look(); this.aimClock = 1 / 12; }      // for the marker, 12 times a second
    if (held && !this.webHeld) {
      this.aim = look();
      if (this.aim) web.attach(body, this.aim); else this.miss = 0.35;
    }
    if (!held && this.webHeld) web.release(body);
    if (jump && web.on) { web.release(body, true); jump = false; }
    this.webHeld = held;
    this.miss = Math.max(0, this.miss - dt);
    if (web.on) this.aim = null;
    return jump;
  }
}
