// character.mjs: the student the player walks around as.
//
//   npm run character     # data/raw/character/ -> assets/character/
//
// Source: "Hoodie Character" by Quaternius (CC0), a rigged low-poly figure, downloaded once from Poly Pizza and checked
// against its SHA-256. This script turns it into one small pack the browser can draw in a single call:
//
//   - the four skinned meshes and their materials become one mesh with a part number per vertex (see PARTS)
//   - everything in metres, y up, facing +z, standing on y = 0
//   - the facets are smoothed, keeping creases sharper than CREASE
//   - only the clips the game uses, sampled at FPS as rotations (and positions where a bone is moved)
//
// It also draws the hoodie's prints (assets/character/hoodie.png) from tools/character/prints.mjs.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import sharp from 'sharp';
import { USER_AGENT } from './config.mjs';
import { encodePack, writeGz } from './bake/pack.mjs';
import { PRINT_SIZE, printsSvg } from './character/prints.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RAW = join(ROOT, 'data', 'raw', 'character'), OUT = join(ROOT, 'assets', 'character');
const SOURCE = {
  url: 'https://static.poly.pizza/bcd66ec5-5e81-4901-a222-47abc875fe2a.glb',
  file: 'hoodie-character.glb',
  sha256: '0de1bcd789d409214cf82f66f61daeb53d2f7de6d914b23e7b3660bfb3dee61e',
};
export const PARTS = ['sole', 'shoe', 'hoodie', 'skin', 'shorts', 'brows', 'eyes', 'hair', 'hood'];
const PART_OF = { 'Casual_Feet/White': 0, 'Casual_Feet/Purple': 1, 'Casual_Body/Purple': 2, 'Casual_Body/Skin': 3, 'Casual_Legs/Skin': 3,
  'Casual_Legs/LightBlue': 4, 'Casual_Head/Skin': 3, 'Casual_Head/Eyebrows': 5, 'Casual_Head/Eye': 6, 'Casual_Head/Hair': 7 };
const CLIPS = { idle: 'Idle_Neutral', walk: 'Walk', run: 'Run' };
const FPS = 30, CREASE = Math.cos(52 * Math.PI / 180);

// ---------------------------------------------------------------- source
mkdirSync(RAW, { recursive: true });
const src = join(RAW, SOURCE.file);
if (!existsSync(src)) {
  const res = await fetch(SOURCE.url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) throw new Error(`${SOURCE.url}: HTTP ${res.status}`);
  writeFileSync(src, Buffer.from(await res.arrayBuffer()));
}
const glb = readFileSync(src);
const sha = createHash('sha256').update(glb).digest('hex');
if (sha !== SOURCE.sha256) throw new Error(`${SOURCE.file}: SHA-256 ${sha} is not the expected file`);

const jsonLength = glb.readUInt32LE(12), gltf = JSON.parse(glb.toString('utf8', 20, 20 + jsonLength)), bin = glb.subarray(20 + jsonLength + 8);
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, ARRAY = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
function accessor(i) {
  const a = gltf.accessors[i], v = gltf.bufferViews[a.bufferView], A = ARRAY[a.componentType], at = bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0);
  if (v.byteStride) throw new Error('interleaved buffers are not handled');
  return new A(bin.buffer.slice(at, at + a.count * WIDTH[a.type] * A.BYTES_PER_ELEMENT));
}

// ---------------------------------------------------------------- skeleton: joints and their ancestors, in metres
const parent = new Map();
gltf.nodes.forEach((n, i) => (n.children || []).forEach(c => parent.set(c, i)));
const joints = gltf.skins[0].joints, keep = new Set();
for (const j of joints) for (let n = j; n !== undefined; n = parent.get(n)) keep.add(n);
const legEnds = gltf.nodes.flatMap((n, i) => /^LowerLeg\.[LR]_end$/.test(n.name) ? [i] : []);     // where the ankle is, for the leg solver
legEnds.forEach(i => keep.add(i));
const order = [];                                       // parents before children
const visit = n => { if (keep.has(n)) { order.push(n); (gltf.nodes[n].children || []).forEach(visit); } };
[...keep].filter(n => !keep.has(parent.get(n))).forEach(visit);
const boneOf = new Map(order.map((n, i) => [n, i]));
const armature = gltf.nodes.findIndex(n => n.name === 'CharacterArmature');
const SCALE = gltf.nodes[armature].scale[0];            // the armature scales centimetre-like units up to metres: folded into the bones
const below = n => { for (let p = parent.get(n); p !== undefined; p = parent.get(p)) if (p === armature) return true; return false; };
const rest = order.map(n => {
  const g = gltf.nodes[n], k = below(n) ? SCALE : 1;
  return { name: g.name, parent: boneOf.get(parent.get(n)) ?? -1, t: (g.translation || [0, 0, 0]).map(v => v * k), r: g.rotation || [0, 0, 0, 1] };
});

