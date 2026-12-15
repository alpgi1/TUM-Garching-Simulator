# Batch 6: look B's ink outlines

How the ink lines of look B are built (backlog B1 and B2), what they cost, how to tune them, and what is still open.
Look B is look A (`?look=maket`) with the ink on top; the ink was built and checked on today's look (`?ink=1`), because
look A was built at the same time, so the colours need one more tuning pass once both are merged (section 6).

## 1. In short

- **Switch:** `&ink=1` (`STYLE.ink`, `src/look/style.js`). Look B is `?look=maket&ink=1`. Without the flag nothing of
  it runs: the post chain, the pre-pass and every material are the same as before (the tags are not even stored).
- **B1, the edge pass** (`inkPass` in `src/look/ink.js`): one full-screen pass on the pre-pass's depth and one new
  pre-pass target (`ink`, RGBA8: geometric normal, an id, a class). Mixed into the lit HDR scene before `traa()`, so
  TRAA smooths the lines like any other edge.
- **B2, ink inside the shaders** (`inkPanels`, `inkGlass`, `inkWindow`, `inkJoint`, `inkBarEdges` in `ink.js`, hooked
  into `kit.js` and `facade.js`): the panel joints, mullions, frames and window edges that the shaders draw from surface
  coordinates become the same ink, with the same distance fade as the inner lines.
- **Cost:** 25 texture reads per pixel in one extra full-screen pass, one extra RGBA8 target in the pre-pass, one extra
  HalfFloat target (the inked image that TRAA reads). One more draw call, no more triangles. Expected 0.6-1.2 ms at
  1920x1200 on an Apple M-series GPU (section 5); not measured, there is no GPU here.
- **Knobs:** every number is a uniform in `inkUniforms` (`ink.js`), live at `sim.app.post.nodes.ink` with `?debug`
  (section 4). `debug = 1` shows the lines alone: outlines and steep creases red, inner lines blue.

## 2. The edge pass (B1)

The pass reads the centre pixel and its neighbours one and two pixels away along x and y, plus two depth pairs five
pixels away.

- **Silhouettes from depth.** 1/z is linear across the screen on any plane. So the second difference of 1/z along a row
  (left + right - 2 x centre, relative to the centre: `gA + gB` with `g = 1 - iz(neighbour) / iz(centre)`) is zero on a
  flat wall or the ground, however grazing the view, and large where something stands in front of something farther
  away. This one test is the threshold that grows with distance and the grazing-angle term the backlog asks for; a long
  wall seen edge on or the ground at the horizon get no false lines. Only the nearer side draws, so a line sits on the
  object, not on what is behind it.
- **Creases and material edges.** Creases come from the geometric normal (`normalViewGeometry`, not the normal maps,
  which would draw every brick), material edges from the id. Both are drawn on one side only: the higher class wins, then
  the nearer pixel, then a fixed order of normals or ids. They fade where the surface is seen edge on.
- **Classes** (`INK`, written by the material): `none` (sky, mountains) draws nothing; `grass` draws nothing, and nothing
  draws a line against it; `foliage` draws only where a crown stands against something that is not leaves, never inner
  lines (no line around every leaf card); `ground` draws only against the sky; `hard` and `glass` draw everything;
  `hero` (player, bike) always draws, a little thicker, and does not fade with distance.
- **Thin parts.** A railing, a post, a bike rack far away is one to nine pixels thick, and two outlines plus the part
  itself would turn it into a black scribble. Where both neighbours lie farther away (one, two and five pixels out), the
  line keeps only a share (`thinKeep`, `thinKeep2`) and is at most one pixel wide.
