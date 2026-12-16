# Galileo

Model: `tools/models/galileo.mjs`. First version in batch 5b. It replaces the LoD2 buildings `DEBY_LOD2_107614322` and
`DEBY_LOD2_107614323` (no other LoD2 part belongs to it; `DEBY_LOD2_108180778` and `108180779` east of it are other
buildings).

Built 2016-2019 by Nickl & Partner on the east side of Boltzmannstraße, opposite the U6 exits A and B: the Science
Congress Center (congress hall, seminar rooms), the Courtyard by Marriott hotel, the Stellaris apartment hotel, offices,
shops, restaurants and a fitness club in the basement. A block 198 m long and 43 m wide, five tall bars and wings round
four courtyards; the ground floor opens in two-storey arcades and one-storey passages.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022 (Bayerische Vermessungsverwaltung) | all outlines and heights, roof plant, the sunken court in the north | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | outline, courtyards, roof plant, rooflights, paving | CC BY 4.0 |
| OpenStreetMap | building parts with `min_height` (the open ground floors), passages, fences, escalators, entrances | ODbL |
| Photos by Werner Huthmacher on the architects' project page at baunetz.de (west elevation, Stellaris opening, courtyards), the published ground plans, section and site plan | storeys, window rhythm, columns, the openings | reference only |
| Commons: "Garching Walther-von-Dyck-Strasse Galileo.jpg" (from the south-west) | west front, arcade, hotel ground floor, roof plant | CC BY-SA 4.0 |
| Commons: "Garching Walther-von-Dyck-Strasse 16 Stellaris.jpg" | Stellaris opening, columns, panels, strips | CC BY-SA 4.0 |
| Commons: "Galileo Garching Nordende.jpg", "Galileo Garching Nordende 2.jpg" | the sunken court, its stair and walls | CC0 |

Photos and plans are reference only; none is in the repository.

## The frame

The building is drawn in its own frame: u along its length, northwards, v across it, eastwards, from the south-west
corner (270.9, -156.1). The long side is turned 8.42 degrees from north: a point (u, v) is at
x = 270.9 + 0.1464 u + 0.9892 v, z = -156.1 - 0.9892 u + 0.1464 v. The block is 198.3 long (u) and 42.75 wide (v);
the west front along Boltzmannstraße is v = 0.

## Measurements

Heights are world metres (y above 470 m). The ground round the building and the ground floor are at 5.1.

**Bars and wings.** Two wings run the full length, v 0-15.75 (west) and 26.75-42.75 (east); cross bars join them.
Roofs from the laser points (the coping stands 0.3 higher):

| part | u | v | roof |
|---|---|---|---|
| south bar and west wing 1 (Stellaris) | 0-34, 0-15.75 at u > 15.75 | 0-42.75 | 29.35 |
| Courtyard hotel | 39.5-55.5, and 55.5-74.25 in the east wing | 0-42.75 | 29.35 |
| middle bar | 81-126.5 (93.5 in the east wing) | 0-42.75 | 29.35 |
| bar north of courtyard 4 | 143.5-159.5, and 125.25-143.5 in the east wing | 0-42.75 | 29.35 |
| north bar | 166-198.3 (182.25 in the east wing) | 0-42.75 | 29.35 |
| lower wings in the south | 34-39.5 and 55.5-81 (west), 15.75-39.5 (east) | | 22.8 (74.25-81 east: 22.1) |
| congress centre | 93.5-126.5 | 15.75-42.75 | 22.3, the hall's raised roof 24.9 at u 94.5-123, v 19-40 with nine rooflights |
| lower wings in the north | 126.5-143.5 and 159.5-166 (west), 159.5-182.25 (east) | | 21.0 |
| low link | 31.25-39.5 | 15.75-26.75 | 9.5 |

Courtyards: u 15.75-31.25, 63.75-72, 126.5-143.5 and 159.5-182.25, all at v 15.75-26.75.

**Storeys.** The hotels in the south (u < 81) have a ground floor of 4.55 m and six storeys above it (floor lines at
9.65, 13.2, 16.4, 19.6, 22.85, 26.0); the offices and the congress centre in the north five (9.65, 13.05, 16.85, 20.9,
25.05). From the section drawing and photo 1.

**Facades.** White and light grey panel sheets about 1.2 m wide, tall windows with thin dark frames, a dark grey to taupe
strip of 0.3-0.45 m beside nearly every window, and strips on their own. Every storey has its own irregular rhythm.
Measured along the storeys of two photos (shares of the length at mid-storey height):

