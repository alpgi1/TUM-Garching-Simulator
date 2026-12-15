# Visual quality: findings, the batch 2 rework and batch 3

The first render (batch 1) was a correct model of the campus. It did not look like a place you would want to walk
around in. This document records why, what was changed in batch 2, what it costs, and what is still to do. Section 7
covers batch 3: frame rate, street furniture, entrances, path edges and grass.

## 1. What was wrong

| Area | Batch 1 | Why it read badly |
|---|---|---|
| Buildings | Flat palette colours, procedural windows, roofs cut flush with the walls | Every surface was one smooth colour: no material, no wear, no scale cues. Without parapets, copings or roof plant, the LoD2 blocks looked like extruded footprints. |
| Trees | 5 spheres (later one icosahedron) on a cylinder, one shape per kind | No branches, no leaves, no silhouette; every tree identical. |
| Ground | One colour per land-use class from a 1 m raster | Soft, blotchy edges up close; no texture, so nothing told the eye how far away anything was. |
| Light | Lambert with a hemisphere light, one 4096 shadow map, no post-processing | Flat contact areas (no ambient occlusion), aliased edges, a dull sky. |
| Distance | Fields stopped at the edge of the baked area under a gradient sky | A hard horizon with nothing beyond it; on a Föhn day the Alps are the defining view south of Munich. |

The main lesson: rendering features (shadows, post-processing) cannot make up for assets that carry no detail. The
biggest gains came from real materials on buildings and real tree geometry.

## 2. Renderer decisions

- **WebGPU renderer with node materials (three.js r187, `three/webgpu` and TSL).** All custom shading is written as
  node graphs on top of `MeshStandardNodeMaterial`, so it gets three's PBR lighting, shadows, fog and the
  pre-pass (normals and velocity) for free. Browsers without WebGPU should fall back to WebGL 2 through the same code;
  that path has not been tested yet.
- **Post chain:** a pre-pass writing normals and velocity, GTAO at half resolution (radius 1.2 m), TRAA for
  anti-aliasing, a light bloom, then a neutral tone map. Each part can be turned off from the URL (`ao=0`,
  `bloom=0`, `aa=none`) for testing.
- **Shadows:** `CSMShadowNode`, 4 cascades of 2048², out to 1.8 km. Batch 4a replaced the practical split by one made
  for a player on foot (22, 90, 380 and 1,800 m) and biases each cascade by its own texel size, see section 8.
- **Sky:** one analytic sky function colours the dome, lights the scene through a PMREM environment map (re-rendered
  only when the sun moves) and colours the haze, so distant buildings and the Alps fade into the same horizon colour.

## 3. What batch 2 built

### Buildings

- **Real surfaces.** Walls and roofs sample CC0 PBR textures (albedo, normal, ambient occlusion and roughness) from
  texture arrays. A palette-preserving blend keeps each building's own colour:
  `albedo = paletteColour × mix(1, texture / textureMean, keep)`. Brick and roof tiles keep their own colour.
- **Wall material by building style:** ribbon-window buildings get concrete or plaster, punched windows plaster or
  brick, curtain walls and halls metal, panel buildings concrete, houses plaster or brick. Each building is offset in
  the texture so neighbours never line up.
- **Roofs by kind:** flat roofs get gravel or a membrane, 22% of flat roofs are green (sedum), pitched roofs tiles,
  sheds metal. Roof roughness is at least 0.72, so flat roofs no longer glint white in the sun.
- **Parapets and copings (bake time).** Every outer edge of a flat roof gets a 0.55 m parapet: the wall carried up, a
  0.3 m metal coping on top and the inner face. Edges shared by two roof parts (steps between roof levels) get none.
  5,424 parapet edges in all.
- **Rooftop plant (bake time).** Air handlers, vents and stair or lift housings on flat roofs, about one per 260 m²,
  aligned with the roof's longest edge, kept 2.2 m from the edge and from each other, placed from a seeded random
  stream so every bake is identical. 920 units.
- Windows still come from the baked wall coordinates (six styles), now with recessed frames, interiors behind the
  glass, blinds and sky reflections.

Buildings grew from 37,038 to 78,782 triangles (1.12 MB gzipped for all 36 chunks).

### Trees

- **Eight archetypes grown at bake time with EZ-Tree** (MIT): medium and large oak, medium and large ash, a large
  aspen, a bush, medium and large pine. Every one has real branch geometry, CC0 bark with normal maps and leaf cards.
- **Three levels of detail:** full meshes within 40 m, a reduced mesh (fewer branch segments, a fifth of the leaf
  cards at twice the size) to 120 m, and crossed-card impostors rendered at load time beyond that.
- **Placement:** each of the 10,734 surveyed trees picks an archetype from its kind and height and is scaled to its
  real height; a share of broadleaf trees gets a warm autumn tint.
