// Near pedestrians retain the student's two-bone feet and clothing.
// The others share one sampled walk cycle. At large distances a
// meshoptimizer proxy replaces the mid-distance skin.
import * as T from 'three/webgpu';
import {
  Fn,
  attribute,
  positionLocal,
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
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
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
    dir = attribute('aMove', 'vec4');
  // Dither at the far boundary and the station entrances without shrinking
  // people or putting the entire stream into the transparent pass.
  const cell = fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.982);
  m.opacityNode = step(fract(cell), dir.w);
  m.alphaTest = 0.5;
  const tex = texture(atlas);
  const coord = (index, offset) =>
    vec2(
      index
        .mul(3)
        .add(offset + 0.5)
        .div(atlas.image.width),
      dir.z
        .mul(frames)
        .add(0.5)
        .div(frames + 1),
    );
  m.positionNode = Fn(() => {
    const row = n => mix(tex.sample(coord(joint.y, n)).level(0), tex.sample(coord(joint.x, n)).level(0), joint.z).toVar();
    const a = row(0),
      b = row(1),
      c = row(2),
      pos = vec4(positionLocal, 1),
      norm = vec4(normalLocal, 0);
    // In the sampled rest frame forward is +Z. Rotate that axis onto (dx,dz).
    const rotate = v => vec3(v.x.mul(dir.y).add(v.z.mul(dir.x)), v.y, v.z.mul(dir.y).sub(v.x.mul(dir.x)));
    const skin = v => rotate(vec3(dot(a, v), dot(b, v), dot(c, v)));
    normalLocal.assign(skin(norm).normalize());
    return skin(pos).mul(origin.w).add(origin.xyz);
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

export function instances(shape, surface, scene, far) {
  const g = new T.InstancedBufferGeometry();
  for (const [name, a] of Object.entries(shape.attributes)) g.setAttribute(name, a);
  if (far && MeshoptSimplifier.supported) {
    const [idx] = MeshoptSimplifier.simplifySloppy(shape.index.array, shape.attributes.position.array, 3, null, 2250, 0.075);
    if (idx.length >= 300) g.setIndex(new T.BufferAttribute(idx, 1));
  }
  if (!g.index) g.setIndex(shape.index);
  const cap = 128;
  const start = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(T.DynamicDrawUsage);
  const move = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(T.DynamicDrawUsage);
  g.setAttribute('aStart', start);
  g.setAttribute('aMove', move);
  const o = new T.Mesh(g, surface);
  o.name = far ? 'Paths • distant walkers' : 'Paths • students';
  o.frustumCulled = false;
  o.receiveShadow = true;
  o.castShadow = !far;
  scene.add(o);
  return {
    reset() {
      g.instanceCount = 0;
    },
    add(w, y, stride, scale) {
      if (g.instanceCount >= cap) return;
      const i = g.instanceCount++;
      start.setXYZW(i, w.x, y, w.z, w.scale);
      move.setXYZW(i, w.dx, w.dz, (w.phase / stride) % 1, scale);
    },
    finish() {
      o.visible = g.instanceCount > 0;
      if (o.visible) start.needsUpdate = move.needsUpdate = true;
    },
  };
}

export async function prepareWalks() {
  if (MeshoptSimplifier.supported) await MeshoptSimplifier.ready;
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
  const models = wardrobe.map((a, i) => {
    crowd.add(a.group);
    people.push(a);
    a.group.visible = false;
    const close = strideBody(point());
    return {
      a,
      close,
      selected: null,
      medium: instances(clothes[i], skin, crowd, false),
      far: instances(clothes[i], skin, crowd, true),
    };
  });
  const pos = point(),
    delta = point(),
    sight = point();
  function update(dt) {
    const eye = camera.position;
    const body = player.body;
    const near = flow.advance(dt, eye, player.free ? null : body);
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
      const along = T.MathUtils.clamp(delta.dot(sight) / distance, 0, 1);
      const hide = !player.free && (delta.addScaledVector(sight, -along).lengthSq() < 0.37 || d < 1.46);
      if (hide) continue;
      const m = models[w.look - 1];
      if (d < 12.5 && w.fade === 1 && !m.selected) {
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
      m.medium.finish();
      m.far.finish();
    }
  }
  return { update, flow };
}
