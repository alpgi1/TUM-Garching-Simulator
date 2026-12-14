// laz.mjs: a small reader for the Bavarian laser tiles (LAS 1.2 point format 1, LASzip "pointwise chunked", items
// POINT10 v2 + GPSTIME11 v2). It follows the published LASzip algorithm (Isenburg 2013) and only keeps what the survey
// needs: x, y, z, class and return numbers. GPS time has to be decoded too, because it shares the bit stream.
//
//   for (const c of readLaz(path, { want: (x0, y0) => true })) ...   // or
//   forEachPoint(path, (e, n, h, cls, ret, rets, intensity) => {})
import { closeSync, fstatSync, openSync, readSync } from 'node:fs';

const MIN = 0x01000000;

class Model { // adaptive symbol model
  constructor(symbols) {
    this.n = symbols;
    this.last = symbols - 1;
    this.bits = 0;
    if (symbols > 16) {
      let b = 3;
      while (symbols > (1 << (b + 2))) b++;
      this.tableSize = 1 << b;
      this.shift = 15 - b;
      this.table = new Uint32Array(this.tableSize + 2);
    } else { this.tableSize = 0; this.shift = 0; this.table = null; }
    this.dist = new Uint32Array(symbols);
    this.count = new Uint32Array(symbols);
    this.init();
  }
  init() {
    this.total = 0;
    this.cycle = this.n;
    this.count.fill(1);
    this.update();
    this.until = this.cycle = (this.n + 6) >> 1;
  }
  update() {
    const { n, dist, count, table, shift } = this;
    if ((this.total += this.cycle) > 32768) {
      let t = 0;
      for (let i = 0; i < n; i++) t += (count[i] = (count[i] + 1) >> 1);
      this.total = t;
    }
    const scale = Math.floor(0x80000000 / this.total);
    let sum = 0, s = 0;
    if (!table) {
      for (let k = 0; k < n; k++) { dist[k] = Math.floor(scale * sum / 65536); sum += count[k]; }
    } else {
      for (let k = 0; k < n; k++) {
        dist[k] = Math.floor(scale * sum / 65536);
        sum += count[k];
        const w = dist[k] >>> shift;
        while (s < w) table[++s] = k - 1;
      }
      table[0] = 0;
      while (s <= this.tableSize) table[++s] = n - 1;
    }
    this.cycle = (5 * this.cycle) >> 2;
    const max = (n + 6) << 3;
    if (this.cycle > max) this.cycle = max;
    this.until = this.cycle;
  }
}

class BitModel {
  constructor() { this.init(); }
  init() { this.zero = 1; this.count = 2; this.prob = 1 << 12; this.cycle = this.until = 4; }
  update() {
    if ((this.count += this.cycle) > 8192) {
      this.count = (this.count + 1) >> 1;
      this.zero = (this.zero + 1) >> 1;
      if (this.zero === this.count) this.count++;
    }
    this.prob = Math.floor(this.zero * Math.floor(0x80000000 / this.count) / 262144);
    this.cycle = (5 * this.cycle) >> 2;
    if (this.cycle > 64) this.cycle = 64;
    this.until = this.cycle;
  }
}

