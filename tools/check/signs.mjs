import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { glyphMesh } from '../../src/autumn/wayfinding.js';
import { inscription } from '../models/inscriptions.mjs';
import { Model } from '../models/kit.mjs';
import register from '../sites/signs.json' with { type: 'json' };
import data from '../../assets/autumn/wayfinding.json' with { type: 'json' };
import sharp from 'sharp';
import { bikeGeometry, KIND } from '../../src/world/bike.js';
import { createStations } from '../../src/world/stations.js';
import { terminalPrints, departureBays, guides } from '../../src/autumn/transitFurniture.js';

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

// The simulated artwork and registered sites must agree about routes and positions.
assert.deepEqual(
  departureBays.map(b => b.routes.map(([line]) => line)),
  [['690', 'X660'], ['292'], ['230', 'X201', 'X205']],
);
for (const { n, x, z, routes } of departureBays) {
  const panel = register.signs.find(sign => sign.key === 'bay' + n);
  assert.ok(Math.hypot(panel.at[0] - x, panel.at[2] - z) < 0.001);
  for (const [number, to] of routes) assert.ok(panel.text.includes(number + ' ' + to));
}
assert.deepEqual(
  register.signs.find(sign => sign.key === 'guideU6').otherCentresXZ,
  guides.slice(1).map(([, x, z]) => [x, z]),
);
for (const [key] of terminalPrints()) assert.ok(keys.has(key), key);

// Quads viewed from either side read left to right. At the basket's front
// the right edge is towards negative z in the bike's local coordinates.
const { position, aM, normal, uv } = bikeGeometry().attributes;
let corners = 0;
for (let i = 0; i < position.count; i++) {
  if (aM.getZ(i) !== KIND.decal) continue;
  const right = normal.getX(i) > 0.99 ? -position.getZ(i) : (position.getX(i) + 0.62) * normal.getZ(i);
  assert.equal(uv.getX(i), right > 0 ? 1 : 0);
  corners++;
}
assert.equal(corners, 12);
const station = createStations({ surfaceAt: () => 0 }).stations.find(row => row.station.stele);
for (const mesh of station.lods) {
  const { position, aM } = mesh.geometry.attributes;
  let points = 0;
  for (let i = 0; i < position.count; i++) if (aM.getZ(i) === KIND.decal && position.getY(i) > 2) points++;
  assert.equal(points, 12, 'two printed faces on the mobility point');
}
console.log('Terminal signage, myRadl basket, rear panels and station marks passed');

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
