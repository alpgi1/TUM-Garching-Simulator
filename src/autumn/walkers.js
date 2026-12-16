// Near pedestrians retain the student's two-bone feet and clothing.
// The others share one sampled walk cycle. At large distances a
// meshoptimizer proxy replaces the mid-distance skin.
import * as T from 'three/webgpu';
import {
  Fn,
  attribute,
  positionLocal,
  positionPrevious,
  normalLocal,
  screenCoordinate,
  fract,
  step,
  texture,
  vec2,
  vec3,
  vec4,
  dot,
  mix,
} from 'three/tsl';
import { prepareCrowd, reducedIndex, crowdSkin, crowdShadow } from './crowdMesh.js';
import { student } from './students.js';
import { footTraffic } from './flow.js';
import { point } from './shapes.js';

const frames = 32;
const outfits = 8;
const flat = { support: () => 0 };
const strideBody = pos => ({ pos, shown: pos, speed: 1.41, yaw: Math.PI, turn: 0, grounded: true, landed: 0 });

// The artist's clip and the live poses share their gait and stride length.
// Each row holds the three affine rows per joint. The final row repeats
// the first, so hardware interpolation also works across the loop.
export function walkTexture(a) {
  const body = strideBody(point());
  return poseTexture([a.mesh.skeleton], phase => {
    a.phase = phase;
    a.update(0, body, flat);
    a.group.updateMatrixWorld(true);
  });
}

export function poseTexture(skeletons, pose) {
  const width = 3 * skeletons.reduce((sum, s) => sum + s.bones.length, 0);
  const pixels = new Uint16Array(width * (frames + 1) * 4);
  for (let frame = 0; frame < frames; frame++) {
    pose(frame / frames);
    let joint = 0;
    for (const skeleton of skeletons) {
      skeleton.update();
      for (let i = 0; i < skeleton.bones.length; i++, joint++) {
        for (let r = 0; r < 3; r++)
          for (let c = 0; c < 4; c++) {
            const k = (frame * width + joint * 3 + r) * 4 + c;
            pixels[k] = T.DataUtils.toHalfFloat(skeleton.boneMatrices[16 * i + c * 4 + r]);
          }
      }
    }
  }
  pixels.copyWithin(width * frames * 4, 0, width * 4);
  const map = new T.DataTexture(pixels, width, frames + 1, T.RGBAFormat, T.HalfFloatType);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function fabric(atlas) {
  const m = new T.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.86 });
  const joint = attribute('aJoint', 'vec3'),
    origin = attribute('aStart', 'vec4'),
    dir = attribute('aMove', 'vec4'),
    previousOrigin = attribute('aLastStart', 'vec4'),
    previousDir = attribute('aLastMove', 'vec4');
  // Dither at the far boundary and the station entrances without shrinking
  // people or putting the entire stream into the transparent pass.
  const cell = fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.982);
  m.opacityNode = step(fract(cell), dir.w);
  m.alphaTest = 0.5;
  const tex = texture(atlas);
  const coord = (index, offset, motion) =>
    vec2(
      index
        .mul(3)
        .add(offset + 0.5)
        .div(atlas.image.width),
      motion.z
        .mul(frames)
        .add(0.5)
        .div(frames + 1),
    );
  m.positionNode = Fn(builder => {
    // Sample the previous pose at its own phase and rotation. Copying the
    // current vertices gives zero velocity even when a foot is off the ground.
    const transform = (base, motion, pos, normals) => {
      const row = n =>
        mix(tex.sample(coord(joint.y, n, motion)).level(0), tex.sample(coord(joint.x, n, motion)).level(0), joint.z).toVar();
      const a = row(0),
        b = row(1),
        c = row(2);
      const rotate = v => vec3(v.x.mul(motion.y).add(v.z.mul(motion.x)), v.y, v.z.mul(motion.y).sub(v.x.mul(motion.x)));
      const skin = v => rotate(vec3(dot(a, v), dot(b, v), dot(c, v)));
      if (normals) normalLocal.assign(skin(vec4(normalLocal, 0)).normalize());
      return skin(vec4(pos, 1)).mul(base.w).add(base.xyz);
    };
    if (builder.needsPreviousData()) positionPrevious.assign(transform(previousOrigin, previousDir, positionPrevious, false));
    return transform(origin, dir, positionLocal, true);
  })();
  return m;
}

