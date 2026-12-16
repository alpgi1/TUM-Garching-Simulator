# Backlog: everything still to do

The one list of open work, so that nothing is forgotten. Each item has an id. Every batch starts by reading this file,
marks what it takes on as `[~] (batch)`, and ends by walking the whole list again: done items get `[x]` with the
commit, items it touched but did not finish stay `[~]` with a note. Nothing is removed or dropped without the
owner's word (`[-]`, with the date and the reason). New needs found during work are added here, not only in a log.

Status: `[ ]` open, `[~]` in progress, `[x]` done, `[-]` dropped by the owner.

Where an item is specified in more detail: the look and life research of 2026-12-15 (local notes, summarised in
section 8 below), `docs/buildings/next-steps.md` (needs shared by building models) and `docs/plans/4b.md` (bike, map,
sound).

### Reading the active list

Run `node tools/check/backlog.mjs` to count the live rows and print their IDs.
The October look is the default. The older style comparisons and explicitly
conditional experiments are tracked separately. New open IDs are included
in the active count automatically. Check the newest numbered note in each
row for the current result. The opening text records the original request.

## 1. The owner's decisions behind this list (2026-12-15)

- **Look:** a stylized, game-like look instead of realism. Build look **A** ("Föhn model": a painted light ramp, cool
  coloured shadows, painted clouds, baked ambient occlusion) as the base, and look **B** (A plus ink outlines) beside
  it. The owner leans to B and wants to see it on the real campus before deciding.
- **People and vehicles:** both, parked and moving, at real proportions. A lively term-time campus.
- **Shadow tone:** cool Föhn blue, not purple.
- **Today's look** stays as a comparison mode while A and B are tried, then goes.
- **Tools:** the official Blender release may be installed and run; StableMaterials (AI material generator) may be
  run. Use whichever gives the higher quality.
- **Logos:** the TUM logo and the MyRadl logo may be used (a non-profit app; removed at once if anyone objects).
- **U-Bahn:** a visible train will come, later.
- **Load:** the first playable frame within about 5 MB, the whole campus within 30-40 MB, streamed.
- **Frame rate:** measured on the owner's Mac; the lowest target is a 4-5 year old laptop with integrated graphics at
  30 fps on low quality.
- **Photos:** the owner may take campus photos on 2026-12-16; until then work without them.
- **Order:** the look prototype (A and B), the slide ride, ground detail, signs and parked bikes in parallel; the MI
  interior after the look decision; then people and vehicles.

**MW prototype update.** The owner identified four problems with the previous looks. Surfaces feel flat and
plastic, campus feels empty, colour and light look artificial, and the character and drawing style need work.
They approved a small autumn prototype first. Compare the player views and walk in `?look=autumn` before extending it.
The earlier A/B questions below remain on record. The owner selected autumn for the next stage.

**Batch 7.** The owner chose the MW autumn direction and approved 7A (light, materials, glass and diagnostics),
7B (characters, motion and camera) and 7C (plants, wind and atmosphere) together. Keep the older paths for comparison.
The steps below are scoped to this route unless noted.

**After batch 7.** The owner approved the following work as successive branches, each published
after checks. The first priority is the photo-based extension of the autumn treatment to the
Magistrale, MI entrance, U6, Mensa, Galileo and the routes between them. Keep main unchanged.

## 2. Look

