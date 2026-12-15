Status: modelled by hand in batch 5d (`tools/models/zqe.mjs`, ids `zqe` and `zqepit`, section "ZQE as modelled");
researched in batch 5b.

# Center for Quantum Engineering (ZQE)

LoD2: `DEBY_LOD2_108698305` (NavigaTUM 5128, Am Coulombwall 3a) and the bicycle shelter `DEBY_LOD2_108698317` east of it.

## Facts

- Budget approved April 2021, topping-out January 2023, opened October 2026 (TUM press release of 19 October 2026).
- About EUR 35 M from the Free State and EUR 20 M federal (the 2023 release says EUR 53 M in total); about 2,500 m2 of
  laboratories. NavigaTUM floors U2, U1, EG, 01, 02, DG.
- Architect: not found (not named in the press releases or on zqe.tum.de).

## Sources

| Source | Used for | Licence |
|---|---|---|
| LoD2 2026, footprint dated 2026-10-20, roof heights from source 5000 (Bayerische Vermessungsverwaltung) | outline, courtyard, heights | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | roof layout, plant, solar, paths, bicycle shelter | CC BY 4.0 |
| Laser points 2022 and DGM1 (same) | only the construction pit | CC BY 4.0 |
| South elevation drawing on `zqe.tum.de` (front page, "ZQE_Ansicht_Sued") | facade: glazed ground floor, ribbed bands, plant level | reference only |
| Header photos on `zqe.tum.de` (close-ups of the facade from below, darkened by the site) | panels, grooves, frames, set-back windows | reference only |
| TUM press releases (topping-out 2023, opening 2026) | facts | facts only |
| OpenStreetMap | entrances, bicycle shelter, artwork | ODbL |

Photos are reference only; none is in the repository. **Panoramax has no coverage here**, and Commons has no photo of the
finished building ("Znn-garching.jpg", listed under ZQE in `photos.md`, is from 2012 and shows the ZNN or WSI). The TUM
press photos of the opening could not be fetched (the connection was dropped twice); they are the best source to try
next.

## Measurements

World metres: x east, z south, y above 470 m. The real ground around is 3.5-4.3 (east path about 4.2).

**From LoD2** (the laser of 2022 shows only the pit):

- Outline, clockwise from NW: (676.3, -695.0) (708.2, -690.5) (701.6, -643.7) (669.7, -648.2), about 32 x 47 m.
- Main roof 18.33 with an open courtyard: (680.3, -665.3) (696.1, -663.0) (697.5, -672.9) (681.7, -675.1).
- North top block 22.63 (x 678.3-703.3, z -690 to -675.1); a box at 22.93 (x 695-701.8, z -660.5 to -654.3); a box at 21.63
  (x 673.1-676.3, z -663.9 to -657.8).
- LoD2 ground is -1.47 (the pit; wrong), height 24.4: top 22.9.

**From the 2025 aerial photo** (roof layout):

- A white parapet ring around the main roof.
- North top block with six rows of solar panels.
- Brown terrace strips along the west and east edges, x 676-680 and 702-706.
- The open courtyard x 681-698, z -672 to -660.
- Fan rows of five each: x 674-678, z -673 to -665 and x 699-702, z -669 to -662.
- South plant: two groups of six fans at x 678-696, z -658 to -655; a large light grey box at x 695-702, z -657 to -650.
- South solar field, eight rows, z -652 to -644.

**South elevation drawing** (reading): fully glazed ground storey; two upper storeys with window bands between dark grey,
horizontally ribbed metal bands; taller window sections staggered between the floors; a set-back plant storey with a
railing on top.

**East side** (aerial): a dark grating strip along the facade at about x 705.3-707.3; a paved path at x 707-712; a grating
panel at x 709.5-712, z -683 to -673. Entrances reached over metal-grid paths: main (703.4, -652.1), service (704.9, -663.4).

**Bicycle shelter `108698317`**: (710.1, -653.5) (711.6, -663.9) (716.1, -663.2) (714.7, -652.8), roof 7.21, dark grey;
OSM node (712.2, -660.5), 20 bicycles. The aerial shows a second roof at x 711-721, z -671 to -665 that is not in LoD2.
A white technical box at x 717-723, z -677 to -672.

**Artwork**: granite "Formation of a Quantum Henge" (Judith Neunhäuserer) at (654.9, -659.4) (OSM).

## Data problem

DGM1 (and the 2022 laser) still hold the construction pit: about -1.3 to -1.6 at (690, -670), (680, -650), (700, -690),
against 3.5-4.3 around. The LoD2 ground of -1.47 comes from it. Before this building is modelled, the bake must fill the
terrain under and around the footprint to about 4.2 (a site file or a flattening rule), or the model will stand in a hole.

