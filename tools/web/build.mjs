// npm run build:web — static, relative URLs. Deploy the files named by index.html
// first. Old immutable URLs can stay live while older tabs are still open.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { brotliCompressSync, gzipSync, constants } from 'node:zlib';
import { uiStyle } from '../ui-style.mjs';
import { build } from 'esbuild';
import sharp from 'sharp';
import { stops } from '../../src/world/stops.js';
import { nearSpawn } from '../../src/data/stream.js';
import { split } from './split.mjs';

const root = resolve('dist/web');
const dest = resolve(root, 'res');
mkdirSync(dest, { recursive: true });
const read = name => readFileSync(name, 'utf8');
const files = {},
  small = {},
  sizes = {};
// A browser can start decoding the initial texture arrays from a single fetch.
const swatches = [];
const sheet = 'boot/materials.bin';
let cursor = 0;

function compress(url, bytes) {
  const br = brotliCompressSync(bytes, { params: { [constants.BROTLI_PARAM_QUALITY]: 8 } });
  writeFileSync(resolve(root, url + '.br'), br);
  writeFileSync(resolve(root, url + '.gzip'), gzipSync(bytes));
  return br.length;
}
function save(name, data) {
  const bytes = Buffer.from(data);
  const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 20);
  const url = 'res/' + hash + extname(name);
  files[name] = url;
  sizes[url] = bytes.length;
  writeFileSync(resolve(root, url), bytes);
  if (/\.(js|css|json|md)$/.test(url)) {
    sizes[url] = compress(url, bytes);
  }
  return url;
}
const index = JSON.parse(read('data/pack/manifest.json'));
const replace = new Set([index.models, index.treeModels, index.ground, 'ao.bin.gz', 'manifest.json']);
for (const dir of ['assets', 'data/pack']) {
  for (const file of readdirSync(dir, { recursive: true }).sort()) {
    const name = dir + '/' + file.replaceAll('\\', '/');
    if (!/\.(?:png|webp|jpg|json|gz|mp3|woff2)$/.test(name) || (dir === 'data/pack' && replace.has(file))) continue;
    const bytes = readFileSync(name);
    save(name, bytes);
    if (!/^assets\/(?:textures\/.+\.(?:png|jpg)|trees\/leaf_.+\.png|autumn\/(?:court|lounge|mi-reflection)\.webp)$/.test(name))
      continue;
    const src = sharp(bytes),
      { width: w, height: h } = await src.metadata();
    const edge = name.includes('autumn/') ? 320 : name.includes('decals/') ? 256 : name.includes('/trees/') ? 128 : 96;
    if (Math.max(w, h) <= edge) continue;
    const compressed = await src
      .resize({ width: edge, height: edge, fit: 'inside' })
      .webp({ quality: 79, alphaQuality: 95 })
      .toBuffer();
    if (/^assets\/textures\/(ground|facade)\//.test(name)) {
      small[name] = { path: sheet, offset: cursor, bytes: compressed.length };
      swatches.push(compressed);
      cursor += compressed.length;
      continue;
    }
    const path = 'boot/' + name + '.webp';
    save(path, compressed);
    small[name] = { path, w, h };
  }
}
save(sheet, Buffer.concat(swatches));
for (const { image } of stops) save(image, readFileSync(image));
let credits = read('CREDITS.md');
for (const file of [
  'LICENSE',
  'node_modules/three/LICENSE',
  'node_modules/meshoptimizer/LICENSE.md',
  'node_modules/three-mesh-bvh/LICENSE',
  ...readdirSync('assets/autumn/fonts')
    .filter(f => f.endsWith('.txt'))
    .map(f => 'assets/autumn/fonts/' + f),
]) {
  credits += '\n\n## ' + file + '\n\n' + read(file);
}
save('CREDITS.md', credits);
const { tiles, survey } = split(index, save);
const bootBytes = [
  'surface.bin.gz',
  'grove.bin.gz',
  index.alps,
  index.terrain,
  index.props,
  index.street,
  index.trees,
  index.detail,
  index.buildings.info,
  index.map,
  ...tiles.filter(nearSpawn).map(t => t.name),
].reduce((n, key) => n + sizes[files['data/pack/' + key]], 0);
const packFiles = Object.entries(files)
  .filter(([key]) => key.startsWith('data/pack/'))
  .map(([name, url]) => ({ name: name.slice(10), bytes: sizes[url] }));
