# Campus performance checks

Press **P** and choose **Test this device** while standing still. The panel
above the button measures live frame pacing over a rolling window. The test
below it instead synchronises with the GPU after each submission. It reports
the latency of one complete frame, including queue wait. The two measurements
answer different questions.

## Reproducible run

1. Open `?preset=low&benchmark=1` at the default MW entrance. Keep the tab visible
   and the window size constant. The test fixes the drawing buffer at 1920 × 1200
   and pixel ratio 1. It restores the prior scale and camera after the run.
2. Select **Save measurements** to keep a local JSON file. It records platform,
   graphics adapter when exposed, preset, camera position, medians, p95 and raw
   frames. Nothing is sent to a server. Repeat with `medium`, `high` and `ultra`.
3. Repeat on a laptop and an entry-level GPU. Record hardware, display and
   power mode with the results. Use the same camera and browser for comparisons.
   For an alternative station view, add `&visit=platform`.
4. A single-pair smoke test is available with `?preset=low&benchmark=quick`.
   Use it to inspect counters. One pair cannot establish a typical cost.

The full run warms up for six frames and then alternates the order of twenty
paired comparisons. The player remains in both passes. The second population
includes nearby students, walking routes, cyclists, parked bikes and cars.
Scenery, foliage, transit infrastructure and wildlife remain present. The CPU
sample times 75 updates after 15 warmup steps. It excludes drawing, input and
presentation. The GPU delta is calculated within each pair and is absent on
backends without timestamp support. A negative signed delta is inconclusive.

## Reading the numbers

- Main and shadow submissions are counted at the backend, including every
  shadow cascade. The JSON separates other draws such as postprocessing.
  Triangle counts include all passes.
- Three.js accounts for active texture allocations and a broader tracked total.
  The browser does not expose a complete driver VRAM measurement.
- Frame goals are 33.3 ms at 30 fps, roughly 150 main draws and 150 shadow
  draws, up to 3 million triangles, and around 300–500 MiB for textures.
  The activity targets are 1.5 ms CPU and 2 ms GPU.
- For a visual check, take the guided MW walk past the bike racks. At
  [20.7 seconds](shots/b31-01-glass.jpg) inspect the long horizontal rails
  against reflections and the leaf edges during movement at native scale.

Run `node tools/check/benchmark.mjs` to test accounting, pairing, missing
timestamps, cancellation and renderer restoration, including the case where
the next animation frame resets counters while the GPU is busy.

## Compare four profiles

Choose **Compare all four presets** in P or open `?suite` on the same origin. Each
profile loads in a fresh page in the same tab, with the same warm-up and camera.
Leave this tab visible. Use `?suite=quick` to test the process with one pair per
profile. Add `&visit=platform` to compare the station or `&webgl` for WebGL 2.
Progress lives in session storage until completion or cancellation. The report
can be saved as JSON. It contains system information and stays on this device.
The quick reports from [batch 35](measurements/mw-b35-1920.json) and
[batch 36](measurements/mw-b36-1920.json) use a Linux software graphics adapter.
Their draw and triangle counts are reproducible scene measurements. Wall
time, GPU time and relative preset performance still need real hardware runs.
