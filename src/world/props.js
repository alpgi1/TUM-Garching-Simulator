// props.js: street furniture, hedges, low walls and building entrances (placed at bake time, tools/bake/props.mjs).
//
// Every piece of furniture is modelled here from a few primitives (no downloaded models): a modern LED street lamp,
// a bench with concrete legs and timber slats, a bin, a Sheffield bicycle stand, a picnic table, a glazed door and an
// entrance canopy. Each kind is one instanced mesh; parts carry their colour, roughness and metalness per vertex, so a
// kind is one draw call. Hedges are one merged mesh whose surface is pushed in and out by noise, so they read as
// clipped foliage rather than green boxes.
import * as THREE from 'three/webgpu';
import { attribute, vec3, float, mix, smoothstep, positionLocal, positionWorld, normalize, normalView, normalWorld, clamp, abs } from 'three/tsl';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { tnoise, tnoise4 } from '../look/noise.js';

const KINDS = ['lamp', 'bench', 'bin', 'bike', 'picnic', 'block'];

// ---------------------------------------------------------------- modelling helpers

const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));

/** A part: geometry moved into place, painted with one colour, roughness and metalness. */
function part(geo, hex, rough, metal, matrix) {
  if (geo.index) geo = geo.toNonIndexed();       // rounded boxes come without an index; merging needs all alike
  if (matrix) geo.applyMatrix4(matrix);
  const n = geo.attributes.position.count, c = new THREE.Color(hex);
  const col = new Float32Array(n * 3), rm = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { col.set([c.r, c.g, c.b], i * 3); rm.set([rough, metal], i * 2); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aRM', new THREE.BufferAttribute(rm, 2));
  for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'color', 'aRM'].includes(k)) geo.deleteAttribute(k);
  return geo;
}
// a box; with a radius, its edges rounded once (a bevel that catches the light, 108 triangles instead of 12)
const box = (w, h, d, r = 0) => r > 0 ? new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d);
const cyl = (r0, r1, h, s = 10) => new THREE.CylinderGeometry(r1, r0, h, s);

/** Parts merged into one geometry, shared corners welded (an indexed mesh: about a third of the vertices to shade). */
const merged = parts => mergeVertices(mergeGeometries(parts), 1e-4);

const METAL_DARK = '#34383b', GALV = '#a7abae', WOOD = '#8b6a47', CONCRETE = '#a19e96';

function lampGeometry() {
  return merged([
    part(cyl(0.13, 0.11, 0.5), METAL_DARK, 0.5, 0.5, M(0, 0.25, 0)),
    part(cyl(0.065, 0.045, 4.6), METAL_DARK, 0.45, 0.6, M(0, 2.8, 0)),
    part(box(0.07, 0.07, 0.95), METAL_DARK, 0.45, 0.6, M(0, 5.05, 0.42)),
    part(box(0.28, 0.09, 0.64, 0.03), '#2c2f32', 0.4, 0.6, M(0, 5.03, 1.0)),
    part(new THREE.BoxGeometry(0.21, 0.012, 0.52), '#efece2', 0.25, 0, M(0, 4.98, 1.0)),
  ]);
}

function benchGeometry() {
  const parts = [];
  for (const x of [-0.72, 0.72]) {
    parts.push(part(box(0.11, 0.42, 0.52, 0.015), CONCRETE, 0.85, 0, M(x, 0.21, 0)));
    parts.push(part(box(0.05, 0.5, 0.05), METAL_DARK, 0.45, 0.6, M(x, 0.66, -0.29, -0.16)));
  }
  for (let i = 0; i < 5; i++) parts.push(part(box(1.92, 0.035, 0.078), WOOD, 0.7, 0, M(0, 0.44, -0.2 + i * 0.1)));
  for (let i = 0; i < 3; i++) parts.push(part(box(1.92, 0.075, 0.03), WOOD, 0.7, 0, M(0, 0.6 + i * 0.12, -0.3 - i * 0.02, -0.16)));
  return merged(parts);
}

function binGeometry() {
  return merged([
    part(cyl(0.2, 0.22, 0.82, 14), '#3f4b45', 0.55, 0.35, M(0, 0.41, 0)),
    part(cyl(0.235, 0.235, 0.06, 14), '#2a302d', 0.5, 0.4, M(0, 0.84, 0)),
    part(new THREE.CircleGeometry(0.19, 14), '#101211', 0.9, 0, M(0, 0.871, 0, -Math.PI / 2)),
  ]);
}

function bikeStandGeometry() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.36, -0.05, 0), new THREE.Vector3(-0.36, 0.55, 0), new THREE.Vector3(-0.3, 0.72, 0),
    new THREE.Vector3(0, 0.78, 0), new THREE.Vector3(0.3, 0.72, 0), new THREE.Vector3(0.36, 0.55, 0), new THREE.Vector3(0.36, -0.05, 0),
  ], false, 'centripetal');
  return merged([part(new THREE.TubeGeometry(curve, 16, 0.026, 6), GALV, 0.35, 0.85)]);
}

