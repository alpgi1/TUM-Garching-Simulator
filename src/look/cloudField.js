// Paint the profile of the autumn sky once. Both the sun and the eye intersect
// the same 3.8 km shell and sample this distance field. A shadow takes one
// bilinear texture read, including the clouds' soft penumbra.
import * as T from 'three/webgpu';

const TAU = Math.PI * 2;
const puffs = [
  [-0.75, 0.32],
  [-0.38, 0.5],
  [0, 0.62],
  [0.4, 0.48],
  [0.78, 0.3],
];
const byte = value => Math.round(Math.max(0, Math.min(1, value)) * 255);
export const elevationSpan = 0.75;
export const cloudBand = 0.042;

// Sectors have stable width and spacing. Red is signed distance to the
// silhouette, green the sun-facing component, blue height above the flat
// base. Alpha holds a cover threshold and distinguishes the two cloud banks.
export function paintClouds() {
  const width = 1024,
    height = 128;
  const data = new Uint8Array(width * height * 4);
  let seed = 1427;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  function bank(count, tier, lo, hi, size0, size1) {
    for (let n = 0; n < count; n++) {
      const base = lo + (hi - lo) * random(),
        size = size0 + (size1 - size0) * random();
      const longitude = (n + 0.25 + random() * 0.5) / count,
        cover = byte(0.51 * tier + random() * 0.48);
      const points = puffs.map(([offset, r]) => [size * offset * (0.86 + random() * 0.25), size * r * (0.88 + random() * 0.24)]);
      const x0 = Math.floor(longitude * width),
        margin = Math.ceil(((size * 1.6 + cloudBand) * width) / (TAU * 0.7));
      for (let j = 0; j < height; j++) {
        const elevation = Math.asin(((j + 0.5) * elevationSpan) / height);
        const y = elevation - base;
        if (y < -cloudBand || y > size * 1.3 + cloudBand) continue;
        const xScale = (TAU / width) * Math.cos(elevation);
        for (let i = x0 - margin; i <= x0 + margin; i++) {
          const x = (i + 0.5 - width * longitude) * xScale;
          let dist = -1,
            facing = 0;
          for (const [offset, r] of points) {
            const dx = x - offset,
              dy = y - 0.55 * r,
              len = Math.sqrt(dx * dx + dy * dy);
            if (r - len > dist) {
              dist = r - len;
              facing = dx / Math.max(1e-5, len);
            }
          }
          const mask = byte(0.5 + Math.min(y, dist) / cloudBand);
          const k = 4 * (j * width + ((i + width) % width));
          if (mask <= data[k]) continue;
          data[k] = mask;
          data[k + 1] = byte(0.5 + 0.5 * facing);
          data[k + 2] = byte(y / (size * 0.48));
          data[k + 3] = cover;
        }
      }
    }
  }
  bank(10, 0, 0.052, 0.129, 0.072, 0.118);
  bank(6, 1, 0.247, 0.459, 0.093, 0.149);
  const texture = new T.DataTexture(data, width, height);
  texture.wrapS = T.RepeatWrapping;
  texture.magFilter = texture.minFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
