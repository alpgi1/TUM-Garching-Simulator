// Compare the data actually sampled by the ground, facade and bark materials.
// Decode every mip-zero result with the same Basis transcoder as Three.js.
import { readFileSync, mkdtempSync, copyFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { encodeToKTX2 } from 'ktx2-encoder';
import { read } from 'ktx-parse';

const lib = 'node_modules/three/examples/jsm/libs/basis/';
const modulePath = join(mkdtempSync(join(tmpdir(), 'garching-basis-')), 'transcoder.cjs');
copyFileSync(lib + 'basis_transcoder.js', modulePath);
const basis = await createRequire(import.meta.url)(modulePath)({ wasmBinary: readFileSync(lib + 'basis_transcoder.wasm') });
basis.initializeBasis();
function pixels(encoded) {
  const file = new basis.KTX2File(encoded);
  try {
    assert.ok(file.isValid() && file.startTranscoding());
    const out = new Uint8Array(file.getImageTranscodedSizeInBytes(0, 0, 0, 13));
    assert.ok(file.transcodeImage(out, 0, 0, 0, 13, 0, -1, -1));
    return out;
  } finally {
    file.close();
    file.delete();
  }
}
const report = [];
const root = 'assets/textures/';
for (const set of ['ground', 'facade', 'bark']) {
  const meta = JSON.parse(readFileSync(root + set + '.json'));
  for (const { name } of meta.layers.slice(0, process.argv.includes('--sample') ? 1 : undefined)) {
    for (const kind of ['color', 'normal', 'orm']) {
      const source = readFileSync(root + set + '/' + name + '_' + kind + '.jpg');
      const { info, data } = await sharp(source).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      const { width, height } = info,
        color = kind === 'color',
        normal = kind === 'normal';
      const packed = await encodeToKTX2(source, {
        isUASTC: !color,
        isPerceptual: color,
        isNormalMap: normal,
        qualityLevel: 170,
        compressionLevel: 1,
        uastcLDRQualityLevel: 1,
        generateMipmap: true,
        needSupercompression: true,
        imageDecoder: async () => ({ data: new Uint8Array(data), width, height }),
      });
      const k = read(packed);
      assert.equal(k.pixelWidth, width);
      assert.equal(k.pixelHeight, height);
      assert.ok(k.levels.length > 1);
      const decoded = pixels(packed);
      assert.equal(decoded.length, data.length);
      let loss = 0,
        count = 0,
        base = 0,
        gpu = 0;
      for (let i = 0; i < data.length; i++) {
        if (i % 4 >= (color ? 3 : 2)) continue;
        loss += (decoded[i] - data[i]) ** 2;
        count++;
      }
      for (let i = 0; i < k.levels.length; i++) {
        const w = Math.max(1, width >> i),
          h = Math.max(1, height >> i);
        base += w * h * (color || set === 'bark' ? 4 : 2);
        gpu += Math.ceil(w / 4) * Math.ceil(h / 4) * (color ? 8 : 16);
      }
      const row = {
        set,
        name,
        kind,
        codec: color ? 'ETC1S' : 'UASTC',
        levels: k.levels.length,
        jpeg: source.length,
        encoded: packed.length,
        rawGPU: base,
        blockGPU: gpu,
        rmse: +Math.sqrt(loss / count).toFixed(3),
      };
      report.push(row);
      console.log(set, name, kind, row.encoded, row.rmse);
      if (process.env.MEASURE_OUT) writeFileSync(process.env.MEASURE_OUT, JSON.stringify(report, null, 2) + '\n');
    }
  }
}
for (const set of ['ground', 'facade', 'bark', 'all']) {
  const group = report.filter(r => set === 'all' || r.set === set);
  const sum = k => group.reduce((n, r) => n + r[k], 0);
  console.log(
    set,
    group.length,
    'sources',
    sum('jpeg'),
    'KTX2',
    sum('encoded'),
    'current GPU bytes',
    sum('rawGPU'),
    'projected block bytes',
    sum('blockGPU'),
  );
}
