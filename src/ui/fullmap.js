// fullmap.js: the full map on M. North up, zoom with the wheel (about the cursor) or the buttons, drag to move. On the
// left the places, grouped by kind, with a search over their English and German names. A click on the map or a place
// shows where the player would arrive (a place: its door spot) with a "Go here" card; Enter, the button or a double click
// goes there. The 3D view stops drawing while the map is open (the panel asks for a pause).
import { MapView, drawVectors, drawArrow, drawPin, canvasMeasure, drawLabels, KIND, BLUE } from './map/vectors.js';
import { el } from './panel.js';

const MIN_PPM = 0.3, MAX_PPM = 6, OPEN_PPM = 1.6;
const CHOSEN = '#dbe6f2';                              // the chosen place's roofs: a pale TUM blue
const GROUPS = [
  ['faculty', 'Faculties'], ['lecture', 'Lecture halls'], ['amenity', 'Campus life'], ['transport', 'U-Bahn'], ['sport', 'Sport'],
  ['landmark', 'Landmarks'], ['art', 'Art'], ['centre', 'Research centres'], ['institute', 'Research institutes'], ['company', 'Companies'],
];
// the attribution CREDITS.md asks for, always in sight on the full map
export const CREDIT_LINE = 'Bayerische Vermessungsverwaltung – www.geodaten.bayern.de (CC BY 4.0, Daten verändert) · © OpenStreetMap contributors (ODbL) · ' +
  'Unofficial: not made by or affiliated with the Technical University of Munich';

/** Lower case, without accents, ß as ss: so that "strasse" finds "Straße" and "rohren" finds "Rœhren". */
export const fold = s => (s ?? '').toLowerCase().replace(/ß/g, 'ss').replace(/œ/g, 'oe').replace(/æ/g, 'ae')
  .normalize('NFD').replace(/[̀-ͯ]/g, '');

/** The places whose names hold every word of the query, best first (a name that starts with it, then by tier). */
export function searchPlaces(places, query) {
  const words = fold(query).split(/[\s,·()-]+/).filter(Boolean);
  if (!words.length) return places;
  const scored = [];
  for (const p of places) {
    const hay = fold(`${p.name} ${p.de ?? ''} ${p.id} ${KIND[p.kind] ?? ''}`);
    if (!words.every(w => hay.includes(w))) continue;
    const name = fold(p.name), de = fold(p.de);
    const score = (name.startsWith(words[0]) || de.startsWith(words[0]) ? 0 : name.split(/\W+/).some(t => t.startsWith(words[0])) ? 1 : 2) * 10 + p.tier;
    scored.push([score, p]);
  }
  return scored.sort((a, b) => a[0] - b[0]).map(s => s[1]);
}

const inRing = (r, x, z) => {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, zi] = r[i], [xj, zj] = r[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
};