class Decoder {
  start(buf, p) {
    this.b = buf;
    this.p = p + 4;
    this.length = 0xffffffff;
    this.value = buf.readUInt32BE(p);
  }
  renorm() {
    let { value, length, p } = this;
    do { value = ((value << 8) | this.b[p++]) >>> 0; length = (length << 8) >>> 0; } while (length < MIN);
    this.value = value; this.length = length; this.p = p;
  }
  bit(m) {
    const x = m.prob * (this.length >>> 13);
    let sym = 0;
    if (this.value < x) { this.length = x; m.zero++; } else { this.value -= x; this.length -= x; sym = 1; }
    if (this.length < MIN) this.renorm();
    if (--m.until === 0) m.update();
    return sym;
  }
  symbol(m) {
    let y = this.length, x, sym, n;
    const len = this.length >>> 15, dist = m.dist;
    if (m.table) {
      const dv = Math.floor(this.value / len), t = dv >>> m.shift;
      sym = m.table[t];
      n = m.table[t + 1] + 1;
      while (n > sym + 1) { const k = (sym + n) >> 1; if (dist[k] > dv) n = k; else sym = k; }
      x = dist[sym] * len;
      if (sym !== m.last) y = dist[sym + 1] * len;
    } else {
      x = 0; sym = 0; n = m.n;
      let k = n >> 1;
      do {
        const z = len * dist[k];
        if (z > this.value) { n = k; y = z; } else { sym = k; x = z; }
      } while ((k = (sym + n) >> 1) !== sym);
    }
    this.value -= x;
    this.length = y - x;
    if (this.length < MIN) this.renorm();
    m.count[sym]++;
    if (--m.until === 0) m.update();
    return sym;
  }
  raw(bits) {
    if (bits > 19) { const low = this.raw(16); return ((this.raw(bits - 16) << 16) | low) >>> 0; }
    this.length = this.length >>> bits;
    const sym = Math.floor(this.value / this.length);
    this.value -= this.length * sym;
    if (this.length < MIN) this.renorm();
    return sym;
  }
  int() { const low = this.raw(16); return ((this.raw(16) << 16) | low) >>> 0; }
}

class Integer { // integer predictor/corrector
  constructor(dec, bits, contexts) {
    this.dec = dec;
    this.k = 0;
    this.wide = bits === 32;
    this.range = this.wide ? 0 : 2 ** bits;
    this.len = Array.from({ length: contexts }, () => new Model(bits + 1));
    this.zero = new BitModel();
    this.corr = [null];
    for (let i = 1; i <= bits; i++) this.corr.push(i === 32 ? null : new Model(1 << Math.min(i, 8)));
  }
  init() { for (const m of this.len) m.init(); this.zero.init(); for (const m of this.corr) if (m) m.init(); }
  read(pred, context) {
    const d = this.dec, k = this.k = d.symbol(this.len[context]);
    let c;
    if (k === 0) c = d.bit(this.zero);
    else if (k < 32) {
      c = d.symbol(this.corr[k]);
      if (k > 8) { const low = d.raw(k - 8); c = c * 2 ** (k - 8) + low; }
      c = c >= 2 ** (k - 1) ? c + 1 : c - (2 ** k - 1);
    } else c = -2147483648;
    if (this.wide) return (pred + c) | 0;
    let v = pred + c;
    if (v < 0) v += this.range; else if (v >= this.range) v -= this.range;
    return v;
  }
}

class Median5 {
  constructor() { this.init(); }
  init() { this.a = this.b = this.c = this.d = this.e = 0; this.high = true; }
  add(v) {
    if (this.high) {
      if (v < this.c) {
        this.e = this.d; this.d = this.c;
        if (v < this.a) { this.c = this.b; this.b = this.a; this.a = v; }
        else if (v < this.b) { this.c = this.b; this.b = v; }
        else this.c = v;
      } else {
        if (v < this.d) { this.e = this.d; this.d = v; } else this.e = v;
        this.high = false;
      }
    } else if (this.c < v) {
      this.a = this.b; this.b = this.c;
      if (this.e < v) { this.c = this.d; this.d = this.e; this.e = v; }
      else if (this.d < v) { this.c = this.d; this.d = v; }
      else this.c = v;
    } else {
      if (this.b < v) { this.a = this.b; this.b = v; } else this.a = v;
      this.high = true;
    }
  }
}

const MAP = [[15, 14, 13, 12, 11, 10, 9, 8], [14, 0, 1, 3, 6, 10, 10, 9], [13, 1, 2, 4, 7, 11, 11, 10],
  [12, 3, 4, 5, 8, 12, 12, 11], [11, 6, 7, 8, 9, 13, 13, 12], [10, 10, 11, 12, 13, 14, 14, 13],
  [9, 10, 11, 12, 13, 14, 15, 14], [8, 9, 10, 11, 12, 13, 14, 15]];

