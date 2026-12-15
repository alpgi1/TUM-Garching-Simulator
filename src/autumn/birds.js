// The flocks are ambient animation. Keep the trajectories well above roof height.
// Birds on the plaza use short steps interrupted by a peck or a hop.
import * as T from 'three/webgpu';
import { batch, point as p, random } from './shapes.js';

function instances(parent, name, geometry, count) {
  const o = new T.InstancedMesh(geometry, new T.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.83 }), count);
  o.name = name;
  o.frustumCulled = false;
  o.receiveShadow = true;
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);
  parent.add(o);
  return o;
}

function pigeon(head) {
  const b = batch();
  function oval(c, x, y, z, w, h, d, a) {
    b.add(new T.SphereGeometry(1, 10, 7).scale(w, h, d).rotateZ(a), c, x, y, z);
  }
  if (head) {
    oval(0x2d5157, 0.008, 0.036, 0, 0.043, 0.075, 0.039, -0.37);
    oval(0x4c3a55, -0.002, 0.007, 0, 0.049, 0.048, 0.045, -0.26);
    oval(0x36404d, 0.029, 0.092, 0, 0.049, 0.044, 0.038, -0.18);
    b.rod(0x271f1c, p(0.061, 0.086, 0), p(0.112, 0.073, 0), 0.013, 0.002);
    oval(0xc3b59f, 0.074, 0.09, 0, 0.014, 0.007, 0.011, -0.2);
    for (const s of [-1, 1]) {
      oval(0xe9a147, 0.042, 0.101, s * 0.035, 0.009, 0.009, 0.004, 0);
      oval(0x1e1e24, 0.043, 0.101, s * 0.038, 0.006, 0.006, 0.003, 0);
    }
  } else {
    oval(0x818893, 0, 0.14, 0, 0.135, 0.077, 0.071, 0.32);
    oval(0x414858, -0.153, 0.11, 0, 0.101, 0.017, 0.061, 0.16);
    for (const s of [-1, 1]) {
      oval(0x9398a1, -0.052, 0.154, s * 0.047, 0.12, 0.064, 0.029, 0.29);
      for (const x of [-0.123, -0.084]) oval(0x393e4a, x, 0.16 + (x + 0.12) * 0.36, s * 0.069, 0.013, 0.046, 0.006, -0.59);
    }
  }
  return b.mesh('Pigeon template', new T.Group()).geometry;
}
function feet() {
  const b = batch();
  const c = 0xad5442;
  b.rod(c, p(0.012, 0.006, 0), p(-0.006, 0.113, 0), 0.006);
  for (const z of [-0.018, 0, 0.018]) b.rod(c, p(0.012, 0.006, 0), p(0.059, 0.004, z), 0.004, 0.002, 5);
  return b.mesh('Pigeon foot', new T.Group()).geometry;
}
function wing() {
  // Swept primaries on the outside of each wing. Rotate one copy by half
  // a turn round the long axis for the other side.
  const b = batch();
  b.add(new T.SphereGeometry(1, 8, 4).scale(0.121, 0.021, 0.411).rotateY(-0.29), 0x2d3440, -0.077, 0, 0.375);
  for (let i = 0; i < 5; i++) {
    b.add(
      new T.SphereGeometry(1, 6, 3).scale(0.031, 0.01, 0.231).rotateY(-0.39 - i * 0.124),
      0x1e2631,
      -0.151 - i * 0.037,
      0,
      0.622 - i * 0.031,
    );
  }
  return b.mesh('Flight feathers', new T.Group()).geometry;
}

