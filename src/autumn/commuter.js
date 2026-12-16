// Private bikes in the racks. Same wheelbase and collision envelope as
// the rental. No branding is inferred from individual points in the survey.
import * as T from 'three/webgpu';
import { batch, point } from './shapes.js';

export function commuter(paint, stepThrough = false, distant = false) {
  const kit = batch();
  const metal = 0x9ca6a6,
    rubber = 0x202426,
    trim = 0x424141;
  const tube = (a, b, color = paint, r = 0.015) => kit.rod(color, point(...a), point(...b), r, r, distant ? 3 : 5);
  const back = [-0.55, 0.33, 0],
    front = [0.55, 0.33, 0],
    pedal = [-0.105, 0.27, 0];
  const post = [-0.255, 0.737, 0],
    crown = [0.38, 0.67, 0],
    stem = [0.3, 0.856, 0];
  for (const hub of [back, front]) {
    const x = hub[0];
    kit.add(new T.TorusGeometry(0.309, 0.021, distant ? 3 : 5, distant ? 12 : 22), rubber, x, 0.33, 0);
    if (!distant) {
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 6,
          dx = 0.298 * Math.cos(angle),
          dy = 0.298 * Math.sin(angle);
        tube([x - dx, 0.33 - dy, 0], [x + dx, 0.33 + dy, 0], metal, 0.002);
      }
      kit.box(0xf4af44, x + 0.173, 0.33, 0.001, 0.052, 0.016, 0.01);
    }
  }
  tube(back, pedal, trim, 0.012);
  tube(back, post, paint, 0.011);
  tube(pedal, post, paint, 0.018);
  tube(pedal, crown, paint, 0.024);
  tube(stepThrough ? [-0.16, 0.452, 0] : post, stepThrough ? [0.36, 0.71, 0] : stem);
  tube(front, crown, trim, 0.022);
  tube(crown, stem, paint, 0.022);
  tube(stem, [0.285, 0.968, 0], metal);
  tube([0.285, 0.968, -0.256], [0.285, 0.968, 0.256], rubber, 0.019);
  tube(post, [-0.295, 0.869, 0], metal, 0.018);
  kit.box(stepThrough ? 0x713d28 : rubber, -0.279, 0.885, 0, 0.209, 0.042, 0.144);
  if (!distant) {
    // Pair of reflective bands on the seat tube, rear reflector and lamp.
    for (const t of [0.65, 0.73]) {
      const at = k => [-0.105 - 0.15 * k, 0.27 + 0.467 * k, 0];
      tube(at(t), at(t + 0.036), 0xebe4c5, 0.02);
    }
    kit.box(0xd3352a, -0.4, 0.871, 0, 0.023, 0.035, 0.065);
    kit.box(0xffefbf, 0.373, 0.81, 0, 0.096, 0.047, 0.056);
    for (const dir of [-1, 1]) {
      const k = [-0.105 + dir * 0.126, 0.27 + dir * 0.082, 0.076 * dir];
      tube(pedal, k, trim, 0.017);
      kit.box(rubber, k[0], k[1], 0.106 * dir, 0.081, 0.021, 0.088);
    }
    if (stepThrough) {
      kit.box(trim, -0.539, 0.721, 0, 0.339, 0.022, 0.146);
      tube(back, [-0.656, 0.717, 0], trim, 0.008);
      tube(back, [-0.41, 0.717, 0], trim, 0.008);
      kit.box(0x9c5e40, -0.535, 0.566, -0.105, 0.255, 0.286, 0.102);
      kit.box(0x673c2e, -0.535, 0.651, -0.105, 0.261, 0.084, 0.106);
    }
  }
  const o = kit.mesh('Commuter', new T.Group());
  o.material.dispose();
  const g = o.geometry;
  g.name = distant ? 'Rack silhouette' : stepThrough ? 'Low step with pannier' : 'Diamond frame';
  g.rotateX(-0.078);
  return g;
}