| where | glass + strips | strips | widths |
|---|---|---|---|
| photo 1, offices over the arcade (u 81-126), four storeys, top to bottom | 0.39, 0.46, 0.58, 0.74 (mean 0.54) | about 0.15 | windows 0.8-1.9 m, strips 0.4-0.6 m (blurred), panels 0.35-3.4 m, median 0.85 m; 3.1-4.6 dark runs per 10 m |
| south-west photo, rectified on the west face: Courtyard hotel (u 50-63.7), three storeys | 0.48-0.65 (mean 0.57) | 0.13-0.16 | windows 0.6-1.65 m, mean 1.1 m; panels 0.6-1.65 m; one strip by five of six windows |
| the same, block over the lobby (u 66-85), three storeys | 0.52-0.67 | 0.11-0.13 | |
| Stellaris photo, rectified (u 5-34), every 0.5 m of height | 0.46-0.57 (mean 0.52) | 0.11 | glass 0.41 |

Offices and the congress centre (u > 81): windows 0.7-1.35 m wide (a fifth 1.6-2.4 m), panels 0.35-1.3 m, as tall as the
storey between 8 cm joints at the floor lines. Courtyard hotel and the block over the lobby (u 34-81): windows 0.75-1.3 m
(some to 1.9 m), panels 0.3-1.0 m, 92-100 % of the storey (photo 1, close up: window and panel meet at every floor line).
Stellaris (u < 34): windows 1.0-1.5 m, a quarter of the panels narrow so that windows stand in pairs, 74-88 % of the
storey, most of them on the floor line or under the next one and the rest in between, so that every height of the wall
is about half glass as in the photo. The model's shares at mid-storey: 0.55-0.62. The model draws the rhythm from a
seeded random sequence, not window by window.

**Open ground floor** (soffits light grey, glass walls with mullions every 1.5 m and double doors behind):

