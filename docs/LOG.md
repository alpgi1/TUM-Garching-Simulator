# Build log

Every batch ends with screenshots from the player's camera and measured frame times.
Screenshots are saved by `sim.snap(name)` into `.snaps/` (not committed); the ones worth keeping are copied to
`docs/shots/`.

How the numbers are taken:

- `sim.bench(120)` renders 120 frames back to back and waits for the GPU after each one (a 1-pixel `readPixels`),
  so `ms` is the real cost of one frame, independent of the display's refresh rate. `fpsEquivalent` is `1000 / ms`.
- `sim.fps(3)` counts real `requestAnimationFrame` callbacks for three seconds; it is capped by the display (60 or
  120 Hz) and only meaningful while the page is visible.
- Draw calls and triangles come from `renderer.info` for the last frame.

Machine for the numbers below: the maintainer's Mac (Apple silicon), Chromium-based browser pane, 1280x800 viewport.

## Batch 1: data pipeline, scaffold, first render (2026-12-14)

What exists now:

- `npm run fetch` downloads LoD2 (2 tiles), DGM1 (4 tiles), ALKIS land use and Einzelbäume, checking LoD2 and DGM1
  against the SHA-256 values in the official metalinks. Big files come as 6 parallel byte ranges (the servers give
  about 100-250 KB/s per connection).
- `npm run bake` builds `data/pack/` in about 7 seconds: 776 buildings (37,038 triangles), a 1001x1001 terrain grid at
  2 m, ground cover at 1 m (ALKIS, then OSM areas, paths and roads, then LoD2 footprints), 10,734 trees (9,814 from
  Einzelbäume, 920 from OSM). 39 of the 41 curated building places found their own LoD2 buildings. 1.23 MB gzipped in all.
- Browser: Lambert-based materials with procedural facades (six window styles from the baked wall coordinates, sky
  reflections in glass), ground colour from the class texture, instanced trees, one static 4096 shadow map for the
  whole campus, gradient sky. Placeholder walk/fly controls.

Screenshots (`docs/shots/`), 14:30 on 15 October, 1920x1200 drawing buffer (1280x800 at pixel ratio 1.5):

| Shot | Camera | ms / frame (p95) | fps equivalent | Draw calls | Triangles |
|---|---|---|---|---|---|
| `b1-01-spawn-u6-exit-a` | U6 exit A, eye height, facing MW | 4.39 (5.3) | 228 | 32 | 1.17 M |
| `b1-02-campus-aerial` | 420 m up, looking north | 7.50 (8.5) | 133 | 36 | 1.23 M |
| `b1-03-mi-aerial` | 230 m up, south of MI | 7.32 (8.7) | 137 | 36 | 1.20 M |
| `b1-04-lawn-south-of-mi` | eye height | 4.81 (5.7) | 208 | 33 | 1.17 M |
| `b1-05-towards-atom-ei` | eye height | 4.23 (4.9) | 237 | 17 | 1.03 M |

Real frame rate with the pane visible: 60.1 fps (`sim.fps(4)`, capped by the 60 Hz display).

The first measurement had 3.1 M triangles and 7-11 ms, almost all from tree crowns (5 spheres of 80 faces per tree).
Crowns are now 20-face icosahedra with sphere normals: 1.2 M triangles, and the worst view went from 10.96 ms to 7.50 ms.

Known gaps, for later batches:

- Ground up close is soft: the cover texture is 1 m per texel (batch 2: detail textures and sharper path edges).
- Light is plain Lambert with a hemisphere light; no Alps, haze, post-processing, or time of day yet (batch 2).
- Trees are all one shape per kind, with no wind and no level of detail (batches 2 and 6).
- Interims-Tentomax and Interims NAT/COS are not matched to their own buildings (they may be missing from LoD2), and
  the Atom-Ei name spreads to 7 LoD2 buildings through one large OSM outline (to fix with the place cards, batch 3).
- Landmarks (Atom-Ei, Galileo, MI slides) use generic facades (batch 4).

## Batch 2: graphics and assets (2026-12-14)