- **Wind** sways the crown by reach from the trunk, with a phase per tree.
- **Leaf shading:** crown normals (85% crown, 15% card) so a crown shades as one volume; leaves seen against the sun
  glow through (translucency). The crown normal is mirrored to the viewer's side when it faces away; without that
  the specular term turned crowns white when seen towards the sun.
- **Culling on the CPU** every frame the camera moves: a tree is drawn when its crown, or its shadow, is in view.

### Ground

- Ten CC0 surfaces (lawn, meadow, soil, woodland floor, paving slabs, pavers, asphalt, gravel, dirt, running track)
  mapped from the land-use classes. Where classes meet, the four nearest are blended by texture height, with a little
  noise so edges are not ruled. Anti-repeat: two offset samples per surface.
- Mowing stripes on sports pitches, crop rows on fields, moving normals on water.
- Ground roughness is at least 0.82 (water 0.1): no sun glare off lawns and paving.

### Sky and distance

- **The Alps.** A horizon profile is baked from AWS Terrain Tiles (zoom 9, 35 tiles): for 4,096 compass directions,
  the highest elevation angle out to 220 km, with earth curvature and refraction, in two layers (hills to 75 km, the
  main chain beyond). The browser draws two rings around the camera, raised a little for a Föhn day, with snow above
  2,250 m, ridges lit from the sun's side and the haze of their real distance (60-150 km). The highest point of the
  skyline is 0.9° high, 97 km to the south (2,635 m).
- **Farmland beyond the campus:** a shader patchwork of fields (about 150 × 280 m on a turned grid) — ploughed,
  stubble, winter crop, meadow — with crop rows, darker margins and the ground textures for detail near the edge.
- **Haze** raised to 1/18,000 per metre at ground level, thinning with height.

## 4. Cost

Measured on the development Mac (Apple M2, WebGPU), 14:30 on 15 October, drawing buffer 1920x1200 (1280x800 at
pixel ratio 1.5). "ms" is the median time from submitting a frame until the GPU is done, frames driven by hand
(`sim.bench`), so it includes CPU work.

| View | ms (p95) | ~fps | Draw calls | Triangles | without buildings | without trees |
|---|---|---|---|---|---|---|
| Street, facing the MW facade | 23.7 (28.2) | 42 | 374 | 3.81 M | 17.6 | 21.1 |
| Lawn, looking south | 19.8 (26.1) | 50 | 329 | 2.45 M | 16.6 | 17.7 |
| 90 m above MW, looking south | 22.7 (28.0) | 44 | 304 | 1.38 M | 18.8 | 21.5 |

The same five camera positions as the batch 1 screenshots, plus two more (`docs/shots/b2-*.jpg`; batch 1 numbers from
the same views in brackets):

| Shot | ms (p95) | Draw calls | Triangles | Batch 1 ms |
|---|---|---|---|---|
| `b2-01-spawn-u6-exit-a` | 21.0 (25.6) | 320 | 1.76 M | 4.39 |
| `b2-02-campus-aerial` | 24.4 (27.8) | 232 | 1.16 M | 7.50 |
| `b2-03-mi-aerial` | 26.2 (27.7) | 324 | 2.56 M | 7.32 |
| `b2-04-lawn-south-of-mi` | 23.5 (24.9) | 373 | 3.81 M | 4.81 |
| `b2-05-towards-atom-ei` | 19.8 (26.5) | 240 | 1.27 M | 4.23 |
| `b2-06-roofs-and-alps` | 22.1 (25.6) | 304 | 1.38 M | – |
| `b2-07-facade-near` | 26.8 (28.1) | 349 | 3.33 M | – |

Further checks in the street view:

- CPU time to submit a frame: about 7 ms (21 render calls per frame through the node system).
- Turning off GTAO, bloom and TRAA: 22.0 ms. Post-processing is not the cost.
- No shadow casters at all: 19.0 ms. Shadows cost about 4 ms, trees' share about 1.5 ms.
- Pixel ratio 1.0 instead of 1.5: 20.0 ms instead of 24.8 ms. The frame is not limited by pixel count alone.

So batch 2 costs three to five times batch 1 (4-8 ms). It runs at 37-50 fps at this resolution on this machine. That is
below the 60 fps target. The remaining cost is mostly in the scene shading: the facade and ground shaders do a lot of
work per pixel, and parts of it are computed more than once (see the next steps). Real frame rate through
`requestAnimationFrame` could not be measured this time, because the page was in the background.

Download: 3.7 MB of baked data (buildings 1.12 MB, tree models 1.8 MB, Alps profile 65 kB, the rest terrain,
ground and tree positions) and 17.6 MB of textures (ground 9.2 MB, facades 5.2 MB, bark 2.4 MB, leaves 0.96 MB),
all 1024² JPEG (PNG for leaves).

