// credits.js: CREDITS.md, read when the panel first opens and shown as it is written (headings, paragraphs, tables,
// links, code): one file to keep up to date, in the repository and in the app.
import { el } from './panel.js';

/** Inline markdown: [text](url), `code`, **bold**, *italic*. Builds nodes, never HTML strings. */
function inline(text) {
  const out = [], re = /\[([^\]]+)\]\(([^)\s]+)\)|`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) out.push(/^https?:\/\//.test(m[2]) ? el('a', { href: m[2], target: '_blank', rel: 'noopener noreferrer' }, ...inline(m[1])) : m[1]);
    else if (m[3]) out.push(el('code', { text: m[3] }));
    else if (m[4]) out.push(el('b', {}, ...inline(m[4])));
    else out.push(el('i', {}, ...inline(m[5])));
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const cells = line => line.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());

/** The small part of markdown CREDITS.md uses, as DOM nodes. */
export function renderMarkdown(md) {
  const lines = md.replace(/\r/g, '').split('\n'), out = [];
  for (let i = 0; i < lines.length;) {
    const line = lines[i];
    if (!line.trim() || line.trim().startsWith('<!--')) { i++; continue; }        // blank, or a marker for the tools
    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    if (h) { out.push(el(`h${h[1].length}`, {}, ...inline(h[2]))); i++; continue; }
    if (line.trim().startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) rows.push(lines[i++]);
      const body = rows.filter((r, k) => k !== 1 || !/^[\s|:-]+$/.test(r));
      const [head, ...rest] = body.map(cells);
      out.push(el('table', {}, el('thead', {}, el('tr', {}, head.map(c => el('th', {}, ...inline(c))))),
        el('tbody', {}, rest.map(r => el('tr', {}, r.map(c => el('td', {}, ...inline(c))))))));
      continue;
    }
    if (/^\s*[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*[-*]\s+/, ''));
      out.push(el('ul', {}, items.map(t => el('li', {}, ...inline(t)))));
      continue;
    }
    const para = [];
    while (i < lines.length && lines[i].trim() && !/^(#|\||\s*[-*]\s|\s*<!--)/.test(lines[i])) para.push(lines[i++].trim());
    out.push(el('p', {}, ...inline(para.join(' '))));
  }
  return out;
}

export class Credits {
  /** @param {{ panels: Panels, url?: string }} o */
  constructor({ panels, url = './CREDITS.md' }) {
    this.url = url;
    this.body = el('div.body', {}, el('p.faint', { text: 'Reading the credits…' }));
    const close = el('button.close', { text: '×', title: 'Close (Esc)', 'aria-label': 'Close', onclick: () => this.panel.close() });
    this.panel = panels.create({ id: 'creditspanel', content: el('div.panel', {}, this.body, close), pause: true, onOpen: () => this.#load() });
  }

  open() { this.panel.open(); }

  async #load() {
    if (this.loaded) return;
    this.loaded = true;
    try {
      const res = await fetch(this.url);
      if (!res.ok) throw new Error(res.status);
      this.body.replaceChildren(...renderMarkdown(await res.text()));
    } catch {
      this.loaded = false;
      this.body.replaceChildren(el('p', { text: 'The credits could not be read. They are in CREDITS.md in the repository.' }));
    }
    this.body.scrollTop = 0;
  }
}