| opening | u | v | soffit |
|---|---|---|---|
| Stellaris forecourt (two storeys) | 15.75-31.25 | 0-15.75 | 12.85 |
| west arcade (two storeys) | 73.7-135.5 | 0-4.5 (to 15.75 at u 126.5-135.5) | 12.85 |
| the hotel lobby's glass front, two storeys, 0.3 m deep, door in the middle | 63.75-73.7 | 0-0.3 | 12.85 |
| east hall in front of the congress centre | 126.5-143.5 | 26.75-42.75 | 12.85 |
| colonnade under the north bar | 159.5-182.25 | 0-15.75 | 12.85 |
| passages (one storey) | 0-15.75 / 23.7-31.25 / 143.5-159.5 / 182.25-198.3 | 21.1-26.75 / 26.75-42.75 / 15.75-26.75 / 21.3-26.75 | 9.35 |
| hotel entrance on the east side | 49.6-73.3 | 32.7-42.75 (and the courtyard's side) | 9.35 |

The photo from the south-west decides the south end of the arcade: between the hotel's corner (u 55.5) and u 63.75 the
hotel's own ground floor, flush with the facade above; from 63.75 to about 73.7 a two-storey glass front under the white
fascia, flush as well, with "COURTYARD by MARRIOTT" over it (the lobby); the open arcade with the soffit seen from below
only north of that. OpenStreetMap maps u 63.6-73.7 as open below 8 m (building part 1416810406, `min_height` 8) with a
footway through it (`tunnel=building_passage`, 995313558); the photo shows glass there, so the model keeps it closed. Round columns of exposed concrete, 0.8 m across, in the two-storey openings: Stellaris u 19.9 and
27.2 at v 2.2 and 9.6; arcade u 130.8 at v 1.2 and 8.6; east hall u 130.6 and 135.9 at v 31.5 and 41.2; colonnade u 166.7
and 174.2 at v 1.2 and 8.6.

**Stairs into the basement** (open to the sky).

- Courtyard 4, a sunken light well u 132.7-140.5, v 18.3-22.4, floor 0.6, a stair along its south side, railings with a
  gap at its top.
- Courtyard 5, u 164.2-172.1, v 18.7-23.2, floor 0.9: a stair and two escalators (OpenStreetMap: up from u 165.1 to
  172.1), drawn as fixed steps.

**Sunken court at the north end** (laser, the two "Nordende" photos, OpenStreetMap): u 198.3-222.6, v -0.15-21.3, floor
0.6, about 4.3 m deep. Concrete walls round it 1 m above the ground (5.9). A stair of five flights and landings down its
west side between the outer wall and a second wall (v 0.15-2.9), from 4.88 at the north end to the floor; raised beds
(top 1.05) along the walls; the basement storey of the north bar glazed behind it with two doors. The ground round it is
paving at 4.85.

**Roof plant.** On the tall bars, from the laser points and the aerial photo: rows of ventilators, louvred enclosures
up to 3.5 m high, boxes and ducts (15 boxes in the model).

## Materials

New kit surfaces (`src/look/kitmaterials.js`): `galileoPanel` (white panels, 1.2 m sheets), `galileoWindow` and
`galileoHotel` (light grey-blue glass as in daylight photos; the frame colour drawn as the dark strip beside the window;
the shader's rooms are 12 m tall, so from the street one sees dim back walls, not a bright band of ceiling and lamps at
the top of each window), `galileoCurtain` (ground-floor glass,
mullions every 1.5 m), `galileoSoffit`, `galileoRoof` (green roof).

## Same-angle checks

Renders with `tools/check/views.mjs`; the pictures are in the scratch folder of batch 5b, not in the repository.

| photo | camera | how it was found |
|---|---|---|
| Huthmacher photo 1, west elevation (2000 x 1059) | x 230.0, y 6.7, z -278.1, yaw 98.0; f 664 px with the horizon 230 px below the middle; in the app `go([230, 6.7, -278.1], { yaw: 98.04, pitch: 0, fov: 97.6 })` at 1000 x 759, top 530 rows | `pose.mjs` from roof corners and steps, rms 16 px with the eye height fixed; the photo is probably stitched, its scale varies by 20 % |
| Commons "... Galileo.jpg", from the south-west (1920 x 1440) | x 249.3, y 9.35, z -197.7, yaw 45.8, f 1709 px, pitch 5.9; with the eye fixed on the roof of exit B (y 12.9): x 255.1, z -204.3, yaw 49.5, pitch 2.3, vertical field of view 54.8 (rms 50 px), which matches the photo better and is the render used | `pose.mjs` from three points (the B2 / lower-wing step at u 55.5, the fascia's end at u 63.75, the north end's top): an exact fit with no check; the free height falls inside the roof of U6 exit B, and the lawn in the photo's foreground is that roof, so the photographer stood on it |
| Commons "... 16 Stellaris.jpg" (1920 x 1440) | `go([254.9, -177.7], { h: 1.6, yaw: 85, pitch: 16, fov: 68 })` | by eye: opening centred, more of its north side wall in view |
| Commons "Galileo Garching Nordende.jpg", "... Nordende 2.jpg" | `go([323.7, 7.0, -372.7], { yaw: 225, pitch: -25, fov: 50 })`, `go([305.8, -381.4], { h: 1.6, yaw: 168, pitch: 12, fov: 40 })` | by eye, from the north-east corner and from the top of the stair |
| DOP20 crop x 247.3-362.7, z -367.5 to -136.5 | `go([305, -252], { h: 200, yaw: 0, pitch: -89.9, fov: 60 })` at 500 x 1000 | |

What still differs: the photos have the west front in sun, the model at 11:00 has it in shade, so its white reads grey
and the contrast is lower; the real glass reflects clouds and sky, brighter blue on sunny days; looking up steeply (the
Stellaris view) the model still shows ceiling lamps; the window rhythm is drawn, not copied, so single windows do not
match; the original pack omits the lettering (see batch 12 below), the roof plant
is a set of boxes where the aerial photo shows ducts and rows of fans.

## Left out or unsure

- The hotel lobby (u 63.75-73.7) is closed with glass on the strength of one photo; OpenStreetMap has a passage and a
  fenced stair there (fence 1416810358 at u 69.8-73.3, v 4.2-15.7, `level` 0). The stair is taken to be indoors and left out.
- The east side has no usable photo: its facades use the same rhythm as the others, plain rather than invented. The canopy
  in front of the east hall (laser: 10.0-10.1, u 126.5-143.2, out to v 46.1) is drawn as a flat white slab.
- Column positions come from the photos and the published plans, not from measurements.
- Courtyard 4: OpenStreetMap shows only a fence round the light well; the stair along its south side is assumed. The two
  escalators in courtyard 5 are fixed steps.
- Storey heights come from the section drawing, scaled to the laser heights.
- The upper glass roof, the turquoise squares south of the building (2025 aerial, absent from the 2022
  laser scan) and the interiors of the hotel and congress centre remain out of scope here.
- The three pits give their own ways down (`routes`), which `npm run check:walk` walks: the flights run along the
  building (u, about north-south).

## Street frontage and lower court · batch 12

The two Walther-von-Dyck-Straße photos above inform the spacing of the metal
fins, the darker entrance bays, the lettering at the three venues, and the trees
outside Stellaris. The letters have actual depth. Their stroke paths are drawn
for the simulator and approximate the originals. The project still uses the
existing survey for the heights, arcade footprint and stair positions.

The two Nordende views show the paving, metalwork, dark shades, square tables,
timber seats and planted margins of the sunken terrace. The seats, dishes,
people, signs, exact planting mix and open or closed parasols are an illustrative
lunchtime arrangement. In particular the small directory and menu are original
labels. The eastern grating is modelled in strips. The glass over it remains
absent. Keep the centre clear for walking from the north stair.

The additions live in `src/autumn/galileo.js`. Street and terrace cull separately.
They can be compared with the base architecture using `?detail=0`.

### Passages, batch 29

Checked against the photo and opening table above. The west arcade, north colonnade, four
one-storey passages, congress entrance and Stellaris court are traversed both ways by
`tools/check/avenue.mjs`. The photographed hotel glazing remains closed pending evidence of a
public passage at that location.
