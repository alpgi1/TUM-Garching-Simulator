import { DefaultLoadingManager } from 'three/webgpu';
import { el } from '../ui/panel.js';
import { deskPanel } from './desk.js';
import { facts } from './facts.js';

const art = key => DefaultLoadingManager.resolveURL('./assets/autumn/life/' + key + '.webp');
const shot = key => el('img', { alt: '', src: art(key), decoding: 'async' });
const languages = ['en', 'de', 'tr'];
const record = 'garching.facts.best';
const options = [
  ['ersti', 'u6', 'Ersti Simulator', 'Your first morning', 'U6'],
  ['connected', 'desk', 'PGdP Connected', 'Fix the lecture hall counter', 'MI → MW'],
  ['passport', 'secret', 'Campus Passport', 'Find the hidden places', 'Field notes'],
  ['facts', 'slide', 'Real or invented?', 'Five shots from the game', 'EN · DE · TR'],
  ['mensa', 'mensa', 'Mensa Meetup', 'Pick lunch and invite friends', 'Garching'],
  ['activities', 'yard', 'After class', 'Play the original stories', 'Games'],
];

export function studentLife(app) {
  const box = el('div.panel');
  const close = el('button.close', { 'aria-label':'Close', onclick: () => panel.close() }, '×');
  const { panel, trigger } = deskPanel(app, {
    id:'student-life', key:'U', title:'Student life', label:'Life', content:box,
    onOpen: home, onClose: () => { box.replaceChildren(); },
  });
  const locale = new URLSearchParams(location.search).get('quiz');
  let lang = languages.includes(locale) ? locale : 'en';
  let best = null;
  try {
    const n = localStorage.getItem(record);
    if (n !== null && /^[0-5]$/.test(n)) best = Number(n);
  } catch {}
  let index = 0, picks = [];
  const score = () => picks.filter(Boolean).length;
  function home() {
    box.lang = 'en';
    const cards = options.map(([name, cover, title, caption, tag]) => {
      if (name === 'passport') caption = (app.passport.hidden?.earned.size ?? 0) + ' / 6 hidden stamps';
      if (name === 'facts' && best !== null) caption = 'Personal best  ·  ' + best + ' / 5';
      if (name === 'connected' && app.connected?.linked) caption = 'Linked  ·  Check the display';
      if (name === 'ersti' && app.ersti?.complete) caption = 'First day complete  ·  Replay';
      const card = el('button.life-card', {
        'data-life':name,
        onclick: () => {
          if (name === 'facts') return quiz();
          panel.close();
          app[name].open();
        },
      }, el('span.life-picture', {}, shot(cover), el('small', {}, tag)),
      el('strong', {}, title), el('span.life-caption', {}, caption));
      if ((name === 'connected' && !app.connected) || (name === 'ersti' && !app.player.station)) card.disabled = true;
      return card;
    });
    box.replaceChildren(el('header', {}, el('small', {}, 'GARCHING    /    THE STUDENT EDITION'), el('h2', {}, 'Life on campus')),
      el('div.life-grid', {}, cards), close);
    box.scrollTop = 0;
  }
  function quiz() {
    index = 0;
    picks = [];
    if (!panel.isOpen) panel.open();
    present();
  }
  function present() {
    const t = (en,de,tr) => ({en,de,tr})[lang];
    const end = index === facts.length, done = picks.length > index;
    const card = facts[Math.min(index, facts.length - 1)];
    const [question, explanation] = card[lang];
    const form = el('section.life-answer', {'aria-live':'polite'});
    const controls = el('div.life-buttons');
    function action(text, onclick) { controls.append(el('button.apply', { onclick }, text)); }
    const value = score();
    function line(header, title, desc) {
      form.append(el('small', {}, header), el('h2', { tabIndex:-1 }, title), el('p', {}, desc));
    }
    const tally = el('div.life-tally', {}, facts.map((_, i) => el('i', {className: i < picks.length ? (picks[i] ? 'ok' : 'miss') : i === index ? 'current' : ''})));
    const nav = el('nav', {}, languages.map(l => el('button', { 'aria-pressed':lang===l, onclick() {lang=l; present();} }, l.toUpperCase())));
    box.lang = lang;
    if (end) {
      best = Math.max(value, best ?? 0);
      try { localStorage.setItem(record, String(best)); } catch {}
      line(t('BEST','REKORD','REKOR') + '   ' + best + ' / 5', value + ' / 5',
        t('Send a friend the same five questions. Your score keeps the answers secret.', 'Schick die fünf Fragen an Freunde. Dein Ergebnis verrät die Lösungen nicht.', 'Aynı beş soruyu arkadaşına gönder. Puanın cevapları ele vermez.'));
      const feedback = el('output');
      action(t('Copy result','Kopieren','Sonucu kopyala'), async () => {
        const link = /^https?:$/.test(location.protocol) ? '\n' + location.origin + location.pathname + '?quiz=' + lang : '';
        const msg = 'Garching · ' + value + '/5  ' + picks.map(ok => ok ? '🟩' : '⬜').join('') + '\n' + t('Real or invented?', 'Echt oder erfunden?', 'Gerçek mi?') + link;
        try { await navigator.clipboard.writeText(msg); feedback.textContent = t('Copied', 'Kopiert', 'Kopyalandı'); }
        catch { feedback.textContent = msg; }
      });
      action(t('Play again','Nochmal','Tekrar oyna'), quiz);
      form.append(controls, feedback);
    } else {
      form.append(el('div.life-count', {}, (index + 1) + ' / 5', tally, '✓ ' + value));
      if (done) {
        line(picks[index] ? t('CORRECT','RICHTIG','DOĞRU') : t('NOT QUITE','NICHT GANZ','BU KEZ OLMADI'),
          card.real ? t('It’s real.','Das ist echt.','Gerçek.') : t('In the game only.','Fürs Spiel erfunden.','Oyuna eklendi.'), explanation);
        if (card.source) form.append(el('button.life-source', {onclick: () => window.open(card.source, '_blank', 'noopener,noreferrer')}, 'TUM ↗'));
        action(index === facts.length-1 ? t('Scorecard','Ergebnis','Sonucum') : t('Next','Weiter','Sıradaki') + ' →', () => { index++; present(); });
      } else {
        line(t('REAL OR INVENTED?', 'ECHT ODER ERFUNDEN?', 'GERÇEK Mİ?'), question,
          t('Does this happen on the real campus?', 'Gibt es das wirklich auf dem Campus?', 'Bu ayrıntı gerçek kampüste var mı?'));
        const pick = v => () => { picks.push(v === card.real); present(); };
        action(t('Real','Echt','Gerçek'), pick(true));
        action(t('Invented','Erfunden','Oyuna eklendi'), pick(false));
      }
      form.append(controls);
    }
    const photo = shot(end ? 'yard' : card.image);
    if (card.image === 'java') photo.style.objectFit = 'contain';
    box.replaceChildren(el('header.life-nav', {}, el('button', {onclick: () => {home();box.querySelector('[data-life=facts]').focus();}}, '←  ' + t('Student life','Campusleben','Kampüs')), nav),
      el('div.life-quiz', {}, el('figure', {}, photo, el('figcaption', {}, end ? 'MW' : card.label)), form), close);
    box.scrollTop = 0;
    form.querySelector('h2').focus({preventScroll:true});
  }
  return { panel, trigger, open:panel.open, quiz, get best(){return best;} };
}
