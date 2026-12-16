// slides.js: the two Parabelrutschen as drawn (batch 6): closed tubes of polished steel from the platforms down to their
// mouths, open troughs on the floor after them, and the mats: the stack on the table, the one in the walker's hand and
// the one under the rider. The parts that stop the player are baked (tools/models/magistrale.mjs); the numbers are
// src/world/magistrale.js.
//
// The tube's material can open it round the rider for the camera behind (cut): fragments near the line from the camera
// to the rider are dropped, with a bright edge where the steel is cut, and the wall's inside shows round the hole. Inside the tube the wall
// is lit by the openings at both ends (a glow that fades a few metres in), and its ring seams every 1.25 m run past.
//
//   const slides = createSlides(); scene.add(slides.group);
//   slides.cut(cameraPos | null, riderPos)   slides.ride({ frame, i, s, show } | null)   slides.carry(avatar | null)
//   slides.setStack(n)
import * as THREE from 'three/webgpu';
import {
  Fn, If, Discard, attribute, uniform, vec3, float, positionWorld, frontFacing, fract, abs, smoothstep, step, exp, mix, max, clamp,
  dot, hash, fwidth, select, cameraPosition, normalWorldGeometry, normalize, reflect,
} from 'three/tsl';
import { slidePath, sampleAt, SLIDES, TUBE_R, WALL, MATS, NF } from './magistrale.js';
import { STYLE } from '../look/style.js';

const SEAM = 1.25;                                     // m between the tube's welded rings (photos)
const AROUND = 40;                                     // segments round the tube
const MAT = { w: 0.46, l: 0.82, t: 0.016 };            // a mat: wide, long, thick (m)
const MAT_COLOURS = ['#7b2b2e', '#2f4b78', '#5d5f62', '#7b2b2e', '#355c46', '#2f4b78', '#5d5f62', '#7b2b2e'];

/** Rings along a path: position, normal (outwards) and (s, angle) per vertex; `half`: the lower half only (a trough). */
function pipe(p, s0, s1, r, { half = false, step = 0.2 } = {}) {
  const q = {}, pos = [], nrm = [], sa = [], idx = [], n = half ? AROUND / 2 : AROUND;
  const ss = [];
  for (let s = s0; s < s1 - 1e-3; s += step) ss.push(s);
  ss.push(s1);
  const side = new THREE.Vector3(), up = new THREE.Vector3(), t = new THREE.Vector3();
  for (const s of ss) {
    sampleAt(p, s, q);
    t.set(q.tx, q.ty, q.tz); up.set(q.ux, q.uy, q.uz); side.crossVectors(t, up).normalize();
    const cx = q.x + q.ux * TUBE_R, cy = q.y + q.uy * TUBE_R, cz = q.z + q.uz * TUBE_R;
    for (let j = 0; j <= n; j++) {
      const a = half ? Math.PI + Math.PI * j / n : 2 * Math.PI * j / n, c = Math.cos(a), sn = Math.sin(a);
      const nx = side.x * c + up.x * sn, ny = side.y * c + up.y * sn, nz = side.z * c + up.z * sn;
      pos.push(cx + nx * r, cy + ny * r, cz + nz * r); nrm.push(nx, ny, nz); sa.push(s, a);
    }
  }
  const row = n + 1;
  for (let i = 0; i + 1 < ss.length; i++) for (let j = 0; j < n; j++) {
    const a = i * row + j, b = a + row;
    idx.push(a, b, b + 1, a, b + 1, a + 1);
  }
  return { pos, nrm, sa, idx };
}

