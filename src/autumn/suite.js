// A fresh page per graphics profile. Preserve completed local measurements
// across scene reloads in this tab only, never in the query string.
import { el } from '../ui/panel.js';
import { measure, saveMeasurements } from './benchmark.js';

const presets = ['low', 'medium', 'high', 'ultra'];
const key = 'garching.performance.suite.v1';

// Drop render overrides, shared locations, and debug switches. The optional
// station view and forced WebGL backend remain consistent across all runs.
export function suiteURL(href, index, quick) {
  const url = new URL(href);
  const old = new URLSearchParams(url.search);
  url.hash = '';
  url.search = new URLSearchParams({ suite: quick ? 'quick' : '1', preset: presets[index], quality: 'fixed' });
  if (index) url.searchParams.set('suiteStep', String(index + 1));
  if (old.has('webgl')) url.searchParams.set('webgl', '1');
  if (old.get('visit') === 'platform') url.searchParams.set('visit', 'platform');
  return url.href;
}

export function systemInfo(backend, nav, display, dpr) {
  const gpu = backend.device?.adapterInfo ?? backend.adapter?.info;
  const gl = backend.gl;
  return {
    platform: nav.userAgentData?.platform || nav.platform || null,
    browser: nav.userAgent ?? null,
    logicalCores: nav.hardwareConcurrency ?? null,
    approximateMemoryGiB: nav.deviceMemory ?? null,
    displayCSS: display ? [display.width, display.height] : null,
    devicePixelRatio: dpr ?? null,
    vendor: gpu?.vendor || gl?.getParameter(gl.VENDOR) || null,
    adapter: gpu?.description || gpu?.architecture || gl?.getParameter(gl.RENDERER) || null,
  };
}

export function loadSuite(storage, href, system) {
  const params = new URL(href).searchParams;
  const step = Number(params.get('suiteStep') ?? '1');
  const quick = params.get('suite') === 'quick';
  const site = params.get('visit') === 'platform' ? 'platform' : 'MW';
  const webgl = params.has('webgl');
  if (step === 1) {
    const fresh = { version: 1, started: new Date().toISOString(), quick, site, webgl, system, reports: [] };
    storage.setItem(key, JSON.stringify(fresh));
    return fresh;
  }
  const state = JSON.parse(storage.getItem(key));
  if (
    !Number.isInteger(step) ||
    step < 2 ||
    step > 4 ||
    state?.version !== 1 ||
    state.quick !== quick ||
    state.site !== site ||
    state.webgl !== webgl ||
    state.reports.length !== step - 1 ||
    state.reports.some((r, i) => r.preset !== presets[i] || r.quick !== quick)
  ) {
    throw Error('This tab has no matching run. Start a new comparison from the performance panel.');
  }
  return state;
}

export function stopSuite(storage) {
  storage.removeItem(key);
}

export async function collectPreset(storage, state, preset, run, signal) {
  signal.throwIfAborted();
  if (preset !== presets[state.reports.length]) throw Error('Unexpected graphics profile.');
  const report = await run();
  signal.throwIfAborted();
  if (report.preset !== preset || report.quick !== state.quick || report.size[0] !== 1920 || report.size[1] !== 1200)
    throw Error('Inconsistent comparison settings.');
  state.reports.push(report);
  if (state.reports.length < presets.length) storage.setItem(key, JSON.stringify(state));
  else stopSuite(storage);
}

export function summarizeSuite(state) {
  const summary = state.reports.map(r => ({
    preset: r.preset,
    backend: r.backend,
    aa: r.aa,
    eye: r.eye,
    draws: r.actors.calls?.median,
    medianFrameMs: r.actors.wallMs.median,
    p95FrameMs: r.actors.wallMs.p95,
    sceneDraws: r.actors.sceneCalls.median,
    shadowDraws: r.actors.shadowCalls.median,
    triangles: r.actors.triangles.median,
    textureMiB: r.actors.textureMiB.median,
    trackedMiB: r.actors.trackedMiB.median,
    activityCpuMs: r.activityCpuMs.median,
    activityGpuMs: r.pairedGpuMs?.median ?? null,
  }));
  return {
    ...state,
    finished: new Date().toISOString(),
    complete: state.reports.length === presets.length,
    summary,
    notes: [
      'On Apple Silicon, the browser may still report MacIntel. Use the optional device note to identify the actual model.',
      'Frame times include a queue fence. Memory is tracked Three.js allocation, not total VRAM.',
      'Missing GPU timings are null. A negative signed activity delta is inconclusive.',
      'The measurements describe this device, browser and power mode only.',
    ],
  };
}

