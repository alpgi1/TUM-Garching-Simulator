// svg.js: the part of the Canvas2D interface that vectors.js draws through, written out as SVG. Node uses it to paint the
// map without a browser (tools/check/map.mjs renders the SVG over the base with sharp).
//
// Text widths come from a measure(text, font) function given to the constructor, since there is no layout engine here.
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const f2 = v => +v.toFixed(2);

/** Parse a CSS font ("italic 600 12px Family, sans-serif") into its parts. */
export function parseFont(css) {
  const m = /^\s*(italic\s+)?(\d+\s+)?([\d.]+)px\s+(.*)$/.exec(css);
  if (!m) return { style: 'normal', weight: 400, size: 10, family: 'sans-serif' };
  return { style: m[1] ? 'italic' : 'normal', weight: m[2] ? +m[2] : 400, size: +m[3], family: m[4] };
}

export class SvgContext {
  constructor(w, h, { measure, family } = {}) {
    Object.assign(this, { w, h, measure, family, out: [] });
    this.fillStyle = '#000'; this.strokeStyle = '#000'; this.lineWidth = 1; this.globalAlpha = 1;
    this.lineJoin = 'miter'; this.lineCap = 'butt'; this.font = '10px sans-serif'; this.textAlign = 'start'; this.textBaseline = 'alphabetic';
    this.dash = []; this.m = [1, 0, 0, 1, 0, 0]; this.stack = []; this.d = '';
  }

  // state
  save() { this.stack.push({ ...this, out: undefined, stack: undefined, m: [...this.m], dash: [...this.dash] }); }
  restore() { const s = this.stack.pop(); if (s) for (const k of Object.keys(s)) if (s[k] !== undefined && k !== 'd') this[k] = s[k]; }
  setLineDash(d) { this.dash = [...d]; }
  #mul(a, b, c, d, e, f) { const m = this.m; this.m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; }
  translate(x, y) { this.#mul(1, 0, 0, 1, x, y); }
  rotate(a) { const c = Math.cos(a), s = Math.sin(a); this.#mul(c, s, -s, c, 0, 0); }
  scale(x, y = x) { this.#mul(x, 0, 0, y, 0, 0); }
  setTransform(a, b, c, d, e, f) { this.m = [a, b, c, d, e, f]; }
  get #k() { return Math.sqrt(Math.abs(this.m[0] * this.m[3] - this.m[1] * this.m[2])); }

  // paths, in device coordinates
  #p(x, y) { const m = this.m; return `${f2(m[0] * x + m[2] * y + m[4])},${f2(m[1] * x + m[3] * y + m[5])}`; }
  beginPath() { this.d = ''; }
  moveTo(x, y) { this.d += `M${this.#p(x, y)}`; }
  lineTo(x, y) { this.d += `${this.d ? 'L' : 'M'}${this.#p(x, y)}`; }
  closePath() { this.d += 'Z'; }
  rect(x, y, w, h) { this.moveTo(x, y); this.lineTo(x + w, y); this.lineTo(x + w, y + h); this.lineTo(x, y + h); this.closePath(); }
  arc(x, y, r, a0, a1, ccw = false) {
    let span = a1 - a0;
    if (!ccw && span < 0) span += Math.PI * 2;
    if (ccw && span > 0) span -= Math.PI * 2;
    if (Math.abs(a1 - a0) >= Math.PI * 2 - 1e-9) span = ccw ? -Math.PI * 2 : Math.PI * 2;
    const n = Math.max(4, Math.ceil(Math.abs(span) / (Math.PI / 16)));
    for (let i = 0; i <= n; i++) { const a = a0 + span * i / n; this.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  }
  clip() {}

  fill(rule = 'nonzero') {
    if (this.d) this.out.push(`<path d="${this.d}" fill="${this.fillStyle}" fill-opacity="${f2(this.globalAlpha)}" fill-rule="${rule}"/>`);
  }
  stroke() {
    if (!this.d) return;
    const dash = this.dash.length ? ` stroke-dasharray="${this.dash.map(v => f2(v * this.#k)).join(' ')}"` : '';
    this.out.push(`<path d="${this.d}" fill="none" stroke="${this.strokeStyle}" stroke-opacity="${f2(this.globalAlpha)}" stroke-width="${f2(this.lineWidth * this.#k)}" stroke-linejoin="${this.lineJoin}" stroke-linecap="${this.lineCap}"${dash}/>`);
  }

  // text
  measureText(text) { return { width: this.measure ? this.measure(text, this.font) : text.length * parseFont(this.font).size * 0.55 }; }
  #text(text, x, y, paint) {
    const f = parseFont(this.font), anchor = { center: 'middle', right: 'end', end: 'end' }[this.textAlign] ?? 'start';
    const dy = this.textBaseline === 'middle' ? f.size * 0.36 : this.textBaseline === 'top' ? f.size * 0.8 : 0;
    const m = this.m.map(f2).join(' ');
    this.out.push(`<text transform="matrix(${m})" x="${f2(x)}" y="${f2(y + dy)}" font-family="${esc(this.family ?? f.family)}" font-size="${f.size}" font-weight="${f.weight}" font-style="${f.style}" text-anchor="${anchor}" ${paint}>${esc(text)}</text>`);
  }
  fillText(text, x, y) { this.#text(text, x, y, `fill="${this.fillStyle}" fill-opacity="${f2(this.globalAlpha)}"`); }
  strokeText(text, x, y) { this.#text(text, x, y, `fill="none" stroke="${this.strokeStyle}" stroke-opacity="${f2(this.globalAlpha)}" stroke-width="${f2(this.lineWidth)}" stroke-linejoin="round"`); }

  toString() { return `<svg xmlns="http://www.w3.org/2000/svg" width="${this.w}" height="${this.h}">${this.out.join('')}</svg>`; }
}
