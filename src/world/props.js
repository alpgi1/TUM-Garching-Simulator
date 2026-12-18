// props.js: street furniture, hedges, low walls and building entrances (placed at bake time, tools/bake/props.mjs).
//
// The furniture follows what stands on the campus (street photos on Panoramax, 2021, and OSM tags):
//   lamp        a slim grey column light, 4.2 m, with an opal head; no arm
//   bench       timber slats on a concrete beam, no backrest (OSM: 176 of 256 benches have none, 171 are of wood)
//   benchBack   timber slats on two anthracite steel frames, with a backrest (backrest=yes)
//   benchBlock  a bare concrete beam (material=concrete or stone)
//   bin         a galvanised bin on a flat post, the liner folded over its rim
//   bike        a galvanised Sheffield stand of 48 mm tube
//   picnic      a timber table with its benches on crossed legs
//   block       a concrete block
// Every kind is modelled here, in two levels of detail: bevelled edges, slats with gaps and swept tubes near the camera,
// a few boxes and cylinders further away. Parts carry a finish (timber, concrete, galvanised steel, powder coat ...)
// that one node material turns into colour, texture and gloss; timber and concrete use the facade textures.
//
// Instances are not InstancedMesh: each kind and level is a mesh with instanced geometry, (x, y, z, angle) per
// instance, refilled with what is in view when the camera moves (the way the trees do it, so motion vectors stay
// right). Hedges are one merged mesh whose surface is pushed in and out by noise, so they read as clipped foliage.
import { night } from '../look/evening.js';
import * as THREE from 'three/webgpu';
import {
  Fn, If, attribute, vec2, vec3, vec4, float, int, mix, smoothstep, clamp, abs, select, max, normalize, texture, hash, property, sin, cos, dot, sqrt,
  dFdx, dFdy, positionLocal, positionPrevious, positionGeometry, positionWorld, normalLocal, normalView, normalWorld, normalWorldGeometry, cameraViewMatrix,
} from 'three/tsl';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { tnoise, tnoise4 } from '../look/noise.js';
import { splitByGrid } from './split.js';
import { skyUniforms } from '../look/sky.js';

const KINDS = ['lamp', 'bench', 'bin', 'bike', 'picnic', 'block', 'benchBack', 'benchBlock'];
export { KINDS as propKinds };
const LOD_NEAR = 38;                              // metres: full detail inside, the simple shapes outside

// ---------------------------------------------------------------- finishes

// colour (sRGB), roughness, metalness, shading (0 plain, 1 timber, 2 concrete, 3 bare metal, 4 powder coat, 5 bin liner),
// how much of the texture shows, and how many metres one repeat of the texture covers
const FINISH = {
  timber: ['#948d82', 0.8, 0, 1, 1, 0.85],         // hardwood weathered to silver grey (a share of the benches browner)
  concrete: ['#bab6ad', 0.88, 0, 2, 0.5, 2.2],
  galv: ['#a9aeb1', 0.42, 0.85, 3],                // hot-dip galvanised: spangled, half matt
  grey: ['#707479', 0.48, 0.3, 4],                 // DB 703, the iron-mica grey of lamp posts
  anthracite: ['#34383c', 0.52, 0.2, 4],
  opal: ['#efede7', 0.3, 0, 0],                    // the lamp's diffuser
  liner: ['#2c5fa3', 0.5, 0, 5],
  hollow: ['#0b0c0c', 0.95, 0, 0],
  glass: ['#16222a', 0.06, 0.3, 0],
  frame: ['#3a4045', 0.45, 0.5, 4],
  sill: ['#7d7f80', 0.4, 0.6, 3],
  canopy: ['#c9c6be', 0.8, 0, 2, 0.25, 2.2],
  soffit: ['#f4f1e6', 0.4, 0, 0],
};

// ---------------------------------------------------------------- modelling helpers

const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
const AXIS = { x: 0, y: 1, z: 2 };
let partSeed = 0;

/**
 * A part: geometry painted with a finish and moved into place. Texture coordinates are metres in the part's own frame,
 * projected from the side each triangle faces, with u along `grain` (the way timber grain and brushing run).
 */
