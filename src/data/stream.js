// The static site injects a catalogue. Development and the all-in-one HTML
// keep reading their original packs without any second-stage requests.
import { touchPlay } from '../look/style.js';
import { loadPack } from './pack.js';

export let delivery;
const base = './data/pack/';
export const distance = ([x0, z0, x1, z1], { x, z }) => Math.hypot(Math.max(0, x0 - x, x - x1), Math.max(0, z0 - z, z - z1));
export const nearSpawn = tile => distance(tile.bounds, { x: 222.1, z: -271.35 }) < 95;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

export function startDelivery(previews, expandTile) {
  const params = new URLSearchParams(location.search);
  const fast =
    !['p', 'at', 'visit', 'debug', 'suite', 'warehouse', 'benchmark', 'perf'].some(key => params.has(key)) &&
    !params.has('look') &&
    params.get('stream') !== '0';
  delivery = new Delivery(previews, fast, expandTile);
}

// First paint uses reduced images at the final GPU dimensions. Updating a
// texture in place keeps its format, binding, mip count and dependent shaders.
export async function paintedTexture(loader, url) {
  const p = delivery?.preview(url);
  if (!p && !touchPlay) return loader.loadAsync(url);
  const t = await loader.loadAsync(p ? p.path : url);
  const { w, h } = p ?? { w: t.image.width, h: t.image.height };
  // Avoid allocating a full-size canvas and GPU texture for every bark/leaf
  // layer on phones. Keep the same dimensions when the real images arrive.
  const limit = url.includes('autumn/') ? 1024 : 256;
  const scale = touchPlay ? Math.min(1, limit / Math.max(w, h)) : 1;
  const canvas = new OffscreenCanvas(Math.round(w * scale), Math.round(h * scale));
  const paint = image => canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  paint(t.image);
  t.image = canvas;
  if (!p) return t;
  delivery.defer(async () => {
    const full = await loader.loadAsync(url);
    if (touchPlay) paint(full.image);
    else t.image = full.image;
    t.needsUpdate = true;
  });
  return t;
}

export class Delivery {
  constructor(previews, fast, expandTile) {
    this.expand = expandTile;
    this.previews = previews;
    this.fast = fast;
    this.jobs = [];
    this.pending = [];
    this.failed = [];
    this.started = false;
  }
  preview(url) {
    return this.fast ? this.previews[url.replace(/^\.\//, '')] : null;
  }
  async swatch({ path, offset, bytes }) {
    this.materials ??= retry(async () => {
      const response = await fetch(path);
      if (!response.ok) throw new Error('Material previews: HTTP ' + response.status);
      return response.blob();
    });
    return (await this.materials).slice(offset, offset + bytes, 'image/webp');
  }
  defer(job) {
    this.jobs.push(job);
  }
  async prepare(manifest, onBytes = () => {}) {
    const first = [];
    let bytes = 0;
    for (const tile of manifest.tiles) {
      if (!this.fast || nearSpawn(tile)) first.push(tile);
      else this.pending.push({ ...tile });
    }
    const models = [],
      chunks = [];
    const primed = await Promise.all(
      first.map(tile =>
        loadPack(base + tile.name, n => {
          bytes += n;
          onBytes(n);
        }).then(this.expand),
      ),
    );
    first.forEach((tile, i) => (tile.model ? models : chunks).push(primed[i]));
    this.initialBytes = bytes;
    const seen = models.map(p => p.meta.models[0]);
    const arrays = {},
      shading = {};
    const stamps = [];
    for (const p of models) {
      const { shade, ...geo } = p.arrays;
      Object.assign(arrays, geo);
      if (p.meta.shade) {
        stamps.push(p.meta.shade);
        shading[p.meta.shade.id] = shade;
      }
    }
    return {
      chunks,
      models: { arrays, meta: { ...models[0].meta, models: seen } },
      ao: { arrays: shading, meta: { models: stamps } },
    };
  }
  async grove(onBytes) {
    const pack = await loadPack(base + 'grove.bin.gz', onBytes);
    if (!this.fast) Object.assign(pack.arrays, (await loadPack(base + 'branches.bin.gz', onBytes)).arrays);
    return pack;
  }
  async surface(onBytes) {
    const pack = await loadPack(base + 'surface.bin.gz', onBytes);
    if (!this.fast) {
      const patch = pack.arrays.edge;
      const fringe = (await loadPack(base + 'fringe.bin.gz', onBytes)).arrays.edge;
      for (let i = 0; i < patch.length; i++) patch[i] = Math.min(patch[i], fringe[i]);
    }
    return pack;
  }
  // No update may carry a player into a gap, e.g. after a map jump.
  nearby(pos) {
    return this.pending.some(t => distance(t.bounds, pos) < 56);
  }
  blocked(pos) {
    const near = this.fast && this.nearby(pos);
    if (!near) {
      this.notice?.remove();
      this.notice = null;
      return false;
    }
    if (!this.notice) {
      const n = document.createElement('div');
      n.id = 'stream-status';
      n.setAttribute('role', 'status');
      this.label = document.createElement('span');
      this.reload = document.createElement('button');
      this.reload.textContent = 'Retry';
      this.reload.onclick = () => this.retryFailed();
      n.append(this.label, this.reload);
      document.body.append(n);
      this.notice = n;
    }
    const failed = this.pending.some(t => t.failed && distance(t.bounds, pos) < 56);
    this.label.textContent = failed ? 'Campus area unavailable' : 'Loading this area…';
    this.reload.hidden = !failed;
    return true;
  }
  async start({ where, install, groundTex, forest, upload }) {
    if (this.started || !this.fast) return;
    this.started = true;
    this.upload = upload;
    const refine = async () => {
      const fringe = (await loadPack(base + 'fringe.bin.gz')).arrays.edge;
      const d = groundTex.image.data;
      for (let i = 0; i < fringe.length; i++) d[i * 2 + 1] = Math.min(d[i * 2 + 1], fringe[i]);
      groundTex.needsUpdate = true;
    };
    this.jobs.unshift(refine, async () => forest.refine(await loadPack(base + 'branches.bin.gz')));
    const worker = async () => {
      for (;;) {
        const eye = where();
        let next = null,
          best = Infinity;
        for (const tile of this.pending) {
          if (tile.busy || tile.failed) continue;
          const d = distance(tile.bounds, eye);
          if (d < best) {
            best = d;
            next = tile;
          }
        }
        if (!next) return;
        next.busy = true;
        try {
          const data = await retry(() => loadPack(base + next.name));
          install(next, await this.expand(data));
          this.pending.splice(this.pending.indexOf(next), 1);
        } catch (error) {
          next.failed = true;
          this.failed.push(next.name);
          console.warn('Region unavailable', next.name, error);
        }
        await wait(8);
      }
    };
    this.retryFailed = async () => {
      for (const tile of this.pending) {
        if (!tile.failed) continue;
        tile.busy = tile.failed = false;
        this.failed = this.failed.filter(name => name !== tile.name);
      }
      await worker();
    };
    const details = async () => {
      while (this.jobs.length) {
        const task = this.jobs.shift();
        try {
          await retry(task);
        } catch (e) {
          this.failed.push('detail');
          console.warn('Keeping initial detail', e);
        }
        await wait(16);
      }
    };
    await Promise.all(touchPlay ? [worker(), worker(), details()] : [worker(), worker(), worker(), details(), details()]);
    this.done = true;
  }
}

async function retry(job) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await job();
    } catch (err) {
      if (attempt >= 2) throw err;
      await wait(350 * (attempt + 1));
    }
  }
}
