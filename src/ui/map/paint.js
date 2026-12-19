// paint.js: the map's base layer, painted pixel by pixel from the baked ground raster (tools/bake/ground.mjs): one colour
// per ground cover, a fine darker line where paving meets green (the kerb) and along water (the bank), and the tree crowns
// as soft discs with a little shade. Typed arrays only, so the browser (into an ImageData) and Node (into sharp) run the
// same code.
//
// Up to 1 pixel per metre a pixel is the mean of the raster cells it covers. Above that the cells' distances to their
// cover's edge are interpolated, as the ground shader does (src/look/ground.js), so edges stay straight and sharp at any
// zoom and are smoothed over exactly one pixel.

/** The map's colours: the Föhn palette lifted towards paper, so a printed-map calm and the 3D view still match. */
export const MAP_COLORS = {
  paper: '#f3f0e9',
  field: '#ebe7cf', lawn: '#cfe0ae', meadow: '#d5e2b2', wood: '#b4cd97', scrub: '#c1d5a2', pitch: '#bfd99c',
  paving: '#f1eee7', slab: '#eeebe3', sett: '#e4e0d8', darksett: '#d6d3cd', redpaver: '#ecd6c9', darkpaver: '#ddd8d2', greypaver: '#e2dfd8',
  path: '#f5f2eb', asphalt: '#d6d6d3', parking: '#dfdedb', gravel: '#ebe5d6', dirt: '#e6d9c1', rail: '#d8d2c8',
  tartan: '#e7ab95', water: '#a8cee3', building: '#e6e1d8',
};
// covers laid by people: a line where they meet green ground
const PAVED = new Set(['paving', 'slab', 'sett', 'darksett', 'redpaver', 'darkpaver', 'greypaver', 'path', 'asphalt', 'parking', 'tartan']);
const GREEN = new Set(['field', 'lawn', 'meadow', 'wood', 'scrub', 'pitch', 'dirt', 'gravel']);
const TREE = { crown: [139, 176, 112], shade: [86, 112, 72], alpha: 0.62, shadeAlpha: 0.2 };

export const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

/**
 * @param {{ meta, arrays: { cls, edge } | { rg } }} ground   the ground pack, or its raster already interleaved as
 *   class, edge, class, edge... (the ground texture's own data, so the browser keeps one copy of the raster)
 * @param {{ arrays: { xyz, h } }} [trees]           the tree pack (crowns are left out without it)
 */
