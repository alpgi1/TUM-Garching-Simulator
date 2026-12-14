// fetch.mjs: download the raw open data into data/raw/ (git-ignored), once.
//
//   npm run fetch            # everything missing
//   npm run fetch -- --force # re-download everything
//
// The tiles (LoD2, DGM1, aerial photo, laser points) are checked against the SHA-256 values in the official metalink (.meta4) files. The land-use
// zip and the tree GeoPackage have no metalink; their size and hash are written to data/raw/manifest.json so a later
// run can tell when the source changed. OpenStreetMap is fetched by bake.mjs (one Overpass query, cached).
import { createHash } from 'node:crypto';
import { createWriteStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzipSync } from 'fflate';
import { SOURCES, USER_AGENT } from './config.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RAW = join(ROOT, 'data', 'raw');
const force = process.argv.includes('--force');
mkdirSync(RAW, { recursive: true });

const manifestPath = join(RAW, 'manifest.json');
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {};

async function sha256(path) {
  const h = createHash('sha256');
  await pipeline((await import('node:fs')).createReadStream(path), h);
  return h.digest('hex');
}

// The Bavarian servers serve ~100-250 KB/s per connection, so big files are fetched as parallel byte ranges.
const PART = 4 * 1024 * 1024, LANES = 6;

async function rangedDownload(url, dest, size) {
  const fs = await import('node:fs/promises');
  const fh = await fs.open(dest + '.part', 'w');
  try {
    await fh.truncate(size);
    const parts = [];
    for (let s = 0; s < size; s += PART) parts.push([s, Math.min(size, s + PART) - 1]);
    let next = 0, done = 0;
    const lane = async () => {
      while (next < parts.length) {
        const [a, b] = parts[next++];
        for (let attempt = 1; ; attempt++) {
          try {
            const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Range: `bytes=${a}-${b}` } });
            if (res.status !== 206) throw new Error(`HTTP ${res.status} for a range request`);
            const buf = Buffer.from(await res.arrayBuffer());
            if (buf.length !== b - a + 1) throw new Error(`short range ${buf.length}`);
            await fh.write(buf, 0, buf.length, a);
            done += buf.length;
            process.stdout.write(`  ${dest.split('/').pop()} ${Math.floor(100 * done / size)}%   \r`);
            break;
          } catch (e) {
            if (attempt >= 4) throw e;
            await new Promise(r => setTimeout(r, 2000 * attempt));
          }
        }
      }
    };
    await Promise.all(Array.from({ length: LANES }, lane));
  } finally { await fh.close(); }
}

async function download(urls, dest, expect = {}) {
  for (const url of urls) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        let size = expect.size || 0;
        if (!size) { // ask for one byte: a server that supports ranges tells the full size in Content-Range
          const probe = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Range: 'bytes=0-0' } });
          await probe.arrayBuffer();
          size = probe.status === 206 ? +(/\/(\d+)$/.exec(probe.headers.get('content-range') || '')?.[1] || 0) : 0;
        }
        if (size > PART) await rangedDownload(url, dest, size);
        else {
          const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          await pipeline(Readable.fromWeb(res.body), createWriteStream(dest + '.part'));
        }
        const got = statSync(dest + '.part').size;
        const hash = await sha256(dest + '.part');
        if (expect.sha256 && hash !== expect.sha256) throw new Error(`SHA-256 mismatch (${hash})`);
        (await import('node:fs')).renameSync(dest + '.part', dest);
        process.stdout.write(`  ${dest.split('/').pop()} ${(got / 1e6).toFixed(1)} MB ok\n`);
        return { size: got, sha256: hash, url };
      } catch (e) {
        console.warn(`  ${url} attempt ${attempt}: ${e.message}`);
        await new Promise(r => setTimeout(r, 3000 * attempt));
      }
    }
  }
  throw new Error(`Could not download ${dest}`);
}

function parseMetalink(xml) {
  const files = {};
  for (const m of xml.matchAll(/<file name="([^"]+)">([\s\S]*?)<\/file>/g)) {
    const body = m[2];
    files[m[1]] = {
      size: +(/<size>(\d+)<\/size>/.exec(body)?.[1] || 0),
      sha256: /<hash type="sha-256">([0-9a-f]+)<\/hash>/.exec(body)?.[1],
      urls: [...body.matchAll(/<url>([^<]+)<\/url>/g)].map(u => u[1]),
    };
  }
  return files;
}

async function fromMetalink(name, { metalink, files }) {
  console.log(`${name}: reading metalink`);
  const res = await fetch(metalink, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) throw new Error(`${name} metalink: HTTP ${res.status}`);
  const index = parseMetalink(await res.text());
  await Promise.all(files.map(async f => {
    const meta = index[f];
    if (!meta) throw new Error(`${name}: ${f} is not in the metalink`);
    const dest = join(RAW, name, f);
    mkdirSync(dirname(dest), { recursive: true });
    if (!force && existsSync(dest) && statSync(dest).size === meta.size && manifest[`${name}/${f}`]?.sha256 === meta.sha256) {
      console.log(`  ${f} up to date`);
      return;
    }
    manifest[`${name}/${f}`] = await download(meta.urls, dest, meta);
  }));
}

async function single(name, { url, file }) {
  const dest = join(RAW, name, file);
  mkdirSync(dirname(dest), { recursive: true });
  if (!force && existsSync(dest) && manifest[`${name}/${file}`]?.size === statSync(dest).size) {
    console.log(`${name}: ${file} up to date`);
    return;
  }
  console.log(`${name}: downloading ${file}`);
  manifest[`${name}/${file}`] = await download([url], dest);
}

/** The land-use zip holds a shapefile (Nutzung.*): unpack it into landuse/tn/, where the bake reads it. Data, never run. */
function unpackLanduse() {
  const zip = join(RAW, 'landuse', SOURCES.landuse.file), out = join(RAW, 'landuse', 'tn');
  if (!force && existsSync(join(out, 'Nutzung.shp')) && statSync(join(out, 'Nutzung.shp')).mtimeMs >= statSync(zip).mtimeMs) return;
  const files = unzipSync(new Uint8Array(readFileSync(zip)), { filter: f => /^Nutzung\.(shp|shx|dbf|prj|cpg)$/.test(f.name) });
  mkdirSync(out, { recursive: true });
  for (const [name, bytes] of Object.entries(files)) writeFileSync(join(out, name), bytes);
  console.log(`landuse: unpacked ${Object.keys(files).length} files into landuse/tn`);
}

await Promise.all([
  fromMetalink('lod2', SOURCES.lod2),
  fromMetalink('dgm1', SOURCES.dgm1),
  single('landuse', SOURCES.landuse),
]);
unpackLanduse();
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
await fromMetalink('dop20', SOURCES.dop20);
await fromMetalink('laser', SOURCES.laser);
await single('trees', SOURCES.trees);
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
console.log('fetch: done');
