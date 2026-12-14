# Visual quality: findings and the batch 2 rework

The first render (batch 1) was a correct model of the campus. It did not look like a place you would want to walk
around in. This document records why, what was changed in batch 2, what it costs, and what is still to do.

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
- **Shadows:** `CSMShadowNode`, 4 cascades of 2048², practical split, out to 1.8 km.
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

## 6. Next steps

In order of value:

1. **Frame rate.** Share the work the ground and facade shaders repeat between their colour, roughness, AO and
   normal functions (class lookups and noise are computed four times); branch on roof or wall instead of computing
   both; then automatic quality (resolution scale, shadow cascades, AO) that keeps 60 fps.
2. **Street furniture from OSM:** lamps, benches, bins, bicycle racks, bollards, hedges (CC0 models, instanced).
3. **Entrances:** canopies and doors at OSM entrance points, so ground floors read as ground floors.
4. **Near ground:** grass blades within a few metres of the camera, sharper path edges.
5. **Landmarks** (Atom-Ei, Galileo, MI slides) with their own models.
6. **Show the credits in the app** (the manifest already carries the attribution lines).
7. **KTX2 / Basis textures** to cut the texture download and GPU memory by about four times.
