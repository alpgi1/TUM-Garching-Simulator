# Batch 6: look A, the "Föhn model" (`?look=maket`)

A stylized look for the campus, built behind a switch next to today's look. It changes the light and the palette, not
the image: no filters, no outlines (those are look B's, `src/look/ink.js`), no posterising of the whole frame. The
models, signs, numbers and the hand-made detail stay as they are; how they are lit and coloured changes.

The aim: a bright, warm, cheerful model of the campus (Bruno Simon's portfolio, Townscaper, Messenger's sunny town). The
key contrast is a warm sun against cool shade: sunlit faces clean warm white to light cream, shade a luminous, fairly
saturated sky blue (never grey, never dark), fresh saturated greens, a deep clear blue sky, a few painted cumulus. One
calm tone per wall orientation. A first, muted "Föhn blue" version was judged far too bleak by the owner; the light
model stayed, the colours moved to the presets in `src/look/tones.js`.

## How to see it

| URL | what |
|---|---|
| `?look=maket` | look A, tone preset `sunny` |
| `?look=maket&tone=clean` | look A, tone preset `clean`: whiter sun, softer blue shade, calmer colours |
| `?look=maket&ink=1` | look A with look B's banded ramp and blob crowns (B3); the outlines come from the ink agent's work |
| (no `look`) | today's look, unchanged |

Parts of look A can be switched off one by one, to compare (all with `?look=maket`):

| option | what goes |
|---|---|
| `&clouds=0` | the painted cumulus and the cloud shadows |
| `&cshadow=0` | only the cloud shadows |
| `&bao=0` | the baked occlusion of the hand-made models and the painted wall foot of the LoD2 buildings |
| `&ao=1` | brings back GTAO (look A leaves it out) |
| `&glass=0` | today's glass (room tracing, sky mirror) on the models and the LoD2 walls |
| `&rim=0` | the rim light on objects |
| `&haze=0` | today's haze instead of the painted one |
| `&detail=0.45` | how much of the textures' contrast is kept (0 flat colour .. 1 all of it) |

Colours are chosen in one place, `src/look/tones.js` (ramp, ambient, families, sky, water, grade per preset). With
`?debug`, the live values are in `sim.app.maket`: `uniforms` (light, ambient colours, shade saturation, detail),
`clouds`, `sky`, `wind`, `variation`, and `paintRamp(stops)` with the stock `RAMPS` to try other ramps live.

## What was built, and where

| backlog | file | what |
|---|---|---|
| L1, L2, L16 | `src/look/maket.js` (new) | `MaketLightingModel`, a subclass of three's `LightingModel`. Direct: half-Lambert, times the sun's shadow (CSM) and the cloud shadow, looked up in a painted 64 x 1 RGB ramp. Indirect: a hemisphere ambient in three colours (sky above, light sky blue from the side, warm bounce from below), a little brighter on the sun's side and more saturated than the surface (`shadeSat` 1.3), so a green lawn in shade turns blue-green, not grey; times the material's occlusion. Extras: toon glint on smooth surfaces, a sky sheen on metals, a rim of sky light on objects. `maket(material, opts)` switches one material, `maketScene(root, opts)` every lit node material left. |
| L3 | `src/look/tones.js` (new) | The two presets, `sunny` and `clean`. |
| L3 | `src/look/palette.js` | Tone families (from the preset) (warm, cool, TUM blue, green, dark green, red, timber) and `familyColor()`: hue and saturation pulled to the family, lightness kept (mid tones a little). Signal colours (yellow, orange) and near-black and near-white keep their own. Greys take the family's hue with only a hint of its colour, so grey paving stays grey. |
| L3 | `src/look/kit.js`, `facade.js`, `ground.js` | Colours through the families; texture contrast, panel tones, weathering and normal maps scaled by `detail` (0.45). |
| L4, L5, L6 | `src/look/clouds.js` (new), `sky.js` | Painted sky in four soft bands (deep blue zenith, pale horizon). Painted cumulus in two rings around the sky (low on the horizon and a sparser one higher up): each cloud a row of round bumps on a flat base line, shaded base, bright top lit from the sun's side, drifting slowly; drawn in the sky's angles with hashes and distances, no noise. Cloud shadows from a separate flat noise layer drifting with the wind, a quarter of the sun at most (they do not match the painted clouds one to one). Painted haze as the scene's fog, lighter than today's near the campus. |
| L6 | `src/look/alps.js` | The Alps as painted layers: two tones per ridge, cool blue rock, lit snow, haze in four steps. |
| L7 | `src/look/kit.js` (`paintedGlass`), `facade.js` (`paintedGlassA`) | Glass: the painted sky gradient mirrored more at grazing angles, one dark flat tone per pane or room (some brighter), blinds on the LoD2 walls, a diagonal glint on about half the panes. The hand-made models trace a simplified room only near; the LoD2 walls never do. |
| L9 | `tools/bake/ao.mjs`, `tools/bake-ao.mjs` (new), `src/world/occlusion.js` (new), `models.js`, `kit.js` | Ambient occlusion baked per vertex (`npm run bake:ao`, 88 s): 24 cosine-weighted rays per vertex, 4 m reach, against all models, the LoD2 buildings near them and the ground. Stored in `data/pack/ao.bin.gz` (439 KB), in the unused fourth component of the models' `aKit` attribute; ambient term only, in three soft steps. LoD2 walls get a painted foot instead (darker ambient in the lowest 1.6 m). |
| L12, B3 | `src/world/trees.js` | Leaf colour: the picture's mean colour in the green family, with its contrast reduced. Crowns shade as 3-8 tufts (k-means on the leaf cards at load), with the ink as one blob. Impostors are rendered with the same colour and lit by look A. |
| L13 | `src/world/grass.js` | Blades take the ground's colour (palette and variation) at their root, are lit nearly straight up like the lawn below, and sway in the shared wind. |
| D10 | `src/look/variation.js` (new), `ground.js`, `grass.js` | Green variation at two scales (80-150 m yellow-green to blue-green, 10-20 m lusher and thinner), damp darker patches under every tree crown, dry strips along south walls; the damp and dry raster (2 m cells, 2 MB) is painted at load from the ground raster and the tree points. |
| D27 | `src/look/wind.js` (new) | One wind (direction, speed, strength, cloud speed) and `gustAt(p)`: the clouds drift with it, the grass and the crowns lean downwind with the same gusts. Exported for leaves and particles later. |
| L11 | `src/main.js` | No LUT: the ramp and the palette carry the colour. Look A sets the existing grade's saturation and vignette from the preset (sunny 1.05 and 0.10, clean 1.02 and 0.08). |

Shared code touched outside `src/look/`: `src/main.js` (marked block: variation raster, occlusion, GTAO default, grade
values, `maketScene`), `src/world/models.js` (occlusion into `aKit.w`, 1 when none), `src/world/grass.js`,
`src/world/trees.js`, `src/look/materials.js` (one `maket()` call), `package.json` (`bake:ao`). Every change is behind
`MAKET`; today's shaders are built from the same nodes as before.

## Tuning values

The colours are the presets in `src/look/tones.js` (sunny, the default, shown):

- Ramp (x = half-Lambert times shadow): 0.40 black, 0.46 (0.10, 0.05, 0.02), 0.52 (0.42, 0.26, 0.13) a warm
  terminator, 0.60 (0.72, 0.60, 0.45), 0.72 (0.92, 0.86, 0.75), 0.85 (1.03, 0.98, 0.89), 1.00 (1.10, 1.05, 0.96) cream.
  Ground in the sun at 11:00 sits near x = 0.73, a wall facing the sun near 0.94. With the ink, a banded ramp.
- Ambient: top (0.58, 0.76, 1.08), side (0.48, 0.66, 1.02), ground (0.44, 0.40, 0.30); sun side +12 %; shade
  saturation 1.3.
- Families (sRGB): warm #ebe4d8, cool #b9cad8, blue #2f73c4, green #6caa4e, dark green #3f7d39, red #d4583b, timber
  #c49a69; pull 0.3 (ground and grass 0.45). Texture contrast kept: 0.45.
- Sky: zenith (0.05, 0.20, 0.62), mid (0.20, 0.45, 0.90), horizon (0.62, 0.80, 0.96), haze (0.74, 0.84, 0.96); haze
  gain 0.75. Cumulus lit (1.16, 1.12, 1.04), base (0.62, 0.74, 0.96); low ring 10 places, 60 % filled, high ring 6
  places, 40 %.
- Rim 0.45 (objects 1, leaves 0.7), glint 0.6, sheen 0.35. Occlusion: 3 soft steps, strength 0.85; LoD2 wall foot 0.62
  at the ground to 1 at 1.6 m. Cloud shadow 25 %.
- Wind: towards (0.8, 0.6) (south-east), 4.5 m/s, strength 1.

## Cost

Frame time cannot be measured on this machine (no GPU; software WebGL). What changes per frame:

Removed in look A:

- the GTAO pass (half-resolution ambient occlusion and its blur) and its render targets;
- the environment light of every lit material (two prefiltered environment map reads per pixel) and three's physical
  BRDF (GGX specular, Fresnel), replaced by a ramp lookup, a few dot products and a smooth step;
- on the LoD2 walls: the room tracing behind every window and the sky radiance in the glass;
- on the models' glass: the room tracing beyond a few metres;
- in the sky: the physical sky radiance (replaced by a painted gradient).

Added:

- one read of the 64 x 1 ramp per lit pixel;
- two noise reads per lit pixel that receives shadows (cloud shadow);
- on sky pixels the cumulus (about sixty arithmetic operations, no texture reads); two noise reads and one raster
  read per ground pixel (variation);
- textures: the variation raster (1000 x 1000, RG8, 2 MB) and the ramp (64 x 1);
- download: `ao.bin.gz`, 439 KB, only in look A;
- at load: the variation raster (one pass over the ground raster and the trees) and the crown tufts (k-means over
  each archetype's leaf cards), together well under a second.

Draw calls and triangles are the same as today (no new meshes). Counted with `renderer.info` at 1600 x 1000 in
the reference views (software WebGL, `?quality=fixed`):

| view | today: calls / triangles | look A: calls / triangles |
|---|---|---|
| u6 | 558 / 6.49 M | 557 / 6.49 M |
| court | 590 / 5.13 M | 589 / 5.13 M |
| spawn | 564 / 6.02 M | 563 / 6.02 M |
| mw-entrance | 520 / 4.90 M | 519 / 4.90 M |
| mw-mi-path | 475 / 5.49 M | 474 / 5.49 M |
| mi-entrance | 486 / 4.41 M | 485 / 4.41 M |
| air | 663 / 5.55 M | 662 / 5.55 M |
| alps | 399 / 3.43 M | 398 / 3.43 M |
| trees | 577 / 5.63 M | 576 / 5.63 M |

The one call less is the GTAO pass. Textures: 94 instead of 95 (the GTAO target goes, the variation raster and the
ramp come), about 1.6 MB more texture memory in all. Shader cost could not be timed; by the counts above, a lit pixel
in look A does less work than today's (no environment reads, no GGX, no room tracing on the LoD2 walls), a sky pixel
about the same (painted gradient and cumulus instead of the physical sky), a ground pixel a little more (three
reads). Counts were taken in an earlier tuning state; the presets change colours only, not the work.

## Reference views

The poses in the brief were stale (from an older origin, they now point at the LRZ). These are on the U6, MW, MI line
(`sim.play([x, z], { yaw, pitch })`, `sim.go([x, z], { h, yaw, pitch, fov })`):

| name | pose |
|---|---|
| u6 | play [250, -232] yaw -62 pitch 5: the MW rotunda across the lawn with its columnar trees |
| court | play [195, -352] yaw -160 pitch 6: the MW's louvred round wing from the north square |
| spawn | play [261.5, -267] yaw -77 pitch -10: the manifest's U6 spawn |
| mw-entrance | play [224, -283] yaw -75 pitch 6 |
| mw-mi-path | play [130, -20] yaw 210 pitch 4: the footpath between the MW and the MI |
| mi-entrance | play [112, 70] yaw -90 pitch 6 |
| air | go [0, 330] h 230 yaw 0 pitch -40 |
| alps | go [250, -30] h 45 yaw 175 pitch 1 fov 40: looking south at the Alps |
| trees | play [150, -318] yaw 200 pitch 12: under the trees north of the MW |

Rendered with software WebGL (`?quality=fixed&dpr=1&webgl`), so without a GPU's exact look. Left or top: today;
then look A.

- `docs/shots/b6-look-01-today-sunny-clean.jpg`: u6, court and mi-entrance; rows today, `sunny`, `clean`.
- `docs/shots/b6-look-02-u6-lawn-and-mw-rotunda.jpg`, `b6-look-03-mw-north-square.jpg`, `b6-look-04-mi-entrance.jpg`:
  today and `sunny` side by side.

The other reference views (spawn, mw-entrance, mw-mi-path, air, alps, trees) were rendered in the first, muted
version only, which the owner turned down; they were not redone to save time.

## Open questions for the owner

- Which preset: `sunny` (warmer, more saturated) or `clean` (whiter, calmer)? Or in between?
- The lawn: as saturated as now, or a step calmer (the green family and the ground pull in `tones.js`)?
- The shade: this light blue, or more teal, or lighter still?
- Texture: 0.45 of the textures' contrast is kept. Flatter (Mapbox-clean) or more material?
- Clouds: the painted cumulus as now, more of them, or fewer? Cloud shadows (25 % of the sun) kept, or none?
- Glass: painted sky-blue glass with glints, or darker glass that shows rooms?
- GTAO is off in look A (cheaper, cleaner, but no contact shade at the feet). Keep it off?

## Not checked, and for later

- Frame time on a real GPU, and the WebGPU backend (only WebGL 2 through SwiftShader was rendered). Motion (wind,
  cloud drift, cloud shadows under TRAA) was not watched, only still frames.
- The ambient colours do not follow the time of day: other times than 11:00 (`?t=`) will look wrong in look A until
  they are tied to the sun's height.
- Props and street paint get look A's light but keep their textures' full contrast.
- LoD2 wall quads were not split; the baked occlusion covers the hand-made models only, the LoD2 walls get the painted
  foot.
- `npm run bake:ao` must be run after model changes (a changed model's occlusion is ignored, with a console warning);
  it is not part of `npm run bake` yet.
- When the owner has chosen, the old path goes (L16).
