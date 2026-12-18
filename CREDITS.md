# Credits

TUM Garching Simulator is an unofficial fan project. It is not made, endorsed or checked by the Technical University
of Munich. Names of buildings and institutions are used only to say where things are. The TUM lettering on the
student's hoodie shows the kind of hoodie students wear there; the name and logo belong to the university.

## Optional usage statistics

A host may enable a private report to understand loading issues and game usage. To opt out for this visit,
open the game with `?stats=off` or enable Global Privacy Control or Do Not Track. The game works the same way.

With reporting enabled, a random number for this page opening helps count each activity once. The game reports
whether the visit used touch controls or came from LinkedIn, whether the campus loaded, active play time, selected
campus stops and activities, including exam submission and success. No analytics cookie or persistent player ID is set.
The report contains only counts and durations. It excludes Java code, names, room codes, coordinates, IP addresses
and raw links. The host may process network information separately when serving the game.

## On Time

The [cinematic trailer](docs/ON-TIME.md) uses an original score composed with [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE),
CC0. The keys and graphite stroke use CC0 recordings from [Unicae Games](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes)
and [NachtmahrTV](https://freesound.org/s/571800/) via [AntumDeluge](https://opengameart.org/content/pencil-sounds).
The synthetic narrator was generated locally with Kokoro-82M. Anton and Open Sans are used under the SIL Open Font License.
See [film credits and mix details](docs/ON-TIME.md#voice-and-audio). The original campus, maps and transit recordings are credited below.

## Campus film

The [extended cut](docs/FILM.md) uses [“Funkorama”](https://incompetech.com/music/royalty-free/mp3-royaltyfree/Funkorama.mp3)
by Kevin MacLeod (incompetech.com), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
The film mixes the first 47.5 seconds with sound effects, adjusts levels and fades out.
See [music credits](docs/film/MUSIC.txt) for the source and licence.

## Data

Mensa Meetup reads weekly menu data from [TUM-Dev eat-api](https://github.com/TUM-Dev/eat-api) on demand. See the [menu notes](docs/MENSA-MEETUP.md).
The [parabola slide](https://www.cit.tum.de/en/cit/school/locations/parabola-slide/) fact comes from TUM CIT. Images in the quiz and Life menu are rendered in this project.

Bus 230 operating times and stop locations adapted from [Münchner Verkehrs- und Tarifverbund GmbH (MVV)](https://www.mvv-muenchen.de/fahrplanauskunft/fuer-entwickler/opendata/index.html),
[CC BY](https://opendefinition.org/licenses/cc-by/), feed version 20261210, retrieved 2026-12-16.
Winter week samples, illustrative dwell and vehicle allocation.

| What | Source | Licence |
|---|---|---|
| Buildings (LoD2, tiles 696_5348 and 698_5348) | Bayerische Vermessungsverwaltung, [geodaten.bayern.de](https://geodaten.bayern.de/opengeodata/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), data changed (triangulated, simplified, styled) |
| Terrain (DGM1, 1 m) | Bayerische Vermessungsverwaltung, [geodaten.bayern.de](https://geodaten.bayern.de/opengeodata/) | CC BY 4.0, data changed (resampled to 2 m) |
| Land use (ALKIS Tatsächliche Nutzung, Landkreis München) | Bayerische Vermessungsverwaltung, [geodaten.bayern.de](https://geodaten.bayern.de/opengeodata/) | CC BY 4.0, data changed (rasterised) |
| Single trees (Einzelbäume) | Bayerische Vermessungsverwaltung, [geodaten.bayern.de](https://geodaten.bayern.de/opengeodata/) | CC BY 4.0, data changed |
| Aerial photo (DOP20, 20 cm) and laser points, tiles 697/698_5348/5349: used to measure roads, paving and the hand-made models; neither is shipped | Bayerische Vermessungsverwaltung, [geodaten.bayern.de](https://geodaten.bayern.de/opengeodata/) | CC BY 4.0, measurements derived |
| Street photos on [Panoramax](https://panoramax.xyz) (one walk across the campus, 2021): used to tell which benches, bins, lamps and bicycle stands stand there; not shipped | Panoramax contributors | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), reference only |
| Names, paths, lawns, points of interest | © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/) |
| Building list and coordinates (places.json) | TUM [NavigaTUM](https://nav.tum.de) and OpenStreetMap | coordinates only |
| MyRadl stations on the campus (where each area lies, its size and bearing; `src/world/stations.js`) and the bike's type list (`docs/plans/4b-myradl.md`) | nextbike GBFS feed of MyRadl, system `nextbike_ml` (station_information, vehicle_types), fetched 2026-12-14 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) (stated in the feed's system_information) |
| Alps skyline (elevation, zoom 9, reduced to a horizon profile) | [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) on AWS, built by Mapzen / [tilezen/joerd](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) from: EU-DEM ("Produced using Copernicus data and information funded by the European Union - EU-DEM layers."); "© offene Daten Österreichs – Digitales Geländemodell (DGM) Österreich."; SRTM and GMTED2010 ("data courtesy of the U.S. Geological Survey"); ETOPO1 (U.S. National Oceanic and Atmospheric Administration) | Austria: [CC BY 3.0 AT](https://creativecommons.org/licenses/by/3.0/at/deed.de); SRTM, GMTED2010, ETOPO1: public domain; EU-DEM: Copernicus terms, attribution as quoted |

The attribution shown in the app: "Bayerische Vermessungsverwaltung – www.geodaten.bayern.de (CC BY 4.0, Daten
verändert); © OpenStreetMap contributors (ODbL)".

## Code

The optional room server uses [ws](https://github.com/websockets/ws) under the MIT licence. Its licence ships in the release under node_modules/ws/LICENSE.

| Library | Licence |
|---|---|
| [three.js](https://threejs.org) | MIT |
| [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) | MIT |
| Bake tools: earcut, sax, geotiff, proj4, polygon-clipping, shapefile, sharp, fflate, @dgreenheck/ez-tree | ISC / MIT / BSD / Apache-2.0 (see each package) |

The working method follows the public campus-simulator skill and toolkit by Matthew Yu
([stanford-simulator](https://github.com/matthewyuart/stanford-simulator), MIT). No code, art or look was copied from
Stanford Simulator.

## Art assets

Every third-party model, texture or sound is listed here with its source and licence (CC0 first, CC BY with credit;
nothing that needs an account to download). Textures are fetched and resized by `npm run textures`
(`tools/textures.mjs`), which also writes each layer's source into `assets/textures/<set>.json`.

### MW autumn prototype and batch 7

The two painted images in `assets/autumn/` were generated for this project with OpenAI image generation.
`court.webp` supplies the view reflected in the windows and `lounge.webp` the distant study room and its seated figures.
Both views are imagined. The new outfits use the character credited below. The parked bikes reuse the project’s bike model.
The garments, trees, leaf cutouts, bags, furniture, signs and fictional posters in this scene are made in code.
The light volume in `assets/autumn/court-light.bin.gz` was calculated from the project’s MW mesh and a ground plane
using Blender’s BVH. The standalone Blender script in `tools/blender/` is GPL-3.0-or-later. The simulator ships only
the computed lighting data.

### Textures (CC0)

[Powered by Poly Haven](https://polyhaven.com/). The texture bake uses the Poly Haven API to fetch the source maps listed below.

| Used as | Source | Licence |
|---|---|---|
| Ground: lawn | [ambientCG Grass004](https://ambientcg.com/view?id=Grass004) | CC0 1.0 |
| Ground: meadow | [ambientCG Ground037](https://ambientcg.com/view?id=Ground037) | CC0 1.0 |
| Ground: field soil | [Poly Haven farm_soil](https://polyhaven.com/a/farm_soil) | CC0 1.0 |
| Ground: woodland floor | [Poly Haven forest_floor](https://polyhaven.com/a/forest_floor) | CC0 1.0 |
| Ground: paving slabs (in the set, not drawn at the moment) | [Poly Haven concrete_tiles_02](https://polyhaven.com/a/concrete_tiles_02) | CC0 1.0 |
| Ground: granite setts (light and dark grey), concrete blocks, large slabs | made for this project (`tools/made.mjs`) | same as the code |
| Ground: asphalt | [ambientCG Asphalt015](https://ambientcg.com/view?id=Asphalt015) | CC0 1.0 |
| Ground: gravel, rail beds | [Poly Haven gravel_floor](https://polyhaven.com/a/gravel_floor) | CC0 1.0 |
| Ground: dirt | [Poly Haven park_dirt](https://polyhaven.com/a/park_dirt) | CC0 1.0 |
| Ground: running track | [Poly Haven rubberized_track](https://polyhaven.com/a/rubberized_track) | CC0 1.0 |
| Walls: plaster | [Poly Haven white_stucco_02](https://polyhaven.com/a/white_stucco_02) | CC0 1.0 |
| Walls: concrete slabs | [Poly Haven concrete_slab_wall](https://polyhaven.com/a/concrete_slab_wall) | CC0 1.0 |
| Walls: fair-faced (formwork) concrete | [Poly Haven concrete_wall_008](https://polyhaven.com/a/concrete_wall_008) | CC0 1.0 |
| Walls and roofs: metal | [Poly Haven painted_metal_shutter](https://polyhaven.com/a/painted_metal_shutter) | CC0 1.0 |
| Walls: brick | [Poly Haven large_red_bricks](https://polyhaven.com/a/large_red_bricks) | CC0 1.0 |
| Flat roofs: gravel | [Poly Haven clean_pebbles](https://polyhaven.com/a/clean_pebbles) | CC0 1.0 |
| Flat roofs: membrane | [Poly Haven bitumen](https://polyhaven.com/a/bitumen) | CC0 1.0 |
| Green roofs | [ambientCG Moss001](https://ambientcg.com/view?id=Moss001) | CC0 1.0 |
| Pitched roofs | [ambientCG RoofingTiles014A](https://ambientcg.com/view?id=RoofingTiles014A) | CC0 1.0 |
| Timber cladding and veneer panels | [Poly Haven okoume_veneer](https://polyhaven.com/a/okoume_veneer) | CC0 1.0 |
| Bark: broadleaf | [Poly Haven bark_brown_02](https://polyhaven.com/a/bark_brown_02) | CC0 1.0 |
| Bark: pine | [Poly Haven pine_bark](https://polyhaven.com/a/pine_bark) | CC0 1.0 |
| Bark: aspen, birch-like | [Poly Haven bark_platanus](https://polyhaven.com/a/bark_platanus) | CC0 1.0 |
| Bark: hornbeam, smooth | [ambientCG Bark005](https://ambientcg.com/view?id=Bark005) | CC0 1.0 |

### Ground detail (batch 6)

The decal atlas (`assets/textures/decals/atlas_color.png`, 2048 x 1024, 0.69 MB, and `atlas_normal.png`, 1024 x 512,
0.22 MB) and the leaf litter (`litter.png`, 512 x 512, 0.18 MB) are written by `npm run decals` (`tools/decals.mjs`).
The scans below are fetched as 1K JPG sets, scaled down, smoothed and recoloured to one tint per kind; the downloads stay
in `data/raw/decals` (or `$DECALS_CACHE`) and are not committed.

| Used as | Source | Licence |
|---|---|---|
| Road cover, concrete-filled (D400) | [ambientCG ManholeCover003](https://ambientcg.com/view?id=ManholeCover003) | CC0 1.0 |
| Road cover, ribbed cast iron; valve caps | [ambientCG ManholeCover001](https://ambientcg.com/view?id=ManholeCover001) | CC0 1.0 |
| Road cover, vented cast iron; valve caps | [ambientCG ManholeCover005](https://ambientcg.com/view?id=ManholeCover005) | CC0 1.0 |
| Telecom pit double cover | [ambientCG ManholeCover007](https://ambientcg.com/view?id=ManholeCover007) | CC0 1.0 |
| Square utility cover | [ambientCG ManholeCover011](https://ambientcg.com/view?id=ManholeCover011) | CC0 1.0 |
| Gully grate | [ambientCG Grate002](https://ambientcg.com/view?id=Grate002) | CC0 1.0 |
| Cracks (open and sealed), asphalt patches, chewing gum, oil, tyre marks, slot drain, the eight leaf sprites and the leaf litter | made for this project (`tools/decals.mjs`, seeded random drawing) | same as the code |

### Buildings

The hand-made models (`tools/models`) are our own work, measured from the open data above and checked against photos. The photos
are reference only and not part of this project; they are named in `docs/buildings/`.

### The MyRadl bike

The rental bike (`src/world/bike.js`) is our own work, built in code from the side-view measurements in
`docs/plans/4b-myradl.md`, which were taken from press photos of the MyRadl Classic. The photos are reference only, never
shipped and never used as textures; the dossier names them. MyRadl is the regional bike-sharing scheme of Munich and the MVV
area, run by nextbike; the name is used only to say what the bike is, and the bike carries no wordmark, logo or QR code.

### Trees

| Used as | Source | Licence |
|---|---|---|
| Tree shapes (branch meshes grown at bake time from its presets) and leaf textures (`assets/trees/leaf_*.png`) | [EZ-Tree](https://github.com/dgreenheck/ez-tree) 1.1.0 by Daniel Greenheck | MIT |

EZ-Tree's own birch and pine bark images are not used: their source could not be traced to a clear licence, so the
CC0 barks above replace them.

### Character

| Used as | Source | Licence |
|---|---|---|
| The student (mesh, skeleton, idle, walk and run clips; the hood, the surface and the prints are our own) | [Hoodie Character](https://poly.pizza/m/gKLBoRsyKe) by Quaternius, via Poly Pizza, 1.46 MB | CC0 1.0 |

The prints (`assets/character/hoodie.png`) are drawn in code by `tools/character/prints.mjs`.

### Sounds

The original Freesound recording links are retained alongside the edited collections.
They identify the original artists, recordings and licences in both online and offline editions.

Every sound in `assets/sounds/` is trimmed, levelled and encoded by `npm run sounds`
(`tools/sounds.mjs`, recipes in `tools/sounds/recipes.mjs`), which writes each sound's source, cut and measured loudness
into `assets/sounds.json` and the table below. The outdoor breeze and canopy layers retain the stereo field of Thimras’s
park recording, with a rumble filter and crossfaded loop points. The bike’s tyres, freewheel, chain, brake, air at speed,
slide tube and short reverb are generated in code (`src/audio/`).

Public Domain Mark items (radio aporee ::: maps on archive.org) and the public-domain recordings on Wikimedia Commons need
no credit; they are credited here as a courtesy. The CC BY 3.0 footsteps by congusbongus (OpenGameArt) are derived from
recordings by swuing and Eelke; the original recordings are linked for the attribution only and were not downloaded from
there. All sounds were changed: cut, filtered, mixed to mono, loudness-normalised, looped and re-encoded.

<!-- sounds:start (written by npm run sounds) -->

| Recording or pack | Author | Licence | Sounds |
|---|---|---|---|
| [Footsteps on different surfaces (boots)](https://opengameart.org/content/footsteps-on-different-surfaces); [original recording](https://freesound.org/people/swuing/sounds/38873/) | congusbongus, from "footstep-concrete.wav" by swuing | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | 9 |
| [Footsteps on different surfaces (grass)](https://opengameart.org/content/footsteps-on-different-surfaces); [original recording](https://freesound.org/people/swuing/sounds/38874/) | congusbongus, from "footstep-grass.wav" by swuing | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | 9 |
| [Footsteps on different surfaces (gravel)](https://opengameart.org/content/footsteps-on-different-surfaces) | congusbongus, from the pack "Gravel Footsteps" by Ali_6868 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 10 |
| [Impact Sounds](https://kenney.nl/assets/impact-sounds) | Kenney | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 7 |
| [Footsteps on different surfaces (metal)](https://opengameart.org/content/footsteps-on-different-surfaces); [original recording](https://freesound.org/people/Eelke/sounds/462598/) | congusbongus, from "fboots on aluminum ladder 01" by Eelke | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | 4 |
| [Bicycle-bell-1.wav (recorded on the Leuphana campus by Marcus Speckin)](https://commons.wikimedia.org/wiki/File:Bicycle-bell-1.wav) | Soundscape Leuphana | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 1 |
| [RPG Audio](https://kenney.nl/assets/rpg-audio) | Kenney | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 1 |
| [Interface Sounds](https://kenney.nl/assets/interface-sounds) | Kenney | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 5 |
| [AMB Outside 1](https://opengameart.org/content/amb-outside-1) | Kresiek | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 1 |
| [Turdus_merula_2.ogg (a blackbird in southern Finland)](https://commons.wikimedia.org/wiki/File:Turdus_merula_2.ogg) | Oona Räisänen (Mysid) | [Public domain](https://commons.wikimedia.org/wiki/Template:PD-self) | 4 |
| [Parus_major.ogg (a great tit in southern Finland)](https://commons.wikimedia.org/wiki/File:Parus_major.ogg) | Oona Räisänen (Mysid) | [Public domain](https://commons.wikimedia.org/wiki/Template:PD-self) | 1 |
| [High traffic road sounds](https://opengameart.org/content/high-traffic-road-sounds) | IgnasD | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 1 |
| [Park ambiences (park_ambience_river.wav)](https://opengameart.org/content/park-ambiences) | Thimras | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 1 |
| [Park ambiences (park_ambience_wind.wav)](https://opengameart.org/content/park-ambiences) | Thimras | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 2 |
| [St.-Quirin-Platz, 81547 München, Deutschland - u-bahn münchen (the platform at Kolumbusplatz)](https://archive.org/details/aporee_60844_69935) | ulrich.lampen, radio aporee ::: maps | [Public Domain Mark 1.0](https://creativecommons.org/publicdomain/mark/1.0/) | 3 |
| [Rüttenscheid, Essen, Deutschland - essen, rüttenscheider str, subway station (escalators)](https://archive.org/details/aporee_22761_26418) | Frank Schulte, radio aporee ::: maps | [Public Domain Mark 1.0](https://creativecommons.org/publicdomain/mark/1.0/) | 1 |
| [Schwäbisch Gmünd, Deutschland - Mensa HfG Schwäbisch Gmünd](https://archive.org/details/aporee_22990_26703) | claudia.gruber (HfG Schwäbisch Gmünd), radio aporee ::: maps | [Public Domain Mark 1.0](https://creativecommons.org/publicdomain/mark/1.0/) | 1 |
| [Muhlenberg College, Allentown - Dining hall at 7pm](https://archive.org/details/aporee_26352_30441) | Jared Loeb, radio aporee ::: maps | [Public Domain Mark 1.0](https://creativecommons.org/publicdomain/mark/1.0/) | 1 |
| [cutlery sounds](https://opengameart.org/content/cutlery-sounds) | TinyWorlds | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 4 |
| [100 CC0 SFX](https://opengameart.org/content/100-cc0-sfx) | rubberduck | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 4 |

<!-- sounds:end -->

## Pedestrian routes and crowd models

The walking routes use [OpenStreetMap](https://www.openstreetmap.org/copyright) highways, © OpenStreetMap contributors (ODbL 1.0), retrieved on 15 December 2026. The derived routes in `assets/autumn/paths.json` are available under the same licence. Distant figures use the [meshoptimizer](https://github.com/zeux/meshoptimizer) 1.1 simplifier included with three.js.

MIT License

Copyright (c) 2016-2026 Arseny Kapoulkine

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Open parking lots

The row centres in `assets/autumn/parking-rows.json` are measurements from
the Bavarian DOP20 photos credited above. The lot boundaries were checked
against ways 22757641, 683348588, 953220078, 11562805 and 179269038,
© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
ODbL 1.0. The derived row data is available under ODbL 1.0. Vehicle geometry
and generic colours are original. No photographic pixels are included.

### Underground station

The platform axis and lift location are based on way 245215106 and node
3070423728, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
under ODbL 1.0. The derived coordinates are available under the same licence.
See [station notes](docs/buildings/u6.md) for photographs and measurements.
The simulation uses original meshes, diagrams and signage.

### Campus cycle routes

The centre lines in `assets/autumn/cycleways.json` use ways 22900877,
23316547, 24013611, 32458178, 35105017, 179269052 and 727241267.
© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
under ODbL 1.0. The derived data is available under ODbL 1.0. Checked the
alignments against the Bavarian DOP20 imagery credited above.

## Type

- DM Sans by Colophon Foundry. Copyright 2014 The DM Sans Project Authors. [Source](https://github.com/google/fonts/tree/main/ofl/dmsans) · [SIL OFL 1.1](assets/autumn/fonts/dmsans-OFL.txt).
- Fraunces by Undercase Type, Phaedra Charles and Flavia Zimbardi. Copyright 2018 The Fraunces Project Authors. [Source](https://github.com/google/fonts/tree/main/ofl/fraunces) · [SIL OFL 1.1](assets/autumn/fonts/fraunces-OFL.txt).

Local Latin subsets prepared with FontTools. DM Sans uses optical size 14 at weights 400–800. Fraunces uses optical size 110, weight 575, softness 42 and wonk 1.

### Type and directional signs

Distance fields generated with [msdfgen](https://github.com/Chlumsky/msdfgen).
The regular [TeX Gyre Heros](https://ctan.org/pkg/tex-gyre) outlines by the TeX Gyre project
are used under the [GUST Font License](assets/autumn/fonts/heros-GUST.txt).
D-DIN Exp © 2017 Datto Inc., via [typeface-d-din 0.0.67](https://www.npmjs.com/package/typeface-d-din/v/0.0.67),
[SIL Open Font License 1.1](assets/autumn/fonts/d-din-OFL.txt). Only the glyph artwork is distributed.
[Boltzmannstraße platform](https://www.openstreetmap.org/way/392233400), newspaper dispenser and route facts
© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0.
Photographs used for reference are linked in the [audit](docs/buildings/photo-audit.md).
