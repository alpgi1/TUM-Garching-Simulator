// The live server opts in at runtime. No analytics dependency for offline builds.
// A reload creates another opening. Nothing links different tabs or visits.
export function startMetrics(touch) {
  if (!document.querySelector('meta[name="campus-metrics"]') ||
      navigator.doNotTrack === '1' || navigator.globalPrivacyControl ||
      new URLSearchParams(location.search).get('stats') === 'off') return;
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
  let ref = '';
  try { ref = new URL(document.referrer).hostname; } catch { /* direct visit */ }
  const linkedin = /(^|\.)(linkedin\.com|lnkd\.in)$/.test(ref) ||
    new URLSearchParams(location.search).get('utm_source')?.toLowerCase() === 'linkedin';
  const flags = new Set();
  if (touch) flags.add('touch');
  if (linkedin) flags.add('linkedin');
  let app, elapsed = 0, last = performance.now(), activity = last, sent = -Infinity, previous = '';
  const active = () => !!app && !document.hidden && performance.now() - activity < 120000 && !flags.has('failed');

  // Send cumulative counters so retries and out-of-order packets are harmless.
  function report() {
    const now = performance.now();
    const playing = active();
    if (playing) elapsed += Math.min(1500, now - last);
    last = now;
    const state = flags.size + '/' + playing;
    if (state === previous && (!playing || now - sent < 20000)) return;
    previous = state;
    sent = now;
    fetch('/events', {
      method: 'POST', credentials: 'omit', mode: 'same-origin', referrerPolicy: 'no-referrer',
      keepalive: true, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, flags: [...flags], playing, seconds: Math.floor(elapsed / 1000) }),
    }).catch(() => {}); // Never block the game on reporting.
  }
  for (const type of ['keydown', 'pointerdown', 'pointermove', 'wheel']) {
    addEventListener(type, () => { activity = performance.now(); }, { passive: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) activity = performance.now();
    report();
  });
  addEventListener('campus-failed', () => { flags.add('failed'); report(); }, { once: true });
  addEventListener('campus-entered', event => {
    app = event.detail;
    flags.add('play');
    last = activity = performance.now();
    report();
    setInterval(() => {
      if (active()) {
        const place = app.ui?.place?.id;
        if (['mi', 'mw', 'mensa', 'galileo', 'lrz', 'chemie', 'studitum'].includes(place)) flags.add(place);
        if (place === 'u6' || place?.startsWith('u6-')) flags.add('u6');
        if (app.online?.state.status === 'live') flags.add('online');
        if (app.player.slide?.riding) flags.add('slide');
        if (app.player.web?.on) flags.add('swing');
        if (app.player.riding) flags.add('bike');
      }
      report();
    }, 1000);
  }, { once: true });
  for (const key of ['exam', 'passed']) {
    addEventListener('campus-' + key, () => { flags.add(key); report(); }, { once: true });
  }
  report();
}
