// The PGdP laptop keeps its draft only for the lifetime of the campus page.
import { el } from '../ui/panel.js';
import { exercise, checkJava } from './javaExercise.js';

const icon = d =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  d +
  '"/></svg>';
const tick = icon('M4 13l5 5L20 6');

// A miniature print of the Rechnerhalle, from the end of one workstation bank.
const lab = `<svg class="pg-print" viewBox="0 0 356 120" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs>
    <g id="pg-computer">
      <path d="M37 39H45V60H59V64H23V60H37Z" fill="#144653"/>
      <rect width="82" height="51" rx="3" fill="#103344"/>
      <path d="M4 4H78V45H4Z" fill="#1c5260"/>
      <path d="M7 43L68 4H78V14L32 44Z" fill="#458487" opacity=".45"/>
      <path d="M43 48h-4" stroke="#abd3ce"/>
    </g>
    <g id="pg-seat">
      <rect width="77" height="50" rx="12" fill="currentColor"/>
      <path d="M11 5q-5 0-5 6v26" fill="none" stroke="#fff4dd" stroke-width="2" opacity=".4"/>
    </g>
  </defs>
  <path fill="#96c6c4" d="M0 0H356V120H0Z"/>
  <circle cx="287" cy="27" r="20" fill="#ffe1a0"/>
  <path d="M0 64L58 21l51 33 49-18 17 20 83-21 98-30v97H0" fill="#679f9e"/>
  <path d="M0 23H356M22 0V80M95 0V80M172 0V80M250 0V80M327 0V80" stroke="#457478" stroke-width="4"/>
  <path fill="#eff0d0" d="M125 0h18v84h-18Z"/><path fill="#ccd6bc" d="M138 0h6v84h-6Z"/>
  <path stroke="#264955" d="M10 0V10M105 0V10M196 0V10M296 0V10"/>
  <path stroke="#fff3cd" stroke-width="6" d="M1 12H114M187 12H305"/>
  <path fill="#356d72" d="M0 63h356v23H0Z"/><path fill="#f3be75" d="M0 81h356v10H0Z"/>
  <path fill="#173f50" d="M0 91h356v29H0Z"/>
  <use href="#pg-computer" x="-54" y="24"/><use href="#pg-computer" x="48" y="24"/>
  <use href="#pg-computer" x="151" y="24"/><use href="#pg-computer" x="254" y="24"/>
  <path stroke="#ffcb70" fill="none" stroke-width="2.6" d="M181 40l-9 9 9 9M203 40l9 9-9 9M196 36l-9 25"/>
  <path stroke="#84beb5" stroke-width="3" d="M59 37h30m-25 7h44m-44 7h18m4 0h15m-38 7h32"/>
  <path stroke="#ffcc78" stroke-width="3" d="M91 37h14m-32 7h9m11 14h12"/>
  <path fill="#ffefc8" d="M226 81l2-18h13l2 18Z"/><path fill="#184558" d="M226 62h17v4h-17Z"/>
  <use href="#pg-seat" x="-47" y="78" color="#254c55"/><use href="#pg-seat" x="57" y="78" color="#427774"/>
  <use href="#pg-seat" x="160" y="78" color="#df703e"/><use href="#pg-seat" x="263" y="78" color="#427774"/>
</svg>`;

