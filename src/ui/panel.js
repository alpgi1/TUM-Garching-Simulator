// panel.js: the UI shell's panels. One panel at a time is on top; Esc closes it. While any panel is open the keys belong
// to it (the player stands still), the mouse is let go, and the 3D view may stop drawing (the full map asks for that).

/** A small DOM helper: el('div.card.on', { onclick }, child, 'text', ...). */
export function el(spec, attrs = {}, ...kids) {
  const [tag, ...cls] = spec.split('.'), [name, id] = tag.split('#'), e = document.createElement(name || 'div');
  if (id) e.id = id;
  if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'text') e.textContent = v;
    else if (k in e && k !== 'list') e[k] = v;
    else e.setAttribute(k, v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k);
  return e;
}

export class Panels {
  /**
   * @param {object} o  input (the player's Input: blocked while a panel is open), onChange(open: Panel[]) after every change
   */
  constructor({ input, onChange = () => {} }) {
    Object.assign(this, { input, onChange, stack: [] });
    input.on('escape', () => this.top?.close());
    // Esc inside a text field closes the panel as well (the Input ignores keys typed into fields)
    addEventListener('keydown', e => { if (e.code === 'Escape' && e.target.closest?.('input, textarea') && this.top) { e.preventDefault(); this.top.close(); } });
  }

  get top() { return this.stack.at(-1) ?? null; }
  get any() { return this.stack.length > 0; }
  closeAll() { for (const p of [...this.stack].reverse()) p.close(); }

  /**
   * A panel: an overlay holding a .panel element.
   * @param {object} o  id, content (an element), onOpen(), onClose(), pause (stop the 3D view while open)
   */
  create({ id, content, onOpen, onClose, pause = false }) {
    const root = el(`div#${id}.overlay`, { role: 'dialog', 'aria-modal': 'true' }, content);
    // a click on the blurred frame around the panel closes it
    root.addEventListener('pointerdown', e => { if (e.target === root) panel.close(); });
    document.body.append(root);
    const panel = {
      id, root, pause,
      get isOpen() { return root.classList.contains('open'); },
      open: () => {
        if (panel.isOpen) return;
        document.exitPointerLock?.();
        root.classList.add('open');
        this.stack.push(panel);
        this.input.block(true);
        onOpen?.();
        this.onChange(this.stack);
      },
      close: () => {
        if (!panel.isOpen) return;
        root.classList.remove('open');
        this.stack.splice(this.stack.indexOf(panel), 1);
        if (!this.stack.length) this.input.block(false);
        onClose?.();
        this.onChange(this.stack);
      },
      toggle: () => (panel.isOpen ? panel.close() : panel.open()),
    };
    return panel;
  }
}