export async function showSuite(app, preset) {
  if (document.querySelector('#device-test')) return;
  const control = new AbortController();
  const heading = el('h2', {}, 'Compare graphics');
  const label = el('small');
  const progress = el('progress', { max: 4, value: 0, 'aria-label': 'Presets completed' });
  progress.style.cssText = 'display:block;width:100%;margin-top:16px;accent-color:#80daca';
  const status = el('p', { role: 'status' });
  const actions = el('div');
  const stop = el('button', { type: 'button' }, 'Stop');
  const dialog = el('dialog#device-test', { 'aria-label': 'Compare graphics' }, heading, label, progress, status, actions, stop);
  document.body.append(dialog);
  dialog.addEventListener('cancel', e => {
    e.preventDefault();
    stop.click();
  });
  // Escape belongs to the test dialog, including while gameplay input is blocked.
  dialog.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      stop.click();
    }
  });
  stop.onclick = () => {
    control.abort();
    stop.textContent = 'Stopping…';
  };
  dialog.showModal();
  const hidden = () => {
    if (document.hidden) control.abort();
  };
  document.addEventListener('visibilitychange', hidden);
  let state, failure;
  try {
    state = loadSuite(sessionStorage, location.href, systemInfo(app.renderer.backend, navigator, screen, devicePixelRatio));
    const i = state.reports.length;
    const target = suiteURL(location.href, i, state.quick);
    if (target !== location.href) {
      location.replace(target);
      return;
    }
    hidden();
    heading.textContent = i + 1 + ' / 4   ·   ' + preset;
    label.textContent = '1920 × 1200   ·   ' + state.site + '   ·   ' + (state.quick ? 'Quick diagnostic' : '20 pairs per preset');
    const onFrame = (n, total) => {
      const warm = state.quick ? 1 : 6;
      progress.value = i + n / total;
      const phase = n <= warm ? 'Warming up' : 'Measuring';
      status.textContent =
        phase +
        '   ·   ' +
        n +
        ' / ' +
        total +
        ' frames\nKeep this tab visible. The page reloads for each preset. Results stay on this device.';
    };
    await collectPreset(
      sessionStorage,
      state,
      preset,
      () => measure(app, preset, state.quick, onFrame, control.signal),
      control.signal,
    );
    if (state.reports.length < presets.length) {
      location.replace(suiteURL(location.href, i + 1, state.quick));
      return;
    }
  } catch (e) {
    failure = control.signal.aborted ? 'Comparison stopped.' : e.message;
    try {
      stopSuite(sessionStorage);
    } catch {
      failure = 'Tab storage unavailable. Use the single device test.';
    }
  } finally {
    document.removeEventListener('visibilitychange', hidden);
  }
  // Closing or reloading a finished comparison returns to ordinary play.
  const clean = new URL(location.href);
  for (const name of ['suite', 'suiteStep', 'quality']) clean.searchParams.delete(name);
  history.replaceState(history.state, '', clean);
  heading.textContent = failure ? 'Comparison stopped' : 'Comparison complete';
  label.textContent = (state?.reports.length ?? 0) + ' / 4 presets   ·   ' + (state?.quick ? 'Quick diagnostic' : '1920 × 1200');
  progress.value = state?.reports.length ?? 0;
  status.textContent = failure ?? 'Fenced frame   ·   median / p95   ·   textures';
  if (state?.reports.length) {
    const result = summarizeSuite(state);
    window.campusSuite = result;
    for (const row of result.summary)
      status.textContent +=
        '\n' +
        row.preset +
        '    ' +
        row.medianFrameMs.toFixed(1) +
        ' / ' +
        row.p95FrameMs.toFixed(1) +
        ' ms    ' +
        Math.round(row.textureMiB) +
        ' MiB';
    const caution = state.quick
      ? 'One pair per preset. Use a full run to compare devices.'
      : 'Tracked texture memory excludes other GPU allocations.';
    dialog.insertBefore(el('p', {}, el('small', {}, caution)), actions);
    const note = el('input', {
      placeholder: 'Device and power mode (optional)',
      maxLength: 100,
      'aria-label': 'Device and power mode',
    });
    note.style.cssText =
      'box-sizing:border-box;width:100%;background:#ffffff12;color:inherit;padding:10px;border:1px solid #fff5;border-radius:8px;margin-bottom:16px';
    dialog.insertBefore(note, actions);
    actions.append(
      el(
        'button',
        {
          type: 'button',
          onclick: () => saveMeasurements({ ...result, deviceNote: note.value.trim() }, state.quick ? 'quick-suite' : 'suite'),
        },
        'Save local JSON',
      ),
    );
  }
  stop.textContent = 'Close';
  stop.onclick = () => dialog.remove();
}
