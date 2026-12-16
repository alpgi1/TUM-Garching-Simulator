import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { glyphMesh } from '../../src/autumn/wayfinding.js';
import { inscription } from '../models/inscriptions.mjs';
import { Model } from '../models/kit.mjs';
import register from '../sites/signs.json' with { type: 'json' };
import data from '../../assets/autumn/wayfinding.json' with { type: 'json' };
import sharp from 'sharp';

const { width, height } = await sharp('assets/autumn/wayfinding.png').metadata();
assert.deepEqual([width, height], [data.cols * data.cell, data.rows * data.cell]);
const keys = new Set();
for (const { key, site, at, size, text, style, source, msdf } of register.signs) {
  assert.ok(!keys.has(key) && register.frames[site] && text && style && source, key);
  keys.add(key);
  assert.ok(at.length === 3 && at.every(Number.isFinite) && size.every(v => v > 0));
  if (!msdf) continue;
  assert.deepEqual(data.labels[key], msdf);
  const g = glyphMesh([{ key, x: 0, y: 0, z: 0, w: size[0], h: size[1], turn: 0.72 }], data).geometry;
  assert.ok(g.attributes.position.array.every(Number.isFinite));
  assert.ok(g.attributes.uv.array.every(v => v >= 0 && v <= 1));
  assert.equal(g.index.count, 6 * msdf.reduce((n, [s]) => n + [...s].length, 0));
}
for (const key of ['drum', 'parapet']) {
  const m = new Model('proof');
  inscription(m, key, (x, y, z) => [x, y, z], 'white', 0.085);
  assert.ok(m.pos.every(Number.isFinite) && m.loose.length > 900 && !m.idx.length);
  const normals = m.nrm.filter((_, i) => i % 3 === 2);
  assert.ok(normals.some(n => n > 0.99) && normals.some(n => n < -0.99) && normals.some(n => Math.abs(n) < 0.01));
  console.log(key, m.loose.length / 3, 'triangles with fronts, backs and returns');
}
console.log(keys.size, 'entries,', Object.keys(data.labels).length, 'typeset panels');

if (process.argv.includes('--browser')) {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: [
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--use-vulkan=swiftshader',
      '--enable-features=Vulkan',
      '--disable-vulkan-surface',
      '--enable-unsafe-webgpu',
      '--ignore-gpu-blocklist',
    ],
  });
  try {
    const outputs = [];
    for (const gl of [true, false]) {
      const page = await browser.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => {
        if (m.type() === 'error' && !m.location().url.endsWith('favicon.ico')) errors.push(m.text());
      });
      await page.route('**/proof.html', route =>
        route.fulfill({
          contentType: 'text/html',
          body: readFileSync('index.html', 'utf8').match(/<script type="importmap">[\s\S]*?<\/script>/)[0],
        }),
      );
      await page.goto('http://localhost:5391/proof.html');
      const result = await page.evaluate(async forceWebGL => {
        const T = await import('three/webgpu');
        const { prepareLetters, glyphMesh } = await import('./src/autumn/wayfinding.js');
        const r = new T.WebGPURenderer({ forceWebGL });
        await r.init();
        r.setSize(760, 520);
        document.body.append(r.domElement);
        const s = new T.Scene(),
          c = new T.PerspectiveCamera(42, 760 / 520, 0.1, 100);
        s.background = new T.Color(0x005293);
        await prepareLetters(new T.TextureLoader());
        const keys = ['mi', 'hs1', 'miInfo', 'cafePlate', 'scripts', 'slides', 'road', 'bay10', 'cafeteria'];
        s.add(
          glyphMesh(
            keys.map((key, i) => ({ key, x: ((i % 3) - 1) * 1.99, y: (1 - Math.floor(i / 3)) * 1.28, z: 0, w: 1.9, h: 0.99 })),
          ),
        );
        const images = [];
        for (const z of [5.5, 11, 22]) {
          c.position.z = z;
          r.render(s, c);
          await r.backend.device?.queue.onSubmittedWorkDone();
          r.render(s, c);
          await r.backend.device?.queue.onSubmittedWorkDone();
          images.push(r.domElement.toDataURL('image/png').split(',')[1]);
        }
        const webgpu = !!r.backend.isWebGPUBackend;
        r.dispose();
        return { webgpu, images };
      }, gl);
      assert.equal(result.webgpu, !gl);
      assert.deepEqual(errors, []);
      outputs.push(await Promise.all(result.images.map(b64 => sharp(Buffer.from(b64, 'base64')).removeAlpha().raw().toBuffer())));
      await page.close();
    }
    for (const [i, a] of outputs[0].entries()) {
      const b = outputs[1][i];
      const error = a.reduce((n, x, j) => n + Math.abs(x - b[j]), 0) / a.length;
      assert.ok(error < 2);
      for (const pixels of [a, b]) assert.ok(pixels.filter((v, j) => !(j % 3) && v > 155).length > 300);
      console.log(5.5 * 2 ** i, 'm, mean WebGL/WebGPU channel difference', error.toFixed(3));
    }
  } finally {
    await browser.close();
  }
}
