import { hasLettering, glyphMesh } from './wayfinding.js';
// Locally batched fittings. Positive yaw rotates +x towards -z (Three's convention).
// A frame can follow a surveyed building, including its collision shapes.
import * as T from 'three/webgpu';
import { point } from './shapes.js';

const cube = new T.BoxGeometry();
const round = new T.CylinderGeometry(1, 1, 1, 12);
const leaf = new T.IcosahedronGeometry(1, 0);
const up = point(0, 1, 0);
const facing = angle => new T.Quaternion().setFromAxisAngle(up, angle);
const painted = new T.MeshStandardNodeMaterial({ roughness: 0.72 });
const unlit = new T.MeshBasicNodeMaterial();
const pad = new T.PlaneGeometry().rotateX(-Math.PI / 2);
const alpha = new Uint8Array(64 * 64 * 4);
for (let i = 0; i < 4096; i++) {
  const x = ((i % 64) - 31.5) / 32,
    y = (Math.floor(i / 64) - 31.5) / 32;
  alpha[4 * i + 3] = 170 * Math.max(0, 1 - (x * x + y * y)) ** 2;
}
const falloff = new T.DataTexture(alpha, 64, 64);
falloff.needsUpdate = true;
const shade = new T.MeshBasicNodeMaterial({ map: falloff, transparent: true, depthWrite: false });

export function fittings(parent, world, name, frame, atlas) {
  const group = new T.Group();
  group.name = name;
  parent.add(group);
  const angle = frame ? (frame.deg * Math.PI) / 180 : 0;
  if (frame) {
    const [x, z] = frame.w(0, 0);
    group.position.set(x, 0, z);
    group.rotation.y = -angle;
  }
  const buckets = new Map(),
    signs = [];
  function place(shape, color, x, y, z, w, h, d, turn = 0, surface = painted) {
    const key = shape.id + '/' + surface.id;
    if (!buckets.has(key)) buckets.set(key, { shape, surface, items: [] });
    const m = new T.Matrix4().compose(point(x, y, z), typeof turn === 'number' ? facing(turn) : turn, point(w, h, d));
    buckets.get(key).items.push([m, new T.Color(color)]);
  }
  function box(color, x, y, z, w, h, d, turn, surface) {
    place(cube, color, x, y, z, w, h, d, turn, surface);
  }
  function lamp(...args) {
    const [color, x, y, z, w, h, d, turn] = args;
    box(color, x, y, z, w, h, d, turn, unlit);
  }
  function pole(color, a, b, radius, lit = true) {
    const v = b.clone().sub(a),
      m = a.clone().lerp(b, 0.5);
    place(
      round,
      color,
      m.x,
      m.y,
      m.z,
      radius,
      v.length(),
      radius,
      new T.Quaternion().setFromUnitVectors(up, v.normalize()),
      lit ? painted : unlit,
    );
  }
  function leaves(color, x, y, z, w, h, d, turn) {
    place(leaf, color, x, y, z, w, h, d, turn);
  }
  function shadow(x, y, z, w, d, turn = 0) {
    place(pad, 0xffffff, x, y + 0.012, z, w, 1, d, turn, shade);
  }
  function solid(u, v, w, d, y, h, turn = 0) {
    const [x, z] = frame ? frame.w(u, v) : [u, v];
    world.addBox({ x, z, yaw: Math.PI / 2 + angle - turn, hx: w / 2, hz: d / 2, y0: y, y1: y + h });
  }
  // Signs face +z at zero rotation. Multiple sizes and designs share a mipmapped sheet.
  function sign(key, x, y, z, w, h, turn = 0) {
    signs.push({ key, x, y, z, w, h, turn });
  }
  function finish() {
    for (const { shape, surface, items } of buckets.values()) {
      const o = new T.InstancedMesh(shape, surface, items.length);
      o.name = name + ' • ' + shape.type;
      o.castShadow = o.receiveShadow = surface !== shade && surface !== unlit;
      items.forEach(([m, c], i) => {
        o.setMatrixAt(i, m);
        o.setColorAt(i, c);
      });
      group.add(o);
    }
    if (signs.length && atlas) group.add(atlas.panels(signs));
    buckets.clear();
    return group;
  }
  return { group, place, box, pole, lamp, leaves, shadow, solid, sign, finish };
}

export function printShop(designs) {
  const paper = document.createElement('canvas'),
    cols = 4;
  paper.width = 512 * cols;
  paper.height = 256 * Math.ceil(designs.length / cols);
  const c = paper.getContext('2d'),
    areas = new Map();
  designs.forEach(([key, bg, draw], i) => {
    const left = (i % cols) * 512,
      top = Math.floor(i / cols) * 256;
    c.save();
    c.translate(left, top);
    c.fillStyle = bg;
    c.fillRect(0, 0, 512, 256);
    c.beginPath();
    c.rect(6, 6, 500, 244);
    c.clip();
    c.translate(6, 6);
    c.textBaseline = 'middle';
    if (!hasLettering(key)) draw(c, (s, x, y, px, color = '#fff', weight = 600) => {
      c.fillStyle = color;
      c.font = weight + ' ' + px + 'px Arial, sans-serif';
      c.fillText(s, x, y, 490 - x);
    });
    c.restore();
    areas.set(key, [(left + 6) / paper.width, 1 - (top + 250) / paper.height, 500 / paper.width, 244 / paper.height]);
  });
  return printPanels(paper, areas);
}

// A UV rectangle per sign. The same renderer handles both regular tiles
// and sheets laid out to suit tall directories and wide inscriptions.
export function printPanels(paper, areas) {
  const map = new T.CanvasTexture(paper);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const surface = new T.MeshStandardNodeMaterial({
    map,
    roughness: 0.58,
    emissive: 0xffffff,
    emissiveMap: map,
    emissiveIntensity: 0.16,
  });
  return {
    panels(signs) {
      const positions = [],
        uv = [],
        idx = [];
      for (const { key, x, y, z, w, h, turn } of signs) {
        const [u, v, du, dv] = areas.get(key);
        const n = positions.length / 3,
          a = Math.cos(turn),
          b = Math.sin(turn);
        for (const i of [0, 1, 2, 3]) {
          const s = i % 2,
            t = i >> 1;
          positions.push(x + (s - 0.5) * a * w, y + (t - 0.5) * h, z - (s - 0.5) * b * w);
          uv.push(u + s * du, v + t * dv);
        }
        idx.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      const o = new T.Mesh(g, surface);
      o.name = 'Printed panels';
      const letters = glyphMesh(signs);
      if (letters) o.add(letters);
      o.receiveShadow = true;
      return o;
    },
  };
}
