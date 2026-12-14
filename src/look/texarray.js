// texarray.js: load a texture set written by tools/textures.mjs into three texture arrays (colour, normal, ORM), so a
// shader can pick a surface by layer index instead of binding one texture per surface.
//
// Colour is RGBA, sRGB. Normal and ORM keep only two channels on the GPU (half the memory): the normal's x and y (the
// shaders rebuild z), and ambient occlusion and roughness.
import * as THREE from 'three/webgpu';

const KINDS = ['color', 'normal', 'orm'];

async function decode(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return createImageBitmap(await res.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
}

/**
 * @param {string} base   folder holding <name>.json and <name>/
 * @param {string} name   set name (ground, facade, bark)
 * @returns {Promise<{ meta, color, normal, orm, index(name): number }>}
 */
export async function loadTextureSet(base, name, onBytes = () => {}) {
  const meta = await (await fetch(`${base}${name}.json`)).json();
  const S = meta.size, n = meta.layers.length;
  const canvas = new OffscreenCanvas(S, S);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const set = { meta, index: id => meta.layers.findIndex(l => l.name === id) };
  for (const kind of KINDS) {
    const images = await Promise.all(meta.layers.map(l => decode(`${base}${name}/${l.name}_${kind}.jpg`)));
    const ch = kind === 'color' ? 4 : 2, data = new Uint8Array(S * S * ch * n);
    images.forEach((img, i) => {
      ctx.clearRect(0, 0, S, S);
      ctx.drawImage(img, 0, 0, S, S);
      const px = ctx.getImageData(0, 0, S, S).data, o = i * S * S * ch;
      if (ch === 4) data.set(px, o);
      else for (let k = 0, q = o; k < px.length; k += 4, q += 2) { data[q] = px[k]; data[q + 1] = px[k + 1]; }
      img.close();
    });
    // rows go in top first, so v runs down the picture: turn the OpenGL normals' green round to match
    if (kind === 'normal') for (let i = 1; i < data.length; i += 2) data[i] = 255 - data[i];
    const t = new THREE.DataArrayTexture(data, S, S, n);
    if (ch === 2) t.format = THREE.RGFormat;
    t.colorSpace = kind === 'color' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    t.needsUpdate = true;
    set[kind] = t;
    onBytes(data.byteLength);
  }
  return set;
}