function picnicGeometry() {
  const parts = [part(box(1.8, 0.05, 0.75), WOOD, 0.75, 0, M(0, 0.75, 0))];
  for (const z of [-0.58, 0.58]) parts.push(part(box(1.8, 0.04, 0.28), WOOD, 0.75, 0, M(0, 0.45, z)));
  for (const x of [-0.7, 0.7]) {
    for (const s of [-1, 1]) parts.push(part(box(0.06, 0.92, 0.09), WOOD, 0.75, 0, M(x, 0.4, s * 0.2, -s * 0.5)));
    parts.push(part(box(0.06, 0.06, 1.45), WOOD, 0.75, 0, M(x, 0.41, 0)));
  }
  return merged(parts);
}

function blockGeometry() { return merged([part(box(0.4, 0.5, 0.4, 0.03), CONCRETE, 0.85, 0, M(0, 0.25, 0))]); }

/** A glazed door one metre wide and one metre high (scaled per entrance), its outside towards +z. */
function doorGeometry() {
  const f = 0.07;
  return merged([
    part(new THREE.BoxGeometry(1, 1, 0.03), '#16222a', 0.06, 0.3, M(0, 0.5, 0)),
    part(new THREE.BoxGeometry(f, 1, 0.1), '#3a4045', 0.45, 0.5, M(-0.5 + f / 2, 0.5, 0.02)),
    part(new THREE.BoxGeometry(f, 1, 0.1), '#3a4045', 0.45, 0.5, M(0.5 - f / 2, 0.5, 0.02)),
    part(new THREE.BoxGeometry(f * 0.6, 1, 0.08), '#3a4045', 0.45, 0.5, M(0, 0.5, 0.02)),
    part(new THREE.BoxGeometry(1, f * 0.6, 0.1), '#3a4045', 0.45, 0.5, M(0, 1 - f * 0.3, 0.02)),
    part(new THREE.BoxGeometry(1, 0.02, 0.16), '#7d7f80', 0.4, 0.6, M(0, 0.01, 0.05)),
  ]);
}

/** An entrance canopy one metre wide (scaled per entrance), reaching 1.6 m out towards +z. */
function canopyGeometry() {
  return merged([
    part(box(1, 0.22, 1.6, 0.02), '#c9c6be', 0.8, 0, M(0, 0, 0.8)),
    part(new THREE.BoxGeometry(0.96, 0.01, 1.5), '#f4f1e6', 0.4, 0, M(0, -0.115, 0.8)),
  ]);
}

const BUILDERS = { lamp: lampGeometry, bench: benchGeometry, bin: binGeometry, bike: bikeStandGeometry, picnic: picnicGeometry, block: blockGeometry };

function propMaterial() {
  const m = new THREE.MeshStandardNodeMaterial({ vertexColors: true });
  const rm = attribute('aRM', 'vec2');
  m.roughnessNode = rm.x;
  m.metalnessNode = rm.y;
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
    g.applyMatrix4(M((x0 + x1) / 2, Math.min(y0, y1) + (h + 0.15) / 2 - 0.15, (z0 + z1) / 2, 0, ang, 0));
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

/**
 * @param {object} pack   the props pack ({ meta, arrays: { points, lines, entrances } })
 */
export function createProps(pack) {
  const group = new THREE.Group();
  group.name = 'props';
  const P = pack.arrays.points, n = pack.meta.points;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  const material = propMaterial();
  const stats = {};

  KINDS.forEach((kind, k) => {
    const idx = [];
    for (let i = 0; i < n; i++) if (P[i * 5 + 4] === k) idx.push(i);
    if (!idx.length) return;
    const mesh = new THREE.InstancedMesh(BUILDERS[kind](), material, idx.length);
    idx.forEach((i, j) => {
      q.setFromAxisAngle(up, P[i * 5 + 3]);
      m4.compose(new THREE.Vector3(P[i * 5], P[i * 5 + 1], P[i * 5 + 2]), q, one);
      mesh.setMatrixAt(j, m4);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.castShadow = kind !== 'bike';
    mesh.receiveShadow = true;
    mesh.name = `props-${kind}`;
    group.add(mesh);
    stats[kind] = idx.length;
  });

  // entrances: a door on every one, a canopy over the main ones
  const E = pack.arrays.entrances, ne = pack.meta.entrances;
  if (ne) {
    const doors = new THREE.InstancedMesh(doorGeometry(), material, ne);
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
      const canopies = new THREE.InstancedMesh(canopyGeometry(), material, mains.length);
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
  const hedge = hedgeGeometry(L, 0);
  if (hedge) {
    const mesh = new THREE.Mesh(hedge, hedgeMaterial());
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.name = 'props-hedges';
    group.add(mesh);
  }
  const wall = hedgeGeometry(L, 1);
  if (wall) {
    const mesh = new THREE.Mesh(wall, new THREE.MeshStandardNodeMaterial({ color: new THREE.Color('#b3aea4'), roughness: 0.85 }));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.name = 'props-walls';
    group.add(mesh);
  }
  group.userData.stats = stats;
  return group;
}
