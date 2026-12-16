import * as T from 'three/webgpu';

// Correct ankle drift only in the planted part of a stride. Release on an abrupt
// turn, jump or cut, and never pull the knee more than 7 cm towards an old contact.
export function gait(id) {
  const feet = [new T.Vector3(), new T.Vector3()],
    shift = new T.Vector3();
  const active = [false, false];
  const swing = 0.035 + 0.012 * (id % 4);
  let speed = 0,
    thrust = 0;
  return {
    contact(leg, i, dt, grounded, phase, going, run, anklePosition = null) {
      const f = (phase + 1 - i * 0.5) % 1,
        end = 0.46 - 0.16 * run;
      const ankle = anklePosition ? shift.copy(anklePosition) : leg.foot.getWorldPosition(shift),
        here = feet[i];
      if (!grounded || !dt || going < 0.6 || f < 0.04 || f >= end || ankle.distanceToSquared(here) > 0.03) active[i] = false;
      if (!active[i]) {
        here.copy(ankle);
        active[i] = !!dt && grounded && going >= 0.6 && f >= 0.04 && f < end;
      }
      const blend = 1 - T.MathUtils.smoothstep(f, end - 0.09, end);
      return shift.sub(here).negate().setY(0).clampLength(0, 0.07).multiplyScalar(blend);
    },
    pose(a, body, dt, going, run) {
      const phase = a.phase * 2 * Math.PI;
      const accel = dt > 0 ? T.MathUtils.clamp((body.speed - speed) / dt, -5, 5) : 0;
      speed = body.speed;
      thrust += (accel * 0.012 - thrust) * (1 - Math.exp(-7 * dt));
      const roll = Math.sin(phase) * going;
      a.chest.rotateY(roll * (swing + 0.035 * run));
      a.chest.rotateX(thrust + run * 0.07);
      a.spine.head.rotateY(-roll * 0.034 + Math.sin(a.time * 0.86 + id) * 0.047 * (1 - going));
      a.spine.head.rotateX(-thrust * 0.66 + 0.022 * Math.sin(a.time * 1.65));
      a.arms.forEach((arm, k) => {
        const lift = Math.cos(phase + (k ? Math.PI : 0)) * going;
        arm.upper.rotateX(lift * (swing + 0.04 * run));
        arm.lower.rotateX(-0.09 - 0.13 * run - 0.05 * lift);
      });
    },
  };
}

// A damped spring driven by the shoulder motion and changes of travel speed.
// Substep at 120 Hz so landing after a jump cannot kick the bag through the torso.
export function packMotion(avatar, bag) {
  let y = 0,
    dy = 0,
    roll = 0,
    dr = 0,
    speed = 0;
  return (dt, body, hidden) => {
    bag.visible = !hidden;
    if (!dt) {
      y = dy = roll = dr = speed = 0;
    }
    const pace = Math.min(1.6, avatar.pace),
      phase = avatar.phase * 2 * Math.PI;
    const bounce = 0.013 * Math.cos(2 * phase) * pace + Math.min(0.045, avatar.dip * 0.24);
    const angle = 0.061 * Math.sin(phase) * pace + T.MathUtils.clamp(body.turn * 0.018, -0.09, 0.09);
    for (let t = dt; t > 0; t -= 1 / 120) {
      const h = Math.min(t, 1 / 120);
      dy += (310 * (bounce - y) - 19 * dy) * h;
      y += h * dy;
      dr += (156 * (angle - roll) - 13 * dr) * h;
      roll += h * dr;
    }
    speed += (body.speed - speed) * (1 - Math.exp(-5 * dt));
    bag.position.y = y;
    bag.rotation.z = roll;
    bag.rotation.x = T.MathUtils.clamp((speed - body.speed) * 0.043, -0.055, 0.065);
  };
}

// A shared soft footprint below shoes. Fade out when airborne and on slopes.
export function contacts(parent, people, world, player) {
  const n = 48,
    data = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const r2 = ((((i % n) + 0.5) * 2) / n - 1) ** 2 + (((Math.floor(i / n) + 0.5) * 2) / n - 1) ** 2;
    data[4 * i + 3] = Math.round(140 * Math.max(0, 1 - r2) ** 3);
  }
  const map = new T.DataTexture(data, n, n);
  map.needsUpdate = true;
  const mesh = new T.InstancedMesh(
    new T.PlaneGeometry(0.56, 0.8).rotateX(-Math.PI / 2),
    new T.MeshBasicNodeMaterial({ map, transparent: true, depthWrite: false }),
    people.length * 2,
  );
  mesh.name = 'Campus • shoe contact';
  mesh.layers.enable(1);
  mesh.frustumCulled = false;
  parent.add(mesh);
  const m = new T.Matrix4(),
    v = new T.Vector3();
  return () => {
    let count = 0;
    for (const a of people) {
      const walker = a === player.avatar;
      if (!a.group.visible || !a.group.parent.visible || (walker && (!player.body.grounded || player.riding || player.slide?.active))) continue;
      for (const leg of a.legs) {
        leg.foot.getWorldPosition(v);
        // Decks and indoor floors can be several metres above the terrain.
        const y = walker ? world.support(v.x, v.z, player.body.pos.y + .17) : world.terrain.surfaceAt(v.x, v.z);
        const w = T.MathUtils.clamp(1.06 - (v.y - y) * 2.8, 0, 1);
        if (!w || v.y < y - 0.1) continue;
        m.makeRotationY(a.group.rotation.y);
        m.scale(v.set(w, 1, w));
        leg.foot.getWorldPosition(v);
        m.setPosition(v.x + 0.07 * Math.sin(a.group.rotation.y), y + 0.015, v.z + 0.07 * Math.cos(a.group.rotation.y));
        mesh.setMatrixAt(count++, m);
      }
    }
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
  };
}
