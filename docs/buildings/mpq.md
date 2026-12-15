Status: main building modelled by hand in batch 5c (`tools/models/mpq.mjs`, id `mpq`, section "MPQ as modelled");
researched in batch 5b. The west hall, the store and the sheds are still LoD2; the new white hall is missing.

# Max Planck Institute of Quantum Optics (MPQ)

Hans-Kopfermann-Straße 1, at the south-west edge of the research campus, west of the ESO site. A three-storey laboratory
building shaped like a double comb: two north-south wings joined by a taller central hall, the east wing ending in an
arrow-shaped head towards the car park. Workshops and halls stand to the west. The whole site (x -195 to 64, z 307 to
492) lies inside the data area.

## Facts

- Founded 1981 (from the Projektgruppe für Laserforschung). An architects' competition was held in 1982; the institute
  moved into its own building in July 1986, with a main usable area of about 7,000 m². The architect was not found
  (mpg.de and mpq.mpg.de history pages name none).

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022 (Bayerische Vermessungsverwaltung) | heights | CC BY 4.0 |
| DOP20 aerial photo 2025, 20 cm (same) | plan, roofs, skylights, the new hall | CC BY 4.0 |
| mpg.de 956413 (inauguration 1986); mpq.mpg.de history 1976-1992 | facts | facts only |
| OpenStreetMap | outline (way 172773645, 3 levels) | ODbL |
| Commons "MPQ 20151021 01.jpg" to "06.jpg" (ground, autumn 2015, the entrance and the east wings) | facades, the entrance hall, windows; same-angle check (01) | CC0, looked at only |
| Commons "MPI-Quantenoptik 2016-08-15 1.jpg" to "4.jpg", Ghost writ0r (drone, from the east and east-north-east) | roofs, lanterns, the arrow, the awning; same-angle checks (2 and 4) | CC BY 4.0, looked at only |
| Commons "MPQ Garching.jpg" (2010, the path to the entrance) | the entrance | CC BY-SA 3.0, looked at only |

**Panoramax has no photo here** (searched again in batch 5c). Every photo found is taken from the east or north-east:
none shows the west, north or south faces. Nothing downloaded is in the repository.

## Parts

| part | LoD2 | where | laser roof | LoD2 top |
|---|---|---|---|---|
| Main building | `14766508` (OSM way 172773645, 3 levels) | 36-point outline, x -122 to -15, z 353-461 | wings 15.7-16.4, central hall 19.8-20.3 | 20.7 (flat) |
| North-east wing head | `105263848` (same OSM way) | x -50 to -31, z 337-364 | 15.6-16.0 | 15.9 |
| West hall (workshop or laboratory hall) | `26857177` | (-159.7, 374.7) (-152.4, 325.6) (-128.2, 329.1) (-135.5, 378.3) | 12.5-12.6, roof plant to 15.9-17.2 | 17.1 |
| Store south of it | `26857185` | (-146.9, 413.6) (-142.5, 383.8) (-136.1, 384.7) (-140.5, 414.5) | 10.2 | 10.2 |
| Small sheds | `26857193`, `26857197`, `105263849` | (-130, 415), (-122, 368), (-70, 348) | 8.4-9.4 | as laser |
| Glass structure east of the car park | `41731137`, `5284377` | around (0, 362), x -14 to 15, z 349-382 | ridges 8.1-8.7; most laser points reach the ground | 9.0 |

Ground 5.7-6.9.

## Measurements: main building

World metres, y above 470 m. Outline corners (LoD2, clockwise from the south-west): (-121.6, 434.8) (-117.0, 403.8)
(-111.8, 404.6) (-109.6, 389.5) (-114.8, 388.7) (-109.6, 353.0) (-90.8, 355.8) (-93.3, 372.2) (-91.1, 375.3) (-58.7, 380.1)
(-55.7, 377.8) (-53.3, 361.5) (-34.8, 364.2) (-39.0, 392.8) (-30.6, 404.2) (-24.0, 399.1) (-15.1, 411.1) (-27.1, 420.0)
(-31.9, 413.5) (-35.3, 416.0) (-34.6, 417.0) (-42.0, 422.5) (-47.5, 459.7) (-56.3, 459.1) (-67.6, 457.6) (-63.7, 431.4)
(-66.0, 428.4) (-98.1, 423.7) (-101.2, 425.9) (-102.9, 437.5), with small notches at the south-east corner.

- **Central hall:** x -112 to -50, z 391-410, roof 19.8-19.9, parapet 20.3; strips at 18.2-18.4 along both sides.
- **Wings:** west wing x -122 to -109, z 353-437; east wing x -67 to -35, z 337-460; north and south arms between them;
  roofs 15.7-16.2. Light skylight bands run along the wings (aerial photo).
- **East head:** the arrow tip at x -45 to -15, z 395-420, roof 16.2-16.6; in front of it a lower part at 10.3 with a
  green roof and small light courts (the entrance side, facing the car park at x 0-50, z 380-430).
