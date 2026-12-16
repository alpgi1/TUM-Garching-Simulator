// Original cutout leaves, drawn once at startup. The branch and card use the same
// world-space gust. The leaf tips receive a faster, lower amplitude flutter.
import { night } from '../look/evening.js';
import * as T from 'three/webgpu';
import { attribute, vec3, sin, time, deltaTime, positionLocal, positionPrevious, cameraPosition, positionWorld, normalize, dot } from 'three/tsl';
import { windUniforms, gustAt, windNow } from '../look/wind.js';
import { skyUniforms } from '../look/sky.js';
import { graphics } from '../look/style.js';
import { random } from './shapes.js';

function leafMap(lobed) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  c.translate(64, 64);
  const blade = new Path2D();
  blade.moveTo(0, 43);
  const contour = lobed
    ? [
        [-16, 46],
        [-14, 39],
        [-34, 40],
        [-31, 27],
        [-59, 15],
        [-48, 8],
        [-57, -14],
        [-29, -8],
        [-35, -29],
        [-16, -22],
        [-13, -46],
        [-7, -41],
        [0, -62],
      ]
    : [
        [-23, 43],
        [-42, 30],
        [-53, 8],
        [-50, -8],
        [-27, -35],
        [0, -61],
      ];
  for (const [x, y] of contour) blade.lineTo(x, y);
  for (const [x, y] of [...contour].reverse()) blade.lineTo(-x, y);
  blade.closePath();
  const grad = c.createLinearGradient(-53, 42, 37, -52);
  grad.addColorStop(0, '#a26e43');
  grad.addColorStop(0.4, '#e1cf9e');
  grad.addColorStop(0.65, '#fff6dc');
  grad.addColorStop(1, '#ffecbd');
  c.fillStyle = grad;
  c.fill(blade);
  c.lineWidth = 2.7;
  c.strokeStyle = '#e3c18d';
  c.beginPath();
  c.moveTo(-2, 62);
  c.lineTo(1, -52);
  c.stroke();
  c.save();
  c.clip(blade);
  c.lineWidth = 1.6;
  c.strokeStyle = '#7153317a';
  for (const s of [-1, 1])
    for (let j = 0; j < 5; j++) {
      const y = 36 - 17 * j;
      c.beginPath();
      c.moveTo(0, y);
      c.quadraticCurveTo(s * 21, y - 9, s * (53 - j * 6), y - 37);
      c.stroke();
    }
  c.restore();
  // Extend the leaf gradient through the clear texels before mip generation.
  // Alpha alone cuts out the silhouette. Filtered edges keep their colour as
  // the card tilts into the wind. A canvas would premultiply the padding away.
  const mask = c.getImageData(0, 0, 128, 128).data;
  c.globalCompositeOperation = 'destination-over';
  c.fillStyle = grad;
  c.fillRect(-64, -64, 128, 128);
  const painted = c.getImageData(0, 0, 128, 128).data;
  const pixels = new Uint8Array(painted.length);
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      const src = (128 * y + x) * 4,
        dst = (128 * (127 - y) + x) * 4;
      pixels[dst] = painted[src];
      pixels[dst + 1] = painted[src + 1];
      pixels[dst + 2] = painted[src + 2];
      pixels[dst + 3] = mask[src + 3];
    }
  const map = new T.DataTexture(pixels, 128, 128);
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function bend(p, reach, flutter, at = time) {
  const wind = windUniforms;
  const sway = gustAt(p.xz, at).add(0.29).mul(0.17).mul(reach);
  const ripple = sin(at.mul(5.3).add(p.x.mul(4.1)).add(p.y.mul(6.7))).mul(flutter);
  const k = sway.add(ripple.mul(0.4));
  return p.add(vec3(k.mul(wind.dir.x), ripple, k.mul(wind.dir.y)).mul(wind.strength));
}

