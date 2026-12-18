import { delivery } from '../data/stream.js';
// texarray.js: load a texture set written by tools/textures.mjs into three texture arrays (colour, normal, ORM), so a
// shader can pick a surface by layer index instead of binding one texture per surface.
//
// Colour is RGBA, sRGB. Normal and ORM keep only two channels on the GPU (half the memory): the normal's x and y (the
// shaders rebuild z), and ambient occlusion and roughness.
import * as THREE from 'three/webgpu';

import { STYLE, preset, touchPlay } from './style.js';

const KINDS = ['color', 'normal', 'orm'];

// Drop a texture's CPU copy once the GPU has it. Detaching the buffer returns its memory at once: letting the garbage
// collector find it can take tens of seconds, and until it does the browser holds the old and the new data together.
const release = t => {
  const buffer = t.image.data?.buffer;
  t.image.data = null;
  buffer?.transfer?.(0);
};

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
    const ch = kind === 'color' ? 4 : 2;
    function paint(data, img, i) {
      ctx.clearRect(0, 0, S, S);
      ctx.drawImage(img, 0, 0, S, S);
      const px = ctx.getImageData(0, 0, S, S).data, o = i * S * S * ch;
      if (ch === 4) data.set(px, o);
      else for (let k = 0, q = o; k < px.length; k += 4, q += 2) { data[q] = px[k]; data[q + 1] = px[k + 1]; }
      img.close();
      // Rows run down the picture. Flip the green channel of each OpenGL normal tile once.
      if (kind === 'normal') for (let k = o + 1; k < o + S * S * ch; k += 2) data[k] = 255 - data[k];
    }
    // No closure may capture this array: it must be unreachable once the GPU has it.
    const t = new THREE.DataArrayTexture(new Uint8Array(S * S * ch * n), S, S, n);
    for (let i = 0; i < n; i++) paint(t.image.data, images[i], i);
    if (ch === 2) t.format = THREE.RGFormat;
    t.colorSpace = kind === 'color' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    t.needsUpdate = true;
    // Nothing on the CPU reads these layers. Once the GPU has them the typed array is released, which returns
    // 20 to 52 MiB per array to the browser (184 MiB for the ground and facade sets at 1024 px).
    t.onUpdate = () => release(t);
    set[kind] = t;
    if (previews.some(Boolean)) delivery.defer(async () => {
      // The full images replace every layer, so they go into a fresh array that is released after its upload.
      const full = new Uint8Array(S * S * ch * n);
      for (let i = 0; i < urls.length; i += 3) {
        const batch = await Promise.all(urls.slice(i, i + 3).map(url => decode(url)));
        batch.forEach((img, j) => paint(full, img, i + j));
        await new Promise(resolve => setTimeout(resolve, 0));
      }
      t.image.data = full;
      t.needsUpdate = true;
      // Send it to the GPU now. Waiting for a frame would keep every refined array in memory until the visitor leaves
      // the cover, since no frame is drawn before then, and put all nine uploads into the first frame of play.
      delivery.upload?.(t);
    });
    onBytes(S * S * ch * n);
  }
  return set;
}
