// camera.js: the two ways to look at the campus.
//
//   FollowCamera   behind the player: the mouse turns it, walking brings it slowly back behind the player, walls and
//                  the ground pull it in, running widens the view a little. On the bike it stands further back and a
//                  little higher, comes back behind sooner, looks a little into turns, and widens with speed (66 to
//                  78 degrees between 2 and 7 m/s); a crash shakes it
//   FreeCamera     flies anywhere (F in debug mode, and every measurement through window.sim)
//
// Every smoothing here is the exact solution of "move towards the target at a rate", so the camera behaves the same at
// any frame rate.
import * as THREE from 'three';
import { CameraShell } from './cameraShell.js';

const clamp = THREE.MathUtils.clamp;
export const FOV = 62, RUN_FOV = 68;
export const RIDE_FOV = 66, RIDE_FOV_MAX = 78;          // on the bike: 66 degrees, up to 78 at speed
const RIDE_DIST = 4.6 / 3.7, RIDE_UP = 0.3;            // on the bike: this much further back, this much higher (m)
const turnTo = (a, b) => { const d = b - a; return d - Math.round(d / (2 * Math.PI)) * 2 * Math.PI; };
const orient = (camera, yaw, pitch) => camera.rotation.set(pitch, -yaw, 0, 'YXZ');

export class FollowCamera {
  constructor(camera, world) {
    Object.assign(this, { camera, world, yaw: 0, pitch: -0.14, want: 3.7, dist: 3.7, idle: 9, fov: FOV, shake: 0, shakeT: 0 });
    this.shoulder = 0.22; this.restPitch = -0.14;
    this.swing = 0; this.sway = 0; this.stride = 0; this.contact = 0;
    this.shell = new CameraShell();
    this.pivot = new THREE.Vector3();
    this.target = new THREE.Vector3();
    this.from = new THREE.Vector3();
    this.dir = new THREE.Vector3();
  }

  /** Jump behind the player without any easing. ride: as for update(). */
  snap(body, yaw = body.yaw, pitch = -0.14, ride = null) {
    this.swing = 0; this.yaw = yaw; this.pitch = pitch; this.idle = 9;
    this.target.copy(body.shown).y += 1.5 + RIDE_UP * (ride?.on ?? 0);
    this.stride = this.contact = 0;
    this.pivot.copy(this.target);
    this.dist = this.want;
    this.update(0, body, { x: 0, y: 0 }, 0, ride);
  }

  /** A knock: the camera shakes with this strength (0..1) and settles in about half a second. */
  knock(strength) { this.shake = Math.max(this.shake, Math.min(1, strength)); }

