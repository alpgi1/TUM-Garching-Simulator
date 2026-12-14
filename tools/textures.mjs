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
// A layer may be turned a quarter (`turn`, e.g. to run wood grain up a wall) and have its colour's saturation and
// lightness scaled (`sat`, `light`). Laid stones drawn by made.mjs also record their stones across and rows per repeat (`laid`).
//
// and assets/textures/<set>.json with the layer order, each layer's size on the ground (metres per repeat) and mean
// albedo, which the shaders use for tinting and for the far-distance fade. Each set becomes one texture array in the
// browser (src/look/texarray.js), so every layer in a set has the same pixel size.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { unzipSync } from 'fflate';
import { MADE, makeSurface } from './made.mjs';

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
      { name: 'slabs', src: ['polyhaven', 'concrete_tiles_02'], tile: 1.8 },              // not drawn at the moment
      { name: 'plate', src: ['made', 'plate'], tile: 2.0 },
      { name: 'sett', src: ['made', 'sett'], tile: 1.6 },
      { name: 'block', src: ['made', 'block'], tile: 1.6 },
      { name: 'asphalt', src: ['ambientcg', 'Asphalt015'], tile: 1.25 },        // stones of 2-8 mm, as on the campus roads
      { name: 'gravel', src: ['polyhaven', 'gravel_floor'], tile: 2.25 },
      { name: 'dirt', src: ['polyhaven', 'park_dirt'], tile: 3.0 },
      { name: 'tartan', src: ['polyhaven', 'rubberized_track'], tile: 2.0 },
      { name: 'darksett', src: ['made', 'darksett'], tile: 1.6 },
    ],
  },
  facade: {
    size: 1024,
    layers: [
      { name: 'plaster', src: ['polyhaven', 'white_stucco_02'], tile: 1.8 },
      { name: 'concrete', src: ['polyhaven', 'concrete_slab_wall'], tile: 2.3 },
      { name: 'metal', src: ['polyhaven', 'painted_metal_shutter'], tile: 2.0 },
      { name: 'brick', src: ['polyhaven', 'large_red_bricks'], tile: 2.0 },
      { name: 'pebbles', src: ['polyhaven', 'clean_pebbles'], tile: 2.0 },
      { name: 'bitumen', src: ['polyhaven', 'bitumen'], tile: 4.0 },
      { name: 'sedum', src: ['ambientcg', 'Moss001'], tile: 0.9 },
      { name: 'tiles', src: ['ambientcg', 'RoofingTiles014A'], tile: 2.9 },
      // veneer panels (the Mensa's Kerto): rotary-cut veneer, the grain turned to run up the wall
      { name: 'timber', src: ['polyhaven', 'okoume_veneer'], tile: 1.0, turn: true },
      // fair-faced concrete with formwork joints and tie holes, for the LoD2 walls
      { name: 'formed', src: ['polyhaven', 'concrete_wall_008'], tile: 2.7 },
    ],
  },
  bark: {
    size: 1024,
    layers: [
      { name: 'brown', src: ['polyhaven', 'bark_brown_02'], tile: 1.0, sat: 0.75 },
      { name: 'pine', src: ['polyhaven', 'pine_bark'], tile: 2.0 },
      { name: 'plane', src: ['polyhaven', 'bark_platanus'], tile: 1.5 },
      { name: 'smooth', src: ['ambientcg', 'Bark005'], tile: 0.8, sat: 0.35, light: 1.4 },  // hornbeam: smooth, silver-grey, fluted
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

const fit = (img, size, turn) => { const s = sharp(img).resize(size, size, { fit: 'fill' }).removeAlpha(); return turn ? s.rotate(90) : s; };
/** The colour picture, with its saturation and lightness scaled by `sat` and `light` (1 = as photographed). */
const colourOf = async (img, size, turn, sat = 1, light = 1) => sat === 1 && light === 1 ? fit(img, size, turn)
  : sharp(await fit(img, size, turn).toBuffer()).modulate({ saturation: sat, brightness: light });

async function bakeLayer(set, layer, size, outDir) {
  const s = await fetchSource(layer.src, size), turn = !!layer.turn;
  const colour = await colourOf(s.color, size, turn, layer.sat, layer.light);
  await colour.clone().jpeg({ quality: 86, mozjpeg: true }).toFile(join(outDir, `${layer.name}_color.jpg`));
  let normal = await fit(s.normal, size, turn).raw().toBuffer();
  // a quarter turn clockwise: the picture's old up is the new right, its old right the new down
  if (turn) for (let i = 0; i < normal.length; i += 3) { const r = normal[i]; normal[i] = normal[i + 1]; normal[i + 1] = 255 - r; }
  await sharp(normal, { raw: { width: size, height: size, channels: 3 } }).jpeg({ quality: 90, mozjpeg: true }).toFile(join(outDir, `${layer.name}_normal.jpg`));
  let orm;
  if (s.arm) orm = await fit(s.arm, size, turn).raw().toBuffer();
  else {
    const rough = await fit(s.rough, size, turn).greyscale().raw().toBuffer();
    const ao = s.ao ? await fit(s.ao, size, turn).greyscale().raw().toBuffer() : Buffer.alloc(size * size, 255);
    orm = Buffer.alloc(size * size * 3);
    for (let i = 0; i < size * size; i++) { orm[i * 3] = ao[i]; orm[i * 3 + 1] = rough[i]; orm[i * 3 + 2] = 0; }
  }
  await sharp(orm, { raw: { width: size, height: size, channels: 3 } }).jpeg({ quality: 88, mozjpeg: true }).toFile(join(outDir, `${layer.name}_orm.jpg`));
  // mean albedo in linear light, for tinting and the far fade
  const { channels } = await sharp(await colour.clone().toBuffer()).stats();      // stats() would skip modulate()
  const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const out = { name: layer.name, tile: layer.tile, mean: channels.slice(0, 3).map(c => +lin(c.mean).toFixed(4)), source: layer.src.join(':') };
  // laid stones (made surfaces): stones across and rows per repeat, so the ground shader can shuffle whole rows
  if (layer.src[0] === 'made') out.laid = [MADE[layer.src[1]].cols, MADE[layer.src[1]].rows];
  return out;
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
