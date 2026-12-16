import assert from 'node:assert/strict';
import { slidePreview } from '../../src/audio/preview.js';
for (const rate of [15, 30, 60, 144]) {
  const runs = [];
  for (const index of [0, 1]) {
    const audio = slidePreview(index, index === 1);
    let frame,
      n = 0,
      peak = 0,
      tube = 0,
      landing = 0;
    const events = [];
    while ((frame = audio.tick(1 / rate))) {
      assert.ok(++n < rate * 20);
      const { slideHiss, slideAir, slideTube } = frame.beds;
      if (slideTube.gain > 0) tube++;
      peak = Math.max(peak, slideAir.gain);
      for (const e of frame.events) {
        if (e.synth === 'thump') landing = n;
        events.push(e.synth);
      }
      assert.ok([slideHiss, slideAir, slideTube, ...frame.events].every(e => e.gain >= 0 && e.gain <= 1));
    }
    assert.deepEqual(events, ['squeal', 'thump', 'rattle']);
    assert.ok(tube > 2 * rate && landing > tube && n > landing && peak > 0.05);
    runs.push(landing / rate);
  }
  assert.ok(runs[0] > runs[1]);
  console.log(rate, 'Hz, seconds to landing', ...runs);
}
