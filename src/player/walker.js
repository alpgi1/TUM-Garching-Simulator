// walker.js: batch 1 placeholder controls, so the world can be looked at. Batch 3 replaces this with the real
// player (capsule collision against the buildings, spring camera, bike).
//
// Click to capture the mouse. WASD / arrows walk, Shift runs, F toggles free flight (Space / C up and down).
export class Walker {
  constructor(camera, terrain, dom) {
    Object.assign(this, { camera, terrain, yaw: 0, pitch: 0, fly: false, eye: 1.7, keys: new Set() });
    camera.rotation.order = 'YXZ';
    dom.addEventListener('click', () => dom.requestPointerLock?.());
    addEventListener('mousemove', e => {
      if (document.pointerLockElement !== dom) return;
      this.setView(this.yaw + e.movementX * 0.0022, this.pitch - e.movementY * 0.0022);
    });
    addEventListener('keydown', e => {
      if (e.target.closest?.('input, textarea')) return;
      this.keys.add(e.code);
      if (e.code === 'KeyF') this.fly = !this.fly;
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
  }

  setView(yaw, pitch) {
    this.yaw = yaw;
    this.pitch = Math.max(-1.5, Math.min(1.5, pitch));
    this.camera.rotation.set(this.pitch, -this.yaw, 0);
  }

  teleport(x, z, y) {
    this.camera.position.set(x, y, z);
    this.fly = y - this.terrain.heightAt(x, z) > this.eye + 0.5;
  }

  update(dt) {
    const k = this.keys, c = this.camera.position;
    const f = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    const r = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    const speed = this.fly ? (k.has('ShiftLeft') ? 120 : 30) : (k.has('ShiftLeft') ? 6 : 1.5);
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    c.x += (sy * f + cy * r) * speed * dt;
    c.z += (-cy * f + sy * r) * speed * dt;
    const ground = this.terrain.heightAt(c.x, c.z);
    if (this.fly) c.y = Math.max(ground + 0.5, c.y + ((k.has('Space') ? 1 : 0) - (k.has('KeyC') ? 1 : 0)) * speed * dt);
    else c.y = ground + this.eye;
  }
}