- **Courts:** a north court open to the north (x -91 to -53, z 355-380) and a south court open to the south (x -100 to
  -64, z 410-460), both lawn.
- Roofs grey (gravel or membrane), with plant on the hall roof.

## LoD2 against the laser

- 14766508 is one flat prism at 20.7: right for the central hall, 4.5 m too high for the wings. On several sides the LoD2
  outline lies 1-3.5 m outside the laser edge (e.g. at (-111, 397), (-92, 364), (-44, 363), (-45, 441)): low one-storey
  strips or a generous outline; check with photos.
- **New since 2022:** a white-roofed hall at about x -142 to -100, z 437-455 is on the 2025 aerial photo but not in the 2022
  laser points or in LoD2. Model it from the aerial photo; its height is unknown (estimate from a photo).
- A pond at about (45, 325) north-east of the site.

## MPQ as modelled (batch 5c)

One model, `mpq` (about 6,100 triangles), in place of `14766508` and `105263848`. The plan has its own frame: u along the
arms (east, turned 8.35 degrees to the south), v along the wings (south), from the west wing's north-west corner (-109.6,
353.0). World metres, y above 470 m. One new surface: `mpqGlass` (the entrance hall's glass in narrow silver frames).

| part | form | heights | surfaces |
|---|---|---|---|
| wings | 24-point outline: west wing u 0-19, east wing u 56.8-75.6, joined between v 19.4 and 68.3; the north court (u 19-56.9, v 0-19.4) and the south court (u 18.9-56.8, v 68.3-97.2) are notches; the prow a right angle with its point at u 91, v 43.5 (laser: faces u - v = 47.5 and u + v = 134.5; LoD2 had a flat front at u 85.6) | gravel roof 15.75, coping 16.2 | `frm2Panel`; glazed ground floor (5.0-8.7); two rows of windows in groups of three every 3.6 m (10.0-12.4, 13.3-15.5); dark ledges at 12.75 and 15.75 |
| canopy | glass, 2 m deep, only along the prow's south-east face and the south-east wing's east face (laser 8.4-8.9; elsewhere the laser finds the ground right at the wall); a yellow awning on it at v 59.5-72.5 (drone photos 2016) | 8.9 at the wall, 8.5 at the edge | `frm2SlopeGlass`, `exzYellow` |
| north-east head | u 60-75.9, v -25.7 to 0.2, three ribbons | 15.75, coping 16.2 | `greyPanel` |
| lanterns | trapezoids on the wings' centre lines, base 6.3 m, top 2.5 m: u 8.85 (v 1.5-35.8 and 51.6-81.2) and u 66.1 (v 1.0-31.6 and 54.6-95.8) | 15.75 to 18.1 | `frm2SlopeGlass`, `frm2Panel` ends |
| central hall | u 5.3-62.9, v 35.8-51.6; the west end a wall from the ground; eight small domes | roof 19.8, coping 20.2 | `frm2Panel`, `gravel` |
| bands | on both sides of the hall from the west lantern's top to the east one's (u 10.1-67.35): glass from the wings' roof at v 25.5 / 61.6 up to v 27.3 / 59.2, then a dark roof to the hall | 18.4 (laser 18.1-18.4) | `frm2SlopeGlass`, `bitumen` |
| arrow deck | the hall goes on east as an arrow (62.9, 35.8) (69.6, 35.8) (76.9, 43.1) (68.4, 51.6) (62.9, 51.6): walls as high as the hall's round a plant deck; a plant block (u 66.4-69.4, v 38.4-42.4) and the blue tank (r 1.2 at u 70.4, v 41.5); round the arrow a 1.4 m dark band and a 1.9 m glass slope down to the wings' roof, which take the east lantern's place | deck 18.6, coping 20.2, plant 21.5, tank 23.4 (laser 21.2-23.5) | `frm2Panel`, `bitumen`, `frm2SlopeGlass`, `frm2Lunette` |
| entrance hall | diamond (81.6, 34.1) (87.5, 28.2) (102.45, 43.15) (87.55, 58.05) (82.0, 52.5) against the prow's two faces (laser); glass from the ground to 9.15 and a row above to 9.95, solid corners; a pier 13.6 m from the east corner of the north-east face with doors beside it (photo 2015), a second door on the south-east face 1 m from the east corner (drone photo 2016) | green roof 10.25, coping 10.5 (laser 10.3, 10.4-10.6) | `mpqGlass`, `glassDoor`, `frm2Panel`, `sedum` |
| roof fields | raised frames on the green roof: three fields along the north-east edge, two beyond the prow's point (aerial photo) | 10.3-10.7 | `frm2Panel` |

Laser read as a grid of highest points per metre cell in the frame (scratch `plantgrid.mjs`) and as sections (`tools/survey/
points.mjs`): wings 19.5 m wide; lantern profile 15.8 to 18.1-18.3; hall 19.8-19.9 with coping 20.3; the arrow's walls at
u - v = 33.8 and u + v = 120, the band's edge at 35.8 / 122, the glass foot at 38.5 / 124.5; deck 18.6-18.8 with a walkway at
19.4-19.6 and openings down to 15.9 next to the hall; the east wing's east face at u 75.4-76 (LoD2 77.0). Ground 5.8-6.0
east of the building.

### Photo poses (pinhole with pitch, scratch solver)

| photo | camera (x, y, z) | yaw | pitch | vertical fov | fit |
|---|---|---|---|---|---|
| drone 2 (east) | (30.1, 41.2, 389.3) | 260.7 | -26.4 | 50.6 | 6 points, rms 13 px of 1329 |
| drone 4 (east-north-east) | (21.1, 72.6, 321.5) | 234.5 | -36.4 | 46.3 | 5 points, focal length fixed to drone 2's, rms 17 px of 1200 |
| ground 01 (north-east of the entrance) | (4.0, 7.4, 405.5) | 270 | 6 | 40 | by eye: the point fit would not settle (rms 16-42 px), see below |

### Same-angle checks

- **Drone from the east (2016):** the double comb, the bands beside the hall, the lanterns, the arrow with its walls and the
  blue tank, the glass slope bending round it, the entrance hall's green roof and glass, the awning and the north-east head
  sit where the photo has them. Different: the photo's windows show white blinds and sills; the awning is larger in the
  photo (fabric let down in summer); the entrance hall's roof shows three fields from this angle (five here); fewer trees.
- **Drone from the east-north-east (2016):** the head's corners, the chevron, the arrow and the plant agree. Different: roof
  plant on the north arm and the head (white units, ducts) is missing; the head has punched windows with white blinds in
  the photo where the model has ribbons.
- **Ground, north-east of the entrance (2015):** the entrance hall's north-east face with its corner, pier and doors, the
  prow's point above it with one row of windows clear of the hall's roof, and the arrow's wall with the tank behind it.
  The pose is by eye: the photo's horizon sits about 60 % down the frame (cropped or shifted lens), which the pinhole fit
  does not model. Different: the photo's glass mirrors the trees and its frames are finer (0.9 m); its windows are
  groups of three narrow casements with dark blind boxes; there are hedges and a bench where the render has lawn.
- **From the air (DOP 2025):** outline, the pointed prow, the arrow deck and tank, the bands, the lanterns and the entrance
  hall's diamond with its fields agree to about 2 m (the aerial photo leans the roofs). Different: the new white hall south
  of the west wing is missing; roof plant on the north arm; a low glass roof south of the entrance hall.

### Unsure

- The windows: modelled as 2.7 m openings in groups every 3.6 m; the photos show three narrow casements with external
  blinds and dark boxes above them.
- Whether the ground floor and the canopy differ on the faces no photo shows (west, north, south and the courts).
- The west face: the laser edge is at u -0.5 to -1, LoD2's at 0 (kept).
- The arrow deck's inside (walkway, openings, plant) is one deck with one plant block and the tank.
- The entrance hall's roof fields (five from the aerial photo, three seen in the drone photo).

## Photo inventory

Looked at in batch 5c (single thumbnails, not in the repository): "MPQ 20151021 01.jpg" to "06.jpg" (CC0, 2015),
"MPI-Quantenoptik 2016-08-15 1.jpg" to "4.jpg" (CC BY 4.0, Ghost writ0r), "MPQ Garching.jpg" (CC BY-SA 3.0, 2010). Not
looked at: "Max-Planck Institute for Quantum Optics - panoramio.jpg" (CC BY-SA 3.0). The "IPhO-de-2019R4" photos are
interiors. Still missing: any view from the west, north or south.

## Modelling plan

Done in batch 5c for the main building as `tools/models/mpq.mjs` (about 6,100 triangles); the plan as written in batch 5b:

- Blocks on the LoD2 outline split into the hall (to 20.3), its side strips (18.3) and the wings (16.0); the arrow head as
  its own block; the low entrance part at 10.3 with a green roof.
- Skylight bands as `glassWhite` strips on the wing roofs; parapets as thin walls.
- The west hall and store: simple blocks with roof plant boxes.
- The glass structure at (0, 362): three low gabled glass roofs (`glassWhite`) on a light frame, 2.5-3 m high.
- The new hall: a white-roofed block from the aerial photo.

**Easy to medium:** the plan is orthogonal. **Unknown:** facade materials, colours and window rhythm (fetch the CC0
photos first), the storey height, the height of the new hall, the architect.

## Left out (batch 5c)

- The west hall (`26857177`), the store (`26857185`), the sheds (`26857193`, `26857197`, `105263849`) and the glass structure
  east of the car park (`41731137`, `5284377`) stay LoD2: no photo shows them.
- The new white hall (2025, x -142 to -100, z 437-455) is in neither LoD2 nor the laser points; its height is unknown.
- A low glass roof of about 6 x 7 m, 0.5-1 m above the ground, south of the entrance hall at about (-38, 424); roof plant on
  the north arm and the head; window blinds; interiors.
