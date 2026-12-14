Status: researched in batch 5b for a later wave; not modelled yet.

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

**Panoramax has no photo here.** No facade photo was looked at.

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

## Photo inventory

Commons (not downloaded, titles from `photos.md`): "MPQ 20151021 01.jpg" to "06.jpg" (CC0, 2015, the best start),
"MPI-Quantenoptik 2016-08-15 1.jpg", "2.jpg", "3.jpg", "4.jpg" (CC BY 4.0), "MPQ Garching.jpg" (CC BY-SA 3.0, 2010),
"Max-Planck Institute for Quantum Optics - panoramio.jpg" (CC BY-SA 3.0). The "IPhO-de-2019R4" photos are interiors.

## Modelling plan

One file, `tools/models/mpq.mjs`. About 6,000-9,000 triangles.

- Blocks on the LoD2 outline split into the hall (to 20.3), its side strips (18.3) and the wings (16.0); the arrow head as
  its own block; the low entrance part at 10.3 with a green roof.
- Skylight bands as `glassWhite` strips on the wing roofs; parapets as thin walls.
- The west hall and store: simple blocks with roof plant boxes.
- The glass structure at (0, 362): three low gabled glass roofs (`glassWhite`) on a light frame, 2.5-3 m high.
- The new hall: a white-roofed block from the aerial photo.

**Easy to medium:** the plan is orthogonal. **Unknown:** facade materials, colours and window rhythm (fetch the CC0
photos first), the storey height, the height of the new hall, the architect.
