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
  and the map painter. A web-swinging prototype (`?swing`) waits on its own branch for the owner to try it.
- **Checks:** `npm run check:walk` (every pit and route, 48 approaches at each model, 400 random runs) and `random --campus
  --runs 300 --seed 2`: no problems. Each model was also checked on its own (`--model <id>`, 120-300 random runs).

Screenshots: `docs/shots/b5b-01` to `b5b-11` (1600x1000, pixel ratio 1), from the WebGL 2 fallback in a headless browser
(software rendering), so shadows, grass and glass may look slightly different from WebGPU.

**Frame time: not measured.** This batch ran in a cloud container without a GPU. Measure it on the Mac against batch 5a
(`637f22b`), alternating, at the reference views and at the Mensa, Galileo and Chemistry. The new costs: about 70,000 more
model triangles, the furniture's two levels of detail (fewer triangles, a little CPU when the camera moves), the ground's
anti-tiling and the sky in glass.

## Batch 4b.1: the map (2026-12-14)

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
- `npm run check:walk`: no problems; `node tools/check/walk.mjs random --campus --runs 200 --seed 4`: no problems (after the
  full bake with the Atom-Ei fix).

Screenshots: `docs/shots/b4b1-01` to `b4b1-08` (1600x1000, the app in a headless browser, WebGL 2 in software), and
`b4b1-09`, the printed map at 1 px/m from `npm run check:map`.

**Frame time: not measured on a GPU.** The minimap's redraw, measured in the headless page with `sim.minimap(300)`: 0.2 ms
median, 0.4-0.5 ms at the 95th percentile, once 15-32 ms for the first (text widths and fine tiles); 60 redraws in 8 s of
running. Painting the base while loading: 350-380 ms. Measure on the Mac: frame times while walking with the minimap on and
off, the full map while dragging at pixel ratio 2, and loading time.

Unsure, for the owner to look at: the MI door spot is on the north porch (from OSM); IPP, MPQ and ESO have site zones and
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
  (the left thumb flicks, and the bell sounds since the merge with 4b.3).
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
view 1, plus the bike's and the stations' shadow passes. Measure on the Mac: riding against walking with `?quality=fixed`,
in turns, against `batch-4b` on port 5392; TRAA smearing of the spokes' disc and the rider at 7 m/s.

