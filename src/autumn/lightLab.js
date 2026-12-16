// The projection booth. Each bit is the diagonal of one two-sided mirror.
// From east, south, west, north respectively, reflection in \ swaps 0 ↔ 1
// and 2 ↔ 3. Reflection in / swaps 0 ↔ 3 and 1 ↔ 2.
import { el } from '../ui/panel.js';

export const slides = [
  {
    title: 'First light',
    par: 2,
    hint: 'Turn the mirrors to guide the amber beam into the blue lens.',
    source: 3,
    lens: 3,
    start: 15,
    mirrors: [
      [1, 3],
      [1, 1],
      [4, 1],
      [4, 3],
    ],
  },
  {
    title: 'Switchback',
    par: 4,
    hint: 'There are two routes through the middle. Find one in four turns.',
    source: 2,
    lens: 2,
    start: 197,
    mirrors: [
      [1, 2],
      [1, 0],
      [3, 0],
      [3, 4],
      [5, 4],
      [5, 2],
      [1, 4],
      [5, 0],
    ],
  },
  {
    title: 'Double take',
    par: 6,
    hint: 'A mirror can catch the same beam twice. Use both faces.',
    source: 3,
    lens: 2,
    start: 40,
    mirrors: [
      [1, 3],
      [1, 2],
      [3, 2],
      [3, 4],
      [4, 4],
      [4, 1],
      [3, 1],
      [5, 3],
      [2, 0],
    ],
  },
];

export function trace(slide, bits) {
  let x = 0,
    y = slide.source,
    d = 0;
  const points = [[0.34, y]],
    hits = [],
    seen = new Set();
  for (;;) {
    x += [1, 0, -1, 0][d];
    y += [0, 1, 0, -1][d];
    if (x === 6 && y === slide.lens) {
      points.push([5.98, y]);
      return { points, hits, lit: d === 0 };
    }
    const key = (y * 7 + x) * 4 + d;
    if (x < 0 || x > 6 || y < 0 || y > 4 || seen.has(key) || (x === 0 && y === slide.source)) {
      const edgeX = x === 0 && y === slide.source ? 0.34 : Math.max(-0.48, Math.min(6.48, x));
      points.push([edgeX, Math.max(-0.48, Math.min(4.48, y))]);
      return { points, hits, lit: false };
    }
    seen.add(key);
    const i = slide.mirrors.findIndex(([u, v]) => x === u && y === v);
    if (i === -1) continue;
    hits.push(i);
    points.push([x, y]);
    d ^= bits & (1 << i) ? 3 : 1;
  }
}

// Only the current slide can be rewound. Solved slides are banked when
// the player advances. Reopening always starts a fresh three-slide run.
export function lightSession() {
  let stage = 0,
    saved = 0,
    bits = slides[0].start,
    path = trace(slides[0], bits);
  const history = [];
  function set(next) {
    bits = next;
    path = trace(slides[stage], bits);
  }
  return {
    get index() {
      return stage;
    },
    get slide() {
      return slides[stage];
    },
    get path() {
      return path;
    },
    get bits() {
      return bits;
    },
    get turns() {
      return saved + history.length;
    },
    get moves() {
      return history.length;
    },
    get won() {
      return stage === slides.length - 1 && path.lit;
    },
    turn(i) {
      if (path.lit || !Number.isInteger(i) || i < 0 || i >= slides[stage].mirrors.length) return;
      history.push(i);
      set(bits ^ (1 << i));
    },
    undo() {
      if (history.length && !path.lit) set(bits ^ (1 << history.pop()));
    },
    reset() {
      if (path.lit) return;
      history.length = 0;
      set(slides[stage].start);
    },
    advance() {
      if (!path.lit || stage === slides.length - 1) return;
      saved += history.length;
      history.length = 0;
      set(slides[++stage].start);
    },
  };
}

