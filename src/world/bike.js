// bike.js: the MyRadl rental bike, built in code like the street furniture (src/world/props.js).
//
// The Classic of nextbike's 2025 generation, from the side-view measurements in docs/plans/4b-myradl.md: a silver
// aluminium step-through frame with a flat oval down tube and a bridge strut, a black rigid fork, black mudguards,
// 26 x 1.75 tyres with a reflective stripe on black rims, the black rear-wheel panels with their blue inserts, the lock
// box on the seat tube, the basket on the fork with its blue front panel and the lamp under it, the wing-shaped
// cockpit, a chain guard on the right and the kickstand on the left.
// White myRadl lettering shares a small decal texture on the basket, rear
// panels and the station stele. Set ?marks=0 to use plain unbranded inserts.
//
// One skinned mesh with seven bones (root, fork, front wheel, rear wheel, crank, pedal L, pedal R), one material and one
// draw call, in two levels of detail (6,278 and 471 triangles; the far one beyond 38 m). Each vertex carries a
// colour, roughness and metalness, and a kind that the material can hide: the spokes give way to a translucent disc
// above 3 m/s (dithered, so TRAA blends it), the kickstand is down when parked and folded when ridden, and the whole
// bike dissolves away and back (the dither dissolve) when it is called.
//
// Axes of the model: +x forward, +y up, +z to the rider's right; the origin is on the ground halfway between the two
// contact points (where src/player/bike.js keeps `pos`).
import * as THREE from 'three/webgpu';
import {
  attribute, uniform, texture, float, vec2, vec3, fract, dot, screenCoordinate, frameId, select, mix, positionGeometry, normalize, normalWorld, max,
} from 'three/tsl';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { inkTag, INK } from '../look/ink.js';

const DEG = Math.PI / 180;
export const OX = -0.55;                               // from the rear hub's frame (the dossier's) to the model's origin
export const LOD_FAR = 38;                             // m: the simple bike beyond this
export const BONES = ['root', 'fork', 'frontWheel', 'rearWheel', 'crank', 'pedalL', 'pedalR'];
const B = Object.fromEntries(BONES.map((n, i) => [n, i]));
export const KIND = { solid: 0, spokes: 1, disc: 2, decal: 3, standDown: 4, standUp: 5 };

// ---------------------------------------------------------------- measurements (rear hub frame, metres)

const RH = [0, 0.33], FH = [1.10, 0.33], BB = [0.435, 0.264];
export const R_TYRE = 0.33, R_RIM = 0.2795, CRANK = 0.17;
const CROWN = [0.928, 0.666], HEAD = 21 * DEG;        // the steering axis through the fork crown, 69 degrees from level
const AXIS = [-Math.sin(HEAD), Math.cos(HEAD)];        // up the steering axis
const ST_TOP = [0.281, 0.696], ST_DIR = norm2([ST_TOP[0] - BB[0], ST_TOP[1] - BB[1]]);
// fitted to the character, whose arms are short (0.417 m): the bars a little higher and further back than measured
// (docs/LOG.md, batch 4b.2), the saddle at the dossier's height
export const SADDLE = { x: 0.20, top: 0.895 };
export const BAR = { cx: 0.80, cy: 1.005, sweep: 0.2, half: 0.3, rise: 0.025 };
const at = (s, k) => [BAR.cx - BAR.sweep * Math.abs(s) ** 1.6, BAR.cy + BAR.rise * Math.abs(s), s * BAR.half][k];
/** Where a hand holds the grip, in the model's frame (x forward, y up, z right): side -1 left, 1 right. */
export const grip = side => new THREE.Vector3(at(0.8, 0) + OX, at(0.8, 1), side * at(0.8, 2) * 1);
/** The pedal's axle end from the crank's centre, and the crank's centre, in the model's frame. */
export const PEDAL_Z = 0.09, CRANK_CENTRE = new THREE.Vector3(BB[0] + OX, BB[1], 0);
const STEER_AXIS = new THREE.Vector3(-Math.sin(21 * DEG), Math.cos(21 * DEG), 0), STEER_AT = new THREE.Vector3(0.928 + OX, 0.666, 0);
const _sq = new THREE.Quaternion();

/** A point on the fork's side (the bars, the grips) turned with the steering, in the model's frame. */
export function steered(p, steer, out = new THREE.Vector3()) {
  return out.copy(p).sub(STEER_AT).applyQuaternion(_sq.setFromAxisAngle(STEER_AXIS, -steer)).add(STEER_AT);
}

/** The middles of the two pedals [left, right] for a crank angle (0: right pedal forward), in the model's frame. */
export function pedalSpots(crank, out = [new THREE.Vector3(), new THREE.Vector3()]) {
  const c = Math.cos(crank) * CRANK, s = Math.sin(crank) * CRANK, z = PEDAL_Z + 0.045;
  out[0].set(CRANK_CENTRE.x - c, CRANK_CENTRE.y + s, -z);
  out[1].set(CRANK_CENTRE.x + c, CRANK_CENTRE.y - s, z);
  return out;
}

function norm2([x, y]) { const l = Math.hypot(x, y); return [x / l, y / l]; }

// ---------------------------------------------------------------- finishes

// colour (sRGB), roughness, metalness: sampled from photos, then the dossier's suggested finish
const FINISH = {
  blue: ['#0a34bc', 0.35, 0],
  white: ['#f2f4f8', 0.35, 0],
  silver: ['#c4c6ca', 0.38, 0.3],                      // painted aluminium: mostly paint, a little metal flake
  black: ['#26272a', 0.6, 0],
  satin: ['#1f2024', 0.45, 0],                         // the saddle: semi-gloss black
  rubber: ['#1c1c1e', 0.85, 0],
  stripe: ['#bdbdbd', 0.5, 0],
  red: ['#b0302a', 0.3, 0],
  alloy: ['#c8cacc', 0.3, 0.9],
  solar: ['#1a2233', 0.3, 0],
  rim: ['#2a2b2e', 0.4, 0.35],
  chain: ['#3a3a3c', 0.5, 0.7],
  lens: ['#e9edf0', 0.08, 0.2],
  chrome: ['#d4d6d8', 0.15, 1],
  grey: ['#55585c', 0.5, 0.2],
  spokes: ['#b9bcbf', 0.35, 0.85],
};

// ---------------------------------------------------------------- modelling helpers

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1));

/**
 * A part: geometry painted with a finish, bound to one bone and moved into place (in the rear hub frame).
 * o: { kind, uv: [u0, v0, u1, v1] for a decal quad's corners }
 */
function part(geo, finish, bone, matrix = null, o = {}) {
  if (geo.index) geo = geo.toNonIndexed();
  const keepUv = o.kind === KIND.decal && geo.attributes.uv;
  for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal' && !(keepUv && k === 'uv')) geo.deleteAttribute(k);
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const [hex, rough, metal] = FINISH[finish], c = new THREE.Color(hex), n = geo.attributes.position.count;
  const col = new Float32Array(n * 3), am = new Float32Array(n * 4), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    col.set([c.r, c.g, c.b], i * 3); am.set([rough, metal, o.kind ?? 0, 0], i * 4);
    si[i * 4] = bone; sw[i * 4] = 1;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aM', new THREE.BufferAttribute(am, 4));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  if (!keepUv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (matrix) geo.applyMatrix4(matrix);
  return geo;
}

