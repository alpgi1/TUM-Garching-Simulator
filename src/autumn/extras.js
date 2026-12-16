import { crowdShadow } from './crowdMesh.js';
// Bake a small set of poses once from the same dressed rig used by the walker.
// Instance them at desks and in groups, without updating dozens of skeletons every tick.
import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { student } from './students.js';
import { point } from './shapes.js';

const fabric = new T.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.88 });
fabric.userData.seatedOrStanding = true;
const floor = { support: () => 0 };

function pose(pack, id) {
  const { avatar: a, bag } = student(pack, id);
  a.time = id * 0.63;
  if (id <= 6) {
    // The IK solver takes forward as +x, right as +z. Solve from the bench to
    // the floor and the desk instead of bending the body in the vertex shader.
    const lean = 0.21 + (id % 3) * 0.082;
    a.ride(0, {
      blend: 1,
      frame: new T.Matrix4(),
      stand: { x: 0, y: 0, z: 0, yaw: 0 },
      side: 1,
      hips: point(0, 0.558, 0),
      back: lean,
      bell: 0,
      pedals: [-1, 1].map(s => point(0.47 + 0.066 * s * ((id % 3) - 1), 0.061, s * 0.138)),
      grips: [-1, 1].map(s => point(0.46 + 0.036 * s, 0.812 + 0.01 * s, s * 0.144)),
    });
    a.spine.head.rotateX(0.32 + (id % 3) * 0.07);
    a.spine.head.rotateY(0.15 * ((id % 3) - 1));
    if (bag) bag.visible = false;
  } else {
    a.update(0, { pos: point(0, 0, 0), shown: point(0, 0, 0), speed: 0, grounded: true, turn: 0, yaw: Math.PI / 2 }, floor);
    a.spine.head.rotateY(0.16 * ((id % 3) - 1));
    a.spine.head.rotateX(id === 10 ? 0.47 : 0.06);
    a.arms[0].lower.rotateX(-0.27 - (id % 3) * 0.48);
    a.arms[1].lower.rotateX(id === 10 ? -1.32 : -0.32);
  }
  a.group.updateMatrixWorld(true);
  const parts = [];
  a.group.traverseVisible(o => {
    if (!o.isMesh) return;
    const g = o.geometry.clone();
    if (o.isSkinnedMesh) {
      const { position, normal } = g.attributes,
        p = point(),
        n = point();
      for (let i = 0; i < position.count; i++) {
        p.fromBufferAttribute(position, i);
        n.fromBufferAttribute(normal, i).add(p);
        o.applyBoneTransform(i, p);
        o.applyBoneTransform(i, n).sub(p).normalize();
        position.setXYZ(i, p.x, p.y, p.z);
        normal.setXYZ(i, n.x, n.y, n.z);
      }
    }
    for (const key of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(key)) g.deleteAttribute(key);
    g.applyMatrix4(o.matrixWorld);
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
    parts.push(g);
  });
  const result = mergeGeometries(parts);
  result.computeBoundingBox();
  result.translate(0, -result.boundingBox.min.y, 0);
  return result;
}

export function extras(pack) {
  const library = new Map();
  return (kit, id, x, y, z, turn, scale = 1) => {
    if (!library.has(id)) library.set(id, pose(pack, id));
    kit.place(library.get(id), 0xffffff, x, y, z, scale, scale, scale, turn, fabric);
    kit.shadow(x, y, z, 0.95, 0.8, turn);
  };
}

export function prepareExtraShadows(scene) {
  scene.traverse(o => {
    if (o.material?.userData?.seatedOrStanding) crowdShadow(o);
  });
}
