// Bake four overlapping 90° views of the campus from inside the MI drum.
// Run from the repository root with the dev server on port 5391. Capture the
// three.js canvas only. The temporary changes live in this browser session.
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
const { chromium } = createRequire(resolve('package.json'))('playwright');
const { KIT_INDEX } = await import(resolve('src/look/kitmaterials.js'));
const { NF } = await import(resolve('src/world/magistrale.js'));
const size = 512;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
try {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  page.setDefaultTimeout(900000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => {
    if (m.type() === 'error' && !m.location().url.endsWith('favicon.ico')) errors.push(m.text());
  });
  await page.addInitScript(() => {
    Object.defineProperty(window, 'sim', {
      configurable: true,
      set(v) {
        Object.defineProperty(window, 'sim', { value: v, configurable: true });
        queueMicrotask(() => v.app.renderer.setAnimationLoop(null));
      },
    });
  });
  await page.goto('http://localhost:5391/?debug&quality=fixed&look=autumn&dpr=1&aa=smaa&webgl&preset=medium&crowd=0&leaves=0&probe=0');
  await page.waitForFunction(() => window.sim || document.querySelector('#loading.error'), null, { polling: 200 });
  if (errors.length) throw Error(errors.join('\n'));
  const [x, z] = NF.w(84.65, -6.15);
  await page.evaluate(
    ({ x, z, size, mirror }) => {
      const { app } = sim;
      app.renderer.setAnimationLoop(null);
      const drum = app.models.getObjectByName('model_mi');
      const g = drum.geometry,
        a = g.attributes.aKit,
        p = g.attributes.position;
      const keep = [];
      function onRoof(i) {
        const y = drum.position.y + p.getY(i) * drum.scale.y;
        return (
          y >= 12.88 &&
          y <= 13.52 &&
          Math.hypot(drum.position.x + p.getX(i) * drum.scale.x - x, drum.position.z + p.getZ(i) * drum.scale.z - z) < 17.4
        );
      }
      for (let i = 0; i < g.index.count; i += 3) {
        const j = g.index.getX(i),
          k = g.index.getX(i + 1),
          l = g.index.getX(i + 2);
        if (a.getZ(j) !== mirror && !(onRoof(j) && onRoof(k) && onRoof(l))) keep.push(j, k, l);
      }
      g.setIndex(keep);
      window.sheet = document.createElement('canvas');
      sheet.width = size * 4;
      sheet.height = size;
    },
    { x, z, size, mirror: KIT_INDEX.miMirror },
  );
  for (let i = 0; i < 4; i++) {
    console.log('Face', i);
    await page.evaluate(
      ({ x, z, i, size }) => {
        const { app } = sim,
          r = app.renderer;
        sim.go([x, 9.28, z], { yaw: i * 90, pitch: 0, fov: 92 });
        sim.step(1);
        r.info.reset();
        r._nodes.nodeFrame.update();
        r.info.frame = r._nodes.nodeFrame.frameId;
        app.render();
        sheet.getContext('2d').drawImage(r.domElement, i * size, 0);
      },
      { x, z, i, size },
    );
    if (errors.length) throw Error(errors.join('\n'));
  }
  const bytes = Buffer.from(await page.evaluate(() => sheet.toDataURL('image/webp', 0.94).split(',')[1]), 'base64');
  writeFileSync(process.argv[2] ?? 'assets/autumn/mi-reflection.webp', bytes);
  console.log('Wrote', bytes.length, 'bytes');
} finally {
  await browser.close();
}
