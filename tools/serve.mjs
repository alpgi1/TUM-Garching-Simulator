// serve.mjs: tiny no-cache static server for development.
//
//   npm run dev            # http://localhost:5391
//
// Serves the repository root (index.html, src/, data/pack/, node_modules/ for the import map) with caching off, so a
// reload always shows the latest code. POST /__snap with a PNG body saves it to .snaps/<name>.png (used by the
// in-page snap() debug handle, so screenshots from the player's camera land on disk).
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = +process.argv[2] || 5391;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.gz': 'application/octet-stream', '.bin': 'application/octet-stream',
  '.ktx2': 'image/ktx2', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.md': 'text/markdown; charset=utf-8',
};

createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'POST' && url.pathname === '/__snap') {
    const name = (url.searchParams.get('name') || `snap-${Date.now()}`).replace(/[^\w.-]/g, '_');
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => {
      mkdirSync(join(ROOT, '.snaps'), { recursive: true });
      const file = join(ROOT, '.snaps', name.endsWith('.png') ? name : `${name}.png`);
      writeFileSync(file, Buffer.concat(chunks));
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ saved: file.slice(ROOT.length + 1) }));
    });
    return;
  }
  let path = normalize(join(ROOT, decodeURIComponent(url.pathname)));
  if (!path.startsWith(ROOT + sep) && path !== ROOT) { res.writeHead(403).end(); return; }
  if (existsSync(path) && statSync(path).isDirectory()) path = join(path, 'index.html');
  if (!existsSync(path) || path.includes(`${sep}data${sep}raw${sep}`)) { res.writeHead(404).end('not found'); return; }
  res.writeHead(200, {
    'Content-Type': TYPES[extname(path)] || 'application/octet-stream',
    'Cache-Control': 'no-store',
    'Cross-Origin-Opener-Policy': 'same-origin',
  });
  createReadStream(path).pipe(res);
}).listen(PORT, () => console.log(`dev server: http://localhost:${PORT}`));
