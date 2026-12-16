// The MW entrance and the recessed arc of the drum, in the coordinates of tools/models/mw.mjs.
// The two glazed openings remain solid to the player. Only the drawing index changes.
import { night } from '../look/evening.js';
import * as T from 'three/webgpu';
import {
  atan,
  cameraPosition,
  dot,
  float,
  mix,
  normalWorldGeometry,
  normalize,
  positionWorld,
  reflect,
  smoothstep,
  texture,
  vec2,
  vec3,
} from 'three/tsl';
import { tnoise } from '../look/noise.js';
import { KIT_INDEX } from '../look/kitmaterials.js';
import { batch, point } from './shapes.js';

const iron = '#24323a',
  bronze = '#8b7660',
  wood = '#975b35';
const rad = Math.PI / 180;
const arc = (a, r, h) => point(200 + Math.sin(a) * r, h, -250.6 - Math.cos(a) * r);

function openWindows(mw, group, panorama, moving) {
  const { position: pos, normal, aKit } = mw.geometry.attributes,
    original = mw.geometry.index;
  const wall = [],
    glass = [];
  const v = new T.Vector3();
  for (let i = 0; i < original.count; i += 3) {
    const tri = original.array.subarray(i, i + 3),
      id = aKit.getZ(tri[0]);
    let take = false;
    if (id === KIT_INDEX.glassTall || id === KIT_INDEX.glassDoor) {
      const centre = new T.Vector3();
      for (const k of tri) centre.add(v.fromBufferAttribute(pos, k).applyMatrix4(mw.matrix));
      const { x, y, z } = centre.divideScalar(3);
      const drum = Math.abs(Math.hypot(x - 200, z + 250.6) - 18) < 0.1 && z < -260 && x > 199 && y < 13.1;
      const door = Math.abs(x - 202) < 0.02 && z > -278.71 && z < -270.79;
      take = drum || door;
    }
    (take ? glass : wall).push(...tri);
  }
  if (!glass.length) throw new Error('MW glazing is missing from the model pack');
  const opened = new T.BufferAttribute(new original.array.constructor(wall), 1);
  const g = new T.BufferGeometry();
  g.setAttribute('position', pos);
  g.setAttribute('normal', normal);
  g.setIndex(glass);

  // The panorama is an art-directed reflection, not a live mirror. The angle changes across
  // the curved wall and with the viewer. Keep the lower panes more transparent at eye level.
  const mat = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  const V = normalize(positionWorld.sub(cameraPosition)),
    N = normalize(normalWorldGeometry);
  const R = reflect(V, N);
  const coord = vec2(positionWorld.z.add(278.75).div(8), positionWorld.y.sub(5.9).div(3));
  const mask = smoothstep(0.02, 0.08, positionWorld.x.sub(202).abs())
    .oneMinus()
    .mul(smoothstep(8.45, 8.85, positionWorld.y).oneMinus());
  const live = texture(moving, coord);
  const people = live.a.mul(mask);
  const grain = tnoise(vec2(positionWorld.z.add(positionWorld.x).mul(1.7), positionWorld.y.mul(0.45)), 3).sub(0.5);
  const u = atan(R.x, R.z).div(Math.PI).add(0.35).add(grain.mul(0.012));
  const uv = vec2(u, R.y.mul(1.05).add(0.31).clamp(0.01, 0.99));
  const high = smoothstep(7.5, 12.7, positionWorld.y);
  const edge = float(1).sub(dot(N, V.negate()).clamp(0, 1)).pow(3);
  panorama.wrapS = T.MirroredRepeatWrapping;
  const sky = texture(panorama, uv)
    .rgb.mul(mix(0.37, 0.82, high)).mul(1 - night * .93)
    .add(vec3(0.009, 0.028, 0.046));
  mat.colorNode = mix(sky, live.rgb.mul(0.75).add(vec3(0.021, 0.042, 0.065)), people.mul(0.88));
  mat.opacityNode = high.mul(0.51).add(0.24).add(edge.mul(0.31)).add(people.mul(0.23)).add(grain.mul(0.074)).mul(1 - night * .52).min(0.95);
  const pane = new T.Mesh(g, mat);
  pane.name = 'MW • reflected court';
  pane.applyMatrix4(mw.matrix);
  group.add(pane);
  return active => {
    mw.geometry.index = active ? opened : original;
  };
}

