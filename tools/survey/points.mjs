// points.mjs: the raw laser points of a box, drawn from the side with a metre grid (ground green, the rest orange). Shows
// thin things that the height maps of survey.mjs miss: frames, railings, the profile of a roof.
//
//   node tools/survey/points.mjs x0 z0 x1 z1 x|z out.png      x: seen along z, z: seen along x
import { forEachPoint } from './laz.mjs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
const [x0, z0, x1, z1] = process.argv.slice(2, 6).map(Number), ax = process.argv[6], out = process.argv[7], P = [];
for (const f of ['697_5348', '697_5349', '698_5348', '698_5349']) { const E = +f.slice(0, 3) * 1000 - 698000, N = -(+f.slice(4) * 1000 - 5349000); if (x1 < E || x0 > E + 1000 || z1 < N - 1000 || z0 > N) continue;
  forEachPoint(join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'data', 'raw', 'laser', `${f}.laz`), (e, n, h, c) => { const x = e - 698000, z = -(n - 5349000); if (x > x0 && x < x1 && z > z0 && z < z1) P.push([x, h - 470, z, c]); }, [x0 + 698000, 5349000 - z1, x1 + 698000, 5349000 - z0]); }
const u = p => ax === 'x' ? p[0] - x0 : p[2] - z0, W = ax === 'x' ? x1 - x0 : z1 - z0, K = Math.min(60, 1400 / W), y0 = Math.min(...P.map(p => p[1])) - .5, y1 = Math.max(...P.map(p => p[1])) + .5;
console.log(P.length, y0.toFixed(2), y1.toFixed(2));
const w = Math.round(W * K), h = Math.round((y1 - y0) * K); let s = '';
for (let g = Math.ceil(y0); g < y1; g++) s += `<path d="M0 ${(y1 - g) * K}H${w}" stroke="#333"/><text x="2" y="${(y1 - g) * K - 2}" font-size="12" fill="#999">${g}</text>`;
for (let g = 0; g < W; g++) s += `<path d="M${g * K} 0V${h}" stroke="#222"/>` + (g % 2 ? '' : `<text x="${g * K}" y="11" font-size="11" fill="#999">${((ax === 'x' ? x0 : z0) + g).toFixed(0)}</text>`);
for (const p of P) s += `<circle cx="${(u(p) * K).toFixed(1)}" cy="${((y1 - p[1]) * K).toFixed(1)}" r="2" fill="${p[3] === 2 ? '#5f5' : '#fa5'}"/>`;
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#000"/>${s}</svg>`)).png().toFile(out);