export function foliage(map, ground = false) {
  const vertices = [],
    colors = [],
    indices = [],
    uv = [],
    flex = [],
    color = new T.Color();
  function leaf(x, y, z, angle, size, tilt, hex, light) {
    const c = Math.cos(angle) * size,
      s = Math.sin(angle) * size,
      i = vertices.length / 3;
    const w = ground ? 0.82 : 0.84;
    color.set(hex).multiplyScalar(light);
    for (const [along, across] of [
      [-1, -1],
      [-1, 1],
      [1, 1],
      [1, -1],
    ]) {
      const f = along * 0.5 + 0.5;
      vertices.push(x + along * c - across * s * w, y + size * tilt * (f - 0.2), z + along * s + across * c * w);
      uv.push(0.5 + 0.5 * across, f);
      const k = 0.8 + 0.36 * f + 0.07 * across;
      colors.push(color.r * k, color.g * k, color.b * k);
      flex.push(ground ? 0 : Math.min(1, Math.max(0.05, (y - 6.5) / 6)), f * size * (ground ? 0.037 : 0.115));
    }
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  function finish(parent, name) {
    const g = new T.BufferGeometry();
    for (const [id, array, n] of [
      ['position', vertices, 3],
      ['color', colors, 3],
      ['uv', uv, 2],
      ['aFlex', flex, 2],
    ])
      g.setAttribute(id, new T.Float32BufferAttribute(array, n));
    g.setIndex(indices);
    g.computeVertexNormals();
    const m = new T.MeshStandardNodeMaterial({ map, vertexColors: true, side: T.DoubleSide, roughness: 0.84, alphaTest: 0.39 });
    const f = attribute('aFlex', 'vec2');
    m.setupPosition = builder => {
      if (builder.needsPreviousData()) positionPrevious.assign(bend(positionLocal, f.x, f.y, time.sub(deltaTime.min(0.1))));
      positionLocal.assign(bend(positionLocal, f.x, f.y));
      return positionLocal;
    };
    if (!ground) {
      const sun = dot(normalize(positionWorld.sub(cameraPosition)), skyUniforms.sunDir)
        .max(0)
        .pow(3);
      m.emissiveNode = attribute('color', 'vec3')
        .mul(vec3(1, 0.79, 0.51))
        .mul(sun.mul(0.42).add(0.092))
        .mul(1 - night * 0.965);
    }
    const o = new T.Mesh(g, m);
    o.name = name;
    o.castShadow = !ground;
    o.receiveShadow = true;
    parent.add(o);
    return o;
  }
  return { leaf, finish };
}

let maple, hornbeam;
export function leafLibrary() {
  maple ??= leafMap(true);
  hornbeam ??= leafMap(false);
  return { maple, crown: foliage(maple), shrub: foliage(hornbeam), fallen: foliage(maple, true) };
}

// Falling leaves settle on the local terrain. The last part of the fall follows
// the ground and a gust or a passing shoe can lift a resting leaf again.
export function drift(parent, world, map, trees, palette) {
  const rng = random(914);
  const count = Math.round(230 * graphics.density);
  const m = new T.MeshStandardNodeMaterial({ map, side: T.DoubleSide, roughness: 0.85, alphaTest: 0.42 });
  const o = new T.InstancedMesh(new T.PlaneGeometry(1, 1), m, count);
  o.name = parent.name === 'Campus • leaf fall' ? 'Campus • drifting leaves' : 'MW • drifting leaves';
  o.receiveShadow = true;
  o.frustumCulled = false;
  parent.add(o);
  function seed(l) {
    const [x, y, z, h, r] = trees[l.i % trees.length];
    const a = 6.28 * rng(),
      radius = r * (0.25 + 0.68 * rng());
    l.x = x + radius * Math.sin(a);
    l.z = z + radius * Math.cos(a);
    l.y = y + h * (0.51 + 0.43 * rng());
    l.drop = 0.73 + rng() * 0.91;
    l.phase = 6.28 * rng();
    l.age = 0;
    l.rest = 0;
    l.life = 3 + 6 * rng();
    l.size = 0.075 + rng() * 0.075;
    l.vy = 0;
    l.vx = 0;
    l.vz = 0;
    l.floor = world.terrain.surfaceAt(l.x, l.z) + 0.027;
    return l;
  }
  function scatter(l) {
    seed(l);
    l.age = rng() * 9;
    l.y = Math.max(l.floor, l.y - l.age * l.drop);
    return l;
  }
  const leaves = Array.from({ length: count }, (_, i) => {
    o.setColorAt(i, new T.Color(palette[i % palette.length]).multiplyScalar(1.15));
    return scatter({ i });
  });
  const point = new T.Object3D();
  let elapsed = 0;
  const tick = (dt, body) => {
    elapsed += dt;
    const w = windNow(),
      gust = w.speed * w.strength * (0.085 + 0.044 * Math.sin(elapsed * 1.35));
    for (const l of leaves) {
      const angle = l.phase + elapsed * 2.7;
      l.age += dt;
      if (l.y <= l.floor + 0.001 && l.vy <= 0) {
        l.rest += dt;
        if (l.rest >= l.life) {
          seed(l);
        } else if (body.grounded && body.speed > 0.5 && Math.hypot(body.pos.x - l.x, body.pos.z - l.z) < 0.49) {
          l.vy = 1.25;
          l.vx = Math.sin(body.yaw) * 1.25;
          l.vz = -Math.cos(body.yaw) * 1.25;
        }
      }
      const air = l.y > l.floor + 0.001 || l.vy > 0;
      const speed = air ? gust : Math.max(0, gust - 0.41) * 0.37;
      l.x += dt * (l.vx + speed * (w.x + 0.64 * Math.cos(angle)));
      l.z += dt * (l.vz + speed * (w.z + 0.55 * Math.sin(angle)));
      l.vx *= Math.exp(-dt * 3);
      l.vz *= Math.exp(-dt * 3);
      l.floor = world.terrain.surfaceAt(l.x, l.z) + 0.027;
      if (l.vy > 0) l.vy = Math.max(0, l.vy - dt * 4.8);
      l.y = Math.max(l.floor, l.y + dt * (l.vy > 0 ? l.vy : -l.drop * (0.84 + 0.26 * Math.cos(angle))));
      const lift = Math.min(1, Math.max(0, (l.y - l.floor) * 6));
      point.position.set(l.x, l.y, l.z);
      point.rotation.set(-1.57 + lift * Math.sin(angle), lift * 0.72 * Math.cos(angle * 1.3), l.phase + lift * angle * 0.32);
      point.scale.setScalar(l.size * Math.min(1, l.age * 2, (l.life - l.rest) * 2));
      point.updateMatrix();
      o.setMatrixAt(l.i, point.matrix);
    }
    o.instanceMatrix.needsUpdate = true;
  };
  tick.reseed = () => leaves.forEach(scatter);
  return tick;
}