Batch 5d could not change the bake: the model `zqepit` lays the finished ground over the pit instead (see "ZQE as
modelled"). Still wanted from the bake: fill the terrain under and around the footprint to about 4.2, and take away the
spoil mound north of the building (x 690-712, z -708 to -700, 5-7 m in the 2022 laser); then drop `zqepit` from `MODELS`
(the ground paint of the ways is in `zqe`). Until then two OpenStreetMap things stand on the pit's floor, hidden under the
patch: the bench at (692.9, -642.5) and the lamp at (711.8, -673.7); and no grass blades grow on the patch.

## Photos for the same-angle check

None at ground level yet. Try the TUM press photos of the opening (October 2026) and ask the owner; the south elevation
drawing gives the facade layout but no perspective.

## Modelling plan (batch 5b, superseded by "ZQE as modelled")

- One model `zqe` replacing `108698305` and `108698317`.
- Main block as walls around the outline and around the courtyard, roof `slab` with a hole; ground floor `glassTall`;
  upper floors alternating `ribDark` bands (horizontal ribs would need a turned pattern; see `wsi-znn.md`) and window bands
  (`ribbon` with dark frames), staggered tall windows as `openings`.
- Roof: `gravel` or `bitumen`, white parapet ring, terraces in `plate` or brown (`terracotta` toned down), solar rows
  tilted, fans as short `tube`s with dark tops (22 of them), the plant box, the north top block with railings in `m.thin`.
- East gratings as dark strips; bicycle shelter as a thin roof on posts, both parts.
- Triangles: about 3,500-4,500 (fans and railings are a third of it).
- Hard: no photo of the finished building; the facade comes from one drawing.
- Leave out: the artwork's detail (a few stones as `box`es at most).

## Left out or unsure (batch 5b)

- Everything about the facade except the south elevation; the east, west and north sides.
- The height of the plant storey and the fans (LoD2 only).
- The architect.

## ZQE as modelled (batch 5d)

`tools/models/zqe.mjs` holds two models: `zqe` (the building, replaces `DEBY_LOD2_108698305` and the bicycle shelter
`DEBY_LOD2_108698317`, 2,398 triangles) and `zqepit` (the finished ground over the construction pit, no LoD2, 3,901
triangles). Frame: origin (676.3, -695.0), the north-west corner; u along bearing 98.03 degrees (the north and south
faces), v at right angles to the south. World metres, y above 470 m. Walls start at -1.75, below the pit's floor.

New surfaces (`src/look/kitmaterials.js`): `zqePanel` (dark grey metal panels in 1.2 m lengths, grooves every 0.2 m),
`zqeWindow` and `zqeWindowTall` (1.2 m panes in light aluminium frames, 2.0 and 2.88 m high), `zqeGlassGF` (the ground
floor's glass in 3.6 m bays), `zqeGrating` (the blue-grey gratings east of it) and `zqeTerrace` (the brown patches on the
roof). The rest reuses existing surfaces: `darkSteel` reveals, `greySteel` sills, mullions, doors, coolers and railing,
`glassDoor`, `whiteSteel` coping, `mensaRoof` membrane, `nmrSiding` for the plant storey and screens, `solar`, `black`
fans, `gravel` in the court, `louvre` for the shelter, `whitePanel`, `concrete`, and `lawn` and `plate` for the ground.

| Part | Form (local u, v; heights y) | Source |
|---|---|---|
| block | u 0-32.22, v 0-47.26 round a court u 8.1-24.1, v 18.9-28.9; coping 18.5, roof 18.0, ground floor 4.25 | LoD2 (18.33), shadows (18.4-18.6) |
| faces | ground floor glass 4.25-7.18, 0.3 m back, in 3.6 m bays with a mullion 2.4 m into each; window ribbons 9.62-11.62 and 14.06-16.06 in 1.2 m panes, 0.2 m back; 0.51 m from the corners on the north and south (26 panes), 0.83 m on the east and west (38), 0.8 m in the court (12 and 7); panel joints on the mullions, grooves every 0.2 m | south elevation (19.4 px/m), site photos |
| tall windows | six panes from a corner reach down to 8.74 (first floor) or 13.18 (second floor): first floor at the south-west and north-east corners, second floor at the south-east and north-west, on both faces of each corner | south elevation for the south face; the other faces assumed to match |
| doors | on the east: a grey service door v 26.4-28.2 and the glass main door v 37.5-39.9, 2.55 m high with a fixed light above | OpenStreetMap entrances; design assumed |
| court | gravel floor at 4.25, its faces like the outside | aerial (in shade); floor assumed |
| roof | light membrane, white coping 0.45 m wide, a railing 0.8 m inside the edge to 19.1 with posts every 2.4 m; brown patches at the corners of the wings | aerial, south elevation |
| plant storey | u 4.3-27.9, v 4.45-16.16, light horizontal profiles to 22.45, roof 22.15; 34 groups of solar panels in four rows, a hatch and a skylight | LoD2 22.63, shadow (about 4 m above the roof), aerial |
| fans and coolers | two exhaust fans 1.3 m across at u 23.6 and 26.4, v 2.8, to 19.1; dry coolers u 2.2-5.5, v 17.4-25.4 and u 26.5-29.5, v 17.5-25 to 19.6, five fans each | aerial |
| south plant | boxes in light profiles u 1.97-4.4 (to 21.63) and u 24.1-30.17 (to 22.93), v 31.2-36.9; screens of the same at v 30.4 and 36.9 to 21.25; two coolers u 7.5-14.6 and 15.2-22.3, v 31.3-34.4, twelve fans each; nine small vents on a curb at v 37-38.5 | LoD2, south elevation (2.75 m above the coping), aerial |
| solar field | six rows tilted 12 degrees to the south, v 39.4-45.9, u 1-15.4 and 16.2-31; the first row only at the two ends | aerial |
| bicycle shelter | an L of dark blue-grey sheet at 7.2 (u 39.3-43.9, v 25.9-36.4 and u 39.3-47.7, v 18.2-25.9) on five posts along its middle; the bicycles come with the street furniture | LoD2 7.21 (long arm), aerial (short arm); posts assumed |
| white box | u 43.3-48.7, v 11.5-14.9, to 6.73, a door on the south | laser 2022, aerial |
| seat | concrete, u 15.2-20.3, v 48.6-49.6, 0.45 m high | aerial |
| ground | paving along the east front (u 32.22-37), widening to the shelter and under it; the forecourt from the south front to the road (z -639.2) with a lawn at x 693-700.8; a grating strip u 32.22-33.12 along the east front and a large grating u 33.6-37.6, v 7.4-16.7 | aerial |

Footprints: the block in four parts round the court, and the white box. None for the shelter.

**The pit patch `zqepit`.** On the drawn terrain's own 4 m nodes (x 660-728, z -708 to -636), split along the same
diagonals, so that it lies above the terrain everywhere: nodes within 3 m of the building at 4.22, nodes in the pit
further out (terrain below 3.9, within 9 m of the building) filled by a Laplace fill up to the ground round about, the
other nodes at the terrain's height; all 2 cm above the terrain, with a steep edge down into it along the border, in
lawn or paving as the place is. The ways and the forecourt are cut out of it (convex clipping, no T-junctions: the packed
positions are rounded and the feet found the cracks) and laid in `plate`. Where it lies less than 1.5 m above the old
ground it has an underside 2 cm below: `freeSpot` sets the walker down by the terrain, and from under the slab the walker
steps up onto it, where a top face alone counted as "inside a solid part" in `npm run check:map`. It reaches 0.8 m in
under the building, out of sight below the sills: a bike's front wheel that touches a wall must still find ground there,
not the pit's floor up to 5 m below (`npm run check:ride` found the bikes falling through at the walls). Heights and the
terrain at the nodes are tables in the file, read from the pack of this batch.

### Photo pose

None of the sources allows a pose: the south view is an elevation drawing, and the site photos are close-ups from below
with no points to fit.

### Same-angle checks

- **South elevation drawing**, against a render from 100 m south with a 20 degree lens (nearly an elevation): the two
  ribbons, the tall windows (first floor at the west end, second at the east), the ground floor's bays, the railing, the
  plant screens with the higher box at the east. Different: the drawing has no step for the west box (21.63 in LoD2 shows
  above the screen); the north plant storey (LoD2, shadow) is not in the drawing; the drawing's panel joints are crisper.
- **From the air (DOP 2025)**, rendered from 160 m: outline, court, coping, plant storey with its panel groups, fans,
  coolers, the south plant, the vents, the solar field, the brown patches, the shelter's L, the white box, the gratings
  and ways. Different: the court is dark in the photo (shade); the photo's south field has five rows of larger panels;
  west and north of the building the photo still shows a construction yard, the model lawn.
- **Site photo of an inner corner from below**, against a render from the court looking up at its north-east corner: the
  bands standing 0.2 m in front of the ribbons, the grooved panels, the light frames, the corner. Different: the photo's
  panels look lighter (the site darkens its photos and this copy was brightened, so the colour is unsure); the real
  windows have top-hung openers.
- **Player views**: from the south-east corner along the east front to the entrances, and from the bicycle shelter to the
  main door.

### Checks

`npm run check:map`: no problems. `npm run check:walk -- --model zqe --runs 300` and `--model zqepit --runs 300`: 48
approach walks and 300 random runs each, no problems (also with seeds 5 and 7). `npm run check:walk -- random --runs 200
--seed 2`: no problems.

### Unsure

- The panel colour: dark grey after the drawing and "the dark-facade building" on the institute's site; the photos are tinted.
- The east, west and north faces: assumed like the south one, with the tall windows wrapping the corners.
- The doors, the court's floor, the shelter's posts, the white box (a substation or a container).
- The finished ground west and north of the building (a construction yard in 2025) and the spoil mound in the terrain.
- Left out: the artwork "Formation of a Quantum Henge" (not on the 2025 aerial photo; artworks wave).