- **Crowded inner lines.** Where a pixel has inner lines on both sides (louvres, slats, the MW's sun blinds far away),
  it keeps only a share too, so fine geometry turns into a calm grey instead of hatching.
- **Two fades.** Outlines fade from `near` to `far` down to `farKeep` and never vanish. Inner lines (creases, ids and the
  shader lines of B2) fade out from `nearDetail` to `farDetail`. Steep creases (60-80 degrees and more: a building's
  corners and roof edges) fade like outlines, so buildings keep their shape from far away and from the air.
- **Hand-drawn feel.** Width goes from `width` near the eye to `widthFar` by `thinFrom` metres, scaled to the screen
  height. Near lines (up to about 45 m) vary in width along their length (`pressure`) and now and then break off
  (`gaps`); both come from a noise anchored to the world, so they stay put when the camera moves and do not crawl.
- **Ink colour** (`inkTone`): a dark, slightly cool ink (`color`), mixed with a darker, more saturated version of the
  surface's own colour (`tint`, `darken`): blue-black on the hoodie, brown-black on the trunks, red-black on the Buren
  frames, as in Messenger. Lines are mixed into the HDR colour before TRAA, bloom and the grade.

Texture reads per pixel: 13 of depth, 9 of the ink target, 2 of noise and 1 of colour (25). Sky and grass pixels stop
after the first three (colour, depth, ink).

### The ink target

`inkOutput` (`ink.js`) is a node that the pre-pass's MRT gets as `ink` when `STYLE.ink` is on (`post.js`). When the
pre-pass builds a material it reads that material's tag (`inkTag(material, INK.x, id)`, kept in a WeakMap, not in
`userData`, which `Material.copy` turns into JSON). Untagged materials are hard surfaces with their material id. A
material's own `mrtNode` was not used: it would replace the colour output in passes without an MRT (the scene pass and
the shadow pass).

- RG: the geometric normal in view space, octahedral.
- B: the id: the kit surface (`inkTagKit`), the building (`inkTagFacade`, from the `aBid` attribute, so two LoD2
  buildings that share a wall plane get a joint), or the material.
- A: the class.

## 3. Ink inside the shaders (B2)

What the kit and facade shaders draw from surface coordinates (no buffer sees it) gets its ink where it is drawn.

