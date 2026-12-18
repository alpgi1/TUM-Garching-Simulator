// Verify the wire representation rather than fetch's automatically inflated response.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { request } from 'node:http';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';
import sharp from 'sharp';
import { serve } from '../web/http.mjs';

const read = name => readFileSync('dist/web/' + name);
const html = read('index.html');
const { files, small } = JSON.parse(html.toString().match(/id="delivery">(.+?)<\/script>/s)[1]);
const sheet = read(files['boot/materials.bin']);
const packed = Object.entries(small).filter(([, p]) => p.path === 'boot/materials.bin');
let start = 0;
for (const [name, item] of packed) {
  assert.equal(item.offset, start);
  start += item.bytes;
  const image = sheet.subarray(item.offset, start);
  const original = await sharp(name)
    .resize({ width: 96, height: 96, fit: 'inside' })
    .webp({ quality: 79, alphaQuality: 95 }).toBuffer();
  assert(image.equals(original), 'Changed swatch ' + name);
}
assert(packed.length > 0 && start === sheet.length);

const server = serve().listen(0, '127.0.0.1');
await once(server, 'listening');
const get = (path, coding, method = 'GET') => new Promise((resolve, reject) => {
  request({ host: '127.0.0.1', port: server.address().port, path, method,
    headers: { 'Accept-Encoding': coding } }, res => {
    const chunks = [];
    res.on('data', b => chunks.push(b));
    res.once('error', reject);
    res.once('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
  }).on('error', reject).end();
});
try {
  const js = html.toString().match(/href="(res\/[a-f\d]+\.js)"/)[1];
  for (const [path, bytes] of [['/?skip=1', html], ['/' + js, read(js)]]) {
    for (const [header, coding, decode] of [
      ['gzip, br', 'br', brotliDecompressSync],
      ['br;q=0,gzip', 'gzip', gunzipSync],
      ['gzip;q=0.8,br;q=0.1', 'gzip', gunzipSync],
      ['identity', undefined, b => b],
    ]) {
      const r = await get(path, header);
      assert.equal(r.status, 200);
      assert.equal(r.headers['content-encoding'], coding);
      assert.equal(r.headers.vary, 'Accept-Encoding');
      assert.equal(r.headers['content-length'], String(r.body.length));
      assert(decode(r.body).equals(bytes));
      const h = await get(path, header, 'HEAD');
      assert.equal(h.body.length, 0);
      assert.equal(h.headers['content-length'], r.headers['content-length']);
    }
  }
  if (process.env.CAMPUS_ACCESS === 'public' && (process.env.PUBLIC_ORIGIN || process.env.RENDER_EXTERNAL_HOSTNAME)) {
    const url = new URL(html.toString().match(/property="og:image" content="([^"]+)"/)[1]);
    assert.equal(url.origin, process.env.PUBLIC_ORIGIN || 'https://' + process.env.RENDER_EXTERNAL_HOSTNAME);
    assert.equal(url.pathname, '/' + files['share.jpg']);
    const cover = await get(url.pathname, 'identity');
    assert.equal(cover.headers['content-type'], 'image/jpeg');
    assert(cover.body.equals(read(files['share.jpg'])));
  }
  const pack = files['data/pack/surface.bin.gz'];
  const raw = await get('/' + pack, 'gzip,br');
  assert.equal(raw.headers['content-encoding'], undefined);
  assert.match(raw.headers['cache-control'], /immutable/);
  assert(raw.body.equals(read(pack)));
  assert.equal((await get('/' + pack, 'identity;q=0')).status, 406);
  assert.equal((await get('/', 'br', 'POST')).status, 405);
  for (const path of ['/res/../index.html', '/' + js + '.br', '/package.json', '/server.mjs'])
    assert.equal((await get(path, 'br')).status, 404);
  console.log(packed.length, 'identical previews in one request. Content negotiation, raw packs, cache and HEAD passed.');
} finally {
  server.close();
}
