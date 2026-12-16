// Run from the P panel. Size the drawing buffer independently of display scale.
// WebGL readback is a wall-clock fence. Only hardware timestamps can supply GPU milliseconds.
import { el } from '../ui/panel.js';
import { graphics } from '../look/style.js';

const round = n => +n.toFixed(3);
export function distribution(values) {
  const a = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!a.length) return null;
  return {
    samples: a.length,
    mean: round(a.reduce((x, y) => x + y, 0) / a.length),
    median: round((a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2),
    p95: round(a[Math.ceil(a.length * 0.95) - 1]),
  };
}

export function paired(rows, field) {
  const diff = [];
  for (let i = 0; i < rows.length; i += 2) {
    const pair = rows.slice(i, i + 2);
    const a = pair.find(x => x.on)?.[field],
      b = pair.find(x => !x.on)?.[field];
    if (Number.isFinite(a) && Number.isFinite(b)) diff.push(a - b);
  }
  return distribution(diff);
}

function reportRows(rows, on) {
  const selected = rows.filter(r => r.on === on);
  const fields = [
    'updateMs',
    'submitMs',
    'wallMs',
    'gpuMs',
    'calls',
    'sceneCalls',
    'shadowCalls',
    'otherCalls',
    'triangles',
    'textureMiB',
    'trackedMiB',
  ];
  return Object.fromEntries(fields.map(f => [f, distribution(selected.map(r => r[f]))]));
}

export async function measure(app, preset, quick, progress = () => {}, signal) {
  const { renderer: r, camera, activity } = app;
  const loop = r.getAnimationLoop(),
    ratio = r.getPixelRatio(),
    aspect = camera.aspect;
  const { backend, info } = r,
    { device, gl } = backend;
  const webgpu = !!backend.isWebGPUBackend,
    tracking = backend.trackTimestamp,
    ts = !!(webgpu && device.features.has('timestamp-query'));
  const original = backend.draw;
  const input = app.player?.input,
    blocked = input?.blocked;
  const rows = [],
    cpu = [];
  const warm = quick ? 1 : 6,
    pairs = quick ? 1 : 20;
  const gpuInfo = device?.adapterInfo || backend.adapter?.info;
  const count = {};
  const start = performance.now();
  const readback = new Uint8Array(4);
  let done = 0;
  const total = warm + pairs * 2;
  // Count actual submissions, including all shadow cascades. Track render passes outside
  // the main scene separately, e.g. the full-screen colour grade and temporal resolve.
  backend.draw = function (ro, counters) {
    const before = counters.render.drawCalls;
    const kind = ro.material?.isShadowPassMaterial ? 'shadowCalls' : ro.scene === app.scene ? 'sceneCalls' : 'otherCalls';
    const ret = original.call(this, ro, counters);
    count[kind] += counters.render.drawCalls - before;
    return ret;
  };
  r.setAnimationLoop(null);
  try {
    input?.block(true);
    backend.trackTimestamp = ts;
    r.setPixelRatio(1);
    r.setSize(1920, 1200, false);
    camera.aspect = 1.6;
    camera.updateProjectionMatrix();
    app.fitShadows();
    activity.set(true);
    for (let i = 0; i < 90; i++) {
      const t = performance.now();
      activity.step(1 / 60);
      if (i >= 15) cpu.push(performance.now() - t);
    }

    async function frame(on, record) {
      signal?.throwIfAborted();
      activity.set(on);
      progress(++done, total, on);
      await new Promise(resolve => requestAnimationFrame(resolve));
      signal?.throwIfAborted();
      if (r.domElement.width !== 1920 || r.domElement.height !== 1200) throw Error('Viewport resized. Run the test again.');
      const nf = r._nodes.nodeFrame;
      info.reset();
      nf.update();
      info.frame = nf.frameId;
      count.shadowCalls = count.otherCalls = count.sceneCalls = 0;
      const t = performance.now();
      app.update(1 / 60);
      const u = performance.now();
      app.render();
      const v = performance.now();
      // Three resets frame counters on its next RAF while the GPU queue drains.
      const { drawCalls: calls, triangles } = info.render;
      if (device) await device.queue.onSubmittedWorkDone();
      else gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, readback);
      const end = performance.now();
      const gpu = ts ? await r.resolveTimestampsAsync('render') : null;
      if (record)
        rows.push({
          on,
          ...count,
          updateMs: round(u - t),
          submitMs: round(v - u),
          wallMs: round(end - t),
          gpuMs: gpu > 0 ? round(gpu) : null,
          calls,
          triangles,
          textureMiB: round(info.memory.texturesSize / 1048576),
          trackedMiB: round(info.memory.total / 1048576),
        });
    }
    for (let i = 0; i < warm; i++) await frame(!(i % 2), false);
    for (let i = 0; i < pairs; i++) {
      await frame(i % 2 === 0, true);
      await frame(i % 2 !== 0, true);
    }
    signal?.throwIfAborted();
    return {
      version: 1,
      date: new Date().toISOString(),
      backend: webgpu ? 'WebGPU' : 'WebGL 2',
      device: gpuInfo ? [gpuInfo.vendor, gpuInfo.architecture, gpuInfo.description].filter(Boolean).join(' ') : 'unreported',
      platform: navigator.userAgentData?.platform || navigator.platform,
      preset,
      size: [r.domElement.width, r.domElement.height],
      aa: new URLSearchParams(location.search).get('aa') || graphics.aa,
      eye: camera.position.toArray().map(round),
      quick,
      warm,
      pairs,
      elapsedMs: round(performance.now() - start),
      actors: reportRows(rows, true),
      empty: reportRows(rows, false),
      activityCpuMs: distribution(cpu),
      pairedGpuMs: paired(rows, 'gpuMs'),
      pairedWallMs: paired(rows, 'wallMs'),
      targets: {
        frameMs: 33.33,
        sceneCalls: 150,
        shadowCalls: 150,
        triangles: 3000000,
        textureMiB: 500,
        activityCpuMs: 1.5,
        activityGpuMs: 2,
      },
      notes: [
        'Times include a queue fence or readback. A quick sample is diagnostic only.',
        'Tracked memory is Three.js accounting. Actual driver allocation is unavailable.',
        'The isolated CPU sample covers updating local students, route walkers, cyclists, parked bikes and cars. Static seating is hidden for the render comparison.',
      ],
      rows,
    };
  } finally {
    input?.block(blocked);
    backend.trackTimestamp = tracking;
    backend.draw = original;
    activity.set(true);
    r.setPixelRatio(ratio);
    r.setSize(innerWidth, innerHeight);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    app.fitShadows();
    r.setAnimationLoop(loop);
  }
}

