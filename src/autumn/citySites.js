// Profile numbers 0..5 are those in the base pack. For 6..10 see facade.js.
// These are visual adjustments, never changes to the LoD2 source or place index.
const profiles = {
  108698296: [6, 3.3], // SAP glazing behind the fins
  52738490: [7, 4.65], // Interim Audimax
  108180750: [8, 4.24], // ECE
  108858948: [9, 3.95], // Siemens
  5284429: [10, 3.08],
  5284430: [10, 3.08], // MSB
  5284559: [2, 4.22], // Newton, three levels
  5284375: [4, 4],
  5284502: [4, 4], // library halls
  8486668: [4, 4],
  8486872: [4, 4], // computing halls
  5323186: [4, 4, 3],
  5323188: [4, 4, 3],
  5323182: [4, 4, 3], // shed halls
  5323132: [4, 4],
  5323139: [4, 4], // L6 hall
  5284438: [4, 4, 3], // sheet gable
};
export const siteID = b => Number(b.gml?.split('_').pop());
export const cityProfile = b => profiles[siteID(b)];

// Uninterrupted elevations, from left to right as seen from outside. The raw
// survey splits them at every abutting doorway, wing or change in roof height.
export const frontages = {
  52738490: [[99.22, -6.55, 103.41, -34.48]],
  108858948: [[-555.3, -162.2, -484.3, -152]],
  108698296: [
    [-489.9, -112.4, -549.9, -121],
    [-549.9, -121, -558.4, -61],
    [-558.4, -61, -498.4, -52.5],
    [-498.4, -52.5, -489.9, -112.4],
  ],
};
for (const key of Object.keys(frontages))
  frontages[key] = frontages[key].map(([x, z, a, b]) => {
    const w = Math.hypot(a - x, b - z);
    return { x, z, w, tx: (a - x) / w, tz: (b - z) / w };
  });

// Rebase wall coordinates on complete public elevations. Negative width is
// reserved for surveyed fronts. The shader takes its absolute value in metres.
// Leave all collision data, original pack arrays and offline AO untouched.
export function joinElevations(mesh, site) {
  if (![...site.values()].some(id => frontages[id] || id === 5284430)) return 0;
  const { aFac, aBid, position, normal } = mesh.geometry.attributes;
  const uv = aFac.clone(),
    o = mesh.position,
    scale = mesh.scale.x;
  const FAC = 32; // signed int16 units per metre in tools/bake.mjs
  let vertices = 0;
  for (let i = 0; i < aBid.count; i++) {
    const tag = aFac.getW(i);
    if (tag % 4 !== 1) continue;
    const id = site.get(aBid.getX(i));
    const x = o.x + scale * position.getX(i),
      z = o.z + scale * position.getZ(i);
    if (id === 5284430 && x > 157 && tag < 6 * 32) {
      // Low half-round annex only. Keep the local bays along the chord.
      uv.setZ(i, -aFac.getZ(i));
      vertices++;
    }
    const faces = frontages[id];
    if (!faces) continue;
    for (const { x: x0, z: z0, w, tx, tz } of faces) {
      if (normal.getZ(i) * tx - normal.getX(i) * tz < 0.995) continue;
      if (Math.abs((x - x0) * tz - (z - z0) * tx) > 0.19) continue;
      const u = (x - x0) * tx + (z - z0) * tz;
      if (u < -0.15 || u > w + 0.15) continue;
      uv.setX(i, Math.round(FAC * Math.max(0, Math.min(w, u))));
      uv.setZ(i, -Math.round(FAC * w));
      vertices++;
      break;
    }
  }
  if (vertices) mesh.geometry.setAttribute('aFac', uv);
  return vertices;
}
