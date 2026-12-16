// Public exterior details on autumn LoD2 chunks. One near batch per tile and a
// separate persistent skin on the weather tower. Authored in world metres.
import * as T from 'three/webgpu';
import { attribute, cameraWorldMatrix, fract, positionLocal, sin, smoothstep, time, uv, vec3 } from 'three/tsl';
import { windUniforms } from '../look/wind.js';
import { siteID, frontages, joinElevations } from './citySites.js';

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

// Short, monoline lettering. Paths on a 6 x 8 grid, traced directly onto
// either a planar elevation or the cylindrical fascia. No font or texture load.
const letters = {
  X: '0068 0860',
  K: '0008 0368 2360',
  Y: '083468 3430',
  '&': '605318072848572500105665',
  A: '003860 1353',
  B: '00084867655404 5463615000',
  C: '671807011060',
  D: '00084866624000',
  E: '68080060 0454',
  F: '000868 0454',
  G: '671807011050616434',
  H: '0008 6068 0464',
  I: '3038',
  L: '080060',
  M: '0008336860',
  N: '00086068',
  O: '071858676150100107',
  P: '00085867655404',
  R: '00085867655404 3460',
  S: '675818070514546361501001',
  T: '0868 3830',
  U: '080110506168',
};
function inscription(batch, p, word, center, y, w, h, depth, t, paint) {
  const pitch = w / word.length;
  for (let i = 0; i < word.length; i++) {
    if (word[i] === ' ') continue;
    const origin = center - w / 2 + (i + 0.5) * pitch;
    for (const path of letters[word[i]].split(' ')) {
      for (let j = 2; j < path.length; j += 2) {
        const x = origin + (Number(path[j - 2]) - 3) * pitch * 0.117,
          a = y + (Number(path[j - 1]) * h) / 8,
          u = origin + (Number(path[j]) - 3) * pitch * 0.117,
          b = y + (Number(path[j + 1]) * h) / 8;
        const d = (t * 0.5) / Math.hypot(u - x, b - a);
        const dx = (u - x) * d,
          dy = (b - a) * d;
        // A small overrun closes the joins where two strokes meet.
        const end = (x, y, k, l) => p(x + dx * k - dy * l, y + dy * k + dx * l, depth);
        batch.quad(end(x, a, -0.55, -1), end(u, b, 0.55, -1), end(u, b, 0.55, 1), end(x, a, -0.55, 1), paint);
      }
    }
  }
}

// Photo 5701_0. Circle fitted to the eleven LoD2 terrace chords. Leave the
// existing collision roof at 10.22 m and wrap its outward edge in masonry.
function terrace(out) {
  const cx = 162.45,
    cz = -88.94,
    r = 8.85;
  const p = (u, y, d) => [cx + (r + d) * Math.cos(u / r), y, cz - (r + d) * Math.sin(u / r)];
  const strip = (a, b, y, h, d, color) => out.quad(p(a, y, d), p(b, y, d), p(b, y + h, d), p(a, y + h, d), color);
  const half = 14.1,
    count = 64,
    pitch = (half * 2) / count;
  for (let i = 0; i < count; i++) {
    const a = -half + pitch * i,
      b = a + pitch;
    const ledge = (y, d, e, color) => out.quad(p(a, y, d), p(b, y, d), p(b, y, e), p(a, y, e), color);
    strip(a, b, 10.1, 1.58, 0.035, 0xab9f90);
    strip(b, a, 10.1, 1.58, -0.22, 0x897e73);
    ledge(11.68, 0.08, -0.24, zinc);
    strip(a, b, 11.67, 0.059, 0.08, slate);
    ledge(9.71, -0.18, 0.87, slate);
    ledge(10.09, 0.87, -0.18, 0x7f8280);
    strip(a, b, 9.71, 0.38, 0.87, 0x494647);
    strip(a, b, 7.58, 0.08, 0.115, cap);
    // Offset every other course. Edge joints disappear into the return.
    for (let j = 0; j < 7; j++) {
      const left = Math.max(-half, a - 0.5 * (j % 2) * pitch);
      strip(left + 0.008, left + pitch - 0.008, 10.12 + j * 0.226, 0.213, 0.053, (i * 3 + j) % 7 === 0 ? 0x958879 : 0x9d8e80);
    }
  }
  inscription(out, p, 'MUNICH INSTITUTE OF BIOMEDICAL ENGINEERING', 0, 9.79, 11.8, 0.207, 0.89, 0.029, white);
  // The wired crown and climbers are provided by autumn/planting.js.
  // Returns between the semicircle and the flat east wall.
  for (const [u, x] of [
    [-half, 158.5],
    [half, 160.8],
  ]) {
    const [ex, , ez] = p(u, 10.1, 0);
    out.frame(x, ez).box((ex - x) / 2, 10.1, ex - x, 1.58, -0.125, 0.125, 0x9d8e80);
  }
}

