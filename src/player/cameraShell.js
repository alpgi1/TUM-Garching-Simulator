// The terrain/prop clearance ray starts at the follow camera's shoulder.
// It cannot tell when the offset itself crossed a wall, or when a grazing
// wall clips a corner of the rectangular near plane. Keep both on the
// subject's side, using the same two-sided building BVHs as the centre ray.
import { Vector3 } from 'three';

const SKIN = 0.018;
const probes = [
  [0, 0],
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
];

export class CameraShell {
  constructor() {
    this.ray = new Vector3();
    this.side = new Vector3();
    this.up = new Vector3();
    this.shift = new Vector3();
    this.blocker = new Vector3();
    this.previous = new Vector3();
    this.defaultNear = null;
  }

  // Include smoothing lag, not just the requested lateral offset. During a
  // quick turn through a jamb the lagging pivot can be on the wrong side.
  keepShoulder(world, target, eye, camera, back) {
    if (!world.raycast) return;
    const ray = this.ray.subVectors(eye, target);
    const length = ray.length();
    if (length < 1e-5) return;
    const { near, quaternion: q } = camera;
    const projection = camera.projectionMatrix.elements;
    const side = this.side
      .set(1, 0, 0)
      .applyQuaternion(q)
      .multiplyScalar(near / projection[0]);
    const up = this.up
      .set(0, 1, 0)
      .applyQuaternion(q)
      .multiplyScalar(near / projection[5]);
    const reach = Math.hypot(side.length(), up.length(), near);
    const hit = world.raycast(target, ray.divideScalar(length), length + reach + SKIN);
    if (!hit) return;
    const n = hit.normal,
      extent = Math.abs(n.dot(side)) + Math.abs(n.dot(up));
    const pad = (SKIN + Math.max(0, extent + near * n.dot(back))) / Math.max(0.001, -n.dot(ray));
    eye.copy(target).addScaledVector(ray, Math.min(length, Math.max(0, hit.distance - pad)));
  }

  keepFrame(world, target, camera, back, distance) {
    if (!world.raycast) return distance;
    const p = camera.position;
    const q = camera.quaternion;
    const originalNear = this.defaultNear ?? camera.near,
      projection = camera.projectionMatrix.elements;
    let near = originalNear;
    // Include the current field of view, aspect ratio and crash roll.
    const side = this.side
      .set(1, 0, 0)
      .applyQuaternion(q)
      .multiplyScalar(near / projection[0]);
    const up = this.up
      .set(0, 1, 0)
      .applyQuaternion(q)
      .multiplyScalar(near / projection[5]);
    const ray = this.ray,
      normal = this.blocker;

    // Each correction can expose another plane at a corner. An unobstructed
    // view makes one pass. Reuse all scratch vectors across frames.
    for (let pass = 0; pass < 5; pass++) {
      let gap = 0;
      for (const [x, y] of probes) {
        ray.subVectors(p, target);
        if (x) ray.addScaledVector(back, -near).addScaledVector(side, x).addScaledVector(up, y);
        const length = ray.length();
        if (length < 1e-5) continue;
        const hit = world.raycast(target, ray.divideScalar(length), length + SKIN);
        if (!hit) continue;
        const depth = (length - hit.distance) * -hit.normal.dot(ray) + SKIN;
        if (depth > gap) {
          gap = depth;
          normal.copy(hit.normal);
        }
      }
      if (!gap) break;
      // Opposite corrections mean both sides of a narrow passage are
      // pressing on the frame. Only then shorten the near plane, keeping
      // the same FOV. Restore normal depth precision as soon as it fits.
      if (pass && this.previous.dot(normal) < -0.9 && near === originalNear) {
        const ratio = 0.252 / Math.hypot(side.length(), up.length());
        if (ratio < 1) {
          near *= ratio;
          side.multiplyScalar(ratio);
          up.multiplyScalar(ratio);
          continue;
        }
      }
      this.previous.copy(normal);

      // Prefer to lose shoulder offset before zooming. In a long corridor
      // this keeps a full view of the player beside a parallel wall.
      const shift = this.shift.subVectors(p, target).addScaledVector(back, -distance);
      const into = -shift.dot(normal);
      if (into > 1e-5) {
        const used = Math.min(into, gap);
        p.addScaledVector(shift, -used / into);
        gap -= used;
      }
      // Pull in along the camera arm for head-on hits. At a grazing angle
      // sliding by a few centimetres avoids a violent zoom past a door post.
      const approach = -back.dot(normal);
      if (gap > 0 && (approach > 0.2 || (approach > 0.001 && gap > 0.28))) {
        const used = Math.min(distance, gap / approach);
        distance -= used;
        p.addScaledVector(back, -used);
        gap -= used * approach;
      }
      if (gap > 0) p.addScaledVector(normal, gap);
    }
    if (camera.near !== near) {
      this.defaultNear = near < originalNear ? originalNear : null;
      camera.near = near;
      camera.updateProjectionMatrix();
    }
    return distance;
  }
}
