// slide.js: the slide record's screen (batch 6): the line that says what E does by the mats and on the platforms, the
// clock while sliding, and the record card after a run: the time, the personal best, the run's place and the top five
// on that slide, kept in the browser (localStorage, nothing leaves it).
//
//   const ui = createSlideUI();   ui.prompt(parts | null)   ui.clock(seconds | null, stopped)   ui.finish(slide, time)
//   ui.hideCard()   ui.flash(text)   (a short note in the prompt's place)
// The card stays until hideCard(): the slide takes it down after a while of game time (src/player/slide.js, CARD).
import { el } from './panel.js';

const KEY = 'tum-garching-sim.slides.v1';
const KEEP = 10;                                       // runs kept per slide

/** The local records: per slide, the best runs (time in seconds, when). storage: localStorage or a stand-in. */
export class Records {
  constructor(storage) {
    if (storage === undefined) {
      try { storage = globalThis.localStorage; } catch { storage = null; }
    }
    this.storage = storage;
    try { this.data = JSON.parse(storage?.getItem(KEY) ?? '{}') ?? {}; } catch { this.data = {}; }
  }

  list(slide) { return (this.data[slide] ?? []).slice(); }
  best(slide) { return this.data[slide]?.[0]?.t ?? null; }

  /** Keep a run; returns { rank (1 = best, or null when not in the kept list), best (before), top } */
  add(slide, t, at = Date.now()) {
    const before = this.best(slide), runs = this.data[slide] ??= [];
    const run = { t: Math.round(t * 1000) / 1000, at };
    runs.push(run);
    runs.sort((a, b) => a.t - b.t || a.at - b.at);
    runs.length = Math.min(runs.length, KEEP);
    const rank = runs.indexOf(run) + 1 || null;
    try { this.storage?.setItem(KEY, JSON.stringify(this.data)); } catch { /* private mode: kept for this visit only */ }
    return { rank, before, top: runs.slice(0, 5), run };
  }

  clear() { this.data = {}; try { this.storage?.removeItem(KEY); } catch { /* nothing kept */ } }
}

export const fmt = t => (t == null ? '–' : `${t.toFixed(2)} s`);
const day = at => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const NAMES = { west: 'West slide', east: 'East slide' };

export function createSlideUI({ records = new Records() } = {}) {
  // the prompt: keys and words, at the bottom above the hint
  const prompt = el('div#slideprompt.card', { role: 'status', 'aria-live': 'polite' });
  // the clock: big digits at the top while sliding
  const clock = el('div#slideclock.card');
  // the record card
  const title = el('div.title'), time = el('div.time'), note = el('div.note'), list = el('ol.top');
  const card = el('div#slidecard.card', { role: 'status', 'aria-live': 'polite' }, title, time, note, list);
  document.body.append(prompt, clock, card);
  let flashUntil = 0, lastPrompt = '';

  const ui = {
    records,
    /** parts: [['E'], 'take a mat', ...]: arrays are keys, strings are words; null hides it. */
    prompt(parts) {
      if (performance.now() < flashUntil) return;
      if (parts && document.documentElement.classList.contains('touch-play')) {
        parts = parts[0]?.[0] === 'W' ? [['Go'], 'push off', ['Stick ↓'], 'brake', ['Exit'], 'climb out'] :
          parts.map(p => Array.isArray(p) && p[0] === 'E' ? ['Use'] : p);
      }
      const key = parts ? JSON.stringify(parts) : '';
      if (key === lastPrompt) return;
      lastPrompt = key;
      prompt.replaceChildren(...(parts ?? []).map(p => (Array.isArray(p) ? el('span.keys', {}, ...p.flatMap((k, i) => [i ? ' or ' : null, el('kbd', { text: k })])) : el('span', { text: ` ${p} ` }))));
      prompt.classList.toggle('on', !!parts);
    },
    flash(text) {
      lastPrompt = '';
      prompt.replaceChildren(el('span', { text }));
      prompt.classList.add('on');
      flashUntil = performance.now() + 2500;
    },
    clock(t, stopped = false) {
      clock.classList.toggle('on', t != null);
      clock.classList.toggle('stopped', !!stopped);
      if (t != null) clock.textContent = t.toFixed(2);
    },
    /** A run is over: keep it, show the card. */
    finish(slide, t) {
      const r = records.add(slide, t);
      title.textContent = NAMES[slide] ?? slide;
      time.textContent = fmt(t);
      const best = r.before == null || t < r.before;
      note.textContent = r.before == null ? 'Your first run on this slide' : best ? `New personal best (was ${fmt(r.before)})` : `Personal best ${fmt(r.before)} · ${(t - r.before).toFixed(2)} s behind`;
      card.classList.toggle('best', best);
      list.replaceChildren(...r.top.map((run, i) => el(`li${run === r.run ? '.me' : ''}`, {}, el('span.rank', { text: `${i + 1}` }), el('b', { text: fmt(run.t) }), el('span.when', { text: day(run.at) }))));
      card.classList.add('on');
      return r;
    },
    hideCard() { card.classList.remove('on'); },
  };
  return ui;
}