/**
 * A tube swept along a 3D path, open at both ends unless `caps`. r: a radius, [rx, ry], or a function of the station
 * index giving either. The cross-section's x axis lies across the path in the plane normal to `bin` (default +z, so
 * paths in the side view are flattened sideways when ry differs); `power` > 2 squares the section off.
 */
function tube(path, r, radial, { bin = V(0, 0, 1), caps = false, power = 2 } = {}) {
  const pts = path.map(p => (p.isVector3 ? p : V(p[0], p[1], p[2] ?? 0)));
  const pos = [], nor = [], idx = [], T = new THREE.Vector3(), N = new THREE.Vector3(), Bn = new THREE.Vector3();
  const e = 2 / power;
  pts.forEach((p, i) => {
    T.subVectors(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]).normalize();
    N.crossVectors(bin, T); if (N.lengthSq() < 1e-8) N.set(0, 1, 0).cross(T); N.normalize();
    Bn.crossVectors(T, N).normalize();
    const rr = typeof r === 'function' ? r(i) : r, [rx, ry] = Array.isArray(rr) ? rr : [rr, rr];
    for (let k = 0; k < radial; k++) {
      const a = (k / radial) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const cx = Math.sign(ca) * Math.abs(ca) ** e, sy = Math.sign(sa) * Math.abs(sa) ** e;
      pos.push(p.x + N.x * cx * rx + Bn.x * sy * ry, p.y + N.y * cx * rx + Bn.y * sy * ry, p.z + N.z * cx * rx + Bn.z * sy * ry);
      const nn = N.clone().multiplyScalar(ca / rx).addScaledVector(Bn, sa / ry).normalize();
      nor.push(nn.x, nn.y, nn.z);
    }
  });
  for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < radial; k++) {
    const a = i * radial + k, b = i * radial + (k + 1) % radial, c = a + radial, d = b + radial;
    idx.push(a, b, c, b, d, c);
  }
  if (caps) for (const [i, s] of [[0, -1], [pts.length - 1, 1]]) {
    T.subVectors(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]).normalize().multiplyScalar(s);
    const centre = pos.length / 3;
    pos.push(pts[i].x, pts[i].y, pts[i].z); nor.push(T.x, T.y, T.z);
    const ring = pos.length / 3;
    for (let k = 0; k < radial; k++) { const q = (i * radial + k) * 3; pos.push(pos[q], pos[q + 1], pos[q + 2]); nor.push(T.x, T.y, T.z); }
    for (let k = 0; k < radial; k++) { const a = ring + k, b = ring + (k + 1) % radial; s > 0 ? idx.push(centre, a, b) : idx.push(centre, b, a); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

/** A polyline in a plane with each inner corner rounded by a bend of radius R in `seg` steps (props.js's bent, in 3D). */
function bent(corners, R, seg) {
  const P = corners.map(p => (p.isVector3 ? p : V(p[0], p[1], p[2] ?? 0)));
  const out = [P[0]];
  for (let i = 1; i + 1 < P.length; i++) {
    const [a, b, c] = [P[i - 1], P[i], P[i + 1]];
    const s = b.clone().addScaledVector(a.clone().sub(b).normalize(), Math.min(R, a.distanceTo(b) / 2));
    const e = b.clone().addScaledVector(c.clone().sub(b).normalize(), Math.min(R, c.distanceTo(b) / 2));
    for (let k = 0; k <= seg; k++) {
      const t = k / seg, u = 1 - t;
      out.push(s.clone().multiplyScalar(u * u).addScaledVector(b, 2 * u * t).addScaledVector(e, t * t));
    }
  }
  out.push(P[P.length - 1]);
  return out;
}

/** A quadratic curve from a through control b to c, in n segments. */
const curve = (a, b, c, n) => Array.from({ length: n + 1 }, (_, i) => {
  const t = i / n, u = 1 - t;
  return V(u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1], u * u * (a[2] ?? 0) + 2 * u * t * (b[2] ?? 0) + t * t * (c[2] ?? 0));
});

/** A box whose twelve edges are bevelled by r (as in props.js): 44 triangles, chamfers shaded like rounded edges. */
function bevelBox(w, h, d, r) {
  const H = [w / 2, h / 2, d / 2];
  r = Math.min(r, H[0] * 0.45, H[1] * 0.45, H[2] * 0.45);
  const pos = [], nor = [];
  const P = (s, a) => [0, 1, 2].map(k => s[k] * (k === a ? H[k] : H[k] - r));
  const N = (s, a) => [0, 1, 2].map(k => (k === a ? s[k] : 0));
  const tri = (pts, ns) => {
    const [p0, p1, p2] = pts.map(q => V(...q)), out = ns.reduce((acc, q) => acc.add(V(...q)), V(0, 0, 0));
    const flip = p1.clone().sub(p0).cross(p2.clone().sub(p0)).dot(out) < 0, order = flip ? [0, 2, 1] : [0, 1, 2];
    for (const i of order) { pos.push(...pts[i]); nor.push(...ns[i]); }
  };
  const quad = (pts, ns) => { tri([pts[0], pts[1], pts[2]], [ns[0], ns[1], ns[2]]); tri([pts[0], pts[2], pts[3]], [ns[0], ns[2], ns[3]]); };
  const S = (a, sa, b, sb, c, sc) => { const s = [0, 0, 0]; s[a] = sa; s[b] = sb; s[c] = sc; return s; };
  for (let a = 0; a < 3; a++) {
    const b = (a + 1) % 3, c = (a + 2) % 3;
    for (const sa of [-1, 1]) {
      const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sb, sc]) => S(a, sa, b, sb, c, sc));
      quad(cs.map(s => P(s, a)), cs.map(s => N(s, a)));
      for (const sb of [-1, 1]) {
        const s0 = S(a, sa, b, sb, c, -1), s1 = S(a, sa, b, sb, c, 1);
        quad([P(s0, a), P(s1, a), P(s1, b), P(s0, b)], [N(s0, a), N(s1, a), N(s1, b), N(s0, b)]);
      }
    }
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { const s = [sx, sy, sz]; tri([P(s, 0), P(s, 1), P(s, 2)], [N(s, 0), N(s, 1), N(s, 2)]); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
/** A turned part about +z (the wheels' axle) from [radius, z] points. */
const latheZ = (profile, s) => new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(r, z)), s).rotateX(Math.PI / 2);
/** A turned part about +x (facing forward or back) from [radius, x] points. */
const latheX = (profile, s) => new THREE.LatheGeometry(profile.map(([r, x]) => new THREE.Vector2(r, x)), s).rotateZ(-Math.PI / 2);

/** A flat polygon (x, y points) at depth z, facing +z (dir 1) or -z (dir -1); holes optional. */
function flat(outline, z, dir = 1, holes = []) {
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) shape.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ShapeGeometry(shape, 1);              // faces +z
  if (dir < 0) {
    const idx = g.index.array, n = g.attributes.normal;
    for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
    for (let i = 0; i < n.count; i++) n.setZ(i, -1);
  }
  return g.translate(0, 0, z);
}

