Status: modelled by hand in batch 5d (`tools/models/manchot.mjs`, 2,904 triangles).

# Jürgen Manchot Lecture Hall Building ("Interimshörsäle II")

LoD2 `DEBY_LOD2_108180813`, Lichtenbergstraße 2b, NavigaTUM 5416. Place `manchot`.

A square timber box of 30.7 by 30.6 m and 10 m high, clad all round in level larch boards whose upper part swells in and
out, so that the top edge waves against the sky. Two lecture halls for 380 and 450 seats, about 750 m²; opened in autumn
2018 and named after Jürgen Manchot (Manchot Foundation). The TUM press release 35064 (5 November 2018) names Deubzer
König + Rimmel as the architects, as for the 2011 "Interims-Audimax" near MI (black wavy spruce boards), whose wood
construction and facade design this building takes up.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022 (Bayerische Vermessungsverwaltung) | outline, parapet, roof, the warp near the north face, roof plant | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | roof lights, plant, membrane colour, landing, car park, gravel strips | CC BY 4.0 |
| LoD2 2023 (same) | footprint | CC BY 4.0 |
| Commons "Garching Lichtenbergstrasse 2b a.jpg" (2022, from the south-east) | south and east faces, warp, doors, plinth, colour | CC BY-SA 4.0, reference only |
| Commons "Garching Lichtenbergstrasse 2b b.jpg" (2022, from the south-west) | west and south faces, warp, doors, vent, colour | CC BY-SA 4.0, reference only |
| NavigaTUM image `5416_0` (2018, Andreas Heddergott, from the south-west) | west and south faces when new | TUM press photo, reference only |
| TUM press release 35064 (2018) | name, halls, area, opening, architects | facts only |
| OpenStreetMap (relation 18811016; entrances, the metal grid footway 1359645351) | entrances, landing | ODbL |

No Panoramax coverage, and no photo of the north face. Photos are reference only; none is in the repository.

## Measurements

World metres: x east, z south, y above 470 m. Local frame: origin at the north-west corner (83.4, -476.3), u along
bearing 98.1 degrees (east), v at right angles (south).

**Footprint** (LoD2, laser and OSM agree): (83.4, -476.3), (113.8, -471.9), (109.4, -441.6), (79.1, -446.0); local u
0-30.7, v 0-30.6.

**Heights.** Ground 4.5 on the north and by the west doors, 4.1-4.3 on the south, the east and the middle of the west face.
Floor level about 4.5 (the north entrance is on a path at 4.5; door sills 4.25-4.45 in the photos). Parapet level at 14.4
on all four sides (laser, 14.36-14.46); roof 12.8 (laser, 12.6-12.9). Concrete plinth up to 4.3 (photo a).

**The warp.** Each face is a ruled surface: straight along the plinth (up to 4.5) and offset at the parapet by
0.02 + 0.38 cos(2π · 6 s / L), s along the face, L its length: six waves a face, crests 0.40 m out at the corners and
every 5.1 m, troughs 0.36 m in between, the offset growing linearly with height. Measured three ways:

- the laser points of the top edge along the north face: crests about 0.4 m out at u ≈ 0, 5, 10, 15.5, 20.3, 25.5, 30;
- the sky line of photos a and b, against a straight parapet in the solved cameras: crest to trough 0.7-0.9 m on the
  south, east and west faces, with the same period and phase (crests at the corners) on all of them;
- the camera fits: with the four top corners moved out by 0.4 m on both axes the corner fit improves from 17.7 to 14.3 px
  (photo a) and from 10.9 to 6.8 px (photo b); 0.2 and 0.6 m fit worse.

