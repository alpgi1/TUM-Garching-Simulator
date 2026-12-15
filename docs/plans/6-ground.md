# Batch 6: small ground detail, as built

The small things on the ground that tell a real campus from a clean model: manhole covers, gully grates, cracks,
patches, chewing gum, oil, tyre marks, old road paint, October leaves and worn grass. Backlog ids D1-D8
(`docs/BACKLOG.md`). They do not depend on the look: they show in today's look and are drawn as clean shapes in the
palette's colours, with each kind's tint in one table (`TINT` in `tools/decals.mjs`), so the stylized look can recolour
them in one place.

## 1. In short

- **Placement by rules kept as data** (`tools/sites/ground-detail.mjs`): every spacing, density, size and opacity is a
  number there, so photos of the real campus can correct them without code changes. All random choices come from
  seeded generators: a bake always gives the same campus.
- **One bake step** (`tools/bake/detail.mjs`, `npm run bake:detail`, a few seconds; also the last step of `npm run
  bake`) reads the baked packs (ground raster, terrain, kerbs, trees, furniture, places) and the cached OpenStreetMap
  answer, and writes `data/pack/detail.bin.gz` (0.47 MB): 5,153 decals and two masks at 1 m (leaves, wear).
- **One decal atlas** (`tools/decals.mjs`, `npm run decals`): six CC0 photoscans from ambientCG (covers and a gully
  grate, cleaned and recoloured) and twelve tiles drawn in code (cracks, sealed cracks, patches, gum, oil, tyre marks,
  a slot drain, eight leaf sprites), plus a tiling leaf litter whose alpha holds each leaf's rank.
- **In the browser:** decals as one mesh with one material (`src/world/decals.js`); leaf litter and worn grass inside
  the ground shader (`src/look/grounddetail.js`, called from one marked line at the end of the ground colour in
  `ground.js`); single leaves as instanced cards near the player (`src/world/leaves.js`); shorter, sparser grass on worn
  ground (`grass.js`, one marked line); older road paint (`street.js`, one marked block).
- **Switches:** `?detail=0` turns everything off; `?decals=0` the decals and the aged paint, `?leaves=0` the litter and
  the cards, `?wear=0` the worn grass. Without the detail pack in the manifest the app runs as before.

## 2. The rings and the walking line

`LINE` in the rules file is the showcase walk: down the stairs of U6 exit A, over Boltzmannstraße at the crossing to the
MW's east door, back and south along the boulevard's west footway, west along the tree-lined path and across the paved
square to the MI's north entrance (about 480 m). Ring A is within 15 m of it, ring B within 60 m, ring C is the rest of
the campus. The scattered kinds (cracks, gum, oil, tyre marks, patches) are placed at full density in A, 75 % in B and
45 % in C; covers and drains are utilities and keep their spacing everywhere.

Ring A was checked by hand from player views along the line (section 7). The 20 cm aerial photo shows a cover as two or
three pixels, too few to tell it from a stain, so no cover could be placed from it: the one candidate (a dark square at
[236.6, -277.6]) turned out to lie on the lawn strip, not the road, and was dropped. `PLACED` takes hand-placed decals
(checked against their surface by the bake) once photos of the walk exist.

## 3. The rules (`tools/sites/ground-detail.mjs`)

| Kind | Rule |
|---|---|
| Road covers | Dart throwing along OSM vehicle centrelines: 40-60 m apart, up to 1.6 m off the centre, not within 6 m of a way's end, wholly on asphalt; a third get a square of newer asphalt with a sealed joint round them. Three German types: concrete-filled D400 (most), ribbed and vented cast iron. |
| Footway covers | Along footways and paths: telecom double covers, square utility covers, the odd round one, 55-85 m apart. |
| Valve caps | Small round caps (water and gas valves), along footways 22-40 m apart, off the middle. |
| Gully grates | Along every kerb with road on its side: first at the low points of the kerb line (lower than everything 9 m either way by at least 2.5 cm, from the terrain), then filling gaps at 20-30 m, at least 7 m apart; long side along the kerb, in the gutter. |
| Slot drains | Across LoD2 entrances on paving (45 % of them), the grate repeating along the door's width. |
| Cracks | Open hairline cracks on asphalt (1 per 140 m²; near an edge they run along it), on paths (1 per 420 m²), broken slabs on laid paving (1 per 650 m²). Sealed cracks: runs of 6-24 m of black bitumen band along roads, near the centre or along an edge, laid end to end and tapering at both ends. Trench repairs across roads (1 per 160 m of road). |
| Gum | Hot spots: U6 exits (9-14 sheets within 9 m), main entrances (5-9 within 7 m), other entrances (3-6 within 5 m), benches, bins, bus stops; a few anywhere on paving. A sheet is 1.3 m square and holds 64 flattened spots of 2-5 cm. |
| Oil, tyre marks | In parking areas, away from their edges: oil 1 per 45 m², faint tyre arcs 1 per 400 m². |
| Everything | Nothing in stair pits, nothing under the kerb ramps (the ground is lifted there), nothing at the foot of walls (`clearWall`), covers and drains keep apart from each other and the rest keeps off them. `CALM` circles can keep chosen spots clear of scattered marks. |

## 4. October leaves (D6, D7)

