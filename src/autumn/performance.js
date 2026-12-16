// Frame pacing at the display, not GPU timestamps. Sample only visible frames and drop
// the first frame after a pause or a tab change. Long frames within the sample matter.
import { el } from '../ui/panel.js';

export function stats(times) {
  const ms = times.reduce((a, b) => a + b, 0) / times.length;
  const p95 = [...times].sort((a, b) => a - b)[Math.ceil(times.length * 0.95) - 1];
  return { fps: 1000 / ms, ms, p95 };
}

export function performancePanel(app, preset) {
  const { renderer, player } = app;
  const canvas = el('canvas', { width: 480, height: 86, 'aria-hidden': 'true' });
  const g = canvas.getContext('2d');
  const numbers = el('div.vitals', {}, 'Sampling frames…');
  const info = el('div.graphics-info');
  const backend = renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2';
  const actions = el('div.profiles');
  for (const name of ['low', 'medium', 'high', 'ultra']) {
    const b = el(
      'button',
      {
        type: 'button',
        'aria-pressed': String(name === preset),
        onclick: () => {
          const url = new URL(location.href);
          url.searchParams.set('preset', name);
          url.searchParams.set('perf', '1');
          location.assign(url.href);
        },
      },
      name,
    );
    actions.append(b);
  }
  const panel = el(
    'section#mw-stats',
    { hidden: true, 'aria-label': 'Performance' },
    el('header', {}, el('b', {}, 'Frame time'), el('span', {}, backend)),
    numbers,
    canvas,
    el('div.budget', {}, '30 fps target · 33.3 ms'),
    info,
    actions,
    el(
      'button.device-run',
      {
        type: 'button',
        onclick: async () => {
          if (app.paused || document.querySelector('#device-test')) return;
          const { showBenchmark } = await import('./benchmark.js');
          await showBenchmark(app, preset);
        },
      },
      'Test this device  ·  1920 × 1200',
    ),
    el(
      'button.device-run',
      {
        type: 'button',
        onclick: async () => {
          if (app.paused || document.querySelector('#device-test')) return;
          const { suiteURL } = await import('./suite.js');
          location.assign(suiteURL(location.href, 0, false));
        },
      },
      'Compare all four presets',
    ),
    el('small', {}, 'Comparison reloads the scene for each preset. Keep this tab visible. Results stay on this device.'),
  );
  const device = panel.querySelector('.device-run');
  const caption = device.textContent;
  const button = el(
    'button#mw-perf',
    { type: 'button', title: 'Performance (P)', onclick: toggle, 'aria-expanded': 'false' },
    el('kbd', {}, 'P'),
    ' Performance',
  );
  document.body.append(button, panel);
  function toggle() {
    button.blur();
    panel.hidden = !panel.hidden;
    button.setAttribute('aria-expanded', String(!panel.hidden));
  }
  addEventListener('keydown', e => {
    if (player.input.blocked || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if (e.code === 'KeyP' || (e.code === 'Escape' && !panel.hidden)) toggle();
  });
  if (new URLSearchParams(location.search).get('perf') === '1') toggle();
  const times = [];
  let skip = true,
    acc = 0;
  document.addEventListener('visibilitychange', () => {
    skip = true;
    times.length = 0;
  });
  return dt => {
    if (app.delivery?.fast && !panel.hidden) {
      const waiting = !app.delivery.done || app.delivery.pending.length > 0;
      if (device.disabled !== waiting) {
        device.disabled = waiting;
        device.textContent = waiting ? 'Loading the full campus…' : caption;
      }
    }
    if (app.paused || document.hidden) {
      skip = true;
      return;
    }
    if (skip) {
      skip = false;
      return;
    }
    if (dt <= 0) return;
    times.push(dt * 1000);
    if (times.length > 120) times.shift();
    acc += dt;
    if (panel.hidden || acc < 0.35) return;
    acc = 0;
    const { fps, ms, p95 } = stats(times),
      r = renderer.info.render;
    numbers.textContent = fps.toFixed(1) + ' fps   ·   ' + ms.toFixed(1) + ' ms   ·   p95 ' + p95.toFixed(1) + ' ms';
    info.textContent =
      renderer.domElement.width +
      ' × ' +
      renderer.domElement.height +
      '   ·   ' +
      r.drawCalls +
      ' draws   ·   ' +
      (r.triangles / 1e6).toFixed(2) +
      'M tris   ·   ' +
      Math.round(renderer.info.memory.texturesSize / 1048576) +
      ' MiB textures';
    g.clearRect(0, 0, 480, 86);
    times.forEach((v, i) => {
      g.fillStyle = v <= 1000 / 30 ? '#80daca' : '#ffb35a';
      const h = Math.min(86, v * 1.5);
      g.fillRect(i * 4, 86 - h, 3, h);
    });
    g.fillStyle = '#ffcf79';
    g.fillRect(0, 36, 480, 1.5);
  };
}
