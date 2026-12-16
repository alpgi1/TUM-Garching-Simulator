import assert from 'node:assert/strict';
import { suiteURL, systemInfo, loadSuite, collectPreset, summarizeSuite, stopSuite } from '../../src/autumn/suite.js';

// Round-trip exactly what a tab retains across separate renderer lifetimes.
const entries = new Map();
const tab = { getItem: k => entries.get(k) ?? null, setItem: (k, v) => entries.set(k, v), removeItem: k => entries.delete(k) };
const system = systemInfo(
  { device: { adapterInfo: { vendor: 'Apple', architecture: 'test' } } },
  { platform: 'MacIntel', hardwareConcurrency: 8 },
  { width: 1440, height: 900 },
  2,
);
assert.equal(system.adapter, 'test');
assert.equal(system.approximateMemoryGiB, null);
assert.equal(system.displayCSS[0], 1440);
const missing = systemInfo({}, {});
assert.equal(missing.adapter, null);
const gl = { VENDOR: 0, RENDERER: 1, getParameter: k => ['vendor', 'WebGL 2'][k] };
assert.equal(systemInfo({ gl }, {}).adapter, 'WebGL 2');
const stat = median => ({ median, p95: median + 3 });
const actors = {
  wallMs: stat(32),
  sceneCalls: stat(120),
  shadowCalls: stat(112),
  triangles: stat(2e6),
  textureMiB: stat(301),
  trackedMiB: stat(470),
};
const report = (preset, quick) => ({
  preset,
  quick,
  actors,
  activityCpuMs: stat(1.2),
  pairedGpuMs: quick ? null : stat(-0.01),
  size: [1920, 1200],
  rows: [{ on: true }, { on: false }],
});
const ok = new AbortController();
const raw = 'https://localhost/sim/?suite&webgl&visit=platform&aa=none&crowd=0&debug&benchmark&at=3,7#private';
for (const quick of [true, false]) {
  let run;
  for (const [i, preset] of ['low', 'medium', 'high', 'ultra'].entries()) {
    const next = suiteURL(raw, i, quick);
    assert.equal(next, suiteURL(next, i, quick));
    assert.ok(!/private|crowd|debug|benchmark|&aa=|at=/.test(next));
    assert.equal(new URL(next).searchParams.get('preset'), preset);
    run = loadSuite(tab, next, system);
    assert.equal(run.reports.length, i);
    assert.equal(run.quick, quick);
    assert.equal(run.site, 'platform');
    assert.equal(run.webgl, true);
    await collectPreset(tab, run, preset, async () => report(preset, quick), ok.signal);
  }
  const result = summarizeSuite(run);
  assert.equal(result.complete, true);
  assert.equal(result.reports.length, 4);
  assert.equal(result.reports[2].rows.length, 2);
  assert.equal(result.summary[0].p95FrameMs, 35);
  assert.equal(result.summary[2].sceneDraws, 120);
  assert.equal(result.summary[3].activityGpuMs, quick ? null : -0.01);
  assert.equal(entries.size, 0);
}
const fresh = loadSuite(tab, 'https://localhost/?suite', missing);
const next = suiteURL('https://localhost', 1, false);
assert.throws(() => loadSuite(tab, next, system), /no matching run/);
await assert.rejects(
  collectPreset(tab, fresh, 'high', () => {}, ok.signal),
  /Unexpected/,
);
await assert.rejects(
  collectPreset(tab, fresh, 'low', () => report('low', true), ok.signal),
  /Inconsistent/,
);
await collectPreset(tab, fresh, 'low', () => report('low', false), ok.signal);
assert.throws(() => loadSuite(tab, next + '&visit=platform', system), /no matching run/);
const partial = loadSuite(tab, next, system);
const stop = new AbortController();
await assert.rejects(
  collectPreset(
    tab,
    partial,
    'medium',
    async () => {
      stop.abort();
      return report('medium', false);
    },
    stop.signal,
  ),
  { name: 'AbortError' },
);
assert.equal(partial.reports.length, 1);
assert.equal(summarizeSuite(partial).complete, false);
let called = false;
await assert.rejects(
  collectPreset(
    tab,
    partial,
    'medium',
    () => {
      called = true;
    },
    stop.signal,
  ),
  { name: 'AbortError' },
);
assert.equal(called, false);
stopSuite(tab);
assert.equal(entries.size, 0);
assert.throws(() => loadSuite(tab, next, system), /no matching run/);
console.log('Full and quick preset order, isolated URLs, hardware fallback, JSON summary, tab recovery and cancellation passed');
