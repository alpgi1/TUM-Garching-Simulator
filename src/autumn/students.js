// Reuse the student's rig and distance-driven walk. Tailor the clothes in bind space, so
// the same outfit follows the player's running, cycling, foot placement and slide poses.
import * as T from 'three/webgpu';
import { palette } from './outfits.js';
import { tailor } from './tailor.js';
import { gait } from './motion.js';
import { Avatar } from '../player/avatar.js';
import { batch, point, random } from './shapes.js';

const looks = [
  // outerwear, trousers, hair, scarf, bag, skin
  [0x193959, 0x293443, 0x241d1c, 0xa84b2a, 0xe39a2e, 0xc38963],
  [0xd0ad83, 0x38536b, 0x281b15, 0x7f3b26, 0x252f35, 0xc99674],
  [0x385458, 0x242932, 0x231914, 0xb5a889, 0xb87e43, 0x925432],
  [0x934032, 0x263646, 0x623622, 0x332935, 0, 0xe1b18d],
  [0x2d4051, 0x977152, 0x171719, 0xbd772c, 0x25292e, 0xb97e59],
  [0xe3cc9b, 0x4a3831, 0x291913, 0x80362c, 0, 0x80462e],
  [0x73764d, 0x303443, 0xaf7737, 0x243b51, 0x573122, 0xe8b998],
  [0x532c36, 0x51637a, 0x221f1c, 0xdec99d, 0x76452c, 0xc39277],
  [0x263548, 0x372f2e, 0x543726, 0x843d2d, 0, 0xd39872],
  [0xa86831, 0x2e4148, 0x32271f, 0x274448, 0x293842, 0xb67950],
  [0x4b6979, 0x323336, 0x1b1416, 0xc48237, 0, 0xa16042],
  [0x384139, 0x554539, 0x211d1e, 0x385681, 0x903d26, 0xdea786],
  [0x994a28, 0x222931, 0x602713, 0x283740, 0x463537, 0xd7a079],
];
const cloth = new T.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.87 });