## 5. Lessons recorded for later batches

- **Never use `DynamicDrawUsage` for instance data in the WebGPU renderer.** Such attributes are uploaded again on
  every draw (shadow passes included). Use static buffers and `addUpdateRange` plus `needsUpdate` when they change.
- **`InstancedMesh` keeps the previous frame's matrices for motion vectors.** When the culled set of instances
  changes every frame, the slots no longer match and TRAA smears. The trees use `InstancedBufferGeometry` with their
  own attributes and write `positionPrevious` themselves.
- **TSL:** `If` only works inside `Fn`; a `Fn` returns one node, so separate outputs (colour, roughness, normal)
  need separate functions.
- **`renderer.info.render.calls` is a running total**, not per frame; use `drawCalls`.
- GPU timestamp queries are not reliable on this machine; measure from submit until `onSubmittedWorkDone`.

## 6. Next steps after batch 2

Items 1 to 4 were done in batch 3 (section 7). In order of value:

1. **Frame rate.** Share the work the ground and facade shaders repeat between their colour, roughness, AO and
   normal functions (class lookups and noise are computed four times); branch on roof or wall instead of computing
   both; then automatic quality (resolution scale, shadow cascades, AO) that keeps 60 fps.
2. **Street furniture from OSM:** lamps, benches, bins, bicycle racks, bollards, hedges (CC0 models, instanced).
3. **Entrances:** canopies and doors at OSM entrance points, so ground floors read as ground floors.
4. **Near ground:** grass blades within a few metres of the camera, sharper path edges.
5. **Landmarks** (Atom-Ei, Galileo, MI slides) with their own models.
6. **Show the credits in the app** (the manifest already carries the attribution lines).
7. **KTX2 / Basis textures** to cut the texture download and GPU memory by about four times.

## 7. Batch 3: frame rate, street furniture, entrances, grass

### Frame rate

Profiling the four reference views (street facing the MW facade, 230 m above the campus, the lawn near a facade,
the spawn point) showed two costs that had nothing to do with what is on screen:

- **Procedural noise.** MaterialX Perlin noise (`mx_noise_float`) in the facade and ground shaders was expensive. It
  is replaced by a 256² RGBA tiling gradient-noise texture with mipmaps (`src/look/noise.js`): four independent
  channels, one texture read instead of a few hundred instructions.
- **Work repeated between material inputs.** Three's node system does not share nodes between separate material
  inputs (`colorNode`, `roughnessNode`, `metalnessNode`, `iorNode`, `emissiveNode`, `aoNode`): each one rebuilt the
  shared graph, so the facade's window and room logic ran about six times per pixel. Now the colour function
  computes everything once and writes the other outputs into `property()` nodes, which the other inputs read. This
  works because the colour input is built first. The ground does the same for roughness and AO. The normal is built
  in a separate sub-build and keeps its own graph (passing it through a property was correct but slower: 17.6 against
  16.5 ms).

| View | Batch 2 ms | Noise texture | Shared outputs |
|---|---|---|---|
| Street, facing the MW facade | 21.0-23.7 | 17.7 | 16.5-16.8 |
| 230 m above the campus | 26.2 | 18.2 | 15.8-16.1 |
| Lawn near a facade | 26.8 | 21.9 | 18.4-18.7 |
| Spawn, U6 exit A | about 21 | 17.8 | 15.3-15.6 |

Same machine and resolution as section 4 (1920x1200, `sim.bench`, CPU and GPU time in series). With those changes
the real frame rate through `requestAnimationFrame` was 60 fps (display-capped) at all five checked views.

**Automatic quality** (`src/look/quality.js`) keeps it there on slower machines or heavier views. It averages frame
times over 1.5 s windows (the mean, because vsync makes frame times bimodal at 17 or 33 ms and a median never
moves), steps the pixel ratio down by 0.25 when the mean is above 17.8 ms, and steps up again after 6 s below
17.0 ms. A step up that is undone within 4 s blocks the next one for 20 s, doubling each time. It waits 3 s after
start, ignores hidden pages and long stalls, and stays between 0.75 and the `?dpr` limit (default 1.5).
`?quality=fixed` turns it off for measurements.

### Street furniture and hedges

`tools/bake/props.mjs` reads OpenStreetMap points and lines, places and turns them at bake time, and writes a 40 kB
pack:

| Kind | Count | Placement |
|---|---|---|
| Street lamps | 801 | arm turned towards the nearest path |
| Benches | 196 | seat facing the nearest path; areas drawn as benches get one at their middle |
| Waste bins | 193 | – |
| Bicycle stands | 918 | rows along the nearest path, half the `capacity` tag (default 8); parking areas fill their longest side |
| Picnic tables | 46 | – |
| Hedges and low walls | 315 segments, 2,448 m of them hedge | hedges 1.1-1.6 m high with rounded tops, walls 0.9 m |