// mesh space (z up, hundredths) -> metres, y up; the inverse bind matrices take the new space instead
const toMetres = new THREE.Matrix4().makeRotationX(-Math.PI / 2).multiply(new THREE.Matrix4().makeScale(SCALE, SCALE, SCALE));
const unfold = new THREE.Matrix4().makeScale(SCALE, SCALE, SCALE), back = toMetres.clone().invert();
const ibm = accessor(gltf.skins[0].inverseBindMatrices), inverse = new Float32Array(joints.length * 16);
joints.forEach((_, j) => unfold.clone().multiply(new THREE.Matrix4().fromArray(ibm, j * 16)).multiply(back).toArray(inverse, j * 16));

// ---------------------------------------------------------------- one smoothed mesh
const corners = [];                                     // three per triangle: { p, part, joints, weights, n, face }
const V = (a, i) => new THREE.Vector3(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]);
for (const mesh of gltf.meshes) for (const prim of mesh.primitives) {
  const key = `${mesh.name}/${gltf.materials[prim.material].name}`, part = PART_OF[key];
  if (part === undefined) throw new Error(`no part for ${key}`);
  const P = accessor(prim.attributes.POSITION), J = accessor(prim.attributes.JOINTS_0), W = accessor(prim.attributes.WEIGHTS_0), I = accessor(prim.indices);
  for (let t = 0; t < I.length; t += 3) {
    const p = [0, 1, 2].map(k => V(P, I[t + k]).applyMatrix4(toMetres));
    const face = new THREE.Vector3().subVectors(p[1], p[0]).cross(new THREE.Vector3().subVectors(p[2], p[0]));   // length = twice the area
    if (face.length() < 1e-10) continue;
    for (let k = 0; k < 3; k++) { const i = I[t + k]; corners.push({ p: p[k], part, j: J.slice(i * 4, i * 4 + 4), w: W.slice(i * 4, i * 4 + 4), face }); }
  }
}
// The figure's jumper only has a low collar. A hood lying on the back: a tube swept round the neck from one side of the
// collar over the back to the other, thin at the front ends, full and hanging behind. It moves with the cloth under it.
{
  const under = corners.filter(c => c.part === 2 && c.p.y > 1.4), AROUND = 30, ACROSS = 12, END = 2.25;
  const at = (i, k) => {
    const t = (i / AROUND * 2 - 1) * END, w = Math.pow(Math.max(0, Math.cos(t * 0.62)), 1.6), f = k / ACROSS * Math.PI * 2;
    const out = 0.1 + 0.02 * w + (0.012 + 0.04 * w) * Math.cos(f) * (1 - 0.3 * Math.sin(f));
    const tip = 0.035 * Math.exp(-((t / 0.42) ** 2)) * Math.max(0, -Math.sin(f));                  // the hood's point
    return new THREE.Vector3(Math.sin(t) * out, 1.55 - 0.04 * w + (0.014 + 0.06 * w) * Math.sin(f) - tip, 0.04 - Math.cos(t) * out);
  };
  const add = (...p) => {
    const face = new THREE.Vector3().subVectors(p[1], p[0]).cross(new THREE.Vector3().subVectors(p[2], p[0]));
    if (face.length() < 1e-10) return;
    for (const q of p) {
      const c = under.reduce((a, b) => b.p.distanceToSquared(q) < a.p.distanceToSquared(q) ? b : a);
      corners.push({ p: q, part: 8, j: c.j, w: c.w, face });
    }
  };
  for (let i = 0; i < AROUND; i++) for (let k = 0; k < ACROSS; k++) {
    const a = at(i, k), b = at(i + 1, k), c = at(i + 1, (k + 1) % ACROSS), d = at(i, (k + 1) % ACROSS);
    add(a, b, c); add(a, c, d);
  }
}
const spot = c => `${c.part}|${c.p.toArray().map(v => Math.round(v * 5000)).join()}`;
const meeting = new Map();
for (const c of corners) { const k = spot(c); if (!meeting.has(k)) meeting.set(k, []); meeting.get(k).push(c); }
const index = [], verts = [], seen = new Map();
for (const c of corners) {
  const own = c.face.clone().normalize(), n = new THREE.Vector3();
  for (const o of meeting.get(spot(c))) if (o.face.clone().normalize().dot(own) > CREASE) n.add(o.face);
  n.normalize();
  const k = `${spot(c)}|${n.toArray().map(v => Math.round(v * 50)).join()}`;
  if (!seen.has(k)) { seen.set(k, verts.length); verts.push({ ...c, n }); }
  index.push(seen.get(k));
}
const n = verts.length, pos = new Float32Array(n * 3), nrm = new Int8Array(n * 3), skin = new Uint8Array(n * 4), weight = new Uint8Array(n * 4), part = new Uint8Array(n);
verts.forEach((v, i) => {
  pos.set(v.p.toArray(), i * 3);
  nrm.set(v.n.toArray().map(x => Math.round(x * 127)), i * 3);
  skin.set(v.j, i * 4);
  const sum = v.w.reduce((a, b) => a + b, 0) || 1, q = Array.from(v.w, x => Math.round(x / sum * 255));
  q[q.indexOf(Math.max(...q))] += 255 - q.reduce((a, b) => a + b, 0);                                           // weights add up to one
  weight.set(q, i * 4);
  part[i] = v.part;
});

