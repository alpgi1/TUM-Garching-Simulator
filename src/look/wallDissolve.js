// The camera still pulls in against solid surfaces. At a door jamb or around
// a corner, the camera's centre ray can clear a wall that hides the avatar's
// shoulders. Cut only the projected silhouette from that intervening surface.
import { Vector4 } from 'three';
import {
  abs,
  bool,
  cameraPosition,
  dot,
  fract,
  normalWorldGeometry,
  positionWorld,
  screenCoordinate,
  smoothstep,
  uniform,
  vec2,
  vec3,
} from 'three/tsl';

const ray = uniform(new Vector4(0, 0, 0, 0));

// xyz points from the camera to the visible torso, w is the inverse squared
// length. No ray (zero vector) makes the entire material solid.
export function updateWallDissolve(player, camera) {
  const d = ray.value;
  if (player.free || player.slide?.active || !player.avatar?.group.visible) return d.set(0, 0, 0, 0);
  const p = player.body.shown,
    c = camera.position;
  d.set(p.x - c.x, p.y + 1.02 - c.y, p.z - c.z, 0);
  const lengthSq = d.lengthSq();
  if (lengthSq < 0.25) return d.set(0, 0, 0, 0);
  d.w = 1 / lengthSq;
  return d;
}

export function dissolveWall(material) {
  if (material.transparent) return material;
  const delta = positionWorld.sub(cameraPosition);
  const t = dot(delta, ray.xyz).mul(ray.w);
  // A rounded cone, 1.1 metres across and twice as tall at the avatar.
  // Tapering avoids a full-screen flash when a wall skims the near plane.
  const offset = delta.sub(ray.xyz.mul(t)).mul(vec3(1, 0.5, 1));
  const radiusSq = t.mul(t).mul(0.55 ** 2);
  const interior = smoothstep(radiusSq.mul(0.35), radiusSq.add(0.000001), dot(offset, offset)).oneMinus();
  const noise = fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189));
  const fade = interior.mul(smoothstep(0.94, 1, t).oneMinus()).mul(0.93);
  const cut = t.greaterThan(0).and(t.lessThan(1)).and(abs(normalWorldGeometry.y).lessThan(0.65)).and(noise.lessThan(fade));
  // Keep the opaque depth pass and shadow silhouette. A pre-existing mask
  // (e.g. modelling cutouts) must still affect both beauty and shadow.
  material.maskShadowNode ??= material.maskNode ?? bool(true);
  material.maskNode = material.maskNode ? material.maskNode.and(cut.not()) : cut.not();
  return material;
}
