// Public exterior details on autumn LoD2 chunks. One near batch per tile and a
// separate persistent skin on the weather tower. Authored in world metres.
import * as T from 'three/webgpu';
import { attribute, cameraWorldMatrix, fract, positionLocal, sin, smoothstep, time, uv, vec3 } from 'three/tsl';
import { windUniforms } from '../look/wind.js';
import { siteID } from './citySites.js';

const zinc = 0x918e87,
  slate = 0x474e51,
  white = 0xe7e6df,
  cap = 0xbfc4c1;
const material = new T.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.74 });
const colors = new Map();

// Flat faces with true return edges. Separate vertices so a coping stays sharp.
function batch() {
  const pos = [],
    color = [],
    idx = [];
  function quad(a, b, c, d, paint) {
    if (!colors.has(paint)) colors.set(paint, new T.Color(paint).toArray());
    const i = pos.length / 3,
      rgb = colors.get(paint);
    pos.push(...a, ...b, ...c, ...d);
    color.push(...rgb, ...rgb, ...rgb, ...rgb);
    idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  function frame(x, z, tx = 1, tz = 0) {
    const p = (u, y, r) => [x + tx * u - tz * r, y, z + tz * u + tx * r];
    // Centred along u, bottom at y, nearest and farthest offsets in depth.
    const box = (u, y, w, h, r0, r1, paint) => {
      const a = u - w / 2,
        b = u + w / 2,
        t = y + h;
      const A = p(a, y, r1),
        B = p(b, y, r1),
        C = p(b, t, r1),
        D = p(a, t, r1);
      const E = p(a, y, r0),
        F = p(b, y, r0),
        G = p(b, t, r0),
        H = p(a, t, r0);
      quad(A, B, C, D, paint);
      quad(F, E, H, G, paint);
      quad(E, A, D, H, paint);
      quad(B, F, G, C, paint);
      quad(D, C, G, H, paint);
      quad(A, E, F, B, paint);
    };
    return { box, p };
  }
  function finish(tile, name, distance) {
    if (!idx.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new T.Mesh(g, material);
    m.name = name;
    m.receiveShadow = true;
    if (!distance) m.castShadow = true;
    attach(tile, m, distance);
    return m;
  }
  return { quad, frame, finish };
}

function attach(tile, m, distance) {
  const center = new T.Vector3(),
    g = m.geometry;
  g.computeBoundingSphere();
  center.copy(g.boundingSphere.center);
  g.translate(-center.x, -center.y, -center.z);
  let group = m;
  if (distance) {
    group = new T.LOD();
    group.name = m.name + '-range';
    group.addLevel(m, 0);
    group.addLevel(new T.Group(), distance + g.boundingSphere.radius, 0.06);
  }
  group.scale.setScalar(1 / tile.scale.x);
  group.position.copy(center).sub(tile.position).divideScalar(tile.scale.x);
  tile.add(group);
}

// A little warm air in cold weather, from ordinary, procedurally placed HVAC.
// Billboards rise and spread in world metres. Birth and death have zero alpha.
function vapor(tile, sources) {
  if (!sources.length) return;
  const g = new T.BufferGeometry(),
    coords = [],
    tex = [],
    offset = [],
    indices = [];
  for (const [x, y, z] of sources)
    for (let j = 0; j < 7; j++) {
      const i = coords.length / 3;
      for (const [u, v] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        coords.push(x, y, z);
        tex.push(u, v);
        offset.push(j / 7 + (x + z) * 0.11);
      }
      indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
  g.setIndex(indices);
  g.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(tex, 2));
  g.setAttribute('phase', new T.Float32BufferAttribute(offset, 1));
  const mat = new T.MeshBasicNodeMaterial({ color: 0xfaf7ef, transparent: true, depthWrite: false });
  const phase = attribute('phase', 'float'),
    age = fract(time.mul(0.31).add(phase));
  const r = uv().sub(0.5),
    size = age.mul(2.3).add(0.43);
  const drift = windUniforms.dir.mul(age.mul(age).mul(windUniforms.speed).mul(1.05));
  const wobble = sin(time.mul(2.1).add(phase.mul(13)))
    .mul(age)
    .mul(0.29);
  const center = positionLocal.add(vec3(drift.x.add(wobble), age.mul(3.35), drift.y.sub(wobble)));
  mat.positionNode = center.add(cameraWorldMatrix[0].xyz.mul(r.x.mul(size))).add(cameraWorldMatrix[1].xyz.mul(r.y.mul(size)));
  mat.opacityNode = smoothstep(0.04, 0.5, r.length())
    .oneMinus()
    .mul(sin(age.mul(Math.PI)))
    .mul(0.17);
  const m = new T.Mesh(g, mat);
  m.name = 'city-vapor';
  m.renderOrder = 2;
  attach(tile, m, 260);
  g.boundingSphere.radius += 16;
  return m;
}

// The published tower section and the laser rows are in docs/buildings/oskar-von-miller-turm.md.
// Taper the coarse interior proxy too, so no square corner pokes through the acrylic.
function tower(tile, bid) {
  const g = tile.geometry,
    ids = g.getAttribute('aBid').array,
    s = tile.scale.x,
    o = tile.position;
  const pos = g.getAttribute('position').clone();
  for (let i = 0; i < ids.length; i++)
    if (ids[i] === bid) {
      const x = pos.getX(i) * s + o.x,
        z = pos.getZ(i) * s + o.z,
        y = pos.getY(i) * s + o.y;
      const f = T.MathUtils.clamp((y - 8) / 45, 0, 1);
      const cx = -288.8,
        cz = 223.8;
      const u = (x - cx) * (x > cx ? 0.87 - 0.62 * f : 0.84),
        v = (z - cz) * (0.77 - 0.2 * f);
      const l = Math.max(1, Math.hypot(u / (u > 0 ? 10.6 - 7.5 * f : 3.3), v / (3.3 - 0.9 * f)));
      pos.setX(i, Math.round((cx + u / l - o.x) / s));
      pos.setZ(i, Math.round((cz + v / l - o.z) / s));
    }
  g.setAttribute('position', pos);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  const skin = batch(),
    { box } = skin.frame(-288.8, 223.8);
  const point = (y, j, lap = 0) => {
    const a = (2 * Math.PI * j) / 32,
      f = T.MathUtils.clamp((y - 8) / 45.2, 0, 1);
    const x = Math.cos(a),
      r = x < 0 ? 3.5 : 10.85 - f * 7.5;
    return [-288.8 + x * (r + lap), y, 223.8 + Math.sin(a) * (3.48 - 0.88 * f + lap)];
  };
  const ys = [
    5.55, 8, 9.6, 11.2, 12.9, 14.5, 16.25, 17.9, 19.55, 21.15, 22.8, 24.45, 26.2, 27.85, 29.5, 31.15, 32.8, 34.45, 36.1, 37.75, 39.4,
    41.25, 43, 44.65, 46.35, 48.05, 49.75, 51.58, 53.2,
  ];
  for (let j = 0; j < 32; j++) {
    for (let i = 1; i < ys.length; i++) {
      const a = ys[i - 1],
        b = ys[i] - 0.044,
        color = i === 1 ? 0xb2c9cc : (j + i) % 3 ? 0xdbe4e4 : 0xd9e1e2;
      skin.quad(point(a, j + 1, 0.04), point(a, j, 0.04), point(b, j), point(b, j + 1), color);
      skin.quad(point(b, j + 1), point(b, j), point(ys[i], j, 0.04), point(ys[i], j + 1, 0.04), 0x92a6ae);
    }
    if (j % 2 === 0) skin.quad(point(53.2, j + 2), point(53.2, j + 1), point(53.2, j), [-288.8, 53.2, 223.8], cap);
  }
  box(0, 53.2, 0.22, 16.8, -0.11, 0.11, slate);
  box(0, 66.4, 1, 0.22, -0.44, 0.44, cap);
  box(0.31, 66.62, 0.19, 1.56, -0.1, 0.1, slate);
  for (const [y, left, right] of [
    [11.3, -10, 15.4],
    [16.3, -10, 14.3],
    [26.3, -10, 13.2],
    [41.3, -12.7, 11.6],
  ]) {
    box((left + right) / 2, y, right - left, 0.14, -0.07, 0.07, slate);
    box(0, y, 0.14, 0.14, -8.25, 8.35, slate);
    for (const [x, z] of [
      [left, 0],
      [right, 0],
      [0, -8.25],
      [0, 8.35],
    ])
      box(x, y, 0.23, 0.47, z - 0.115, z + 0.115, slate);
  }
  return skin.finish(tile, 'city-weather-tower');
}

// Distinctive silhouettes measured in the laser survey and DOP20. These are
// visual shells on the existing solid roofs, not an alternative collision map.
function skyline(out, id) {
  const front = (x, z) => out.frame(x, z, 0.99, 0.141);
  function screen(x, z, w, d, y, h, color) {
    const { box } = front(x, z);
    box(0, y, w, h, -d / 2, d / 2, color);
    for (let i = 0.18; i < h; i += 0.29) box(0, y + i, w + 0.07, 0.057, -d / 2 - 0.055, d / 2 + 0.055, 0x697b80);
    box(0, y + h, w + 0.12, 0.09, -d / 2 - 0.1, d / 2 + 0.1, cap);
  }
  if (id === 5284429) screen(78, -98, 18, 3.8, 13.85, 3.9, 0x99a9b0);
  if (id === 5284430) screen(133, -93, 35, 3.9, 13.85, 3.25, 0x99a9b0);
  if (id === 52738490) {
    for (const [x, z, w, top] of [
      [82, -29.3, 12, 16.9],
      [81, -23.8, 13, 16.5],
    ]) {
      const { box } = front(x, z);
      box(0, 14.4, w, top - 14.4, -2, 2, 0xb5c3c6);
      for (let u = -w * 0.4; u < w * 0.45; u += 2.2) box(u, top, 0.26, 0.065, -2.03, 2.03, slate);
    }
  }
  if (id === 108180750) {
    const { box, p } = front(-411.4, -221.8);
    box(6, 23.1, 12, 1.3, -24, 0, slate);
    for (let j = 0; j < 6; j++) {
      const a = -j * 4,
        b = a - 4;
      out.quad(p(0, 24.4, a), p(12, 24.4, a), p(12, 25, b), p(0, 25, b), 0x92acb2);
      out.quad(p(12, 24.4, b), p(0, 24.4, b), p(0, 25, b), p(12, 25, b), 0x566e72);
      box(6, 24.96, 12, 0.09, b - 0.07, b + 0.07, white);
    }
    const west = front(-419.8, -218.4);
    west.box(3.55, 23.35, 7.1, 3.45, -83.5, 0, 0x3e474b);
    for (let j = 0; j < 10; j++) west.box(3.55, 24 + j * 0.31, 7.19, 0.06, -83.6, 0.1, slate);
  }
  // The actual pack has gabled roofs on these buildings. Run a folded
  // sheet-metal cap between the two surveyed ridge points on each one.
  const ridge = {
    5284438: [364.5, -273.8, 414.6, -266.7, 9.2],
    5323186: [635.7, 94.5, 647.2, 44.5, 12.6],
    5323188: [647.6, 44.5, 658, -0.2, 12.7],
    5323182: [624.1, 145, 633.5, 104.5, 12.7],
  }[id];
  if (ridge) {
    const [x, z, u, v, y] = ridge,
      w = Math.hypot(u - x, v - z);
    const { box } = out.frame(x, z, (u - x) / w, (v - z) / w);
    box(w / 2, y - 0.09, w, 0.17, -0.22, 0.22, cap);
    box(w / 2, y + 0.08, w, 0.07, -0.086, 0.086, white);
  }
  // Light wells on the computer hall's south roof.
  if (id === 8486668) {
    const { box } = out.frame(360, 58, 0.974, 0.226);
    for (let j = 0; j < 4; j++) {
      box(5 + j * 5.2, 12.1, 1.9, 0.45, -3.35, -2, cap);
      box(5 + j * 5.2, 12.55, 1.68, 0.09, -3.25, -2.1, 0x8eaaaf);
    }
  }
}

function accent(id, frame, w, y, top) {
  const { box } = frame;
  const band = (at, h, r, color) => box(w / 2, at, w, h, -0.025, r, color);
  if (id === 52738490) {
    band(top - 0.16, 0.24, 0.14, cap);
    band(top - 0.24, 0.08, 0.105, slate);
  } else if (id === 5284429 || id === 5284430) {
    band(7.84, 0.32, 0.13, white);
    band(top - 0.12, 0.15, 0.13, white);
  } else if (id === 108180750) {
    const tint = 0xbcb8aa;
    for (const at of [10.83, 14.83, 18.83, 22.72]) if (top > at) band(at, 0.22, 0.21, tint);
    const bays = Math.round(w / 8.25);
    for (let j = 0; j <= bays; j++) box((w * j) / bays, y, 0.23, top - y, -0.035, 0.25, tint);
  } else if (id === 108698296 && top > 27 && w > 7) {
    const fins = (bay, at, h, depth, t) => {
      const count = Math.round(w / bay);
      for (let j = 0; j < count; j++) box(((j + 0.5) * w) / count, at, t, h, -0.04, depth, white);
    };
    fins(8.1, y, Math.max(0.5, 10.4 - y), 0.44, 0.45);
    band(10.4, 1.7, 0.42, white);
    fins(2.7, 12.1, 6.6, 0.4, 0.11);
    band(18.7, 1.2, 0.43, white);
    fins(1.35, 19.9, 6.8, 0.37, 0.11);
    band(26.7, 3.8, 0.11, white);
    fins(1.35, 26.7, 3.8, 0.24, 0.18);
    band(30.5, 0.15, 0.32, white);
  } else if (id === 108858948 && top > 21) {
    for (let j = 0; j < 4; j++) band(10.2 + j * 3.95, 0.072, 0.054, cap);
    band(10.01, 0.22, 0.33, white);
  } else if (id === 5284559) {
    for (let j = 1; j <= 2; j++) if (top > y + j * 4.2) band(y + j * 4.2, 0.21, 0.17, cap);
  } else if ([5323132, 5323139, 5284485, 5284478, 5284443, 5284452, 5284455, 8486670, 108180785, 108180786, 108180787].includes(id)) {
    // Only the silhouettes and module edges are known here. No signage.
    band(top - 0.42, 0.29, 0.15, cap);
    band(top - 0.5, 0.08, 0.14, slate);
    if (w > 12 && top - y > 6) {
      const n = Math.ceil(w / 8);
      for (let j = 1; j < n; j++) box((j * w) / n, y, 0.135, top - y - 0.5, -0.02, 0.105, zinc);
    }
  } else if ([5284375, 5284502, 5284516, 5284438, 5284441, 8486668, 8486872].includes(id)) {
    band(top - 0.12, 0.15, 0.13, cap);
  }
}

// The original vertex order survives both streaming and BVH construction, which
// reorders only the triangle indices. Locate simple ground-level elevations by
// their paired low corners; derive the tangent from positions, not int8 normals.
export function detailCity(mesh, info, terrain, entrances = []) {
  const { position, normal, aFac, aBid } = mesh.geometry.attributes;
  const scale = mesh.scale.x,
    o = mesh.position,
    ids = aBid.array;
  const out = batch(),
    sources = [],
    vents = new Set();
  const stats = { pipes: 0, lamps: 0, plant: 0, buildings: 0 };
  const touched = new Set();
  const site = new Map();
  for (const bid of new Set(ids)) {
    const id = siteID(info[bid]);
    site.set(bid, id);
    if (id === 8486667) tower(mesh, bid);
    else skyline(out, id);
  }
  const X = i => o.x + position.getX(i) * scale,
    Y = i => o.y + position.getY(i) * scale,
    Z = i => o.z + position.getZ(i) * scale;
  const F = aFac.array;
  for (let i = 0; i < ids.length; i++) {
    const a = 4 * i;
    if (F[a] !== 0 || F[a + 2] <= 0) continue;
    const bid = ids[i],
      b = info[bid],
      id = site.get(bid),
      tag = F[a + 3],
      kind = tag % 4;
    if (id === 8486667 || b.area < 55 || b.height < 2.8) continue;
    // In bake/mesh.mjs each air handler is four consecutive metal sides
    // followed by a horizontal cap. This excludes parapets and lift housings.
    if (
      kind === 3 &&
      i >= 16 &&
      i + 3 < ids.length &&
      normal.getY(i) > 0.99 &&
      normal.getY(i - 1) === 0 &&
      ids[i - 16] === bid &&
      F[a - 61] === tag &&
      F[a - 1] === tag &&
      F[a + 15] === tag
    ) {
      const x = (X(i) + X(i + 2)) / 2,
        y = Y(i),
        z = (Z(i) + Z(i + 2)) / 2;
      const dx = X(i + 1) - X(i),
        dz = Z(i + 1) - Z(i),
        w = Math.hypot(dx, dz),
        d = Math.hypot(X(i + 3) - X(i), Z(i + 3) - Z(i));
      if (w < 1 || d < 0.8 || w > 3.5 || d > 4.3) continue;
      const { box, p } = out.frame(x, z, dx / w, dz / w);
      const blade = (u, h, r, paint) => out.quad(p(u - r, h, 0.35), p(u + r, h, 0.35), p(u + r, h, -0.35), p(u - r, h, -0.35), paint);
      blade(0, y + 0.024, 0.39, slate);
      for (let k = -2; k <= 2; k++) blade(k * 0.145, y + 0.046, 0.031, zinc);
      stats.plant++;
      if (!vents.has(id) && [108858948, 52738490, 21214943, 5284516].includes(id) && y > b.ground + b.height - 0.3) {
        box(0, y, 0.48, 0.86, -0.24, 0.24, cap);
        box(0, y + 0.86, 0.57, 0.11, -0.285, 0.285, slate);
        sources.push([x, y + 0.97, z]);
        vents.add(id);
      }
      continue;
    }
    if (kind !== 1 || F[a + 1] >= 0 || tag < 4 * 8 * 3) continue;
    let j = i;
    for (let k = Math.max(i - 5, 0); k <= Math.min(i + 5, ids.length - 1); k++) {
      if (
        ids[k] === bid &&
        F[k * 4] === F[a + 2] &&
        F[k * 4 + 1] < 0 &&
        F[k * 4 + 3] === tag &&
        F[k * 4 + 2] === F[a + 2] &&
        normal.getX(k) === normal.getX(i) &&
        normal.getZ(k) === normal.getZ(i)
      ) {
        j = k;
        break;
      }
    }
    const x = X(i),
      z = Z(i),
      dx = X(j) - x,
      dz = Z(j) - z,
      w = Math.hypot(dx, dz);
    if (w < 4.2) continue;
    const tx = dx / w,
      tz = dz / w,
      frame = out.frame(x, z, tx, tz),
      { box, p } = frame;
    const top = b.ground + Math.floor(tag / 4) / 8;
    const ground = u => terrain.heightAt(x + tx * u, z + tz * u);
    const y = ground(w / 2);
    if (top < y + 2.6 || Math.abs(y - b.ground) > 4) continue;
    touched.add(bid);
    accent(id, frame, w, y, top);
    const doors = [];
    for (let e = 0; e < entrances.length; e += 6) {
      const ex = entrances[e] - x,
        ez = entrances[e + 2] - z,
        u = tx * ex + tz * ez;
      if (u < 0 || u > w || Math.abs(tx * ez - tz * ex) > 0.38) continue;
      const width = entrances[e + 5] / 2;
      doors.push([u, width]);
      const at = u + width + 0.34 < w - 0.18 ? u + width + 0.34 : u - width - 0.34;
      if (at < 0.15 || at > w - 0.15) continue;
      const foot = entrances[e + 1];
      box(at, foot + 1.86, 0.19, 0.4, -0.01, 0.11, slate);
      box(at, foot + 1.91, 0.158, 0.29, 0.11, 0.17, 0xf5dfb5);
      box(at, foot + 2.2, 0.22, 0.06, 0.02, 0.2, slate);
      stats.lamps++;
    }
    if ([108180750, 108698296, 108858948, 52738490].includes(id)) continue;
    if (w < 7) continue;
    // Subdivide into spans around 15 m. A crimped zinc channel and dark shoe
    // instead of hundreds of separate cylinders. Keep mapped doors unobstructed.
    const n = Math.max(1, Math.round(w / 15));
    for (let k = 0; k < n; k++) {
      const u = 0.49 + (w * k) / n;
      if (doors.some(([at, r]) => Math.abs(u - at) < r + 0.88)) continue;
      const foot = ground(u) - 0.06;
      if (top - foot < 2.8) continue;
      const path = [
        [-0.075, 0.01],
        [-0.059, 0.118],
        [0.059, 0.118],
        [0.075, 0.01],
      ];
      for (let l = 0; l < 3; l++) {
        const [u0, d0] = path[l],
          [u1, d1] = path[l + 1];
        out.quad(p(u + u0, foot, d0), p(u + u1, foot, d1), p(u + u1, top, d1), p(u + u0, top, d0), l === 1 ? cap : zinc);
      }
      out.quad(
        p(u - 0.085, foot, 0.14),
        p(u + 0.085, foot, 0.14),
        p(u + 0.085, foot + 0.63, 0.14),
        p(u - 0.085, foot + 0.63, 0.14),
        slate,
      );
      stats.pipes++;
    }
  }
  stats.buildings = touched.size;
  const trim = out.finish(mesh, 'city-trim', 205);
  const steam = vapor(mesh, sources);
  return { trim, steam, stats };
}
