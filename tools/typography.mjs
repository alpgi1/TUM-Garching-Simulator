// Run from the repository root with msdfgen v1.12.1 and the two font files.
// The sheet contains only letters used by the sign register. No font files travel with the game.
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';

const [compiler, regular, numeric] = process.argv.slice(2);
if (!numeric) throw Error('Expected msdfgen, Heros regular OTF and D-DIN Exp regular TTF paths');
const dir = mkdtempSync(join(tmpdir(), 'tum-signs-'));
const { signs } = JSON.parse(readFileSync('tools/sites/signs.json', 'utf8'));
const labels = Object.fromEntries(signs.filter(s => s.msdf).map(s => [s.key, s.msdf]));
const scale = 46,
  cell = 64,
  left = 0.12,
  bottom = 0.32,
  cols = 12;
const glyphs = {},
  layers = [];
try {
  for (const [font, path] of [
    ['regular', regular],
    ['numeric', numeric],
  ]) {
    const chars = new Set(Object.values(labels).flatMap(rows => rows.filter(r => r[1] === font).flatMap(r => [...r[0]])));
    for (const char of [...chars].sort()) {
      const i = layers.length,
        file = join(dir, i + '.png');
      const metrics = execFileSync(
        compiler,
        [
          'msdf',
          '-font',
          path,
          char.codePointAt(0).toString(),
          '-emnormalize',
          '-size',
          cell,
          cell,
          '-scale',
          scale,
          '-translate',
          left,
          bottom,
          '-pxrange',
          6,
          '-printmetrics',
          '-o',
          file,
        ].map(String),
        { encoding: 'utf8' },
      );
      const advance = Number(/advance = (.+)/.exec(metrics)?.[1]);
      if (!advance) throw Error('Missing advance for ' + char);
      const id = font + '/' + char;
      glyphs[id] = [i, advance];
      layers.push({ input: file, left: (i % cols) * cell, top: Math.floor(i / cols) * cell });
    }
  }
  const rows = Math.ceil(layers.length / cols);
  const data = { cell, scale, left, bottom, cols, rows, labels, glyphs };
  await sharp({ create: { width: cols * cell, height: rows * cell, channels: 3, background: '#000' } })
    .composite(layers)
    .removeAlpha()
    .png()
    .toFile('assets/autumn/wayfinding.png');
  writeFileSync('assets/autumn/wayfinding.json', JSON.stringify(data) + '\n');
  console.log(layers.length, 'glyphs in', Object.keys(labels).length, 'sign layouts');
} finally {
  rmSync(dir, { recursive: true, force: true });
}

// Only the outlines in the two large architectural inscriptions. Keep the source
// typeface out of both the game and the repository.
import opentype from 'opentype.js';
const font = opentype.loadSync(regular);
const capitals = {};
const height = font.charToGlyph('H').getBoundingBox().y2;
for (const sign of signs.filter(s => ['parapet', 'drum'].includes(s.key))) {
  for (const char of sign.text) {
    const glyph = font.charToGlyph(char);
    if (!glyph.index) throw new Error('Missing inscription outline ' + char);
    const cmds = glyph
      .getPath(0, 0, font.unitsPerEm / height)
      .commands.map(({ type, x1, y1, x2, y2, x, y }) => [
        type,
        ...[x1, y1, x2, y2, x, y].filter(x => x != null).map((a, i) => Math.round(a * (i % 2 ? -1 : 1) * 10000) / 10000),
      ]);
    capitals[char] = { advance: Math.round((glyph.advanceWidth / height) * 10000) / 10000, cmds };
  }
}
writeFileSync('tools/sites/inscriptions.json', JSON.stringify(capitals) + '\n');
