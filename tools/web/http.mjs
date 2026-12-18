// Index one release at startup. The event loop also runs the 10 Hz room clock,
// so avoid synchronous disk reads while serving a burst of new visitors.
import { brotliCompressSync, gzipSync } from 'node:zlib';
import { createServer } from 'node:http';
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { pipeline } from 'node:stream';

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

// A gzip pack is application data, never a Content-Encoding variant.
function catalogue(root, indexTransform) {
  const entries = new Map();
  const html = readFileSync(resolve(root, 'index.html'), 'utf8');
  const files = new Set(['index.html', ...(html.match(/res\/[a-f0-9]{20}\.[a-z0-9]+/g) ?? [])]);
  if (files.size < 2) throw Error('Run npm run build:web before starting the web server.');
  for (const path of files) {
    const variants = new Map();
    if (path === 'index.html' && indexTransform) {
      // Generate variants once so runtime settings never enter the static release.
      const raw = Buffer.from(indexTransform(html));
      for (const [coding, data] of [['identity', raw], ['br', brotliCompressSync(raw)], ['gzip', gzipSync(raw)]])
        variants.set(coding, { data, size: data.length });
      entries.set('/index.html', variants);
      continue;
    }
    for (const [coding, suffix] of [['br', '.br'], ['gzip', '.gzip'], ['identity', '']]) {
      const file = resolve(root, path + suffix);
      const stat = statSync(file, { throwIfNoEntry: !suffix });
      if (!stat) continue;
      const size = stat.size;
      // Small files are frequently requested together. Stream the larger ones
      // under socket backpressure and cancel disk reads on client disconnect.
      variants.set(coding, { file, size, data: size <= 32768 ? readFileSync(file) : null });
    }
    entries.set('/' + path, variants);
  }
  return entries;
}

function negotiate(header = '', variants) {
  const weights = new Map();
  for (const part of header.toLowerCase().split(',')) {
    const [coding, q = '1'] = part.trim().split(/\s*;\s*q\s*=\s*/);
    weights.set(coding, Number(q));
  }
  let best = 0, selected;
  for (const coding of variants.keys()) {
    const q = weights.get(coding) ?? (coding === 'identity' ? 0 : weights.get('*'));
    if (q > best && q <= 1) {
      selected = coding;
      best = q;
    }
  }
  if (selected) return selected;
  if ((weights.get('identity') ?? weights.get('*')) !== 0) return 'identity';
}

export function serve(root = resolve('dist/web'), intercept, indexTransform) {
  const entries = catalogue(root, indexTransform);
  return createServer((req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Cache-Control', 'no-store');
    if (intercept?.(req, res)) return;
    if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    const path = req.url.split('?')[0];
    const index = path === '/' || path === '/index.html';
    const variants = entries.get(index ? '/index.html' : path);
    if (!variants) return res.writeHead(404).end();
    const coding = negotiate(req.headers['accept-encoding'], variants);
    const restricted = res.hasHeader('Vary');
    res.appendHeader('Vary', 'Accept-Encoding');
    if (!coding) return res.writeHead(406).end();
    const { file, size, data } = variants.get(coding);
    if (!index) res.setHeader('Cache-Control', restricted ? 'private, no-cache' : 'public, max-age=31536000, immutable');
    res.setHeader('Content-Type', types[index ? '.html' : extname(path)] || 'application/octet-stream');
    res.setHeader('Content-Length', size);
    if (coding !== 'identity') res.setHeader('Content-Encoding', coding);
    if (req.method === 'HEAD') return res.end();
    if (data) return res.end(data);
    pipeline(createReadStream(file), res, () => {});
  });
}