The leaf mask is baked from the 10,755 single trees (5,385 broadleaf on and around the campus; conifers drop nothing
now, the forecourt's columnar hornbeams 60 %). Each crown (radius 0.31 x height, 1.6-8 m) drops leaves on a disc pushed
downwind (the prevailing wind from the west-south-west), with a thin tail; a wide thin scatter reaches 24 m. A share of
what lies on hard ground drifts further downwind until a wall, a hedge, grass or a kerb stops it, and piles up there.
The mask is zero on water, under buildings and in the stair pits.

The ground shader adds what follows from the ground itself: leaves gather within 0.4-0.8 m of an edge (paving against
walls, kerbs and grass, the gutter along a kerb; the width wanders), tyres keep the middle of roads clean, leaves on lawns show less, and the
amount is patchy at two scales (about 3 m and 0.7 m) so leaves lie in drifts. The litter picture is 1 m square with 260
leaves in eight October colours and six shapes (limes and hornbeams most); a leaf shows whole once the amount passes its
rank, so more leaves mean more leaves, not a browner ground. Two samples, the second turned and scaled, hide the repeat.
Far away the expected share of litter colour takes over, judged by distance (not by screen derivatives, which would
split the ground and the kerb ramps above it). Where leaves lie, the ground's own occlusion (the dark joints of laid
stones) is lifted, so a leaf lies over the joints rather than being cut by them.

Two lessons from ring A: the pile along an edge and the clean lane on roads must follow the edge distance alone. The
class across an edge is only known within a quarter metre of it (the four raster cells round a pixel), and cutting a
pile off there draws a row of teeth along every kerb that runs slant to the raster. And a leaf must show whole or not
at all: blending by the filtered rank gave half-transparent ghosts, so only the pixel or two along each outline blend.

The cards: 16,384 instances in a 48 m patch that wraps round the camera (like the grass), each a leaf sprite folded
along its midrib, a centimetre above the drawn ground (the terrain's own triangles), shown where the same litter amount
is above its rank, within 22 m. In gusts they turn, slide a little downwind and back, and lift their edges. The wind is a
small local function (`leafWind` in `leaves.js`) until a shared one exists.

## 5. Worn grass (D8)

The wear mask holds desire lines (polylines in `DESIRE`) and the worn patches in front of benches and round bicycle
stands that stand on lawn. The shader adds the lawn's edge along paths (within 0.45 m), breaks the outline up with
noise, and draws the dirt surface there; the grass on worn ground is up to 80 % shorter and 55 % sparser. The 20 cm
summer photo shows no clear desire lines near the walk; the one in the rules is a likely short cut (the bake warns when
a line runs mostly over paving, which is how a first candidate turned out to be a paved path).

## 6. Cost

| | Draws | Triangles | GPU memory | Download |
|---|---|---|---|---|
| Decals | 1 (scene pass only: not in the pre-pass or the shadow maps) | 19,300 (29,200 vertices, 80 bytes each) | vertices 2.3 MB; colour atlas 2048 x 1024 RGBA with mips 11 MB | atlas 0.69 MB |
| Normal and roughness atlas | | | 1024 x 512 with mips 2.8 MB | 0.22 MB |
| Leaf litter (in the ground shader) | 0 | 0 | 512 x 512 RGBA with mips 1.4 MB | 0.18 MB |
| Masks (leaves, wear) | 0 | 0 | 1650 x 1594 RG8 5.3 MB | in the pack |
| Leaf cards | 2 (scene pass and pre-pass) | 65,500 at most (4 per card) | instance data 0.4 MB | 0 |
| Detail pack | | | | 0.47 MB |

Shader cost: the ground adds one mask fetch and two noise fetches per pixel, and where leaves lie two litter fetches;
where grass is worn one more surface sample. Grass blades add one mask fetch and two noise fetches per vertex. Decal
pixels are two texture fetches each, only where decals are. The cards' vertex shader does the ground lookup (four texel
loads), the mask and the terrain per vertex, and skips both for cards out of view or out of reach. No new passes. Frame
time could not be measured here (no GPU); see `docs/LOG.md` for how to.

## 7. Checked, and what is left

- Player views along the line (U6 exit A, the crossing, the boulevard, the tree-lined path, the MI square) rendered
  and looked at one by one; that round found and fixed the teeth along slanting kerbs, the half-transparent leaves,
  the too small gum and the hand-placed cover on the lawn.
- Screenshots in `docs/shots/`: `b6-ground-01..06-*-before/after.jpg` are the brief's reference views (before = the
  branch point, after = this work; `u6` and `court` are the old batch-1 coordinates, which lie at the LRZ, not at the
  U6), `b6-ground-10..20` are close-ups at 2-5 m (gum at the U6 exit, a road cover and a gully, cracks, a sealed
  crack, gutter litter, a valve cap, worn lawn, the leaf cards from 0.6 m, the MI square), `16` shows the old teeth
  along a kerb for comparison, `21` the campus from the air.
- A full `npm run bake` gives the same packs (the detail pack byte for byte after unzipping); `npm run check:map`,
  `npm run check:walk`, the random campus walk (200 runs, seed 10) and `npm run check:ride`: no problems. Decals and
  leaf cards are not in the collision world.

Open:

- Real positions of covers along the walk need photos (the aerial photo cannot show them); the rule values likewise.
- The desire line is a guess; photos of the lawns along the walk would confirm or move it.
- The leaf cards use a local wind; switch to the shared wind when the look work has one. Their previous position for
  motion vectors is the current one, so a card that moves in a gust can smear under the temporal pass (seen as
  half-transparent cards on the dark sett at the MI); the vertex shader should also place the card at the previous
  frame's time.
- On laid stones the stone's normal map still shades a leaf lying on it (its occlusion is lifted already); flattening
  the normal under leaves needs the leaf share in the ground's normal input, which TSL builds apart from the colour.
- Decals and cards use `MeshStandardNodeMaterial`: the stylized look's own lighting model must be set on them too.
  Their colours are one table each (`TINT` in `tools/decals.mjs`, then `npm run decals`).
- Later: decals on walls (`decalGeometry().plane()` takes any plane) for sign glyphs and stains.