Nothing is downloaded: every piece is modelled in `src/world/props.js` from a few primitives (an LED street lamp,
a bench with concrete legs and timber slats, a bin, a Sheffield stand, a picnic table), with colour, roughness and
metalness per vertex. Each kind is one instanced, indexed mesh, so one draw call per pass. The first version had
2.1 M triangles; dropping rounded edges where they cannot be seen and lowering segment counts brought that to
0.69 M, and welding the merged parts (`mergeVertices`) to about a third of the vertices. Hedges are box strips pushed
in and out by noise, with a leaf pattern projected from the side each face points to and darker hollows and feet.

### Entrances

214 OSM entrance nodes are moved onto the nearest LoD2 footprint edge within 3 m (OSM outlines are often a metre or
two off) and turned to face out of it; courtyard walls face into the courtyard. Each gets a glazed door with a frame
and a threshold; the 54 tagged `entrance=main` also get a canopy at 3.2 m.

### Path edges

The ground cover raster is 1 m per cell, and picking the nearest cell's class drew paths and lawns with 1 m stair
steps. Each corner's weight is now the summed bilinear weight of every corner of the same class
(`pickClass` in `src/look/ground.js`): a class that holds three corners rounds off the fourth, so edges run diagonally
across cells. Same cost.

### Grass

`src/world/grass.js`: blades of grass within 17 m of the camera, in two layers that wrap around it. A blade sits at
the one world position inside its square that matches its own root modulo the square's side, so a given spot of lawn
always shows the same blades while the camera walks.

- Inner layer: 16 m square, 160 blades per m², full size up to 5.5 m, gone by 8 m.
- Outer layer: 34 m square, 36 blades per m², slightly wider blades, fading in from 5.5 to 8 m and out from 12 to 17 m.
- 82,576 blades of 5 vertices and 3 triangles. Grass fades away as the camera climbs.
- The vertex shader finds the ground class with the same edge rule as the ground shader, so grass stops where the drawn
  lawn stops. Lawns, pitches (shorter) and meadows (taller) are covered evenly; woods and scrub get sparse tufts. The
  ground height comes from the terrain grid at the ground mesh's spacing.
- Blade colours come from each class's ground colour (darker at the root, lighter at the tip, with dry patches), so the
  blades add depth without changing the lawn's colour. Wind is a slow gust field plus a quick ripple.
- Blades outside the view or beyond reach exit before their 16 texture reads (blades are stored in order of their
  1 m cell, so neighbouring vertices take the same branch).

### Cost

The last measurements were taken with the screen asleep. The browser then throttles `requestAnimationFrame` to about
1 fps, although the page reports itself as visible, and the GPU runs slower: the same views took 20-22 ms without the
new objects, against 15-18 ms earlier the same day. Absolute numbers from that run are not comparable with the tables
above, so the new objects were measured as differences, on and off alternately, at a fixed pixel ratio of 1.5:

| Change | Cost |
|---|---|
| Street furniture, hedges and entrances | +0.1 to +1.7 ms at ground level, +0.4 ms from the air |
| Grass | about +1.2 ms with lawn in view; all of it vertex work |
| Path edges | none measurable |
| Together | +1.7 to +3.8 ms (runs vary by about 1 ms) |

On top of 15-19 ms this puts some ground-level views above 16.7 ms, where automatic quality lowers the pixel ratio
to 1.25. The real frame rate with everything on is still to be measured with the screen awake.

Shots: `docs/shots/b3-*.jpg`.

### Lessons

- **Material inputs do not share work.** Compute once in the colour function and hand the other outputs over through
  `property()` nodes. Check the result with `renderer.debug.getShaderAsync(scene, camera, mesh)`.
- **`If` inside `Fn` in a vertex shader is a real branch:** nodes created inside the callback are emitted inside it.
  Texture reads in the vertex stage become `textureSampleLevel(..., 0)`; float heights are read with `textureLoad`.
- **Weld merged parts.** `toNonIndexed` before `mergeGeometries` (needed when parts mix indexed and non-indexed
  geometry) triples the vertex count; `mergeVertices` afterwards undoes it.
- **Measure with `?quality=fixed`**, and compare on and off alternately in the same run. A sleeping screen slows
  everything without changing `document.visibilityState`.

### Next steps

1. **Measure the real frame rate** with everything on and the screen awake (done in batch 4a, see section 8). If ground views drop below 60 fps at
   pixel ratio 1.5, thin the outer grass layer or look up class and height per 1 m cell instead of per vertex.
2. **Doors and entrances:** the door glass reads as black; give it reflections and a hint of the lobby behind. Only
   214 entrances are mapped; infer one per building on the side facing the nearest path where OSM has none.
