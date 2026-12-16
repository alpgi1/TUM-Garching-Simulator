// Optional display-space grade. Keep all scene lighting, tone mapping and
// UI colours unchanged. Build the colour cube only when explicitly selected.
import { Data3DTexture, DataUtils, HalfFloatType, LinearFilter } from 'three/webgpu';
import { texture3D } from 'three/tsl';

// Cool toe, amber late sun and an ivory highlight. The common luminance
// term compresses dark blues less than foliage, while a restrained green
// contribution separates warm leaves from the painted red direction signs.
export function amberRGB(r, g, b) {
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const contrast = 0.27 * (2 * y - 1);
  const gold = (r - b) * g;
  function channel(x, black, white, warmth) {
    const bend = contrast + 0.16 * (x - y) + warmth;
    return (black + (white - black) * (x + x * (1 - x) * bend)) / 255;
  }
  return [channel(r, 5, 255, 0.114 + 0.09 * gold), channel(g, 9, 250, 0.007 + 0.043 * gold), channel(b, 17, 239, -0.07 - 0.07 * gold)];
}

export function amberLut(size = 17) {
  const data = new Uint16Array(size ** 3 * 4);
  const steps = size - 1;
  let index = 0;
  // Red is the contiguous coordinate, blue selects the slice.
  for (let b = 0; b < size; b++)
    for (let g = 0; g < size; g++)
      for (let r = 0; r < size; r++) {
        const color = amberRGB(r / steps, g / steps, b / steps);
        for (const component of color) data[index++] = DataUtils.toHalfFloat(component);
        data[index++] = DataUtils.toHalfFloat(1);
      }
  const map = new Data3DTexture(data, size, size, size);
  map.name = 'Amber • display RGB';
  map.type = HalfFloatType;
  map.minFilter = map.magFilter = LinearFilter;
  map.generateMipmaps = false;
  map.needsUpdate = true;
  return map;
}

export function sampleGrade(rgb, map) {
  // Map 0 and 1 to the centres of the edge voxels. No mip filtering.
  const n = map.image.width;
  const at = rgb
    .clamp(0, 1)
    .mul((n - 1) / n)
    .add(0.5 / n);
  return texture3D(map, at).rgb;
}
