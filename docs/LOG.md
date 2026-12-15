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

Machine for the numbers below: a test laptop, Chromium-based browser pane, 1280x800 viewport.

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

## Batch 5a: the real MW, the U6 entrances, new streets (2026-12-14)

What works:

- **Survey tools.** `npm run fetch` also gets the aerial photo (DOP20, 268 MB) and the laser points (442 MB).
  `tools/survey.mjs` cuts photos, height maps and sections out of them; `tools/survey/points.mjs` draws raw points from the
  side, `tools/survey/pose.mjs` finds where a photo was taken. Findings and sources per building: `docs/buildings/`.
- **Ground.** The raster is now 0.5 m with the distance to the edge of each cover in a second channel, so every edge is
  straight and sharp at any angle. 20 covers instead of 16, with setts, slabs, red and dark paving. 142 road widths measured
  on the aerial photo. 34 km of kerbs, dropped at crossings, and road markings (`src/world/street.js`).
- **Forecourt and Boltzmannstraße** drawn by hand from the aerial photo (`tools/sites/forecourt.mjs`), with columnar
  hornbeams in the strips along the kerb.
- **Hand-made models** (`tools/models`, 23,457 triangles, 0.3 MB): MW, the three U6 roofs with stairs, Daniel Buren's frames,
  flags, seats, the bus stop. They take the place of 14 LoD2 buildings. One material for all of them (`src/look/kit.js`).
- The walk starts in front of exit A at 11:00, with the sun on the forecourt; the light in the shade is less blue.

Second part (a cloud session, same day):

- **Walk checker** `tools/check/walk.mjs`: loads the packs in Node and drives the player's `Body` against the real
  `CollisionWorld`, without a browser. It walks every stair and escalator of the U6 exits and the pit east of A down to the
  landing and back up, approaches every model from 48 directions, running and jumping, and makes random 16-second runs near the
  models or (`--campus`) anywhere. It reports any step that ends indoors, in water, below the ground, inside a solid part, on air,
  or stuck. Result: seeds 1-4 near the models and seeds 1-2 across the campus, 400 runs each, no problems. Before the fixes it
  found bicycle stands and a bin from OpenStreetMap blocking the escalators of B and C (props are now kept 1 m clear of model
  pits), a 0.47 m step at the top of the pit east of A (the terrain model dips into the real pit; the bake now flattens the
  ground around pits) and the player sinking into the sloping tops of the terracotta seats (`support` reaches 5 cm further).
- **U6 exits:** C's pit moved to its west side as the laser points show; B has full-height glass walls around its stairs; the
  piers are now three per side and nearly upright, as in the photos; a stair pit and a lift east of A, with paving around them
  and the path north at x 270. Details: `docs/buildings/u6.md`.
- **Ground:** an ALKIS railway parcel painted a dark wedge at the foot of A and remains around the exits; sites can now recolour
  one cover into another (`retint`). Lawn sliver in front of B closed; the steps on the forecourt turn north at their west ends.
- **Look:** concrete lighter, cooler and smoother; the light bounced from the ground is less warm. The faculty name on MW is
  bolder. Buren's stripes confirmed at 8.7 cm by counting.
- **WebGL 2 fallback fixed:** no LoD2 building was drawn there, because the integer facade attributes were bound as floats
  (`GL_INVALID_OPERATION`). They are now marked as integer attributes; WebGPU is unchanged.
- **Data:** `npm run fetch` now unpacks the land-use archive itself (it was unpacked by hand before). The bake fetched fresh
  OpenStreetMap and ALKIS data, which moved some ground covers far from the forecourt (e.g. 6,086 cells of slabs became timber,
  4,054 of lawn became slabs). With the pit rule, there are 18 fewer bicycle stands and one bin less.

Screenshots: `docs/shots/b5-01` to `b5-09` (1600x1000, pixel ratio 1). `b5-05` to `b5-09` come from the WebGL 2 fallback in a
headless browser (software rendering), so shadows and grass may look slightly different from WebGPU.

**Frame time: not measured.** The second part ran in a cloud container without a GPU. It still has to be measured on a real
machine against batch 4a (`e4956e1`), alternating; see `docs/buildings/next-steps.md`.

## Batch 5b: seven buildings by hand, outdoor textures, street furniture, glass (2026-12-14)

What works:

