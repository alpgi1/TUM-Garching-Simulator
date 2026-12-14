// camera.js: the two ways to look at the campus.
//
//   FollowCamera   behind the player: the mouse turns it, walking brings it slowly back behind the player, walls and
//                  the ground pull it in, running widens the view a little; swinging on a web (?swing) stands further
//                  back and widens it more with speed
//   FreeCamera     flies anywhere (F in debug mode, and every measurement through window.sim)
//
// Every smoothing here is the exact solution of "move towards the target at a rate", so the camera behaves the same at
// any frame rate.
import * as THREE from 'three';

const clamp = THREE.MathUtils.clamp;
export const FOV = 62, RUN_FOV = 68, SWING_FOV = 78;
const turnTo = (a, b) => { const d = b - a; return d - Math.round(d / (2 * Math.PI)) * 2 * Math.PI; };
const orient = (camera, yaw, pitch) => camera.rotation.set(pitch, -yaw, 0, 'YXZ');

export class FollowCamera {
  constructor(camera, world) {
    Object.assign(this, { camera, world, yaw: 0, pitch: -0.14, want: 3.7, dist: 3.7, idle: 9, fov: FOV, shake: 0, swing: 0 });
    this.pivot = new THREE.Vector3();
    this.target = new THREE.Vector3();
    this.from = new THREE.Vector3();
    this.dir = new THREE.Vector3();
  }

  /** Jump behind the player without any easing. */
  snap(body, yaw = body.yaw, pitch = -0.14) {
    this.yaw = yaw; this.pitch = pitch; this.idle = 9;
    this.target.copy(body.shown).y += 1.5;
    this.pivot.copy(this.target);
    this.dist = this.want;
    this.update(0, body, { x: 0, y: 0 }, 0);
  }

  update(dt, body, look, zoom) {
    const speed = body.speed, running = clamp((speed - 1.6) / 2.2, 0, 1);
    // on a web or flying from one: 0..1, eased in and out
    this.swing += ((body.web?.on || body.flying ? 1 : 0) - this.swing) * (1 - Math.exp(-(body.grounded ? 1.5 : 3) * dt));
    const sw = this.swing, fast = clamp((body.vel.length() - 3) / 15, 0, 1);
    // --- turning
    if (look.x || look.y) this.idle = 0; else this.idle += dt;
    this.yaw += look.x;
    this.pitch = clamp(this.pitch + look.y, -1.25, 0.6);
    this.want = clamp(this.want * Math.exp(zoom * 0.12), 1.6, 9);
    if (this.idle > 0.9 && speed > 0.5) {
      // back behind the player, faster when running. The rate fades to nothing for a player walking sideways or towards
      // the camera, or the two would chase each other round in circles.
      const d = turnTo(this.yaw, body.yaw), along = Math.max(0, Math.cos(d));
      const ease = clamp((this.idle - 0.9) / 0.8, 0, 1);
      this.yaw += Math.sin(d) * along * (1 - Math.exp(-(0.9 + 1.3 * running) * ease * dt));
      this.pitch += (-0.14 - this.pitch) * (1 - Math.exp(-0.5 * ease * dt));
    }

    // --- following: exact for a target moving steadily through the frame
    const t = this.target, was = this.from.copy(t);
    t.copy(body.shown).y += 1.5;
    if (dt > 0) for (const [axis, k0] of [['x', 13], ['y', 9], ['z', 13]]) {
      const v = (t[axis] - was[axis]) / dt, k = k0 * (1 + 0.7 * sw);         // swinging: trail less, or the figure gets small
      this.pivot[axis] = t[axis] - v / k + (this.pivot[axis] - was[axis] + v / k) * Math.exp(-k * dt);
    }

    // --- standing back, as far as there is room
    const cp = Math.cos(this.pitch), dir = this.dir.set(-Math.sin(this.yaw) * cp, -Math.sin(this.pitch), Math.cos(this.yaw) * cp);
    const side = 0.22 * clamp(this.dist / 3, 0, 1);
    const eye = this.from.copy(this.pivot);
    eye.x += Math.cos(this.yaw) * side; eye.z += Math.sin(this.yaw) * side;
    const room = this.world.clearance(eye, dir, this.want * (1 + 0.12 * running) + sw * (0.5 + 1.0 * fast));
    this.dist = dt === 0 || room < this.dist ? room : this.dist + (room - this.dist) * (1 - Math.exp(-3.5 * dt));
    this.camera.position.copy(eye).addScaledVector(dir, this.dist);
    orient(this.camera, this.yaw, this.pitch);

    // --- a little wider at a run, wider still swinging fast
    const fov = FOV + (RUN_FOV - FOV) * running * (1 - sw) + (SWING_FOV - FOV) * fast * sw;
    this.fov += (fov - this.fov) * (1 - Math.exp(-4 * dt));
    setFov(this.camera, this.fov);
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