3. **Landmarks** (Atom-Ei, Galileo, MI slides) with their own models.
4. **Show the credits in the app.**
5. **KTX2 / Basis textures** to cut the texture download and GPU memory by about four times.
6. **Time of day:** the street lamps already have light panels; switch them on at dusk.

## 8. Batch 4a: the player

- **Shadows near the player.** With the practical split the nearest cascade was 577 m wide: 28 cm per texel, with a
  depth bias of 1 m. The player's legs had no shadow, and the shadow of the body lay beside the feet. The new split puts 2.7 cm per texel around the player. Biases follow the texel size (1.6 texels along the
  normal, 0.6 in depth). It costs nothing: 35 to 46 draw calls fewer, because the near cascades hold fewer objects.
- **The cascades are cut for the widest view** (68°, at a run), once and on resize, so a sprint does not recut them.
- **The hoodie is a shader, not a texture.** Colour, knit, seams, ribbing, pocket and drawstrings come from the rest
  pose position; only the two prints are an image (a 2048x1024 mask). One draw call, 0.1 to 0.4 ms.
- **Measure against the previous batch side by side.** The same page took 18.7, 22 and 60 ms per frame within half an
  hour, while other programs used the GPU. Only the previous batch, served on a second port and measured in turns
  within the same minute, gave a dependable difference.

## 9. Batch 5a: hand-made models and a sharper ground

- **The ground raster is 0.5 m and stores the distance to each cover's edge**, so edges stay straight and sharp at any
  angle. Strips narrower than a cell still break into blobs: kerbs, steps and the forecourt's edges are geometry.
- **One material for all hand-made models** (`src/look/kit.js`, surfaces in `src/look/kitmaterials.js`). Exposed concrete
  was brown and stained under the U6 roofs; it is now `#d4d3cd` with a fine, faint texture (scale 2.4, strength 0.22), and the
  light bounced from the sunlit ground (`skyMaterial`, `src/look/sky.js`) is less warm (0.1, 0.095, 0.085 instead of 0.12, 0.1, 0.07).
- **The WebGL 2 fallback needs integer attributes marked** with `gpuType = THREE.IntType`. Without it, attributes that the
  shader reads as integers are bound as floats, WebGL refuses the draw and no LoD2 building appears. WebGPU ignores the flag.
- **A headless browser can check the look.** Chromium without a GPU loses the WebGPU device, but `?webgl` renders in software,
  slowly but faithfully enough to compare shapes, ground covers and materials with photos. It says nothing about frame time.
- **Cost: not measured yet** (see `docs/buildings/next-steps.md`).

## 10. Outdoor textures at player height

What was wrong, seen from 1.7 m: the made setts, blocks and slabs were clean and identical, with even joints and no
stone grain; asphalt was a flat grey felt; the plaster source was in fact mossy dirt; the concrete repeated its rust
spots every 2 m; the timber was plywood stretched to 2.4 times its size; bark was stretched and mirrored by EZ-Tree's
texture coordinates, so trunks looked like wood grain; several layers were at the wrong scale; the loose-ground
anti-tiling changed only per 14 m region, and laid stones had none.

- **Real sizes.** Every layer's `tile` is the size Poly Haven or ambientCG gives for the scan: gravel 2.25 m, park dirt 3 m,
  concrete 2.3 m, asphalt 1.25 m, plaster 1.8 m, timber 1 m. Bark repeats at the scan's size along the branch and a
  whole number of times around it (`src/world/trees.js`, `barkCoords` rebuilds the coordinates from the ring geometry).
  At real size the furrows are fine, so the bark normal is doubled; most trunks stand in their crown's shade.
- **New sources (CC0):** ambientCG Asphalt015, Poly Haven white_stucco_02 (plaster), okoume_veneer (timber, turned so the
  grain runs up), concrete_wall_008 (fair-faced concrete, used for LoD2 concrete walls), ambientCG Bark005 (hornbeams).
  `tools/textures.mjs` gained `turn` (90 degrees), `sat` and `light` (saturation and lightness) per layer; the
  hornbeam bark is desaturated and lightened to its silver grey.
- **Made stones** (`tools/made.mjs`): each stone has its own tilt, uneven top, chipped edges, worn lighter rims and
  granite or concrete grain; joints hold sand, grit and some moss. `darksett` is a dark grey granite sett for the MI
  square and Galileo's court: a new ground class (index 20) and texture layer, both appended at the end.
- **Anti-tiling** (`src/look/ground.js`): loose covers mix a second sample turned by 1.07 rad and scaled by 0.83, blended
  by slow noise in a way that keeps the contrast; laid stones give every row of stones a random row of the texture,
  shifted by whole stones, so the bond stays right. Samples use explicit gradients so the shuffle leaves no seams in the
  mip level. Asphalt, parking and paths darken a little along their edges (gutters), and hard ground gets broad stains.
  Kit panels (`src/look/kit.js`) shift the texture per panel, so veneer panels no longer repeat one figure.