- **Seven buildings modelled by hand**, each researched on its own (photos with their licences, the laser points, the aerial
  photo) and compared with photos from the photos' own positions (poses solved with `tools/survey/pose.mjs`). Sources,
  measurements, poses and what is unsure are in `docs/buildings/<id>.md`.

  | Building | Triangles | Notes |
  |---|---|---|
  | Mensa | 12,708 | the timber screens, the roof membrane, the courtyard with 13 round and 10 long tables, the sculpture, the letters |
  | Galileo | 14,460 | five bars and wings round four courtyards, the two-storey arcades, the sunken courts with stairs and escalators; window density measured on rectified photos |
  | MI with its hall | 9,001 | the fingers, the hall's glass roof, the dark granite square |
  | Exzellenzzentrum, StudiTUM | 1,626, 1,354 | StudiTUM's screen of expanded metal is opaque for now |
  | Physics I-III | 12,539 | the entrance with its planter, the light wells, Physics III's galvanised panels |
  | Chemistry | 18,098 | four towers on a turned grid, nodes with glazing and shafts, ten spiral escape stairs |

  With the models of 5a: 15 models, 93,243 triangles (1.2 MB packed), in place of 41 LoD2 buildings (27 of them new in 5b).
- **Walk check:** a pit whose steps do not run along x gives its ways down as `routes` (Galileo's courts). The bake puts no
  entrance prop on a hand-made model, which draws its own doors.
- **Outdoor textures at player height** (`docs/VISUALS.md` section 10): real tile sizes, new CC0 asphalt, plaster, timber,
  formwork concrete and hornbeam bark, made stones with their own tilt and wear, anti-tiling on the ground, panels that differ
  in shade, two-channel normal and ORM arrays (texture memory down from 384 to about 309 MiB).
- **Street furniture, second version** (section 11), after photos of the campus: column lamps, the timber-on-concrete campus
  bench, benches with backrests, concrete benches, galvanised bins, Sheffield stands, picnic tables. Two levels of detail and
  culling: 9,000 to 52,000 furniture triangles at ground level instead of 463,000.
- **Glass mirrors the sky** (section 12): large glass read as dark grey where photos show the sky.
- **Research dossiers for the next waves** (35 files in `docs/buildings/`): the reactor area (Atom-Ei, FRM II and its gate,
  the Zyklotron, MLL, the fence), ESO and its Supernova, the Max Planck institutes, LRZ, the weather tower, IAS, CRC, the old
  Mensa, the south-east science buildings, the west of the campus and more. Each lists its LoD2 ids, sources, difficulty and
  what is missing; the data problems they found (out-of-date laser in new areas, merged or flat LoD2 bodies, misplaced names)
  are noted per building.
- **Plans, not built:** batch 4b (bike, sounds, map) is designed in `docs/plans/4b.md` with prototypes of the bike physics
  and the map painter. A web-swinging prototype (`?swing`) waits on its own branch for the maintainer to try it.
- **Checks:** `npm run check:walk` (every pit and route, 48 approaches at each model, 400 random runs) and `random --campus
  --runs 300 --seed 2`: no problems. Each model was also checked on its own (`--model <id>`, 120-300 random runs).

Screenshots: `docs/shots/b5b-01` to `b5b-11` (1600x1000, pixel ratio 1), from the WebGL 2 fallback in a headless browser
(software rendering), so shadows, grass and glass may look slightly different from WebGPU.

**Frame time: not measured.** This batch ran in a cloud container without a GPU. Measure it on the test laptop against batch 5a
(`637f22b`), alternating, at the reference views and at the Mensa, Galileo and Chemistry. The new costs: about 70,000 more
model triangles, the furniture's two levels of detail (fewer triangles, a little CPU when the camera moves), the ground's
anti-tiling and the sky in glass.

## Batch 4b.1: the map (2026-12-14, draft)

What works (design in `docs/plans/4b.md` section 3, look and cost in `docs/VISUALS.md` section 13):

- **The Atom-Ei fix.** A place no longer spreads through an OSM id onto canopies; a canopy keeps a place only when it is the
  place's only building, and loses a site's OSM name when that polygon is more than three times its size. Atom-Ei is now
  one building (the egg, 1890 m²) instead of 7; MW 3 instead of 10, the children's house, Physics II, Chemistry, MPE and
  the ESO Supernova 1 each.
- **`data/pack/map.json.gz`** (15 kB, `tools/bake/map.mjs`): 53 named road lines (38 names), the U6 exits A, B and C, four
  MyRadl stations, a zone per place (its buildings grown by 10 m for tier 1 and 8 m for tier 2; circles, a site or a
  corridor where `data/places.json` says so), label points, the hand-made models' footprints with their heights, and a
  door spot for every place: an OSM entrance on the building's wall (main first), the MW entrance by hand, else the side
  facing the nearest road; 4 m in front of the wall, facing it.
- **One painter for the browser and Node** (`src/ui/map/`): the base painted once while the campus loads, buildings, labels,
  street names and symbols drawn per view; no label ever overlaps another.
- **Minimap and compass** at the top left: heading-up (N for north-up), the rim with N in TUM blue, the bearing and the place
  under it. Click it or press M for the full map.
- **Full map** (M): zoom and drag, the places by kind with a search over English and German names, a click on a place or a
  spot shows a pin and a "Go here" card (Enter, the button or a double click teleport). The 3D view stops while it is open.
  "Copy link" gives `?p=<place>` right after a teleport to a place, else `?at=x,z,yaw,pitch`; both open the app there.
- **Unstuck**: hold R for a second (a ring fills round the arrow on the minimap) or the button on the map: back to the newest
  good spot of the last 32 (every 0.5 s) at least 3 m away, else the nearest free spot (`src/player/safe.js`).
- **Place cards** at the top: when the player walks into a place's zone (90 s per place) and after a teleport there.
- **Credits** (button on the map): `CREDITS.md` itself, rendered at run time; the attribution line always on the map.
- **Settings** in one `localStorage` key (`tgs-settings`): minimap on or off, north-up, and the sound volumes for 4b.3.
- **Keys**: M, N, hold R; E and Q are kept for the bike. While a panel is open the keys do not move the player.
- **Hooks for 4b.2 and 4b.3**: `player.onPlace(fn)` (the bike follows a teleport), `player.unstuck(fits)`,
  `ui.minimap.riding` (260 m across), `ui.minimap.markers` (the parked bike on the rim), `settings.volume`.

Checks:

- `npm run check:map`: paints the campus, the U6 forecourt and the minimap at the spawn (`.snaps/map-*.png`); labels at 1, 2
  and 4 px/m in 61 views, no overlaps, no tier-1 name dropped (Laboratory for Extreme Photonics, tier 2, is dropped at
  1 px/m); every place has a zone holding its point and a door spot; Atom-Ei is one building and the only one called so;
  teleport to all 52 door spots and to 300 random spots on the map is free, outdoors, out of the pits and can walk away;
  unstuck from 500 bad spots (300 inside buildings, 100 in pits, 100 in water), half along the trail; 1000 share links
  round-trip within 0.07 m and 0.5°. No problems.
- `npm run check:walk`: no problems.

Screenshots: `docs/shots/b4b1-01` to `b4b1-08` (1600x1000, the app in a headless browser, WebGL 2 in software), and
`b4b1-09`, the printed map at 1 px/m from `npm run check:map`.

**Frame time: not measured on a GPU.** The minimap's redraw, measured in the headless page with `sim.minimap(300)`: 0.2 ms
median, 0.4-0.5 ms at the 95th percentile, once 15-32 ms for the first (text widths and fine tiles); 60 redraws in 8 s of
running. Painting the base while loading: 350-380 ms. Measure on a laptop: frame times while walking with the minimap on and
off, the full map while dragging at pixel ratio 2, and loading time.

Unsure, for the maintainer to look at: the MI door spot is on the north porch (from OSM); IPP, MPQ and ESO have site zones and
their spot is the place point, inside a building, so a teleport lands up to 17 m from it; the MyRadl stations are tagged differently in OSM (Campus West is an area with `network=MVV` and
`operator=MyRadl`, U-Bahnhof has only `network=MyRadl`, the other two only `operator=MyRadl`).

## Batch 4b.2: the MyRadl bike (2026-12-15, draft)

What works (design in `docs/plans/4b.md` section 4 and the dossier `docs/plans/4b-myradl.md`, look and cost in
`docs/VISUALS.md` section 14, what was built differently in `docs/plans/4b.md` section 4.12):

- **One bike, the MyRadl Classic.** It stands on its kickstand 4.5 m from the spawn, in view at the start. E near it
  (2.5 m, facing it within 80°) gets on: the walker steps to the side of the bike it stands on and through the low
  frame, far foot first, hands to the grips. E while riding brakes below 1.5 m/s and gets off to the left (right or behind when the left is
  blocked); the bike goes back onto its stand, leaning 8°. E anywhere else calls it: it dissolves where it was and appears
  at the player's right in 0.4 s. A teleport from the map and unstuck take the bike along while riding. Q rings the bell
  (the left thumb flicks; `bike.on('bell')` is the hook for the sound in 4b.3).
- **Riding** (`src/player/bike.js`, `BikeBody`): fixed steps of 1/120 s, power against rolling resistance by ground cover
  (`src/world/surface.js`), 5.5 m/s cruising and 7 m/s sprinting on asphalt, 3.9 m/s on lawn; three capsules against walls,
  each wheel on its own ground, kerbs up to 0.17 m, stairs, water, roofs, low ceilings and steep banks stop it; a crash
  (more than 2.5 m/s lost at once) shakes the camera. Space hops 0.19 m.
- **The model** (`src/world/bike.js`): built in code from the dossier's side-view points, one skinned mesh with seven
  bones (steering, both wheels, cranks, pedals), one draw call; 6,278 triangles near, 471 beyond 38 m. Spokes give way to
  a faint disc above 3 m/s; the kickstand folds while riding. No wordmark, logo or QR code (the dossier's option A);
  an empty lettering decal can be swapped in later (`bikeDecals(texture)`).
- **The rider** (`avatar.ride`): hips on the saddle, back bent 12° (20° sprinting), feet on the pedals with the toes
  dipping through the stroke, hands on the grips with the fingers closed (a new two-bone `#arm`), out of the saddle when
  sprinting below 4.2 m/s with the bike rocking under the rider, leaning with the bike. No footstep events while riding.
- **Camera**: 4.6 m behind and 0.3 m higher, FOV 66 to 78 with speed, faster recentring, looks into turns, a shake on a
  crash; the shadow cascades are refitted for 78° on getting on and for 68° on getting off.
- **Stations** (`src/world/stations.js`): the five campus stations of the GBFS feed (CC0) with their real areas, marked
  in white, 2-5 parked bikes each, solid for the walker and the bike, the grey mobility-point stele at the U-Bahn; the map's
  station symbols moved onto the feed's points and Campus Nord added.
- **Tyre tracks** (`src/world/tracks.js`): front and rear wheel separately, on lawn, meadow, pitch, field, wood and scrub
  (gone in 2 minutes) and on gravel and dirt (10 minutes); none on paving or asphalt.
- **Map**: the minimap widens to 260 m while riding; the parked bike is a blue bike symbol on the minimap (on its rim when
  farther away), hidden while riding it or standing beside it.
- **Keys**: E and Q in the hint line, the full map's key line and the README.
- **Debug**: `sim.bike(place | [x, z], { yaw })`, `sim.mount()`, `sim.ride(seconds, { push, steer, run }, { hop })`,
  `sim.interact()`, `sim.bell()`, `sim.freeze(on)`, `sim.bikeView(dist, yaw, h, pitch, fov)`.

Fixed on the way: the first frame's time could come before the loop's start and give a negative step (`src/main.js`).

Checks:

- `npm run check:ride`: flat ground as planned (0 to 5 m/s in 3.88 s, braking from 5.5 m/s in 4.2 m, radius 6.7 m at full
  lock and 5.5 m/s, lean at most 25°); approach: 720 rides at the 15 hand-made models, sprinting with hops, none ends
  inside anything and every bike can ride away (5 only after turning it); stairs: 73 rides at 7 stair pits, 68 stop before
  them, the rest pass beside; water: 179 rides at 181 banks, 165 stop at the bank; random: 300 rides of 20 s (11.9 km);
  getting off at 998 spots (963 to the left), every walker free to walk away; calling the bike at 1000 spots, all fit;
  the same ride ends at the same point at 30, 60 and 144 fps. No problems. Also run with seeds 2, 3 and 4 (random and
  approach): no problems.
- `npm run check:walk`: no problems. `npm run check:map`: no problems.

Screenshots: `docs/shots/b4b2-01` to `b4b2-08` (1600x1000, the app in a headless browser, WebGL 2 in software): the bike
beside the spawn, getting on (side camera), riding the forecourt, a lean on Boltzmannstraße, tracks on the MI lawn with the
bike parked, the minimap while riding, the Campus West station, and the bike side-on with the dossier's 19 points projected
onto it (they fall on the hubs, bottom bracket, saddle, bars, basket, lamp and mudguards).

**Frame time: not measured on a GPU.** CPU, measured: the bike's physics 57-70 µs a frame (2 steps; Node, the ride check);
in the headless page a whole update is 480 µs riding against 258 µs walking, of which the rider's pose is 187 µs; the
bike's and the stations' level-of-detail switch under 2 µs. Draw calls added: the bike 1, the tracks 1, each station in
view 1, plus the bike's and the stations' shadow passes. Measure on a laptop: riding against walking with `?quality=fixed`,
in turns, against `batch-4b` on port 5392; TRAA smearing of the spokes' disc and the rider at 7 m/s.

Unsure, for the maintainer to look at: the near model has 6,278 triangles (the dossier planned about 4,400); the bars are 3 cm
higher than measured so the short-armed student reaches them; the U-Bahnhof station's area runs through a pillar of the U6
canopy as modelled (the feed's area is kept as it is); the parked bikes at Campus West stand on lawn because the ground
there is drawn as lawn; tracks on long grass are partly hidden by the blades (no trample, as decided); the walker can walk
through the player's own parked bike (it has no collision, so it can never trap the walker).