Unsure, for the owner to look at: the near model has 6,278 triangles (the dossier planned about 4,400); the bars are 3 cm
higher than measured so the short-armed student reaches them; the U-Bahnhof station's area runs through a pillar of the U6
canopy as modelled (the feed's area is kept as it is); the parked bikes at Campus West stand on lawn because the ground
there is drawn as lawn; tracks on long grass are partly hidden by the blades (no trample, as decided); the walker can walk
through the player's own parked bike (it has no collision, so it can never trap the walker).

## Batch 4b.3: sound (2026-12-15, draft)

> **Nobody has listened to any of these sounds yet.** They were chosen and set up by measurement only (loudness,
> spectrograms, an automatic speech check). **Before this goes to `main`, the owner listens on `?sounds`**
> (http://localhost:5391/?sounds: every sound with a play button, its loudness, licence and author, plus mixed scenes) and
> to `.snaps/b4b3-walk.wav` (`node tools/check/listen.mjs`). Worth hearing first:
>
> 1. the U-Bahn scenes and `ubahn.arrive`, `ubahn.depart`, `ubahn.platform` (a Munich platform standing in for
>    Garching-Forschungszentrum: does it sound like a station heard up a stair pit? hiss on the platform bed?);
> 2. the Mensa scenes, `mensa.bed.0` (the most talker-like of the canteen beds: any words?) and `mensa.bed.1`;
> 3. `amb.water` (raised by 19.7 dB: hiss?), `amb.birds` and the bird phrases;
> 4. the walk and run scenes: `step.hard` (the most common step on campus), `step.grass`, `step.gravel`;
> 5. `bike.bell`, then the bike ride, the wind and the tyres, which are made in code and are first drafts.

What works (design in `docs/plans/4b.md` section 5; what was built, from where and why in `docs/plans/4b-sounds.md`):

- **Sounds** (`npm run sounds`, `tools/sounds.mjs`): 68 recordings from 19 sources, CC0, public domain (Public Domain Mark
  on radio aporee ::: maps, PD-self on Commons) or CC BY 3.0 (the congusbongus footsteps), 1.94 MB of mono MP3 in
  `assets/sounds/`. Downloads are cached in `data/raw/sounds/`; a long WAV is fetched by HTTP Range for only the seconds a
  recipe needs; Kenney zips through their signed download link; Commons spaced and retried. Every sound is cut, filtered,
  set to a loudness (BS.1770-4, checked against ffmpeg), limited to -1.5 dBTP, encoded, decoded again and measured again
  until within 0.25 LU; loops are crossfaded and padded so that they are seamless whatever delay a decoder adds.
  `CREDITS.md` gets a "Sounds" table written by the tool, with courtesy credits for the public-domain items; the in-app
  credits show it.
- **Engine** (`src/audio/engine.js`): one AudioContext resumed on the first click or key (one on the loading screen counts), buses (steps, bike, UI under
  the effects volume; ambience), a limiter, a 0.6 s generated reverb under roofs and in stair pits, equal-power panners
  for direction, at most 24 voices, the steps, bike and UI sounds loaded at start (0.1 MB), the beds after the first
  gesture, ambience ducked while the full map is open, suspended while the tab is hidden.
- **Footsteps**: the avatar's step event now carries the foot's position; the set follows the ground class under it
  (hard, grass, gravel, soft on tartan, metal on rails; anything built above the terrain is hard), never the same sample
  twice, quieter walking than running; landings play both feet, and a thud from 2.5 m/s.
- **Ambience** (`src/audio/director.js`, pure, tested in Node): wind from the grass's own gust and the openness of the
  ground; leaves by the trees; birds by the trees and the hour (a dawn chorus, nothing at night) with phrases from crowns
  15-60 m away; traffic from the loudest nearby road; water within 25 m; **the U6**: a train every 10 minutes in the day
  (arrival 30 s into each slot, departure at 300 s, none 0:50-4:30), heard only within 40 m of an exit's stair pit, faint
  and low-passed at the top, louder and brighter down the stairs, joined mid-way when the player comes near; the platform
  bed and the escalators; **the Mensa**: busiest 11:30-13:30 on weekdays, a café level in the morning and afternoon,
  silent at night and at weekends, with cutlery and dishes near it. The clock is the app's `?d=` and `?t=` (default
  Thursday 15 October, 11:00), running in real time.
- **UI sounds** (Kenney, CC0, quiet): panels opening and closing, buttons and check boxes in them, teleports.
- **The bike's sounds** (`src/audio/bike.js`), wired to the bike when 4b.2 and 4b.3 were merged (`hookBike` in
  `src/audio/index.js`: the bike's state each frame, its bell, crash and landing events, the kickstand on getting on and
  off; checked in the headless page: tyre, swish and air beds while riding, the bell rings once): tyres by cover (slab joints, setts at the stone
  rate, gravel grains, grass), freewheel clicks while coasting at the pawl rate, scheduled to the sample, the chain, wind
  in the ears, a brake squeal, bumps with a mudguard rattle, the bell (at most every 0.4 s), the kickstand, a crash. The
  interface for 4b.2 is in the file's header: `app.audio.bike.update({ riding, speed, pedalling, crank, cover, braking,
  airborne })` each frame, and `bump(v)`, `crash()`, `bell()`, `kickstand()`.
- **Settings**: Mute and three volume sliders (all, effects, ambience) in the full map's footer, kept in `tgs-settings`;
  M, N and Esc still work while a slider has the focus, and the focus is let go so that the player's keys work after.
- **Debug**: `sim.sound(name)`, `sim.voices()` (voices, beds and gains, the surroundings, the clock, the cost),
  `sim.fakeRide(seconds)` (a scripted ride through the bike's generators; `sim.ride` is the real bike's), `sim.clock('12:15', 4)`, `sim.unlock()`;
  `?sound=0` turns sound off.

Checks:

- `npm run check:sounds`: no problems. Assets: 68 sounds from 19 sources, 1.94 MB, loudness at most 0.25 LU off target,
  true peak at most -1.6 dBTP, loop seams at most -4.8 dB (a seam's jump against the sample steps around it; 0 would be
  a click), every source in `CREDITS.md`. The director on the campus with the browser's Body and Avatar: 1.10 steps per
  metre walking (2 / 1.816 m = 1.10), 0.82 running (2 / 2.39 m = 0.84); from a footway onto a lawn the first grass step
  comes 0.25 m after the border (the body's position), no step on the wrong set; birds 30 phrases in 2 minutes at 7:00
  and 13:00 in a wood, none at 23:00 and 3:00; the U-Bahn on a 10 m grid over the campus heard at 173 points, none more
  than 40 m from a stair pit; on the landing of each exit the train is 9 times louder than at the top and low-passed at
  6 kHz instead of 620 Hz; the timetable arrives at 30 s and 630 s, departs at 300 s and 900 s from 11:00, no train at
  2:00; the Mensa's murmur 0.54 in its courtyard at 12:15 on a Thursday, 0.06 20 m north, nothing 60 m away, at 23:00 or
  on Saturday; wind 0.16 calm and 0.78 in a gust on open ground, 0.39 in a gust between buildings; the bike's tyre
  smooth on asphalt, joints on paving, a 46 Hz rattle on setts, grass and gravel, 49.3 freewheel clicks per second at
  6 m/s (expected 49.1), none while pedalling, one squeal at the hard stop, the bell twice for three rings within
  0.7 s. The engine on a fake AudioContext: all 68 files decode, one-shots skip 8-48 ms of codec delay, the scripted walk
  plays with at most 10 voices, a burst of 300 steps is cut to 24 voices without stopping a bed, and a train asked for
  after its end takes no voice (it took one per frame before this check).
- `node tools/check/listen.mjs`: the 30 s walk (a footway onto a lawn north of exit A, the Mensa's courtyard at lunch,
  down the stairs of exit A as a train comes in) rendered by the engine on an OfflineAudioContext in headless Chromium to
  `.snaps/b4b3-walk.wav` in 3-4 s: 51 one-shots, at most 10 voices, no clipped sample, no click suspect (a sample step
  six times the usual ones around it); -29.1 to -29.2, -27.0 to -28.4, -31.8 and -28.7 to -28.8 LUFS for the four parts
  over three runs (the beds start at a random point of their loop).
- `npm run check:walk`: no problems (every stair pit, 720 approach walks, 400 random runs). `npm run check:map`: no problems.
- In the headless app (Chromium with software WebGL, `?webgl`): the campus loads with no page error; a key press
  right after loading unlocks the audio, and all 68 sounds are decoded 13 s later. The first run of this check found a
  bug: a click or key that came before `sounds.json` had arrived was lost, and the beds waited for the next one; the
  gesture is now listened for from the start. The footer's slider and Mute are kept in `tgs-settings`; M and Esc on a
  focused slider close the map and let the focus go, and W moves the player after that; the credits show the Sounds
  table without the tool's markers. `sim.ride(10)` at 640x400 (0.8 frames per second in software) started 21
  one-shots and the beds `bikeTyre` and `bikeAir`; at 1600x1000 the software renderer drew no frame in 8 s, so nothing
  was heard there.

Sizes: steps 65 kB, thuds 14 kB, the bike's recordings 16 kB, UI 10 kB, birds 240 kB, traffic and water 334 kB, the U-Bahn
786 kB, the Mensa 476 kB. The sounds made in code are rendered once after loading: the impulse response and the short clicks at once (about
12 ms in Node), the five noise loops (26 s in all) one per idle moment, 6-37 ms each in Node.

**Cost on the main thread**: 0.022-0.040 ms per frame on average, 0.4-1.6 ms at most (a frame that asks the probe),
from `sim.voices().cost` in the headless page over 600 frames in each of four places: exit A at 11:00, the Mensa's
courtyard at lunch, down the stairs of exit A as a train comes in, a wood at dawn while running. `sim.drive` stepped the
app there without rendering, and the whole of `app.update` took 0.16-0.20 ms per frame. In `sim.drive` the audio clock
stands still, so ten seconds of one-shots pile up and the voices reach 24; that says nothing about real play (at most 10
in the walk rendered by `listen.mjs`). Not measured on a GPU machine; the audio thread's load was not measured.

Screenshots: `docs/shots/b4b3-01-sound-settings.jpg` (the map's footer with the sound settings) and
`docs/shots/b4b3-02-credits-sounds.jpg` (the sounds in the in-app credits); the `?sounds` page in
`docs/shots/b4b3-03-audition.jpg`. The 3D view did not change in this batch.

Unsure, for the owner: everything audible (above); whether a canteen in Schwäbisch Gmünd and a US dining hall pass for the
Garching Mensa; the U-Bahn timetable at the terminus (arrival and departure times are a stand-in); the class `path` is
asphalt footways in the bake, so it plays hard steps, not the fine gravel of `docs/plans/4b.md` 2.1 (the bike's table
should agree); the woods play the grass steps (no usable leaf set); the whole mix is about -29 to -32 LUFS at the
default volumes, which may be quiet on laptop speakers.

## Batch 5c, part 1: the reactor site (2026-12-15)

What works (each building's notes, sources and same-angle checks in `docs/buildings/`):

- **The Atom-Ei** (`atomei`, 17,704 triangles), in place of its seven LoD2 parts: the egg as a half ellipsoid, 30 m high
  and 30 m across, fitted row by row to the laser profile, with its standing-seam aluminium skin, the panel rows, the
  repair patches of 2009 (only a shade lighter than the skin) and the resealed top cover; the flat ring building with its
  brick, ribbon windows and coping; the wedges; the glazed lean-to canopy ring on its posts; the north entrance porch.
  Five photos matched at their own poses (from the west, north-north-east, north, north-west and above).
- **FRM II and the Heinz Maier-Leibnitz Zentrum** (`frm2`, 3,487 triangles): the reactor building, square below and
  octagonal above with its barrel roof and lunette, the navy bands, the guide halls, the access building, the white stack
  with red bands and the east link to the Atom-Ei.
- **The FRM II gate building** (`frm2gate`, 222 triangles) and **the reactor site's fence** (`reactorfence`, 19,868
  triangles: bars, posts, Y arms and barbed wire, after two photos of the north side). The site is closed, as in reality.
- **Teleport spots outside the fence**: the map's door spots for the Atom-Ei and FRM II were inside the fence (a teleport
  there trapped the player); `data/places.json` now puts them at public spots, south of the egg and north of FRM II.

In place of 55 LoD2 buildings in all now (14 more); all hand-made models together 134,524 triangles.

Checks (after the full bake): `check:walk -- --model <id> --runs 300` for each of the four models, no problems;
`npm run check:walk`, `npm run check:map`, `npm run check:sounds` and `random --campus --runs 200 --seed 5`: no problems.

Screenshots: `docs/shots/b5c-01` to `b5c-05` (1600x1000, WebGL 2 in software): the egg over the fence from the new teleport
spot, from the road to the north entrance, FRM II from its teleport spot, the site from the air, and egg and FRM II from the
west.

**Frame time: not measured on a GPU.** The models add 41,000 triangles in one draw (the kit's), half of them fence bars.

Unsure: no ground photo exists of the gate building, FRM II's east and south faces or the Atom-Ei's south wedge (plain and
consistent, not invented); the Atom-Ei's canopy is opaque and the fence draws every bar until there is a cut-out surface
(`docs/buildings/next-steps.md`, "Batch 5c").

## Batch 5c, part 2: the ESO site, the LRZ and the IAS (2026-12-15)

What works (each building's notes, sources and same-angle checks in `docs/buildings/`):

- **The ESO Supernova** (`esosupernova`, 15,812 triangles): the two cores in spiralling bands of champagne-bronze
  aluminium that lap like shingles and twist against each other, the glazed waists, the entrance canopy with its lettering,
  the glass star dome, the planetarium's roof storey, the timber deck and the green roofs.
- **The ESO headquarters** (`esohq`, 10,679 triangles, and `esohq-2013`, 3,916): the 1980 building with its ribbed grey and
  white wings, the round block with its rings, drum and glass pyramid, the ramp; the 2013 office building with its fins and
  hanging floors, the round technical building, the conference drum and the bridge. One LoD2 part of 2013 no longer stands
  (lawn in the 2025 aerial photo) and is left out. The ESO grounds are not fenced yet (open to the player).
- **The LRZ** (`lrz`, 8,252 triangles, seven LoD2 parts): the twin computer cube under its mesh veil with the muted salmon
  digits, the institute buildings with their window bands and coloured panels, the lecture wing and the links, all turned
  8 degrees with the street. The veil is opaque (no cut-out surface yet) and reads right from about 20 m.
- **The IAS** (`ias`, 4,544 triangles): the expanded-metal box on its glazed ground floor and plinth, the loggia, the roof
  storey under its pergola, the broad steps and the colonnade.

In place of 67 LoD2 buildings in all now; all hand-made models together 177,727 triangles in one draw.

Checks (after the full bake): `check:walk -- --model <id> --runs 300` for each model, no problems; `npm run check:walk`,
`npm run check:map`, `npm run check:ride` (1,008 rides at 23 models) and `random --campus --runs 200 --seed 6`: no
problems.

Screenshots: `docs/shots/b5c-06` to `b5c-10`: the Supernova's entrance, the Supernova and the ESO headquarters from the
air, the LRZ from the air, the IAS from the south.

**Frame time: not measured on a GPU.** The new models add about 43,000 triangles to the kit's one draw.

Unsure: the IAS's north, east and west windows repeat the south (no photo); the LRZ's mesh squares are shaded at random
(no record of the real pattern); the ESO headquarters' storey heights are assumed (3.1 m). Shared needs in
`docs/buildings/next-steps.md`, "Batch 5c".

## Batch 5c, part 3: the Max Planck institutes (2026-12-15)

What works (notes, sources and same-angle checks in `docs/buildings/ipp.md` for the MPP, `mpa-mpe.md`, `mpq.md`):

- **The MPI for Physics** (`mpp`, 9,320 triangles, two LoD2 parts): the new building's ring round its court, dark bronze
  ribbed sheet in horizontal bands, window ribbons in bronze frames, the dark entrance box over the café with its perforated
  shutters, glass ground floors and the solar panels on the roof.
- **The MPA and the MPE** (`mpampe`, 10,233 triangles, thirteen LoD2 parts): the MPA's star with its round court, grey
  south finger, east block and stair towers, the ramp-bridge to the entrance between red walls, the extension AE with its
  dome, X2C; the MPE's X2 with its two north-light lanterns, flue and glazed west entrance, X2B, X2L, X5 West and Ost with
  the glass link and the pergola. The court's footprint is split so it keeps its lawn and trees.
- **The MPQ** (`mpq`, 6,102 triangles, two LoD2 parts): the double comb in silver panels with its lanterns, the central
  hall with the arrow-shaped plant deck and its blue tank, the glass slope round it, the pointed prow (from the laser
  survey; LoD2 has a flat front), the glazed entrance hall with its green roof fields and the yellow awning. Its west
  halls, store and sheds stay LoD2 for wave 5d.

In place of 86 LoD2 buildings in all now; all hand-made models together 203,382 triangles in one draw. The surface list
has 183 entries.

Checks (after the full bake): the agent ran `check:walk -- --model <id> --runs 300` for each model, no problems; after
the merge `npm run check:walk`, `npm run check:map`, `npm run check:ride` and `random --campus --runs 200 --seed 7`: no
problems.

Screenshots: `docs/shots/b5c-11` to `b5c-15`: the MPP from the air and its entrance from the west, the MPA from the
south-west, the MPQ's entrance and the MPQ from the east.

**Frame time: not measured on a GPU.** The three models add about 25,700 triangles to the kit's one draw.

Unsure: every MPQ photo was taken from the east or north-east, so its other faces and both courts copy the east faces;
the window and blind detail; the MPA court's crescent (paving or a glass walk) and the east shaft's shape. The minimap
still names the MPA "ESO Headquarters" (place zones, `docs/buildings/next-steps.md`).

## Batch 5d, part 1: Lichtenbergstraße and Ernst-Otto-Fischer-Straße (2026-12-15)

Wave 5d models every remaining campus building by hand, in parts ordered by what the player sees from the U6 exits. Part 1
is the row south and west of the spawn, ten buildings by four agents working in parallel, each checked against photos from
the same angle and sent back once after review (notes, sources and camera poses in each `docs/buildings/<id>.md`):

- **The Centre for Building Materials** (`cbm`, 5,142 triangles; the former Mensa of 1974 on its deck): the concrete frame
  with timber soffits, the stepped roof storey with its glazed north slope, the deck of grey 20 x 10 cm concrete blocks with
  its planters and railings, the loading canopy and the blue canopy. **The NDB building** next door (`ndb`, 4,628; new,
  ALHO modules): white panels, windows with blue side panels, the blue entrance block.
- **The Center for Organoid Systems** (`cos`, 2,812; 2026): larch boards, pale on the upper storeys and warmer on the ground
  floor, dark bands, the silver plant storey. **The ZEI** (`zei`, 1,906): ultramarine cladding, window bands, the glazed
  ground floor, the louvred roof canopy, stele and flags. **The Jürgen Manchot building** (`manchot`, 2,904): the weathered
  larch skin whose top edge waves six times a face, crests 0.4 m out at the corners (laser and two solved photos agree).
- **The Catalysis Research Center** (`crc`, 6,446) with its bridge to Chemistry: the dark bronze block with the glazed
  notch and foyer, ribs, louvres and the coloured rubber floors of the court. **The CPA** (`cpa`, 4,342): the box in cobalt
  panels with pale ones in clusters, glossy, and its shed. **The Bavarian NMR Center** (`nmr`, 1,155) with the red-clad
  hall, the recycling yard's sheds and tanks (`nmryard`, 554) and the yard canopy (`nmrcanopy`, 488).
- **The Entrepreneurship Center** (`entrepreneurship`, 5,412): the dark ribbed cladding with level ribs, window bays with
  blinds, the lane between the halves with the bridge and the portal. **The Ingeborg Ortner Children's House**
  (`kinderhaus`, 4,131): board-marked concrete end walls, the larch fins and glazing, the sedum roof with its domes, the
  wall of coloured toy bricks along the street, the fenced garden (closed to the player), shed and swing.

Shared changes made while merging:

- A ground class `greypaver` (grey concrete blocks, the common campus paving), used round the CBM's deck.
- `m.noWalls` on models: OSM wall lines lying wholly inside a model's polygon are dropped, because the model draws that
  wall itself (the Kinderhaus's toy-brick wall was hidden behind a grey OSM wall).
- The map names the nearest place: zones overlap between neighbours, and the old rule (tier, then size) named the Mensa at
  the CRC's entrance and the ESO site round the MPA. Zones now follow the model outlines; a model with two places names
  both; at every door spot the place card names its place (`check:map` tests it).

In place of 113 LoD2 buildings in all now; all hand-made models together 243,302 triangles in one draw, 249 surfaces.

Checks after the full bake: `npm run check:walk`, `check:map`, `check:ride`, `check:sounds` and `random --campus --runs
200 --seed 8`: no problems. Each agent also ran `check:walk -- --model <id> --runs 300` per model: no problems.

Screenshots: `docs/shots/b5d-01` to `b5d-10`.

**Frame time: not measured on a GPU.** Part 1 adds about 40,000 triangles to the kit's one draw.

Seen in the screenshots, not fixed: the stream west of the ZEI is an OSM water polygon over the whole ditch; its water
follows the sloped banks and reads as a white, lumpy strip (the same as the LRZ's swales). Unsure, per building: faces no
photo shows (north and west of most), the NDB's finished facades (only a scaffolded photo), the CPA's artwork bands, the
NMR's hall doors.


## Batch 5d, part 2: the east research row (2026-12-15)

Part 2 is the row along Am Coulombwall east of the Physics Department, twelve buildings by four agents working in
parallel, each checked against photos from the same angle where photos exist (notes, sources and camera poses in each
`docs/buildings/<id>.md`):

- **LMU Physics** (`lmu-physik`, 6,867 triangles): the four storeys of projecting concrete slabs on all sides with the
  steel post pairs, rails and window bands between them, the recessed ground floor on columns, the signed corner, the
  workshop wing and its terrace. Greyed after review to match the photos' concrete.
- **CALA and LEX** (`cala`, 1,669; `lex`, 1,236; the LMU's laser laboratories): the long grey rendered front with the
  façade graphic of white letter pieces (triangles, bars and half rounds, some cut by the coping), three glazed entrances
  under thin dark canopies, steles, grilles, the meadow roof running into the mound behind, the concrete wedge wall with
  its railing at the east end, the west yard with the cooling plant's pit and the tall tank.
- **The Walter Schottky Institute** (`wsi`, 6,144 with its annexes): the blue-black spandrel panels and white-framed
  window rows matched to a 2008 dusk photo, the glazed roof slopes, the spiral stair, the white container block, the
  transformer house and the tank yard. **The ZNN** (`znn`, 1,348): the silver-white screen of metal bands with dark strips
  behind its blades, the window ribbons, the glazed corner and the dark bronze top storey.
- **The Center for Quantum Engineering** (`zqe`, 2,398): grooved dark panels, window bands, the court, the bicycle
  shelter. DGM1 still holds its construction pit, so `zqepit` (3,901) lays the finished ground over it.
- **The Maier-Leibnitz Laboratory** (`mll`, 1,174): exposed-aggregate panels, the roller door, the entrance canopy on
  rods, the black window band of the ground floor, the yard's long tanks, cabin and containers, the east annex and the
  red-gabled UCN hut. **The Urban Water Systems Engineering building** (`sww`, 586; the unnamed LoD2 building south of the
  MLL, NavigaTUM 5111): no photo found, so its faces are guesses from the laser and the aerial photo.
- **The P1 car park** (`p1`, 3,632; no photo found, from the laser, the aerial photo and NavigaTUM): seven deck levels on
  a column grid with ribbed parapets, the stair towers, the barriers and pay column at the way in, the recooler row and
  the yard. Its neighbours: the supply station (`physicsyard`, 676), the Physics container (`physicsyardcontainer`, 1,322)
  and the two bicycle shelters with their stands (`physicsyardbikes`, 932).

Shared changes made while merging:

- `m.level` on models: `{ poly, y, margin }` sets the terrain to y inside the polygon, blending back to the laser's over
  `margin` metres. The 2 m grid had smeared the mound behind CALA and LEX into the street, up to 1.5 m at the LEX
  entrance and 3 m over the steps and door at the east wedge; both fronts are now level with the street.
- `freeSpot` keeps 40 cm of room above the head: at the ESO Supernova the ground rises under the lower plates, and the
  random walk check found a spot (from the unstuck button, the map teleport or getting off the bike) with room to stand
  and none to walk away.
- A ribbed sheet for the MLL's blue site container.

In place of 135 LoD2 buildings in all now; all hand-made models together 275,187 triangles in one draw, 297 surfaces.

Checks after the full bake: `npm run check:walk`, `check:map`, `check:ride`, `check:sounds` and `random --campus --runs
200 --seed 10`: no problems. Each agent also ran `check:walk -- --model <id> --runs 300` per model: no problems. The ride
check caught two things before the merge, both fixed by the agents: bikes dropping into the ZQE pit past the patch's
edge, and a crease on CALA's roof edge.

Screenshots: `docs/shots/b5d-11` to `b5d-18`.

**Frame time: not measured on a GPU.** Part 2 adds about 32,000 triangles to the kit's one draw.

Unsure, per building: every face of the P1 car park, its neighbours and the Urban Water Systems building (no photos);
the north and east faces of LMU Physics, the ZNN's west and south sides (only an architect's rendering), the MLL's
north, east and south faces, the ZQE's north, east and west faces. Railings, mesh and louvres are solid faces until the
kit has a see-through surface.

## Prototype 7 • Autumn at MW

The owner called out four problems after batch 6. Surfaces felt plastic, the campus empty, the light artificial
and the character out of place. The approved experiment covers a single approach to Maschinenwesen. The main
entry point stays at the usual spawn. Open `?look=autumn` for the prototype. The separate HTML export selects
it by default.

- The low sun crosses the curved wall and the floor. Baked occlusion, warm colour near the ground, cool shade,
  a new grade and variation in the paving accompany it. An explicit date or time restores the astronomical sun.
- The near court draws the MW glass separately, leaving the collision model intact. View direction and the local
  pane normal sample an illustrated panorama. The lower panes show a shallow room with desks, stools, pendants
  and a painted rear wall. The two images add 892,820 bytes. Signs, posters and interior furnishings are provisional.
- The same student rig carries new clothes, hair and a moving daypack. The camera looks past the player's
  shoulder. Eight students gesture in place and four follow short loops. Eight parked bikes, six planters,
  branches, crowns and leaf drifts fill the court. Bike and planter collisions use the existing world grid.
- **T** starts a guided walk, about 39 m in 30 seconds of simulation time. It resets the player to the approach
  and drives the ordinary character controller. Manual movement, a click in the view or opening the map stops it.
  The courtyard switches off 110 m away and the original MW windows return.
- Two visual passes covered the initial staging and a correction to the camera, sight lines, planting, signage
  and window depth. The actual views below come from the player camera in Chromium using software WebGL 2,
  at 1360 × 850, with temporal antialiasing and the interface hidden.

| View | In the simulator |
|---|---|
| [Courtyard](shots/b7-01-mw-autumn.jpg) | Initial view |
| [Beside the bikes](shots/b7-02-mw-walk.jpg) | 20.7 seconds into the walk |
| [At the entrance](shots/b7-03-mw-doors.jpg) | 27.2 seconds into the walk |

The geometry and routes are for visual review. The students can overlap or disappear near the camera,
the panorama does not mirror moving people, and the room beyond the doors cannot be entered. Check walking
motion and leaf shimmer on the target Mac before extending the scene. The cloud renderer provides no useful
hardware frame times. The 30 fps target and native WebGPU path still need a device check.

**Checks.** All five project checks passed (`walk`, `ride`, `map`, `sounds`, `slide`), along with 200 random
campus walks using seed 10. The single-file check in `tools/check/autumn.mjs --standalone` served the HTML to
Chromium with every other request blocked. Start, cast, interruption by movement or map, the return to MW and
the credits passed. The approach ended at (203.92, −274.71) at 30, 60 and 144 fixed updates per second.
These are simulated steps, independent of rendering speed. The export can be rebuilt with
`node tools/standalone/autumn.mjs`. Its 47.2 MB includes the whole campus and base64 overhead.

## Batch 7 • Autumn at MW

The owner selected the autumn prototype for the MW approach. The optional route, the single-file build and the
guided walk use the same scene. The campus data, collision engine, ordinary start and earlier looks remain available.

### 7A • Light, materials and glass

- A Blender script builds a BVH from 12,023 triangles of packed MW geometry and a ground plane. It samples 96
  directions at each of 17,472 locations. RGB stores one diffuse bounce from approximate surface colours and the
  fourth channel stores sky visibility. The 34 kB compressed volume fades out at the edge of the court. The
  shader samples two adjacent slices on WebGPU and WebGL 2. Compare with `&gi=0`. Changing the date or time
  disables this fixed-sun volume. The display has no runtime dependency on Blender.
- Paving and building shaders vary their colour and roughness with surface detail, streaks and wear. The study
  area has new lamps, laptops, books and cups. The flat glass doors project simplified silhouettes from the
  characters' current poses. The reflected landscape and the back of the lounge still use the prototype paintings.
  The low preset skips moving reflections. The entrance stays closed.
- Press **P** to see frame time over the last 120 displayed frames. The line marks 33.3 ms. The panel includes
  mean fps, p95 frame time, drawing buffer size, renderer counters and quality settings. Changing quality reloads
  the page. These are display intervals and frame totals. GPU timings, memory and per-pass budgets need a device check.

### 7B • People and motion

- Three new clothing cuts use the existing CC0 rig. New details include cuffs, hems, headphones, hair, glasses
  and a mountain patch on the player's daypack. The eight stationary students and four walkers vary in size,
  colour and accessories. Walkers sidestep the player. A fade clears the camera's line of sight when it crosses
  another student. Short walking paths can still overlap.
- The spine and arms react to acceleration and pace. A planted ankle has a horizontal target through mid-stance
  and releases it before toe-off. A damped spring moves the bag. The camera has a small gait offset, disabled
  by `prefers-reduced-motion` or `&sway=0`. Soft contact marks sit below the shoes.

### 7C • Trees and wind

- The trees have branching crowns with maple leaf cutouts. The planters have hornbeam foliage and ornamental
  grasses. The first run draws the cutout textures from paths. Taller grass breaks up the lawn edges.
- Clouds, grass, trees and leaves share wind settings. The high preset adds 230 simulated leaves near MW.
  They tumble, rest at terrain height and can lift when the player passes. The preset changes leaf density
  independently of branch placement. The rest of the campus still needs detailed planting and local references.

### Review

| Player camera | Prototype | Batch 7 |
|---|---|---|
| Courtyard | [Initial](shots/b7-01-mw-autumn.jpg) | [Courtyard](shots/b7-04-courtyard.jpg) |
| 20.7 s | [Bikes](shots/b7-02-mw-walk.jpg) | [Approach](shots/b7-05-approach.jpg) |
| 27.2 s | [Doors](shots/b7-03-mw-doors.jpg) | [Canopy](shots/b7-06-canopy.jpg) |

The batch 7 captures use Chromium software WebGL 2 at 1120 × 700 with SMAA and a fixed pixel ratio of one.
The earlier images used 1360 × 850 and temporal antialiasing. Compare the artwork and staging with those differences
in mind. The default high preset uses temporal antialiasing. Check fine leaf edges and motion on the target Mac.

Implementation references included the Three.js examples for
[light probes](https://github.com/mrdoob/three.js/blob/dev/examples/webgpu_lightprobes_sponza.html),
[light map baking](https://github.com/mrdoob/three.js/blob/dev/examples/webgpu_lightmap_baking.html) and
[skinning](https://github.com/mrdoob/three.js/blob/dev/examples/webgpu_skinning_instancing_individual.html).
[Bruno Simon's portfolio](https://github.com/brunosimon/folio-2025) and
[pmndrs' racing game](https://github.com/pmndrs/racing-game) informed the review of update order and scene effects.
No assets were imported from these examples.

### Verification

- The Blender bake ran on 4.3.2. The volume size and the difference in sky visibility between the door and
  square passed `node tools/check/season.mjs`. That check also covers rig indices and weights, the three
  garment cuts, headwear clearance, the bag settling after a stop, falling leaves and frame statistics.
- A five-second flat-floor test compares the same stride with and without foot locking. Mean horizontal
  ankle speed during the middle of stance fell from 0.127–0.128 m/s to less than 0.001 m/s at 30, 60 and
  144 fixed updates per second. Slopes, cornering and the toe-off transition are outside this metric.
- Review of the first moving views revealed a beanie covering the eyes, thigh clipping on a coat and walkers
  obscuring the approach. A second pass adjusted the cap, flared the parka hem, staggered the walking loops,
  moved one group and offset the horizontal window bars from the glass.
- The 47.2 MB export embeds 216 files. Chromium blocked direct file navigation in this environment. The
  standalone smoke test instead served the HTML in memory with further network requests blocked. It checked
  the cast, performance panel, leaf count, movement and map interruptions, departure and return, and credits.
  At each of the three step rates the tour ended at (203.92, −274.71). Its sampled positions matched the
  prototype. A separate panel check using synthetic frame intervals verified the quality buttons, reload
  state, displayed statistics and keyboard shortcuts. None of these numbers measures hardware performance.
- For coverage outside the entrance, see [MI](shots/b7-07-mi.jpg) and [the view from U6](shots/b7-08-u6.jpg)
  at 960 × 600 in the same autumn mode. The player, follow camera, palette, hard surface shading, vegetation
  wind and sky travel across the campus. The special glass, local light volume, detailed trees, planting,
  students and simulated leaf fall are staged at MW. The MI square still lacks a local crowd.

The five project checks passed (`check:walk`, `check:ride`, `check:slide`, `check:map`, `check:sounds`).
The walking and riding checks each covered 2,544 approaches to 53 models. The random cases included 400
walks, 300 rides and an additional 200 campus walks with seed 10. The hallway check covered 120 random
walks and 379 railing runs. These pack-based checks are separate from the MW browser tour. The upper glass
still shows a thin broken line from the bike rack angle with SMAA. The native WebGPU path and Mac frame
rates remain unverified.

### Open-source follow-up

No new runtime dependency was added. The following are candidates for later work, pending a separate scope decision.

- P4. Compare [recast-navigation-js](https://github.com/isaac-mason/recast-navigation-js) with
  [navcat](https://github.com/isaac-mason/navcat) on a U6–MW class change. Start both with the same
  obstacles, pedestrian goals and seeds. Keep player physics separate. Include the courtyard's runtime
  planter and rack blockers in the navigation input. Check stalls, overlaps, CPU time and download cost.
- T4. Ran MeshoptSimplifier 1.1 from the installed Three.js r187 against copies of the 53 packed models,
  using local positions in metres, a half-size triangle target and ErrorAbsolute. At 2, 5 and 20 cm the
  294,030 input triangles became 290,808, 285,195 and 275,494. With LockBorder they became 292,221,
  290,303 and 289,261. At 5 cm, 33 models stayed unchanged. Mensa and the research site fence contributed
  7,065 of the 8,835 removed triangles. Check the image on selected distant models before using the results.
  No collision or packed data was replaced. This measured simplification, not compression or rendering time.
- T5. The three arrays loaded by `src/look/texarray.js` cover 13 ground, 10 facade and 4 bark layers.
  The colour, normal and occlusion/roughness JPEG files total 18,760,611 bytes. With full mip chains,
  RGBA8 + RG8 + RG8 requires about 288 MiB, excluding driver overhead. Three 16-byte blocks per 4 × 4
  pixels would take about 108 MiB if supported. Check the actual transcoder target and normal Y sign on
  WebGPU and WebGL 2. Compare a full ground array using [KTX2](https://github.com/KhronosGroup/KTX-Software).
- Test procedural concrete, pavers and aluminium made with [Material Maker](https://github.com/RodZill4/material-maker)
  at MI. For later photo references, use the Apache weights described in
  [MapAnything](https://github.com/facebookresearch/map-anything#code-license) and verify scale independently.
  The [Hunyuan3D 2.0](https://raw.githubusercontent.com/Tencent-Hunyuan/Hunyuan3D-2/HEAD/LICENSE) and
  [2.1](https://raw.githubusercontent.com/Tencent-Hunyuan/Hunyuan3D-2.1/HEAD/LICENSE) community licences
  exclude the EU and restrict output use there under section 5(c). No separate hosted service terms were verified.

## Batch 8 • inside the MI Magistrale (2026-12-16, Munich)

Continues batch-7 at cfb7d88. The owner approved the autumn extension and requested a separate
branch per verified stage. The building notes now link the interior references and distinguish the
survey, room directory and photographic observations from estimates. No reference photos ship.

- Added 29 study tables, benches, laptops, paper, mugs, a counter, glazed shelving, plants,
  pendants, wing numbers, notices, the west suspension and fabric hangings. Reused the two
  measured wing frames, door pitch and level heights. Furniture registers 67 collision boxes.
- Added a blurred skylight response to the tiles, gallery light on brushed steel, a wood grain
  shader and shoe shadows that follow elevated floors. The existing player rig supplies 12
  instanced poses for 38 seated and 13 standing people. These background groups are static.
- `node tools/check/interior.mjs` checked geometry, placements, collisions and visibility.
  It counted 33 instanced batches and 766,978 triangles before culling, excluding printed panels.
  The local group is culled beyond the building. A device frame-time measurement is still needed.
- `node tools/check/slide.mjs routes ride bike edges --furnished` passed. Six round trips from
  three entrances reached both platforms at 18.35 m, 379 railing runs and 12 bike checks passed.
  The unassisted ride to each trough end took 4.86 seconds. `node tools/check/season.mjs` passed
  including the ankle and bag checks at 30, 60 and 144 updates per second.
- Compared against the references in two passes. The first exposed flat white steel and an
  incorrect foot shadow height. The revised player views and bridge overview are in
  `docs/shots/b8-*.jpg` (Chromium, WebGL 2 software renderer, medium, SMAA, 1120 × 700).
  A first attempt to initialise a standing pose also exposed a missing position, now covered
  by the structural test.
- M2 is in. M11 and M12 still lack verified retail layouts and exact slide fittings. The
  remaining campus and performance work stays in the backlog.

## Batch 9 · MI square and outdoor details across campus

- Compared the east square and red entrance with the three references in
  [the MI notes](buildings/mi.md#east-square-in-autumn-batch-9). The polished ellipse reflects
  a 2048 × 512 atlas rendered from the campus itself. Four flags move in the wind.
  Concrete seats, 15 students, fittings and wayfinding leave both approaches clear.
- Filled a seeded subset of bicycle racks using the existing distant bicycle in six finishes.
  The scene keeps collision at every rack and draws bikes within 78 m of the camera.
  A reserved circle at stair entrances fixes a blocked return from the Galileo north court.
  Use `&parking=0` for comparison. The autumn leaf pool now follows nearby broadleaf trees
  across campus, skips pines and the centre of the MW garden, and resets after teleporting.
- `node tools/check/outside.mjs` checked both MI entrances, the standing groups, culling,
  leaf relocation and all 432 bicycles in the simplified trunk fixture. The browser uses
  species-specific trunks so the total may differ. `node tools/check/walk.mjs stairs --autumn`
  completed 16 return trips. `node tools/check/season.mjs` passed.
- Player views at medium with SMAA and WebGL in Chromium
  [flags](shots/b9-01-flags.jpg), [square](shots/b9-02-square.jpg) and [porch](shots/b9-03-porch.jpg).
  One student moved 30 cm clear of the pole after capture. The daylight reflection approximates
  distant scenery and does not include people.

## Batch 10 · U6 entrances and birds

- The [station notes](buildings/u6.md#street-furniture-and-waiting-areas-batch-10)
  identify the two exterior photographs and the assumptions. All three exits gained
  ticket machines, route displays, comb plates, handrail returns and step edges.
  The southern entrance has a pair of paper boxes. The 17 waiting students retain a
  clear radius beside the machines, steps and racks.
- Eight pigeons walk, peck and hop outside A and B. Feet stop during feeding.
  Above the approach from MI there are 26 circling birds. Their speed, turn and
  wing beats vary. Three instanced meshes draw the pigeons and two draw the birds
  overhead. Their updates stop with distance and `&crowd=0` omits both groups.
- `node tools/check/outside.mjs` checked placements, finite poses over 600 frames,
  hop heights and culling. `node tools/check/walk.mjs stairs --autumn` returned from all
  16 flights with machines and parked bicycles in place. The U6 platform remains closed.
- In-game views at medium with WebGL and SMAA in Chromium
  [exit A](shots/b10-01-a.jpg), [exit B](shots/b10-02-b.jpg), [exit C](shots/b10-03-c.jpg).

## Batch 11 · Lunch at the Mensa

- Used the [architects' drawings and photographs](buildings/mensa.md#public-rooms-batch-11)
  for the two public levels and the relationship between the court, grand stair, servery
  and dining room. After the first render I recounted the upper column axes on the plan
  and reduced them to eight across the full width. The sign over the stair moved onto
  the wall to open up the view towards the glazed dining room.
- Rebuilt the shared model without changing its external footprint. The new geometry
  opens the southern lobby, east porch, cafe and foyer. The upper glass overlooks
  the court. The polished floor picks up a broad analytical reflection of the windows.
  The autumn fittings add 99 indoor tables and yellow chairs, a coffered ceiling,
  lighting, trays, counters and 107 people across the building and courtyard.
- `npm run bake:models` reproduced the pack byte for byte. Baked vertex occlusion again,
  resampled the Mensa after the column change, and verified all 53 position fingerprints.
  The Mensa now has 21,158 packed triangles. Furniture uses local batches and solid boxes.
- `node tools/check/dining.mjs` covered 374.3 m through both levels and the three cafe
  entrances. `node tools/check/walk.mjs approach random --model mensa --runs 28 --seed 11 --autumn`
  completed 48 approaches and 26,880 random updates. The map and sound checks also passed.
- Chromium WebGL, medium with SMAA
  [upstairs](shots/b11-01-dining.jpg), [grand stair](shots/b11-02-stair.jpg)
  and [lunch in the court](shots/b11-03-court.jpg). The counter trim and register details were added after these views. The walking check passed again.

## Batch 12 · Galileo at street level

- Reviewed the street and Nordende photos linked in [Galileo](buildings/galileo.md).
  Rebuilt the lettering as shallow metal strokes, fitted lights, doors, signs,
  benches, tree pots and waiting groups along the street. Added coping, plants,
  grating, timber chairs, tables, coffee cups, shades and seating groups below.
  Hotel and conference interiors stay closed.
- The exterior check covers both zones, the stair landing and the placement of
  furniture. Walked the 16 tested stair flights down and up and ran 28 random
  Galileo walks (26,880 updates) with the autumn layout enabled.
- WebGL medium, SMAA, [at the tables](shots/b12-01-terrace.jpg),
  [looking down](shots/b12-02-court.jpg) and [the west arcade](shots/b12-03-arcade.jpg).
  The last view prompted two detail corrections. The lower signs now compensate
  for the long print aspect and the soffit lights run across the arcade.
- Revisited the [Mensa counters](shots/b12-04-counter.jpg) after the batch 11 register pass.

## Batch 13 · Between lectures

- Connected 26 stops over 3,797.7 m of walkable route pairs. The A* bake
  prefers mapped footways and paved squares, tests against stairs, water,
  furniture and walls, and leaves room for the approach to the station.
  This is a central network. Many outlying paths still have no pedestrians.
- At the default Thursday 11 am, 167 students walk between buildings in addition
  to the groups at the entrances. Sixteen more can emerge over a train cycle.
  Lunch affects turns, and term-time demand affects population at load. These
  are illustrative flows. People try to pass on the right. They can still
  overlap on a tight corner or clip a static group.
- Close walkers share a pool of eight full rigs with foot placement. The middle
  range samples a walk from a half-float texture of affine joint transforms.
  The far meshes use meshoptimizer, up to 640 triangles in the check. The
  middle skins still reach 18,426 triangles. Use `?walks=0` to isolate the cost.
- `node tools/check/footways.mjs` checked connectedness, 1,300 time steps,
  arrivals, finite bone transforms, three distance levels at six stops and
  ground clearance at 51 cm intervals. A second bake reproduced the file.
  For an updated export, query Overpass for ways with highway in footway,
  pedestrian, path, cycleway, living_street, service, residential, unclassified,
  tertiary or secondary in (48.2575,11.66,48.271,11.681), with `out geom`.
  Run `node tools/bake/footways.mjs path/to/export.json`. The committed routes
  carry the OSM timestamp. Source and licence details are in CREDITS.
- Chromium WebGL, medium with SMAA, [MW crossing](shots/b13-01-crossing.jpg),
  [MI square](shots/b13-02-square.jpg), [revised lettering](shots/b13-03-galileo.jpg)
  and [the southern U6 approach](shots/b13-04-south.jpg).

## Batch 14 · Campus guide

- Autumn is the default on the server and in the offline edition. The other
  looks are still accessible. The loading screen shows a real view of MW.
- G opens a keyboard and pointer guide with seven playable destinations.
  It pauses the scene, releases the mouse and puts the walker on the selected
  floor. It respects the map, the slide and the existing MW tour. Named
  `?visit=` links also select the correct storey. The offline edition embeds
  all seven pictures. The browser does not fetch them until the guide opens,
  apart from the loading image.
- Checked the [guide](shots/b14-01-guide.jpg) in isolation at 1024×650,
  800×500, 675×375 and 390×820, with an MW still behind it. The [load
  screen](shots/b14-02-arrival.jpg) shows a fixed bar position for the layout
  check. The application drives this from the asset loader.
- The standalone WebGL test rejects external requests. It checked all seven
  landings with no drift after 30 steps, Esc, keyboard travel, the map, the
  three tour update rates and the credits. The test browser uses a local route
  for the HTML bytes because its policy blocks direct file navigation.

## Batch 15 · Hear both slides

The [listening page](shots/b15-01-sound.jpg) runs the real west and east
slide paths through the game synthesiser. One ride is seated, the other
uses a strong push and a lower posture. No additional sample files or server.
`node tools/check/preview.mjs` covered 15, 30, 60 and 144 Hz. The checks
count the initial push, hiss, air, tube resonance and a single landing.
The west landing was at 4.87 s and the faster east landing near 4.22 s at
60 Hz. Chromium started and completed both scenes. `npm run check:sounds`
also passed for all 68 sound files. Listening on real headphones is still
a separate review.

## Batch 16 · After sunset

- October light now falls off with solar elevation. Lowered the brightness of
  the reflected courtyard, the clouds and the backlit leaves after the first
  review. Warm and neutral office windows use deterministic room choices.
  Fewer are lit after 23:00. Outdoor posts light their surroundings from a
  one-channel field generated at load. At the entrances one short-range light
  also catches moving characters. It fades before switching between buildings.
- The daytime render path omits the lamp texture. The shadows of these extra
  lights are approximate. The sky keeps the initial time while the pedestrian
  and transit clocks advance. Some local groups are still present all night.
  Removed the lunch queue and trays outside the weekday lunch scene.
- `node tools/check/evening.mjs` checked the Munich day and night transition,
  attenuation and every one of the 800 mapped posts. Chromium WebGL at 19:30
  with medium quality and SMAA, [MW](shots/b16-01-mw.jpg),
  [MI](shots/b16-02-mi.jpg), [U6](shots/b16-03-u6.jpg)
  and [the empty Mensa court](shots/b16-04-mensa.jpg).

## Batch 17 · Open parking lots

- Traced row endpoints and counted pitches on the Bavarian DOP20 aerials.
  Checked them against the OSM lots listed in [the credits](../CREDITS.md).
  The JSON stores the two ends of each row, slot count and a relative fill
  factor. Vehicle mix, colours and the daily attendance curve are estimates.
  Parked vehicles stay in place for the session.
- Six instanced bodies have 1,508–1,532 triangles up close and 188 at a
  distance. Switch at 53 m and hide after 146 m. Each has a solid body.
  Reject spaces on steep or unsuitable surfaces and around existing objects.
- [MI lane](shots/b17-01-mi.jpg), [layout](shots/b17-02-rows.jpg),
  [west](shots/b17-03-west.jpg) and [Physics](shots/b17-04-physics.jpg)
  show the first pass. Reduced delivery vans to one in nineteen selections
  after this review. The final weekday test counts 246 parked vehicles.
- `node tools/check/vehicles.mjs` checks the mesh limits, clearance,
  occupancy, orientation, collisions and culling. The closest centre to a
  tested pedestrian route is 3.06 m away. `node tools/check/walk.mjs random
  --campus --runs 80 --seed 17 --autumn` passed all 76,800 updates.

## Batch 18 · Below Boltzmannstraße

- A second walkable level connects all three existing U6 entrances. Press E
  at a landing or an exit on the platform. Added the island to G. The camera
  switches layers below ground so the surface scene can be skipped.
- [Station notes and sources](buildings/u6.md) describe the reference views,
  dimensions and the limitations of the transfers. A six-car C2 approaches,
  opens its doors and departs on the existing sound clock. The audio clock now
  advances before the first gesture so the sound and train stay in step.
- [Island](shots/b18-01-platform.jpg), [cab](shots/b18-02-train.jpg),
  [open doors](shots/b18-03-doors.jpg), [lift](shots/b18-04-lift.jpg) and
  [south end](shots/b18-05-waiting.jpg) were captured at 11:01 in Chromium
  WebGL, medium quality with SMAA. The first review caught missing vertex
  colours on waiting passengers. Preserved the clothing colours and added
  filtered speckles and soft reflections to the platform floor.
- `node tools/check/platform.mjs` runs the two edges in both directions,
  jumps against the edge limits, checks all six landings, the service break,
  braking and doors. Total walking distance 480 m. The sound check covers
  arrival, departure, quiet intervals, indoor steps and outdoor ambience.
- Checked the 51.5 MB standalone bundle in Chromium with other HTTP requests
  blocked. All eight guide views landed at the expected level and stayed put.
  Three E-key round trips, the interrupted MW walk, map, credits, sound and
  furnished MI slide tests passed. Added a regression for hard-floor footsteps
  under the street.

## Batch 19 · Light in the campus guide

- G now selects the day, dusk or night lighting. Fourteen new WebP stills
  show the same game viewpoints at 18:30 and 19:30. The enclosed island
  keeps one view. `tools/check/guideViews.mjs` reproduces the captures with
  the development server running. Changing time reloads the world, including
  the initial car density and lunch crowd. Visiting at the current time stays
  in the same session. An explicit choice returns custom dates to 15 October.
- [Day](shots/b19-01-guide.jpg) and [night](shots/b19-02-night.jpg).
  Checked desktop and narrow layouts, mouse, keyboard, cancellation and the
  reload destination in Chromium. `node tools/check/lighting.mjs` checks the
  image paths and 48 location and time combinations for web and file URLs.
  A selected stop stays selected when the pointer crosses other rows.

## Batch 20 · Photo mode

- C pauses game updates at the current camera. Drag or use the arrow keys to
  reframe, adjust the field of view, toggle a thirds grid or hide the walker.
  Esc or C restores the original view. The world clock and traffic pause while
  composing. Shader-driven details can still move when the image redraws.
- PNG output reads only the canvas on the task that drew the frame. The
  browser downloads the image locally. The standalone version needs no
  capture server. Temporal antialiasing gets extra settling frames.
- [Composing at the U6](shots/b20-01-photo.jpg). In Chromium with WebGL 2
  and SMAA, a test hid the student, turned the view, zoomed and downloaded
  a 1024 × 640 PNG. After Escape, camera rotation, field of view and
  character visibility matched their initial values. Added `--photo` to
  `tools/check/autumn.mjs` for an optional rendering and download test.
- Under load the single-file regression missed one E press returning via C.
  Interaction had shared the 150 ms action buffer. Hold a single interaction
  until the next update and clear pending presses when focus leaves the game
  or a panel opens. The regression now deliberately waits 220 ms on this trip.
- Rebuilt the 53.1 MB bundle and ran the full Chromium check with other
  network requests blocked. The delayed E test passed, the guide decoded
  all three lighting sets, and the camera exported an 800 × 500 PNG before
  returning to exactly the initial state.

## Batch 21 · Bicycles in motion

- Retrieved shared paths and designated cycle routes from OpenStreetMap
  (Overpass data dated 2026-12-16, IDs in [the credits](../CREDITS.md)).
  Compared the routes with the aerials west of MW, at the Mensa, by Galileo
  and along the northern approach. Removed sections where railings, other
  objects or sharp changes of direction left little room for two bikes.
  The JSON keeps the centre lines and the start and end distances in metres.
- Eight stretches total 1,517 m. The weekday scene starts with 30 cyclists,
  fewer on weekends and none overnight. The closest rider uses the player's
  articulated bike, steered grips and pedal targets. A 32-frame animation
  texture drives both wheels, crank, pedals and rider farther away. Fixed the
  direction of the sampled walking poses on paths running north or south.
- Routes keep right. Riders slow behind the player and others in the same
  lane. The streams fade at the ends and beyond the visible area. The flow
  is illustrative. Riders can still cross through moving pedestrians and
  they do not have physical collision bodies.
- `node tools/check/cycling.mjs` checked 15,176 surfaces and clearances, the
  wrap of the motion texture, the change to live posing, spacing behind the
  player and six minutes of route updates. Both directions use paths that
  were checked with the campus props, parked vehicles and tree trunks.
- Chromium WebGL 2 at medium quality, SMAA. [By the Mensa](shots/b21-01-mensa.jpg),
  [opposite directions at Galileo](shots/b21-02-galileo.jpg)
  and [the path between MI and MW](shots/b21-03-path.jpg).
- Final validation ran the cycling, footways, season, platform, vehicles,
  evening, lighting, interior, outside and dining suites. The standalone
  browser check passed with `--standalone --photo` (53.1 MB, 242 embedded
  files). It served the HTML from memory and blocked other network requests.
  It included a delayed transfer at C and an 800 × 500 PNG export. No laptop
  GPU timing was inferred from the software renderer.

### Remaining scope

The busiest locations have received individual passes. Secondary buildings
retain their existing levels of detail. Full facade coverage, the other
interior and building waves, through traffic, buses, calendar events and
streaming are still open in [the backlog](BACKLOG.md). The early-load budget
does not apply to this single-file packaging test. Real-device measurements
and owner confirmation of uncertain locations remain separate checks.

## Batch 22 · Student studio

- **K** opens a rotatable portrait of the current student against an original
  Alpine print. Four starting looks, three jacket cuts, four hairstyles and
  hats, glasses, headphones and six independent palettes. The preview
  draws on demand and has its own small WebGL 2 canvas. The main scene
  stays paused. The choices still work if the second context is unavailable.
- The jacket placket and zipper follow the spine weights. A catchlight,
  freckles and a smile travel with the head joint. Applying a look updates
  the existing meshes in place. Esc leaves both the model and storage alone.
- [Design research](plans/print.md), [studio](shots/b22-01-studio.jpg)
  and [portrait](shots/b22-02-portrait.jpg). The Latin subsets of Fraunces
  and DM Sans and their licences are included in the offline build.
- Ran the outfits and season checks, the standalone build and Chromium
  WebGL 2 tests for previews, rotation, cancel, apply and reopen at 1200 ×
  750, with additional layout checks at 780 × 510 and 390 × 840.

## Batch 23 · Between lectures

- [Arrival](shots/b23-01-cover.jpg) is an original four-plane SVG poster of
  the MW courtyard. The sky, student and canopy follow the pointer, leaves
  drift and the scarf flutters. Reduced motion keeps the print still.
  The loading bar now advances through world building and map preparation.
  The first 3D view is drawn under the print before the entry button appears.
  Direct arrivals skip the button.
- The [walk](shots/b23-02-walk.jpg) has one strip for the primary actions.
  **H** opens the remaining controls. The [guide](shots/b23-03-guide.jpg),
  photo controls, [map](shots/b23-04-map.jpg) and help use the same print
  palette. The narrow map stacks the search and map vertically.
- Checked the standalone HTML in Chromium with WebGL 2 and a network
  guard. Enter, guide, camera, menu, map, performance toggles and guided
  walk worked. Checked the menu and map at 390 × 844. Additional cover
  layouts included 800 × 420, 1024 × 768 and 1360 × 850.
  The renderer here uses CPU emulation. Startup time on a real GPU is unmeasured.
- The extended browser run with `--standalone --cover --photo` also
  verified outfit changes, timings at three simulation rates, all eight
  guide landings, all three U6 transfers and an 800 × 500 PNG download.

## Batch 24 · Campus passport

- **J** opens a book of [six small prints](shots/b24-01-passport.jpg).
  Select one for a lead and a matching picture of the starting point.
  The selected stop is playable from the book. Each print also has a
  short note about the place after collection.
- Checked the actual walk to MW, the ground and upper landings of the
  Mensa staircase, a transfer at A, a lens adjustment on the Galileo
  terrace, two rides on the shared cycle path and the west MI slide.
  The guide alone cannot satisfy the stair or platform tasks. Cuts and
  mounts are excluded from the distance calculation.
- The [Summit outfit](shots/b24-02-summit.jpg) adds a woven roll and
  six enamel pins to the existing bag. The preview camera now orbits the
  model and coalesces changes into a single draw. This fixes a stale pose
  when a preset changes the clothes and flips the preview in one click.
- `node tools/check/journal.mjs`, outfits and season checks, the offline
  build and Chromium checks. The passport can run in memory when the
  browser blocks local storage. Progress belongs to this browser and origin.

## Batch 25 · Print shop

- The camera opens a [postcard proof](shots/b25-01-postcard.jpg) from the
  same rendered photograph. Keep the nearest stop or replace it with a
  short caption. Stamp the print with the Alpine emblem or a collected
  illustration. The paper, type and postmark are drawn at export size.
- Captures, edits and PNG downloads run locally. Esc returns to the
  camera with its pose, visibility and grid preserved. Closing an unfinished
  proof invalidates pending work and releases its bitmap.
- Checked previews at 1200 × 740, 800 × 500 and 390 × 820. The standalone
  Chromium test with external resources blocked exported an 800 × 500
  camera frame and a 960 × 754 print on the U6 platform. The test
  switches the stamp, types a Turkish caption, clears it and checks the
  original design returns. Run with `--standalone --postcard --passport`.

## Batch 26 · A poster of your own

- The cover now draws the saved jacket colour, scarf, bag, skin, hair,
  headwear and accessories in the poster's inks. The [Summit
  illustration](shots/b26-02-summit-cover.jpg) carries the same rolled
  blanket and six badges as the character. The landscape and framing stay
  fixed when the student's silhouette changes.
- **K → Art print** opens [a proof](shots/b26-01-print.jpg) of the
  current draft. Export a poster, desktop background or phone wallpaper
  without changing the saved outfit. Each PNG is drawn on demand from
  vector shapes. The preview releases the full-size canvas on exit.
- The standalone edition bundles the cover separately so the browser
  can paint it while reading the game data. The starter illustration
  can be released after leaving the title.
- Checked all five illustrated looks, a saved outfit on reload, the
  390 × 844 phone layout and all three PNG downloads. Ran
  `node tools/check/poster.mjs` to check the colours, stable background
  and malformed preference recovery.
- Ran the combined Chromium check with `--standalone --cover --postcard
  --passport --print`. It passed with WebGL 2 via SwiftShader and no
  external resources. The single HTML document was served in memory.
  This environment's browser policy blocks direct file navigation.
  Physical device performance remains unmeasured.

## Batch 27 · Above the court

Held X or secondary mouse casts to a real surface. B shows anchors. Shift shortens the line, Space
launches and release carries momentum into the next cast. The camera, hand target, airborne pose and
line respond to the same physics. E is reserved for interactions. A wall correction at a thin ledge
could leave the player grounded beyond its edge. We now check support after that correction.

- `npm run check:swing -- places chains random --runs 300 --seed 27` passed 1,132 trials, including
  the former ledge case. 755 attachments and 132 finishes on higher ground.
- Chromium WebGL2 on software, 1024 × 640. Key and mouse casts, midair release, jump, E exclusion and
  guide reset exercised from the court. Browser regression available in `tools/check/autumn.mjs --swing`.
  [Ascent](shots/b27-01-swing.jpg). No hardware timing inferred from the software renderer.

## Batch 28 · Through the glass

Opened one full entrance bay to MW. New stone, wall returns, galleries, bridges, hanging frames,
student workspaces and a display follow the [source notes](buildings/mw.md). Removed the flat
entrance backdrop. Updated the model pack and baked 15,251,280 occlusion rays across 53 models.
`node tools/check/avenue.mjs` covered 485 m round trip with 2.44 m minimum clearance, and 36 m to
the desks and back with 2.39 m clearance.
See the [entrance view](shots/b28-01-street.jpg) from the software renderer before the final display adjustment.

## Batch 29 · Public routes and MI

Restored the missing cut in the Mensa north passage. With the new kitchen return, a walker crosses
the threshold both ways along 100 m of the passage and covered hall. Eleven outdoor round trips
include that route, the south arcade, the StudiTUM terrace and eight Galileo approaches. Tested
the Mensa stairs and floor circuit over 374 m separately. Added a reconstructed counter at 00.10.021,
a pointer to MPIC in wing 6 and a continuous rim up to the exact tip of each slide. The floor
marks follow the simulated run-outs. Checks in `avenue.mjs`, `dining.mjs`, `interior.mjs` and
`slide.mjs routes ride edges bike --furnished`. See [MI](buildings/mi.md) for what the photos establish.

## Batch 30 · Reading the campus

[Sign register](../tools/sites/signs.json), [reference audit](buildings/photo-audit.md),
[MI counter](shots/b30-01-cafe.jpg) and [curved MW inscription](shots/b30-02-letters.jpg).
The shots are Chromium WebGPU on software, low settings during the occlusion rebuild.
The runtime sheet has 69 MSDF glyphs and 25 typeset layouts. Rendered nine sample panels
with WebGL 2 and WebGPU at 5.5, 11 and 22 m. Mean absolute RGB differences were 0.219, 0.187
and 0.087 on the 0–255 scale. This measures agreement, not human reading distance.
The curved capitals add 3,920 triangles and the straight ones add 816 before removing the old strokes.
The Boltzmannstraße platform has a two-sided historical board and a newspaper box based on the
photograph and [OSM way](https://www.openstreetmap.org/way/392233400). No bus service is simulated.

## 31 · Upper windows and autumn leaf edges

Continuous transoms meet the upright frames across each glazed bay. The redundant
inner band disappeared with the new MW interior. Leaf textures retain edge colour in
transparent texels before mip generation. The [bike rack view at 20.7 seconds](shots/b31-01-glass.jpg)
and a repeat eight steps later show continuous lines in Chromium WebGL 2 at 960 × 600.
The season and outdoor checks passed. Temporal stability on a physical display remains open.

## Batch 32 · Measuring the cost of the crowd

P now offers an on-device [paired test](PERFORMANCE.md) and JSON export.
A Linux Chromium [smoke sample](measurements/mw-software-1920.json) used WebGPU
on SwiftShader at 1920 × 1200, low preset. The camera faced the MW entrance.

| Population | Main draws | Shadow draws | Other | All triangles | Textures |
|---|---:|---:|---:|---:|---:|
| On | 247 | 760 | 1 | 9,903,871 | 518.44 MiB |
| Off | 166 | 388 | 1 | 5,469,149 | 518.44 MiB |

Of the 453 additional draw calls, 372 came from shadows. The numbers exceed
the graphics budgets. The software renderer shared CPU cores with other
checks and ran one pair only. Its elapsed times cannot establish hardware
frame pacing or the 1.5 ms CPU and 2 ms GPU activity targets. Actual driver
memory and physical Mac and entry-level GPU runs remain outstanding.
The real run exposed a counter reset during queue wait. The reported counts
now come from the submission itself. The benchmark regression simulates
that reset and covers cancellation, errors, unavailable timers and restoration.

## Batch 33 · Walk the first block while the rest arrives

The [web build](WEB.md) has content-addressed resources, one-year immutable
caching and an uncached HTML entry. Chromium WebGL 2 at 720 × 450 on low
settings received 4.08 MB through the first playable frame. With the queue held,
the test attached a web from the MW spawn and lifted the player off the ground.
Six hand-modelled sites and one city tile accounted for 656,944 bytes.
The initial world data including terrain, roads, map and ground detail totalled
2.90 MB before code, textures and character data.

A jump to MI reprioritised 82 remaining tiles. All 53 hand models and 36 city
tiles were present at the end. The player was supported by the floor. Measured
transfer for that path was 35.79 MB. Including optional audio, guide images and
licences, the release uses 39.21 MB of encoded response bodies. HTTP headers
and old cached revisions are excluded. Node checks matched all model arrays,
vertex shading, ground texels and branch meshes to their full bakes, checked
fingerprints and exercised retry of a single missing building.

The [fully streamed MI view](shots/b33-01-streamed-mi.jpg) shows the arrival floor and slide exits.
The final campus geometry passed the same 1,132 swing cases with seed 27.
There were 753 attachments and 132 finishes on higher ground. The change in
attachment counts relative to batch 27 follows changes to the solid buildings.
All six furnished slide routes, 379 railing trials and 12 stair/bridge bike
trials passed. The single-file Chromium test on low passed keyboard and
mouse swinging, the tour at 30, 60 and 144 steps per second, eight guide
positions, three U6 transfers and returns, camera restoration and six stamps.
Its checks account for the guide remembering MW after the swing reset and
for the different particle counts on low and high.

## Batch 34 · Geometry and material delivery

On the exact batch-33 assets, the [mesh analysis](measurements/geometry-codec.json)
measured 4,017,527 bytes of per-building gzip data and 1,525,397 with Meshopt
before the small layout descriptor and AO. The static build includes the decoder
and its licence. It went from 39.21 MB to 36.73 MB, with the first seven tiles
down from 656,944 to 352,721 bytes. All reconstructed array bytes matched. The
Mensa simplification trial kept 17,958 of 21,158 triangles with 0.035 m reported
error. Across the whole campus, border-preserving simplification saved only
1.48 percent, so keep the full geometry and the collision prefix.

[Texture experiment](measurements/texture-formats.json) for all 81 images.
ETC1S for colour and UASTC for normals and ORM, including mipmaps, took
65.30 MB versus 18.76 MB of JPEG inputs. Assuming 8-byte colour and 16-byte
data blocks, the projected device footprint is 94.37 MB instead of 324.36 MB
at native dimensions. These are format estimates. Mean RMS errors on a scale
of 255 after Basis RGBA decoding were 5.83 for colour, 3.03 for normals and 1.44
for ORM, measured on the channels used by the shaders. Keep the existing web
textures given the 40 MB transfer budget.

Run `node tools/check/mesh-codec.mjs`, `node tools/check/texture-formats.mjs`,
`npm run build:web` and `node tools/check/stream.mjs` to repeat. The sound
check passed for 68 clips from 19 sources. All original Freesound links stay.

## Batch 35 · Crossing the campus

The MW walk now reaches the west footway. See [public entries](buildings/public-routes.md),
[MI](buildings/mi.md), [traffic](buildings/traffic.md) and [U6](buildings/u6.md)
for reference limits. The U6 allows boarding at the terminus while stationary.
Use E near a door. The simulation returns the player to the platform before departure.
Use `?traffic=0` or `?marks=0` for comparisons.

Compared the [earlier](measurements/mw-software-1920.json) and
[revised](measurements/mw-b35-1920.json) MW camera at low quality. The new
texture tier, skinned characters and shadows reduce 1,008 submissions to 429
and 9.90 M triangles to 3.99 M. The renderer tracks 320 MiB of textures.
This single pair from Linux Chromium on SwiftShader is useful for counting
work. Physical GPU time and the Mac target remain unverified.

Checks in a clean index export covered wallDissolve, exteriors, actors,
traffic, signs, season, interior, platform, outside, cycling, vehicles, dining,
footways, lighting and avenue. The longest MW return route was 519.7 m.

## Batch 36 · After class

![A shot from the basketball court](shots/b36-01-court.jpg)
![The MI hall and entrance to FMI Bistro](shots/b36-02-mi.jpg)

**L** opens two [games and five dated campus visits](ACTIVITIES.md).
The dash crosses the U6 plaza to MW through four ordered checkpoints. The
court uses substeps at 240 Hz or faster, separate rim and board contacts,
a two-handed release and local records. The deterministic runner completed
the course in 19.05–19.07 simulation seconds with 30, 60 and 120 updates/s.

All 36 city tiles receive the [exterior pass](buildings/city-details.md).
A [repeatable planting pass](buildings/planting.md) uses 80 tiles and
25,590 instances. [Blender](BLENDER.md) generates the optional prop library,
an updated MW light field and two additional grids for MI and Mensa. The
[Amber](AMBER.md) grade is opt-in. The `?warehouse` inspection view compares
20 objects. A visual check revealed an out-of-date bicycle bounding sphere.
The automated check now verifies frustum visibility for both detail levels.

For [line 230](buildings/traffic.md) the operator is confirmed. The paint
follows the MVV 2026 study. U6 entrances A and C lead to the last 11 steps
with views of the train. Press E at the landing to transfer between levels.
The [63 return walks](buildings/public-routes.md) separate public passages
from approaches and unverified connections.

The [quick MW sample](measurements/mw-b36-1920.json) at low quality measured
445 calls, 4,057,721 triangles, and 319.876 MiB in tracked textures. The
isolated activity update had a 1.9 ms median over 75 samples. One paired
software GPU sample cannot resolve the GPU cost. Use P to compare graphics
profiles on real hardware. The web build transfers 36,890,320 bytes for all
assets and restores all 82 late tiles. The offline build embeds 246 files.

Run `node tools/check/backlog.mjs` to reconcile priorities with all 113
tracked rows. The 64 originally active items include six closed in batches
27–33. Batches 34–36 close a further 33. The 25 remaining active rows
include work with unresolved photographic, listening and device checks.
Conditional experiments are tracked separately.

For O4, `tools/check/listen.mjs --port 5391` accepts `--scene walk`, `--scene west` and
`--scene east`. The latter two use the slide logic from the audition page. The walk
triggered 51 one-shots with a maximum of ten active voices. The west and east
previews measured −24.4 and −23.6 LUFS respectively. None of the three PCM
renders clipped or triggered the click heuristic. Listening remains open.

The full autumn walk passed the stair cases, 2,544 approaches and 400
random walks of 16 s each. The swing check ran 1,132 trials. The furnished
MI test covered six approaches and 379 railing trials. Map, ride, platform,
journal and the single-file browser test including `--swing --passport
--activities --low` passed. The progressive Chromium run reached the first
playable frame at 3,865,210 encoded bytes. The local ZIP was unpacked and
served independently. All 395 downloaded resources matched the build.

## Batch 37 · Outdoor air

Two overlapping stereo excerpts replace the short brown-noise and filtered-noise loops outdoors.
The wind follows the grass field. A separate overhead probe fades it under high roofs. Wind is a
saved control on the full map, under ambience. The train, dining hall, bike and slide assets and
their gains are unchanged. The original tube generator still serves the slides.

The sound check passes 70 files from 20 sources at 2.60 MB. Chromium played the five audition
scenes and retained a zero wind setting alongside existing levels. The [matched walk](AUDIO.md)
compares both mixes and their isolated wind layers. The first nine seconds dropped 17.5 LU
on the wind layers. Speaker and headphone impressions are still open.

## Batch 38 · A teaching day

The simulated campus now follows the Munich civil date and the
[teaching and meal calendar](buildings/public-routes.md). The default 11:00 fixture
places 467 people across groups, including the underground scene. The full browser
count covers [437 bikes on regular stands](buildings/bike-parking.md), 43 of 84
near MW and 16 of 32 near MI. The train clock and Mensa sound levels stay as before.

The [MI exhibition front](buildings/mi.md), [wayfinding](buildings/photo-audit.md)
and [six building fronts](buildings/city-details.md) use additional photographs,
plans and site records. The exhibition door stays closed. Line 230 now distinguishes
arrival, layover, boarding and the empty trip on the destination display.
The real bus allocation, unphotographed elevations and many dimensions remain uncertain.

The [crowd tests](ACTIVITY_CPU.md) matched 1,170 poses exactly. Median CPU cost fell
at all three stops. MW p95 increased in the calendar comparison. The
[1920 × 1200 low preset](measurements/mw-b38-1920.json) used 445 calls, 4,072,250
triangles and 319.9 MiB of tracked textures. The isolated activity CPU median
was 1.4 ms over 75 samples. The single SwiftShader pair took 18.98 s for the
populated frame. The GPU difference changed sign across quick checks. It is
unsuitable for a physical device claim.

Calendar, bike parking, animation parity, boards, actors, season, footways, cycling,
traffic, swing, benchmark, suite, platform, signs, outside, exteriors and interior
checks passed. The standalone Chromium check covered the swing, passport, three U6
round trips and after-class activities. The progressive build opened at 3,973,757
encoded bytes and resolved all 82 late tiles. All 397 files in the web resource
table matched the independently served ZIP and all 70 embedded MP3s matched their sources.

## Batch 39 · Interior walls, MW Faculty Street and the MI hall

Compared the MI and MW photographs and room plans linked in the building notes
against views from inside the scene. The repeated landings and display cases
are interpretations. Only the public ground-floor route has walking collisions.
At MI the sill, projecting volumes and taper by the lecture drum have additional
geometry. Clear glass, open doors and skylights still show the campus.

The [interior checks](INTERIOR_SHELLS.md) found 25 opaque rear-face failures in
12,000 rays. All 25 are covered. The same 1,186 glass contacts and 766 real
apertures survive. The camera check includes 720 tight views and near-plane
recovery. Interior, MW street and activities tests passed. Built a 54.1 MB
offline file from the staged tree. Chromium WebGL on software graphics passed
the low preset with swing, the campus guide, three U6 round trips, camera
restoration and MW tour. No physical GPU performance claim.

## Batch 40 · The 08:00 demo

The [room notes](buildings/mw2001.md) separate measured and inferred details.
The auditorium has its own walking floor and camera layer. Enter through the
blue lift sign on Faculty Street, choose Explore MW 2001 or use `?visit=mw2001`.
The gallery is scenery. The [story](ACTIVITIES.md) uses three independent scores.
Existing basketball results survive. Photographs stay in memory until the result
is replaced or the page closes. Scores can survive a reload.

- Walked both aisles in both directions. The three timed U6 runs through the
  entrance and down the right aisle took 23.17, 23.13 and 23.11 seconds at
  30, 60 and 120 Hz with immediate interaction. The game allows 45 seconds.
- Verified all 784 optical states and the 2, 4 and 6 turn minimum solutions.
  Checked both MI walks and four view shapes. In a Chromium playthrough the
  race took 23.72 seconds and three pictures scored 99/100.
- The standalone Chromium check covered the free visit, upper exit, unstuck,
  time limit, retry, sitting, projector, three different JPEG downloads and
  map reset. Tested the swing, passport, basketball, sound director, stepping,
  doors and U6. The mouse swing test now aims at a verified canvas pixel
  after leaving the studio.
- Checked the [rear landing](shots/b40-01-mw2001.jpg), both projected states
  and a look back at the audience via direct WebGPU canvas captures. Also
  tested WebGL. Both used Chromium software rendering. A 1280 × 800 WebGPU
  check took 1.44 and 1.64 seconds per seated frame including JPEG readback.
  These numbers describe the cloud renderer and capture cost only.
- The final streaming build reached its first playable view at 4,006,305
  encoded bytes, then restored all 82 late tiles. Verified all 397 web
  resources from the extracted archive and the 70 embedded MP3s. The offline
  file is 54,120,984 bytes.

## Batch 41 · MI coffee counter, Rechnerhalle and PGdP

- Rebuilt the [wing 8 coffee counter](shots/b41-01-coffee.jpg) and
  [abacus entrance](shots/b41-02-door.jpg) from three visitor photographs.
  The [computer room](shots/b41-03-room.jpg) has two automatic doors in
  the continuous Magistrale wall. See [measurements and estimates](buildings/mi.md).
  The kiosk is separate from the glazed FMI Bistro. The original north and
  south fittings together use 37 instanced batches. Including both entrances
  and the room brings the structural test to 57. The room is culled from
  the main aisle when the doors close.
- Added the [PGdP practice laptop](shots/b41-04-pgdp.jpg). The player can
  start from Story, ask for directions at the counter or walk in. The
  camera moves to the seat for the close-up while the walker remains in
  the aisle. Passes are stored locally. Drafts live only in page memory.
  A typed, bounded evaluator runs ten cases without network access.
- Tested 10 accepted Java solutions across 6,561 input pairs each and 47
  malformed bodies. Checked 286 m of walking with a populated room, 72
  door crossings and six slide routes with furniture. The camera, opaque
  wall, MW 2001, activities, field photography and exterior checks passed.
  The opening and closing sequence now releases keyboard focus immediately
  so a second E press after Escape can reopen the draft in the same frame.
- Played through the route, cancellation, draft recovery, diagnostics, 10/10
  submission and replay in both the offline WebGL and web WebGPU builds.
  Also checked 48 bike approaches each to the MI wing and the Magistrale,
  150 dismounts, 150 bike calls and frame-rate determinism.
- Captured both the entrance and the desk rows in Chromium software rendering.
  A second 1152 × 768 WebGPU render inside the room took 14.79 s to complete
  while other CPU and browser checks were running. No hardware frame rate
  was measured. The 54,191,561-byte HTML contains 248 verified resources,
  including the combined credits. All 397 files in the web resource table
  matched the independently served ZIP. The stream check reconstructed all
  82 deferred tiles.
  The first playable web view transferred 4,032,825 encoded bytes. The browser
  restored every model and made its first swing before the deferred load ended.