export async function showBenchmark(app, preset, quick = false) {
  if (document.querySelector('#device-test')) return;
  const control = new AbortController();
  delete window.campusBenchmark;
  const title = el('h2', {}, 'Campus performance');
  const status = el('p', {}, 'Preparing the scene…');
  const actions = el('div', {});
  const stop = el('button', { type: 'button', onclick: () => control.abort() }, 'Cancel');
  const panel = el('dialog#device-test', {}, title, el('small', {}, '1920 × 1200   /   ' + preset), status, actions, stop);
  document.body.append(panel);
  panel.addEventListener('cancel', e => {
    e.preventDefault();
    stop.click();
  });
  panel.showModal();
  try {
    const report = await measure(
      app,
      preset,
      quick,
      (n, total, on) => {
        status.textContent = 'Frame ' + n + ' of ' + total + '  ·  ' + (on ? 'Campus activity on' : 'Campus activity off');
      },
      control.signal,
    );
    window.campusBenchmark = report;
    const a = report.actors;
    status.textContent = [
      report.backend + '   ·   ' + (quick ? 'Quick check' : report.pairs + ' pairs'),
      'Frame    ' + a.wallMs.median + ' ms   ·   p95  ' + a.wallMs.p95 + ' ms',
      a.calls.median + ' draws    ·    ' + (a.triangles.median / 1e6).toFixed(2) + 'M triangles',
      a.textureMiB.median.toFixed(1) + ' MiB in textures',
      'Activity CPU    ' + report.activityCpuMs.median + ' ms',
      'Activity GPU    ' +
        (report.pairedGpuMs
          ? report.pairedGpuMs.median < 0
            ? 'below measurement noise'
            : report.pairedGpuMs.median + ' ms'
          : 'timer unavailable'),
    ].join('\n');
    actions.append(
      el(
        'button',
        {
          type: 'button',
          onclick: () => saveMeasurements(report, preset),
        },
        'Save measurements',
      ),
    );
  } catch (e) {
    if (control.signal.aborted) {
      panel.remove();
      return;
    }
    status.textContent = e.message;
    console.error(e);
  } finally {
    stop.textContent = 'Close';
    stop.onclick = () => panel.remove();
  }
}

export function saveMeasurements(report, name) {
  const link = el('a', { download: 'garching-' + name + '.json' });
  const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }));
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