function part(geo, finish, matrix, grain = 'x') {
  if (geo.index) geo = geo.toNonIndexed();
  for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
  const [hex, rough, metal, shade = 0, keep = 0, tile = 1] = FINISH[finish];
  const p = geo.attributes.position.array, n = p.length / 3, c = new THREE.Color(hex), g = AXIS[grain];
  const col = new Float32Array(n * 3), am = new Float32Array(n * 4), uv = new Float32Array(n * 2);
  // a different stretch of texture on every part; concrete keeps to a band of its texture without formwork joints
  const off = [(partSeed * 0.618) % 1, shade === 2 ? 0.72 : (partSeed * 0.382) % 1];
  partSeed++;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), e = new THREE.Vector3();
  for (let t = 0; t < n; t += 3) {
    a.fromArray(p, t * 3 + 3).sub(e.fromArray(p, t * 3)); b.fromArray(p, t * 3 + 6).sub(e); a.cross(b);
    const ax = [Math.abs(a.x), Math.abs(a.y), Math.abs(a.z)], face = ax[0] > ax[1] && ax[0] > ax[2] ? 0 : ax[1] > ax[2] ? 1 : 2;
    const rest = [0, 1, 2].filter(k => k !== face), u = rest.includes(g) ? g : rest[0], v = rest.find(k => k !== u);
    // the timber layer's grain runs along its v (tools/textures.mjs turns it), so timber puts the grain axis there
    for (let k = t; k < t + 3; k++) {
      const a = p[k * 3 + u] / tile + off[0], b = p[k * 3 + v] / tile + off[1];
      uv.set(shade === 1 ? [b, a] : [a, b], k * 2);
    }
  }
  for (let i = 0; i < n; i++) { col.set([c.r, c.g, c.b], i * 3); am.set([rough, metal, shade, keep], i * 4); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aM', new THREE.BufferAttribute(am, 4));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (matrix) geo.applyMatrix4(matrix);
  return geo;
}

/**
 * A box whose twelve edges are bevelled by r: flat faces, a chamfer along each edge and a triangle at each corner
 * (44 triangles). The chamfers take the normals of the faces they join, so they shade like rounded edges.
 */
function bevelBox(w, h, d, r) {
  const H = [w / 2, h / 2, d / 2];
  r = Math.min(r, H[0] * 0.45, H[1] * 0.45, H[2] * 0.45);
  const pos = [], nor = [];
  const P = (s, a) => [0, 1, 2].map(k => s[k] * (k === a ? H[k] : H[k] - r));
  const N = (s, a) => [0, 1, 2].map(k => (k === a ? s[k] : 0));
  const tri = (pts, ns) => {
    const [p0, p1, p2] = pts.map(q => new THREE.Vector3(...q)), out = ns.reduce((acc, q) => acc.add(new THREE.Vector3(...q)), new THREE.Vector3());
    const flip = p1.clone().sub(p0).cross(p2.clone().sub(p0)).dot(out) < 0, order = flip ? [0, 2, 1] : [0, 1, 2];
    for (const i of order) { pos.push(...pts[i]); nor.push(...ns[i]); }
  };
  const quad = (pts, ns) => { tri([pts[0], pts[1], pts[2]], [ns[0], ns[1], ns[2]]); tri([pts[0], pts[2], pts[3]], [ns[0], ns[2], ns[3]]); };
  const S = (a, sa, b, sb, c, sc) => { const s = [0, 0, 0]; s[a] = sa; s[b] = sb; s[c] = sc; return s; };
  for (let a = 0; a < 3; a++) {
    const b = (a + 1) % 3, c = (a + 2) % 3;
    for (const sa of [-1, 1]) {
      const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sb, sc]) => S(a, sa, b, sb, c, sc));
      quad(cs.map(s => P(s, a)), cs.map(s => N(s, a)));                       // the face
      for (const sb of [-1, 1]) {                                              // the chamfer between faces a and b
        const s0 = S(a, sa, b, sb, c, -1), s1 = S(a, sa, b, sb, c, 1);
        quad([P(s0, a), P(s1, a), P(s1, b), P(s0, b)], [N(s0, a), N(s1, a), N(s1, b), N(s0, b)]);
      }
    }
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const s = [sx, sy, sz];
    tri([P(s, 0), P(s, 1), P(s, 2)], [N(s, 0), N(s, 1), N(s, 2)]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (r0, r1, h, s = 12, open = false) => new THREE.CylinderGeometry(r1, r0, h, s, 1, open);
/** A turned part from a profile of [radius, height] points, bottom to top. */
const lathe = (profile, s) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), s);

/** A polyline in the x-y plane with each inner corner rounded by a bend of radius R in `seg` steps. */
function bent(corners, R, seg) {
  const out = [corners[0]];
  for (let i = 1; i + 1 < corners.length; i++) {
    const [a, b, c] = [corners[i - 1], corners[i], corners[i + 1]];
    const d0 = Math.hypot(b[0] - a[0], b[1] - a[1]), d1 = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const s = [b[0] - (b[0] - a[0]) * R / d0, b[1] - (b[1] - a[1]) * R / d0], e = [b[0] + (c[0] - b[0]) * R / d1, b[1] + (c[1] - b[1]) * R / d1];
    for (let k = 0; k <= seg; k++) {
      const t = k / seg, u = 1 - t;
      out.push([u * u * s[0] + 2 * u * t * b[0] + t * t * e[0], u * u * s[1] + 2 * u * t * b[1] + t * t * e[1]]);
    }
  }
  out.push(corners[corners.length - 1]);
  return out;
}