/** A strip wall along a polyline (x, y) from z0 to z1, its faces outward from the polygon's inside (ccw: outward right). */
function wall(line, z0, z1, closed = false, inward = false) {
  const pos = [], nor = [];
  const n = closed ? line.length : line.length - 1;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = line[i], [bx, by] = line[(i + 1) % line.length];
    let nx = by - ay, ny = -(bx - ax); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    if (inward) { nx = -nx; ny = -ny; }
    const q = [[ax, ay, z0], [bx, by, z0], [bx, by, z1], [ax, ay, z1]];
    const tri = inward ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
    const flip = (z1 > z0) !== true;
    for (const k of flip ? [tri[0], tri[2], tri[1], tri[3], tri[5], tri[4]] : tri) { pos.push(...q[k]); nor.push(nx, ny, 0); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

/** A polygon offset inward by d (mitred corners), for the panels' black rims. */
function inset(poly, d) {
  const n = poly.length, out = [];
  for (let i = 0; i < n; i++) {
    const [px, py] = poly[(i + n - 1) % n], [cx, cy] = poly[i], [qx, qy] = poly[(i + 1) % n];
    const [ax, ay] = norm2([cx - px, cy - py]), [bx, by] = norm2([qx - cx, qy - cy]);
    // inward normals of a counter-clockwise polygon: the edge direction turned left
    const n1 = [-ay, ax], n2 = [-by, bx], m = norm2([n1[0] + n2[0], n1[1] + n2[1]]);
    const k = d / Math.max(0.35, m[0] * n1[0] + m[1] * n1[1]);
    out.push([cx + m[0] * k, cy + m[1] * k]);
  }
  return out;
}

/** An arc of points about centre c (x, y) from angle a0 to a1 (radians), n segments. */
const arc = (c, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; });

/**
 * A mudguard: a channel of width w over a wheel, along an arc about the hub from a0 to a1, outer and inner skins.
 */
function mudguard(c, r, a0, a1, w, n, sec = 4) {
  const prof = Array.from({ length: sec + 1 }, (_, k) => { const t = k / sec * 2 - 1; return [t * w / 2, -0.016 * (1 - t * t) * 0 + 0.018 * (t * t)]; });  // [z, inward drop at the edges]
  const pos = [], nor = [], idx = [];
  const ring = (rr, flipN) => {
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0) * i / n, ca = Math.cos(a), sa = Math.sin(a);
      for (const [z, drop] of prof) {
        const R = rr - drop;
        pos.push(c[0] + ca * R, c[1] + sa * R, z);
        const nn = V(ca, sa, z * 2.2 / w).normalize().multiplyScalar(flipN ? -1 : 1);
        nor.push(nn.x, nn.y, nn.z);
      }
    }
    const m = prof.length;
    for (let i = 0; i < n; i++) for (let k = 0; k < m - 1; k++) {
      const a = base + i * m + k, b = a + 1, cc = a + m, d = cc + 1;
      const up = (a1 > a0) !== flipN;
      up ? idx.push(a, cc, b, b, cc, d) : idx.push(a, b, cc, b, d, cc);
    }
  };
  ring(r, false); ring(r - 0.003, true);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

// ---------------------------------------------------------------- the parts

// a roller brake on the left of each hub: a finned silver drum
const BRAKE_DRUM = [[0.015, -0.1], [0.05, -0.1], [0.051, -0.091], [0.044, -0.086], [0.049, -0.078], [0.02, -0.074]];

/** A wheel about the origin (its hub), the axle along z. */
function wheel(bone, far, front) {
  const parts = [];
  if (far) {                                           // a dark ring each side; the spokes are not seen from this far
    parts.push(part(latheZ([[R_RIM - 0.012, 0.014], [R_TYRE, 0.014]], 12), 'rubber', bone));
    parts.push(part(latheZ([[R_TYRE, -0.014], [R_RIM - 0.012, -0.014]], 12), 'rubber', bone));
    return parts;
  }
  // tyre: a torus, 20 x 6; the reflective stripe as a thin ring on each sidewall
  parts.push(part(new THREE.TorusGeometry(R_TYRE - 0.0235, 0.0235, 6, 28), 'rubber', bone));
  for (const s of [-1, 1]) parts.push(part(latheZ(s > 0 ? [[0.2925, 0.0205], [0.2985, 0.0205]] : [[0.2985, -0.0205], [0.2925, -0.0205]], 28), 'stripe', bone));
  // rim: a box-section ring, black
  parts.push(part(latheZ([[0.2875, -0.011], [0.2875, 0.011], [0.27, 0.007], [0.27, -0.007], [0.2875, -0.011]], 28), 'rim', bone));
  // hub: a barrel with two flanges; the roller brake on the left is on the frame or the fork, not here
  parts.push(part(latheZ([[0.012, -0.07], [0.032, -0.035], [0.032, -0.028], [0.021, -0.024], [0.021, 0.024], [0.032, 0.028], [0.032, 0.035], [0.012, 0.07]], 8), 'alloy', bone));
  // 36 spokes, crossed three times, as thin flat strips from the flanges to the rim (seen from the side)
  const spokes = [];
  for (let k = 0; k < 36; k++) {
    const a = k / 36 * Math.PI * 2, side = k % 2 ? 1 : -1, lead = (k >> 1) % 2 ? 1 : -1;
    const h = a + lead * 3 * Math.PI * 2 / 18;          // three-cross: the hub end sits three spoke holes round
    const p0 = V(Math.cos(h) * 0.03, Math.sin(h) * 0.03, side * 0.031), p1 = V(Math.cos(a) * 0.268, Math.sin(a) * 0.268, side * 0.004);
    const d = p1.clone().sub(p0).normalize(), w = V(0, 0, 1).cross(d).normalize().multiplyScalar(0.0011);
    const q = [p0.clone().add(w), p0.clone().sub(w), p1.clone().sub(w), p1.clone().add(w)];
    for (const face of [1, -1]) {
      const order = face > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      for (const i of order) spokes.push(q[i].x, q[i].y, q[i].z);
    }
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(spokes, 3));
  sg.computeVertexNormals();
  parts.push(part(sg, 'spokes', bone, null, { kind: KIND.spokes }));
  // the spinning blur: a faint disc inside the rim, both faces, shown above 3 m/s
  parts.push(part(latheZ([[0.03, 0.002], [0.268, 0.002]], 18), 'spokes', bone, null, { kind: KIND.disc }));
  parts.push(part(latheZ([[0.268, -0.002], [0.03, -0.002]], 18), 'spokes', bone, null, { kind: KIND.disc }));
  return parts;
}

// the rear-wheel panels' outline (side view): top edge at 0.68 m from the lock box back, the rear edge with the light,
// the measured lower curve, along the chainstay, up the seat tube with a notch round the lock box
const PANEL = [
  [0.158, 0.680], [-0.288, 0.680], [-0.299, 0.672], [-0.300, 0.640], [-0.296, 0.604], [-0.272, 0.553], [-0.250, 0.503],
  [-0.207, 0.455], [-0.161, 0.415], [-0.117, 0.380], [-0.073, 0.349], [-0.030, 0.322], [0.015, 0.300], [0.120, 0.292],
  [0.230, 0.285], [0.335, 0.279], [0.372, 0.320], [0.350, 0.400], [0.330, 0.462], [0.180, 0.462], [0.106, 0.522],
];                                                      // counter-clockwise (y up)
const PANEL_Z = 0.072;