export function birds(scene, world) {
  const rng = random(1357);
  const root = new T.Group();
  scene.add(root);
  root.name = 'U6 • pigeons';
  const flock = Array.from({ length: 8 }, (_, i) => ({
    x: (i < 4 ? 264.34 : 242.8) + rng() * 2.9,
    z: (i < 4 ? -268.6 : -202.36) + rng() * 2.31,
    start: rng() * 6.28,
    speed: 0.33 + rng() * 0.16,
    r: 0.34 + rng() * 0.42,
    phase: rng() * 13,
  }));
  const body = instances(root, 'Rock doves', pigeon(false), flock.length);
  const heads = instances(root, 'Iridescent necks', pigeon(true), flock.length);
  const toes = instances(root, 'Feet', feet(), flock.length * 2);
  for (const o of root.children) o.castShadow = true;
  for (let i = 0; i < flock.length; i++) body.setColorAt(i, new T.Color().setScalar(0.56 + rng() * 0.83));
  const sweep = Array.from({ length: 26 }, (_, i) => ({
    x: 138 + rng() * 38,
    z: -115 + rng() * 56,
    h: 52 + rng() * 17,
    r: 47 + rng() * 26,
    a: (i % 3) * 2.09 + rng() * 0.53,
    speed: 0.135 + rng() * 0.035,
  }));
  const b = batch();
  b.add(new T.SphereGeometry(1, 8, 4).scale(0.273, 0.056, 0.069), 0x252f39, 0, 0, 0);
  b.add(new T.SphereGeometry(1, 8, 4).scale(0.138, 0.014, 0.076), 0x292f33, -0.218, -0.01, 0);
  const core = instances(scene, 'Campus • circling birds', b.mesh('Body', new T.Group()).geometry, sweep.length);
  const wings = instances(scene, 'Campus • wingbeats', wing(), sweep.length * 2);
  const turn = new T.Matrix4(),
    pose = new T.Matrix4(),
    part = new T.Matrix4();
  let elapsed = 0;
  return (dt, camera) => {
    elapsed += dt;
    const { x, z } = camera.position;
    root.visible = Math.hypot(x - 254, z + 235) < 95;
    if (root.visible) {
      flock.forEach((f, i) => {
        const t = elapsed + f.phase,
          move = Math.max(0, Math.sin(t * 1.6));
        // Integral of the positive part of the sine. Feet and position
        // both stop for the entire feeding portion of the cycle.
        const s = t * 1.6,
          cycles = Math.floor(s / (2 * Math.PI)),
          u = s - 2 * Math.PI * cycles;
        const arc = ((2 * cycles + 1 - Math.cos(Math.min(Math.PI, u))) * f.speed) / 1.6;
        const a = f.start + arc / f.r,
          x = f.x + Math.cos(a) * f.r,
          z = f.z + Math.sin(a) * f.r;
        const hop = i % 3 === 0 && u < 2 ? 0.144 * u * (2 - u) : 0;
        const h = world.terrain.surfaceAt(x, z) + hop;
        const gait = arc * 36;
        pose.makeRotationY(-a - Math.PI / 2).setPosition(x, h, z);
        body.setMatrixAt(i, pose);
        const peck = Math.max(0, -Math.sin(s)) ** 6;
        part.makeRotationZ(-peck * 1.87).setPosition(0.082 + Math.sin(gait) * 0.015 * move, 0.176 - 0.091 * peck, 0);
        heads.setMatrixAt(i, part.premultiply(pose));
        for (let l = 0; l < 2; l++) {
          const phase = gait + l * Math.PI;
          part.makeTranslation(
            0.012 + 0.036 * Math.cos(phase) * move,
            0.027 * Math.max(0, Math.sin(phase)) * move,
            l ? 0.026 : -0.026,
          );
          toes.setMatrixAt(2 * i + l, part.premultiply(pose));
        }
      });
      for (const o of root.children) o.instanceMatrix.needsUpdate = true;
    }
    wings.visible = core.visible = Math.hypot(x - 161, z + 87) < 355;
    if (!wings.visible) return;
    sweep.forEach((f, i) => {
      const a = f.a + elapsed * f.speed,
        flap = Math.sin(18 * elapsed + i) * 0.54 * Math.max(0, Math.cos(elapsed * 1.58 + i * 1.11));
      pose.makeRotationY(-a - Math.PI / 2).multiply(turn.makeRotationX(-0.194));
      pose.setPosition(f.x + f.r * Math.cos(a), f.h + Math.sin(2 * a) * 2.1, f.z + f.r * Math.sin(a));
      core.setMatrixAt(i, pose);
      for (const side of [0, 1]) {
        part.makeRotationX(side ? Math.PI + 0.14 + flap : -0.14 - flap);
        wings.setMatrixAt(2 * i + side, part.premultiply(pose));
      }
    });
    wings.instanceMatrix.needsUpdate = core.instanceMatrix.needsUpdate = true;
  };
}
