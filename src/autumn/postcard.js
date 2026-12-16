// A keepsake made entirely on the device. Only the renderer canvas is
// captured. The caption and postmark stay crisp at the output resolution.
import { el } from '../ui/panel.js';
import { stops } from '../world/stops.js';
import { tasks } from './journal.js';
import { printStamp } from './stamps.js';

const standard = { id: 'garching', code: 'GARCHING' };
const classic = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 148">
<path d="M13 10h114v128H13Z" stroke="#fff4cc" fill="#fff4cc" stroke-width="8" stroke-dasharray="4.3 4.3"/>
<path fill="none" stroke="#b04623" stroke-width="2" d="M18 15h104v118H18Z"/>
<path fill="#8bbbbb" d="M24 21h92v86H24Z"/>
<circle cx="90" cy="50" r="20" fill="#ffe388"/>
<path fill="#134356" d="M24 83l30-43 25 36 11-14 26 27v18H24Z"/>
<path fill="#fff4cc" d="M39 62l15-22 14 20-16-9-3 6Z"/>
<path fill="#d95a27" d="M24 83l29 15 63-17v26H24Z"/>
<text x="70" y="125" fill="#8f301f" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="12" letter-spacing="1">GARCHING</text>
</svg>`;
function localTitle(app) {
  const { x, y, z } = app.player.body.pos;
  if (app.player.station?.underground()) return 'U6 platform';
  let best = Infinity,
    closest;
  for (const stop of stops) {
    if (stop.id === 'platform') continue;
    const d = Math.hypot(x - stop.x, z - stop.z);
    if (d < best) {
      best = d;
      closest = stop;
    }
  }
  if (best < 33) {
    if (['mensa', 'stairs'].includes(closest.id)) return y > 7 ? 'Mensa upstairs' : 'Mensa foyer';
    return closest.title;
  }
  return app.ui.place?.name || 'Garching';
}

function draw(card, frame, title, image) {
  const g = card.getContext('2d');
  const w = card.width,
    unit = w / 1200,
    h = card.height / unit;
  g.setTransform(unit, 0, 0, unit, 0, 0);
  g.fillStyle = '#fff7e2';
  g.fillRect(0, 0, 1200, h);
  g.drawImage(frame, 36, 36, 1128, h - 238);
  g.fillStyle = '#143748';
  g.font = '575 82px Fraunces,Georgia,serif';
  const size = Math.max(43, Math.min(82, (82 * 832) / g.measureText(title).width));
  g.font = '575 ' + size + 'px Fraunces,Georgia,serif';
  g.fillText(title, 44, h - 76, 832);
  g.fillStyle = '#9f3c23';
  g.font = '800 16px DM,sans-serif';
  g.letterSpacing = '3px';
  g.fillText('BETWEEN LECTURES    /    GARCHING', 48, h - 35, 803);
  g.letterSpacing = '0px';
  g.save();
  g.translate(1070, h - 135);
  g.rotate(0.117);
  g.shadowColor = '#46130a66';
  g.shadowBlur = 6 * unit;
  g.shadowOffsetY = 3 * unit;
  g.drawImage(image, -108, -114, 216, 228);
  g.restore();
  g.save();
  g.translate(945, h - 108);
  g.rotate(-0.16);
  g.strokeStyle = g.fillStyle = '#1b3c4bce';
  g.lineWidth = 3.5;
  for (const r of [62, 55]) {
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.stroke();
  }
  g.font = '800 15px DM,sans-serif';
  g.textAlign = 'center';
  g.fillText('MÜNCHEN', 0, -14);
  g.fillText('BAYERN', 0, 24);
  g.beginPath();
  g.moveTo(-44, -5);
  g.lineTo(44, -5);
  g.moveTo(-44, 7);
  g.lineTo(44, 7);
  for (let j = 0; j < 4; j++) {
    const y = -18 + j * 13;
    g.moveTo(54, y);
    g.bezierCurveTo(95, y - 24, 112, y + 23, 154, y);
  }
  g.stroke();
  g.restore();
}
export function postcard(app) {
  const card = el('canvas', { 'aria-label': 'Postcard preview' });
  const choices = el('div.inks');
  const caption = el('input', { type: 'text', maxLength: 28, autocomplete: 'off', oninput: repaint });
  const status = el('span', { role: 'status' });
  const back = el('button', { onclick: () => panel.close() }, 'Back to camera');
  const save = el('button.apply', { onclick: download }, 'Save postcard');
  const content = el(
    'div.panel',
    {},
    el('section.proof', {}, card),
    el(
      'section.write',
      {},
      el('header', {}, el('small', {}, 'GARCHING   /   PRINT SHOP'), el('h2', {}, 'Postcard')),
      el('label', {}, 'Caption', caption),
      el('h3', {}, 'Choose a stamp'),
      choices,
      status,
      el('footer', {}, back, save),
    ),
  );
  let photo,
    ink,
    version = 0;
  const panel = app.ui.panels.create({
    id: 'postcard',
    pause: true,
    content,
    onOpen() {
      panel.root.inert = false;
      const earned = app.passport?.book.earned || new Set();
      const available = [standard, ...tasks.filter(t => earned.has(t.id))];
      choices.replaceChildren(
        ...available.map(t =>
          el('button', {
            'aria-label': t.code,
            title: t.code,
            onclick: e => select(e.currentTarget),
            innerHTML: t === standard ? classic : printStamp(t),
          }),
        ),
      );
      const initial = choices.lastElementChild;
      initial.focus();
      select(initial);
    },
    onClose() {
      version++;
      panel.root.inert = true;
      photo?.close();
      photo = ink = null;
      caption.value = caption.placeholder = '';
      card.width = card.height = 1;
      if (app.photo?.panel.isOpen) document.querySelector('#photo .finder').focus();
    },
  });
  panel.root.setAttribute('aria-label', 'Print a postcard');
  panel.root.classList.add('notebook');
  panel.root.inert = true;
  const available = () => [caption, ...choices.children, back, save].filter(el => !el.disabled);
  content.addEventListener('keydown', e => {
    if (e.code !== 'Tab') return;
    e.preventDefault();
    const order = available(),
      i = order.indexOf(document.activeElement);
    order[(i + (e.shiftKey ? -1 : 1) + order.length) % order.length].focus();
  });
  function repaint() {
    if (photo && ink) draw(card, photo, caption.value.trim() || caption.placeholder, ink);
  }
  async function select(button) {
    const rev = ++version;
    save.disabled = true;
    for (const option of choices.children) option.setAttribute('aria-pressed', String(option === button));
    const image = new Image();
    const svg = button.firstElementChild.cloneNode(true);
    svg.setAttribute('width', '560');
    svg.setAttribute('height', '592');
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.outerHTML);
    try {
      await Promise.all([image.decode(), document.fonts.load('575 82px Fraunces'), document.fonts.load('800 16px DM')]);
      if (rev !== version) return;
      ink = image;
      repaint();
      save.disabled = false;
      status.textContent =
        choices.children.length === 1
          ? 'Collect stamps in your campus passport.'
          : choices.children.length - 1 + ' of 6 passport stamps collected';
    } catch {
      if (rev === version) status.textContent = 'Stamp unavailable. Try another print.';
    }
  }
  function download() {
    const rev = version;
    save.disabled = true;
    card.toBlob(blob => {
      if (rev !== version) return;
      save.disabled = false;
      if (!blob) {
        status.textContent = 'Could not save this print.';
        return;
      }
      const url = URL.createObjectURL(blob);
      el('a', { href: url, download: 'Garching-Postcard.png' }).click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      status.textContent = 'PNG ready · ' + card.width + ' × ' + card.height;
    });
  }
  return {
    panel,
    show(bitmap) {
      photo = bitmap;
      caption.placeholder = localTitle(app);
      card.width = Math.max(960, Math.min(4096, Math.round((bitmap.width * 1200) / 1128)));
      card.height = Math.round((card.width * ((1128 * bitmap.height) / bitmap.width + 238)) / 1200);
      panel.open();
    },
  };
}
