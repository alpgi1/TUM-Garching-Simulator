# StudiTUM Garching

Model: `tools/models/studitum.mjs`, in place of LoD2 `DEBY_LOD2_108180804` (the only LoD2 part). Batch 5b.

A student house by the Staatliches Bauamt München 2, built 2017-2019. It has four storeys and a setback top storey, on a
footprint of about 33 m x 13 m. The ground floor has a 6 m clear height and holds the foyer, a cafeteria, a seminar room
and a study lounge, with galleries; the upper floors hold seminar and study rooms; the top storey holds a multi-purpose
room and the roof terrace. The walls are white render with dark bronze window frames. A bronze sheet frame box runs along
the north face over the entrance, and the west wall is painted olive. In front of the west end stands a free screen of
bronze expanded metal on a steel frame. It hides an open escape stair up to the roof terrace and leaves a covered terrace
open at the south-west corner. The roof terrace has a timber deck and a bronze parapet.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Staatliches Bauamt München 2, project page and opening notice | storeys, use, dimensions, terraces | reference only |
| bbi-statik.de project page (structural engineers; photos 01-04) | poses bbi02 (north-west) and bbi03 (west); screen, frame box, windows | reference only, nothing copied |
| Studierendenwerk München pages (photos "aussen", "Dachterrasse", "EG Aufenthaltsraum") | pose of the north-east photo; east windows; roof deck and parapet | reference only, nothing copied |
| Laser points 2022 (Bayerische Vermessungsverwaltung) | outline, deck, parapet, top storey, frame box, screen frame, ground | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | roof, paving around the house | CC BY 4.0 |

## Measurements

The building's own frame: centre (143.45, -404.1), the long sides turned 8.15 degrees from east. s runs east, t runs north. Heights are
world y (metres above 470 m).

| Part | Measure |
|---|---|
| Ground | 4.4 north, west and east; about 4.9 south |
| Main body | s ±17 (laser ±17.1), t ±7 (laser ±7.1); roof deck 17.6, bronze-capped parapet 19.0, about 0.9 m wide |
| Top storey | s -6.95 to 10.35, t -7 to 4.1 (flush with the south wall); roof 20.95, parapet 21.5; lift overrun s 3.2-6.2, t -5.9 to -3.4, to 21.9 |
| Entrance recess (north) | s -6.0 to 8.8, 1.1 m deep, 4.4 to 7.9, glazed |
| Frame box (north) | s -16 to 16.2, 0.45 m out from the wall, 7.9 to 10.85 (laser top 10.8); glass band 8.4-10.35 |
| North windows | 1.9 m wide at s -14.25, -11.3, -8.4, -5.35, -2.3, 4.6, 7.7 (west edges); rows 11.7-13.85 and 15-17.2 |
| East windows | three columns 2.4 m wide, their north edges at t 5, 2.1, -0.8; rows 7.7-10.5, 11.7-13.85, 15-17.2 |
| West wall (olive) | glass doors 4.4 to 7.0 at t -5.25 to -2.85 and -2.15 to 0.25 (under the screen's opening); windows above them 8.05-10.55; one window per upper storey at t -2 to 0.1 |
| Screen | at s -19.75, expanded metal from the ground to 16.9, an open steel frame on top to 19.0; the south side from 10.6 to 16.9 |
| Screen opening | the west face is open from the south corner to t 1.4 and up to 10.6, and the south side is open below 10.6 |
| Escape stair | behind the screen north of t 1.4: landings 7.6, 10.85, 12.55, 14.25, 15.9, 17.6 (decorative, closed off by a mesh partition) |

The south face has no photo. It has the north face's window rhythm, glass doors to the sunken terrace at s 5.2-9.3 and a
row of windows in the top storey.

Ground paint (all `slab`): the terrace under and in front of the screen and the paved strip west of it, from the north
pavement to the path in the south; the flat yard east of the house inside the hedge; a strip along the south wall at s -13
to -1.5. All are pale paving on the 2025 aerial photo.

## Comparison poses

All renders use `node tools/check/views.mjs ... --port <port>` with the free camera. The photos were solved with a pitched
pinhole model (yaw, pitch, focal length). The camera height of bbi03 was fixed at 6.0.

| Photo | Camera | Render |
|---|---|---|
| bbi02 (bbi-statik, north-west) | go [121.25, 7.19, -424.25], yaw 140.37, pitch 18.91, fov 52.98 | 1000x650 |
| bbi03 (bbi-statik, west) | go [100.32, 6, -403.81], yaw 84.02, pitch 10.54, fov 55.96 | 732x975 |
| "aussen" (Studierendenwerk, north-east, 533x300) | go [183.94, 5.11, -417.96], yaw 246.67, pitch 16.66, fov 25.73 | 1066x600 |
| DOP20 crop x 101-186, z -425 to -385 | go [143.5, 1000, -384.3], yaw 0, pitch -89.9, fov 2.3 | 1000x470 |

The free camera's pitch stops at -88.8 degrees. That is why the aerial camera stands 20.7 m south of the centre of its view.

## Left out or unsure

- The south face, the top storey's walls and the west windows of the upper storeys are not seen in any photo. They are made
  from the laser outline and the north face's pattern.
- The sunken terrace (s 5-9.5, about 4.35) and the light well (s 12-16.5, about 2.6) on the south side are not modelled
  as pits. The ground runs flat past them.
- The expanded metal is opaque here, with no see-through material. The band of mesh at the top of the screen (16.9-19)
  is left open, so the frame shows against the sky where the photo shows a light grid.
- The mesh partition at t 1.4 behind the screen is assumed.
- The deck is a weathered grey-brown, as on the 2025 aerial photo; the 2019 photo shows new brown timber.
- The parking bay west of the house (x 102-112) is sett with grass joints in the photo, but the OpenStreetMap ground
  paints it as asphalt. That ground was not changed.

### Covered corner, batch 29

The west and south-west openings under the screen already exist. The walking test
in `tools/check/avenue.mjs` follows the west pavement into the covered terrace and out along the
southern edge of the opening. The hedge south of the terrace and the screened stair remain solid.
No surveyed public shortcut across the student house has been established.