function lectureFront(out, { w, x, z, tx, tz }) {
  const { box } = out.frame(x, z, tx, tz);
  // Eleven upper panes, the continuous shadow line and the dark entry bank.
  const graphite = 0x2a292b;
  for (let i = 0; i <= 11; i++) box((w * i) / 11, 9.51, i === 0 || i === 11 ? 0.38 : 0.31, 2.57, -0.026, 0.108, graphite);
  box(w / 2, 9.44, w, 0.105, -0.027, 0.16, graphite);
  box(w / 2, 12.03, w, 0.105, -0.027, 0.16, graphite);
  for (let i = 0; i <= 5; i++) box(8.58 + i * 2.412, 5.4, 0.109, 2.88, -0.03, 0.105, graphite);
  box(14.61, 8.22, 12.26, 0.121, -0.03, 0.17, graphite);
}

function technologyFront(out, { x, z, w, tx, tz }) {
  const { p, box } = out.frame(x, z, tx, tz);
  for (let i = 1; i < 54; i++) box((i * w) / 54, 21.52, 0.022, 1.44, 0.02, 0.055, 0x888b8d);
  inscription(out, p, 'TUM', 59.38, 21.86, 2.07, 0.75, 0.112, 0.156, 0x005987);
  inscription(out, p, 'SIEMENS', 66.1, 21.82, 6.45, 0.84, 0.132, 0.179, 0x007e80);
  // The actual canopy is in LoD2. Its slim white edge and the footings below
  // are visible in 5932_0, with dark, recessed glazing between them.
  box(54.42, 9.36, 38.2, 0.25, 2.21, 2.55, white);
  for (const u of [36.23, 71.25]) box(u, 4.42, 0.25, 4.95, 2.15, 2.4, cap);
  for (let i = 1; i < 12; i++) box(i * 2.89, 4.57, 0.055, 5.47, 0.018, 0.1, cap);
}

function labsFront(out, { x, z, w, tx, tz }, side) {
  const { p, box } = out.frame(x, z, tx, tz);
  const band = (y, h, d, color) => box(w / 2, y, w, h, -0.093, d, color);
  const fin = (u, y, h, d, t) => {
    const a = u - t / 2,
      b = u + t / 2,
      r = -0.076;
    out.quad(p(a, y, d), p(b, y, d), p(b, y + h, d), p(a, y + h, d), white);
    out.quad(p(a, y, r), p(a, y, d), p(a, y + h, d), p(a, y + h, r), 0xcacdd2);
    out.quad(p(b, y, d), p(b, y, r), p(b, y + h, r), p(b, y + h, d), 0xd2d4d8);
  };
  const exposed = u => side === 0 || side === 3 || (side === 1 && u < 23.3) || (side === 2 && u > 53);
  for (let i = 0; i <= 7; i++) {
    const u = (w * (i + 0.25)) / 7.5;
    if (exposed(u)) box(u, 5.77, 0.49, 4.63, -0.085, 0.46, white);
  }
  band(10.4, 1.7, 0.42, white);
  for (const y of [15.14, 22.94]) band(y, 0.52, 0.094, 0x263344);
  band(18.7, 1.2, 0.43, white);
  band(26.7, 3.87, 0.12, white);
  // Twenty-two bays of paired shades on the lower storeys, twice as many
  // fins above. Folded crown panels catch the light even from across campus.
  for (let i = 0; i < 44; i++) {
    const a = (i * w) / 44,
      b = ((i + 1) * w) / 44;
    if (!(i % 2)) fin(a, 12.1, 6.6, 0.396, 0.114);
    fin(a, 19.9, 6.8, 0.347, 0.097);
    out.quad(p(a, 26.7, 0.27), p(b, 26.7, 0.127), p(b, 30.57, 0.127), p(a, 30.57, 0.27), white);
    out.quad(p(a, 26.7, 0.127), p(a, 26.7, 0.27), p(a, 30.57, 0.27), p(a, 30.57, 0.127), cap);
  }
  band(30.57, 0.084, 0.307, white);
  if (side !== 0) return;
  // From the public forecourt this is the left end of the crown.
  box(7.85, 27.47, 11.63, 2.47, 0.225, 0.34, 0x273b50);
  out.quad(p(2.12, 27.57, 0.366), p(5.3, 27.57, 0.366), p(7.7, 29.84, 0.366), p(2.12, 29.84, 0.366), 0x157ab3);
  inscription(out, p, 'SAP', 4.26, 27.99, 3.54, 1.37, 0.41, 0.226, white);
  inscription(out, p, 'TUM', 10.91, 27.89, 4.48, 1.6, 0.421, 0.302, 0x1471a5);
  // The white geometric window film is confined to the cafe end.
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 46; i++) {
      const u = 0.47 + i * 0.468,
        y = 6.9 + j * 0.35;
      if ((i * 3 + j * 5) % 11 < 4 || Math.abs((u - 2.02) % 8.08) < 0.31) continue;
      out.quad(p(u, y, 0.08), p(u + 0.39, y, 0.08), p(u + 0.14, y + 0.289, 0.08), p(u + 0.09, y + 0.289, 0.08), 0xd4dedf);
    }
}