function panels() {
  const parts = [], ins = inset(PANEL, 0.022);
  for (const s of [-1, 1]) {
    // the black rim round the outline, the blue insert set back 3 mm, the little step between them, and an inner skin
    parts.push(part(flat(PANEL, s * PANEL_Z, s, [ins.slice().reverse()]), 'black', B.root));
    parts.push(part(flat(ins, s * (PANEL_Z - 0.003), s), 'blue', B.root));
    parts.push(part(wall(ins, s * (PANEL_Z - 0.003), s * PANEL_Z, true, true), 'black', B.root));
    parts.push(part(flat(PANEL, s * (PANEL_Z - 0.004), -s), 'black', B.root));
  }
  // the top lid with its rounded edge, the rear edge strip, the front edge along the seat tube
  parts.push(part(bevelBox(0.455, 0.026, 2 * PANEL_Z + 0.004, 0.011), 'black', B.root, M(-0.066, 0.676, 0)));
  parts.push(part(bevelBox(0.016, 0.085, 2 * PANEL_Z, 0.006), 'black', B.root, M(-0.294, 0.637, 0)));
  parts.push(part(wall([[0.335, 0.279], [0.372, 0.320], [0.350, 0.400], [0.330, 0.462]], -PANEL_Z, PANEL_Z), 'black', B.root));
  parts.push(part(wall([[0.330, 0.462], [0.180, 0.462], [0.106, 0.522]], -PANEL_Z, PANEL_Z), 'black', B.root));
  // a blank strip along the lid (where the real one has its sticker with codes)
  parts.push(part(box(0.3, 0.002, 0.03), 'white', B.root, M(-0.09, 0.6895, 0)));
  // the rear light on the rear edge: a red oval reflector in a bright rim
  parts.push(part(latheX([[0, -0.012], [0.03, -0.012], [0.034, -0.006], [0.034, 0]], 12), 'grey', B.root, M(-0.302, 0.6, 0).multiply(new THREE.Matrix4().makeScale(1, 1.4, 1))));
  parts.push(part(latheX([[0, -0.0125], [0.028, -0.0125]], 12), 'red', B.root, M(-0.3035, 0.6, 0).multiply(new THREE.Matrix4().makeScale(1, 1.4, 1))));
  // decal quads for lettering on the inserts (one label on each side)
  for (const s of [-1, 1]) {
    const q = new THREE.PlaneGeometry(0.28, 0.08);
    if (s < 0) q.rotateY(Math.PI);   // rotating already reverses world X on the left panel
    const uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 0.5);
    parts.push(part(q, 'white', B.root, M(-0.07, 0.575, s * (PANEL_Z + 0.0008)), { kind: KIND.decal }));
  }
  return parts;
}

function frame(far) {
  const p = [], r = B.root;
  const DT0 = [0.893, 0.742], DTC = [0.56, 0.42], DT1 = [0.452, 0.287];
  if (far) {
    p.push(part(tube(curve(DT0, DTC, DT1, 2), [0.04, 0.028], 4), 'silver', r));
    p.push(part(tube([V(...BB), V(...ST_TOP)], 0.02, 4), 'silver', r));
    p.push(part(tube([V(BB[0], BB[1], 0), V(0, 0.33, 0)], [0.012, 0.06], 4), 'silver', r));
    p.push(part(tube([V(CROWN[0] + AXIS[0] * 0.01, CROWN[1] + AXIS[1] * 0.01), V(CROWN[0] + AXIS[0] * 0.33, CROWN[1] + AXIS[1] * 0.33)], 0.026, 4), 'silver', r));
    return p;
  }
  // down tube: one flat oval hydroformed tube, 80 x 55 mm, straight at 45 degrees with a gentle bend into the shell
  p.push(part(tube(curve(DT0, DTC, DT1, 6), i => [0.04 - 0.004 * Math.max(0, i - 4), 0.0275], 12), 'silver', r));
  // the down tube's stickers, both sides: a blue rounded patch (its lettering left out) and a white strip below it
  for (const s of [-1, 1]) {
    const along = Math.atan2(DTC[1] - DT0[1], DTC[0] - DT0[0]);
    for (const [t, w, h, fin] of [[0.2, 0.2, 0.06, 'blue'], [0.45, 0.22, 0.03, 'white']]) {
      const q = curve(DT0, DTC, DT1, 20)[Math.round(t * 20)];
      p.push(part(box(w, h, 0.002), fin, r, M(q.x, q.y, s * 0.0285, 0, 0, along + Math.PI)));
    }
  }
  // seat tube (slightly flattened), head tube, bridge strut, bottom bracket shell
  p.push(part(tube([V(BB[0] + ST_DIR[0] * 0.02, BB[1] + ST_DIR[1] * 0.02), V(...ST_TOP)], [0.021, 0.019], 8), 'silver', r));
  p.push(part(tube([V(CROWN[0] + AXIS[0] * 0.012, CROWN[1] + AXIS[1] * 0.012), V(CROWN[0] + AXIS[0] * 0.315, CROWN[1] + AXIS[1] * 0.315)], 0.026, 10, { caps: true }), 'silver', r));
  p.push(part(tube([V(0.535, 0.467), V(0.377, 0.456)], [0.0175, 0.016], 8), 'silver', r));
  p.push(part(tube([V(BB[0], BB[1], -0.045), V(BB[0], BB[1], 0.045)], 0.032, 10, { bin: V(0, 1, 0), caps: true }), 'silver', r));
  // chainstays and seat stays (the seat stays mostly behind the panels), dropouts
  for (const s of [-1, 1]) {
    p.push(part(tube([V(BB[0] - 0.02, BB[1] + 0.002, s * 0.032), V(0.25, 0.3, s * 0.056), V(0.02, 0.328, s * 0.058)], 0.0125, 8), 'silver', r));
    p.push(part(tube([V(ST_TOP[0] + 0.004, ST_TOP[1] - 0.05, s * 0.022), V(0.15, 0.53, s * 0.045), V(0.02, 0.338, s * 0.056)], 0.009, 6), 'silver', r));
    p.push(part(bevelBox(0.05, 0.03, 0.006, 0.003), 'silver', r, M(0.005, 0.33, s * 0.068)));
  }
  // the rear roller brake on the left (finned silver disc) and the hub gear's arm on the right
  p.push(part(latheZ(BRAKE_DRUM, 12), 'alloy', r, M(0, 0.33, 0)));
  p.push(part(bevelBox(0.11, 0.014, 0.008, 0.003), 'grey', r, M(0.05, 0.322, 0.079, 0, 0, -0.08)));
  return p;
}

