# Project handover

See [setup and controls](../README.md), the [backlog](BACKLOG.md), [development log](LOG.md),
[visual references](VISUALS.md) and [deployment guide](RENDER.md).

## Running and checking

- `npm install`, `npm run dev` (port 5391); `?debug` gives `window.sim` (`play`, `go`, `drive`, `snap`, `bench`).
- Data: `npm run fetch` (about 1 GB, not committed), `npm run textures`, `npm run bake` (about 90 s), `npm run bake:ao`
  (about 85 s, after any model change), `npm run bake:models` (1 s), `npm run decals`.
- Checks: `npm run check:map`, `check:walk`, `node tools/check/walk.mjs random --campus --runs 200 --seed 10`,
  `check:slide`, `check:sounds`, `check:ride`.
- Screenshots: `node tools/check/views.mjs <prefix> '<json views>' --port 5391 --size 1600x1000 --query look=maket&ink=1`
  (software WebGL 2 in a container). Showcase-line player views: spawn [261.5, -267] yaw -77 pitch -10; u6 [250, -232]
  yaw -62 pitch 5; mw-entrance [224, -283] yaw -75 pitch 6; court [195, -352] yaw -160 pitch 6; mw-mi-path [130, -20]
  yaw 210 pitch 4; mi-entrance [112, 70] yaw -90 pitch 6; air go [0, 330] h 230 yaw 0 pitch -40.
- Before committing `data/pack`, restore gz files whose unzipped content did not change, and a `manifest.json` whose
  only change is the timestamp.
- `KIT` surfaces (`src/look/kitmaterials.js`) are only ever appended at the end: packs store indices.