const perfect = slides.reduce((n, slide) => n + slide.par, 0);
const key = 'garching.lightLab.best.v1';
function personalBest() {
  try {
    const n = Number(localStorage.getItem(key));
    return Number.isSafeInteger(n) && n >= perfect ? n : null;
  } catch {
    return null;
  }
}
const pad = n => String(n).padStart(2, '0');
const icon = (d, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const star = `<svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="6" fill="currentColor"/>${Array.from({ length: 16 }, (_, i) => `<path d="M22 13V${i % 2 ? 6 : 1}" transform="rotate(${i * 22.5} 22 22)" stroke="currentColor" stroke-width="2.6"/>`).join('')}</svg>`;

// A small two-colour print on the instruction card. The reels and
// projected image come to life when the optical path is complete.
const projector = `<svg viewBox="0 0 216 110" aria-hidden="true" class="ll-print">
 <defs>
 <g id="ll-reel" stroke="#173747" stroke-width="2">
  <circle r="20" fill="#ffb346"/><circle r="16.5" fill="#ffcf7e" stroke-width="1"/>
  ${Array.from({ length: 5 }, (_, i) => `<circle transform="rotate(${i * 72})" cy="-10.1" r="4.3" fill="#fff3d8" stroke-width="1.4"/>`).join('')}
  <circle r="2" fill="#173747"/>
 </g></defs>
 <path d="M3 99H211" stroke="#153441" stroke-width="1.3"/><path d="M23 104h47m-57 0h6m146 0h20" stroke="#c49f66"/>
 <path class="ll-cone" d="M110 57L208 13V94L110 70Z" fill="#ffbc46"/>
 <g class="ll-slide"><path d="M130 75L157 40L171 56L181 34L204 84Z" fill="#284c55"/>
 <path d="M141 61L157 40L165 50L158 48L155 54L152 52Z M174 50L181 34L189 51L182 46L179 49L178 46Z" fill="#ffffea"/>
 <circle cx="188" cy="25" r="6" fill="#b55024"/></g>
 <path d="M12 98h90l-12-9H21Z" fill="#163847"/><path d="M27 92v-10m54 10V81" stroke="#163847" stroke-width="6"/>
 <g transform="translate(30 34)"><use href="#ll-reel"/></g>
 <g transform="translate(74 23)"><use href="#ll-reel"/></g>
 <path d="M29 34L52 64L74 23" stroke="#153441" stroke-width="3" fill="none"/>
 <path d="M83 56h17v15H83z" fill="#153441"/><path d="M97 56l10-5h6v25h-6l-10-5z" fill="#ffb346" stroke="#153441" stroke-width="2"/>
 <path d="M108 52v23" stroke="#153441" stroke-width="2"/>
 <rect x="17" y="46" width="70" height="40" rx="6" fill="#183849" stroke="#153441" stroke-width="2"/>
 <rect x="22" y="51" width="60" height="30" rx="4" fill="#35616b" stroke="#fff1d2" stroke-width="1.1"/>
 <path d="M29 60h19m-19 5h19m-19 5h19" stroke="#142f3e" stroke-width="2.5" stroke-linecap="round"/>
 <circle cx="67" cy="65" r="9" fill="#ffcd76" stroke="#142f3e" stroke-width="2"/><path d="M67 65l5-5" stroke="#142f3e" stroke-width="2"/>
 <path d="M209 10v87" stroke="#153441" stroke-width="3" stroke-linecap="round"/>
 <g fill="#b95824"><path d="M121 12l1.5 8L130 22l-7.5 1.5-1.5 8-2-8L112 22l7-2Z"/><circle cx="145" cy="11" r="1.6"/><circle cx="135" cy="34" r="1"/></g>
</svg>`;

const coord = n => n * 100 + 50;
const bench = slide => `<svg viewBox="0 0 700 500" aria-hidden="true">
 <defs>
  <pattern id="ll-grid" width="100" height="100" patternUnits="userSpaceOnUse">
   <path d="M100 0H0V100" fill="none" stroke="#769da2" stroke-opacity=".22" stroke-width="2"/>
   <path d="M45 50h10M50 45v10" stroke="#739b9d" stroke-opacity=".45" stroke-width="1.4"/>
   <circle cx="25" cy="25" r=".95" fill="#7fa3a6" opacity=".34"/><circle cx="75" cy="75" r=".95" fill="#7fa3a6" opacity=".34"/>
  </pattern>
  <radialGradient id="ll-glass" cx=".62" cy=".35"><stop stop-color="#bffbff"/><stop offset=".35" stop-color="#19c2e9"/><stop offset=".8" stop-color="#14789e"/><stop offset="1" stop-color="#0a344f"/></radialGradient>
  <radialGradient id="ll-aura"><stop stop-color="#fffadf"/><stop offset=".13" stop-color="#ffcf69" stop-opacity=".93"/><stop offset=".38" stop-color="#f99623" stop-opacity=".5"/><stop offset="1" stop-color="#ef8116" stop-opacity="0"/></radialGradient>
  <linearGradient id="ll-brass" x2="0" y2="1"><stop stop-color="#ffe2a6"/><stop offset=".48" stop-color="#eaa447"/><stop offset="1" stop-color="#a66019"/></linearGradient>
 </defs>
 <rect width="700" height="500" fill="url(#ll-grid)"/>
 <g fill="#8db0ad" opacity=".65">${[
   [12, 12],
   [688, 12],
   [688, 488],
   [12, 488],
 ]
   .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6"/>`)
   .join('')}</g>
 <g transform="translate(50 ${coord(slide.source)})">
  <rect x="-55" y="-35" width="79" height="70" rx="10" fill="#0b1c29" stroke="#a37844" stroke-width="2"/>
  <rect x="-55" y="-28" width="73" height="56" rx="6" fill="url(#ll-brass)"/>
  <path d="M-39-15v30m8-30v30m8-30v30" stroke="#72451b" stroke-width="4" stroke-linecap="round"/>
  <path d="M-7-10L8 0L-7 10Z" fill="#674120"/>
  <rect x="22" y="-17" width="13" height="34" rx="5" fill="#ffd384" stroke="#ac6a28" stroke-width="2"/>
  <rect x="32" y="-11" width="7" height="22" rx="3" fill="#fffbd0"/>
  <circle cx="35" r="45" fill="url(#ll-aura)" opacity=".86"/>
 </g>
 <g transform="translate(650 ${coord(slide.lens)})">
  <path d="M15-25h42v50H15" fill="#1d4b5c" stroke="#6b989e" stroke-width="2"/>
  <circle r="38" fill="#091e2c" stroke="#50c5e0" stroke-width="2"/>
  <circle r="32" fill="#1b374a" stroke="#376c86" stroke-width="4"/>
  <circle class="ll-lens" r="24" fill="url(#ll-glass)" stroke="#6ae5ff" stroke-width="2.5"/>
  <path d="M-18 2A18 18 0 0 1 4-17" stroke="white" opacity=".72" stroke-width="3" stroke-linecap="round" fill="none"/>
  <circle r="7" fill="#0e455b" stroke="#bceefb" stroke-width="2"/>
  <circle class="ll-halo" r="40" stroke="#70e5fc" stroke-width="2" fill="none"/>
 </g>
