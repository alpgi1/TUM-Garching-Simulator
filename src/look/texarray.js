import { delivery } from '../data/stream.js';
// texarray.js: load a texture set written by tools/textures.mjs into three texture arrays (colour, normal, ORM), so a
// shader can pick a surface by layer index instead of binding one texture per surface.
//
// Colour is RGBA, sRGB. Normal and ORM keep only two channels on the GPU (half the memory): the normal's x and y (the
// shaders rebuild z), and ambient occlusion and roughness.
import * as THREE from 'three/webgpu';

import { STYLE, preset, touchPlay } from './style.js';

const KINDS = ['color', 'normal', 'orm'];

const bitmap = blob => createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });

async function decode(url, preview = null) {
  if (preview) {
    try {
      return await bitmap(await delivery.swatch(preview));
    } catch {
      // Missing or damaged preview. The original texture remains independently addressable.
    }
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return bitmap(await res.blob());
}

/**
 * @param {string} base   folder holding <name>.json and <name>/
 * @param {string} name   set name (ground, facade, bark)
 * @returns {Promise<{ meta, color, normal, orm, index(name): number }>}
 */
export async function loadTextureSet(base, name, onBytes = () => {}) {
  const meta = await (await fetch(`${base}${name}.json`)).json();
  // The compact profile caps only array layers. Decals, placards and
  // close-up character art keep their original resolution.
  const S = STYLE.autumn && preset === 'low' ? Math.min(meta.size, touchPlay ? 256 : 512) : meta.size, n = meta.layers.length;
  const canvas = new OffscreenCanvas(S, S);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const set = { meta, index: id => meta.layers.findIndex(l => l.name === id) };
  for (const kind of KINDS) {
    const urls = meta.layers.map(l => `${base}${name}/${l.name}_${kind}.jpg`);
    const previews = urls.map(url => delivery?.preview(url));
    const images = await Promise.all(urls.map((url, i) => decode(url, previews[i])));
    const ch = kind === 'color' ? 4 : 2, data = new Uint8Array(S * S * ch * n);
    function paint(img, i) {
      ctx.clearRect(0, 0, S, S);
      ctx.drawImage(img, 0, 0, S, S);
      const px = ctx.getImageData(0, 0, S, S).data, o = i * S * S * ch;
      if (ch === 4) data.set(px, o);
      else for (let k = 0, q = o; k < px.length; k += 4, q += 2) { data[q] = px[k]; data[q + 1] = px[k + 1]; }
      img.close();
      // Rows run down the picture. Flip the green channel of each OpenGL normal tile once.
      if (kind === 'normal') for (let k = o + 1; k < o + S * S * ch; k += 2) data[k] = 255 - data[k];
    }
    images.forEach(paint);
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
    if (previews.some(Boolean)) delivery.defer(async () => {
      for (let i = 0; i < urls.length; i += 3) {
        const batch = await Promise.all(urls.slice(i, i + 3).map(url => decode(url)));
        batch.forEach((img, j) => paint(img, i + j));
        await new Promise(resolve => setTimeout(resolve, 0));
      }
      t.needsUpdate = true;
    });
    onBytes(data.byteLength);
  }
  return set;
}