class Gps {
  constructor(dec) {
    this.dec = dec;
    this.multi = new Model(516);
    this.zero = new Model(6);
    this.ic = new Integer(dec, 32, 9);
    this.hi = new Int32Array(4); this.lo = new Uint32Array(4); this.diff = new Int32Array(4); this.extreme = new Int32Array(4);
  }
  init(lo, hi) {
    this.multi.init(); this.zero.init(); this.ic.init();
    for (const a of [this.hi, this.lo, this.diff, this.extreme]) a.fill(0);
    this.last = this.next = 0;
    this.lo[0] = lo; this.hi[0] = hi;
  }
  add(d) { // 64-bit add of a signed 32-bit difference
    const l = this.last, s = this.lo[l] + d;
    if (s < 0) this.hi[l]--; else if (s >= 4294967296) this.hi[l]++;
    this.lo[l] = s;
  }
  full() {
    const hi = this.ic.read(this.hi[this.last], 8);
    this.next = (this.next + 1) & 3;
    this.last = this.next;
    this.hi[this.last] = hi;
    this.lo[this.last] = this.dec.int();
    this.diff[this.last] = 0;
    this.extreme[this.last] = 0;
  }
  far(d) { const l = this.last; if (++this.extreme[l] > 3) { this.diff[l] = d; this.extreme[l] = 0; } }
  read() {
    for (;;) {
      const l = this.last, diff = this.diff[l];
      if (diff === 0) {
        const m = this.dec.symbol(this.zero);
        if (m === 1) { const d = this.ic.read(0, 0); this.diff[l] = d; this.add(d); this.extreme[l] = 0; }
        else if (m === 2) this.full();
        else if (m > 2) { this.last = (l + m - 2) & 3; continue; }
        return;
      }
      let m = this.dec.symbol(this.multi);
      if (m === 1) { this.add(this.ic.read(diff, 1)); this.extreme[l] = 0; }
      else if (m < 511) {
        let d;
        if (m === 0) { d = this.ic.read(0, 7); this.far(d); }
        else if (m < 500) d = this.ic.read(Math.imul(m, diff), m < 10 ? 2 : 3);
        else if (m === 500) { d = this.ic.read(Math.imul(500, diff), 4); this.far(d); }
        else {
          m = 500 - m;
          if (m > -10) d = this.ic.read(Math.imul(m, diff), 5);
          else { d = this.ic.read(Math.imul(-10, diff), 6); this.far(d); }
        }
        this.add(d);
      } else if (m === 512) this.full();
      else if (m > 512) { this.last = (l + m - 512) & 3; continue; }
      return;
    }
  }
}