// The southern computing hall in the June 2022 Commons photograph has no
// clerestory. A continuous aluminium skin wraps the warm brick base.
function computingHall(out) {
  const { p, box } = out.frame(358.7, 60.27, 0.9744, 0.2248);
  const panel = (a, b, y, h, d, c) => out.quad(p(a, y, d), p(b, y, d), p(b, y + h, d), p(a, y + h, d), c);
  panel(0.03, 26.61, 4.92, 7.53, 0.1, 0x939fa1);
  for (let i = 0; i < 20; i++) {
    const u = i * 1.33,
      y = i < 9 ? 4.92 : 8.61;
    panel(
      u + 0.012,
      u + 1.317,
      y,
      12.42 - y,
      0.121,
      i < 4 ? [0x638dad, 0x81b6c5, 0x4995bf, 0x60b5cb][i] : i % 3 ? 0xbcc5c6 : 0xb8c1c3,
    );
  }
  panel(11.98, 26.61, 4.9, 3.55, 0.14, 0xd4a885);
  for (let j = 0; j < 39; j++)
    for (let i = 0; i < 52; i++) {
      const seed = (i * 41 + j * 67 + i * j) % 97;
      if (seed > 14) continue;
      const a = 12.02 + i * 0.277 + (j % 2) * 0.134;
      panel(a, a + 0.26, 4.92 + j * 0.09, 0.073, 0.15, seed % 2 ? 0xc38b60 : 0xe1b793);
    }
  box(13.3, 8.48, 26.6, 0.083, 0.05, 0.22, slate);
  box(13.3, 12.37, 26.6, 0.12, 0.02, 0.23, cap);
  const green = 0x007e68;
  panel(20.7, 22.64, 10.26, 1.93, 0.155, green);
  inscription(out, p, 'MPCDF', 21.67, 11.44, 1.69, 0.36, 0.19, 0.04, white);
  inscription(out, p, 'MAX PLANCK', 23.19, 9.52, 5.75, 0.48, 0.184, 0.073, green);
  inscription(out, p, 'COMPUTING & DATA FACILITY', 21.86, 8.86, 8.39, 0.38, 0.184, 0.041, green);
  // Raised housing across the two halls from the laser survey.
  const plant = out.frame(374.8, 50.1, 0.9744, 0.2248);
  plant.box(0, 11.58, 12.25, 3.58, -2.14, 2.14, 0x536771);
  for (let j = 0; j < 8; j++) plant.box(0, 12.7 + j * 0.32, 12.31, 0.064, -2.2, 2.2, 0x72858c);
  plant.box(0, 15.16, 12.39, 0.13, -2.26, 2.26, cap);
}

// Pale concrete grid on the early halls, fine panel joints on the new ones.
// Only the long elevations between the existing stepped corners are covered.
function libraryWall(out, frame, w, y, early) {
  const { p, box } = frame;
  const panel = (a, b, h, t, d, c) => out.quad(p(a, h, d), p(b, h, d), p(b, h + t, d), p(a, h + t, d), c);
  const base = y - 0.35,
    eave = early ? 17.15 : 17.32;
  panel(0, w, base, eave - base, 0.051, early ? 0x929698 : 0xc2c3c4);
  const cols = early ? 3 : 6;
  for (let i = 0; i <= cols; i++) {
    const x = (i * w) / cols;
    box(x, base, early ? 0.36 : 0.093, eave - base, 0.018, 0.14, early ? white : 0x9b9d9f);
  }
  for (let j = 1; j <= 3; j++)
    box(w / 2, base + ((eave - base) * j) / 3 - 0.16, w, early ? 0.29 : 0.09, 0.013, 0.142, early ? white : 0x9b9d9f);
  if (early) {
    for (let i = 1; i < 3; i++) panel((w * i) / 3 + 0.26, (w * i) / 3 + 0.91, eave - 3.08, 2.82, 0.081, 0x454e56);
  } else {
    for (let i = 0; i < cols; i++) panel(((i + 0.61) * w) / cols, ((i + 0.98) * w) / cols, base, eave - base, 0.076, 0xa7a9ab);
  }
}

