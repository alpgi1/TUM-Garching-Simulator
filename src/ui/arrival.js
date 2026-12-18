// Render the first view once under the print. A shared location, time change
// or diagnostic run goes straight into play. The title consumes no game time.
export function arrive(app, loading, params, autumn) {
  function go() {
    loading.classList.add('done');
    loading.inert = true;
    setTimeout(() => {
      loading.onpointermove = null;
      loading.remove();
      loading.replaceChildren();
    }, 800);
    app.ui?.start();
    dispatchEvent(new CustomEvent('campus-entered', { detail: app }));
  }
  if (document.documentElement.classList.contains('touch-play')) {
    app.render();
    if (document.documentElement.classList.contains('phone-failed')) return;
    dispatchEvent(new Event('campus-ready'));
    return go();
  }
  if (!autumn || app.online?.invited || ['quiz', 'life', 'meet', 'suite', 'warehouse', 'benchmark', 'debug', 'visit', 'p', 'at', 'perf', 't', 'd', 'skip'].some(key => params.has(key))) return go();
  const enter = loading.querySelector('button');
  const controller = new AbortController();
  const signal = controller.signal;
  let painted = false;
  function play() {
    controller.abort();
    app.paused = false;
    go();
  }
  addEventListener(
    'keydown',
    e => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.code === 'Tab') {
        e.preventDefault();
        enter.focus();
        return;
      }
      const key = e.code;
      if (painted && !e.repeat && /^(Enter|Space|Escape|Key[WASDEMGCTKPHJXBLUO]|Arrow(Left|Right|Up|Down))$/.test(key)) {
        play();
        if (!['Enter', 'Space', 'Escape'].includes(key)) return;
      }
      e.stopImmediatePropagation();
      e.preventDefault();
    },
    { capture: true, signal },
  );
  enter.addEventListener('click', play, { signal });
  app.paused = true;
  app.render();
  requestAnimationFrame(() => {
    painted = true;
    loading.classList.add('ready');
    enter.disabled = false;
  });
}