/** Calls fn(E, N, H, class, return, returns, intensity) for every point; `box` [e0, n0, e1, n1] filters. */
export function forEachPoint(path, fn, box = null) {
  const fd = openSync(path, 'r'), size = fstatSync(fd).size;
  const read = (p, n) => { const b = Buffer.alloc(n); readSync(fd, b, 0, n, p); return b; };
  const h = read(0, 411);
  if (h.toString('latin1', 0, 4) !== 'LASF' || (h[104] & 63) !== 1) throw new Error('laz: only point format 1 is supported');
  const data = h.readUInt32LE(96), total = h.readUInt32LE(107);
  const [sx, sy, sz, ox, oy, oz] = [131, 139, 147, 155, 163, 171].map(i => h.readDoubleLE(i));
  let chunkSize = 50000;
  for (let p = h.readUInt16LE(94), i = 0; i < h.readUInt32LE(100); i++) {
    if (h.readUInt16LE(p + 18) === 22204) chunkSize = h.readUInt32LE(p + 54 + 12);
    p += 54 + h.readUInt16LE(p + 20);
  }
  const tableAt = Number(read(data, 8).readBigInt64LE(0));
  const tb = Buffer.concat([read(tableAt, size - tableAt), Buffer.alloc(16)]), chunks = tb.readUInt32LE(4);
  const td = new Decoder(), ti = new Integer(td, 32, 2);
  td.start(tb, 8);
  const starts = [data + 8];
  for (let i = 0, prev = 0; i < chunks; i++) { prev = ti.read(prev, 1); starts.push(starts[i] + (prev >>> 0)); }

  const dec = new Decoder();
  const changed = new Model(64), intensity = new Integer(dec, 16, 4), angle = [new Model(256), new Model(256)];
  const source = new Integer(dec, 16, 1), dx = new Integer(dec, 32, 2), dy = new Integer(dec, 32, 22), dz = new Integer(dec, 32, 20);
  const lazy = () => { const list = new Array(256).fill(null); return { get: i => list[i] || (list[i] = new Model(256)), init: () => { for (const m of list) if (m) m.init(); } }; };
  const bitByte = lazy(), cls = lazy(), user = lazy();
  const mx = Array.from({ length: 16 }, () => new Median5()), my = Array.from({ length: 16 }, () => new Median5());
  const lastI = new Int32Array(16), lastZ = new Int32Array(8), gps = new Gps(dec);
  let seen = 0;
  for (let c = 0; c < chunks; c++) {
    const b = Buffer.concat([read(starts[c], starts[c + 1] - starts[c]), Buffer.alloc(16)]);
    const count = Math.min(chunkSize, total - seen);
    seen += count;
    let x = b.readInt32LE(0), y = b.readInt32LE(4), z = b.readInt32LE(8), it = b.readUInt16LE(12);
    let flags = b[14], cl = b[15], an = b[16], us = b[17], src = b.readUInt16LE(18);
    const out = () => {
      const e = x * sx + ox, n = y * sy + oy;
      if (!box || (e >= box[0] && e <= box[2] && n >= box[1] && n <= box[3])) fn(e, n, z * sz + oz, cl & 31, flags & 7, (flags >> 3) & 7, it);
    };
    out();
    for (const m of [changed, intensity, angle[0], angle[1], source, dx, dy, dz, bitByte, cls, user]) m.init();
    for (let i = 0; i < 16; i++) { mx[i].init(); my[i].init(); }
    lastI.fill(0); lastZ.fill(0);
    gps.init(b.readUInt32LE(20), b.readInt32LE(24));
    dec.start(b, 28);
    for (let i = 1; i < count; i++) {
      const ch = dec.symbol(changed);
      if (ch & 32) flags = dec.symbol(bitByte.get(flags));
      const r = flags & 7, n = (flags >> 3) & 7, m = MAP[n][r], l = Math.abs(n - r), one = n === 1 ? 1 : 0;
      if (ch) {
        if (ch & 16) lastI[m] = intensity.read(lastI[m], m < 3 ? m : 3);
        it = lastI[m];
        if (ch & 8) cl = dec.symbol(cls.get(cl));
        if (ch & 4) an = (dec.symbol(angle[(flags >> 6) & 1]) + an) & 255;
        if (ch & 2) us = dec.symbol(user.get(us));
        if (ch & 1) src = source.read(src, 0);
      }
      let d = dx.read(mx[m].c, one);
      x = (x + d) | 0;
      mx[m].add(d);
      let k = dx.k;
      d = dy.read(my[m].c, one + (k < 20 ? k & ~1 : 20));
      y = (y + d) | 0;
      my[m].add(d);
      k = (dx.k + dy.k) >> 1;
      z = lastZ[l] = dz.read(lastZ[l], one + (k < 18 ? k & ~1 : 18));
      gps.read();
      out();
    }
  }
  closeSync(fd);
  return total;
}
