// The close non-player cast can use one skin because the accessories never
// detach. The player's backpack spring and wardrobe still use separate meshes.
import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';

// Shoulder, waist, hip and depth ratios. Blend between sections in bind
// space. Keep the shoe contact, finger reach, neck and head untouched.
const builds = [
  [1.035, 0.96, 0.975, 1.03],
  [0.93, 0.91, 1.035, 0.94],
  [1.1, 1.14, 1.08, 1.12],
  [0.975, 1.075, 1.14, 1.08],
  [1.12, 0.98, 0.97, 0.98],
  [0.94, 0.94, 0.94, 0.92],
  [1.035, 1.04, 1.075, 0.975],
  [1.06, 0.94, 1.04, 0.98],
  [0.97, 1.14, 1.08, 1.135],
  [1.09, 1.01, 0.95, 1.05],
  [0.965, 0.955, 1.1, 1.015],
  [1.115, 1.08, 1.06, 1.09],
];

export function shapeStudent(a, id) {
  const [shoulder, waist, hip, depth] = builds[(id - 1) % builds.length];
  const { position: p, normal: n } = a.mesh.geometry.attributes;
  const v = new T.Vector3();
  const { smoothstep, lerp } = T.MathUtils;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const area = smoothstep(y, 0.46, 0.86) * (1 - smoothstep(y, 1.44, 1.57)) * (1 - smoothstep(Math.abs(x), 0.205, 0.46));
    if (!area) continue;
    const shape = lerp(lerp(hip, waist, smoothstep(y, 0.87, 1.15)), shoulder, smoothstep(y, 1.15, 1.43));
    const width = lerp(1, shape, area),
      thick = lerp(1, depth, area);
    p.setXYZ(i, x * width, y, z * thick);
    v.set(n.getX(i) / width, n.getY(i), n.getZ(i) / thick).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  const bag = a.chest.getObjectByName('Canvas daypack');
  if (bag) bag.scale.set(shoulder, 1, depth);
}

export function crowdSkin(a) {
  const rig = a.mesh.skeleton;
  const body = a.mesh.geometry;
  const layers = [body];
  const accessories = [];
  a.group.traverse(o => {
    if (o.isMesh && o.parent.isBone) accessories.push(o);
  });
  for (const item of accessories) {
    const j = rig.bones.indexOf(item.parent);
    if (j < 0) continue;
    item.updateMatrix();
    const g = item.geometry;
    g.applyMatrix4(rig.boneInverses[j].clone().invert().multiply(item.matrix));
    const n = g.attributes.position.count;
    const joints = new Uint16Array(n * 4),
      weights = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      joints[i * 4] = j;
      weights[i * 4] = 1;
    }
    g.setAttribute('skinIndex', new T.BufferAttribute(joints, 4));
    g.setAttribute('skinWeight', new T.BufferAttribute(weights, 4));
    g.setAttribute('aPart', new T.BufferAttribute(new Float32Array(n), 1));
    if (!g.index)
      g.setIndex(
        new T.BufferAttribute(
          Uint16Array.from({ length: n }, (_, i) => i),
          1,
        ),
      );
    layers.push(g);
    item.removeFromParent();
    item.material.dispose();
  }
  const combined = mergeGeometries(layers);
  combined.name = body.name;
  a.mesh.geometry = combined;
  // Character origin is between the feet. This also covers leaned cyclists.
  a.mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.52);
  a.mesh.frustumCulled = true;
  return a;
}

// Meshopt is warmed by prepareWalks. A level may be disabled or the browser
// may have disabled WebAssembly. In either case keep the full index.
let ready = false;
export async function prepareCrowd() {
  if (MeshoptSimplifier.supported) {
    await MeshoptSimplifier.ready;
    ready = true;
  }
}

export function reducedIndex(g, triangles) {
  const original = g.index.array;
  if (!ready || original.length <= triangles * 3) return original;
  const [indices] = MeshoptSimplifier.simplifySloppy(original, g.attributes.position.array, 3, null, 3 * triangles, 0.055);
  return indices.length >= 300 && indices.length < original.length ? indices : original;
}

// Share the vertex data, joint weights, instancing attributes and GPU object
// across both passes. Three runs these hooks synchronously around a shadow
// submission. Multiple rooms can share one pose and one index buffer.
export function crowdShadow(o, triangles = 1500) {
  const g = o.geometry;
  if (!g.userData.shadowRange) {
    const full = g.index.array;
    const proxy = reducedIndex(g, triangles);
    if (full === proxy) return;
    const joined = new full.constructor(full.length + proxy.length);
    joined.set(full);
    joined.set(proxy, full.length);
    g.setIndex(new T.BufferAttribute(joined, 1));
    g.setDrawRange(0, full.length);
    g.userData.shadowRange = { first: full.length, count: proxy.length };
  }
  const { first, count } = g.userData.shadowRange;
  o.onBeforeShadow = () => g.setDrawRange(first, count);
  o.onAfterShadow = () => g.setDrawRange(0, first);
}