// Only style tokens. Keep the textarea native for edits, IME, clipboard and undo.
// Group tokens by source line so long lines share one number when wrapped.
function highlight(source) {
  const tokens = /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|\b(?:return|int|boolean|static|if|else|true|false)\b|\b\d+\b|\b\w+(?=\s*\()/g;
  const lines = [el('code')];
  function append(text, kind) {
    for (const [index, part] of text.split('\n').entries()) {
      if (index) lines.push(el('code'));
      if (part) lines.at(-1).append(kind ? el('span.pg-' + kind, {}, part) : part);
    }
  }
  let start = 0;
  for (const { 0: text, index } of source.matchAll(tokens)) {
    const kind =
      text[0] === '/'
        ? 'comment'
        : /^\d/.test(text)
          ? 'num'
          : /^(return|int|boolean|static|if|else|true|false)$/.test(text)
            ? 'keyword'
            : 'name';
    append(source.slice(start, index));
    append(text, kind);
    start = index + text.length;
  }
  append(source.slice(start));
  return lines;
}

export function pgdp(app, { onWin, onQuit } = {}) {
  const content = el('section.panel', { tabIndex: -1 });
  content.innerHTML = `
    <aside>
      ${lab}
      <div class="pg-brief">
        <small>PGdP　 /　 PRACTICE EXAM</small>
        <h2 id="pg-title">${exercise.title}</h2>
        <p id="pg-prompt">${exercise.prompt}</p>
        <table aria-label="Examples">
          <thead><tr><th>seats</th><th>students</th><th>return</th></tr></thead>
          <tbody>${exercise.examples.map(({ seats, students, expected }) => '<tr><td>' + seats + '</td><td>' + students + '</td><td>' + expected + '</td></tr>').join('')}</tbody>
        </table>
        <div class="pg-help">
          <button class="pg-hint">${icon('M9 17h6m-5 4h4M9 14c0-2-3-3-3-6a6 6 0 1 1 12 0c0 3-3 4-3 6Z')} Hint</button>
          <button class="pg-syntax">${icon('M7 6l-5 6 5 6M17 6l5 6-5 6M14 4l-4 16')} Java subset</button>
        </div>
      </div>
    </aside>
    <div class="pg-work">
      <header>
        <b>${icon('M5 2h10l4 4v16H5ZM14 2v5h5M9 12h6M9 16h4')} FreeSeats.java</b>
        <button class="pg-reset">${icon('M3 5v6h6M3 11a9 9 0 1 1 2 7')} Reset</button>
        <button class="pg-close" aria-label="Close exam" title="Close (Esc)">${icon('M6 6l12 12M6 18L18 6')}</button>
      </header>
      <div class="pg-editor">
        <div class="pg-line"><span aria-hidden="true">1</span><code></code></div>
        <div class="pg-input">
          <pre aria-hidden="true"></pre>
          <textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="Java method body" aria-describedby="pg-prompt" maxlength="${exercise.maxLength}"></textarea>
        </div>
        <div class="pg-line"><span aria-hidden="true"></span><code>}</code></div>
      </div>
      <div class="pg-output" role="status" aria-live="polite" aria-atomic="true"></div>
      <footer>
        <button class="pg-run" aria-keyshortcuts="Control+Enter Meta+Enter">${icon('M6 4l13 8-13 8Z')} Run examples <kbd>Ctrl ↵</kbd></button>
        <button class="pg-submit">Submit ${icon('M3 12h17M13 5l7 7-7 7')}</button>
        <button class="pg-finish" hidden>Back to lab ${tick}</button>
        <button class="pg-visit" hidden>See MW 2001 ↗</button>
      </footer>
    </div>`;
  const find = name => content.querySelector(name);
  const close = find('.pg-close'),
    reset = find('.pg-reset'),
    run = find('.pg-run'),
    submit = find('.pg-submit'),
    finish = find('.pg-finish'),
    visit = find('.pg-visit');
  const input = find('textarea'),
    syntax = find('pre'),
    editor = find('.pg-editor'),
    output = find('.pg-output');
  const last = find('.pg-line:last-child > span');
  const help = find('.pg-help');
  find('code').replaceWith(...highlight(exercise.signature + ' {'));
  input.value = exercise.starter;
  let passed = false;
  const panel = app.ui.panels.create({
    id: 'pgdp',
    content,
    pause: true,
    onOpen() {
      panel.root.inert = false;
      passed = false;
      ready();
      content.scrollTop = 0;
      if (matchMedia('(pointer:coarse)').matches) content.focus({ preventScroll: true });
      else input.focus({ preventScroll: true });
    },
    onClose() {
      // Inert can defer blur to the next paint. Give the next keystroke back
      // to the walker even when Escape and E land in the same frame.
      if (content.contains(document.activeElement)) document.activeElement.blur();
      panel.root.inert = true;
      if (passed) onWin?.();
      else onQuit?.();
    },
  });
  panel.root.inert = true;
  panel.root.setAttribute('aria-labelledby', 'pg-title');
  function sync() {
    syntax.style.transform = 'translateY(' + -input.scrollTop + 'px)';
  }
  function message(title, detail, status = '') {
    output.dataset.state = status;
    output.replaceChildren(el('strong', {}, title), el('p', {}, detail));
  }
  function ready() {
    input.readOnly = passed;
    finish.hidden = !passed;
    visit.hidden = !passed || !app.connected;
    run.hidden = submit.hidden = help.hidden = reset.hidden = passed;
    if (app.connected) {
      message('PGdP Connected', app.connected.linked
        ? 'Your last submission runs the MW 2001 seat counter. Submit again to update it.'
        : 'MW 2001 shows −27 free seats for 921 bookings. Fix the method to update the display.');
    } else message('Your turn', 'Fix the method body. Run the examples before submitting.');
    updateText();
  }
  function updateText() {
    const lines = highlight(input.value);
    syntax.replaceChildren(...lines.map((code, i) => el('span.pg-line', {}, el('span', {}, i + 2), code)));
    last.textContent = lines.length + 2;
    reset.disabled = input.value === exercise.starter;
    sync();
  }
  function reveal(target) {
    target.scrollIntoView({ block: 'nearest' });
  }
  function check(all) {
    if (passed) return;
    if (all) dispatchEvent(new Event('campus-exam'));
    const { ok, error, results, passed: n, total } = checkJava(input.value, all);
    const count = n + '/' + total;
    if (error) {
      message('Line ' + (error.line + 1) + ' · Column ' + error.column, error.message, 'fail');
    } else if (!ok) {
      const fail = results.find(r => r.actual !== r.expected);
      message(
        count + ' passed',
        'freeSeats(' + fail.seats + ', ' + fail.students + ') returned ' + fail.actual + '. Expected ' + fail.expected + '.',
        'fail',
      );
    } else if (!all) {
      message(count + ' examples passed', 'Submit to check the remaining cases.', 'ok');
    } else {
      const reading = app.connected?.submit(input.value);
      if (reading?.error) {
        message('Check MW 2001', reading.error, 'fail');
        reveal(output);
        return;
      }
      passed = true;
      dispatchEvent(new Event('campus-passed'));
      ready();
      const result = reading
        ? 'MW 2001 now shows ' + reading.free + ' free seats for ' + reading.students + ' bookings. Watch it change in the hall.'
        : 'Your solution passed all ' + total + ' tests.';
      message('Practice passed', result, 'won');
      output.prepend(el('span.pg-stamp', {}, el('small', {}, 'PGdP'), el('b', {}, count)));
      (visit.hidden ? finish : visit).focus({ preventScroll: true });
      app.audio?.ui?.('go', 0.32);
    }
    reveal(find('footer'));
  }
  run.onclick = () => check(false);
  submit.onclick = () => check(true);
  finish.onclick = close.onclick = panel.close;
  visit.onclick = () => {
    if (!passed) return;
    panel.close();
    app.connected?.visit();
  };
  find('.pg-hint').onclick = () => {
    message('Hint', exercise.hint);
    reveal(output);
  };
  find('.pg-syntax').onclick = () => {
    message('Supported Java', exercise.supported);
    reveal(output);
  };
  reset.onclick = () => {
    input.value = exercise.starter;
    updateText();
    message('Starter restored', 'Run the examples to see which case fails.');
    input.focus();
  };
  editor.onclick = e => {
    if (e.target !== input) input.focus();
  };
  input.oninput = () => {
    updateText();
    if (output.dataset.state !== 'edited') message('Ready to test', 'Run the examples or submit your solution.', 'edited');
  };
  input.onscroll = sync;
  content.addEventListener('keydown', e => {
    if (!panel.isOpen) return;
    e.stopPropagation();
    if (e.isComposing) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      panel.close();
    } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      if (!e.repeat) check(false);
    } else if (e.key === 'Tab') {
      const items = [...content.querySelectorAll('button:enabled,textarea')].filter(o => !o.closest('[hidden]'));
      const i = items.indexOf(document.activeElement);
      const next = i < 0 ? 0 : (i + (e.shiftKey ? -1 : 1) + items.length) % items.length;
      e.preventDefault();
      items[next].focus();
    }
  });
  return { open: panel.open, close: panel.close };
}