const metadata = { ...index, tiles, survey, files: packFiles, bootBytes };
console.log('Spawn geometry and scene data', bootBytes);
save('data/pack/manifest.json', JSON.stringify(metadata));
const base = { bundle: true, minify: true, write: false, format: 'iife' };
const launcher = await build({ ...base, format: 'esm', target: 'es2019', entryPoints: ['src/start.js'] });
const opening = await build({ ...base, entryPoints: ['src/ui/opening.js'] });
const script = await build({
  ...base,
  stdin: {
    resolveDir: process.cwd(),
    contents: `
 import { DefaultLoadingManager } from 'three/webgpu';
 import { webPath,previews } from './tools/web/files.js';
 import { expandTile } from './tools/web/expand.js';
 import { startDelivery } from './src/data/stream.js';
 DefaultLoadingManager.setURLModifier(webPath);
 startDelivery(previews, expandTile);
 import('./src/main.js').catch(error => { console.error(error); dispatchEvent(new Event('campus-failed')); });
`,
  },
  keepNames: true,
  inject: ['./tools/web/files.js'],
  plugins: [
    {
      name: 'shared-three',
      setup(b) {
        b.onResolve({ filter: /^three$/ }, () => ({ path: resolve('node_modules/three/build/three.webgpu.js') }));
      },
    },
  ],
});
const launcherURL = save('start.js', launcher.outputFiles[0].contents);
const openingURL = save('cover.js', opening.outputFiles[0].contents);
const scriptURL = save('campus.js', script.outputFiles[0].contents);
const css = uiStyle().replace(/\.\.\/\.\.\/(assets\/autumn\/fonts\/\w+\.woff2)/g, (_, name) => files[name].slice(4));
const cssURL = save('campus.css', css);
// Social crawlers need absolute URLs before JavaScript loads. Leave local and
// invitation-only builds portable, and never include an invitation fragment.
function socialPreview() {
  const host = process.env.RENDER_EXTERNAL_HOSTNAME;
  const origin = process.env.PUBLIC_ORIGIN || (host && 'https://' + host);
  if (process.env.CAMPUS_ACCESS !== 'public' || !origin) return '';
  if (!origin.startsWith('https://') || new URL(origin).origin !== origin) throw Error('Invalid public origin');
  const cover = save('share.jpg', readFileSync('docs/film/Garching-Transport-Cover.jpg'));
  return `  <meta property="og:type" content="website">
  <meta property="og:title" content="Garching Campus Simulator">
  <meta property="og:description" content="Race friends, ride the MI slides and take a Java exam in an unofficial browser game set on TUM’s Garching campus.">
  <meta property="og:url" content="${origin}/">
  <meta property="og:image" content="${origin}/${cover}">
  <meta property="og:image:alt" content="A student swings past the buildings of Garching Campus Simulator.">
`;
}
const html = read('index.html')
  .replace('  <title>', socialPreview() + '  <title>')
  .replace('</head>', `  <link rel="modulepreload" href="${scriptURL}" media="(pointer: fine)">
  <link rel="preload" as="fetch" href="${files['data/pack/manifest.json']}" media="(pointer: fine)" crossorigin>
</head>`)
  .replace('./src/ui/ui.css', cssURL)
  .replace('./src/ui/opening.js', openingURL)
  .replace(
    /<script type="importmap">[\s\S]*?<\/script>/,
    () => '<script type="application/json" id="delivery">' + JSON.stringify({ files, small }).replaceAll('<', '\\u003c') + '</script>',
  )
  .replace('./src/start.js', './' + launcherURL)
  .replace('./src/main.js', './' + scriptURL);
writeFileSync(resolve(root, 'index.html'), html);
writeFileSync(
  resolve(root, '_headers'),
  '/\n  Cache-Control: no-store\n/index.html\n  Cache-Control: no-store\n/res/*\n  Cache-Control: public, max-age=31536000, immutable\n',
);
const total = Object.values(sizes).reduce((a, b) => a + b, compress('index.html', Buffer.from(html)));
console.log(
  'Full campus including sounds, guide stills, first-pass textures and licences • ' + (total / 1e6).toFixed(3) + ' MB with Brotli',
);
console.log('Generated', Object.keys(sizes).length, 'unique resources in dist/web');
