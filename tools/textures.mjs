// textures.mjs: fetch the CC0 surface textures the world uses and turn them into small, uniform sets for the browser.
//
//   npm run textures
//
// Sources: Poly Haven (polyhaven.com) and ambientCG (ambientcg.com), both CC0; see CREDITS.md; and paving drawn by
// made.mjs. Downloads are cached in data/raw/textures, so a second run is offline. Output goes to assets/textures/<set>/:
//
//   <layer>_color.jpg   albedo, sRGB
//   <layer>_normal.jpg  tangent-space normal, OpenGL convention (+Y up)
//   <layer>_orm.jpg     R ambient occlusion, G roughness, B unused
//
// and assets/textures/<set>.json with the layer order, each layer's size on the ground (metres per repeat) and mean
// albedo, which the shaders use for tinting and for the far-distance fade. Each set becomes one texture array in the
// browser (src/look/texarray.js), so every layer in a set has the same pixel size.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { unzipSync } from 'fflate';
import { makeSurface } from './made.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = join(ROOT, 'data', 'raw', 'textures');
const OUT = join(ROOT, 'assets', 'textures');
const UA = 'campus-sim-texture-tool/1.0';

// metres: real size of one repeat of the texture (from the sources' own dimensions)
export const SETS = {
  ground: {
    size: 1024,
    layers: [
      { name: 'lawn', src: ['ambientcg', 'Grass004'], tile: 2.0 },
      { name: 'meadow', src: ['ambientcg', 'Ground037'], tile: 2.1 },
      { name: 'soil', src: ['polyhaven', 'farm_soil'], tile: 2.0 },
      { name: 'forest', src: ['polyhaven', 'forest_floor'], tile: 2.1 },
      { name: 'slabs', src: ['polyhaven', 'concrete_tiles_02'], tile: 1.8 },
      { name: 'plate', src: ['made', 'plate'], tile: 2.0 },
      { name: 'sett', src: ['made', 'sett'], tile: 1.6 },
      { name: 'block', src: ['made', 'block'], tile: 1.6 },
      { name: 'asphalt', src: ['made', 'tar'], tile: 2.4 },
      { name: 'gravel', src: ['polyhaven', 'gravel_floor'], tile: 1.5 },
      { name: 'dirt', src: ['polyhaven', 'park_dirt'], tile: 1.4 },
      { name: 'tartan', src: ['polyhaven', 'rubberized_track'], tile: 2.0 },
    ],
  },
  facade: {
    size: 1024,
    layers: [
      { name: 'plaster', src: ['polyhaven', 'white_plaster_rough_01'], tile: 1.0 },
      { name: 'concrete', src: ['polyhaven', 'concrete_slab_wall'], tile: 2.0 },
      { name: 'metal', src: ['polyhaven', 'painted_metal_shutter'], tile: 2.0 },
      { name: 'brick', src: ['polyhaven', 'large_red_bricks'], tile: 2.0 },
      { name: 'pebbles', src: ['polyhaven', 'clean_pebbles'], tile: 2.0 },
      { name: 'bitumen', src: ['polyhaven', 'bitumen'], tile: 4.0 },
      { name: 'sedum', src: ['ambientcg', 'Moss001'], tile: 0.9 },
      { name: 'tiles', src: ['ambientcg', 'RoofingTiles014A'], tile: 2.9 },
      { name: 'timber', src: ['polyhaven', 'plywood'], tile: 1.0 },          // veneer panels (the Mensa's Kerto), boards
    ],
  },
  bark: {
    size: 1024,
    layers: [
      { name: 'brown', src: ['polyhaven', 'bark_brown_02'], tile: 1.0 },
      { name: 'pine', src: ['polyhaven', 'pine_bark'], tile: 1.0 },
      { name: 'plane', src: ['polyhaven', 'bark_platanus'], tile: 1.0 },
    ],
  },
};