| id | | item |
|---|---|---|
| L1 | [x] 93c4fd3 | Own lighting model (subclass of `LightingModel`): half-Lambert, shadow visibility folded in before a painted 64x1 RGB ramp, hemisphere ambient (sky above, ground colour bounced from below), rim light. On every surface: kit, facades, ground, LoD2 buildings, props, trees, grass, the player, the bike. |
| L2 | [x] 93c4fd3 | Cool coloured shadows (Föhn blue). |
| L3 | [x] 93c4fd3 | Palette discipline: a global stylization amount that pulls texture contrast towards the palette colour; a few tone families (warm concrete and tile, cool glass and aluminium, TUM blue accent, two greens); bind the ~300 `KIT` surfaces to them. |
| L4 | [x] 93c4fd3 | Sky: gradient in 3-4 soft bands, a painted cloud layer (2-3 tones, lit tops, shaded bases, drifting with the wind). |
| L5 | [x] 93c4fd3 | Cloud shadows moving over ground and buildings (needs L4, so the clouds that cast them are in the sky). |
| L6 | [x] 93c4fd3 | Stylized aerial perspective (a shaping exponent on the haze): far town houses and the Alps sit behind a painted layer. |
| L7 | [x] 93c4fd3 | Stylized glass: a vertical sky gradient (2-3 stops), one or two diagonal glints per pane, a flat dark interior tone; room mapping only near; far windows fall back to two tones. Cheaper than today's glass. |
| L8 | [x] (16) | Warm lit windows at night, per room by hash (for the calendar); off by day. **16.** Stable room lighting in autumn on both procedural and hand-modelled facades. Most offices go dark late in the evening. |
| L9 | [x] (35) | Baked ambient occlusion per vertex (sky visibility, in the Node bake with three-mesh-bvh or in Blender), 2-3 steps, ambient term only; split tall wall quads near the ground so the gradient has vertices. Then try the look without GTAO. **Done for the hand-made models** (`npm run bake:ao`, `data/pack/ao.bin.gz`); not yet for the LoD2 buildings; GTAO is off in look A (`&ao=1` brings it back). Re-run `bake:ao` whenever models change. **35.** Baked sky visibility across 36 LoD2 packs and 72,142 vertices. |
| L17 | [~] (19) | Look A's ambient colours follow the sun, so other times of day (`?t=`) and the calendar look right. **16.** Autumn uses the Munich sun and sky, including twilight. The original Maket colour ramp still needs a separate pass. **19.** The eight-stop guide now selects day, dusk or night, with in-game views at the three times. |
| L18 | [ ] | Props (benches, bins, lamps) keep their textures' full contrast in look A; bring them under the palette. |
| L19 | [x] (35) | Cloud shadows from a separate noise layer do not line up with the painted clouds; tie them together. **35.** Cloud and shadow sample the same field with sun projection. |
| L20 | [~] (39) | Autumn selected. Rebuilt glazing mullions and padded leaf colours. Checked two software-rendered frames at the bike racks, including 20.7 s. Check temporal edges at native scale on target hardware. **35.** Previous-frame leaf motion implemented. Inspect the glass seam and moving edges on a physical GPU. **39.** Tested rear faces, camera turns and shoulder clearance in the installed pack. See [opaque interior fixes](INTERIOR_SHELLS.md). Real glass stays transparent. |
| L10 | [x] (36) | Optional light maps for hero buildings (needs a second UV set; the kit's UVs are int16 per wall).. **7.** MW uses a 3D diffuse light volume around the entrance. **36.** Rebaked MW and added two light grids at MI and Mensa in the same atlas. [Costs and limitations](BLENDER.md). |
| L11 | [x] (36) | A 3D LUT for the final grade, replacing lift, gain and saturation; tuned after the ramp. **36.** [Optional amber grade](AMBER.md) with a 17³ table and dual-backend readback. |
| L12 | [x] 93c4fd3 | Trees through the ramp (2-3 bands), sphere normals per cluster; re-render the far impostors with the new light. |
| L13 | [x] 93c4fd3 | Grass coloured by the ground at its root and lit with the terrain normal. |
| L14 | [x] (35) | Toon water for the ponds and the canal: colour by depth, foam where it meets the bank. **35.** Depth colour and a softened shore band. |
| L15 | [x] (35) | Dither dissolve for walls between the camera and the player (the bike already dissolves this way). **35.** Projected wall cutaway excludes glass and retains the shadow pass. |
| L16 | [~] (14) | `?look=` switch: today's look stays as a comparison mode during the prototype; once the owner has chosen, the new look becomes the only one and the old path is removed. **Switch built** (`?look=maket`, `&tone=sunny|clean`, part switches in `docs/plans/6-look.md`). **7.** The autumn route and standalone edition use the selected MW look. Keep the older paths for comparison. **14.** Autumn now opens by default. Classic and both style studies remain available to compare the same views. |
| B1 | [x] 4d5ee41 | Ink outlines (`src/look/ink.js`, `docs/plans/6-ink.md`): one edge pass on depth, normal and an object id; threshold growing with depth, a grazing-angle term against false edges on long facades and the ground, thinner and fading with distance; foliage, grass and terrain excluded by id; mixed in before TRAA. |
| B2 | [x] 4d5ee41 | Ink inside the shaders for drawn detail no buffer sees: mullions, panel joints, pane edges (kit and facade shaders). |
| B3 | [x] 93c4fd3 | B's extras: 2-3 light bands and blob-like tree crowns. |
| B4 | [ ] | Show the owner A, B and today's look from the same frames (U6 exit, MW, MI) and ask which. |
| B5 | [ ] | If B wins: give every hand-made building the facade structure the lines need (mullions, sunshade boxes, slab edges) and tune the line weight building by building. |
| B6 | [ ] | A bold outline round whole tree crowns, as Messenger draws them (a crown mask in the ink target, or B3's blob crowns). |
| B7 | [ ] | Ink for what is painted into the ground raster: kerbs, path edges, road markings (in the ground shader, as B2 does for facades). |
| B8 | [ ] | Ink for transparent things that are not in the pre-pass: glass railings, decals, tyre tracks. |
| B9 | [ ] | A signage class so facade lettering does not turn bold under ink; tune `tint` and `darken` on skin and white walls after look A is merged. |
| B10 | [ ] | Owner's questions: line weight (2.4 px near / 1.2 px far, or more comic 3-3.5), and whether hedges are inked like hard surfaces or like foliage. |
| C1 | [ ] | Diorama camera mode for the title screen, the map and aerial views: tilt-shift depth of field, a more saturated grade. Later. |

## 3. People and vehicles

| id | | item |
|---|---|---|
| P1 | [x] (11) | **8.** The MI hall has 51 instanced students.  Static life first: people sitting and standing at the U6 exits, the Mensa and the MI entrance. **MW trial.** At MW there are eight gesturing students and four walkers. **9.** Four people sit by the grove and eleven stand in the MI square. **10.** Seventeen waiting at the three U6 entrances. **11.** There are 107 people at the Mensa, including cafe, court, tables and counter queues. |
| P2 | [x] (35) | People at real proportions: Quaternius Universal Animation Library 1 and 2 with the Universal Base Characters (CC0), reduced to 1.5-3k triangles, or bodies made with MPFB2 in Blender (CC0 assets); 10-20 base people, clothing palettes, height 0.9-1.1, body width, backpacks and bags. **7.** The MW cast uses one existing rig with new skinned garment cuts, head details, height, colour and accessory variations. **13.** Outfit and stature variants now share three distance levels. **35.** Twelve body profiles using one rig, clothing and accessories. |
| P3 | [x] (35) | Crowd animation from a baked bone texture: one instanced draw, three levels of detail (near: full skin with foot IK, at most ~30; middle: baked, ~1.5k triangles, capsule shadow; far: rigid parts or impostor); the previous pose for motion vectors. **13.** Eight live rigs, a sampled joint texture and meshoptimizer proxies, grouped by outfit. **21.** Shared the sampled motion pipeline with the cyclists and corrected the Z direction of the distant pedestrian poses. **35.** Merged skins, reduced mid level, lighter shadows and pose history. |
| P4 | [x] (35) | Where people walk: a graph from the OSM footways plus building entrances, U-Bahn entrances, the bus stop, the Mensa, car parks and bike racks; A*, keep right, separation; a navigation mesh (recast) for open squares if the graph is not enough. People make way for the player. **Research after 7.** Compare Recast JS and navcat at the U6–MW approach. Include the MW planters and parked bikes. **13.** 26 stops on 35 bidirectional walks, including the central transit stops. **35.** 39 stops, 50 two-way connections, 6,025 m including the west. Tested clearance and local yielding. |
| P5 | [x] (38) | The campus rhythm: lecture changes, the Mensa lunch flow from 11:00, a wave from the U-Bahn every 10 minutes (the timetable in `src/audio/director.js`), walking speeds by age; 300-500 people at the default 15 October 11:00. **13.** 167 walkers at 11 am plus the local casts. Lunch and lectures affect the flow. U6 uses the sound timetable. Speeds are illustrative. **35.** Corrected weekday food service hours. Density and trip demand are estimates. **38.** [Term calendar](buildings/public-routes.md), closures, overlapping adult walking speeds, teaching changes and passenger pulses now drive demand. At 11:00 on 15 October 2026 the full fixture has 467 pedestrian slots including 167 network walkers. These are simulated counts. |
| P6 | [x] (17) | Parked cars: a car generator in code (6-8 body types, German colours, 1.5-3k triangles near), rows 2.5 m apart in the OSM car parks, filling by time of day; 150-300 cars. **17.** Six body types at five lots. Measured the bay lines and spacing in DOP20. The default weekday scene has 246 stationary vehicles. |
| P7 | [x] (35) | Moving cars: lanes from the OSM roads, curves at junctions, the Intelligent Driver Model (8-14 m/s on campus), right of way, stopping at crossings for people and the player; 10-25 cars. **35.** 22 cars on mapped lanes with priority, crossing and stop checks. [Coverage](buildings/traffic.md). |
| P8 | [x] (38) | Parked bikes: the MyRadl bike's far model instanced, with colour variants and other bikes, 300-600 in the racks, 40-90 % full near MW and MI. MyRadl logo allowed. **MW trial.** Eight recoloured bikes and stands at MW. **9.** Surveyed rack points across campus, six paint finishes. The collision fixture places 432. **35.** 443 parked bicycles in the actor test with frame variations and branding. No validated occupancy counts. **38.** [Regular stands](buildings/bike-parking.md) in the full browser scene hold 437 bikes. MW has 43/84 and MI 16/32. The independent camera sweep also checks the three frame styles. Real occupancy varies. |
| P9 | [x] (21) | Cycling people using the bike's ride IK; a baked pedalling cycle for the far level of detail. **21.** Thirty ambient riders in the weekday scene on eight shared-path stretches. The nearest uses live IK. Distant riders and bikes share sampled poses. Remaining limits include pedestrian crossings and endpoint fades. |
| P10 | [~] (38) | Bus 230: MAN Lion's City 12 (12.19 x 2.55 x 3.06 m), livery from a photo, a timetable, stops 20-40 s, people get on and off. **35.** Line 230 uses a sample MVV week with stops and passenger exchange. The vehicle model and paint scheme remain illustrative. **36.** Verified the operator. [Vehicle study](buildings/traffic.md) follows the published MVV 2026 12 m design. Specific vehicle assignments are unknown. **38.** Tested [line 230](buildings/traffic.md) destination, boarding and empty transfer boards, threshold strips and lighting. Exact vehicle dispatch and paint remain unverified. |
| P11 | [~] (36) | U-Bahn train (later, owner 2026-12-15): seen from the stairwells, arriving every 10 minutes; check which train type runs on the U6 now; the platform model with it. **18.** Playable island, timetable, doors and a six-car C2. The upper landings connect via E. **35.** The player can board at 18 doors and exit while stopped. Automatic return six seconds before departure. Stairwell continuity remains open. **36.** A and C now have 11 physical risers on the lower flight and direct views of the train from those stairs. The surface transfer is still E. B transfers to the level island. |
| P12 | [~] (38) | P runs paired campus activity samples at 1920 × 1200. Software smoke test recorded. Verify CPU under 1.5 ms and GPU under 2 ms on physical devices. **35.** Quick MW sample on SwiftShader. Activity adds 113 calls and 658,564 triangles. Median isolated CPU update 2.2 ms. Real hardware still needed. **36.** Activity adds 113 calls and 657,914 triangles. The isolated CPU median was 1.9 ms. Paired software GPU time was within measurement noise. **38.** [Isolated CPU comparisons](ACTIVITY_CPU.md) improved all three medians. MW p95 increased in the calendar run. Physical GPU and sustained latency remain open. |
| P13 | [x] (35) | MW trial follow-up. Check foot sliding and near-camera popping. Replace the short loops and visibility cutoff with people who steer around each other and the player. **7.** Stance foot locking, camera fades and local sidestepping around the player are in place. **35.** Repeated deterministic MW tests cover spacing, visibility, turning and foot locking. |

## 4. Detail (the U6 → MW → MI line first)

Rings: **A** 0-15 m from the walking line (checked by hand against photos), **B** 15-60 m (placed by rules),
**C** beyond 60 m (shader variation only). Hotspots with more density: the U6 roofs, the MW entrance, the MI entrance;
the middle of the paths stays calm.

Ground:

| id | | item |
|---|---|---|
| D1 | [x] dd6ee0b | A mesh decal baker in Node with a decal atlas: quads 1-2 cm above ground or wall, one draw per material. |
| D2 | [x] dd6ee0b | Manhole covers (German cast iron) on roads and paths, about every 40-60 m, and where the aerial photo shows them. By rule only; real positions along the walk need photos (`PLACED` in `tools/sites/ground-detail.mjs`). |
| D3 | [x] dd6ee0b | Drain gratings along asphalt edges about every 20-30 m and at low points of the terrain. |
| D4 | [x] dd6ee0b | Cracks in asphalt and paving, asphalt patches, chewing gum spots, oil stains in parking bays, tyre marks. |
| D5 | [x] dd6ee0b | Worn and faded road markings. |
| D6 | [x] dd6ee0b | October leaf litter: a mask from the tree positions and crown sizes, pushed east by the west wind, piling up in corners and along kerbs; blended into the ground shader. |
| D7 | [x] dd6ee0b | Leaves as small cards near the player (5,000-20,000 within 20-30 m). |
| D8 | [~] (35) | Worn paths: grass turns to dirt along real shortcuts (from the aerial photo) and at path edges; the grass is shorter there. **Worn lawn edges** along paths, benches and bike stands, and one guessed desire line; the real shortcuts need photos. **35.** Two aerial and OSM cuts added. No street-level confirmation of use. |
| D9 | [x] (35) | Tufts of longer grass along walls, kerbs and lawn edges (geometry, not paint). **7.** Autumn grass has longer tufts at patch boundaries. **35.** Added wall and kerb growth rules. |
| D10 | [x] 93c4fd3 | Grass colour variation in two scales (5-10 m and 30-60 m), darker damp patches under trees, light dry strips at the foot of south walls. |
| D37 | [x] (35) | Leaf cards smear under the temporal pass when the wind moves them: place them at the previous frame's time in the vertex shader. **35.** Previous time drives moving canopy and leaf vertices. |
| D38 | [x] (35) | On laid stones the stone's normal map still shades a leaf lying on it (needs the leaf share in the ground's normal input). **35.** Normal and occlusion blending now follow the leaf coverage mask. |
| D39 | [ ] | Decals and leaf cards: check they get look A's light and look B's ink. |
| D11 | [ ] | Puddles after rain (screen-space decals): deferred until there is weather. |

Facades:

| id | | item |
|---|---|---|
| D12 | [x] (35) | A 3-6 % tone and value shift per building. **35.** Stable tint per building. |
| D13 | [x] (35) | Drip streaks under every ledge the model knows (slab edges, sunshade boxes, copings, sills). **35.** Streaks follow ledge and upper edge masks. |
| D14 | [x] (35) | Splash dirt at the wall foot by the ground beside it; moss tint on north faces near the ground and under drips. **35.** Shading uses ground height, exposure and north-facing damp. |
| D15 | [x] (35) | Cavity and edge masks baked per vertex for the hand-made models. **35.** Crease and cavity weights derived from adjacent face corners at decode. |
| D16 | [x] (35) | Every new pattern fades to its average with distance (no shimmer). **35.** Distance filtered facade patterns. Inspect moving shots on target devices under L20. |
| D17 | [~] (38) | Facade hardware by rule: downpipes about every 15 m on LoD2 eaves; next to each entrance a wall lamp, the fire brigade sign and key box; cameras; entrances, plinths and roof detail on LoD2 buildings. **36.** 1,832 downpipes and 80 entrance lamps. Secondary signs and site-specific fittings need sources. **38.** Removed eighteen inferred pipes from referenced elevations. 1,814 pipes and 80 lamps remain. Unseen fittings remain provisional. |
| D18 | [~] (38) | Rooftop plant on LoD2 roofs (with a margin from the edges). **36.** 371 roof ventilation covers on existing mechanical boxes. This hardware is illustrative. **36.** The roof units satisfy the placement rules. Confirmation of installed equipment by building is still missing. **38.** 176 inset solar modules and 371 fan covers pass clearance checks. Some layouts are inferred. |

Signs:

| id | | item |
|---|---|---|
| D19 | [x] (30) | 31 sign entries with positions, dimensions, text, treatment and sources in [signs.json](../tools/sites/signs.json). |
| D20 | [x] (30) | TeX Gyre Heros and D-DIN Exp MSDF sheet. Tested at three distances with WebGL 2 and WebGPU. Illustrated posters retain their artwork. |
| D21 | [x] (30) | Extruded MI and MW letters follow the parapet and drum. Galileo uses raised strokes. |
| D22 | [x] (35) | The TUM logo on signs and the MyRadl logo on bikes and stations (allowed by the owner, 2026-12-15). **35.** TUM and myRadl marks on the signs, bicycles and stations. |
| D23 | [~] (38) | Compared photos and type styles. Physical typeface, mounting and sizes still need a close view. **35.** Reconciled the destination wording and regional signs. Exact type sizes and physical dimensions need a measured reference. **38.** [Six additional views](buildings/photo-audit.md) inform seven signs. Fine print, mounting and measured type sizes remain open. |

Plants:

| id | | item |
|---|---|---|
| D24 | [x] (36) | A small plant library: 4 shrubs, 2 hedge sections (brown autumn beech, green privet), 3 October bed fillings, 2 planters, 1 ivy patch; 300-1,500 triangles each, one instanced draw per species, full density to 40 m, none past 120 m. **7.** Maple and hornbeam leaf cutouts, branched crowns, shrubs and grasses are in the MW scene. **12.** Galileo has new planting beds, shrubs and wind-driven crowns. **36.** Extended [planting](buildings/planting.md) across the campus with 25,590 instances in 80 cells. |
| D25 | [~] (35) | Planters at the U6 exits, in front of MW, at the MI entrances (from photos). **7.** The six MW planters now include ornamental grasses and denser planting. Other sites and survey work remain open. **35.** MI planter placement improved. U6 planters lack a clear reference. |
| D26 | [x] (36) | Ivy only where it really grows (from photos). **36.** Placed climbing vegetation only on the seasonally confirmed MIBE support. Species is undetermined. |

Ambient life:

| id | | item |
|---|---|---|
| D27 | [x] (35) | One shared wind for trees, grass, leaves, clouds and particles. **7.** The autumn route shares wind settings across clouds, trees, grass, leaf cards and falling leaves. Keep the earlier looks for comparison. **9.** The MI flags and leaves under broadleaf trees use the wind controls. **35.** Coordinated gust and drift sampling for vegetation, flags, clouds and particles. |
| D28 | [x] (10) | 20-60 birds circling between MW and MI. **10.** 26 circling above the approach, with short bursts of wing beats between glides. |
| D29 | [x] (10) | Pigeons walking and hopping in the U6 courtyard. **10.** Eight rock doves feed, peck and walk at A and B. Three include a hop. |
| D30 | [x] (9) | 200-500 falling leaves under trees near the player. **7.** MW has 230 falling leaves on high, with terrain contact, wind and disturbance by the player. **9.** A second pool follows the player across campus, with up to 230 local leaves on high. Lower presets scale the number down. |
| D31 | [x] (36) | Steam from a few roof stacks. **36.** Three wind-driven vapour effects. |
| D32 | [-] | Swinging signs, chains, cloth flags: not worth it (research, 2026-12-15; owner may revive). |

Street furniture and dressing:

| id | | item |
|---|---|---|
| D33 | [~] (38) | Compared MW, MI and U6 against the public reference set. Historical and on-site differences are recorded in the [audit](buildings/photo-audit.md). **35.** [Audit](buildings/photo-audit.md) distinguishes observed details from provisional placements. Current furnishings remain uncertain. **38.** The [reference audit](buildings/photo-audit.md) includes further building entrances, corrected sources and an older delivery sign. Current conditions still need corroboration. |
| D34 | [x] (36) | A `?warehouse` debug scene: every prop in a grid under the game light, to judge palette and detail. **36.** Inspect 20 prop families at the same scale and light with `?warehouse`. Use `?warehouse=benchBack&lod=far` for a single item. |
| D35 | [x] (36) | A rule stage in the bake (after footprints, ground and OSM props): seeded, rules as data, Poisson spacing, checked by `check:walk`. **36.** Deterministic seeded planting with path exclusion zones, minimum spacing, reproducible bake and walk tests. |
| D36 | [~] (38) | Missing prop kinds: bollards, cones, traffic mirrors, vending machines (24 in OSM), information boards (16), artworks (40), the flagpole, bicycle shelters' roofs. Today props are benches, bins, lamps, picnic tables and racks. **36.** Added mapped bollards, roofs and signboards. Artworks are proxies. Mirrors, cones and other details need references. **38.** Added the chemistry bin, MLL rack and plant. The sign inventory now has 47 entries. Further objects need positions. |

## 5. Tools, loading and budgets

| id | | item |
|---|---|---|
| T1 | [~] (6) | The official Blender 5.3.1 installed in `/opt/blender` (owner, 2026-12-15); scripts in `tools/blender/`, with a licence note (scripts using its API count as GPL; baked output does not). The container is rebuilt now and then: reinstall from download.blender.org and check the SHA-256. **7.** This cloud instance uses Blender 4.3.2. The download host for 5.3.1 was blocked. The MW bake ran successfully with 4.3.2. |
| T2 | [x] (36) | A Blender bake-and-props stage: vertex AO, optional light maps, a scripted props library (cars, bikes, lamps, benches, bins, signs, bollards) with 2-3 levels of detail, procedural textures baked to 512-1024 px. **7.** The first Blender stage reads the packed MW mesh and bakes a compressed light volume. **36.** [Blender library](BLENDER.md) builds seven props at two detail levels with 512 px textures and vertex AO. The library is separate from runtime placement. |
| T3 | [x] (36) | Remove unused material slots before glTF export (or the mesh splits into more draws). **36.** Slot stripping preserves used face assignments in the generated GLBs. |
| T4 | [x] (34) | Compression in Node: gltf-transform with ktx2-encoder (ETC1S for colour, UASTC for normals), meshopt rather than Draco. **Research after 7.** Initial simplification test in the batch 7 log. Try distant Mensa first. **34.** Lossless Meshopt encoding ships in the progressive build. Tested all 53 buildings and measured constrained Mensa simplification. Retained exact indices and geometry. |
| T5 | [x] (34) | KTX2 for the three texture arrays (ground, facade, shell). **Research after 7.** The three runtime sets currently use ground, facade and bark. The first memory estimate is in the batch 7 log. **34.** Measured all 81 maps with Basis encoding and RGBA transcoding. The KTX2 set is too large for the web budget. See the [measurements](measurements/texture-formats.json). |
| T6 | [ ] | AI textures: StableMaterials (allowed) or SD-Turbo where they beat the CC0 scans (posters, graphic panels, stylized materials); 8-16 seeds, choose by eye; licences in `CREDITS.md`. |
| T7 | [x] (34) | "Powered by Poly Haven" in `CREDITS.md` if its API is used at build time. **34.** Added attribution to the shared credit source used on all builds. |
| T8 | [x] (33) | [Progressive web build](WEB.md) with hashed URLs and immutable caching. Initial buildings, first-pass images, ground classes and coarse tree meshes ~1.7 MB. First interactive frame ~4.08 MB. Complete distribution ~39.21 MB with Brotli. 82 additional tiles load by distance. |
| T9 | [~] (38) | Report draw submissions by pass, triangles, frame times and tracked textures. Compare against ~150 main draws, ~150 shadow draws, 2–3 M triangles and 300–500 MiB of textures. Hardware measurements remain open. See [procedure](PERFORMANCE.md). **35.** [Measured low profile](measurements/mw-b35-1920.json) at 1920 × 1200 on Linux software WebGPU. Budgets still exceeded. **36.** P can compare four fresh profiles per device. The [quick low test](measurements/mw-b36-1920.json) reports 445 calls and 4,057,721 triangles. **38.** [MW software capture](measurements/mw-b38-1920.json) and separate CPU tests. Draw and triangle budgets remain open. |
| T10 | [x] (36) | Test a round trip of kit geometry through Blender (UV sets, surface ids, int16 texture coordinates). **36.** Blender and Three.js round trip preserves 1,258 triangles, two UV sets and 14 surface IDs. |

## 6. Mechanics, interiors and waves (the owner's order of 2026-12-15)

| id | | item |
|---|---|---|
| M1 | [x] 500c3c8 | The slide ride (Parabelrutschen): pick up a mat, climb to the 3rd floor, ride one of the two tubes, a timed run, a personal best, a local leaderboard, mat physics and speed feel (`DESIGN.md` signature mechanic; `docs/buildings/mi.md`, "The Magistrale inside"). |
| M2 | [x] (8) | The MI interior. Floors, galleries, bridges, stairs, the slides and inside roof in 500c3c8. Lamps, wing labels, fittings and seating in autumn. See M11 and M12 for outstanding details. |
| M11 | [~] (41) | Located the cafeteria and MPIC desk. Modelled a public-facing counter and wing sign. **35.** A walkable FMI Bistro replaces the guessed bookshop. Its furniture and counter are approximate. [Sources](buildings/mi.md). **38.** [Western gallery](buildings/mi.md) adds the ix-quadrat exhibit frontage, suspended sculpture and plan. The door remains closed. Furnishings and case contents are illustrative. **39.** Reworked the meeting-room frontage, ground-floor door bays, furniture and recycling points from [photographs](buildings/mi.md). The room behind the glazing remains closed. **41.** The wing 8 coffee counter and both entrances to 00.05.011 are in place. The Rechnerhalle has six walkable aisles and a courtyard window. Its desk count and layout are estimates from a visitor photo. |
| M12 | [~] (39) | Checked reverse views, fixed trough rims and aligned the safety marks. See [measurements and remaining questions](buildings/mi.md). **35.** Mapped approach order and corrected the depth of three gallery spans. Heights and detailed tube geometry need survey data. **39.** Closed joints under the glazing and by the lecture drum. Added gallery posts, steel window grids and runout markings. Verified the furnished slide routes and entrance sightlines. |
| M13 | [x] (15) | Slide sounds in the `?sounds` listening page; a shared leaderboard would need a server (later, if wanted). **15.** The listening page has both real ride simulations. Records remain local. An online leaderboard is optional and deferred. |
| M3 | [~] (40) | MW ground-floor street is walkable with study areas and bridges overhead. See [measurements](buildings/mw.md). **35.** Walked both public ends of the street and the west path. Upper galleries remain visual only. See [MW](buildings/mw.md). **36.** The playable route is complete. A current straight-on photograph of the rear elevation and confirmation of public upper access are outstanding. **39.** Added the drum-side towers, curved landings, display cases, study places and 0101 entrance. Walked both directions from the east doors. The upper gallery is scenery. **40.** [MW 2001](buildings/mw2001.md) now has both aisles, a usable front place, a teaching wall and an isolated walking floor. The lift transfer is fictional. Vertical circulation and balcony access still need verification. |
| M4 | [x] (27) | Web swinging from `prototype-swing` is on X or the secondary mouse button. E stays available for local interactions. |
| M5 | [~] (36) | Wave 5d.3: the reactor site's auxiliary buildings (UYA..., the cyclotron, IAZ). **36.** Auxiliary roof trim and hall finishes. See [coverage](buildings/city-details.md) for missing elevations. |
| M6 | [~] (38) | Wave 5d.4: the centre (MSB, Interim Audimax, test hall 17, Rechenzentrum). **36.** Auditorium, MSB and computer hall detailing. Terrace geometry and cladding still need photos. **38.** [Photographic checks](buildings/city-details.md) for MSB, Interim Audimax and the computer centre. Hall 17 and hidden elevations remain open. |
| M7 | [~] (36) | Wave 5d.5: the IPP site (about 60 buildings; research first). **36.** Ridges and seams on selected public-facing buildings. The wider group still uses procedural exterior detail. |
| M8 | [~] (38) | Wave 5d.6: the west (EI, Siemens, SAP, the OvM tower, the storage library, Newton and the unnamed). **36.** West elevations and a tapered weather tower with corrected collision profile. Detailed setbacks and terraces still need verification. **38.** Updated SAP, Siemens and the storage library using [photographs](buildings/city-details.md). Other elevations and exact setbacks remain open. |
| M9 | [~] (36) | Fixed the Mensa north wall. Eleven round trips pass. The hotel lobby remains closed on photo evidence. See [Galileo](buildings/galileo.md). **35.** Verified public portals and mapped underpasses. Private and uncertain thresholds are excluded. [Walk log](buildings/public-routes.md). **36.** Verified 63 return walks. Replaced an origin behind a glazed door. Several entrances and real passage alignments still need evidence. [Detailed limitations](buildings/public-routes.md). |
| M10 | [~] (41) | The campus calendar (GLÜHNIX, GARNIX, hackaTUM, Campus Run, Open House), basketball, stamps, the 8 am lecture dash, the U6 arrival scene, photo mode, the title screen, publishing (`DESIGN.md` section 9). **18.** The arrival is visible on the platform in the regular U6 cycle. **20.** C pauses for a photograph with camera, zoom, composition grid and local PNG export. **22.** Student studio with a locally saved outfit and a rotatable preview. **23.** Illustrated title, keyboard entry and a shared navigation strip. **24.** Six stamps and a wearable reward. **25.** Local postcard printing with the collected stamps. **26.** Personalised cover art and wallpaper exports. **36.** [After class](ACTIVITIES.md) adds two playable games, local records and five dated calendar destinations. Public hosting is pending. **40.** [The 08:00 demo](ACTIVITIES.md) continues from a seated finish in MW 2001 to three projector puzzles and an MI photo study with local JPEG downloads. Free visit and three independent starts included. No public deployment. **41.** The MI laptop offers a standalone PGdP practice question with ten local tests and a saved pass mark. |

## 7. For the owner

| id | | item |
|---|---|---|
| O7 | [x] (7) | The owner is not satisfied with the current look (A and B, 2026-12-15): find out what exactly they dislike before more look work (`docs/HANDOVER.md`, section 5). **7.** The owner selected the autumn prototype and approved the MW route for 7A–7C. This resolves the original feedback question. |
| O1 | [x] (30) | Ranked photo gaps, reference links and views to take in the [audit](buildings/photo-audit.md). |
| O2 | [ ] | Choose look A or B from the screenshots (B4). |
| O3 | [~] (35) | Mac run pending. The [device test](PERFORMANCE.md) defaults to autumn. Historical A and B comparisons are optional. **35.** Comparable software render recorded. A physical Mac run remains open. |
| O4 | [~] (37) | Listen to the sounds on `?sounds` before `batch-4b` goes to `main`. **34.** 68 clips passed the technical checks including loudness, voices and looping. Subjective listening remains open. **36.** Rendered the west and east MI rides and a 30 s walk through the production mixer. No clipped samples or flagged clicks. A human listening comparison is still outstanding. **37.** Two stereo outdoor beds, a dedicated Wind slider and the [matched walk](AUDIO.md) pass technical checks. The owner’s final listening decision is open. |
| O5 | [x] (34) | Open the PRs in order: `batch-4b` → `main`, then `batch-5c`, `batch-5d`, `batch-6`. **34.** Merged through batch 26 on main at 1caa4de. Later branches are separate by request. |
| O6 | [x] (34) | Decide whether the Freesound credit links stay. **34.** Kept the original recording links next to the edited recordings and preserved attribution. |

## 8. Facts still to check

- Which train type runs on the U6 in December 2026 (the last C2 was announced for July 2026).
- The operator and livery of bus 230.
- The typeface of TUM's campus signs.
- Whether lectures in Garching start on the hour or at quarter past.
- Real spacing of manholes and drains on campus (rule values are placeholders until photos).