- **Memory:** normal and ORM arrays are two-channel (RG8, z rebuilt in the shader; ORM's blue was unused), which saves
  more than the two new layers cost: ground and facade arrays 336 to 245 MiB with mipmaps, all textures with bark
  384 to about 309 MiB. Download 16.9 to 18.8 MB. 2048-pixel layers would help only within about 2 m, at four times the memory.
- **Cost not measured.** The ground keeps two fetches per map but adds rotation, a hash per stone row and one more noise
  fetch for the stains; check the frame time on a real GPU.

## 11. Street furniture, second version

The first furniture (section 7) was boxes with flat colours. It is now modelled after what stands on the campus: one walk of
street photos on Panoramax (2021) across the plaza and the bus loop, the photos of the MI forecourt, and the OpenStreetMap tags
(176 of 256 benches have no backrest, 171 are of wood, 36 of concrete or stone; bicycle parking is mostly `stands`).

| Kind | Count | What it is now | Triangles near / far (before) |
|---|---|---|---|
| Lamp | 801 | a slim grey column light, 4.23 m, Ø 114 mm, 0.5 m opal head, domed cap, service door; no arm | 268 / 48 (212) |
| Bench | 117 | the campus bench: seven timber slats on a 2 m concrete beam, no backrest | 352 / 24 (336) |
| Bench with backrest | 67 | timber slats on two anthracite flat-steel frames (`backrest=yes`) | 880 / 48 (336) |
| Concrete bench | 17 | a bare concrete beam, as at the bus loop (`material=concrete` or `stone`) | 44 / 12 (336) |
| Bin | 198 | a galvanised 50-litre bin on a flat post, the liner folded over the rim | 492 / 44 (126) |
| Bicycle stand | 1,022 | a galvanised Sheffield stand of 48 mm tube with bent corners, set into the ground | 300 / 56 (192) |
| Picnic table | 47 | five top planks, two benches of two planks, crossed legs, all with gaps | 748 / 60 (108) |

- **Edges catch the light.** A bevelled box (`bevelBox`, 44 triangles) has a chamfer along each edge whose corners take the
  normals of the faces they join, so it shades like a rounded edge. Tubes are swept along bent paths; turned parts are lathes.
- **One material, finishes per vertex** (`propMaterial`): colour, roughness, metalness and a finish. Timber and concrete take the
  facade set's `timber` and `concrete` layers (colour and normal map, texture coordinates in metres along the grain); concrete keeps
  to a band of its texture without formwork joints. Galvanised steel gets spangles and patchy gloss from the noise texture, powder
  coat a faint orange peel. Timber is weathered silver grey, some pieces newer and browner. Every piece is grimier at its foot.
- **Two levels of detail and culling**, the way the trees do it: each kind is a mesh with instanced geometry, refilled from the
  pack with what is in view (or throws a shadow into it) when the camera moves, full detail within 38 m. Before, every piece was
  drawn in every pass: 463,000 triangles. Now 9,000 to 52,000 at ground level and 93,000 from 230 m. The refill costs about
  0.13 ms of CPU per moving frame; there are 7 to 10 furniture draws per pass instead of 5. Near bicycle stands now cast shadows.
- The bake tells the three benches apart (`tools/bake/props.mjs`); a pack from before still works and shows the campus bench.
- Low walls are textured concrete. Collision footprints follow the new shapes (`PROP` in `src/player/collision.js`).
- **Not measured on a GPU yet.** Shots from the WebGL 2 fallback only.


## 12. Glass that mirrors the sky

Large glass read as dark grey in every 5b comparison, where the photos show sky and clouds. The physical reflection was
there, but the environment map is a light source: a sky half-way to grey and 1.3 times as bright, blurred by the PMREM. At
the 9 % reflectance of coated glass that gives a dull grey.

- **Glass now mirrors the visible sky** (`skyRadiance` from `src/look/sky.js`, without the sun disc) along the reflected
  ray, as emission, on top of the physical reflection: the kit's glass (`src/look/kit.js`) by the surface's `mirror`
  (0.14 unless given; Galileo's coated windows 0.25, MI's hall 0.2), the LoD2 facades' windows (`src/look/facade.js`) by
  `facadeUniforms.glassMirror` (0.14). The room behind dims by as much.
- **Towards and below the horizon** the mirror darkens to 28 %, for the trees and buildings that stand there; glass seen
  from above (roofs) shows the zenith's blue, glass at eye level the darker band.
- **Far away** the LoD2 facades' average pattern takes the horizon colour at the same share, so windows do not change
  brightness where the pattern gives way to its average.
- **Cost:** the sky function (a few powers and a dot product) only runs on glass pixels, inside a branch. Not measured on a GPU.
- Still missing: clouds (the sky has none) and reflections of the buildings opposite.

## 13. The map (batch 4b.1)

The map should read like a good printed campus map in the "Föhn day" light: warm paper, soft greens, sand-coloured named
buildings with a short shadow to the lower right, one accent (TUM blue) for the player, the U-Bahn and what is chosen.

- **Two layers.** The base (`src/ui/map/paint.js`) is painted per pixel from the 0.5 m ground raster with the edge
  distances of `src/look/ground.js`, so cover edges stay straight at any zoom; kerbs (paving against green) and banks are
  thin darker lines, 0.7-1.6 px by zoom; tree crowns from the tree pack are soft discs with a small shade to the lower
  right. Everything that has to stay upright or sharp is drawn per view (`vectors.js`): building shadows, roofs and
  canopies (dashed) from a 64 m grid index of the footprints, street names, the U6 and MyRadl symbols, labels.
- **Palette** (`MAP_COLORS`): paper `#f3f0e9`, lawn `#cfe0ae`, wood `#b4cd97`, field `#ebe7cf`, paving `#f1eee7`,
  asphalt `#d6d6d3`, water `#a8cee3`, tartan `#e7ab95`; named buildings `#eadcc2` with a `#988670` edge, other roofs
  `#e1dbd0`. Lighter and less saturated than the 3D ground, as on a printed map, with the same hues.
- **Labels never overlap.** By tier, then by size: on the building when the name has 8 px of roof on either side
  (the plan's 1.5 times kept "Atom-Ei" off its own egg), else eight places around it, then eight further out with a leader.
  Another place's label point is kept clear when possible (Atom-Ei's name off the FRM II hall). Names wrap at a space or
  after a hyphen ("U6 Garching-" over "Forschungszentrum"). Street names in italic at 0.62 opacity from 1.5 px/m, once
  per 250 m, on a straight run, upright. `npm run check:map` checks for overlaps at 1, 2 and 4 px/m (61 views).
- **Tiles.** The browser paints the base as 256 px tiles at 1, 2, 4 and 8 px/m: level 1 for the whole map box (1870 x
  1814 m, 64 tiles, 17 MB) while the campus loads; finer ones when a view needs them, within 4 ms (minimap) or 10 ms
  (full map) per frame, the coarse tile standing in. At most 96 fine tiles are kept (25 MB).
- **Minimap**: 176 px, 180 m across (260 m on the bike), heading-up by default (N for north-up), compass rim with N in
  blue, bearing and place under it. It redraws only when the player moved half a pixel or turned half a degree, at most
  30 times a second.
- **Full map**: the 3D view stops while it is open (one frame stays behind the blur), so the map costs less than playing.
  The chosen place gets a blue rim and a pale blue roof (`#dbe6f2`); a spot gets a pin.

**Cost** (headless Chromium, software rendering, CPU only; not measured on a GPU):

| What | Time |
|---|---|
| Painting the base during loading (64 tiles) | 350-380 ms |
| A minimap redraw, after the first (pixel ratio 1 and 2) | 0.2 ms median, 0.4-0.5 ms 95th percentile |
| The first minimap redraw (text widths, fine tiles at pixel ratio 2) | 15-32 ms, once |
| Minimap redraws while running 8 s | 60 redraws, 0.5-0.7 ms each |
| A fine base tile (256 px) | about 5 ms (Node) |
| The full map's vectors, 1264 x 890 px | 1.5-7 ms |

Measure on the Mac: the full map while dragging at pixel ratio 2 (the software canvas stalled once for 0.7 s when two
new tiles were drawn; a GPU canvas should not), and loading time with the map (about +0.4 s).

## 14. The MyRadl bike (batch 4b.2)

The bike should be recognisable as a MyRadl Classic from a few metres in the "Föhn day" light, without any of the brand's
lettering: a silver step-through frame, black rims and mudguards, the black rear-wheel panels with their blue inserts,
the black basket with its blue front panel. Shot `b4b2-08` holds the dossier's 19
side-view points (`docs/plans/4b-myradl.md`, measured from press photos) over the model, seen square from the left.

- **Built in code** (`src/world/bike.js`), like the street furniture: tubes swept along curves (frame, fork, stays, bars,
  basket wires), lathed parts (hubs with the finned roller-brake drums, rims, the bell, the lamps), extruded outlines with
  an inset (the panels, the chain guard), and the mudguards as curved strips. Each vertex carries its finish:

  | Finish | Colour | Roughness | Metalness | Used for |
  |---|---|---|---|---|
  | silver | `#c4c6ca` | 0.38 | 0.3 | frame (painted aluminium; at metalness 0.6 it took the dark sky in shade and read black) |
  | black | `#26272a` | 0.6 | 0 | mudguards, fork, basket, panel frames, cockpit |
  | blue | `#0a34bc` | 0.35 | 0 | panel inserts, basket panel, down-tube stickers |
  | rubber | `#1c1c1e` | 0.85 | 0 | tyres and grips; the tyres' reflective stripe `#bdbdbd` |
  | rim | `#2a2b2e` | 0.4 | 0.35 | rims |
  | alloy, spokes, chrome | `#c8cacc`, `#b9bcbf`, `#d4d6d8` | 0.15-0.35 | 0.85-1 | hubs and drums, spokes, bell |
  | satin, white, red, solar | | | | saddle, white strips and labels, rear light, the solar panel in the basket floor |

- **One skinned mesh, one draw call.** Seven bones: root, fork (turning about the 69° steering axis through the crown),
  front wheel (on the fork), rear wheel, crank, pedals (counter-turned so they stay level). The vertices are bound rigidly
  to one bone each. Two levels of detail: 6,278 triangles near (black parts 2,100, hubs and drums 780, tyres, rims and
  stripes 1,544, frame 456, spokes 288), 471 beyond 38 m.
- **What the material hides** (a kind per vertex; `maskNode` with interleaved gradient noise that changes every frame, so
  TRAA turns the dither into a blend, in the main and the shadow pass alike): the spokes fade out and a faint disc in each
  wheel fades in between 2.5 and 4 m/s, so spokes never strobe; the kickstand is down when parked and folded up when
  ridden; the whole bike dissolves away and back in 0.4 s when it is called; the lettering decal shows only where its
  texture is opaque, and the default texture is empty.
- **Brand: option A.** No wordmark, logo, QR plate text or fleet number. The down-tube stickers are blank blue and white
  shapes where the real ones are. `bikeDecals(texture)` swaps a lettering texture in without touching the model.
- **Parked bikes** at the stations are posed once on the CPU (`parkedGeometry`: skinned, leaning 8° on the stand, the
  wheels and cranks at random angles, the folded stand and the spokes' disc dropped) and merged per station with its white
  outline (0.1 m strips laid on the ground) and, at the U-Bahn, the plain grey stele: one mesh per station and level of
  detail, so one draw call per station in view. U-Bahnhof (3 bikes and the stele) is 18,430 triangles near and 1,477 far;
  Campus West (5 bikes) 30,598 and 2,343.
- **The rider** sits on the saddle point with the hips, bends the back 12° forward (20° sprinting) and lifts the neck and
  head back up to look ahead; the feet are on the pedals with the toes dipping through the downstroke; the hands hold the
  grips, fingers curled, through a two-bone arm solve like the legs'. The bars sit 3 cm higher than measured, for the
  student's short arms. Out of the saddle (sprinting below 4.2 m/s) the hips rise and the bike rocks ±4° with the cranks.
- **Camera on the bike**: 4.6 m behind, 0.3 m higher, FOV `66 + 12·smoothstep(2, 7, v)`, a look into the turn of up to
  0.35 rad, a shake on a crash. The shadow cascades are cut for 78° while riding and for 68° on foot.
- **Tyre tracks**: a ring of 4096 quads (one draw call, 0.065 m wide, one every 0.3 m per wheel) that multiplies the ground
  under it by a tint: green-brown on grass (0.7 strong, 2 minutes), grey on gravel and dirt (0.5, 10 minutes), fading
  towards the tyre's edges and with age. Only the quads written since the last upload are sent (`addUpdateRange`). The
  mesh is transparent, so it never enters the pre-pass that writes motion vectors, and a reused slot cannot smear. Long
  grass blades cover part of a track; there is no trample.

**Cost** (headless Chromium, software rendering, and Node; CPU only; not measured on a GPU):

| What | Cost |
|---|---|
| The bike's physics, 2 steps of 1/120 s (Node, `npm run check:ride`) | 57-70 µs a frame |
| The rider's pose, `avatar.ride` (headless page) | 187 µs a frame |
| A whole update: riding / walking (headless page) | 480 / 258 µs |
| The bike's and the stations' level-of-detail switch | 0.4 and 1.3 µs |
| Draw calls added | the bike 1, the tracks 1, each station in view 1; the bike and the stations also cast shadows |
| Triangles | the bike 6,278 / 471; a station 1,500-31,000 by bikes and distance; tracks up to 8,192 |

Lessons:

- A value divided by its own absolute value after interpolation is ±1 everywhere: the tracks' fade across the tyre was
  zero on every pixel until the side (-1..1) and the strength went into separate attribute values.
- The renderer empties an attribute's update ranges once it has sent them. Clearing them on every update loses all but
  the last update's quads when several updates come before one frame (`sim.ride`, a slow frame): grow one range until it
  has been sent.
- The first `requestAnimationFrame` time can be earlier than a `performance.now()` taken just before: clamp the step at 0.
- Painted aluminium wants low metalness: a metallic frame mirrors the sky's dark top half in shade.
