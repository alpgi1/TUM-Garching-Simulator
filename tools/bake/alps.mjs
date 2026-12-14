// alps.mjs: the skyline seen from the campus, mostly the Alps 60-150 km to the south.
//
// Source: AWS Terrain Tiles ("terrarium" encoding, zoom 9, about 200 m per pixel), fetched once into data/raw/alps.
// Height = R * 256 + G + B / 256 - 32768 metres. For every compass direction we walk outwards from the campus and keep
// the highest elevation angle, with the earth's curvature and normal refraction (k = 0.13) taken into account. Two
// layers: the near hills (up to NEAR_KM) and everything (the main chain). The browser draws them as two rings
// (src/look/alps.js) with snow, sun-facing slopes and the haze of the real distance.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { worldToLatLon } from '../config.mjs';

const Z = 9, TILE = 256;
const BOX = { south: 46.6, north: 48.5, west: 9.8, east: 13.6 };
const N_AZ = 4096, D0 = 25000, D1 = 220000, STEP = 150, NEAR_KM = 75;   // nearer than D0 the outer fields take over
const R_EFF = 6371000 / (1 - 0.13);
const UA = 'campus-sim-dem-tool/1.0';

const tileX = lon => Math.floor((lon + 180) / 360 * 2 ** Z);
const tileY = lat => { const r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** Z); };

async function download(url, tries = 4) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA, Connection: 'close' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (e) {
      if (i >= tries) throw new Error(`${url}: ${e.message}`);
      await new Promise(r => setTimeout(r, 500 * i));
    }
  }
}

async function loadTiles(cacheDir) {
  mkdirSync(cacheDir, { recursive: true });
  const x0 = tileX(BOX.west), x1 = tileX(BOX.east), y0 = tileY(BOX.north), y1 = tileY(BOX.south);
  const tiles = new Map();
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
    const file = join(cacheDir, `${Z}_${x}_${y}.png`);
    if (!existsSync(file)) writeFileSync(file, await download(`https://elevation-tiles-prod.s3.amazonaws.com/terrarium/${Z}/${x}/${y}.png`));
    const { data, info } = await sharp(readFileSync(file)).raw().toBuffer({ resolveWithObject: true });
    const h = new Float32Array(TILE * TILE);
    for (let i = 0; i < TILE * TILE; i++) h[i] = data[i * info.channels] * 256 + data[i * info.channels + 1] + data[i * info.channels + 2] / 256 - 32768;
    tiles.set(`${x}_${y}`, h);
  }
  return { tiles, count: (x1 - x0 + 1) * (y1 - y0 + 1) };
}

function sampler(tiles) {
  const px = (lat, lon) => {
    const r = lat * Math.PI / 180;
    return [(lon + 180) / 360 * 2 ** Z * TILE, (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** Z * TILE];
  };
  const at = (gx, gy) => {
    const t = tiles.get(`${Math.floor(gx / TILE)}_${Math.floor(gy / TILE)}`);
    return t ? t[(gy % TILE) * TILE + (gx % TILE)] : NaN;
  };
  return (lat, lon) => {
    const [x, y] = px(lat, lon), ix = Math.floor(x - 0.5), iy = Math.floor(y - 0.5), fx = x - 0.5 - ix, fy = y - 0.5 - iy;
    const a = at(ix, iy), b = at(ix + 1, iy), c = at(ix, iy + 1), d = at(ix + 1, iy + 1);
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
  };
}

/** Returns { meta, arrays } for a pack: per azimuth (0 = north, clockwise) and layer, angle (rad), distance (km), altitude (m). */
export async function bakeAlps(cacheDir, eyeHeight) {
  const { tiles, count } = await loadTiles(cacheDir);
  const height = sampler(tiles);
  const [lat0, lon0] = worldToLatLon(0, 0);
  const φ1 = lat0 * Math.PI / 180, λ1 = lon0 * Math.PI / 180, R = 6371000;
  const layers = [0, 1].map(() => ({ angle: new Float32Array(N_AZ), dist: new Float32Array(N_AZ), alt: new Float32Array(N_AZ) }));
  for (let k = 0; k < N_AZ; k++) {
    const θ = k / N_AZ * 2 * Math.PI;
    const best = [[-1, 0, 0], [-1, 0, 0]];
    for (let d = D0; d <= D1; d += STEP) {
      const δ = d / R;
      const φ2 = Math.asin(Math.sin(φ1) * Math.cos(δ) + Math.cos(φ1) * Math.sin(δ) * Math.cos(θ));
      const λ2 = λ1 + Math.atan2(Math.sin(θ) * Math.sin(δ) * Math.cos(φ1), Math.cos(δ) - Math.sin(φ1) * Math.sin(φ2));
      const lat = φ2 * 180 / Math.PI, lon = λ2 * 180 / Math.PI;
      if (lat < BOX.south || lat > BOX.north || lon < BOX.west || lon > BOX.east) continue;
      const h = height(lat, lon);
      if (!Number.isFinite(h)) continue;
      const a = Math.atan2(h - eyeHeight - d * d / (2 * R_EFF), d);
      if (a > best[1][0]) best[1] = [a, d, h];
      if (d <= NEAR_KM * 1000 && a > best[0][0]) best[0] = [a, d, h];
    }
    best.forEach(([a, d, h], l) => { layers[l].angle[k] = Math.max(a, -0.01); layers[l].dist[k] = d / 1000; layers[l].alt[k] = h; });
  }
  let peak = 0, peakAz = 0;
  layers[1].angle.forEach((a, k) => { if (a > layers[1].angle[peak]) { peak = k; peakAz = k / N_AZ * 360; } });
  const arrays = {};
  layers.forEach((L, l) => { arrays[`angle${l}`] = L.angle; arrays[`dist${l}`] = L.dist; arrays[`alt${l}`] = L.alt; });
  return {
    meta: { n: N_AZ, nearKm: NEAR_KM, eyeHeight, tiles: count, zoom: Z },
    arrays,
    summary: `${count} tiles; highest point of the skyline ${(layers[1].angle[peak] * 180 / Math.PI).toFixed(2)}° at azimuth ${peakAz.toFixed(1)}°, ` +
      `${layers[1].dist[peak].toFixed(0)} km away, ${layers[1].alt[peak].toFixed(0)} m`,
  };
}