function poster(parent, x, y, z, yaw, title, caption, fill, w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = Math.round((1536 * h) / w);
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 768, canvas.height);
  ctx.fillStyle = '#fff6dc';
  if (h < w) {
    ctx.fillStyle = '#213543';
    ctx.fillRect(0, 0, 768, canvas.height);
    ctx.fillStyle = '#f9f4e3';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText(title, 30, 43);
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(caption, 470, 40, 266);
  } else {
    ctx.font = 'bold 118px sans-serif';
    ctx.fillText(title, 46, 144, 676);
    ctx.font = 'bold 48px sans-serif';
    ctx.fillText(caption, 49, 215, 670);

    ctx.strokeStyle = '#fff3d4';
    ctx.lineWidth = 6;
    for (let i = 0; i < 17; i++) {
      ctx.beginPath();
      ctx.ellipse(384, 635, 300, 102, i * 0.095, 0, 2 * Math.PI);
      ctx.stroke();
    }
    ctx.fillRect(54, canvas.height / 2 - 90, 660, 8);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardNodeMaterial({ map, roughness: 0.8, emissive: 0xffdfaf, emissiveMap: map, emissiveIntensity: night * .7 }));
  o.position.set(x, y, z);
  o.rotation.y = yaw;
  o.receiveShadow = true;
  parent.add(o);
}