/** A round tube of radius r swept along a path in the x-y plane, open at both ends. */
function tube(path, r, radial) {
  const pos = [], nor = [], idx = [];
  path.forEach((p, i) => {
    const q0 = path[Math.max(0, i - 1)], q1 = path[Math.min(path.length - 1, i + 1)];
    const tl = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]), tx = (q1[0] - q0[0]) / tl, ty = (q1[1] - q0[1]) / tl;
    for (let k = 0; k < radial; k++) {
      const a = (k / radial) * Math.PI * 2, nx = -ty * Math.cos(a), ny = tx * Math.cos(a), nz = Math.sin(a);
      pos.push(p[0] + nx * r, p[1] + ny * r, nz * r); nor.push(nx, ny, nz);
    }
  });
  for (let i = 0; i + 1 < path.length; i++) for (let k = 0; k < radial; k++) {
    const a = i * radial + k, b = i * radial + (k + 1) % radial, c = a + radial, d = b + radial;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

/** Parts merged into one geometry, shared corners welded. */
const merged = parts => mergeVertices(mergeGeometries(parts), 1e-4);

// ---------------------------------------------------------------- the furniture, near [0] and far [1]

/** Column light: a 114 mm grey post, a dark joint, 0.5 m of opal diffuser and a domed cap; 4.23 m in all. */
function lamp(far) {
  const s = far ? 6 : 14;
  const parts = [
    part(cyl(0.057, 0.057, 3.7, s, true), 'grey', M(0, 1.8, 0), 'y'),
    part(cyl(0.062, 0.062, 0.5, s, true), 'opal', M(0, 3.9, 0), 'y'),
    part(lathe(far ? [[0.066, 4.14], [0.066, 4.2], [0, 4.215]] : [[0.066, 4.14], [0.066, 4.19], [0.052, 4.22], [0.0, 4.232]], s), 'grey', null, 'y'),
  ];
  if (!far) {
    parts.push(part(cyl(0.064, 0.064, 0.035, s, true), 'anthracite', M(0, 3.648, 0), 'y'));
    parts.push(part(lathe([[0.057, 3.6305], [0.064, 3.6305]], s), 'anthracite', null, 'y'));     // the joint's underside
    parts.push(part(lathe([[0.0, 4.14], [0.066, 4.14]], s), 'anthracite', null, 'y'));           // the cap's rim from below
    parts.push(part(bevelBox(0.075, 0.32, 0.012, 0.004), 'grey', M(0, 0.62, 0.054), 'y'));        // service door
  }
  return merged(parts);
}

/** The campus bench: a 2 m concrete beam with seven timber slats on top. */
function bench(far) {
  if (far) return merged([part(box(2, 0.38, 0.5), 'concrete', M(0, 0.19, 0)), part(box(1.84, 0.045, 0.49), 'timber', M(0, 0.4025, 0))]);
  const parts = [part(bevelBox(2, 0.38, 0.5, 0.014), 'concrete', M(0, 0.19, 0))];
  for (let i = 0; i < 7; i++) parts.push(part(bevelBox(1.84, 0.045, 0.058, 0.009), 'timber', M(0, 0.4025, (i - 3) * 0.074)));
  return merged(parts);
}

/** A park bench with a backrest: two anthracite flat-steel frames, five seat slats and three back slats. */
function benchBack(far) {
  const lean = -0.27, back = (y, z) => [z - (y - 0.45) * Math.tan(-lean), y];          // a point on the leaning back
  const parts = [];
  if (far) {
    parts.push(part(box(1.8, 0.035, 0.42), 'timber', M(0, 0.4475, 0)));
    parts.push(part(box(1.8, 0.33, 0.03), 'timber', M(0, 0.68, back(0.68, -0.23)[0], lean)));
    for (const x of [-0.74, 0.74]) parts.push(part(box(0.05, 0.43, 0.44), 'anthracite', M(x, 0.215, -0.01)));
    return merged(parts);
  }
  for (const x of [-0.74, 0.74]) {
    parts.push(part(bevelBox(0.05, 0.43, 0.06, 0.008), 'anthracite', M(x, 0.215, 0.17), 'y'));                 // front leg
    parts.push(part(bevelBox(0.05, 0.43, 0.06, 0.008), 'anthracite', M(x, 0.215, -0.19), 'y'));                // rear leg
    parts.push(part(bevelBox(0.05, 0.05, 0.46, 0.008), 'anthracite', M(x, 0.405, -0.01), 'z'));                // seat bearer
    const [z0] = back(0.43, -0.21), [z1] = back(0.88, -0.21);
    parts.push(part(bevelBox(0.05, 0.47, 0.045, 0.008), 'anthracite', M(x, 0.655, (z0 + z1) / 2, lean), 'y'));  // back post
    parts.push(part(bevelBox(0.07, 0.012, 0.1, 0.003), 'anthracite', M(x, 0.006, 0.17)));                      // feet
    parts.push(part(bevelBox(0.07, 0.012, 0.1, 0.003), 'anthracite', M(x, 0.006, -0.19)));
  }
  for (let i = 0; i < 5; i++) parts.push(part(bevelBox(1.8, 0.035, 0.072, 0.008), 'timber', M(0, 0.4475, 0.18 - i * 0.084)));
  for (let i = 0; i < 3; i++) {
    const y = 0.56 + i * 0.12, [z] = back(y, -0.175);
    parts.push(part(bevelBox(1.8, 0.095, 0.028, 0.008), 'timber', M(0, y, z, lean)));
  }
  return merged(parts);
}

/** A bench of bare concrete: a beam 2 m long, 0.45 m high. */
function benchBlock(far) {
  return merged([part(far ? box(2, 0.45, 0.5) : bevelBox(2, 0.45, 0.5, 0.016), 'concrete', M(0, 0.225, 0))]);
}

/** A 50-litre galvanised bin hung on a flat post at its back, the blue liner folded over the rim. */
function bin(far) {
  const s = far ? 8 : 18;
  if (far) {
    return merged([
      part(cyl(0.165, 0.165, 0.6, s), 'galv', M(0, 0.6, 0), 'y'),
      part(box(0.06, 1, 0.04), 'galv', M(0, 0.5, -0.19), 'y'),
    ]);
  }
  return merged([
    part(lathe([[0, 0.3], [0.148, 0.3], [0.165, 0.318], [0.165, 0.865]], s), 'galv', null, 'y'),
    part(lathe([[0.165, 0.855], [0.171, 0.866], [0.172, 0.905], [0.165, 0.918], [0.155, 0.912], [0.153, 0.88]], s), 'liner', null, 'y'),
    part(lathe([[0.153, 0.88], [0.153, 0.83], [0, 0.83]], s), 'hollow', null, 'y'),
    part(bevelBox(0.06, 1.0, 0.04, 0.006), 'galv', M(0, 0.5, -0.19), 'y'),
    part(bevelBox(0.09, 0.05, 0.03, 0.005), 'galv', M(0, 0.8, -0.16)),
    part(bevelBox(0.09, 0.05, 0.03, 0.005), 'galv', M(0, 0.42, -0.16)),
  ]);
}

/** A Sheffield stand: galvanised 48 mm tube, 0.75 m between the legs, 0.8 m high, set into the ground. */
function bike(far) {
  const path = bent([[-0.375, -0.05], [-0.375, 0.776], [0.375, 0.776], [0.375, -0.05]], 0.17, far ? 2 : 6);
  return merged([part(tube(path, 0.024, far ? 4 : 10), 'galv', null, 'x')]);
}

/** A timber picnic table: five planks on top, two benches of two planks, crossed legs at each end. */
function picnic(far) {
  const parts = [];
  if (far) {
    parts.push(part(box(1.8, 0.04, 0.7), 'timber', M(0, 0.75, 0)));
    for (const z of [-0.6, 0.6]) parts.push(part(box(1.8, 0.04, 0.27), 'timber', M(0, 0.45, z)));
    for (const x of [-0.68, 0.68]) parts.push(part(box(0.05, 0.72, 0.5), 'timber', M(x, 0.36, 0), 'y'));
    return merged(parts);
  }
  for (let i = 0; i < 5; i++) parts.push(part(bevelBox(1.8, 0.04, 0.13, 0.008), 'timber', M(0, 0.75, (i - 2) * 0.142)));
  for (const z of [-0.6, 0.6]) for (const k of [-1, 1]) parts.push(part(bevelBox(1.8, 0.04, 0.125, 0.008), 'timber', M(0, 0.45, z + k * 0.068)));
  for (const x of [-0.68, 0.68]) {
    parts.push(part(bevelBox(0.05, 0.065, 0.66, 0.008), 'timber', M(x, 0.7, 0), 'z'));         // under the top
    parts.push(part(bevelBox(0.05, 0.08, 1.48, 0.008), 'timber', M(x, 0.39, 0), 'z'));         // under the benches
    for (const s of [-1, 1]) parts.push(part(bevelBox(0.04, 0.9, 0.095, 0.008), 'timber', M(x + s * 0.012, 0.375, s * 0.2, -s * 0.6), 'y'));
  }
  return merged(parts);
}

function block(far) { return merged([part(far ? box(0.4, 0.5, 0.4) : bevelBox(0.4, 0.5, 0.4, 0.02), 'concrete', M(0, 0.25, 0))]); }

const BUILDERS = { lamp, bench, bin, bike, picnic, block, benchBack, benchBlock };

/** A glazed door one metre wide and one metre high (scaled per entrance), its outside towards +z. */
function doorGeometry() {
  const f = 0.07;
  return merged([
    part(box(1, 1, 0.03), 'glass', M(0, 0.5, 0)),
    part(box(f, 1, 0.1), 'frame', M(-0.5 + f / 2, 0.5, 0.02)),
    part(box(f, 1, 0.1), 'frame', M(0.5 - f / 2, 0.5, 0.02)),
    part(box(f * 0.6, 1, 0.08), 'frame', M(0, 0.5, 0.02)),
    part(box(1, f * 0.6, 0.1), 'frame', M(0, 1 - f * 0.3, 0.02)),
    part(box(1, 0.02, 0.16), 'sill', M(0, 0.01, 0.05)),
  ]);
}

/** An entrance canopy one metre wide (scaled per entrance), reaching 1.6 m out towards +z. */
function canopyGeometry() {
  return merged([part(bevelBox(1, 0.22, 1.6, 0.02), 'canopy', M(0, 0, 0.8)), part(box(0.96, 0.01, 1.5), 'soffit', M(0, -0.115, 0.8))]);
}

// ---------------------------------------------------------------- material

const iP = attribute('iP', 'vec4');               // per instance: x, y, z, angle about +y

/**
 * The furniture's material. `placed`: the meshes are placed by the iP attribute (furniture); otherwise by an
 * InstancedMesh's matrices (doors and canopies), which have no per-instance variation and no dirt at the foot.
 */
function propMaterial(facade, placed) {
  const m = new THREE.MeshStandardNodeMaterial();
  if (placed) {
    m.setupPosition = function (builder) {
      const c = cos(iP.w), s = sin(iP.w);
      const turn = v => vec3(v.x.mul(c).add(v.z.mul(s)), v.y, v.z.mul(c).sub(v.x.mul(s)));
      if (builder.needsPreviousData()) positionPrevious.assign(turn(positionPrevious).add(iP.xyz));
      normalLocal.assign(turn(normalLocal));
      positionLocal.assign(turn(positionLocal).add(iP.xyz));
      return positionLocal;
    };
  }
  const col = attribute('color', 'vec3'), am = attribute('aM', 'vec4'), uv = attribute('uv', 'vec2'), shade = am.z;
  if (night && placed) {
    const diffuser = positionGeometry.y.greaterThan(3.648).and(positionGeometry.y.lessThan(4.152)).and(shade.lessThan(.5));
    m.emissiveNode = select(diffuser, vec3(7.7, 5.2, 2.98).mul(night), vec3(0));
  }
  const isWood = shade.greaterThan(0.5).and(shade.lessThan(1.5)), isConcrete = shade.greaterThan(1.5).and(shade.lessThan(2.5));
  const TIMBER = facade.index('timber'), CONCRETE = facade.index('concrete');
  if (TIMBER < 0 || CONCRETE < 0) throw new Error('props: the facade set needs timber and concrete');
  const meanOf = i => vec3(...facade.meta.layers[i].mean);
  const layer = int(select(isWood, float(TIMBER), float(CONCRETE)));
  const seed = placed ? hash(iP.x.mul(0.37).add(iP.z.mul(1.13))) : float(0.5);
  const N = normalize(normalWorldGeometry);

  const outRough = property('float', 'propRough'), outMetal = property('float', 'propMetal');
  m.colorNode = Fn(() => {
    const base = col.toVar(), rough = am.x.toVar(), metal = am.y.toVar();
    const P = positionGeometry;
    If(isWood.or(isConcrete), () => {
      const t = texture(facade.color, uv).depth(layer).rgb, ratio = clamp(t.div(select(isWood, meanOf(TIMBER), meanOf(CONCRETE))), 0, 2.6);
      base.mulAssign(mix(vec3(1), ratio, am.w));
      // timber: most benches have weathered to silver grey, some are newer and browner; the grain's dark lines are rougher
      If(isWood, () => {
        base.assign(mix(base, base.mul(vec3(1.32, 1.05, 0.74)), smoothstep(0.6, 0.95, seed)));
        base.mulAssign(seed.sub(0.5).mul(0.16).add(1));
        rough.assign(mix(0.92, 0.7, clamp(ratio.g.sub(0.6), 0, 1)));
      });
    });
    If(shade.greaterThan(2.5).and(shade.lessThan(3.5)), () => {           // galvanised: dull and bright spangles, patchy gloss
      const q = vec2(P.x.add(P.z.mul(0.7)), P.y.add(P.z.mul(0.3)));
      const sp = tnoise4(q.mul(23), 3), patch = tnoise(q.mul(2.1), 1);
      base.mulAssign(sp.x.mul(0.16).add(0.92).mul(patch.mul(0.18).add(0.91)));
      rough.assign(rough.mul(sp.y.mul(0.5).add(0.75)).mul(patch.mul(0.4).add(0.8)));
    });
    If(shade.greaterThan(3.5).and(shade.lessThan(4.5)), () => {           // powder coat: a faint orange peel in the gloss
      rough.assign(rough.add(tnoise(vec2(P.x.add(P.z), P.y).mul(40), 2).sub(0.5).mul(0.12)));
    });
    If(shade.greaterThan(4.5), () => {                                     // bin liners: blue, or a clear grey bag
      base.assign(select(seed.greaterThan(0.7), vec3(0.22, 0.24, 0.25), base));
    });
    if (placed) {
      // grime at the foot (splash from the ground) and a slow wash of weathering over each piece
      const foot = smoothstep(0.0, 0.28, P.y);
      base.mulAssign(mix(vec3(0.62, 0.6, 0.56), vec3(1), foot));
      rough.assign(mix(float(0.95), rough, foot));
      const w = tnoise(positionWorld.xz.mul(0.9).add(vec2(P.y.mul(0.6), P.y.mul(-1.3))), 2);
      base.mulAssign(w.sub(0.5).mul(0.14).add(1));
    }
    outRough.assign(clamp(rough, 0.04, 1)); outMetal.assign(metal);
    return base;
  })();
  m.roughnessNode = outRough;
  m.metalnessNode = outMetal;
  // timber grain and concrete pores from the textures' normal maps, in a frame found from the screen derivatives
  m.normalNode = Fn(() => {
    const n = N.toVar();
    If(isWood.or(isConcrete), () => {
      const p1 = dFdx(positionWorld), p2 = dFdy(positionWorld), q1 = dFdx(uv), q2 = dFdy(uv);
      const sg = select(q1.x.mul(q2.y).sub(q2.x.mul(q1.y)).greaterThanEqual(0), 1, -1);
      const T = p1.mul(q2.y).sub(p2.mul(q1.y)).mul(sg), B = p2.mul(q1.x).sub(p1.mul(q2.x)).mul(sg);
      const ok = dot(T, T).greaterThan(1e-18).and(dot(B, B).greaterThan(1e-18));
      const nxy = texture(facade.normal, uv).depth(layer).rg.mul(2).sub(1);           // two channels (texarray.js)
      const nT = vec3(nxy.mul(select(isWood, 1.8, 1.2)), sqrt(max(float(1).sub(dot(nxy, nxy)), 0.04)));
      const bent = normalize(normalize(T).mul(nT.x).add(normalize(B).mul(nT.y)).add(N.mul(max(nT.z, 0.2))));
      n.assign(select(ok, bent, N));
    });
    return normalize(cameraViewMatrix.mul(vec4(n, 0)).xyz);
  })();
  return m;
}

// ---------------------------------------------------------------- hedges and walls

function hedgeGeometry(lines, kindWanted) {
  const geos = [];
  for (let i = 0; i < lines.length; i += 8) {
    const [x0, z0, x1, z1, y0, y1, kind, h] = lines.subarray(i, i + 8);
    if (kind !== kindWanted) continue;
    const L = Math.hypot(x1 - x0, z1 - z0), W = kind === 0 ? 0.85 : 0.3;
    const g = new THREE.BoxGeometry(L + (kind === 0 ? 0.4 : 0.02), h + 0.15, W, Math.max(1, Math.round(L / 0.35)), kind === 0 ? 4 : 1, kind === 0 ? 3 : 1);
    // out: from the hedge's own axis to each vertex, the same for every copy of a shared corner, so pushing along it
    // never opens the box's seams
    const ang = Math.atan2(-(z1 - z0), x1 - x0), yAxis = new THREE.Vector3(0, 1, 0);
    const p = g.attributes.position, out = new Float32Array(p.count * 3), foot = new Float32Array(p.count).fill(Math.min(y0, y1));
    if (kind === 0) {
      // clipped hedges are rounded over the top and a little narrower there
      const H = h + 0.15;
      for (let k = 0; k < p.count; k++) {
        const y = p.getY(k) + H / 2, t = Math.max(0, Math.min(1, (y - H * 0.6) / (H * 0.4))), zz = p.getZ(k) / (W / 2);
        p.setZ(k, p.getZ(k) * (1 - 0.22 * t * t));
        p.setY(k, p.getY(k) - 0.16 * zz * zz * (y > H - 0.01 ? 1 : t * t));
      }
    }
    for (let k = 0; k < p.count; k++) {
      const v = new THREE.Vector3(0, p.getY(k) + (h + 0.15) / 2 - h * 0.55, p.getZ(k)).normalize().applyAxisAngle(yAxis, ang);
      out.set([v.x, v.y, v.z], k * 3);
    }
    g.setAttribute('aOut', new THREE.BufferAttribute(out, 3));
    g.setAttribute('aFoot', new THREE.BufferAttribute(foot, 1));
    const place = M((x0 + x1) / 2, Math.min(y0, y1) + (h + 0.15) / 2 - 0.15, (z0 + z1) / 2, 0, ang, 0);
    if (kind === 1) { geos.push(part(g, 'concrete', place)); continue; }     // walls: textured concrete
    g.applyMatrix4(place);
    g.deleteAttribute('uv');
    geos.push(g);
  }
  return geos.length ? mergeGeometries(geos) : null;
}

function hedgeMaterial() {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.9 });
  const out = normalize(attribute('aOut', 'vec3'));
  // clipped foliage: a lumpy surface from two scales of noise, pushed along the hedge's outward direction
  const pw = positionLocal;          // the merged hedge mesh sits at the origin, so local is world
  const lumpAt = q => tnoise(q.xz.mul(1.3).add(q.y.mul(1.1)), 0).sub(0.5).mul(0.34).add(tnoise(q.xz.mul(3.7).add(q.y.mul(2.9)), 1).sub(0.5).mul(0.12));
  m.positionNode = positionLocal.add(out.mul(lumpAt(pw)));
  // leaves and the gaps between them, projected from the side the surface faces (no stretching on any face)
  const P = positionWorld, an = abs(normalWorld), w = an.div(an.x.add(an.y).add(an.z));
  const tri = (s, seed) => tnoise4(P.zy.mul(s), seed).mul(w.x).add(tnoise4(P.xy.mul(s), seed).mul(w.z)).add(tnoise4(P.xz.mul(s), seed).mul(w.y));
  const leaf = tri(16, 2), clump = tri(2.4, 5);
  const gaps = smoothstep(0.22, 0.5, leaf.x);
  const base = mix(vec3(0.035, 0.07, 0.022), vec3(0.12, 0.19, 0.06), clump.x).mul(mix(0.85, 1.2, leaf.w));
  // darker in the hollows of the lumps and at the foot
  const depth = clamp(lumpAt(P).mul(3).add(0.75), 0.5, 1.15);
  const foot = smoothstep(0.0, 0.6, P.y.sub(attribute('aFoot', 'float')));
  m.colorNode = base.mul(mix(0.3, 1, gaps)).mul(depth).mul(mix(0.5, 1, foot));
  m.normalNode = normalize(normalView.add(vec3(leaf.y.sub(0.5), leaf.z.sub(0.5), 0).mul(1.3)));
  return m;
}