async function get(url, file) {
  if (existsSync(file)) return readFileSync(file);
  const res = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow' });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, buf);
  return buf;
}

/** Returns { color, normal, ao, rough } (ao and rough may be one 'arm' image) as Buffers of the source images. */
async function fetchSource([provider, id], size) {
  if (provider === 'made') {
    const m = makeSurface(id, size), png = b => sharp(b, { raw: { width: size, height: size, channels: 3 } }).png().toBuffer();
    return { color: await png(m.color), normal: await png(m.normal), arm: await png(m.arm) };
  }
  const dir = join(CACHE, provider, id);
  if (provider === 'polyhaven') {
    const files = JSON.parse(await get(`https://api.polyhaven.com/files/${id}`, join(dir, 'files.json')));
    const url = k => files[k]['1k'].jpg.url;
    return {
      color: await get(url('Diffuse'), join(dir, 'diff.jpg')),
      normal: await get(url('nor_gl'), join(dir, 'nor_gl.jpg')),
      arm: await get(url('arm'), join(dir, 'arm.jpg')),
    };
  }
  const zip = await get(`https://ambientcg.com/get?file=${id}_1K-JPG.zip`, join(dir, `${id}_1K-JPG.zip`));
  const files = unzipSync(new Uint8Array(zip), { filter: f => /_(Color|NormalGL|Roughness|AmbientOcclusion)\.jpg$/.test(f.name) });
  const pick = re => { const k = Object.keys(files).find(n => re.test(n)); return k ? Buffer.from(files[k]) : null; };
  return { color: pick(/_Color\.jpg$/), normal: pick(/_NormalGL\.jpg$/), rough: pick(/_Roughness\.jpg$/), ao: pick(/_AmbientOcclusion\.jpg$/) };
}

const fit = (img, size) => sharp(img).resize(size, size, { fit: 'fill' }).removeAlpha();

async function bakeLayer(set, layer, size, outDir) {
  const s = await fetchSource(layer.src, size);
  await fit(s.color, size).jpeg({ quality: 84, mozjpeg: true }).toFile(join(outDir, `${layer.name}_color.jpg`));
  await fit(s.normal, size).jpeg({ quality: 90, mozjpeg: true }).toFile(join(outDir, `${layer.name}_normal.jpg`));
  let orm;
  if (s.arm) orm = await fit(s.arm, size).raw().toBuffer();
  else {
    const rough = await fit(s.rough, size).greyscale().raw().toBuffer();
    const ao = s.ao ? await fit(s.ao, size).greyscale().raw().toBuffer() : Buffer.alloc(size * size, 255);
    orm = Buffer.alloc(size * size * 3);
    for (let i = 0; i < size * size; i++) { orm[i * 3] = ao[i]; orm[i * 3 + 1] = rough[i]; orm[i * 3 + 2] = 0; }
  }
  await sharp(orm, { raw: { width: size, height: size, channels: 3 } }).jpeg({ quality: 88, mozjpeg: true }).toFile(join(outDir, `${layer.name}_orm.jpg`));
  // mean albedo in linear light, for tinting and the far fade
  const { channels } = await sharp(s.color).stats();
  const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return { name: layer.name, tile: layer.tile, mean: channels.slice(0, 3).map(c => +lin(c.mean).toFixed(4)), source: layer.src.join(':') };
}

const only = process.argv[2];   // npm run textures -- ground: just one set
for (const [name, set] of Object.entries(SETS)) if (!only || name === only) {
  const outDir = join(OUT, name);
  mkdirSync(outDir, { recursive: true });
  const layers = [];
  for (const layer of set.layers) {
    process.stdout.write(`${name}/${layer.name} `);
    layers.push(await bakeLayer(name, layer, set.size, outDir));
  }
  writeFileSync(join(OUT, `${name}.json`), JSON.stringify({ size: set.size, layers }, null, 1));
  console.log();
}
console.log('textures: done');
