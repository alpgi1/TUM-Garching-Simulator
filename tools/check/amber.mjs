// Run node tools/check/amber.mjs. Add --browser with the dev server on :5391.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { DataUtils, HalfFloatType, LinearFilter } from 'three/webgpu';
import { amberLut, amberRGB } from '../../src/look/amber.js';

function read(map, r, g, b) {
  const { width: n, data } = map.image;
  const out = [0, 0, 0],
    v = [r, g, b].map(x => x * (n - 1));
  const lo = v.map(x => Math.min(n - 2, Math.floor(x)));
  for (let corner = 0; corner < 8; corner++) {
    let weight = 1,
      j = 0;
    for (let index = 2; index >= 0; index--) {
      const hi = (corner >> index) & 1;
      const t = v[index] - lo[index];
      weight *= hi ? t : 1 - t;
      j = j * n + lo[index] + hi;
    }
    for (let c = 0; c < 3; c++) out[c] += weight * DataUtils.fromHalfFloat(data[4 * j + c]);
  }
  return out;
}

function compare(map) {
  let total = 0,
    max = 0,
    n = 0;
  // Use off-grid colours to exercise all interpolation directions.
  for (let i = 0; i < 35; i++)
    for (let j = 0; j < 35; j++)
      for (let k = 0; k < 35; k++) {
        const color = [i / 34, j / 34, k / 34];
        const exact = amberRGB(...color),
          got = read(map, ...color);
        for (let ch = 0; ch < 3; ch++) {
          assert.ok(got[ch] >= 0 && got[ch] <= 1);
          const delta = 255 * Math.abs(got[ch] - exact[ch]);
          total += delta;
          max = Math.max(max, delta);
          n++;
        }
      }
  return { edge: map.image.width, bytes: map.image.data.byteLength, mean: total / n, max };
}

const cube = amberLut();
assert.equal(cube.type, HalfFloatType);
assert.equal(cube.magFilter, LinearFilter);
assert.equal(cube.minFilter, LinearFilter);
assert.equal(cube.generateMipmaps, false);
assert.equal(cube.image.data.byteLength, 39304);
const table = [compare(amberLut(9)), compare(cube), compare(amberLut(33))];
console.table(table);
assert.ok(table[1].mean < table[0].mean && table[1].max < 0.5);
const byte = rgb => rgb.map(x => Math.round(x * 255));
const ramp = Array.from({ length: 256 }, (_, i) => read(cube, i / 255, i / 255, i / 255));
assert.deepEqual(byte(ramp[0]), [5, 9, 17]);
assert.deepEqual(byte(ramp.at(-1)), [255, 250, 239]);
for (let i = 1; i < 256; i++) for (let c = 0; c < 3; c++) assert.ok(ramp[i][c] > ramp[i - 1][c]);
console.log('Strictly rising greys, cool shadows and warm paper white passed');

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
    const colors = [
      [0, 0, 0],
      [255, 255, 255],
      [188, 152, 125],
      [5, 75, 183],
      [220, 46, 3],
      [57, 174, 79],
      [45, 70, 133],
      [128, 128, 128],
    ];
    const expected = colors.flatMap(rgb => [...byte(read(cube, ...rgb.map(x => x / 255))), 255]);
    for (const webgl of [true, false]) {
      const page = await browser.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => {
        if (m.type() === 'error') errors.push(m.text());
      });
      await page.route('**/grade.html', route =>
        route.fulfill({
          contentType: 'text/html',
          body:
            '<link rel="icon" href="data:,">' +
            readFileSync('index.html', 'utf8').match(/<script type="importmap">[\s\S]*?<\/script>/)[0],
        }),
      );
      await page.goto('http://localhost:5391/grade.html');
      const result = await page.evaluate(
        async ({ webgl, colors }) => {
          const T = await import('three/webgpu'),
            { uv, texture, vec4 } = await import('three/tsl');
          const { sampleGrade } = await import('./src/look/amber.js');
          const { createPipeline } = await import('./src/look/post.js');
          const renderer = new T.WebGPURenderer({ forceWebGL: webgl });
          await renderer.init();
          const scene = new T.Scene(),
            camera = new T.PerspectiveCamera();
          const build = () => createPipeline(renderer, scene, camera, { aa: 'none', ao: false, bloom: false });
          const off = build();
          if (off.nodes.lut) throw Error('Default grade allocated a cube');
          history.replaceState(null, '', '?lut=amber');
          const on = build();
          // Also compile the complete ungraded and graded post graphs against
          // a tiny empty scene, including the display transform and vignette.
          renderer.setSize(8, 1);
          scene.background = new T.Color(0xeca25b);
          off.pipeline.render();
          on.pipeline.render();
          const source = new T.DataTexture(new Uint8Array(colors.flatMap(rgb => [...rgb, 255])), colors.length, 1);
          source.needsUpdate = true;
          const material = new T.MeshBasicNodeMaterial();
          material.fragmentNode = vec4(sampleGrade(texture(source, uv()).rgb, on.nodes.lut), 1);
          const quad = new T.QuadMesh(material);
          const target = new T.RenderTarget(colors.length, 1);
          renderer.setRenderTarget(target);
          quad.render(renderer);
          const actual = await renderer.readRenderTargetPixelsAsync(target, 0, 0, colors.length, 1);
          return { webgpu: !!renderer.backend.isWebGPUBackend, rgba: Array.from(actual.slice(0, colors.length * 4)) };
        },
        { webgl, colors },
      );
      assert.equal(result.webgpu, !webgl);
      assert.deepEqual(errors, []);
      const max = Math.max(...result.rgba.map((n, i) => Math.abs(n - expected[i])));
      console.log(webgl ? 'WebGL 2' : 'WebGPU', 'maximum channel error', max);
      assert.ok(max <= 1);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