// ---------------------------------------------------------------- building

const _frustum = new THREE.Frustum(), _pv = new THREE.Matrix4(), _s = new THREE.Sphere(), _v = new THREE.Vector3();
// how far each kind reaches up and out from its origin, for culling (the lamp's shadow is the long one)
const SIZE = { lamp: [4.3, 0.2], bench: [0.45, 1.05], bin: [1, 0.25], bike: [0.8, 0.4], picnic: [0.8, 1], block: [0.5, 0.3], benchBack: [0.9, 0.95], benchBlock: [0.45, 1.05] };

/**
 * @param {object} pack    the props pack ({ meta, arrays: { points, lines, entrances } })
 * @param {object} facade  the facade texture set (timber and concrete)
 * @returns {THREE.Group}  with update(camera), to be called before each frame is drawn
 */
export function createProps(pack, facade) {
  const group = new THREE.Group();
  group.name = 'props';
  const P = pack.arrays.points, n = pack.meta.points;
  const placedMat = propMaterial(facade, true), matrixMat = propMaterial(facade, false);
  const stats = { triangles: {} };

  // the furniture: per kind, its instances and a mesh for each level of detail
  const kinds = [];
  KINDS.forEach((kind, k) => {
    const idx = [];
    for (let i = 0; i < n; i++) if (P[i * 5 + 4] === k) idx.push(i);
    if (!idx.length) return;
    const lods = [false, true].map(far => {
      const base = BUILDERS[kind](far), buf = new THREE.InstancedBufferAttribute(new Float32Array(idx.length * 4), 4);
      const g = new THREE.InstancedBufferGeometry();
      for (const [name, a] of Object.entries(base.attributes)) g.setAttribute(name, a);
      g.setIndex(base.index);
      g.setAttribute('iP', buf);
      g.instanceCount = 0;
      g.boundingSphere = new THREE.Sphere();
      const mesh = new THREE.Mesh(g, placedMat);
      mesh.castShadow = !(far && kind === 'bike');
      mesh.receiveShadow = true;
      mesh.visible = false;
      mesh.name = `props-${kind}-${far ? 'far' : 'near'}`;
      group.add(mesh);
      return { mesh, buf, tris: base.index.count / 3 };
    });
    kinds.push({ kind, idx, lods, size: SIZE[kind] });
    stats[kind] = idx.length;
    stats.triangles[kind] = lods.map(l => l.tris);
  });

  const lastView = new Float32Array(16).fill(NaN);
  /** Fill each kind's levels with the pieces in view (or whose shadow is), near or far. Runs when the view changes. */
  group.update = camera => {
    camera.updateMatrixWorld();
    const e = camera.matrixWorld.elements;
    let same = true;
    for (let k = 0; k < 16; k++) if (!(Math.abs(e[k] - lastView[k]) <= 1e-4)) { same = false; break; }
    if (same) return;
    lastView.set(e);
    _pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _frustum.setFromProjectionMatrix(_pv, camera.coordinateSystem);
    const sd = skyUniforms.sunDir.value, horiz = Math.hypot(sd.x, sd.z) || 1e-6;
    const sx = -sd.x / horiz, sz = -sd.z / horiz, shadowK = Math.min(4, horiz / Math.max(sd.y, 0.05));
    const cp = camera.position, near2 = LOD_NEAR * LOD_NEAR;
    const box = [new THREE.Box3(), new THREE.Box3()];
    for (const K of kinds) {
      const [h, r] = K.size, counts = [0, 0], half = h * shadowK * 0.5;
      box[0].makeEmpty(); box[1].makeEmpty();
      for (const i of K.idx) {
        const x = P[i * 5], y = P[i * 5 + 1], z = P[i * 5 + 2];
        _s.center.set(x, y + h / 2, z); _s.radius = Math.max(h / 2, r) + 0.1;
        if (!_frustum.intersectsSphere(_s)) {
          _s.center.set(x + sx * half, y, z + sz * half); _s.radius = half + r + 0.1;
          if (!_frustum.intersectsSphere(_s)) continue;
        }
        const dx = x - cp.x, dz = z - cp.z, lod = dx * dx + dz * dz < near2 ? 0 : 1;
        K.lods[lod].buf.array.set(P.subarray(i * 5, i * 5 + 4), counts[lod]++ * 4);
        box[lod].expandByPoint(_v.set(x, y, z));
      }
      K.lods.forEach(({ mesh, buf }, lod) => {
        const cnt = counts[lod];
        mesh.geometry.instanceCount = cnt;
        mesh.visible = cnt > 0;
        if (!cnt) return;
        box[lod].max.y += h;
        box[lod].getBoundingSphere(mesh.geometry.boundingSphere).radius += r + 0.5;
        buf.clearUpdateRanges(); buf.addUpdateRange(0, cnt * 4); buf.needsUpdate = true;
      });
    }
  };

  // entrances: a door on every one, a canopy over the main ones
  const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4();
  const E = pack.arrays.entrances, ne = pack.meta.entrances;
  if (ne) {
    const doors = new THREE.InstancedMesh(doorGeometry(), matrixMat, ne);
    const mains = [];
    for (let i = 0; i < ne; i++) {
      const [x, y, z, a, main, w] = E.subarray(i * 6, i * 6 + 6);
      q.setFromAxisAngle(up, a);
      const nx = Math.sin(a), nz = Math.cos(a);
      m4.compose(new THREE.Vector3(x + nx * 0.07, y, z + nz * 0.07), q, new THREE.Vector3(w, main ? 2.6 : 2.3, 1));
      doors.setMatrixAt(i, m4);
      if (main) mains.push([x, y, z, a, w]);
    }
    doors.instanceMatrix.needsUpdate = true;
    doors.computeBoundingSphere();
    doors.receiveShadow = true;
    doors.name = 'props-doors';
    group.add(doors);
    if (mains.length) {
      const canopies = new THREE.InstancedMesh(canopyGeometry(), matrixMat, mains.length);
      mains.forEach(([x, y, z, a, w], j) => {
        q.setFromAxisAngle(up, a);
        m4.compose(new THREE.Vector3(x, y + 3.2, z), q, new THREE.Vector3(w + 1.8, 1, 1));
        canopies.setMatrixAt(j, m4);
      });
      canopies.instanceMatrix.needsUpdate = true;
      canopies.computeBoundingSphere();
      canopies.castShadow = canopies.receiveShadow = true;
      canopies.name = 'props-canopies';
      group.add(canopies);
    }
    stats.doors = ne; stats.canopies = mains.length;
  }

  // hedges and low walls
  const L = pack.arrays.lines;
  // The hedges (207 000 triangles over the whole campus) go in tiles of 64 m, so a view or a shadow cascade draws the
  // hedges near it and not all of them. The walls are 17 000 triangles in all and stay one mesh: a tile would cost
  // more in draw calls than it saves.
  const hedge = hedgeGeometry(L, 0);
  if (hedge) {
    const material = hedgeMaterial();
    for (const part of splitByGrid(hedge, 64)) {
      const mesh = new THREE.Mesh(part, material);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.name = 'props-hedges';
      group.add(mesh);
    }
  }
  const wall = hedgeGeometry(L, 1);
  if (wall) {
    const mesh = new THREE.Mesh(mergeVertices(wall, 1e-4), matrixMat);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.name = 'props-walls';
    group.add(mesh);
  }
  group.userData.stats = stats;
  return group;
}
