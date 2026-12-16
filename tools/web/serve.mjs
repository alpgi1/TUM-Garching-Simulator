// Run after npm run build:web. The .gz packs are application data, so they
// pass through untouched. Only standard text resources use Content-Encoding.
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.md': 'text/markdown; charset=utf-8',
};
export function serve(root = resolve('dist/web')) {
  return createServer((req, res) => {
    const path = req.url.split('?')[0];
    const index = path === '/' || path === '/index.html';
    if (!index && !/^\/res\/[a-f0-9]{20}\.[a-z0-9]+$/.test(path)) {
      res.writeHead(404).end();
      return;
    }
    const file = index ? resolve(root, 'index.html') : resolve(root, '.' + path);
    if (!existsSync(file)) {
      res.writeHead(404).end();
      return;
    }
    const br = /\bbr\b/.test(req.headers['accept-encoding'] || '') && existsSync(file + '.br');
    const data = readFileSync(file + (br ? '.br' : ''));
    res.writeHead(200, {
      'Cache-Control': index ? 'no-store' : 'public, max-age=31536000, immutable',
      'Content-Type': types[extname(file)] || 'application/octet-stream',
      'Content-Length': data.length,
      Vary: 'Accept-Encoding',
      ...(br ? { 'Content-Encoding': 'br' } : {}),
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const port = Number(process.env.PORT ?? 5394);
  serve().listen(port, '127.0.0.1', () => console.log('Web build on http://127.0.0.1:' + port + '/'));
}
