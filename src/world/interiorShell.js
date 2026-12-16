// Inward faces for public walk-throughs. Their exterior kit is front-sided:
// simply switching it to DoubleSide also closes the glass hall, door panes,
// painted room windows and the MI roof. The inside gets a plain, matte return
// following the existing triangles, never a new span across an opening.
import * as T from 'three/webgpu';
import { attribute, int, ivec2, textureLoad } from 'three/tsl';
import { KIT, KIT_INDEX } from '../look/kitmaterials.js';
import { dissolveWall } from '../look/wallDissolve.js';

const visits = new Set(['mw', 'mi', 'mi-magistrale', 'mi-hall', 'mensa', 'u6-a', 'u6-b', 'u6-c', 'p1']);
const eligible = KIT.map(
  (s, i) =>
    s.pattern !== 'glass' &&
    !s.ground &&
    !s.glow &&
    i !== KIT_INDEX.railGlass &&
    i !== KIT_INDEX.magiHidden &&
    i !== KIT_INDEX.magiBars,
);

function liningMaterial() {
  // A tiny colour table, shared between streams. The inward finish uses
  // the source material's body colour, without exterior weather or room maps.
  const table = new Uint8Array(KIT.length * 4);
  KIT.forEach(({ color }, i) => {
    const c = new T.Color(color);
    table.set([Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255), 255], i * 4);
  });
  const palette = new T.DataTexture(table, KIT.length, 1);
  palette.needsUpdate = true;

  // Offset away from the viewer so an authored inner skin at the same
  // position always wins. The lining neither casts an extra shadow nor
  // changes collision winding. Original normals point outwards.
  const material = new T.MeshStandardNodeMaterial({
    side: T.BackSide,
    roughness: 0.88,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const kit = attribute('aKit', 'vec4');
  material.colorNode = textureLoad(palette, ivec2(int(kit.z.add(0.5)), 0)).rgb;
  material.aoNode = kit.w.mul(0.4).add(0.6);
  return dissolveWall(material);
}

/** Attach only to the drawable model. The same quantised positions and kit
 * attributes stay on the GPU. Only a short index buffer is added per model. */
export function addInteriorShell(body, id, materials) {
  if (!visits.has(id)) return;
  const g = body.geometry,
    idx = g.index.array;
  const { position, normal, aKit } = g.attributes;
  const kit = aKit.array,
    p = position.array,
    back = [];
  // Skip small hardware and trim. Threshold in square metres converted
  // to the squared magnitude of the cross product in packed units.
  const minCrossSq = ((0.035 * 2) / body.scale.x ** 2) ** 2;
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i],
      b = idx[i + 1],
      c = idx[i + 2];
    if (!eligible[kit[a * 4 + 2]]) continue;
    const ax = p[a * 3],
      ay = p[a * 3 + 1],
      az = p[a * 3 + 2];
    const x = p[b * 3] - ax,
      y = p[b * 3 + 1] - ay,
      z = p[b * 3 + 2] - az;
    const u = p[c * 3] - ax,
      v = p[c * 3 + 1] - ay,
      w = p[c * 3 + 2] - az;
    if ((y * w - z * v) ** 2 + (z * u - x * w) ** 2 + (x * v - y * u) ** 2 >= minCrossSq) back.push(a, b, c);
  }
  if (!back.length) return;
  const inner = new T.BufferGeometry();
  inner.setAttribute('position', position);
  inner.setAttribute('normal', normal);
  inner.setAttribute('aKit', aKit);
  inner.setIndex(new T.BufferAttribute(new idx.constructor(back), 1));
  inner.boundingBox = g.boundingBox.clone();
  inner.boundingSphere = g.boundingSphere.clone();

  const lining = new T.Mesh(inner, (materials.lining ??= liningMaterial()));
  lining.name = body.name + '_lining';
  lining.receiveShadow = true;
  // Range is measured from the real model centre, not the chunk origin.
  // Culling only starts beyond the enclosing sphere plus a doorway buffer.
  const range = new T.LOD();
  range.name = lining.name + '_range';
  range.position.copy(inner.boundingSphere.center);
  lining.position.copy(range.position).negate();
  range.addLevel(lining, 0);
  range.addLevel(new T.Group(), inner.boundingSphere.radius * body.scale.x + 14, 0.04);
  body.add(range);
  return lining;
}