// Retain the two strongest weights at distance. Rigid garments, hair and
// packs are carried by the joint of their parent and keep their bind pose.
export function outfit(a) {
  const out = new T.BufferGeometry();
  const pos = [],
    nrm = [],
    joint = [],
    col = [],
    idx = [];
  a.group.updateMatrixWorld(true);
  const joints = a.mesh.skeleton.bones;
  const x = point(),
    n = point();
  a.group.traverseVisible(o => {
    if (!o.isMesh) return;
    const attrs = o.geometry.attributes,
      base = pos.length / 3;
    const { position, normal, color, skinIndex, skinWeight } = attrs;
    let b = o.parent;
    while (b && !b.isBone) b = b.parent;
    const k = joints.indexOf(b);
    if (!skinIndex && k < 0) return;
    for (let i = 0; i < position.count; i++) {
      x.fromBufferAttribute(position, i);
      n.fromBufferAttribute(normal, i);
      if (!skinIndex) {
        x.applyMatrix4(o.matrixWorld);
        n.transformDirection(o.matrixWorld);
        joint.push(k, k, 1);
      } else {
        const top = [0, 1, 2, 3].sort((a, b) => skinWeight.getComponent(i, b) - skinWeight.getComponent(i, a));
        const p = skinWeight.getComponent(i, top[0]),
          q = skinWeight.getComponent(i, top[1]);
        joint.push(skinIndex.getComponent(i, top[0]), skinIndex.getComponent(i, top[1]), p / (p + q || 1));
      }
      pos.push(x.x, x.y, x.z);
      nrm.push(n.x, n.y, n.z);
      col.push(color.getX(i), color.getY(i), color.getZ(i));
    }
    const index = o.geometry.index;
    for (let j = 0; j < (index?.count ?? position.count); j++) idx.push(base + (index ? index.getX(j) : j));
  });
  for (const [name, list] of Object.entries({ position: pos, normal: nrm, color: col, aJoint: joint }))
    out.setAttribute(name, new T.Float32BufferAttribute(list, 3));
  out.setIndex(idx);
  return out;
}

export function instances(shape, surface, scene, far, history = new WeakMap()) {
  const g = new T.InstancedBufferGeometry();
  for (const [name, a] of Object.entries(shape.attributes)) g.setAttribute(name, a);
  g.setIndex(new T.BufferAttribute(reducedIndex(shape, far ? 750 : 2000), 1));
  const cap = 128;
  const start = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(T.DynamicDrawUsage);
  const move = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(T.DynamicDrawUsage);
  const previousStart = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(T.DynamicDrawUsage);
  const previousMove = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(T.DynamicDrawUsage);
  g.setAttribute('aLastStart', previousStart);
  g.setAttribute('aLastMove', previousMove);
  g.setAttribute('aStart', start);
  g.setAttribute('aMove', move);
  const o = new T.Mesh(g, surface);
  o.name = far ? 'Paths • distant walkers' : 'Paths • students';
  // Bind-space bounds are meaningless after aStart. Rebuild a conservative
  // world-space sphere enclosing the active subset for the camera and CSM.
  const box = new T.Box3(),
    center = point();
  g.boundingSphere = new T.Sphere();
  let tick = 0;
  o.receiveShadow = true;
  o.castShadow = !far;
  scene.add(o);
  return {
    reset() {
      g.instanceCount = 0;
      box.makeEmpty();
      tick++;
    },
    add(w, y, stride, scale) {
      if (g.instanceCount >= cap) return;
      const i = g.instanceCount++;
      const phase = (w.phase / stride) % 1;
      box.expandByPoint(center.set(w.x, y + 1, w.z));
      start.setXYZW(i, w.x, y, w.z, w.scale);
      move.setXYZW(i, w.dx, w.dz, phase, scale);
      // Instance slots are compacted every frame. History follows the person
      // between both LODs, even when another person took the old slot.
      let h = history.get(w);
      if (!h) {
        h = {};
        history.set(w, h);
      }
      if (h.tick === tick - 1 && (h.x - w.x) ** 2 + (h.z - w.z) ** 2 < 9) {
        previousStart.setXYZW(i, h.x, h.y, h.z, h.scale);
        previousMove.setXYZW(i, h.dx, h.dz, h.phase, scale);
      } else {
        previousStart.copyAt(i, start, i);
        previousMove.copyAt(i, move, i);
      }
      h.tick = tick;
      h.x = w.x;
      h.y = y;
      h.z = w.z;
      h.scale = w.scale;
      h.dx = w.dx;
      h.dz = w.dz;
      h.phase = phase;
    },
    finish() {
      o.visible = g.instanceCount > 0;
      if (o.visible) {
        box.getBoundingSphere(g.boundingSphere);
        g.boundingSphere.radius += 1.75;
        start.needsUpdate = move.needsUpdate = previousStart.needsUpdate = previousMove.needsUpdate = true;
      }
    },
  };
}