export function buildHall(parent, mw, [panorama, lounge], moving) {
  const swap = openWindows(mw, parent, panorama, moving);
  const kit = batch(),
    room = batch(),
    lamps = batch();
  const arcStart = -2 * rad,
    arcWidth = 57.4 * rad;
  // A second, smaller cylinder inside the drum gives the desks and lights real parallax.
  const lining = new T.MeshBasicNodeMaterial({ map: lounge, side: T.DoubleSide, color: 0xb5b3b0 });
  const back = new T.Mesh(new T.CylinderGeometry(14.4, 14.4, 6.52, 48, 1, true, Math.PI - 1.42, 1.85), lining);
  back.position.set(200, 9.28, -250.6);
  parent.add(back);
  const spine = new T.Mesh(new T.PlaneGeometry(19, 6.33), lining.clone());
  spine.material.side = T.FrontSide;
  spine.rotation.y = Math.PI / 2;
  spine.position.set(195.7, 9.24, -273);
  parent.add(spine);
  room.box('#563b30', 199, 9.2, -278.77, 7, 7, 0.15);
  room.box('#694a34', 199, 9.2, -270.7, 7, 7, 0.15);
  room.box('#243439', 201, 17, -274.72, 0.12, 15, 8.05);
  for (const z of [-278.68, -270.83]) room.box('#243439', 201.45, 17, z, 1.08, 15, 0.12);
  for (const h of [13, 16.3, 19.6]) room.box('#48565a', 201.36, h, -274.72, 0.48, 0.26, 7.88);
  // Close the ends of the arc, also for oblique views from just outside the glass.
  for (const a of [arcStart, arcStart + arcWidth]) {
    const p = arc(a, 15.92, 9.49);
    room.box('#533527', p.x, p.y, p.z, 0.12, 7, 4.24, -a);
  }
  room.box('#58483c', 198.7, 6, -274.8, 6.6, 0.18, 7.9);
  room.box('#302b26', 199, 12.4, -274.8, 6, 0.25, 8);
  // Bands of shadow between the window, the study bar and the wall.
  for (let i = 0; i < 32; i++) {
    const a = arcStart + ((i + 0.5) * arcWidth) / 32;
    for (const h of [6.02, 12.96]) {
      const p = arc(a, 15.75, h);
      room.box(h < 7 ? '#735742' : '#392b21', p.x, h, p.z, 0.62, 0.13, 4.52, -a);
    }
  }
  for (let i = 0; i <= 12; i++) {
    const a = arcStart + (i * arcWidth) / 12,
      p = arc(a, 18.05, 9.48);
    kit.box(iron, p.x, p.y, p.z, 0.061, 7.09, 0.119, -a);
    if (i === 12) break;
    const t = a + arcWidth / 24;
    for (const h of [6.13, 8.78, 10.8, 12.95]) {
      const q = arc(t, 18.04, h);
      kit.box(iron, q.x, h, q.z, 1.53, 0.063, 0.115, -t);
    }
    const bar = arc(t, 17.1, 6.83);
    room.box(wood, bar.x, bar.y, bar.z, 1.48, 0.09, 0.72, -t);
    const foot = arc(t, 17.25, 6.43);
    room.box('#322c2b', foot.x, foot.y, foot.z, 0.07, 0.81, 0.48, -t);
    const stool = arc(t, 16.33, 6.56);
    room.rod(iron, stool.clone().setY(6), stool, 0.047);
    room.rod('#ac6335', stool, stool.clone().setY(6.09 + 0.54), 0.23);
    // Window seats, notebooks, screens and a few enamel mugs near the glass.
    const book = arc(t, 17.13, 6.903);
    room.box(i % 2 ? '#cd653f' : '#396972', book.x, book.y, book.z, 0.33, 0.041, 0.245, -t + 0.14);
    room.box('#ded6bb', book.x, book.y + 0.01, book.z, 0.318, 0.029, 0.236, -t + 0.14);
    if (i % 3 !== 0) {
      const laptop = arc(t + 0.024, 17.2, 6.91);
      room.box(iron, laptop.x, 6.89, laptop.z, 0.37, 0.025, 0.25, -t);
      const screen = arc(t + 0.024, 17.31, 7.025);
      room.box('#344047', screen.x, screen.y, screen.z, 0.37, 0.27, 0.018, -t);
    }
    const mug = arc(t - 0.028, 17.1, 6.87);
    room.rod(i % 3 ? '#e6dcb9' : '#bb5933', mug, mug.clone().setY(7.005), 0.052, 0.059, 10);
    if (i % 2 === 0) pendant(arc(t, 16.9, 8.29), 12.95);
  }
  function pendant(p, top) {
    room.rod(iron, p, p.clone().setY(top), 0.013);
    room.rod('#4f3927', p, p.clone().setY(p.y + 0.2), 0.34, 0.075, 20);
    lamps.rod('#ffd585', p.clone().setY(p.y - 0.058), p, 0.29, 0.34, 20);
  }
  for (let i = 0; i < 4; i++) {
    const z = -277.45 + 1.9 * i;
    pendant(point(200.2, 8.23, z), 12.25);
    kit.box(iron, 202.07, 7.25, z, 0.1, 2.5, 0.05);
    for (const s of [-1, 1]) {
      kit.box(bronze, 202.19, 7.12, z + 0.1 * s, 0.035, 0.68, 0.032);
      for (const y of [6.84, 7.4]) kit.box(iron, 202.13, y, z + 0.1 * s, 0.12, 0.022, 0.032);
    }
    for (const h of [6.13, 7.22, 8.5, 11.8, 15.1, 18.4, 21.7]) {
      kit.box(h === 7.22 ? '#aea999' : iron, 202.056, h, z, 0.063, h === 7.22 ? 0.035 : 0.097, 1.9);
    }
  }
  for (let j = 0; j < 12; j++) {
    kit.box('#95603c', 202.18 + j * 0.23, 9.52 - j * 0.115, -275, 0.21, 0.045, 6.66);
  }
  // A thin brass reveal and continuous downlight below the sign.
  kit.box('#ab8356', 204.9, 8.04, -275, 0.24, 0.046, 6.88);
  lamps.box('#ffcf95', 204.78, 8.03, -275, 0.027, 0.018, 6.65);
  kit.box('#213543', 204.89, 8.36, -275, 0.21, 0.59, 6.88);
  poster(parent, 205.005, 8.36, -275, Math.PI / 2, 'MW    /    Maschinenwesen', 'Technische Universität München', '#213543', 6.82, 0.55);
  for (const [i, title, sub, color] of [
    [0, 'FORM', 'DESIGN    /    15.10', '#b74923'],
    [1, 'WERK', 'OPEN LAB    /    MW', '#125561'],
  ]) {
    const a = (i ? 32.8 : 15.1) * rad,
      p = arc(a, 19.51, 7.57);
    kit.box(iron, p.x, p.y, p.z, 0.8, 1.16, 0.078, -a);
    const q = arc(a, 19.56, 7.57);
    poster(parent, q.x, q.y, q.z, Math.PI - a, title, sub, color, 0.74, 1.1);
  }
  kit.mesh('MW • mullions and signage', parent);
  room.mesh('MW • study room', parent, false);
  const light = lamps.mesh('MW • brass lights', parent, false);
  light.material.color.setRGB(6, 4, 2);
  return swap;
}