function satchel(chest, color, hero, summit) {
  const b = batch(),
    edge = new T.Color(color).multiplyScalar(0.52),
    trim = 0x412c22;
  // Coordinates from the chest joint. A stitched daypack with a gusset, two buckles and a loop.
  b.box(edge, 0, -0.109, -0.174, 0.324, 0.428, 0.174, 0, 0.068);
  b.box(color, 0, -0.097, -0.195, 0.31, 0.388, 0.18, 0, 0.058);
  b.box(edge, 0, -0.172, -0.278, 0.258, 0.165, 0.075, 0, 0.026);
  b.box(color, 0, -0.174, -0.289, 0.247, 0.148, 0.075, 0, 0.024);
  b.box(trim, 0, -0.116, -0.326, 0.213, 0.007, 0.003);
  b.box(0xdab274, 0.086, -0.131, -0.332, 0.01, 0.026, 0.005);
  b.box(edge, 0, 0.004, -0.26, 0.309, 0.167, 0.092, 0, 0.04);
  b.box(color, 0, 0.014, -0.261, 0.31, 0.16, 0.096, 0, 0.038);
  b.box(trim, 0, -0.008, -0.31, 0.07, 0.036, 0.004);
  b.box(0xf8db9c, 0, -0.005, -0.313, 0.049, 0.011, 0.001);
  for (const sign of [-1, 1]) {
    const x = sign * 0.101;
    b.box(trim, x, 0, -0.309, 0.021, 0.151, 0.008, 0, 0.003);
    b.box(0xaf915d, x, -0.039, -0.315, 0.029, 0.027, 0.009);
    b.box(trim, x, -0.039, -0.321, 0.018, 0.015, 0.002);
    b.box(edge, sign * 0.154, -0.197, -0.193, 0.054, 0.137, 0.097, 0, 0.018);
    const strap = new T.CatmullRomCurve3([
      point(x, 0.034, -0.19),
      point(x, 0.163, -0.05),
      point(x * 1.24, 0.145, 0.074),
      point(x * 1.42, 0.04, 0.129),
      point(x * 1.57, -0.118, 0.105),
      point(x * 1.44, -0.221, -0.14),
    ]);
    b.add(new T.TubeGeometry(strap, 18, 0.021, 6), edge, 0, 0, 0);
  }
  b.add(new T.TorusGeometry(0.049, 0.009, 6, 16, Math.PI), trim, 0, 0.082, -0.2);
  if (hero) {
    // Leather base, rolled seams, canvas tabs, woven mountain patch.
    b.box(0x7d4426, 0, -0.292, -0.189, 0.323, 0.064, 0.187, 0, 0.027);
    b.box(0xd58c44, 0, -0.266, -0.279, 0.259, 0.015, 0.069, 0, 0.007);
    for (const sign of [-1, 1]) {
      b.box(0x6a4625, 0.097 * sign, -0.181, -0.329, 0.009, 0.087, 0.006, 0, 0.002);
      b.box(0xcf8b43, 0.097 * sign, -0.149, -0.334, 0.012, 0.033, 0.005);
      for (let j = 0; j < 7; j++) b.box(0xffcd6b, sign * (0.01 + 0.011 * j), -0.232, -0.328, 0.005, 0.002, 0.003);
    }
    b.rod(0xf7dfae, point(-0.035, -0.173, -0.325), point(-0.035, -0.173, -0.33), 0.036, 0.036, 20);
    b.rod(0x275461, point(-0.035, -0.173, -0.33), point(-0.035, -0.173, -0.332), 0.032, 0.032, 20);
    for (const [x, y, w] of [
      [-0.042, -0.171, 0.016],
      [-0.022, -0.176, 0.012],
    ]) {
      const peak = new T.ConeGeometry(w, 0.025, 4).scale(1, 1, 0.15);
      b.add(peak, 0xffdb94, x, y, -0.334);
    }
    b.box(0xc34128, 0.131, -0.19, -0.284, 0.021, 0.045, 0.02);
    b.rod(0x506969, point(-0.167, -0.14, -0.196), point(-0.167, -0.048, -0.196), 0.032);
    b.rod(0x23252b, point(-0.167, -0.05, -0.196), point(-0.167, -0.02, -0.196), 0.026);
  }
  if (summit) {
    // Rolled wool blanket and a pair of brass fasteners on the straps.
    const roll = (x1, x2, color, r) => b.rod(color, point(x1, 0.073, -0.303), point(x2, 0.073, -0.303), r, r, 18);
    roll(-0.193, 0.193, 0x23575c, 0.059);
    for (const sign of [-1, 1]) {
      roll(sign * 0.134, sign * 0.154, 0xf5bd66, 0.06);
      roll(sign * 0.164, sign * 0.175, 0xffe6af, 0.061);
      roll(sign * 0.083, sign * 0.109, 0x533425, 0.063);
      roll(sign * 0.193, sign * 0.195, 0xe5a44a, 0.049);
      roll(sign * 0.195, sign * 0.197, 0x557174, 0.041);
      roll(sign * 0.197, sign * 0.199, 0xf8d585, 0.03);
      roll(sign * 0.199, sign * 0.201, 0x366164, 0.021);
      b.box(0xfac673, sign * 0.096, 0.071, -0.369, 0.028, 0.021, 0.006);
      b.box(0x65381d, sign * 0.096, 0.071, -0.373, 0.017, 0.01, 0.004);
    }
    for (let i = 0; i < 6; i++) {
      const x = 0.017 + (i % 3) * 0.024,
        y = -0.155 - Math.floor(i / 3) * 0.026;
      b.rod(0xffe89c, point(x, y, -0.327), point(x, y, -0.334), 0.011, 0.011, 12);
      b.rod(
        [0xc73829, 0x2d64a2, 0x894970, 0xf59721, 0x227559, 0x252a47][i],
        point(x, y, -0.334),
        point(x, y, -0.336),
        0.008,
        0.008,
        12,
      );
    }
  }
  return b.mesh('Canvas daypack', chest);
}