// ---------------------------------------------------------------- clips, resampled
const arrays = { pos, nrm, skin, weight, part, idx: Uint16Array.from(index), inverse }, clips = {};
const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();
for (const [id, name] of Object.entries(CLIPS)) {
  const anim = gltf.animations.find(a => a.name.endsWith(`|${name}`));
  const duration = Math.max(...anim.samplers.map(s => gltf.accessors[s.input].max[0])), frames = Math.round(duration * FPS);
  const rot = new Int16Array(frames * order.length * 4), shift = new Float32Array(frames * order.length * 3);
  const tracks = new Map(anim.channels.map(c => [`${c.target.node}/${c.target.path}`, { t: accessor(anim.samplers[c.sampler].input), v: accessor(anim.samplers[c.sampler].output) }]));
  const at = (track, t) => { let i = 0; while (i < track.t.length - 2 && track.t[i + 1] <= t) i++; return [i, Math.min(i + 1, track.t.length - 1), track.t.length > 1 ? Math.max(0, Math.min(1, (t - track.t[i]) / (track.t[i + 1] - track.t[i]))) : 0]; };
  for (let f = 0; f < frames; f++) order.forEach((node, b) => {
    const t = f / frames * duration, r = tracks.get(`${node}/rotation`), s = tracks.get(`${node}/translation`), k = below(node) ? SCALE : 1;
    if (r) { const [a, c, u] = at(r, t); q0.fromArray(r.v, a * 4).slerp(q1.fromArray(r.v, c * 4), u); } else q0.fromArray(rest[b].r);
    rot.set(q0.toArray().map(v => Math.round(v * 32767)), (f * order.length + b) * 4);
    const p = s ? (([a, c, u]) => [0, 1, 2].map(i => (s.v[a * 3 + i] * (1 - u) + s.v[c * 3 + i] * u) * k))(at(s, t)) : rest[b].t;
    shift.set(p, (f * order.length + b) * 3);
  });
  arrays[`${id}.rot`] = rot; arrays[`${id}.pos`] = shift;
  clips[id] = { frames, duration: +duration.toFixed(4) };
}

// Where the feet are through a cycle, from the sampled clips: how far one cycle carries the body while a foot is down
// (so steps can follow the distance walked), and when the left foot lands (so walk and run can be mixed in step).
const bones = rest.map(b => { const o = new THREE.Object3D(); o.name = b.name; return o; });
rest.forEach((b, i) => { if (b.parent >= 0) bones[b.parent].add(bones[i]); });
const pose = (id, f) => {
  bones.forEach((o, b) => { o.position.fromArray(arrays[`${id}.pos`], (f * order.length + b) * 3); o.quaternion.fromArray(Array.from(arrays[`${id}.rot`].slice((f * order.length + b) * 4, (f * order.length + b) * 4 + 4), v => v / 32767)).normalize(); });
  bones[0].updateMatrixWorld(true);
};
const foot = { L: bones.find(b => b.name === 'Foot.L'), R: bones.find(b => b.name === 'Foot.R') }, tmp = new THREE.Vector3();
for (const id of ['walk', 'run']) {
  const { frames, duration } = clips[id], path = { L: [], R: [] };
  for (let f = 0; f < frames; f++) { pose(id, f); for (const s of 'LR') path[s].push(foot[s].getWorldPosition(tmp).toArray()); }
  const speeds = [];
  for (const s of 'LR') for (let f = 0; f < frames; f++) {
    const a = path[s][f], b = path[s][(f + 1) % frames];
    if (a[1] < 0.05 && b[1] < 0.05 && b[2] < a[2]) speeds.push((a[2] - b[2]) / (duration / frames));
  }
  speeds.sort((a, b) => a - b);
  const natural = speeds[speeds.length >> 1];
  let lands = 0;
  for (let f = 0; f < frames; f++) if (path.L[f][2] > path.L[lands][2]) lands = f;
  Object.assign(clips[id], { stride: +(natural * duration).toFixed(3), lands: +(lands / frames).toFixed(3) });
}

// ---------------------------------------------------------------- write
mkdirSync(OUT, { recursive: true });
const bytes = writeGz(join(OUT, 'student.bin.gz'), encodePack(arrays, {
  source: 'Hoodie Character by Quaternius (CC0), https://poly.pizza/m/gKLBoRsyKe', parts: PARTS,
  bones: rest.map(b => ({ name: b.name, parent: b.parent, t: b.t.map(v => +v.toFixed(5)), r: b.r.map(v => +v.toFixed(6)) })),
  joints: joints.map(j => boneOf.get(j)), clips,
}));
await sharp(Buffer.from(printsSvg()), { density: 72 }).resize(PRINT_SIZE * 2, PRINT_SIZE).png({ compressionLevel: 9, palette: true, colours: 32 }).toFile(join(OUT, 'hoodie.png'));
console.log(`character: ${index.length / 3} triangles, ${n} vertices (${corners.length} before), ${order.length} bones, ${(bytes / 1e3).toFixed(0)} kB gzipped`);
console.log('clips', clips, 'height', Math.max(...verts.map(v => v.p.y)).toFixed(2));
