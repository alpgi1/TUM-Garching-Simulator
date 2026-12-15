// terrain.mjs: DGM1 (1 m bare-earth GeoTIFF tiles, DHHN2016) -> a regular height grid in local metres.
//
// Output grid: rows along +z (north to south), columns along +x; heights in centimetres relative to ORIGIN.h, stored
// as row-wise deltas (the first value of each row absolute) so gzip packs the flat campus very small.
import { readFileSync } from 'node:fs';
import { fromArrayBuffer } from 'geotiff';
import { ORIGIN } from '../config.mjs';

export async function loadDgm(paths) {
  const tiles = [];
  for (const p of paths) {
    const buf = readFileSync(p);
    const tiff = await fromArrayBuffer(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
    const img = await tiff.getImage();
    const [r] = await img.readRasters();
    const [e0, n0, e1, n1] = img.getBoundingBox();
    const [rx, ry] = img.getResolution(); // ry is negative: rows go south
    tiles.push({ e0, n0, e1, n1, rx, ry: Math.abs(ry), w: img.getWidth(), h: img.getHeight(), data: r });
  }
  // DHHN height at an EPSG:25832 point (bilinear on pixel centres, nodata-aware), or NaN outside the tiles
  const sample = (e, n) => {
    for (const t of tiles) {
      if (e < t.e0 || e >= t.e1 || n <= t.n0 || n > t.n1) continue;
      const fx = Math.min(Math.max((e - t.e0) / t.rx - 0.5, 0), t.w - 1.001);
      const fy = Math.min(Math.max((t.n1 - n) / t.ry - 0.5, 0), t.h - 1.001);
      const i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * t.w + i;
      const a = t.data[k], b = t.data[k + 1], c = t.data[k + t.w], d = t.data[k + t.w + 1];
      if (a < -1000 || b < -1000 || c < -1000 || d < -1000) return [a, b, c, d].find(x => x > -1000) ?? NaN;
      return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
    }
    return NaN;
  };
  return { tiles, sample };
}

/** Resample onto the local grid. bounds: { x0, x1, z0, z1 } in local metres; cell in metres. */
/**
 * flatten: rectangles { x0, x1, z0, z1 } where a hand-made model brings its own pit (the U6 stairs): the laser-derived
 * ground dips into the real one there, so inside the rectangle and `margin` metres round it the ground is set to the
 * median height of a ring just outside, and the player walks level up to the model's first step.
 * level: areas { poly, y, margin } where a hand-made model sets the ground's height: y inside the polygon, blending back
 * to the laser's over `margin` metres round it (smoothstep).
 */
export function makeGrid(dgm, { x0, x1, z0, z1 }, cell, { flatten = [], margin = 2.5, level = [] } = {}) {
  const nx = Math.round((x1 - x0) / cell) + 1, nz = Math.round((z1 - z0) / cell) + 1;
  const h = new Float32Array(nx * nz);
  let min = Infinity, max = -Infinity, holes = 0;
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const x = x0 + i * cell, z = z0 + j * cell;
      let v = dgm.sample(x + ORIGIN.e, ORIGIN.n - z);
      if (!Number.isFinite(v)) { holes++; v = NaN; }
      h[j * nx + i] = v - ORIGIN.h;
    }
  }
  // fill holes (outside the tiles or nodata) from the nearest valid value in the row, then the column
  if (holes) for (let pass = 0; pass < 2; pass++) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i;
    if (!Number.isNaN(h[k])) continue;
    for (let r = 1; r < Math.max(nx, nz); r++) {
      const c = [[i - r, j], [i + r, j], [i, j - r], [i, j + r]].find(([a, b]) => a >= 0 && b >= 0 && a < nx && b < nz && !Number.isNaN(h[b * nx + a]));
      if (c) { h[k] = h[c[1] * nx + c[0]]; break; }
    }
  }
  for (const r of flatten) {
    const cells = (pad, keep) => { const out = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * cell, z = z0 + j * cell; if (x > r.x0 - pad && x < r.x1 + pad && z > r.z0 - pad && z < r.z1 + pad && keep(x, z)) out.push(j * nx + i); } return out; };
    const inside = (pad) => (x, z) => x > r.x0 - pad && x < r.x1 + pad && z > r.z0 - pad && z < r.z1 + pad;
    const ring = cells(margin + 2.5, (x, z) => !inside(margin + 0.5)(x, z)).map(k => h[k]).sort((a, b) => a - b);
    const floor = ring[ring.length >> 1];
    for (const k of cells(margin, () => true)) h[k] = floor;
  }
  for (const { poly, y, margin: mg = 2 } of level) {
    const xs = poly.map(p => p[0]), zs = poly.map(p => p[1]);
    const bx0 = Math.min(...xs) - mg, bx1 = Math.max(...xs) + mg, bz0 = Math.min(...zs) - mg, bz1 = Math.max(...zs) + mg;
    for (let j = Math.max(0, Math.floor((bz0 - z0) / cell)); j < nz && z0 + j * cell <= bz1; j++) {
      for (let i = Math.max(0, Math.floor((bx0 - x0) / cell)); i < nx && x0 + i * cell <= bx1; i++) {
        const d = outside(poly, x0 + i * cell, z0 + j * cell);
        if (d >= mg) continue;
        const t = d / mg, w = t * t * (3 - 2 * t), k = j * nx + i;
        h[k] = y + (h[k] - y) * w;
      }
    }
  }
  for (const v of h) { min = Math.min(min, v); max = Math.max(max, v); }
  // Heights in 5 cm steps (DGM1 itself is good to about 15 cm), stored as the error of a 2-D predictor
  // (left + up - up-left), which gzip packs to about half of plain row deltas.
  const STEP = 0.05, q = new Int32Array(nx * nz), out = new Int16Array(nx * nz);
  for (let k = 0; k < q.length; k++) q[k] = Math.round(h[k] / STEP);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i;
    const pred = i && j ? q[k - 1] + q[k - nx] - q[k - nx - 1] : i ? q[k - 1] : j ? q[k - nx] : 0;
    out[k] = q[k] - pred;
    h[k] = q[k] * STEP; // keep the baked heights identical to what the browser decodes
  }
  return { meta: { x0, z0, cell, nx, nz, min, max, holes, step: STEP, encoding: 'pred2d' }, cm: out, h };
}

/** How far x, z lies outside a polygon ([[x, z], ...]): 0 inside, else the distance to its nearest edge. */
function outside(poly, x, z) {
  let inside = false, best = Infinity;
  for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) {
    const [ax, az] = poly[a], [bx, bz] = poly[b];
    if ((az > z) !== (bz > z) && x < ax + (z - az) * (bx - ax) / (bz - az)) inside = !inside;
    const ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)));
    best = Math.min(best, Math.hypot(x - ax - ex * t, z - az - ez * t));
  }
  return inside ? 0 : best;
}