export function student(pack, id, style) {
  // Each student has their own tailored positions and pose but shares the indices, rig data and clips.
  const avatar = new Avatar(pack, null, cloth);
  avatar.mesh.geometry.setAttribute('position', avatar.mesh.geometry.attributes.position.clone());
  avatar.palette = style ? palette(style) : looks[id];
  avatar.chest = avatar.bones.find(b => b.name === 'Chest');
  const bag = dress(avatar, pack.meta.parts, id, style);
  tailor(avatar, id, pack.meta.parts, style?.jacket);
  avatar.gait = gait(id);
  return { avatar, bag };
}

// Retain the live joints, layer masks, shadow state and backpack spring. Only
// the four geometries change, even if a different jacket has fewer rings.
export function refit(avatar, pack, style) {
  const { avatar: next } = student(pack, 0, style);
  avatar.palette = next.palette;
  next.group.traverse(o => {
    if (!o.isMesh) return;
    const live = avatar.group.getObjectByName(o.name);
    live.geometry.dispose();
    live.geometry = o.geometry;
    if (o !== next.mesh) o.material.dispose();
  });
}

function dress(avatar, parts, id, style) {
  const [coat, jeans, hair, scarf, bag, skin] = avatar.palette,
    rng = random(33 + id);
  const colors = { skin, hair, hoodie: coat, hood: scarf, shorts: jeans, sole: 0xeee2cf, shoe: 0x373230, eyes: 0x201c1a, brows: hair };
  const g = avatar.mesh.geometry,
    { position: p, aPart } = g.attributes;
  const col = new T.BufferAttribute(new Float32Array(p.count * 3), 3);
  const color = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const part = parts[aPart.getX(i)],
      x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    color.set(colors[part]);
    if (part === 'hoodie') {
      const cuff = Math.abs(x) > 0.54 || y < 1.047;
      if (cuff) color.multiplyScalar(0.56);
      if (Math.abs(x) > 0.475 && Math.abs(x) < 0.51 && id % 4 === 0) color.set(0xd4a750);
      if (id % 4 === 1 && Math.abs(x) > 0.23) color.set(0xf0d2a3);
      if (id % 3 === 0 && Math.abs(x) > 0.22 && Math.abs(x) < 0.257) color.multiplyScalar(1.33);
      if (style?.trim && Math.abs(x) > 0.23 && Math.abs(x) < 0.41) color.set(Math.abs(x) < 0.36 ? 0xffdda0 : 0xc95021);
      // Inflate across seams by position, not split normals.
      const ripple = Math.sin(y * 66 + z * 20 + x * 35) * 0.041;
      const sleeve = Math.abs(x) > 0.21;
      p.setXYZ(i, sleeve ? x : x * (1.07 + ripple), sleeve ? 1.435 + (y - 1.435) * 1.12 : y, 0.055 + (z - 0.055) * (1.12 + ripple));
      // Keep the original sweatshirt pocket inside the zipped coat.
      if (id === 0 && Math.abs(x) < 0.165 && y < 1.33) p.setZ(i, Math.min(0.167, p.getZ(i)));
      color.multiplyScalar(0.94 + ripple * 3.1);
    }
    if (part === 'skin' && y > 1.615) {
      // Jaw width, face length, a soft warm cheek and highlight.
      p.setX(i, x * (0.92 + 0.045 * (id % 4)));
      p.setY(i, 1.675 + (y - 1.675) * (0.96 + 0.035 * (id % 3)));
      if (z > 0.11 && y < 1.69) color.lerp(new T.Color(0xbf6957), 0.12);
    }
    if (part === 'shoe') color.set([0x303743, 0x864432, 0x72715a, 0x263745][id % 4]);
    if (part === 'hair') {
      if ([1, 5, 7, 10].includes(id) && z < 0.052) p.setY(i, y - Math.max(0, 1.76 - y) * 1.02);
      color.multiplyScalar(0.68 + rng() * 0.55);
    }
    color.multiplyScalar(0.95 + 0.09 * rng());
    col.setXYZ(i, color.r, color.g, color.b);
  }
  g.setAttribute('color', col);
  const chest = avatar.bones.find(b => b.name === 'Chest'),
    head = avatar.spine.head;
  const pack = bag && satchel(chest, bag, id === 0, style?.trim);
  const b = batch();
  for (let i = 0; i < 3; i++) {
    const ring = new T.TorusGeometry(0.121 - i * 0.006, 0.032, 8, 24).rotateX(1.47 + 0.06 * i).rotateZ(0.13 * i);
    b.add(ring, new T.Color(scarf).multiplyScalar(1 - i * 0.11), 0, 0.124 + 0.026 * i, 0.016);
  }
  b.mesh('Scarf', chest);
  const crown = batch();
  if (id === 0) {
    // Brush strokes follow the head bone, including during turns on the slide.
    const ink = new T.Color(skin).multiplyScalar(0.21).lerp(new T.Color(0x492329), 0.45);
    const lip = new T.CatmullRomCurve3([
      point(-0.023, 0.04, 0.108),
      point(-0.012, 0.035, 0.111),
      point(0, 0.034, 0.114),
      point(0.012, 0.036, 0.111),
      point(0.022, 0.042, 0.107),
    ]);
    crown.add(new T.TubeGeometry(lip, 12, 0.0026, 5), ink, 0, 0, 0);
    for (const s of [-1, 1]) {
      crown.add(new T.SphereGeometry(0.0036, 8, 6), 0xfde5be, s * 0.046 - 0.003, 0.109, 0.114);
      for (const [x, y, z] of [
        [0.031, 0.076, 0.108],
        [0.042, 0.079, 0.105],
        [0.037, 0.071, 0.106],
      ]) {
        crown.add(new T.SphereGeometry(0.0019, 6, 4), new T.Color(skin).multiplyScalar(0.52), x * s, y, z);
      }
    }
  }
  const knit = style ? style.head === 1 : [2, 4, 9].includes(id),
    cap = style ? style.head === 2 : [3, 5, 8, 11].includes(id),
    braid = style ? style.head === 3 : [1, 7, 10].includes(id);
  if (knit) {
    // Keep the front of the cap above the brows (0.13 m in head bind space).
    crown.add(new T.SphereGeometry(1, 16, 10).scale(0.138, 0.11, 0.15), scarf, 0, 0.208, -0.009);
    crown.rod(scarf, point(0, 0.151, -0.005), point(0, 0.201, -0.005), 0.142, 0.145, 20);
    if (style) {
      for (let j = 0; j < 52; j++) {
        const a = (j * Math.PI) / 26;
        crown.rod(
          new T.Color(scarf).multiplyScalar(j % 2 ? 0.86 : 1.04),
          point(0.141 * Math.sin(a), 0.153, 0.141 * Math.cos(a) - 0.005),
          point(0.145 * Math.sin(a), 0.199, 0.145 * Math.cos(a) - 0.005),
          0.009,
        );
      }
      crown.add(new T.SphereGeometry(0.036, 12, 8), scarf, 0, 0.319, -0.01);
      crown.box(0xf6d9a1, 0, 0.176, 0.146, 0.04, 0.026, 0.006);
      crown.box(0x653924, 0, 0.176, 0.15, 0.019, 0.008, 0.002);
    }
  } else if (!style || !cap) {
    for (let i = 0; i < 34; i++) {
      const a = i * 2.4,
        y = rng(),
        r = Math.sqrt(1 - y * y);
      const lock = new T.IcosahedronGeometry(1, 1).scale(0.038, 0.06, 0.039).rotateZ(0.8 - rng() * 1.8);
      crown.add(
        lock,
        new T.Color(hair).multiplyScalar(0.66 + rng() * 0.7),
        0.098 * r * Math.sin(a),
        0.143 + 0.104 * y,
        0.114 * r * Math.cos(a) - 0.02,
      );
    }
    if (braid && id !== 10) crown.add(new T.SphereGeometry(0.084), hair, 0, 0.16, -0.144);
  }
  if (cap) {
    const peak = new T.SphereGeometry(1, 18, 8).scale(0.129, 0.019, 0.118);
    crown.add(peak, coat, 0, 0.165, 0.099);
    crown.add(new T.SphereGeometry(1, 20, 10).scale(0.148, 0.124, 0.165), coat, 0, 0.202, -0.003);
  }
  if (style ? [1, 2].includes(style.gear) : [1, 4, 7, 10].includes(id)) {
    for (const s of [-1, 1]) {
      crown.add(new T.TorusGeometry(0.034, 0.004, 5, 16), 0x241d24, 0.046 * s, 0.105, 0.127);
      crown.rod(0x2d2331, point(0.079 * s, 0.111, 0.126), point(0.116 * s, 0.115, 0.013), 0.004);
    }
    crown.rod(0x2d2331, point(-0.016, 0.111, 0.128), point(0.016, 0.111, 0.128), 0.004);
  }
  if (style ? [0, 2].includes(style.gear) : id === 0 || id === 6) {
    for (const s of [-1, 1]) {
      crown.rod(0x263341, point(0.101 * s, 0.095, 0.006), point(0.144 * s, 0.095, 0.006), 0.052, 0.049, 16);
      crown.rod(0xd09343, point(0.144 * s, 0.095, 0.006), point(0.15 * s, 0.095, 0.006), 0.034, 0.034, 16);
    }
    crown.add(new T.TorusGeometry(0.138, 0.013, 6, 24, Math.PI).scale(1, 1.41, 1.35), 0x2f3641, 0, 0.106, 0.007);
  }
  if (braid) {
    for (let i = 0; i < 6; i++)
      crown.add(new T.SphereGeometry(0.055 - i * 0.003, 9, 7), hair, 0.039 * Math.sin(i * 0.65), 0.14 - i * 0.041, -0.134 - 0.013 * i);
  }
  crown.mesh('Hair and hats', head);
  return pack;
}