Full write-up in `docs/VISUALS.md`. In short:

- WebGPU renderer and node materials; pre-pass, GTAO, TRAA, bloom; 4-cascade shadows; analytic sky with a PMREM
  environment and haze.
- Buildings: CC0 PBR textures by style and roof kind (palette kept), parapets with copings on every flat roof edge
  (5,424), rooftop plant (920 units). 78,782 triangles.
- Trees: 8 EZ-Tree archetypes with CC0 bark, 3 levels of detail plus impostors, wind, translucency, crown normals
  turned to the viewer.
- Ground: 10 CC0 surfaces blended by height between land-use classes; farmland patchwork beyond the campus.
- Alps skyline from AWS Terrain Tiles (35 tiles, zoom 9), haze of the real distance.
- `npm run textures` fetches and packs the textures (Poly Haven, ambientCG); `npm run data` = fetch + textures + bake.
- Performance: 19.8-26.8 ms per frame at 1920x1200 (37-50 fps), against 4-8 ms in batch 1. Not yet at 60 fps; the
  next batch starts with shader sharing and automatic quality.
- Checked: all seven shots in `docs/shots/b2-*.jpg`. Not checked: WebGL 2 fallback, real frame rate through
  requestAnimationFrame (the page was in the background), other machines.

## Batch 3: frame rate, street furniture, entrances, grass (2026-12-14)

Full write-up in `docs/VISUALS.md`, section 7. In short:

- Frame rate: a tiling noise texture instead of procedural Perlin noise, and facade and ground outputs computed once
  instead of once per material input. The four reference views went from 21-27 ms to 15-19 ms per frame; real frame
  rate 60 fps at all five checked views. Automatic quality lowers the pixel ratio (down to 0.75) when frames run
  long and raises it again when there is room; `?quality=fixed` turns it off.
- Street furniture from OSM, modelled in code: 801 lamps, 196 benches, 193 bins, 918 bicycle stands, 46 picnic
  tables, 315 hedge and wall segments. One draw call per kind, 0.69 M triangles.
- Entrances: 214 doors on the LoD2 walls, 54 main entrances with canopies.
- Path and lawn edges run diagonally across the 1 m ground raster instead of stepping.
- Grass: 82,576 blades within 17 m of the camera on lawns, pitches and meadows, tufts in woods, with wind.
- Cost of the new objects: +1.7 to +3.8 ms per frame, measured on and off alternately.
- Checked: shots `docs/shots/b3-*.jpg`. Not checked: the real frame rate with everything on (the screen was asleep for
  the last measurements, which throttles `requestAnimationFrame` to about 1 fps), WebGL 2 fallback, other machines.

## Batch 4a: walking, camera, collision (2026-12-14)

The first half of batch 4. The bicycle, sounds and the map follow in 4b.

- **Player:** walks at 1.4 m/s, runs at 4 m/s, jumps 0.62 m. Fixed 1/120 s steps with interpolation, so a run ends in
  the same place (within 4 cm after 15 m) at 24, 60 and 144 frames per second. Steps up to 35 cm are walked up, water
  and the campus edge stop the player.
- **Collision:** `three-mesh-bvh` over the drawn building triangles, the height grid as it is drawn, and 13,622 small
  shapes (lamps, benches, bins, bicycle stands, hedges, walls, tree trunks). 0.04 ms per update.
- **Camera:** follows on a spring, comes back behind a walking player, is pulled in by walls, hedges and the ground,
  and widens from 62° to 68° at a run. The free camera stays in `?debug` (F).
- **The student:** Quaternius' CC0 "Hoodie Character", reduced to 6,926 triangles and three clips (118 kB), with a
  hood and a TUM hoodie added. Steps follow the distance covered, so planted feet barely slide; the legs are solved
  again on slopes and kerbs, and the body sinks on landing.
- **Shadows:** 2.7 cm per texel around the player instead of 28 cm (`docs/VISUALS.md`, section 8).

Found and fixed in the data on the way:

- The spawn point was inside a solid block: LoD2 stores the U6 canopies as closed boxes. All 90 canopies are now roofs
  on posts (322 posts), and bicycle stands, benches and bins under them are back (1,035 stands, before 918).
