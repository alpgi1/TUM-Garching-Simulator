import { el } from '../ui/panel.js';
import { artwork, paperNoise } from '../ui/cover.js';

// Render only on demand. No WebGL context is needed for the illustration.
const formats = ['Poster', 'Desktop', 'Phone'];
function print(canvas, image, mode) {
  const phone = mode === 2;
  canvas.width = phone ? 1440 : 3200;
  canvas.height = phone ? 2560 : 2000;
  const g = canvas.getContext('2d');
  const sky = g.createLinearGradient(0, 0, canvas.width * 0.22, canvas.height);
  sky.addColorStop(0, '#88c7ce');
  sky.addColorStop(0.51, '#faeacc');
  sky.addColorStop(1, '#ffc473');
  g.fillStyle = sky;
  g.fillRect(0, 0, canvas.width, canvas.height);
  if (phone) g.drawImage(image, 1585, 0, 1440, 2560, 0, 0, canvas.width, canvas.height);
  else g.drawImage(image, 0, 0, canvas.width, canvas.height);
  if (mode === 0) {
    g.save();
    g.scale(2, 2);
    g.fillStyle = '#102f40';
    g.font = '800 18px DM';
    g.letterSpacing = '3px';
    g.fillText('BETWEEN LECTURES', 120, 127);
    g.font = '575 165px Fraunces';
    g.letterSpacing = '-7px';
    g.fillText('Garching', 108, 296, 590);
    g.font = '550 28px DM';
    g.letterSpacing = '-.5px';
    g.fillText('A walk through the TUM campus', 122, 372);
    g.font = '800 16px DM';
    g.fillStyle = '#fffade';
    g.letterSpacing = '3px';
    g.fillText('MUNICH   /   OCTOBER', 55, 960);
    g.restore();
  }
  g.fillStyle = g.createPattern(paperNoise(), 'repeat');
  g.fillRect(0, 0, canvas.width, canvas.height);
}

export function printRoom(app, studio, trigger) {
  const canvas = el('canvas', { 'aria-label': 'Illustration of the current outfit in the MW courtyard' });
  const notice = el('span', { role: 'status' });
  const save = el('button.apply', { onclick: download }, 'Save PNG');
  const back = el('button.return', { onclick: () => panel.close() }, '← Studio');
  const sizes = formats.map((label, i) => el('button', { onclick: () => choose(i) }, label));
  const content = el(
    'div.panel',
    {},
    el('div.sheet', {}, canvas, notice),
    el('footer', {}, back, el('div.sizes', { 'aria-label': 'Print format', role: 'group' }, sizes), save),
  );
  let revision = 0,
    edition = 0,
    art;
  const panel = app.ui.panels.create({
    id: 'artprint',
    content,
    pause: true,
    onOpen() {
      studio.root.inert = true;
      panel.root.inert = false;
      sizes[0].focus();
    },
    onClose() {
      revision++;
      panel.root.inert = true;
      studio.root.inert = false;
      canvas.width = canvas.height = 1;
      art = null;
      trigger.focus({ preventScroll: true });
    },
  });
  panel.root.inert = true;
  panel.root.classList.add('notebook');
  panel.root.setAttribute('aria-label', 'Personalised cover art');
  content.addEventListener('keydown', e => {
    if (e.code !== 'Tab') return;
    e.preventDefault();
    const order = [back, ...sizes, save].filter(b => !b.disabled);
    const i = order.indexOf(document.activeElement);
    order[(i + order.length + (e.shiftKey ? -1 : 1)) % order.length].focus();
  });
  function choose(i) {
    edition = i;
    sizes.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    if (!art) return;
    revision++;
    print(canvas, art, i);
    save.disabled = false;
    notice.textContent = canvas.width + ' × ' + canvas.height;
  }
  function download() {
    const token = revision;
    save.disabled = true;
    canvas.toBlob(blob => {
      if (token !== revision) return;
      save.disabled = false;
      if (!blob) {
        notice.textContent = 'Could not save this print.';
        return;
      }
      const href = URL.createObjectURL(blob);
      el('a', { href, download: 'Garching-' + formats[edition] + '.png' }).click();
      setTimeout(() => URL.revokeObjectURL(href), 30000);
    }, 'image/png');
  }
  return async style => {
    const token = ++revision;
    save.disabled = true;
    notice.textContent = 'Inking the poster…';
    panel.open();
    choose(0);
    try {
      const image = new Image();
      image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(artwork(style, 2.56));
      await Promise.all([image.decode(), document.fonts.load('575 165px Fraunces'), document.fonts.load('800 18px DM')]);
      if (token !== revision) return;
      art = image;
      choose(edition);
    } catch {
      if (token === revision) notice.textContent = 'The print could not be prepared.';
    }
  };
}