// x,z and facing in compass degrees. Each pair faces its partner, outside the footpath.
const groups = [
  [216.8, -268.64, 163],
  [210.62, -268.9, 64],
  [211.64, -269.31, -114],
  [210.39, -276.45, 85],
  [211.63, -276.41, -89],
  [211.05, -277.3, 173],
  [204.13, -271.44, -51],
  [203.29, -272.06, 127],
];
// Out and back on opposite sides of a narrow loop, turning smoothly at its ends.
const lanes = [
  [204.8, 224.1, -273.58, 0.64, 1.23, 0.234],
  [204.8, 224.1, -273.58, 0.64, 1.23, 0.744],
  [211, 224, -270.7, 0.52, 1.21, 0.38],
  [229, 242, -271.25, 0.52, 1.07, 0.84],
];

function route([left, right, z, r, v, phase], t) {
  const len = right - left,
    arc = Math.PI * r,
    loop = 2 * (len + arc);
  const d = (phase * loop + t * v) % loop;
  if (d < len) return [right - d, z - r, -Math.PI / 2];
  if (d < len + arc) {
    const a = (d - len) / r;
    return [left - r * Math.sin(a), z - r * Math.cos(a), -Math.PI / 2 - a];
  }
  if (d < 2 * len + arc) return [left + (d - len - arc), z + r, Math.PI / 2];
  const a = (d - 2 * len - arc) / r;
  return [right + r * Math.sin(a), z + r * Math.cos(a), Math.PI / 2 - a];
}