</svg>`;

const mirrorArt = `<svg viewBox="0 0 100 100" aria-hidden="true">
 <circle cx="50" cy="54" r="42" fill="#061926" opacity=".78"/>
 <circle cx="50" cy="50" r="42" fill="#122f40" stroke="#557988" stroke-width="1.5"/>
 <circle class="ll-rim" cx="50" cy="50" r="37" fill="none" stroke="#74929b" stroke-width="3" stroke-dasharray="1.9 6.4"/>
 <circle cx="50" cy="50" r="31" fill="#204554" stroke="#071d2b" stroke-width="3"/>
 <path d="M23 40A29 29 0 0 1 64 25" stroke="#507785" stroke-width="2" fill="none"/>
 <g class="ll-rotor">
  <rect x="12" y="44" width="78" height="18" rx="5" fill="#071d2a"/>
  <rect x="10" y="42" width="80" height="16" rx="4" fill="#a2c2c6" stroke="#092738" stroke-width="2"/>
  <path d="M13 44H87V51H13Z" fill="#fff9df"/>
  <path d="M32 44h14l-7 7H25Zm23 0h8l-7 7h-8Z" fill="#bddee2"/>
  <path d="M14 43H86" stroke="white" stroke-width="1.8" stroke-linecap="round"/>
  <g stroke="#183848" fill="#d0aa61" stroke-width="2"><circle cx="14" cy="50" r="5"/><circle cx="86" cy="50" r="5"/></g>
 </g>