- The footprints in `buildings.json` had all collapsed to two points. They are now proper outlines with courtyards.
- Nine bridges were closed boxes with a parapet across the road. Their ends now have ramps where a road runs onto them.
- Walls reach the ground next to ramps and sunken yards. Where LoD2 itself leaves a wall open (14 buildings, mostly
  roofs at ground level and overhangs), a check keeps the player out of the hollow inside; before, 2 of 260 random runs
  ended in there.
- Paths crossing a stream were painted over by the water.

Frame times, 1920x1200, `?quality=fixed`, average of two runs, measured in turns with batch 3 within the same minute:

| View | Batch 3 | Batch 4a |
|---|---|---|
| a, lawn south of MI | 18.61 ms | 18.43 ms |
| b, aerial | 17.53 ms | 17.27 ms |
| c, near the MI facade | 20.61 ms | 20.25 ms |
| d, U6 exit A | 16.92 ms | 16.81 ms |

Real frame rate (`sim.fps`, 60 Hz display, full resolution), measured before the shadow change, which did not add
frame time: 60 fps standing and walking at the spawn, 59.5 fps running over the lawn, 54.4 fps at view c. With
automatic quality on, 60 fps at full resolution for 36 s at the spawn. This answers the question left open in batch 3.
While other programs used the GPU the same views fell to 15-45 fps; automatic quality then lowers the resolution and
raises it again afterwards.

| Shot | What |
|---|---|
| `b4-01-spawn-under-the-u6-canopy` | the start, facing MW |
| `b4-02-walking-towards-mi` | the follow camera |
| `b4-03-running` | running, with the new shadow |
| `b4-04-the-hoodie` | the front print |
| `b4-05-a-bridge-to-walk-over` | a ramp and parapets |
| `b4-06-jump` | in the air |

Checked: 400 random 16-second runs around the buildings (192,000 updates) never ended up indoors, in water, below the
ground or off the campus; 52 of 54 walks straight across a mapped stream crossing arrive. The other two walk head-on
into the end of a parapet and pass half a metre to the side. Keyboard input was tested with key events in the page.

Not checked: holding the mouse (pointer lock) by hand, WebGL 2 fallback, other machines.

Known gaps: building interiors and passages under buildings (Galileo, Mensa, StudiTUM) are closed, for the landmarks
batch. The camera does not avoid tree crowns. Door glass still reads as black.

## Batch 5a: the real MW, the U6 entrances, new streets (started 2026-12-14, not finished)

What works:

- **Survey tools.** `npm run fetch` also gets the aerial photo (DOP20, 268 MB) and the laser points (442 MB).
  `tools/survey.mjs` cuts photos, height maps and sections out of them; `tools/survey/points.mjs` draws raw points from the
  side, `tools/survey/pose.mjs` finds where a photo was taken. Findings and sources per building: `docs/buildings/`.
- **Ground.** The raster is now 0.5 m with the distance to the edge of each cover in a second channel, so every edge is
  straight and sharp at any angle. 20 covers instead of 16, with setts, slabs, red and dark paving. 142 road widths measured
  on the aerial photo. 34 km of kerbs, dropped at crossings, and road markings (`src/world/street.js`).
- **Forecourt and Boltzmannstraße** drawn by hand from the aerial photo (`tools/sites/forecourt.mjs`), with columnar
  hornbeams in the strips along the kerb.
- **Hand-made models** (`tools/models`, 23,095 triangles, 0.3 MB): MW, the three U6 roofs with stairs, Daniel Buren's frames,
  flags, seats, the bus stop. They take the place of 14 LoD2 buildings. One material for all of them (`src/look/kit.js`).
- The walk starts in front of exit A at 11:00, with the sun on the forecourt; the light in the shade is less blue.

Screenshots so far: `docs/shots/b5-01` to `b5-04` (1600x1000, pixel ratio 1).

Not done: see "Open points" in `docs/buildings/next-steps.md`. In particular **no frame time has been measured**, and the player has
not been tested against the new models.