/** The lock box on the back of the seat tube, its lever on the left; the saddle and its post. */
function seat(far) {
  const p = [], r = B.root;
  const u = [Math.cos(70 * DEG), Math.sin(70 * DEG)], n = [u[1], -u[0]];
  const c = [0.238 - u[0] * 0.095 - n[0] * 0.0375, 0.673 - u[1] * 0.095 - n[1] * 0.0375];
  p.push(part(far ? box(0.075, 0.19, 0.09) : bevelBox(0.075, 0.19, 0.09, 0.012), 'black', r, M(c[0], c[1], 0, 0, 0, -20 * DEG)));
  // seat post along the seat tube, the quick-release clamp
  const top = SADDLE.top - 0.06, t = (top - ST_TOP[1]) / ST_DIR[1], post = [ST_TOP[0] + ST_DIR[0] * t, top];
  p.push(part(tube([V(ST_TOP[0] - ST_DIR[0] * 0.02, ST_TOP[1] - ST_DIR[1] * 0.02), V(...post)], 0.0155, far ? 4 : 8), 'alloy', r));
  if (!far) {
    p.push(part(bevelBox(0.07, 0.022, 0.06, 0.008), 'black', r, M(c[0] - 0.003, c[1] + 0.06, -0.05, 0, 0, -20 * DEG)));       // lever housing
    p.push(part(bevelBox(0.05, 0.012, 0.01, 0.004), 'blue', r, M(c[0] + 0.02, c[1] + 0.05, -0.082, 0, 0, -20 * DEG)));        // the lever, partly blue
    p.push(part(box(0.04, 0.002, 0.05), 'white', r, M(c[0] - 0.01, c[1] + 0.096, 0, 0, 0, -20 * DEG)));                        // pictogram label (blank)
    p.push(part(tube([V(ST_TOP[0] - ST_DIR[0] * 0.01, ST_TOP[1] - ST_DIR[1] * 0.01), V(ST_TOP[0] + ST_DIR[0] * 0.025, ST_TOP[1] + ST_DIR[1] * 0.025)], 0.023, 10, { caps: true }), 'black', r));
    p.push(part(bevelBox(0.05, 0.012, 0.012, 0.004), 'alloy', r, M(ST_TOP[0] - 0.02, ST_TOP[1] + 0.01, 0.03, 0, 0, 0.3)));
  }
  // the comfort saddle: a loft of rounded sections, wide at the back, the nose narrow; a black clamp under it
  const st = [  // x, top, half width, thickness
    [0.068, -0.03, 0.07, 0.03], [0.085, -0.012, 0.095, 0.04], [0.12, -0.002, 0.102, 0.042], [0.165, 0, 0.094, 0.04],
    [0.21, -0.004, 0.072, 0.036], [0.255, -0.009, 0.048, 0.032], [0.3, -0.014, 0.034, 0.028], [0.33, -0.02, 0.026, 0.024], [0.345, -0.026, 0.016, 0.016],
  ].map(([x, dy, hw, th]) => ({ x: x + SADDLE.x - 0.2, y: SADDLE.top + dy - th / 2, hw, th }));
  const use = far ? st.filter((_, i) => i % 2 === 0) : st;
  p.push(part(tube(use.map(s => V(s.x, s.y)), i => [use[i].th / 2, use[i].hw], far ? 4 : 12, { caps: true, power: 2.6 }), 'satin', r));
  if (!far) p.push(part(bevelBox(0.08, 0.03, 0.05, 0.008), 'black', r, M(post[0] + 0.005, post[1] + 0.01, 0)));
  return p;
}

/** Rear mudguard (out from under the panels to its tail), chain guard on the right, chain, kickstand both ways. */
function rearParts(far) {
  const p = [], r = B.root;
  p.push(part(mudguard(RH, 0.365, 62 * DEG, 157 * DEG, 0.062, far ? 4 : 12, far ? 1 : 3), 'black', r));
  // chain guard: over the chainring and the upper run of the chain, with a rim towards the frame
  const ring = arc(BB, 0.118, -70 * DEG, 160 * DEG, far ? 4 : 14), back = arc(RH, 0.05, 95 * DEG, 200 * DEG, far ? 2 : 5);
  const guard = [...ring, ...back, [BB[0] - 0.02, BB[1] + 0.03]];
  // (the outline above runs round the chainring counter-clockwise, then round the sprocket and back)
  const ccw = THREE.ShapeUtils.isClockWise(guard.map(([x, y]) => new THREE.Vector2(x, y))) ? guard.slice().reverse() : guard;
  p.push(part(flat(ccw, 0.078, 1), 'black', r));
  if (!far) {
    p.push(part(flat(ccw, 0.0765, -1), 'black', r));
    p.push(part(wall(ccw.slice(0, ring.length + back.length), 0.058, 0.078), 'black', r));
    // the lower run of the chain, open
    p.push(part(tube([V(BB[0] + 0.01, BB[1] - 0.098, 0.052), V(0.0, 0.33 - 0.04, 0.052)], [0.004, 0.0035], 4), 'chain', r));
  }
  // kickstand, left: down (parked) or folded along the chainstay (ridden)
  const pivot = V(0.416, 0.234, -0.06), foot = V(0.514, 0.026, -0.2), folded = V(0.17, 0.3, -0.09);
  p.push(part(tube([pivot, foot], 0.011, far ? 3 : 6, { caps: true }), 'black', r, null, { kind: KIND.standDown }));
  if (!far) p.push(part(bevelBox(0.05, 0.008, 0.03, 0.003), 'black', r, M(foot.x + 0.005, 0.004, foot.z), { kind: KIND.standDown }));
  p.push(part(tube([pivot, folded], 0.011, far ? 3 : 6, { caps: true }), 'black', r, null, { kind: KIND.standUp }));
  return p;
}

/** Chainring, crank arms, spindle (crank bone); pedals (their own bones). */
function drive(far) {
  const p = [], c = B.crank, [bx, by] = BB;
  if (!far) p.push(part(latheZ([[0.04, 0.054], [0.1, 0.054], [0.1, 0.06], [0.04, 0.06]], 24), 'chain', c, M(bx, by, 0)));   // (behind the guard)
  for (const s of [-1, 1]) {
    p.push(part(far ? box(CRANK, 0.02, 0.012) : bevelBox(CRANK + 0.03, 0.026, 0.013, 0.006), 'alloy', c, M(bx + s * CRANK / 2, by, s * 0.078)));
    const bone = s > 0 ? B.pedalR : B.pedalL, px = bx + s * CRANK, pz = s * (PEDAL_Z + 0.045);
    p.push(part(far ? box(0.1, 0.02, 0.08) : bevelBox(0.1, 0.02, 0.08, 0.006), 'black', bone, M(px, by, pz)));
    if (!far) p.push(part(box(0.104, 0.008, 0.084), 'alloy', bone, M(px, by - 0.004, pz)));
  }
  if (!far) p.push(part(tube([V(bx, by, -0.085), V(bx, by, 0.085)], 0.012, 6, { bin: V(0, 1, 0) }), 'alloy', c));
  return p;
}