  /**
   * @param {object|null} ride  on the bike: { on (0 walking .. 1 riding, eased), rate (yaw rate, rad/s) }
   */
  update(dt, body, look, zoom, ride = null) {
    const on = ride?.on ?? 0, speed = body.speed, running = clamp((speed - 1.6) / 2.2, 0, 1) * (1 - on);
    const fast = THREE.MathUtils.smoothstep(speed, 2, 7) * on;
    this.swing += ((body.web?.on || body.flying ? 1 : 0) - this.swing) * (1 - Math.exp(-3 * dt));
    const sw = this.swing, air = sw ? clamp((body.vel.length() - 3) / 15, 0, 1) : 0;
    // --- turning
    if (look.x || look.y) this.idle = 0; else this.idle += dt;
    this.yaw += look.x;
    this.pitch = clamp(this.pitch + look.y, -1.25, 1.28);
    this.want = clamp(this.want * Math.exp(zoom * 0.12), 1.6, 9);
    const wait = 0.9 - 0.55 * on;
    if (this.idle > wait && speed > 0.5) {
      // back behind the player, faster when running. The rate fades to nothing for a player walking sideways or towards
      // the camera, or the two would chase each other round in circles. A bike only goes where it points, so on the bike
      // it comes round in any case, and aims a little ahead into a turn
      const ahead = ride ? clamp(ride.rate * 0.3, -0.35, 0.35) * on : 0;
      const d = turnTo(this.yaw, body.yaw + ahead), along = Math.max(0, Math.cos(d)) * (1 - on) + on;
      const ease = clamp((this.idle - wait) / (0.8 - 0.4 * on), 0, 1);
      this.yaw += Math.sin(d) * along * (1 - Math.exp(-(0.9 + 1.3 * running + (1.6 + 1.6 * fast) * on) * ease * dt));
      this.pitch += (this.restPitch * (1 - on) - 0.17 * on - this.pitch) * (1 - Math.exp(-(0.5 + 0.7 * on) * ease * dt));
    }

    // --- following: exact for a target moving steadily through the frame
    const t = this.target, was = this.from.copy(t);
    t.copy(body.shown).y += 1.5 + RIDE_UP * on;
    if (dt > 0) for (const [axis, k0] of [['x', 13], ['y', 9], ['z', 13]]) {
      const v = (t[axis] - was[axis]) / dt, k = k0 * (1 + 0.7 * sw);
      this.pivot[axis] = t[axis] - v / k + (this.pivot[axis] - was[axis] + v / k) * Math.exp(-k * dt);
    }

    // --- standing back, as far as there is room
    const cp = Math.cos(this.pitch), dir = this.dir.set(-Math.sin(this.yaw) * cp, -Math.sin(this.pitch), Math.cos(this.yaw) * cp);
    const side = (this.shoulder * (1 - on) + 0.22 * on) * clamp(this.dist / 3, 0, 1);
    const eye = this.from.copy(this.pivot);
    eye.x += Math.cos(this.yaw) * side; eye.z += Math.sin(this.yaw) * side;
    if (this.sway) {
      const rate = speed / (1.816 + 0.574 * running);
      this.stride += dt * rate * Math.PI * 2;
      const amplitude = body.grounded ? clamp(speed / 1.4, 0, 1) * (1 - on) : 0;
      this.contact += (amplitude - this.contact) * (1 - Math.exp(-10 * dt));
      const drift = this.sway * this.contact * Math.sin(this.stride) * 0.016;
      eye.x += Math.cos(this.yaw) * drift;
      eye.z += Math.sin(this.yaw) * drift;
      eye.y += this.sway * this.contact * (0.009 + 0.007 * running) * Math.sin(2 * this.stride);
    }
    orient(this.camera, this.yaw, this.pitch);
    this.shell.keepShoulder(this.world, this.target, eye, this.camera, dir);
    const room = this.world.clearance(eye, dir, this.want * (1 + 0.12 * running) * (1 + (RIDE_DIST - 1) * on) + sw * (0.5 + air));
    this.dist = dt === 0 || room < this.dist ? room : this.dist + (room - this.dist) * (1 - Math.exp(-3.5 * dt));
    this.camera.position.copy(eye).addScaledVector(dir, this.dist);

    // --- a knock shakes it: a few centimetres and a degree, fading out
    if (this.shake > 1e-3) {
      this.shakeT += dt;
      const s = this.shake * this.shake, t = this.shakeT * 31;
      this.camera.position.x += Math.sin(t * 1.7) * 0.06 * s; this.camera.position.y += Math.sin(t * 2.3 + 1) * 0.05 * s;
      this.camera.rotation.z += Math.sin(t * 1.3 + 2) * 0.02 * s;
      this.shake *= Math.exp(-5 * dt);
    } else this.shakeT = 0;

    // --- a little wider at a run, and with speed on the bike
    const want = (FOV + (RUN_FOV - FOV) * running) * (1 - on) + (RIDE_FOV + (RIDE_FOV_MAX - RIDE_FOV) * fast / Math.max(on, 1e-6)) * on;
    this.fov += (want + (FOV + (RIDE_FOV_MAX - FOV) * air - want) * sw - this.fov) * (1 - Math.exp(-4 * dt));
    setFov(this.camera, this.fov);
    this.dist = this.shell.keepFrame(this.world, this.target, this.camera, dir, this.dist);
  }
}

export class FreeCamera {
  constructor(camera, terrain) { Object.assign(this, { camera, terrain, yaw: 0, pitch: 0, fov: FOV }); }

  set(yaw, pitch) { this.yaw = yaw; this.pitch = clamp(pitch, -1.55, 1.55); orient(this.camera, this.yaw, this.pitch); }

  update(dt, input) {
    const look = input.takeLook(), m = input.move, p = this.camera.position;
    input.takeZoom();
    this.set(this.yaw + look.x, this.pitch + look.y);
    setFov(this.camera, this.fov);
    const speed = (input.run ? 120 : 25) * dt, sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    p.x += (sy * m.y + cy * m.x) * speed;
    p.z += (-cy * m.y + sy * m.x) * speed;
    p.y += ((input.has('Space') ? 1 : 0) - (input.has('KeyC') ? 1 : 0)) * speed;
    p.y = Math.max(p.y, this.terrain.surfaceAt(p.x, p.z) + 0.4);
  }
}

function setFov(camera, fov) {
  if (Math.abs(camera.fov - fov) < 0.01) return;
  camera.fov = fov;
  camera.updateProjectionMatrix();
}
