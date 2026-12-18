// From the repository root run node tools/standalone/autumn.mjs to make a local, single-file demo.
import { stops } from '../../src/world/stops.js';
import { uiStyle } from '../ui-style.mjs';
import { build } from 'esbuild';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = path => readFileSync(path, 'utf8');
const files = {};
for (const dir of ['assets', 'data/pack']) {
  for (const local of readdirSync(dir, { recursive: true }).sort()) {
    const name = dir + '/' + local.replaceAll('\\', '/');
    if (/\.(?:png|webp|jpg|json|gz|mp3)$/.test(name)) files[name] = readFileSync(name).toString('base64');
  }
}
for (const { image } of stops) files[image] = readFileSync(image).toString('base64');
let credits = read('CREDITS.md');
for (const [title, path] of [
  ['Simulator', 'LICENSE'],
  ['DM Sans', 'assets/autumn/fonts/dmsans-OFL.txt'],
  ['Fraunces', 'assets/autumn/fonts/fraunces-OFL.txt'],
  ['D-DIN Exp', 'assets/autumn/fonts/d-din-OFL.txt'],
  ['TeX Gyre Heros', 'assets/autumn/fonts/heros-GUST.txt'],
  ['three.js', 'node_modules/three/LICENSE'],
  ['three-mesh-bvh', 'node_modules/three-mesh-bvh/LICENSE'],
]) {
  credits += `\n\n## ${title} licence\n\n${read(path)}`;
}
files['CREDITS.md'] = Buffer.from(credits).toString('base64');

// The illustration can render while the browser is still parsing the
// embedded models, before the main script is ready.
const cover = await build({
  entryPoints: ['src/ui/opening.js'],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
});
const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `import { DefaultLoadingManager } from 'three/webgpu';
      import { imageUrl } from './tools/standalone/files.js';
      DefaultLoadingManager.setURLModifier(imageUrl);
      import { start } from './src/start.js'; start(() => import('./src/main.js'));`,
  },
  bundle: true,
  minify: true,
  keepNames: true,
  write: false,
  format: 'iife',
  inject: ['./tools/standalone/files.js'],
  plugins: [
    {
      name: 'match-import-map',
      setup(b) {
        b.onResolve({ filter: /^three$/ }, () => ({ path: resolve('node_modules/three/build/three.webgpu.js') }));
      },
    },
  ],
});
const css = uiStyle().replace(/\.\.\/\.\.\/(assets\/autumn\/fonts\/\w+\.woff2)/g,
  (_, path) => 'data:font/woff2;base64,' + readFileSync(path).toString('base64'));
const html = read('index.html')
  .replace('<script type="module" src="./src/ui/opening.js"></script>', () => `<script>${cover.outputFiles[0].text}</script>`)
  .replace('<link rel="stylesheet" href="./src/ui/ui.css">', () => `<style>${css}</style>`)
  .replace(/<script type="importmap">[\s\S]*?<\/script>/, '')
  .replace(
    `<script type="module">import { start } from './src/start.js'; start(() => import('./src/main.js'));</script>`,
    () =>
      `<script type="application/json" id="campus-files">${JSON.stringify(files).replaceAll('<', '\\u003c')}</script>
    <script>${bundle.outputFiles[0].text}</script>`,
  );
mkdirSync('dist', { recursive: true });
writeFileSync('dist/Garching-Campus.html', html);
console.log(
  `dist/Garching-Campus.html • ${(Buffer.byteLength(html) / 1e6).toFixed(1)} MB • ${Object.keys(files).length} embedded files`,
);