/** Fork, cockpit and bars, basket with its panel and lamp, front mudguard, front brake: all steer with the fork. */
function front(far) {
  const p = [], f = B.fork, [cx, cy] = CROWN;
  // fork: crown and two straight blades to the hub
  p.push(part(far ? box(0.05, 0.03, 0.12) : bevelBox(0.05, 0.035, 0.125, 0.01), 'black', f, M(cx + 0.006, cy - 0.01, 0, 0, 0, HEAD)));
  for (const s of [-1, 1]) p.push(part(tube([V(cx + 0.005, cy - 0.02, s * 0.05), V(FH[0], FH[1], s * 0.05)], i => (i ? 0.009 : 0.013), far ? 3 : 8, { caps: !far }), 'black', f));
  // the steerer above the head tube, under the cockpit
  const topH = [cx + AXIS[0] * 0.315, cy + AXIS[1] * 0.315];
  p.push(part(tube([V(...topH), V(BAR.cx + 0.005, BAR.cy - 0.012)], 0.016, far ? 4 : 8), 'black', f));
  // bars: swept back, then the grips, a twist shifter ring on the right, levers, the bell on the left
  const n = far ? 5 : 11, bar = Array.from({ length: n }, (_, i) => { const s = -1 + 2 * i / (n - 1); return V(at(s, 0), at(s, 1), at(s, 2)); });
  p.push(part(tube(bar, 0.011, far ? 4 : 8, { bin: V(0, 1, 0) }), 'black', f));
  for (const s of [-1, 1]) {
    const g = Array.from({ length: 5 }, (_, i) => { const t = s * (0.6 + 0.4 * i / 4); return V(at(t, 0), at(t, 1), at(t, 2)); });
    if (far) continue;
    p.push(part(tube(s < 0 ? g.reverse() : g, 0.016, 10, { bin: V(0, 1, 0), caps: true }), 'rubber', f));
    const L = V(at(s * 0.58, 0), at(s * 0.58, 1), at(s * 0.58, 2));
    p.push(part(tube([L.clone().add(V(0.01, 0.005, 0)), L.clone().add(V(0.09, -0.015, s * 0.05)), L.clone().add(V(0.085, -0.03, s * 0.11))], 0.005, 5, { bin: V(0, 1, 0), caps: true }), 'alloy', f));
    if (s > 0) p.push(part(tube([V(at(0.62, 0), at(0.62, 1), at(0.62, 2)), V(at(0.68, 0), at(0.68, 1), at(0.68, 2))], 0.0195, 10, { bin: V(0, 1, 0), caps: true }), 'grey', f));
    else p.push(part(latheZ([[0.019, 0], [0.019, 0.004], [0.016, 0.012], [0.001, 0.016]], 10).rotateX(-Math.PI / 2), 'alloy', f, M(L.x + 0.02, L.y + 0.022, L.z + 0.015)));
  }
  // the cockpit cover: a wing of rounded sections over the stem and the middle of the bars, the phone clamp on top
  const wing = [-0.13, -0.09, -0.045, 0, 0.045, 0.09, 0.13].map(z => { const k = 1 - (Math.abs(z) / 0.14) ** 2; return { z, x: BAR.cx + 0.02 * k - 0.025 * (1 - k), y: BAR.cy - 0.002, rx: 0.035 + 0.025 * k, ry: 0.018 + 0.016 * k }; });
  const ws = far ? wing.filter((_, i) => i % 3 === 0) : wing;
  p.push(part(tube(ws.map(w => V(w.x, w.y, w.z)), i => [ws[i].rx, ws[i].ry], far ? 4 : 10, { bin: V(1, 0, 0), caps: true, power: 2.4 }), 'black', f));
  if (!far) p.push(part(bevelBox(0.05, 0.012, 0.075, 0.004), 'grey', f, M(BAR.cx + 0.01, BAR.cy + 0.032, 0, 0, 0, -0.25)));

  // basket: black tube frame (top rim, bottom frame, corner posts), V wires on the sides, solar floor, front panel
  const top = [[0.818, 0.941], [1.158, 0.913]], z0 = 0.16, bot = { x0: 0.835, x1: 1.135, y: 0.718, z: 0.145 };
  const yAt = x => top[0][1] + (top[1][1] - top[0][1]) * (x - top[0][0]) / (top[1][0] - top[0][0]);
  const rim = [[top[0][0], z0], [top[1][0], z0], [top[1][0], -z0], [top[0][0], -z0], [top[0][0], z0]].map(([x, z]) => V(x, yAt(x), z));
  const bottom = [[bot.x0, bot.z], [bot.x1, bot.z], [bot.x1, -bot.z], [bot.x0, -bot.z], [bot.x0, bot.z]].map(([x, z]) => V(x, bot.y, z));
  if (far) {                                           // the wire mesh reads as a dark open box from far away
    const corners = [[top[0][0], z0, bot.x0, bot.z], [top[1][0], z0, bot.x1, bot.z], [top[1][0], -z0, bot.x1, -bot.z], [top[0][0], -z0, bot.x0, -bot.z]];
    const pos = [];
    for (let k = 0; k < 4; k++) {
      const [ax, az, abx, abz] = corners[k], [cx2, cz2, cbx, cbz] = corners[(k + 1) % 4];
      const q = [[abx, bot.y, abz], [cbx, bot.y, cbz], [cx2, yAt(cx2), cz2], [ax, yAt(ax), az]];
      for (const i of [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]) pos.push(...q[i]);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    p.push(part(g, 'black', f));
    p.push(part(box(0.3, 0.004, 0.28), 'solar', f, M((bot.x0 + bot.x1) / 2, bot.y + 0.004, 0)));
  } else {
    p.push(part(tube(bent(rim, 0.03, 3), 0.0075, 6), 'black', f));
    p.push(part(tube(bent(bottom, 0.025, 2), 0.006, 5), 'black', f));
    for (const [x, z, bx, bz] of [[top[0][0], z0, bot.x0, bot.z], [top[1][0], z0, bot.x1, bot.z], [top[1][0], -z0, bot.x1, -bot.z], [top[0][0], -z0, bot.x0, -bot.z]]) {
      p.push(part(tube([V(x, yAt(x) - 0.005, Math.sign(z) * (Math.abs(z) - 0.004)), V(bx, bot.y + 0.004, bz)], 0.006, 5), 'black', f));
    }
    // V wires on both sides and across the back
    const wire = (a, b) => p.push(part(tube([a, b], 0.0028, 4), 'black', f));
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) {
      const xa = top[0][0] + (k + 0.5) / 5 * (top[1][0] - top[0][0]), xb = bot.x0 + (k + (k % 2 ? 1 : 0)) / 5 * (bot.x1 - bot.x0);
      wire(V(xa, yAt(xa) - 0.004, s * (z0 - 0.003)), V(xb, bot.y + 0.004, s * (bot.z + 0.001)));
    }
    for (let k = 0; k < 4; k++) { const za = -z0 + (k + 0.5) / 4 * 2 * z0, zb = -bot.z + (k + (k % 2)) / 4 * 2 * bot.z; wire(V(top[0][0] + 0.002, yAt(top[0][0]) - 0.004, za), V(bot.x0 + 0.002, bot.y + 0.004, zb)); }
    // the solar floor: dark blue-black, a silver frame round it
    p.push(part(box(0.296, 0.006, 0.28), 'solar', f, M((bot.x0 + bot.x1) / 2, bot.y + 0.006, 0)));
    p.push(part(box(0.3, 0.004, 0.284), 'alloy', f, M((bot.x0 + bot.x1) / 2, bot.y + 0.002, 0)));
    // the plate at the back inside the basket, with a blank label where the code would be
    p.push(part(bevelBox(0.006, 0.14, 0.1, 0.002), 'black', f, M(top[0][0] + 0.012, 0.85, 0)));
    p.push(part(box(0.002, 0.075, 0.075), 'white', f, M(top[0][0] + 0.0162, 0.865, 0)));
    // struts to the head tube and stays down to the hub
    for (const s of [-1, 1]) {
      p.push(part(tube([V(bot.x0 + 0.01, bot.y, s * 0.06), V(cx - 0.01, cy + 0.04, s * 0.02)], 0.006, 5), 'black', f));
      p.push(part(tube([V(bot.x1 - 0.02, bot.y, s * 0.11), V(FH[0] + 0.005, FH[1] + 0.01, s * 0.058)], 0.0045, 5), 'black', f));
    }
  }
  // the front panel: curved across the basket's front top, a black frame with the blue insert (lettering: a decal)
  {
    const N = far ? 2 : 8, y0 = 0.80, y1 = 0.917, xf = top[1][0] + 0.012, bulge = 0.018;
    const xAt = t => xf + bulge * (1 - t * t);
    const surf = (dx, z1, ya, yb, fin, face) => {
      const pos = [];
      for (let i = 0; i < N; i++) {
        const ta = -1 + 2 * i / N, tb = -1 + 2 * (i + 1) / N;
        const q = [[xAt(ta) + dx, ya, ta * z1], [xAt(tb) + dx, ya, tb * z1], [xAt(tb) + dx, yb, tb * z1], [xAt(ta) + dx, yb, ta * z1]];
        for (const k of face > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) pos.push(...q[k]);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
      return part(g, fin, f);
    };
    p.push(surf(0, z0 + 0.012, y0, y1, 'black', 1));
    p.push(surf(-0.006, z0 + 0.012, y0, y1, 'black', -1));
    if (!far) {
      p.push(surf(0.002, z0 - 0.006, y0 + 0.014, y1 - 0.014, 'blue', 1));
      p.push(part(bevelBox(0.008, y1 - y0, 0.01, 0.003), 'black', f, M(xAt(1) - 0.003, (y0 + y1) / 2, z0 + 0.012)));
      p.push(part(bevelBox(0.008, y1 - y0, 0.01, 0.003), 'black', f, M(xAt(1) - 0.003, (y0 + y1) / 2, -z0 - 0.012)));
      const q = new THREE.PlaneGeometry(0.24, 0.07).rotateY(Math.PI / 2);
      const uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 0.5 + uv.getY(i) * 0.5);
      p.push(part(q, 'blue', f, M(xAt(0) + 0.0035, (y0 + y1) / 2, 0), { kind: KIND.decal }));
    }
    // the lamp under the panel's front bottom edge, right above the hub
    if (far) p.push(part(box(0.05, 0.06, 0.06), 'black', f, M(1.105, 0.74, 0)));
    else p.push(part(latheX([[0.012, -0.06], [0.03, -0.045], [0.036, -0.02], [0.036, 0.0], [0.031, 0.004]], 14), 'black', f, M(1.12, 0.74, 0)));
    if (!far) {
      p.push(part(latheX([[0.031, 0.002], [0.026, 0.006], [0, 0.008]], 14), 'lens', f, M(1.12, 0.74, 0)));
      p.push(part(latheX([[0.032, -0.002], [0.02, 0.0]], 14), 'chrome', f, M(1.12, 0.74, 0)));
      p.push(part(bevelBox(0.03, 0.03, 0.02, 0.005), 'black', f, M(1.115, 0.765, 0)));
    }
  }
  // front mudguard: from behind the crown over the tyre to about hub height in front
  p.push(part(mudguard(FH, 0.362, 2 * DEG, 133 * DEG, 0.06, far ? 3 : 10, far ? 1 : 3), 'black', f));
  // the front roller brake on the left of the hub (it turns with the fork)
  if (!far) p.push(part(latheZ(BRAKE_DRUM, 12), 'alloy', f, M(FH[0], FH[1], 0)));
  return p;
}