export class FullMap {
  /**
   * @param {object} o
   *   data (MapData), tiles (BaseTiles), panels (Panels), settings,
   *   where() -> { x, z, yaw } the player and the camera's yaw (radians),
   *   onGo({ x, z, yaw, place }) teleport (yaw in radians or null: keep looking the same way),
   *   onUnstuck(), onCredits(), link() -> the share link
   */
  constructor({ data, tiles, panels, settings, where, onGo, onUnstuck, onCredits, link }) {
    Object.assign(this, { data, tiles, settings, where, onGo, link });
    this.cx = 0; this.cz = 0; this.ppm = OPEN_PPM;
    this.target = null;                                // { x, z, yaw, place } where "Go here" goes
    this.selected = null;                              // a place
    this.labels = [];
    this.dirty = true;
    this.measure = null;
    this.results = [];
    this.active = -1;

    // the list
    this.search = el('input', { type: 'search', placeholder: 'Search places', autocomplete: 'off', spellcheck: false,
      'aria-label': 'Search places', oninput: () => this.#fill(true), onkeydown: e => this.#searchKey(e) });
    this.list = el('div.list', { role: 'listbox' });
    const aside = el('aside', {}, el('header', {}, el('h2', { text: 'Campus map' }), el('div.faint', { text: 'Pick a place, or click the map, to go there' }), this.search), this.list);

    // the map
    this.canvas = el('canvas');
    this.goName = el('div.name'); this.goSub = el('div.sub');
    this.go = el('div.go.card', {}, this.goName, this.goSub,
      el('div.row', {}, el('button.main', { text: 'Go here', onclick: () => this.teleport() }), el('span.faint', { text: 'or press Enter' })));
    const me = '<svg viewBox="0 0 20 20" width="16" height="16"><circle cx="10" cy="10" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/>' +
      '<circle cx="10" cy="10" r="2.2" fill="currentColor"/><path d="M10 1v3M10 16v3M1 10h3M16 10h3" stroke="currentColor" stroke-width="1.8"/></svg>';
    const zoom = el('div.zoom', {},
      el('button', { text: '+', title: 'Zoom in', 'aria-label': 'Zoom in', onclick: () => this.zoomBy(1.6) }),
      el('button', { text: '−', title: 'Zoom out', 'aria-label': 'Zoom out', onclick: () => this.zoomBy(1 / 1.6) }),
      el('button', { innerHTML: me, title: 'Where I am', 'aria-label': 'Where I am', onclick: () => this.centre() }));
    this.view = el('div.view', {}, this.canvas, zoom, this.go);

    // the footer
    const check = (key, text, title) => {
      const box = el('input', { type: 'checkbox', checked: settings.get(key), onchange: () => settings.set(key, box.checked) });
      settings.on(k => { if (k === key) box.checked = settings.get(key); });
      return el('label', { title }, box, text);
    };
    const kbd = t => el('kbd', { text: t });
    this.done = el('span.done', { 'aria-live': 'polite' });
    const footer = el('footer', {},
      check('minimap', 'Minimap', 'Show the round map at the top left'),
      check('north', 'North up', 'Turn the minimap with north up instead of the way you look (N)'),
      el('button', { text: 'Copy link', title: 'A link to this spot', onclick: () => this.copy() }), this.done,
      el('span.gap'),
      el('button', { text: 'Unstuck', title: 'Back to the last good spot (hold R)', onclick: () => onUnstuck() }),
      el('button', { text: 'Credits', onclick: () => onCredits() }),
      el('span.keys', {}, kbd('M'), ' map · ', kbd('N'), ' north up · ', kbd('E'), ' bike · ', kbd('Q'), ' bell · hold ', kbd('R'), ' unstuck · ', kbd('Esc'), ' close'),
      el('div.credit', { text: CREDIT_LINE }));
    const close = el('button.close', { text: '×', title: 'Close (Esc)', 'aria-label': 'Close', onclick: () => this.panel.close() });

    this.panel = panels.create({ id: 'mappanel', content: el('div.panel', {}, aside, this.view, footer, close), pause: true,
      onOpen: () => this.#opened(), onClose: () => this.#closed() });
    // keys while the map is on top (M, N and Esc are the Input's): Enter goes, + and - zoom, and a letter starts a search
    addEventListener('keydown', e => {
      if (panels.top !== this.panel || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea')) return;
      if (e.code === 'Enter' && !e.target.closest?.('button')) { e.preventDefault(); this.teleport(); }
      else if (e.key === '+' || e.code === 'NumpadAdd') this.zoomBy(1.6);
      else if (e.key === '-' || e.code === 'NumpadSubtract') this.zoomBy(1 / 1.6);
      else if (e.key.length === 1 && /[\p{L}\p{N}]/u.test(e.key) && e.code !== 'KeyM' && e.code !== 'KeyN') {
        e.preventDefault();
        this.search.focus({ preventScroll: true });
        this.search.value += e.key;
        this.#fill(true);
      }
    });
    this.#pointer();
    addEventListener('resize', () => { if (this.panel.isOpen) this.#size(); });
    this.#fill(false);
  }

  get isOpen() { return this.panel.isOpen; }
  open() { this.panel.open(); }
  close() { this.panel.close(); }
  toggle() { this.panel.toggle(); }

  #opened() {
    const me = this.where();
    this.cx = me.x; this.cz = me.z;
    this.#size();
    this.dirty = true;
    this.search.value = '';
    this.#fill(false);
    this.#loop();
    // the search field is not focused: M must still close the map. Typing a letter other than M or N starts a search.
    document.activeElement?.blur?.();
  }

  #closed() {
    cancelAnimationFrame(this.raf);
    this.search.blur();
  }

  #size() {
    const r = this.view.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    this.w = Math.max(1, Math.round(r.width)); this.h = Math.max(1, Math.round(r.height)); this.dpr = dpr;
    this.canvas.width = Math.round(this.w * dpr); this.canvas.height = Math.round(this.h * dpr);
    const b = this.data.box;
    this.min = Math.max(MIN_PPM, Math.min(this.w / (b.x1 - b.x0), this.h / (b.z1 - b.z0)) * 0.9);
    this.ppm = Math.min(Math.max(this.ppm, this.min), MAX_PPM);
    this.dirty = true;
  }

  #loop() {
    this.raf = requestAnimationFrame(() => {
      if (!this.panel.isOpen) return;
      if (this.dirty) this.draw();
      this.#loop();
    });
  }

  get mapView() { return new MapView({ cx: this.cx, cz: this.cz, ppm: this.ppm, rot: 0, w: this.w, h: this.h }); }

  /** Draw the map now (the loop calls this when something changed). Returns the label result, for the checks. */
  draw() {
    const ctx = this.canvas.getContext('2d'), view = this.mapView, me = this.where();
    this.measure ??= canvasMeasure(ctx);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = '#f3f0e9'; ctx.fillRect(0, 0, this.w, this.h);
    const t0 = performance.now();
    const missing = this.tiles.draw(ctx, view, this.dpr, 10);
    const mx = view.sx(me.x, me.z), my = view.sy(me.x, me.z), { w, h } = this;
    // labels keep clear of the player, the pin, the close button and the zoom buttons, and stay whole inside the view
    const obstacles = [{ x0: mx - 12, y0: my - 12, x1: mx + 12, y1: my + 12 }, { x0: w - 60, y0: 0, x1: w, y1: 60 }, { x0: w - 60, y0: h - 150, x1: w, y1: h }];
    if (this.target) { const px = view.sx(this.target.x, this.target.z), py = view.sy(this.target.x, this.target.z); obstacles.push({ x0: px - 9, y0: py - 26, x1: px + 9, y1: py + 2 }); }
    const inside = b => b.x0 >= 6 && b.y0 >= 6 && b.x1 <= w - 6 && b.y1 <= h - 6;
    const res = drawVectors(ctx, view, this.data, { measure: this.measure, obstacles, inside, streets: true });
    this.labels = res.placed;
    this.symbols = res.symbols;
    if (this.selected) this.#outline(ctx, view, this.selected);
    if (this.target) drawPin(ctx, view.sx(this.target.x, this.target.z), view.sy(this.target.x, this.target.z), 24);
    ctx.beginPath(); ctx.arc(mx, my, 15, 0, Math.PI * 2); ctx.fillStyle = BLUE; ctx.globalAlpha = 0.16; ctx.fill(); ctx.globalAlpha = 1;
    drawArrow(ctx, mx, my, me.yaw, 17);
    this.drawMs = performance.now() - t0;
    this.dirty = missing;
    this.#placeCard(view);
    return res;
  }

  /**
   * The chosen place in TUM blue: its buildings get a blue rim and a blue tint (the rim is stroked wide, then the roofs
   * are filled again over its inner half, so the walls between the parts of one building stay thin); a place without
   * buildings shows its zone.
   */
  #outline(ctx, view, p) {
    const own = this.data.feet.filter(f => f.place === p.id && !f.canopy);
    const path = rings => { ctx.beginPath(); for (const r of rings) { r.forEach(([x, z], i) => (i ? ctx.lineTo(view.sx(x, z), view.sy(x, z)) : ctx.moveTo(view.sx(x, z), view.sy(x, z)))); ctx.closePath(); } };
    ctx.save();
    ctx.lineJoin = 'round';
    if (own.length) {
      ctx.strokeStyle = BLUE; ctx.lineWidth = 4.5;
      for (const f of own) for (const poly of f.polys) { path(poly); ctx.stroke(); }
      for (const f of own) for (const poly of f.polys) {
        path(poly);
        ctx.fillStyle = CHOSEN; ctx.fill('evenodd');
        ctx.lineWidth = 1; ctx.strokeStyle = BLUE; ctx.globalAlpha = 0.45; ctx.stroke(); ctx.globalAlpha = 1;
      }
      // labels that sat on these roofs, which were just filled again
      const pts = own.flatMap(f => f.polys.map(q => q[0]).flat()).map(([x, z]) => [view.sx(x, z), view.sy(x, z)]);
      const bb = { x0: Math.min(...pts.map(q => q[0])), y0: Math.min(...pts.map(q => q[1])), x1: Math.max(...pts.map(q => q[0])), y1: Math.max(...pts.map(q => q[1])) };
      drawLabels(ctx, this.labels.filter(l => l.box.x0 < bb.x1 && l.box.x1 > bb.x0 && l.box.y0 < bb.y1 && l.box.y1 > bb.y0));
    } else if (p.zone) {
      ctx.strokeStyle = BLUE; ctx.lineWidth = 1.8; ctx.setLineDash([5, 4]);
      for (const r of p.zone.rings) { path([r]); ctx.globalAlpha = 0.08; ctx.fillStyle = BLUE; ctx.fill(); ctx.globalAlpha = 1; ctx.stroke(); }
    }
    ctx.restore();
  }

  /**
   * The "Go here" card beside what was chosen: right of it, else left, below or above, so that it hides neither the
   * place's outline nor its pin.
   */
  #placeCard(view) {
    const t = this.target, g = this.go;
    g.classList.toggle('on', !!t);
    if (!t) return;
    const px = view.sx(t.x, t.z), py = view.sy(t.x, t.z);
    const pts = [[px - 10, py - 28], [px + 10, py + 2]];
    if (this.selected) {
      for (const f of this.data.feet) if (f.place === this.selected.id && !f.canopy) for (const [x, z] of f.polys[0][0]) pts.push([view.sx(x, z), view.sy(x, z)]);
      const l = this.labels.find(q => q.id === this.selected.id);
      if (l) pts.push([l.box.x0, l.box.y0], [l.box.x1, l.box.y1]);
    }
    const x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
    const cw = g.offsetWidth, ch = g.offsetHeight, gap = 14, m = 8, { w, h } = this;
    const yMid = Math.min(Math.max(py - ch / 2, m), h - ch - m), xMid = Math.min(Math.max(px - cw / 2, m), w - cw - m);
    const spots = [[x1 + gap, yMid], [x0 - gap - cw, yMid], [xMid, y1 + gap], [xMid, y0 - gap - ch]];
    const [left, top] = spots.find(([x, y]) => x >= m && y >= m && x + cw <= w - 64 && y + ch <= h - m) ?? [Math.min(px + gap, w - cw - m), Math.max(py - ch - 30, m)];
    g.style.left = `${left}px`;
    g.style.top = `${top}px`;
  }

  // ---------------------------------------------------------------- choosing

  /** Choose a place: centre it, outline it, pin its door spot. */
  choose(p, { centre = true, zoom = true } = {}) {
    this.selected = p;
    const [x, z, yaw] = p.door ?? [p.x, p.z, null];
    this.target = { x, z, yaw: yaw == null ? null : yaw * Math.PI / 180, place: p };
    this.goName.textContent = p.name;
    this.goSub.textContent = [p.de && p.de !== p.name ? p.de : null, KIND[p.kind]].filter(Boolean).join(' · ');
    if (centre) {
      if (zoom) this.ppm = Math.max(this.ppm, 2);
      this.cx = (p.lx + x) / 2; this.cz = (p.lz + z) / 2;
    }
    this.#mark();
    this.dirty = true;
  }

  /** Choose a spot on the open map. */
  pin(x, z) {
    this.selected = null;
    const me = this.where(), p = this.data.placeAt(x, z), d = Math.hypot(x - me.x, z - me.z);
    this.target = { x, z, yaw: null, place: null };
    this.goName.textContent = p ? `By ${p.name}` : 'This spot';
    this.goSub.textContent = d < 1000 ? `${Math.round(d / 5) * 5} m from you` : `${(d / 1000).toFixed(1)} km from you`;
    this.#mark();
    this.dirty = true;
  }

  clear() { this.target = null; this.selected = null; this.#mark(); this.dirty = true; }

  /** Go to the chosen place or spot, and close the map. */
  teleport() {
    const t = this.target;
    if (!t) return;
    this.panel.close();
    this.onGo(t);
    this.target = null; this.selected = null;
    this.#mark();
  }

  /** What a click at screen point (px, py) picks: a label, a U-Bahn sign, a building of a place; or else a spot. */
  pick(px, py) {
    const hit = this.labels.find(l => px >= l.box.x0 - 3 && px <= l.box.x1 + 3 && py >= l.box.y0 - 3 && py <= l.box.y1 + 3);
    if (hit) return { place: this.data.byId[hit.id] };
    const sym = this.symbols?.find(s => s.kind === 'u6' && Math.hypot(px - s.x, py - s.y) < 10);
    if (sym) { const p = this.data.places.find(q => q.short === sym.ref); if (p) return { place: p }; }
    const [x, z] = this.mapView.toWorld(px, py);
    const foot = this.data.feetIn([x - 1, z - 1, x + 1, z + 1]).reverse().find(f => !f.canopy && f.place && f.polys.some(q => inRing(q[0], x, z)));
    if (foot) return { place: this.data.byId[foot.place] };
    return { x, z };
  }

  // ---------------------------------------------------------------- the view

  zoomBy(k, px = this.w / 2, py = this.h / 2) {
    const [wx, wz] = this.mapView.toWorld(px, py);
    this.ppm = Math.min(Math.max(this.ppm * k, this.min ?? MIN_PPM), MAX_PPM);
    this.cx = wx - (px - this.w / 2) / this.ppm;
    this.cz = wz - (py - this.h / 2) / this.ppm;
    this.#keep();
  }

  centre() { const me = this.where(); this.cx = me.x; this.cz = me.z; this.#keep(); }

  /** Set the view: centre and pixels per metre (for the checks and screenshots). */
  look(cx, cz, ppm = this.ppm) { this.cx = cx; this.cz = cz; this.ppm = Math.min(Math.max(ppm, this.min ?? MIN_PPM), MAX_PPM); this.#keep(); }

  #keep() {
    const b = this.data.box;
    this.cx = Math.min(Math.max(this.cx, b.x0), b.x1);
    this.cz = Math.min(Math.max(this.cz, b.z0), b.z1);
    this.dirty = true;
  }

  #pointer() {
    const c = this.canvas;
    let drag = null;
    c.addEventListener('wheel', e => {
      e.preventDefault();
      const r = c.getBoundingClientRect(), d = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      this.zoomBy(Math.exp(-d * 0.0018), e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
    c.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      c.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, y: e.clientY, moved: 0 };
    });
    c.addEventListener('pointermove', e => {
      if (!drag) {
        const r = c.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
        c.style.cursor = this.labels.some(l => px >= l.box.x0 && px <= l.box.x1 && py >= l.box.y0 && py <= l.box.y1) ? 'pointer' : '';
        return;
      }
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.moved += Math.hypot(dx, dy);
      drag.x = e.clientX; drag.y = e.clientY;
      if (drag.moved > 4) c.classList.add('dragging');
      this.cx -= dx / this.ppm; this.cz -= dy / this.ppm;
      this.#keep();
    });
    const up = e => {
      if (!drag) return;
      const click = drag.moved <= 4;
      drag = null;
      c.classList.remove('dragging');
      if (!click || e.type === 'pointercancel') return;
      const r = c.getBoundingClientRect(), got = this.pick(e.clientX - r.left, e.clientY - r.top);
      if (got.place) this.choose(got.place, { centre: false }); else this.pin(got.x, got.z);
    };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    c.addEventListener('dblclick', () => this.teleport());
  }

  // ---------------------------------------------------------------- the list

  #fill(searching) {
    const q = this.search.value.trim();
    const all = this.data.places;
    this.results = searchPlaces(all, q);
    this.list.replaceChildren();
    this.items = new Map();
    const item = p => {
      const sub = [p.de && p.de !== p.name ? p.de : null, q ? KIND[p.kind] : null].filter(Boolean).join(' · ');
      const b = el('button.item', { role: 'option', onclick: () => this.choose(p), ondblclick: () => { this.choose(p); this.teleport(); } },
        p.name, sub ? el('small', { text: sub }) : null);
      this.items.set(p.id, b);
      return b;
    };
    if (q) {
      if (!this.results.length) this.list.append(el('div.none', { text: 'No place by that name' }));
      for (const p of this.results) this.list.append(item(p));
    } else {
      for (const [kind, title] of GROUPS) {
        const ps = all.filter(p => p.kind === kind).sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name));
        if (!ps.length) continue;
        this.list.append(el('h3', { text: title }), ...ps.map(item));
      }
    }
    // while searching, the best match is chosen at once (Enter goes there)
    if (searching && this.results.length && q) this.choose(this.results[0]);
    else if (searching && !q) this.clear();
    this.#mark();
  }

  #mark() {
    for (const [id, b] of this.items ?? []) b.classList.toggle('active', id === this.selected?.id);
    const b = this.selected && this.items?.get(this.selected.id);
    b?.scrollIntoView({ block: 'nearest' });
  }

  #searchKey(e) {
    if (e.code === 'Enter') { e.preventDefault(); this.teleport(); return; }
    if (e.code !== 'ArrowDown' && e.code !== 'ArrowUp') return;
    e.preventDefault();
    const list = this.search.value.trim() ? this.results : GROUPS.flatMap(([k]) => this.data.places.filter(p => p.kind === k).sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name)));
    if (!list.length) return;
    const i = list.indexOf(this.selected), n = list.length;
    this.choose(list[i < 0 ? 0 : (i + (e.code === 'ArrowDown' ? 1 : -1) + n) % n]);
  }

  // ---------------------------------------------------------------- the share link

  async copy() {
    const text = this.link();
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch {
      // without clipboard permission (an embedded page): the old way, through a selected field
      const f = el('textarea', { value: text, readonly: true, style: 'position:fixed;opacity:0' });
      document.body.append(f); f.select();
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      f.remove();
    }
    this.done.textContent = ok ? 'Link copied' : text;
    this.done.title = text;
    clearTimeout(this.doneTimer);
    this.doneTimer = setTimeout(() => { this.done.textContent = ''; }, ok ? 2000 : 8000);
    return text;
  }
}