export function createPainter(ground, trees) {
  const g = ground.meta, q = 1 / g.edgeQ, rg = ground.arrays.rg;
  const { cls, edge } = ground.arrays;
  const clsAt = rg ? k => rg[k * 2] : k => cls[k];
  const edgeAt = rg ? k => rg[k * 2 + 1] : k => edge[k];
  const names = g.classes, n = names.length;
  const col = new Float32Array(n * 3), dark = new Float32Array(n * 3), kerb = new Uint8Array(n * n);
  names.forEach((name, i) => {
    const c = hexRgb(MAP_COLORS[name] ?? MAP_COLORS.paper);
    col.set(c, i * 3);
    dark.set(name === 'water' ? [c[0] * 0.72, c[1] * 0.82, c[2] * 0.9] : c.map(v => v * 0.8), i * 3);
  });
  // which pairs of covers get a line, drawn on the side of the first: paving against green, water against anything
  names.forEach((a, i) => names.forEach((b, j) => {
    kerb[i * n + j] = (PAVED.has(a) && GREEN.has(b)) || (a === 'water' && b !== 'water') ? 1 : 0;
  }));
  const paper = hexRgb(MAP_COLORS.paper);

  // trees in a grid of 32 m cells, so a tile only looks at the trees near it
  const TC = 32, tgrid = new Map();
  if (trees) {
    const T = trees.arrays.xyz, H = trees.arrays.h;
    for (let i = 0; i < H.length; i++) {
      const k = `${Math.floor(T[i * 3] / TC)},${Math.floor(T[i * 3 + 2] / TC)}`;
      if (!tgrid.has(k)) tgrid.set(k, []);
      tgrid.get(k).push(T[i * 3], T[i * 3 + 2], Math.min(Math.max(H[i] * 0.22, 1.4), 5));
    }
  }

  const cell = (i, j) => (i < 0 || j < 0 || i >= g.nx || j >= g.nz ? -1 : j * g.nx + i);

  /** One pixel by the mean of the cells it covers (s cells across). */
  function boxPixel(out, o, i0, j0, s) {
    let r = 0, gg = 0, b = 0, w = 0;
    for (let j = j0; j < j0 + s; j++) for (let i = i0; i < i0 + s; i++) {
      const k = cell(i, j);
      if (k < 0) { r += paper[0]; gg += paper[1]; b += paper[2]; w++; continue; }
      const c = clsAt(k);
      // a cell on the line between two covers that get one is drawn dark, so the line survives the averaging
      let src = col;
      if (edgeAt(k) * q < 0.3 && s <= 2) {
        const o2 = [cell(i - 1, j), cell(i + 1, j), cell(i, j - 1), cell(i, j + 1)];
        for (const k2 of o2) if (k2 >= 0 && clsAt(k2) !== c && kerb[c * n + clsAt(k2)]) { src = dark; break; }
      }
      r += src[c * 3]; gg += src[c * 3 + 1]; b += src[c * 3 + 2]; w++;
    }
    out[o] = r / w; out[o + 1] = gg / w; out[o + 2] = b / w; out[o + 3] = 255;
  }

  const ck = new Int32Array(4), cd = new Float32Array(4), cw = new Float32Array(4);
  /** One pixel at world x, z from the interpolated edge distances (see groundAt in src/look/ground.js). */
  function edgePixel(out, o, x, z, ppm, line) {
    const tx = (x - g.x0) / g.res - 0.5, tz = (z - g.z0) / g.res - 0.5, fi = Math.floor(tx), fj = Math.floor(tz), fx = tx - fi, fz = tz - fj;
    let any = false;
    for (let a = 0; a < 4; a++) {
      const k = cell(fi + (a & 1), fj + (a >> 1));
      ck[a] = k < 0 ? -1 : clsAt(k); cd[a] = k < 0 ? 0 : edgeAt(k) * q;
      cw[a] = (a & 1 ? fx : 1 - fx) * (a >> 1 ? fz : 1 - fz);
      any ||= k >= 0;
    }
    if (!any) { out[o] = paper[0]; out[o + 1] = paper[1]; out[o + 2] = paper[2]; out[o + 3] = 255; return; }
    // per class among the four: its depth where it is, minus the others' depth where they are
    let c = -1, best = -Infinity;
    for (let a = 0; a < 4; a++) {
      if (ck[a] < 0) continue;
      let W = 0;
      for (let b = 0; b < 4; b++) W += ck[b] === ck[a] ? cd[b] * cw[b] : -cd[b] * cw[b];
      if (W > best) { best = W; c = ck[a]; }
    }
    let c2 = c, next = -best;
    for (let a = 0; a < 4; a++) {
      if (ck[a] < 0 || ck[a] === c) continue;
      let W = 0;
      for (let b = 0; b < 4; b++) W += ck[b] === ck[a] ? cd[b] * cw[b] : -cd[b] * cw[b];
      if (c2 === c || W > next) { next = W; c2 = ck[a]; }
    }
    const s = (best - next) * 0.5 * ppm;             // pixels from the edge, inside c
    const a = c2 === c ? 1 : Math.min(1, 0.5 + s);   // c's share of the pixel
    let r = col[c * 3] * a + col[c2 * 3] * (1 - a), gg = col[c * 3 + 1] * a + col[c2 * 3 + 1] * (1 - a), b = col[c * 3 + 2] * a + col[c2 * 3 + 2] * (1 - a);
    if (c2 !== c) {
      // the line lies on the side of the cover that owns it, `line` pixels wide
      const own = kerb[c * n + c2] ? c : kerb[c2 * n + c] ? c2 : -1;
      if (own >= 0) {
        const d = own === c ? s : -s, cover = Math.max(0, Math.min(1, d + 0.5) - Math.max(0, Math.min(1, d - line + 0.5)));
        if (cover > 0) { r += (dark[own * 3] - r) * cover; gg += (dark[own * 3 + 1] - gg) * cover; b += (dark[own * 3 + 2] - b) * cover; }
      }
    }
    out[o] = r; out[o + 1] = gg; out[o + 2] = b; out[o + 3] = 255;
  }

  /** Tree crowns over the pixels: a shade towards the bottom right, then the crown, both with a soft one-pixel rim. */
  function crowns(out, x0, z0, w, h, ppm) {
    const x1 = x0 + w / ppm, z1 = z0 + h / ppm;
    const disc = (cx, cy, r, rgb, alpha) => {
      const i0 = Math.max(0, Math.floor(cx - r - 1)), i1 = Math.min(w - 1, Math.ceil(cx + r + 1));
      const j0 = Math.max(0, Math.floor(cy - r - 1)), j1 = Math.min(h - 1, Math.ceil(cy + r + 1));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cy), a = alpha * Math.max(0, Math.min(1, r - d + 0.5));
        if (a <= 0) continue;
        const o = (j * w + i) * 4;
        out[o] += (rgb[0] - out[o]) * a; out[o + 1] += (rgb[1] - out[o + 1]) * a; out[o + 2] += (rgb[2] - out[o + 2]) * a;
      }
    };
    const list = [];
    for (let a = Math.floor((x0 - 6) / TC); a <= Math.floor((x1 + 6) / TC); a++) for (let b = Math.floor((z0 - 6) / TC); b <= Math.floor((z1 + 6) / TC); b++) {
      const t = tgrid.get(`${a},${b}`);
      if (t) for (let i = 0; i < t.length; i += 3) list.push(t[i], t[i + 1], t[i + 2]);
    }
    for (let i = 0; i < list.length; i += 3) {
      const r = list[i + 2] * ppm, off = Math.max(0.6, r * 0.28);
      disc((list[i] - x0) * ppm + off, (list[i + 1] - z0) * ppm + off * 1.3, r, TREE.shade, TREE.shadeAlpha);
    }
    for (let i = 0; i < list.length; i += 3) disc((list[i] - x0) * ppm, (list[i + 1] - z0) * ppm, list[i + 2] * ppm, TREE.crown, TREE.alpha);
  }

  return {
    classes: names,
    /**
     * Paint the area from world x0, z0, w x h pixels at ppm pixels per metre, into out (RGBA, w * h * 4) or a new array.
     * @returns {Uint8ClampedArray}
     */
    paint(x0, z0, w, h, ppm, out = new Uint8ClampedArray(w * h * 4)) {
      const f = new Float32Array(w * h * 4);
      const cpp = 1 / (ppm * g.res);                // raster cells per pixel
      if (cpp >= 1.999) {
        const s = Math.round(cpp);
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
          const ci = Math.floor((x0 + i / ppm - g.x0) / g.res + 1e-6), cj = Math.floor((z0 + j / ppm - g.z0) / g.res + 1e-6);
          boxPixel(f, (j * w + i) * 4, ci, cj, s);
        }
      } else {
        const line = Math.max(0.7, Math.min(1.6, 0.12 * ppm));       // the kerb: 12 cm, but never thinner than a hairline
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) edgePixel(f, (j * w + i) * 4, x0 + (i + 0.5) / ppm, z0 + (j + 0.5) / ppm, ppm, line);
      }
      if (trees) crowns(f, x0, z0, w, h, ppm);
      out.set(f);
      return out;
    },
  };
}
