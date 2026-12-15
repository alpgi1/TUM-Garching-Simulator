// tiles.js: the map's base layer in the browser, as tiles of 256 pixels at 1, 2, 4 and 8 pixels per metre. The whole map
// at 1 px/m is painted while the campus loads; finer tiles are painted when a view needs them, a few milliseconds per frame,
// with the coarser ones standing in until they are there. So the base is as sharp as the screen at any zoom, and only
// what is looked at is kept (at most 96 fine tiles, 25 MB).
const SIZE = 256, LEVELS = [1, 2, 4, 8], KEEP = 96;

export class BaseTiles {
  /** @param {{ paint }} painter  from createPainter (paint.js); box: the map's world box { x0, z0, x1, z1 } */
  constructor(painter, box) {
    Object.assign(this, { painter, box, tiles: new Map(), queue: new Set(), stamp: 0 });
    this.n1 = [Math.ceil((box.x1 - box.x0) / SIZE), Math.ceil((box.z1 - box.z0) / SIZE)];
  }

  #canvas(w, h) {
    if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
    return Object.assign(document.createElement('canvas'), { width: w, height: h });
  }

  /** Paint one tile, with a pixel more on every side so that neighbours overlap a little and no seam shows. */
  #paint(L, i, j) {
    const m = SIZE / L, x0 = this.box.x0 + i * m - 1 / L, z0 = this.box.z0 + j * m - 1 / L, n = SIZE + 2;
    const px = this.painter.paint(x0, z0, n, n, L);
    const canvas = this.#canvas(n, n);
    canvas.getContext('2d').putImageData(new ImageData(px, n, n), 0, 0);
    const t = { L, i, j, canvas, used: ++this.stamp };
    this.tiles.set(`${L}/${i}/${j}`, t);
    if (L > 1) {                                    // forget the fine tiles not drawn for the longest
      const fine = [...this.tiles.values()].filter(q => q.L > 1);
      if (fine.length > KEEP) { fine.sort((a, b) => a.used - b.used); for (const q of fine.slice(0, fine.length - KEEP)) this.tiles.delete(`${q.L}/${q.i}/${q.j}`); }
    }
    return t;
  }

  /** Paint the whole map at 1 px/m (during loading), giving way to the page between rows. */
  async prepare(onProgress = () => {}) {
    const [nx, nz] = this.n1, t0 = performance.now();
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) this.#paint(1, i, j);
      onProgress((j + 1) / nz);
      await new Promise(r => setTimeout(r, 0));
    }
    this.prepareMs = performance.now() - t0;
  }

  /**
   * Draw the base of a view (vectors.js MapView, in CSS pixels) into ctx, whose transform is set to the device pixel
   * ratio. Tiles not there yet are painted for at most `budget` ms. Returns true if some are still missing (draw again).
   */
  draw(ctx, view, dpr, budget = 6) {
    const need = view.ppm * dpr, L = LEVELS.find(l => l >= need * 0.85) ?? LEVELS.at(-1), m = SIZE / L;
    const [x0, z0, x1, z1] = view.bounds(2);
    const i0 = Math.max(0, Math.floor((x0 - this.box.x0) / m)), i1 = Math.min(this.n1[0] * L - 1, Math.floor((x1 - this.box.x0) / m));
    const j0 = Math.max(0, Math.floor((z0 - this.box.z0) / m)), j1 = Math.min(this.n1[1] * L - 1, Math.floor((z1 - this.box.z0) / m));
    ctx.save();
    ctx.translate(view.w / 2, view.h / 2); ctx.rotate(view.rot); ctx.scale(view.ppm, view.ppm); ctx.translate(-view.cx, -view.cz);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = need < L * 0.7 ? 'high' : 'medium';
    const t0 = performance.now();
    let missing = false;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      let t = this.tiles.get(`${L}/${i}/${j}`);
      if (!t && performance.now() - t0 < budget) t = this.#paint(L, i, j);
      const wx = this.box.x0 + i * m, wz = this.box.z0 + j * m;
      if (t) {
        t.used = ++this.stamp;
        // half a pixel over each edge, from the tile's own margin
        ctx.drawImage(t.canvas, 0.5, 0.5, SIZE + 1, SIZE + 1, wx - 0.5 / L, wz - 0.5 / L, (SIZE + 1) / L, (SIZE + 1) / L);
        continue;
      }
      missing = true;
      // meanwhile the coarsest tile, which is always there, stretched over this one
      const c = this.tiles.get(`1/${Math.floor(i / L)}/${Math.floor(j / L)}`);
      if (c) ctx.drawImage(c.canvas, 1 + (wx - (this.box.x0 + c.i * SIZE)), 1 + (wz - (this.box.z0 + c.j * SIZE)), m, m, wx, wz, m, m);
    }
    ctx.restore();
    return missing;
  }

  /** Memory held by the tiles, in megabytes. */
  get megabytes() { return [...this.tiles.values()].reduce((a, t) => a + t.canvas.width * t.canvas.height * 4, 0) / 1e6; }
}