- `kit.js`: `inkPanels` (panel joints of the panel and solar patterns as a line about one pixel wide, fading when the
  joints crowd closer than 4-10 px) and `inkGlass` (both edges of every frame bar, merging into one line when the bar is
  thinner than about three pixels; the glass's glow stops under the line).
- `facade.js` (the LoD2 buildings): `inkWindow` (an outline about a pixel wide around every window and the glass of a
  curtain wall), `inkJoint` (the panel joints of the panel style).

They darken towards the same `inkTone` and fade out with the inner lines (`inkDetailFade`); `shader` sets their
strength. The hooks are one or two lines each, behind `if (STYLE.ink)`, and the functions are separate from the
lighting code, which look A changes in the same files.

The player, the bike and the props get their lines from the edge pass (they have real geometry).

## 4. Knobs

All in `inkUniforms` (`src/look/ink.js`); with `?debug`, e.g. `sim.app.post.nodes.ink.width.value = 3`.

| Knob | Default | What it does |
|---|---|---|
| `width` | 2.4 | line width near the eye, in pixels of a 1000-pixel-high screen (scaled to the real height) |
| `widthFar` | 1.2 | line width from `thinFrom` on |
| `thinFrom` | 40 | metres by which lines reach `widthFar` (they start thinning at 6 m) |
| `near`, `far`, `farKeep` | 45, 450, 0.4 | outlines and steep creases: full strength up to `near`, `farKeep` from `far` on |
| `nearDetail`, `farDetail` | 22, 150 | inner lines and the shader ink: full up to `nearDetail`, gone at `farDetail` |
| `color` | (0.012, 0.016, 0.026) | the ink itself, linear HDR: dark, slightly cool |
| `tint` | 0.35 | how much of the surface's own hue the ink takes |
| `darken` | 0.07 | brightness of that hue relative to the surface |
| `depth` | 0.035 | silhouette threshold (relative jump of 1/z out of the plane) |
| `crease` | 0.16 | crease threshold, 1 - cos(angle): about 33 degrees |
| `edges` | 1 | strength of steep creases drawn to the outline distance (0: they fade like inner lines) |
| `thinKeep`, `thinKeep2` | 0.2, 0.5 | share of a line kept on parts one, and two or three, pixels thick (and where inner lines crowd) |
| `foliage` | 0.9 | strength of the crowns' outlines |
| `hero` | 1.2 | width factor for the player and the bike |
| `pressure` | 0.45 | width variation along near lines |
| `gaps` | 0.8 | how much near lines fade where they break off |
| `shader` | 0.85 | strength of the B2 lines |
| `debug` | 0 | 1: lines only, on white |

For thicker, more comic lines: `width` 3-3.5 and `widthFar` 1.5. For a calmer look: `pressure` 0.2, `gaps` 0.4. For
more distant ink: `farKeep` 0.5-0.6 and `far` 600.

## 5. Cost

Counted, not measured (no GPU here; the owner measures on a Mac with `?quality=fixed`, comparing `?ink=1` and `?ink=0`).

- **Draw calls and triangles:** one more call (the edge pass's full-screen triangle). The pre-pass draws the same
  objects; the MRT adds an attachment, not draws. At the reference views (1600x1000, WebGL 2), without and with ink: u6
  725 and 726 calls (6.4 M triangles), spawn 564 and 565 (6.0 M), air 663 and 664 (5.5 M).
- **Pre-pass:** one more RGBA8 attachment (9.2 MB at 1920x1200) and a few instructions per fragment (encode the normal).
- **Edge pass:** one full-screen pass. 25 reads per pixel, most of them `texelFetch` of neighbours (cache friendly),
  and about 400-600 arithmetic instructions on hard surfaces; sky and grass pixels leave early. At 1920x1200 (2.3 M
  pixels) that is roughly 0.4-0.8 ms on an M1/M2 GPU.
- **TRAA input:** without ink TRAA reads the scene pass's own texture; with ink it reads the inked image, which
  `convertToTexture` renders into one more HalfFloat target (18 MB at 1920x1200). The edge pass is that render, so it is
  not a second pass.
- **B2:** a few `fwidth` and `smoothstep` per fragment in the kit and facade shaders, only with ink on: under 0.1 ms.
- **Expected total:** 0.6-1.2 ms at 1920x1200 on an Apple M-series GPU, inside the 0.5-1.5 ms target. If it is too
  much, the cheapest cut is the offset-five thin test (4 depth reads) and the second pair scale (8 reads of depth and
  ink), at the price of wider lines on thin parts.

## 6. Hard cases, as checked

Screenshots: `docs/shots/b6-ink-01..08-*.jpg` with ink; `-without` versions of spawn, the MW entrance and the long
facade, same pose; `b6-ink-09`, `-10`: close-ups at twice the size, without and with ink side by side. Rendered on the
WebGL 2 backend in software (SwiftShader), 1600x1000, `?quality=fixed&dpr=1`, today's look (not look A).

| Case | Result |
|---|---|
| Long plain facades (MW north workshop, Physics I, LRZ) | no noise; the panel joints and the window band are drawn and fade calmly along the facade |
| Railings, fences, Buren frames, bike racks, the U6 canopy truss far away | one-pixel lines at most, no black scribbles; the truss reads as grey steel with a darker edge |
| Large glass (Galileo, MW and MI halls) | the outline and every frame bar of the kit glass are drawn; the panes stay light |
| Trees and grass | no lines on grass, none around leaf cards; trunks and branches outlined; crowns get only a faint outline where they stand against the sky or a wall (the leaf cards are too thin and broken for a clean crown line; see section 7) |
| Shimmer | a pair of frames 0.13 m and 0.15 degrees apart, with and without TRAA, shows the same lines in the same places; without TRAA the lines are aliased but stable. Moving shots could not be checked (software rendering is too slow for a live camera) |
| Distant buildings | outlines go to 1.2 px and `farKeep`; inner lines are gone by 150 m; steep creases keep the buildings' shape from the air |
| Player and bike | always outlined, a little thicker, in their own hue |

## 7. Open

- **Colours with look A.** `inkTone` takes its hue from the lit HDR colour of the surface: a darker, more saturated
  version of it (`darken` is relative to the surface's brightness), mixed with the fixed cool ink by `tint`. So it
  follows a brighter, warmer palette on its own. Once look A is merged, check the player's skin and white walls; for
  more coloured ink raise `tint` (0.5-0.6), for darker lines lower `darken`.
- **Crowns.** A Messenger crown has one bold outline around the whole crown. Our crowns are many alpha-cut leaf cards, so
  the edge pass sees only broken leaf edges, and drawing them all would be the scribble the brief warns about. A clean
  crown line needs blob crowns (backlog B3) or a crown mask in the ink target.
- **Painted things get no lines.** Kerbs and paths drawn into the ground raster, road markings and track decals are not
  geometry, so the edge pass does not see them; the ground's own shader could ink its borders the way B2 does for
  facades.
- **Transparent things** (clear glass railings, decals, tracks) are not drawn in the pre-pass and get no ink.
- **Hedges** (`props.js`) are untagged and count as hard surfaces: they get a hand-drawn outline and creases. If that is
  too much, tag them `INK.foliage`.
- **Lettering** on facades (the TUM name on MW) is real geometry and gets outlines; small letters turn bold. A class or
  id for signage could thin them.
- **Not checked:** the MI hall's interior glass, WebGPU (only WebGL 2 in software here), frame time, a camera in motion.