// Surveyed PV zones on the two west roofs. Test an expanded rectangle on the
// actual quantised roof triangles and reject occupied cells under taller plant.
function collectors(out, mesh, bid, id) {
  const sap = id === 108698296;
  if (!sap && id !== 108858948) return 0;
  const { aBid, position, normal, aFac } = mesh.geometry.attributes;
  const { x, z, tx, tz } = frontages[id][0];
  const s = mesh.scale.x,
    o = mesh.position,
    ix = mesh.geometry.index.array;
  const level = sap ? 28.31 : 23.03;
  const triangles = [],
    obstacles = [];
  const point = i => {
    const a = position.getX(i) * s + o.x - x,
      b = position.getZ(i) * s + o.z - z;
    return [a * tx + b * tz, b * tx - a * tz];
  };
  for (let i = 0; i < ix.length; i += 3) {
    const v = ix[i];
    if (aBid.getX(v) !== bid) continue;
    const h = position.getY(v) * s + o.y;
    if (h > level + 0.46) {
      obstacles.push(point(v));
      continue;
    }
    if (Math.abs(h - level) > 0.15 || normal.getY(v) < 0.99 || aFac.getW(v) % 4 !== 0) continue;
    const [u, a] = point(v),
      [v1, b] = point(ix[i + 1]),
      [v2, c] = point(ix[i + 2]);
    const d = (b - c) * (u - v2) + (v2 - v1) * (a - c);
    if (Math.abs(d) < 0.0001) continue;
    triangles.push((x, z) => {
      const r = ((b - c) * (x - v2) + (v2 - v1) * (z - c)) / d;
      const t = ((c - a) * (x - v2) + (u - v2) * (z - c)) / d;
      return r >= -1e-5 && t >= -1e-5 && r + t <= 1.00001;
    });
  }
  const { p } = out.frame(x, z, tx, tz);
  // Position v is negative toward the back from either front.
  const zones = sap
    ? [
        [4.8, 55, -11, -4.1],
        [5, 18, -54, -37],
      ]
    : [
        [6, 18, -36, -6],
        [60, 68, -39, -5],
      ];
  let count = 0;
  for (const [a, b, c, d] of zones)
    for (let u = a; u < b; u += 2.32)
      for (let v = c; v < d; v += 2.26) {
        if (obstacles.some(([x, z]) => Math.abs(u - x) < 3.54 && Math.abs(v - z) < 3.35)) continue;
        let ok = true;
        for (const x of [-3.34, 0, 3.34])
          for (const z of [-3, 0, 3]) {
            if (!triangles.some(inside => inside(u + x, v + z))) ok = false;
          }
        if (!ok) continue;
        const plane = (w, h, dy, color) => {
          const corner = (a, b) => p(u + a, level + 0.306 + b * (sap ? 0.18 : -0.18) + dy, v + b);
          out.quad(corner(-w, h), corner(w, h), corner(w, -h), corner(-w, -h), color);
        };
        plane(1.13, 0.804, 0, cap);
        plane(1.086, 0.764, 0.018, count % 4 ? 0x384c61 : 0x354558);
        plane(0.015, 0.764, 0.031, zinc);
        count++;
      }
  return count;
}

function frontage(out, id) {
  if (id === 5284430) terrace(out);
  if (id === 8486668) computingHall(out);
  if (!frontages[id]) return;
  frontages[id].forEach((face, i) => {
    if (id === 52738490) lectureFront(out, face);
    if (id === 108858948) technologyFront(out, face);
    if (id === 108698296) labsFront(out, face, i);
  });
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
  const stats = { pipes: 0, lamps: 0, plant: 0, buildings: 0, collectors: 0 };
  const touched = new Set();
  const site = new Map();
  for (const bid of new Set(ids)) {
    const id = siteID(info[bid]);
    site.set(bid, id);
    if (id === 8486667) tower(mesh, bid);
    else {
      skyline(out, id);
      frontage(out, id);
      stats.collectors += collectors(out, mesh, bid, id);
    }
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
    const early = id === 5284375 && w > 21 && w < 23,
      later = id === 5284502 && w > 35 && w < 37;
    if (early || later) libraryWall(out, frame, w, y, early);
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
    if (early || later || [8486668, 108180750, 108698296, 108858948, 52738490].includes(id)) continue;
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
  stats.surveyedVertices = joinElevations(mesh, site);
  const trim = out.finish(mesh, 'city-trim', 205);
  const steam = vapor(mesh, sources);
  return { trim, steam, stats };
}
