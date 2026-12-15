// A planar projection onto the eight metres of flat doors. Draw the animated rig in
// the mirror camera's perspective on a small atlas, avoiding a second world pass.
import * as T from 'three/webgpu';
import { preset } from '../look/style.js';

export function doorReflections() {
  const scale = preset === 'ultra' ? 128 : 64;
  const canvas = document.createElement('canvas');
  canvas.width = 8 * scale;
  canvas.height = 3 * scale;
  const ctx = canvas.getContext('2d');
  ctx.lineCap = 'round';
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  map.name = 'MW • moving reflections';
  const v = new T.Vector3();
  let time = 0,
    dirty = false;
  function update(dt, eye, people) {
    if (preset === 'low') return;
    time += dt;
    if (dt && time < 1 / 30) return;
    time = 0;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let count = 0;
    const distance = eye.x - 202;
    if (distance > 0.08 && distance < 25 && Math.abs(eye.z + 274.75) < 17) {
      function project(bone) {
        v.setFromMatrixPosition(bone.matrixWorld);
        const t = distance / Math.max(0.09, distance + v.x - 202);
        return [(eye.z + 278.75 + (v.z - eye.z) * t) * scale, (8.9 - eye.y + (eye.y - v.y) * t) * scale, t];
      }
      for (const a of people) {
        const d = a.group.position.x - 202;
        if (!a.group.visible || d < 0 || d > 12) continue;
        a.group.updateMatrixWorld(true);
        const head = project(a.spine.head);
        if (head[0] < -scale || head[0] > canvas.width + scale) continue;
        count++;
        const width = head[2] * scale * a.group.scale.x;
        function line(colour, size, ...points) {
          ctx.strokeStyle = colour;
          ctx.lineWidth = width * size;
          ctx.beginPath();
          for (const [x, y] of points) ctx.lineTo(x, y);
          ctx.stroke();
        }
        const chest = project(a.chest);
        const [coat, trousers, hair, scarf, , skin] = a.palette.map(c => '#' + c.toString(16).padStart(6, '0'));
        for (const leg of a.legs) line(trousers, 0.128, project(leg.upper), project(leg.lower), project(leg.foot));
        for (const arm of a.arms) line(coat, 0.114, project(arm.upper), project(arm.lower), project(arm.end));
        line(coat, 0.34, project(a.spine.hips), chest);
        line(scarf, 0.17, head, chest);
        line(skin, 0.19, head, [head[0], head[1] - 0.12 * width]);
        line(hair, 0.24, [head[0], head[1] - 0.15 * width], [head[0], head[1] - 0.18 * width]);
      }
    }
    if (count || dirty) map.needsUpdate = true;
    dirty = count > 0;
  }
  return { map, update };
}