/** Many pipes as one geometry. */
function merge(parts) {
  const pos = [], nrm = [], sa = [], idx = [];
  for (const p of parts) { const k = pos.length / 3; pos.push(...p.pos); nrm.push(...p.nrm); sa.push(...p.sa); idx.push(...p.idx.map(i => i + k)); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('aSlide', new THREE.Float32BufferAttribute(sa, 2));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

/** A flat ring (the tube's lip at its open ends) facing along the path's tangent at s, from r0 to r1. */
function lip(p, s, r0, r1) {
  const q = {}, pos = [], nrm = [], sa = [], idx = [];
  sampleAt(p, s, q);
  const t = new THREE.Vector3(q.tx, q.ty, q.tz), up = new THREE.Vector3(q.ux, q.uy, q.uz), side = new THREE.Vector3().crossVectors(t, up).normalize();
  const cx = q.x + q.ux * TUBE_R, cy = q.y + q.uy * TUBE_R, cz = q.z + q.uz * TUBE_R;
  for (let j = 0; j <= AROUND; j++) {
    const a = 2 * Math.PI * j / AROUND, c = Math.cos(a), sn = Math.sin(a);
    for (const r of [r0, r1]) { pos.push(cx + (side.x * c + up.x * sn) * r, cy + (side.y * c + up.y * sn) * r, cz + (side.z * c + up.z * sn) * r); nrm.push(t.x, t.y, t.z); sa.push(s, a); }
  }
  for (let j = 0; j < AROUND; j++) { const a = j * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  return { pos, nrm, sa, idx };
}

/** The steel: brushed, polished, ring seams; opened round the rider; lit from the openings inside. */
function steel(paths, u) {
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, metalness: 0.85, roughness: STYLE.autumn ? .245 : .32 });
  const sa = attribute('aSlide', 'vec2'), s = sa.x;
  const mouth = float(paths[0].mouth);
  m.colorNode = Fn(() => {
    // the cut: drop what lies near the line from the camera to the rider, up to the rider (beyond, the tube's floor
    // under them stays), in a cone that widens towards the rider; a bright edge where the steel is cut
    const a = u.cam, ab = u.rider.sub(a), t = dot(positionWorld.sub(a), ab).div(max(dot(ab, ab), 1e-4)), tc = clamp(t, 0, 1);
    const d = positionWorld.sub(a.add(ab.mul(tc))).length(), r = mix(float(0.3), float(0.62), tc);
    const near = u.cutOn.mul(float(1).sub(step(1, t)));
    If(near.greaterThan(0.5).and(d.lessThan(r)), () => { Discard(); });
    const rim = near.mul(float(1).sub(step(r.add(0.022), d)));
    // the seams: 16 mm dark rings, fading out where they get thinner than a pixel
    const dseam = abs(fract(s.div(SEAM).add(0.5)).sub(0.5)).mul(SEAM), fw = max(fwidth(s), 1e-4);
    const seam = float(1).sub(smoothstep(0.008, fw.add(0.008), dseam)).mul(smoothstep(0.25, 0.04, fw));
    const streak = hash(sa.y.mul(97.3).floor()).mul(0.06).add(0.97);
    const alloy = STYLE.autumn ? vec3(.34,.33,.31) : vec3(.64,.67,.70);
    const base = alloy.mul(streak).mul(float(1).sub(seam.mul(0.45)));
    return mix(base, vec3(0.93, 0.94, 0.95), rim);
  })();
  // the openings' light on the inside of the wall: the mouth's ahead, the entry's behind
  m.emissiveNode = Fn(() => {
    const inside = select(frontFacing, float(0), float(1));
    if (STYLE.autumn) {
      // Soft strips of reflected sky, gallery fascias and floor. Their angular
      // widths are deliberately broad for brushed steel. The tube stays dark
      // inside except where light spills in at the two ends.
      const R = reflect(normalize(positionWorld.sub(cameraPosition)), normalize(normalWorldGeometry));
      const cross = abs(R.z.mul(NF.c).sub(R.x.mul(NF.s)));
      const roof = smoothstep(.16,.71,R.y.sub(cross.mul(.42)));
      const wall = smoothstep(.12,.01,abs(R.y.sub(.18))).mul(cross);
      const floor = smoothstep(-.16,-.87,R.y);
      const streak = hash(sa.y.mul(311.4).floor()).mul(.04).add(.98);
      const light = roof.mul(.36).add(wall.mul(.106)).add(floor.mul(.034)).mul(streak);
      const spill = exp(mouth.sub(s).max(0).div(-1.6)).mul(.18).add(exp(s.div(-1.15)).mul(.09));
      return mix(vec3(.9,.95,1).mul(light), vec3(1,.97,.91).mul(spill),inside);
    }
    const glow = exp(mouth.sub(s).max(0).div(-2.2)).mul(0.55).add(exp(s.div(-1.4)).mul(0.25));
    return vec3(1.0, 0.97, 0.92).mul(glow.mul(inside));
  })();
  return m;
}

export function createSlides() {
  const group = new THREE.Group();
  group.name = 'slides';
  const paths = SLIDES.map((_, i) => slidePath(i, 0.05));
  const u = { cam: uniform(new THREE.Vector3()), rider: uniform(new THREE.Vector3()), cutOn: uniform(0) };
  const R = TUBE_R + WALL / 2;
  const parts = [];
  for (const p of paths) {
    parts.push(pipe(p, 0, p.mouth, R));
    parts.push(pipe(p, p.mouth, p.end, R, { half: true }));
    parts.push(lip(p, 0, TUBE_R - WALL, TUBE_R + WALL * 2));
    parts.push(lip(p, p.mouth, TUBE_R - WALL, TUBE_R + WALL * 2));
  }
  const tubes = new THREE.Mesh(merge(parts), steel(paths, u));
  tubes.name = 'slides_tubes';
  tubes.castShadow = tubes.receiveShadow = true;
  group.add(tubes);
  // the troughs' rolled edges: a bar along each top edge
  {
    const g = [], q = {};
    for (const p of paths) for (const side of [-1, 1]) {
      const pts = [];
      // Include the tip even when the length is not a multiple of 25 cm.
      const count = Math.ceil((p.end - p.mouth) / .25);
      for (let i=0; i<=count; i++) {
        sampleAt(p, p.mouth + (p.end - p.mouth) * i / count, q);
        const t = new THREE.Vector3(q.tx, q.ty, q.tz), up = new THREE.Vector3(q.ux, q.uy, q.uz), sd = new THREE.Vector3().crossVectors(t, up).normalize();
        pts.push(new THREE.Vector3(q.x + q.ux * TUBE_R, q.y + q.uy * TUBE_R, q.z + q.uz * TUBE_R).addScaledVector(sd, side * (R + 0.012)));
      }
      g.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, 0.02, 6, false));
    }
    const edges = new THREE.Mesh(mergeGeometries(g), new THREE.MeshStandardNodeMaterial({ color: '#a9afb4', metalness: 0.85, roughness: 0.3 }));
    edges.castShadow = edges.receiveShadow = true;
    group.add(edges);
  }

  // --- the mats: a stack on the table, one in the hand, one under the rider
  const matGeo = new THREE.BoxGeometry(MAT.l, MAT.t, MAT.w);
  const matMat = new THREE.MeshStandardNodeMaterial({ roughness: 0.95 });
  const stack = new THREE.InstancedMesh(matGeo, matMat, MAT_COLOURS.length);
  {
    const [x, z] = NF.w(...MATS.at), o = new THREE.Object3D(), c = new THREE.Color();
    MAT_COLOURS.forEach((col, i) => {
      o.position.set(x, MATS.top + MAT.t * (i + 0.5) + 0.002 * i, z);
      o.rotation.set(0, -(MATS.yaw + (i % 3 - 1) * 4) * Math.PI / 180, 0);
      o.updateMatrix();
      stack.setMatrixAt(i, o.matrix);
      stack.setColorAt(i, c.set(col));
    });
  }
  stack.castShadow = stack.receiveShadow = true;
  stack.name = 'slides_mats';
  group.add(stack);
  const one = () => {
    const o = new THREE.Mesh(matGeo, new THREE.MeshStandardNodeMaterial({ color: MAT_COLOURS[0], roughness: 0.95 }));
    o.castShadow = true; o.visible = false; o.matrixAutoUpdate = false;
    group.add(o);
    return o;
  };
  const held = one(), under = one();
  held.name = 'slides_mat_held'; under.name = 'slides_mat_ridden';

  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
  return {
    group, paths, uniforms: u, tubes,
    setStack(n) { stack.count = Math.max(0, Math.min(MAT_COLOURS.length, n)); },
    /** Open the tube round the line from the camera (null: closed) to the rider. */
    cut(cam, rider) {
      u.cutOn.value = cam ? 1 : 0;
      if (cam) { u.cam.value.copy(cam); u.rider.value.copy(rider); }
    },
    /** The mat under the rider: r { frame (x forward, y up, z right at the seat), show } or null. */
    ride(r) {
      if (!r) { under.visible = false; return; }
      under.visible = r.show !== false;
      under.matrix.copy(r.frame).multiply(_m.makeTranslation(0.18, -MAT.t / 2 + 0.004, 0));
      under.matrixWorldNeedsUpdate = true;
    },
    /** The mat in the walker's right hand, hanging along the leg; null: none. */
    carry(avatar) {
      if (!avatar) { held.visible = false; return; }
      const hand = avatar.arms?.[1]?.end;
      if (!hand) return;
      hand.getWorldPosition(_a);
      avatar.group.getWorldQuaternion(_q);
      // the avatar faces +z in its own frame, its right is -x: the mat stands on edge, its long side down, beside the hand,
      // turned a little so that its face shows from behind
      _b.set(-0.05, -0.3, 0).applyQuaternion(_q);
      held.matrix.compose(_a.add(_b), _q, _b.set(1, 1, 1)).multiply(_m.makeRotationY(0.6)).multiply(_m2.makeRotationZ(Math.PI / 2));
      held.matrixWorldNeedsUpdate = true;
      held.visible = true;
    },
  };
}

/** BufferGeometryUtils.mergeGeometries for plain geometries of the same attributes (TubeGeometry). */
function mergeGeometries(list) {
  const pos = [], nrm = [], idx = [];
  for (const g of list) {
    const k = pos.length / 3, P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array;
    pos.push(...P); nrm.push(...N); for (const i of I) idx.push(i + k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}