export async function prepareWalks() {
  await prepareCrowd();
}

export function walkers(scene, pack, world, camera, player, people, data, clock) {
  const flow = footTraffic(data, clock);
  const crowd = new T.Group();
  crowd.name = 'Campus • footways';
  scene.add(crowd);
  const wardrobe = Array.from({ length: outfits }, (_, i) => student(pack, i + 1).avatar);
  const clothes = wardrobe.map(outfit);
  const stride = wardrobe[0].clips.walk.stride;
  const skin = fabric(walkTexture(wardrobe[0]));
  const court = people.filter(a => a.neighbour).map(a => a.neighbour);
  const models = wardrobe.map((a, i) => {
    crowdSkin(a);
    a.crowdPose = true;
    crowdShadow(a.mesh);
    const history = new WeakMap();
    crowd.add(a.group);
    people.push(a);
    a.group.visible = false;
    const close = strideBody(point());
    return {
      a,
      close,
      selected: null,
      medium: instances(clothes[i], skin, crowd, false, history),
      far: instances(clothes[i], skin, crowd, true, history),
    };
  });
  const pos = point(),
    delta = point(),
    sight = point(),
    front = point();
  function update(dt) {
    const eye = camera.position;
    // Keep a generous margin behind the camera. Beyond it an animated
    // instanced walker can still cast a shadow without consuming a live
    // skeleton that could be used by someone in front of us.
    if (camera.isPerspectiveCamera) front.set(0, 0, -1).applyQuaternion(camera.quaternion);
    const body = player.body;
    const near = flow.advance(dt, eye, player.free ? null : body, court);
    sight.copy(body.shown).sub(eye);
    sight.y += 1;
    const distance = Math.max(0.015, sight.lengthSq());
    for (const m of models) {
      m.a.group.visible = false;
      m.selected = null;
      m.medium.reset();
      m.far.reset();
    }
    for (const w of near) {
      const y = world.terrain.surfaceAt(w.x, w.z);
      pos.set(w.x, y, w.z);
      const d = pos.distanceTo(eye);
      if (d > 87) continue;
      // Keep the side step out of railings, trunks and parked bicycles.
      if (d < 26 && world.pushOut(pos, 0.228, y + 0.287, y + 1.79) > 0.001) {
        w.x = pos.x;
        w.z = pos.z;
      }
      delta.copy(pos).sub(eye);
      delta.y += 1;
      const behind = camera.isPerspectiveCamera && delta.dot(front) < -3;
      const along = T.MathUtils.clamp(delta.dot(sight) / distance, 0, 1);
      const hide = !player.free && (delta.addScaledVector(sight, -along).lengthSq() < 0.37 || d < 1.46);
      if (hide) continue;
      const m = models[w.look - 1];
      if (d < 12.5 && !behind && w.fade === 1 && !m.selected) {
        m.selected = w;
        const { a, close } = m;
        close.pos.copy(pos);
        close.yaw = w.yaw;
        close.speed = w.pace / w.scale;
        a.group.scale.setScalar(w.scale);
        a.group.visible = true;
        a.phase = (w.phase / stride) % 1;
        // The route integrator has already advanced the step phase.
        const step = m.owner === w.serial ? dt : 0;
        m.owner = w.serial;
        a.phase -= (close.speed * step) / stride;
        a.update(step, close, world);
      } else {
        (d < 37 ? m.medium : m.far).add(w, y, stride, Math.min(w.fade, T.MathUtils.smoothstep(87 - d, 0, 13)));
      }
    }
    for (const m of models) {
      if (!m.selected) m.owner = null;
      m.medium.finish();
      m.far.finish();
    }
  }
  return { update, flow };
}
