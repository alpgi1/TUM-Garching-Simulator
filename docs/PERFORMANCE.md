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

## Memory and draw budget

`npm run check:footprint` measures what a visitor's machine pays for the game. It loads the production build,
enters the game at the MW spawn and reports RAM per browser process, GPU memory that three.js tracks, and the draw
calls and triangles of one frame. It needs Playwright and `CHROMIUM_PATH`, like the other browser checks. Add
`--software` on a machine without a graphics card, and `--webgpu` for the WebGPU backend. Then RAM, GPU memory and
the counts are exact, and the milliseconds only compare two builds on that machine. A software rasterizer says
nothing about how fast a real GPU draws, so none of these numbers is a frame rate.

Measured in Chromium at 1920 × 1080 with WebGPU on SwiftShader, before and after the changes below. RAM is the
renderer process after a forced garbage collection. Draws and triangles are one frame at the spawn, counting the
camera passes and every shadow cascade.

| Preset | RAM (MiB) | GPU memory (MiB) | Draws per frame | Triangles per frame (thousands) |
| --- | ---: | ---: | ---: | ---: |
| low | 717 to 624 | 438 to 421 | 511 to 362 | 4951 to 3223 |
| medium | 922 to 711 | 753 to 722 | 699 to 517 | 6493 to 4419 |
| high | 951 to 734 | 844 to 777 | 1094 to 733 | 10654 to 6879 |
| ultra | 952 to 735 | 1009 to 861 | 1094 to 733 | 10907 to 7085 |

On WebGL 2 the high preset goes from 799 to 584 MiB of RAM and from 717 to 653 MiB of GPU memory. The RAM peak
during loading is unchanged within the run-to-run spread of about 150 MiB.

The main thread spends less time per frame too. This is the CPU profile of the update and the recording of
the frame, with the waits for the software GPU left out, in milliseconds on the machine that ran the check.

| Backend | low | medium | high |
| --- | ---: | ---: | ---: |
| WebGPU | 34.3 to 30.8 | 53.1 to 42.9 | 78.7 to 52.2 |
| WebGL 2 | 32.1 to 29.5 | 31.0 to 28.3 | 42.4 to 38.0 |

Most of that time is three.js recording each draw call, so the saving follows the draw count only in part. WebGPU
gains more than WebGL 2 because it costs more per draw.

### What changed

- **Texture arrays.** The ground and facade arrays kept their 20 to 52 MiB typed arrays after the upload, 184 MiB
  at 1024 px, and nothing reads them. The upload now releases them, and the full-resolution refinement
  uploads each array as soon as it is filled instead of waiting for a frame, which cannot come while the cover is up.
- **Map.** The painter reads the ground texture's own raster. It used to hold a second 30 MiB copy.
- **Shadow cascades.** The far cascades draw only buildings (`src/look/shadowcast.js`), because a texel there
  is metres wide. A far cascade is drawn again only when its snapped light position moves. Shadow maps lose their
  unused colour attachment, which is 64 MiB on high. Shadow draws fall from 662 to 249 on high.
- **Hedges.** One mesh of 207 000 triangles covered the campus and was drawn whole in every pass. It now comes in
  64 m tiles (`src/world/split.js`), so culling works. `npm run check:split` checks that no triangle is lost.
- **Default preset.** Chrome reports device memory in gigabytes, rounded to a power of two and capped at 8. At 4 GB
  or less the default is medium, at 2 GB or less low. `?preset=` decides on any device.

The picture is the same. Capturing the same six views with the shader clock and frame index fixed, the new
build differs from the old one only on foliage edges, falling leaves and the crowd's poses, which also differ between
two runs of the old build. Paving, facades and shadows match.

### What is left

- The ground and facade arrays take 245 MiB of GPU memory at 1024 px. Block-compressed textures would cut it to
  about two fifths, and [T5 in the backlog](BACKLOG.md) rejected KTX2 for its download size.
- Near the Mensa and MI the interior furniture adds 2 to 4 million triangles to a frame. It would need a level of
  detail.
- The frame goals above (150 main draws, 150 shadow draws, 3 million triangles) are still exceeded on high.