export function students(parent, pack, world, player, camera, people) {
  const crowd = Array.from({ length: groups.length + lanes.length }, (_, i) => {
    const { avatar: a } = student(pack, i + 1);
    people.push(a);
    a.time = i * 0.8;
    a.phase = i * 0.37;
    const scale = [0.89, 1, 0.935, 0.98, 0.9, 0.96, 0.94, 1.02][i % 8];
    a.group.scale.setScalar(scale);
    parent.add(a.group);
    const pos = point(0, 0, 0);
    const body = { pos, shown: pos, grounded: true, speed: 0, turn: 0, landed: 0 };
    a.group.traverse(o => {
      if (o.isMesh) {
        o.material = o.material.clone();
        o.material.transparent = true;
      }
    });
    return { a, body, scale, yieldZ: 0, opacity: 1 };
  });
  const sight = point(0, 0, 0),
    offset = point(0, 0, 0);
  let elapsed = 0;
  return dt => {
    elapsed += dt;
    sight.copy(player.body.shown).sub(camera.position);
    sight.y += 1;
    const lengthSq = Math.max(0.01, sight.lengthSq());
    crowd.forEach((person, i) => {
      const { a, body, scale } = person;
      const lane = lanes[i - groups.length];
      const [x, z, yaw] = lane ? route(lane, elapsed) : groups[i];
      const dx = x - player.body.pos.x,
        dz = z - player.body.pos.z;
      const yieldWeight = lane ? (1 - T.MathUtils.smoothstep(Math.abs(dx), 0.85, 3.8)) * Math.max(0, 1.23 - Math.abs(dz)) : 0;
      const away = person.yieldZ && Math.abs(person.yieldZ) > 0.18 ? Math.sign(person.yieldZ) : Math.sign(dz || 1);
      const old = person.yieldZ;
      person.yieldZ += (away * yieldWeight - old) * (1 - Math.exp(-4.2 * dt));
      const adjusted = z + person.yieldZ;
      body.pos.set(x, world.terrain.surfaceAt(x, adjusted), adjusted);
      body.yaw = lane ? yaw : (yaw * Math.PI) / 180;
      const sideways = dt ? (person.yieldZ - old) / dt : 0;
      if (lane) body.yaw += Math.sin(yaw) * Math.atan2(sideways, lane[4]);
      body.speed = lane ? Math.hypot(lane[4], sideways) / scale : 0;
      // Keep the walker's silhouette readable when the follow camera crosses a pedestrian.
      offset.copy(body.pos).sub(camera.position);
      offset.y += 0.97;
      const nearLens = T.MathUtils.smoothstep(Math.hypot(offset.x, offset.z), 0.65, 1.65);
      const along = T.MathUtils.clamp(offset.dot(sight) / lengthSq, 0, 1);
      const clear = T.MathUtils.smoothstep(offset.addScaledVector(sight, -along).length(), 0.34, 0.83);
      const opacity = player.free ? 1 : Math.min(nearLens, clear);
      if (opacity !== person.opacity) {
        a.group.traverse(o => {
          if (o.isMesh) o.material.opacity = opacity;
        });
        person.opacity = opacity;
      }
      a.group.visible = opacity > 0.015;
      a.update(dt, body, world);
      const t = elapsed + i * 1.83;
      a.spine.head.rotateY(0.18 * Math.sin(t * 0.9));
      a.spine.head.rotateX(0.08 * Math.sin(2.4 * t));
      if (!lane) {
        const lift = 0.5 + 0.5 * Math.sin(t * 1.65);
        a.spine.head.rotateX(i === 0 ? 0.5 : 0.09 * lift);
        a.arms[0].lower.rotateX(-0.85 - lift * 0.52);
        a.arms[1].lower.rotateX(-0.25 - lift * 0.46);
        if (i === 0) {
          a.spine.hips.rotateX(0.47 + 0.09 * lift);
          a.arms[0].upper.rotateX(-0.4);
        }
      }
    });
  };
}