</svg>`;

function rays({ points, lit }) {
  const stroke = points.map(([x, y]) => coord(x) + ',' + coord(y)).join(' ');
  return `<svg viewBox="0 0 700 500" aria-hidden="true">
   <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="${stroke}" stroke="#ffa637" opacity=".14" stroke-width="23" class="ll-glow"/>
    <polyline points="${stroke}" stroke="#fa8a22" opacity=".56" stroke-width="9"/>
    <polyline points="${stroke}" stroke="#ffbf43" stroke-width="5.5"/>
    <polyline points="${stroke}" stroke="#ffffc2" stroke-width="2.7"/>
    <polyline points="${stroke}" class="ll-flow" stroke="white" stroke-width="3.3" stroke-dasharray="11 123"/>
   </g>
   ${points
     .slice(1)
     .map(
       ([x, y], i) =>
         `<circle cx="${coord(x)}" cy="${coord(y)}" r="${i === points.length - 2 && lit ? 65 : 23}" fill="url(#ll-aura)"/><circle cx="${coord(x)}" cy="${coord(y)}" r="3.6" fill="#ffffcd"/>`,
     )
     .join('')}
  </svg>`;
}

export function lightLab(app, { onWin, onQuit } = {}) {
  const content = el('section.panel.light-workshop', { tabIndex: -1 });
  content.innerHTML = `
    <header>
      <span class="ll-sun">${star}</span>
      <div><small>THE 08:00 DEMO　 /　02</small><h2>Light lab</h2></div>
      <div class="ll-score"><span>Turns</span><strong>00</strong></div>
      <div class="ll-score"><span>Best</span><strong>—</strong></div>
      <button class="ll-close close" aria-label="Close light lab">${icon('M5 5l14 14M19 5L5 19', 20)}</button>
    </header>
    <div class="ll-work">
      <div class="ll-board" role="group" aria-label="Optical bench">
        <div class="ll-grid"></div>
        <div class="ll-controls"></div>
        <div class="ll-ray"></div>
      </div>
      <footer>
        <span class="ll-source">Source</span><span class="ll-detector">Lens</span>
        <span class="ll-keys">Arrows to select　·　Space to turn</span>
      </footer>
    </div>
    <aside>
      <div class="ll-strip"><span>SLIDE 01 / 03</span><i></i><i></i><i></i></div>
      ${projector}
      <div class="ll-copy" aria-live="polite" aria-atomic="true"><h3></h3><p></p></div>
      <div class="ll-row">
        <button class="ll-undo" title="Undo last turn (Z)">${icon('M9 5L3 11l6 6M4 11h10a6 6 0 0 1 6 6v2')} Undo</button>
        <button class="ll-reset" title="Reset slide (R)">${icon('M4 4v6h6M4 10a8.6 8.6 0 1 1 1.7 8')} Reset</button>
        <button class="ll-next"><span></span>${icon('M4 12h16M13 5l7 7-7 7')}</button>
      </div>
    </aside>
    <span class="ll-sr" role="status"></span>`;
  const find = name => content.querySelector(name);
  const close = find('.ll-close'),
    next = find('.ll-next'),
    undo = find('.ll-undo'),
    reset = find('.ll-reset'),
    knobs = find('.ll-controls');
  const [turns, best] = content.querySelectorAll('.ll-score strong');
  const lamps = content.querySelectorAll('.ll-strip i');
  let session, record, mirrors, angles;
  const panel = app.ui.panels.create({
    id: 'light-lab',
    pause: true,
    content,
    onOpen() {
      panel.root.inert = false;
      session = lightSession();
      record = personalBest();
      begin();
      content.focus({ preventScroll: true });
    },
    onClose() {
      panel.root.inert = true;
      if (session.won) onWin?.(session.turns);
      else onQuit?.();
    },
  });
  panel.root.inert = true;
  panel.root.setAttribute('aria-label', 'Light lab');
  function begin() {
    const { slide, index } = session;
    find('.ll-strip span').textContent = 'SLIDE ' + pad(index + 1) + ' / ' + pad(slides.length);
    find('h3').textContent = slide.title;
    find('aside p').textContent = slide.hint;
    find('.ll-board').setAttribute(
      'aria-label',
      `Optical bench, 7 columns and 5 rows. Source at left on row ${slide.source + 1}. Lens at right on row ${slide.lens + 1}.`,
    );
    find('.ll-grid').innerHTML = bench(slide);
    angles = slide.mirrors.map((_, i) => (slide.start & (1 << i) ? -45 : 45));
    mirrors = slide.mirrors.map(([x, y], i) => {
      const dial = el('button.ll-mirror', {
        type: 'button',
        onclick: () => {
          if (session.path.lit) return;
          session.turn(i);
          render();
        },
      });
      dial.style.left = (100 * x) / 7 + '%';
      dial.style.top = (100 * y) / 5 + '%';
      dial.innerHTML = mirrorArt;
      return dial;
    });
    knobs.replaceChildren(...mirrors);
    render();
  }
  function render() {
    const { path, slide, index, bits, moves, won } = session;
    for (const [i, dial] of mirrors.entries()) {
      const slash = !!(bits & (1 << i));
      if (((angles[i] + 45) % 180 === 0) !== slash) angles[i] += 90;
      dial.style.setProperty('--tilt', angles[i] + 'deg');
      dial.classList.toggle('ll-hit', path.hits.includes(i));
      const [x, y] = slide.mirrors[i];
      dial.setAttribute(
        'aria-label',
        `Mirror ${i + 1}, column ${x + 1} row ${y + 1}, ${slash ? 'rising' : 'falling'}, ${path.hits.includes(i) ? 'lit' : 'unlit'}`,
      );
      dial.disabled = path.lit;
    }
    find('.ll-ray').innerHTML = rays(path);
    content.classList.toggle('ll-solved', path.lit);
    lamps.forEach((lamp, i) => {
      lamp.classList.toggle('on', i <= index);
    });
    turns.textContent = pad(session.turns);
    undo.disabled = reset.disabled = !moves;
    undo.hidden = reset.hidden = path.lit;
    next.hidden = !path.lit;
    find('.ll-sr').textContent = path.lit
      ? 'Lens lit'
      : `${session.turns} turns. Beam reaches mirrors ${path.hits.map(i => i + 1).join(', ')} and exits ${exitSide(path.points.at(-1))}.`;
    if (path.lit) {
      const improved = won && (!record || session.turns < record);
      if (improved) {
        record = session.turns;
        try {
          localStorage.setItem(key, String(record));
        } catch {
          /* Storage is optional. */
        }
      }
      app.audio?.ui?.('go', 0.32);
      find('h3').textContent = won ? 'Showtime!' : 'In focus';
      find('aside p').textContent = won
        ? `All three slides aligned in ${session.turns} turns. ${session.turns === perfect ? 'A perfect run.' : improved ? 'A new personal best.' : 'The projector is ready.'}`
        : `Slide ${index + 1} aligned in ${moves} turns. ${moves === slide.par ? 'A perfect path.' : 'The image is clear.'}`;
      find('.ll-next span').textContent = won ? 'Finish calibration' : 'Next slide';
      next.focus({ preventScroll: true });
    }
    best.textContent = record ? pad(record) : '—';
  }
  function exitSide([x, y]) {
    return x < 0 ? 'left' : x > 6 ? 'right' : y < 0 ? 'at the top' : 'at the bottom';
  }
  function rewind(all) {
    if (session.path.lit || !session.moves) return;
    const needsFocus = undo === document.activeElement || reset === document.activeElement;
    if (all) session.reset();
    else session.undo();
    render();
    if (needsFocus && undo.disabled) mirrors[0].focus({ preventScroll: true });
  }
  undo.onclick = () => rewind(false);
  reset.onclick = () => rewind(true);
  next.onclick = () => {
    if (!session.path.lit) return;
    if (session.won) return panel.close();
    session.advance();
    begin();
    mirrors[0].focus({ preventScroll: true });
  };
  close.onclick = () => panel.close();
  const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  function navigate([dx, dy]) {
    const i = mirrors.indexOf(document.activeElement);
    let pick = 0,
      best = Infinity;
    if (i >= 0) {
      const [x, y] = session.slide.mirrors[i];
      pick = i;
      session.slide.mirrors.forEach(([u, v], k) => {
        const along = dx * (u - x) + dy * (v - y),
          side = dx * (v - y) - dy * (u - x);
        const cost = along + Math.abs(side) * 2;
        if (along > 0 && cost < best) {
          best = cost;
          pick = k;
        }
      });
    }
    mirrors[pick].focus({ preventScroll: true });
  }
  // Keep the campus shortcuts out of a paused chapter, including Escape
  // on a focused button. Pointer clicks outside use the shell's close path.
  content.addEventListener('keydown', e => {
    if (!panel.isOpen) return;
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      return panel.close();
    }
    if (e.key === 'Tab') {
      const list = [...content.querySelectorAll('button:not(:disabled):not([hidden])')];
      const at = list.indexOf(document.activeElement);
      const target = at < 0 ? (e.shiftKey ? list.length - 1 : 1) : (at + (e.shiftKey ? -1 : 1) + list.length) % list.length;
      e.preventDefault();
      list[target].focus({ preventScroll: true });
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ' && !e.shiftKey) {
      e.preventDefault();
      if (!e.repeat) rewind(false);
      return;
    }
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.repeat && (e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault();
      return;
    }
    if (session.path.lit) return;
    if (arrows[e.key]) {
      e.preventDefault();
      return navigate(arrows[e.key]);
    }
    if (e.code === 'KeyZ' || e.code === 'KeyR') {
      e.preventDefault();
      if (!e.repeat) rewind(e.code === 'KeyR');
    }
    if (e.target === content && (e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault();
      mirrors[0].focus({ preventScroll: true });
      mirrors[0].click();
    }
  });
  return { open: panel.open, close: panel.close };
}
