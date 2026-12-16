import assert from 'node:assert/strict';
import { distribution, paired, measure } from '../../src/autumn/benchmark.js';

assert.deepEqual(distribution([0, 5, 7, NaN, null, 2]), { samples: 4, median: 3.5, mean: 3.5, p95: 7 });
assert.equal(distribution([]), null);
assert.equal(
  paired(
    [
      { on: true, t: 12 },
      { on: false, t: 10 },
      { on: false, t: 23 },
      { on: true, t: 27 },
      { on: true, t: 9 },
    ],
    't',
  ).median,
  3,
);
assert.equal(
  paired(
    [
      { on: true, t: null },
      { on: false, t: 10 },
    ],
    't',
  ),
  null,
);
Object.assign(globalThis, {
  innerWidth: 1000,
  innerHeight: 500,
  location: { search: '' },
  requestAnimationFrame: cb => queueMicrotask(cb),
});
let active = true,
  frames = 0,
  steps = 0,
  loop = () => {},
  dpr = 2;
const initial = loop;
const info = {
  reset() {
    this.render = { drawCalls: 0, triangles: 0 };
  },
  memory: { texturesSize: 2 ** 21, total: 2 ** 22 },
};
const draw = (_, i) => {
  i.render.drawCalls++;
  i.render.triangles += 10;
};
const backend = {
  draw,
  isWebGPUBackend: true,
  trackTimestamp: true,
  device: {
    features: new Set(['timestamp-query']),
    queue: {
      async onSubmittedWorkDone() {
        info.reset();
      },
    },
  },
};
const r = {
  backend,
  info,
  domElement: {},
  getAnimationLoop: () => loop,
  setAnimationLoop: fn => (loop = fn),
  getPixelRatio: () => dpr,
  setPixelRatio: n => (dpr = n),
  setSize(w, h) {
    this.domElement = { width: w * dpr, height: h * dpr };
  },
  _nodes: {
    nodeFrame: {
      frameId: 0,
      update() {
        this.frameId++;
      },
    },
  },
  resolveTimestampsAsync: async () => (active ? 8 : 7),
};
const camera = { aspect: 2, updateProjectionMatrix() {}, position: { toArray: () => [1, 2, 3] } };
const input = {
  blocked: false,
  block(on) {
    this.blocked = on;
  },
};
const app = {
  player: { input },
  renderer: r,
  camera,
  activity: { set: v => (active = v), step: () => steps++ },
  fitShadows() {},
  scene: {},
  update() {},
  render() {
    frames++;
    assert.equal(input.blocked, true);
    assert.equal(loop, null);
    assert.equal(camera.aspect, 1.6);
    backend.draw({ scene: this.scene }, info);
    backend.draw({ material: { isShadowPassMaterial: true } }, info);
    if (active) backend.draw({ scene: this.scene }, info);
    backend.draw({}, info);
  },
};
const restored = () => {
  assert.equal(input.blocked, false);
  assert.equal(loop, initial);
  assert.equal(dpr, 2);
  assert.equal(backend.draw, draw);
  assert.deepEqual(r.domElement, { width: 2000, height: 1000 });
  assert.equal(active, true);
  assert.equal(camera.aspect, 2);
};
const result = await measure(app, 'low', false);
restored();
assert.equal(frames, 46);
assert.equal(steps, 90);
assert.equal(result.activityCpuMs.samples, 75);
assert.deepEqual(result.size, [1920, 1200]);
assert.equal(result.actors.sceneCalls.median, 2);
assert.equal(result.actors.calls.median, 4);
assert.equal(result.actors.triangles.median, 40);
assert.equal(result.empty.sceneCalls.median, 1);
assert.equal(result.actors.shadowCalls.median, 1);
assert.equal(result.actors.otherCalls.median, 1);
assert.equal(result.actors.textureMiB.median, 2);
assert.equal(result.pairedGpuMs.median, 1);
assert.equal(result.pairedGpuMs.samples, 20);
assert.deepEqual(
  result.rows.slice(0, 4).map(row => row.on),
  [true, false, false, true],
);
const cancel = new AbortController();
await assert.rejects(
  measure(
    app,
    'low',
    false,
    n => {
      if (n === 2) cancel.abort();
    },
    cancel.signal,
  ),
  { name: 'AbortError' },
);
restored();
backend.device.features.clear();
assert.equal((await measure(app, 'low', true)).pairedGpuMs, null);
app.render = () => {
  throw Error('test failure');
};
await assert.rejects(measure(app, 'low', true), /test failure/);
restored();
console.log('Frame pairing, activity masks, unavailable timestamps, draw counts, cancellation and renderer restoration passed');