**Openings** (photos a, b and 5416_0 in the solved cameras; s from the face's first corner, clockwise on the map):

| Face | What | Where | Heights |
|---|---|---|---|
| north | main entrance (OSM; no photo): taken as two pairs of doors like the side doors | u 12.6-17.7, post u 14.95-15.35 | 4.5-7.5 |
| east | two pairs of glazed doors, a larch post between | v 25.7-30.2, post v 27.8-28.2 | 4.25-7.45 |
| south | one tall glazed door of two leaves | u 12.8-14.8 | 4.35-7.42 |
| west | two pairs of glazed doors, a larch post between | v 25.35-30.1, post v 27.7-28.1 | 4.45-7.45 |
| west | a low vent of open boards (three dark slots) | v 13.4-18.8 | 4.98-5.4 |

The doors sit 0.35 m deep in reveals of fresh, unweathered larch, with a transom pane about 0.45 m below the head and light
aluminium frames.

**Facade.** Level larch boards about 9 cm high with open joints; fresh orange-brown in 2018, weathered by 2022 to a dark
grey-brown with brown streaks and strong contrast from board to board (about #6f5f50 to #8a7663 in photos a and b, some
boards near #5a4c40).

**Roof.** Membrane, beige-grey with dirt in the aerial photo (OSM `roof:colour` #D8D8D8); a metal cap on the parapet.
Eleven square roof lights about 1.1 m wide at (u, v) (1.7, 1.5), (28.8, 1.5), (1.7, 9.0), (4.6, 9.0), (14.0, 8.6),
(23.4, 9.0), (28.8, 9.0), (1.5, 24.0), (4.6, 24.0), (23.5, 24.0), (28.8, 24.0). Ventilation plant (aerial photo and laser):
a frame of galvanised ducts at 14.1-14.2 (west leg u 6.3-7.8, east leg u 18.8-20.2, arms along v 2.6-5.2, ducts along
v 27.8-29.6), two air-handling units u 9.2-13.2 and 14.0-18.6 from v 7-9 to 27.8 at 15.6-15.8, two high ducts across
them at v 18.5-19.6 and 21.0-22.4 up to 16.1, an L of ducts near the west parapet (u 2.2-7.0, v 18.6-27.2, 14.5) and one
near the east parapet (u 21.0-26.6, v 18.4-26.4, 14.4), two pipes in the north-east. Lightning rods about 3 m above the
parapet (photos a and b); the ones at the south-west and south-east corners are confirmed by both cameras.

**Surroundings.** A landing of metal grating before the east doors (u 30.7-34.4, v 24.9-30.6, at 4.25; aerial photo and
photo a). A car park with two disabled bays south-east of the building (u 26.5-33.4, v 31.6-39.5). Light gravel strips at
the foot of the south and east faces; a lawn strip and the paved path along the east; paths on the north and the west.

## Model

`tools/models/manchot.mjs`. Each face is built as a grid of 60 columns (plus the opening edges) with rows at the wall's
foot, the plinth, 4.5, 9.5 and the parapet, and at the openings' sill and head in their columns only (the columns' edges
are straight lines, so no cracks open). Points are moved out by the warp and drawn along the face so that neighbouring faces
meet at the corners; normals come from the surface itself, so the waves shade smoothly. Texture coordinates run along the
face and level in height, so the boards stay level as in reality. The doors are set back panes with reveals, the posts
between the pairs boxes of fresh larch. Roof membrane inside a straight inner line 0.65 m from the footprint, its inner
parapet face, and a cap from the waving top edge to that line. Plant, roof lights and rods are not solid.

New surfaces: `manchotLarch` (level boards 9 cm, open joints, weathered grey-brown, strong board-to-board variation), `manchotDoor` (two leaves and a transom pane in
aluminium frames), `manchotRoof` (beige-grey membrane). The door reveals and posts use `cosLarch`.

## Same-angle checks

Cameras solved from the three visible corners of each photo (top at the parapet's corner crest, bottom at 4.3), image
centre as the principal point; renders turned by the solved roll and blended 50 % over the photos. Views as given to
`tools/check/views.mjs` (yaw 0 north, fov vertical):

| Photo | Camera (x, y, z) | Yaw, pitch, roll | fov, image | Fit |
|---|---|---|---|---|
| a (2022, south-east) | 119.58, 5.63, -427.38 | -35.34, 8.36, 0.30 | 52.24 for 1440x1080 | 14.3 px of 1920 |
| b (2022, south-west) | 59.67, 5.69, -435.11 | 55.96, 6.09, -0.32 | 42.66 for 1440x1080 | 6.8 px of 1920 |
| 5416_0 (2018, south-west) | 72.09, 5.75, -435.44 | 48.09, 0, -0.56 | 75.6 for 1440x1560, top 960 rows | 25 px of 3840 |

Photo 5416_0 has its converging verticals corrected (a shifted lens or the same done later): it is fitted as a level camera
whose principal point lies 800 px below the image centre (cy 2080 of 2560, f 2683 px), and rendered as a taller image
cropped to the photo.

- **a**: the sky line of the render runs within a few pixels of the photo's along both faces, waves in the same places; the
  south door, the east doors and the landing line up; the plinth band, the car park and the path match. The real boards show
  more contrast and a warmer brown close up; the car park's bays and markings are not drawn.
- **b**: sky line within a few pixels along the west and south faces; the west doors with their post and transom, the vent,
  the south door's head line up. A white bin cage before the south face (2022) is not modelled, nor the lamps.
- **5416_0**: the waves, doors and the south door line up; the corner crest stands up to about 30 px (of 1440) higher in the
  photo, within what the 25 px fit allows. The larch was fresh orange-brown then; the model takes the weathered state.
- **Aerial** (camera 400 m up, 8.4 m south of the centre because the free camera stops at about -88.8 degrees): outline, roof
  lights, plant layout, landing and car park line up.

## Left out or unsure

- The north face and its main entrance: no photo exists; the entrance is modelled like the side doors.
- The lightning rods other than at the south corners; the model has one at each corner.
- Small parts of the plant (thin pipes, supports, the units' panels), the downlights in the door recesses, door handles.
- The bin cage south of the building (photo b, 2022; not in the 2025 aerial photo), signs and lamps (lamps are props).
- Whether the crests are a little larger than 0.4 m at the corners (photo 5416_0).