// ---------------------------------------------------------------- the whole bike

/**
 * The bike's geometry in the model's frame: skinned (skinIndex, skinWeight) to the seven bones, with colour, aM
 * (roughness, metalness, kind) and uv (decals) per vertex.
 */
export function bikeGeometry(far = false) {
  const parts = [
    ...wheel(B.rearWheel, far).map(g => g.applyMatrix4(M(...RH))),
    ...wheel(B.frontWheel, far).map(g => g.applyMatrix4(M(...FH))),
    ...frame(far), ...(far ? farPanels() : panels()), ...seat(far), ...rearParts(far), ...drive(far), ...front(far),
  ];
  const g = mergeVertices(mergeGeometries(parts), 1e-5);
  g.translate(OX, 0, 0);
  g.computeBoundingSphere();
  return g;
}

/** The panels for the far bike: each side a flat outline, the insert inside it, and the lid. */
function farPanels() {
  const out = [], simple = PANEL.filter((_, i) => i % 3 === 0), ins = inset(simple, 0.025);
  for (const s of [-1, 1]) { out.push(part(flat(simple, s * PANEL_Z, s), 'black', B.root)); out.push(part(flat(ins, s * (PANEL_Z + 0.001), s), 'blue', B.root)); }
  out.push(part(box(0.45, 0.02, 2 * PANEL_Z), 'black', B.root, M(-0.066, 0.676, 0)));
  return out;
}

/** The seven bones in their rest pose (bike upright, steering straight, cranks level with the right pedal forward). */
export function bikeBones() {
  const bone = (name, parent, x, y, z, rz = 0) => { const b = new THREE.Bone(); b.name = name; b.position.set(x, y, z); b.rotation.z = rz; parent?.add(b); return b; };
  const root = bone('root', null, 0, 0, 0);
  const fork = bone('fork', root, CROWN[0] + OX, CROWN[1], 0, HEAD);
  root.updateMatrixWorld(true);
  const hub = V(FH[0] + OX, FH[1], 0).applyMatrix4(fork.matrixWorld.clone().invert());
  const frontWheel = bone('frontWheel', fork, hub.x, hub.y, 0, -HEAD);       // its axes level again, so it spins about z
  const rearWheel = bone('rearWheel', root, RH[0] + OX, RH[1], 0);
  const crank = bone('crank', root, BB[0] + OX, BB[1], 0);
  const pedalL = bone('pedalL', crank, -CRANK, 0, -PEDAL_Z), pedalR = bone('pedalR', crank, CRANK, 0, PEDAL_Z);
  const bones = [root, fork, frontWheel, rearWheel, crank, pedalL, pedalR];
  root.updateMatrixWorld(true);
  const inverses = bones.map(b => b.matrixWorld.clone().invert());
  return { bones, inverses, root, rest: { fork: fork.quaternion.clone() } };
}

// ---------------------------------------------------------------- material

let decalMap = null;
// Draw the label typeset in the simulator. No downloaded logos or QR codes.
function rentalMark() {
  if (!globalThis.document || new URLSearchParams(location.search).get('marks') === '0') return emptyDecal();
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 288;
  const c = canvas.getContext('2d');
  c.fillStyle = '#fff';
  c.font = 'bold 128px Arial, sans-serif';
  c.textAlign = 'center';
  // 0.28 m wide × 0.08 m tall rear decal, capitals approximately 50 mm.
  for (const baseline of [106, 250]) c.fillText('myRadl', 256, baseline, 488);
  const mark = new THREE.CanvasTexture(canvas);
  mark.anisotropy = 4;
  mark.colorSpace = THREE.SRGBColorSpace;
  return mark;
}
const emptyDecal = () => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); t.needsUpdate = true; return t; };

/**
 * The bike's material: colour, roughness and metalness per vertex; a dither mask (screen-space noise that changes every
 * frame, so TRAA blends it into a soft fade) for the dissolve, the spoke disc, the kickstand and the decals.
 * u: { fade (1 shown .. 0 gone), spin (0 spokes .. 1 disc), stand (1 down .. 0 folded) } uniforms.
 */
export function bikeMaterial(u) {
  decalMap ??= texture(rentalMark());
  const m = new THREE.MeshStandardNodeMaterial();
  inkTag(m, INK.hero);                     // look B: drawn like the player (src/look/ink.js)
  const am = attribute('aM', 'vec4'), kind = am.z;
  const is = k => kind.greaterThan(k - 0.5).and(kind.lessThan(k + 0.5));
  const decal = decalMap.sample(attribute('uv', 'vec2'));
  m.colorNode = select(is(KIND.decal), decal.rgb, attribute('color', 'vec3'));
  m.roughnessNode = am.x;
  m.metalnessNode = am.y;
  // interleaved gradient noise, moved on by the golden ratio every frame
  const px = screenCoordinate.xy;
  const noise = fract(fract(dot(px, vec2(0.06711056, 0.00583715))).mul(52.9829189).add(float(frameId).mul(0.6180339)));
  const show = select(is(KIND.spokes), float(1).sub(u.spin),
    select(is(KIND.disc), u.spin.mul(0.16),
      select(is(KIND.standDown), u.stand,
        select(is(KIND.standUp), float(1).sub(u.stand),
          select(is(KIND.decal), select(decal.a.greaterThan(0.5), float(1), float(0)), float(1))))));
  m.maskNode = noise.lessThan(show.mul(u.fade));
  return m;
}

/** Lettering for every bike: an RGBA texture (panel lettering in its lower half, the front panel's in the upper half). */
export function bikeDecals(tex) { decalMap ??= texture(emptyDecal()); decalMap.value = tex ?? emptyDecal(); }

// ---------------------------------------------------------------- posing

/** Turn the bones for a steering angle (right positive), wheel angles and a crank angle (radians). */
export function poseBones(bones, rest, { steer = 0, spinF = 0, spinR = 0, crank = 0 }) {
  const [, fork, frontWheel, rearWheel, crankB, pedalL, pedalR] = bones;
  fork.quaternion.copy(rest.fork).multiply(_q.setFromAxisAngle(_y, -steer));
  frontWheel.rotation.z = -HEAD - spinF;
  rearWheel.rotation.z = -spinR;
  crankB.rotation.z = -crank;
  pedalL.rotation.z = pedalR.rotation.z = crank;
}

/**
 * A bike standing still, posed and placed once, as plain (unskinned) geometry: for the parked bikes at the stations.
 * The parts a parked bike never shows (the folded kickstand, the spoke disc) are left out.
 * p: { x, y, z, yaw, lean, steer, crank }
 */
export function parkedGeometry(far, p) {
  const src = bikeGeometry(far), { bones, inverses, root, rest } = bikeBones();
  poseBones(bones, rest, { steer: p.steer ?? 0, crank: p.crank ?? 0, spinF: p.spinF ?? 0, spinR: p.spinR ?? 0 });
  root.updateMatrixWorld(true);
  const place = new THREE.Matrix4().compose(V(p.x, p.y, p.z), new THREE.Quaternion().setFromEuler(_e.set(p.lean ?? 0, Math.PI / 2 - p.yaw, 0, 'YZX')), V(1, 1, 1));
  const mats = bones.map((b, i) => place.clone().multiply(b.matrixWorld).multiply(inverses[i]));
  const nmats = mats.map(m => new THREE.Matrix3().getNormalMatrix(m));
  const pos = src.attributes.position, nor = src.attributes.normal, si = src.attributes.skinIndex, am = src.attributes.aM;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const b = si.getX(i);
    v.fromBufferAttribute(pos, i).applyMatrix4(mats[b]); pos.setXYZ(i, v.x, v.y, v.z);
    v.fromBufferAttribute(nor, i).applyMatrix3(nmats[b]).normalize(); nor.setXYZ(i, v.x, v.y, v.z);
  }
  src.deleteAttribute('skinIndex'); src.deleteAttribute('skinWeight');
  // keep the triangles of the parts a parked bike shows
  const idx = src.index.array, keep = [];
  const hidden = new Set([KIND.standUp, KIND.disc]);
  for (let t = 0; t < idx.length; t += 3) if (!hidden.has(Math.round(am.getZ(idx[t])))) keep.push(idx[t], idx[t + 1], idx[t + 2]);
  src.setIndex(keep);
  // Posing above writes world coordinates into the attribute arrays. A
  // standalone parked bike can no longer use the template's origin bounds.
  src.boundingBox = src.boundingSphere = null;
  return src;
}

// ---------------------------------------------------------------- the rideable bike

const _q = new THREE.Quaternion(), _y = V(0, 1, 0), _e = new THREE.Euler();

/**
 * The bike in the scene: both levels of detail on one skeleton, posed every frame from the bike's body.
 *   const model = new BikeModel(); scene.add(model.group);
 *   model.pose({ x, y, z, yaw, pitch, lean, steer, spinF, spinR, crank }); model.update(camera)
 */
export class BikeModel {
  constructor() {
    this.u = { fade: uniform(1), spin: uniform(0), stand: uniform(1) };
    this.material = bikeMaterial(this.u);
    const { bones, inverses, root, rest } = bikeBones();
    Object.assign(this, { bones, root, rest });
    this.skeleton = new THREE.Skeleton(bones, inverses);
    this.group = new THREE.Group();
    this.group.name = 'bike';
    this.group.add(root);
    this.lods = [false, true].map(far => {
      const g = bikeGeometry(far), mesh = new THREE.SkinnedMesh(g, this.material);
      mesh.bind(this.skeleton, new THREE.Matrix4());
      mesh.boundingSphere = new THREE.Sphere(V(0, 0.6, 0), 1.25);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.name = `bike-${far ? 'far' : 'near'}`;
      mesh.visible = !far;
      this.group.add(mesh);
      return { mesh, triangles: g.index.count / 3 };
    });
    this.triangles = this.lods.map(l => l.triangles);
  }

  /**
   * Pose the bike: where it stands (the middle between the contacts, on the ground), its yaw (compass, radians), pitch
   * (nose up), lean (right side down), steering, wheel and crank angles.
   */
  pose({ x, y, z, yaw, pitch = 0, lean = 0, steer = 0, spinF = 0, spinR = 0, crank = 0 }) {
    const g = this.group;
    g.position.set(x, y, z);
    g.rotation.copy(_e.set(lean, Math.PI / 2 - yaw, pitch, 'YZX'));
    poseBones(this.bones, this.rest, { steer, spinF, spinR, crank });
  }

  /** The level of detail for the camera's distance; the spoke disc by speed; call before drawing. */
  update(camera, speed = 0) {
    const d = camera.position.distanceTo(this.group.position);
    const far = d > LOD_FAR;
    this.lods[0].mesh.visible = !far && this.group.visible;
    this.lods[1].mesh.visible = far && this.group.visible;
    this.u.spin.value = THREE.MathUtils.smoothstep(speed, 2.5, 4);
  }

  /** World position of a bone (after pose and the group's matrices are up to date). */
  bonePosition(name, out = new THREE.Vector3()) { return this.bones[B[name]].getWorldPosition(out); }
}
