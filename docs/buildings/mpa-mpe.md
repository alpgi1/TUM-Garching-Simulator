Status: modelled by hand in batch 5c (`tools/models/mpampe.mjs`, id `mpampe`, section "MPA and MPE as modelled");
researched in batch 5b.

# Max Planck Institutes for Astrophysics (MPA) and Extraterrestrial Physics (MPE)

Karl-Schwarzschild-Straße 1 (MPA) and Gießenbachstraße 1 (MPE), in the west part of the Max Planck site, north of the ESO site. The two
institutes are joined: MPA's star-shaped building in the south, MPE's long blocks (X2, X5) in the north, a connecting
wing (X2C) between them. Building names follow the institutes' X codes as OpenStreetMap carries them. Everything lies
inside the data area.

## Facts

- **MPA** moved to Garching in 1979, about 50 m from the later ESO building, and is physically joined to MPE. The
  architect is probably **Fehling + Gogel**: Bauwelt (25/2014) mentions their "neighbouring building here in Garching"
  when describing ESO, and the MPA shares ESO's entrance idea of a ramp-bridge through a front court to a first-floor
  foyer. Not confirmed by a primary source.
- **MPE** was founded in 1963 and has been an independent institute since 1991. A Deutsche Digitale Bibliothek photo dates
  the X2 building to 1972 (unsure). X5 (west, link, east) is younger; its date was not found.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022 (Bayerische Vermessungsverwaltung) | heights of every part | CC BY 4.0 |
| DOP20 aerial photo 2025, 20 cm (same) | plan shapes, roof surfaces | CC BY 4.0 |
| mpa-garching.mpg.de (history, page 27871); Bauwelt 25/2014; hiddenarchitecture.net (ESO) | facts | facts only |
| OpenStreetMap | building names (X codes), levels | ODbL |
| Commons "MPI-Astrophysik 2016-08-15 1.jpg", Ghost writ0r (drone, MPA from the south-west) | MPA plan, materials, entrance; same-angle check | CC BY 4.0, looked at only |
| Commons "MPI-Astrophysik 2016-08-15 2.jpg", same author (drone, MPA from the south-south-west, closer) | court, east block, towers; same-angle check | CC BY 4.0, looked at only |
| Commons "MPI-Extraterrestrische-Physik 2016-08-15.jpg", same author (drone, MPE X2 from the north-west) | X2 facades, lanterns, flue, X5; same-angle check | CC BY 4.0, looked at only |

**Panoramax has no photo here** (searched again in batch 5c). Nothing downloaded is in the repository. "ESO-Headquarters
2016-08-15 1.jpg" shows ESO, not the MPA; "Garching Universita.jpg" shows the LRZ and IAS area.

## Parts

| part | LoD2 | outline / where | laser roof | LoD2 top |
|---|---|---|---|---|
| MPA main building | `5284459` (OSM relation 3315967 "A (MPA)", 4 levels) | x 210-308, z 196-262, 73 points, round courtyard as inner ring | 11.4-23.8, see below | 23.7 (flat) |
| MPA extension "AE" | `52738496` | (220.2, 209.1) (224.7, 197.4) (248.0, 206.3) (247.5, 207.4) (253.9, 207.7) (253.7, 213.8) (251.2, 213.7) (252.2, 217.1) (250.6, 217.6) (244.6, 215.2) (243.5, 218.0) | 15.5-15.6, up to 17.5; small observatory dome at about (242, 212) | 15.7 |
| Connector X2C | `5284461`, `52738498` | (251.2, 205.8) (252.9, 173.4) (256.1, 173.5) (256.7, 168.2) (264.1, 169.9) (263.6, 173.9) (265.9, 174.0) (264.3, 206.7); small part x 254-263, z 206-214 | 14.9-15.0, plant to 16.1 | 15.1 |
| MPE X2 (west) | `5284432` | (195.5, 154.3) (199.9, 134.8) (231.3, 141.9) (230.8, 143.7) (227.9, 143.0) (223.8, 160.7) (212.1, 158.1) (212.6, 155.8) (199.3, 152.8) (198.8, 155.0) | 15.6-15.7, plant 17.4-18.2 | 18.3 (too high) |
| MPE X2 (east) | `5284460` | (223.8, 160.7) (227.9, 143.0) (230.8, 143.7) (231.2, 141.9) (270.6, 150.9) (266.1, 170.4) | 15.3-15.4, roof units 17.0-17.8 | 15.5 |
| MPE X2B | `5284431` | (192.6, 182.2) (199.4, 152.7) (212.6, 155.8) (205.9, 185.3) | 10.4 | 10.5 |
| MPE X2L ("service") | `8486866` | (167.3, 197.9) (175.3, 162.8) (186.9, 165.4) (178.9, 200.6) | shallow gable, ridge 12.4 at about z 185, eaves 10.7-11.4 | 12.4 (gable) |
| small annex by X2L | `41731139` | (179.2, 199.6) (180.3, 194.7) (188.3, 196.5) (187.2, 201.4) | about 10 | 10.0 |
| MPE X5 West | `5284462` | (274.2, 188.6) (274.4, 158.7) (276.5, 152.1) (301.4, 157.8) (305.8, 179.8) (291.3, 176.5) (291.2, 185.2) | 17.5, flat green roof; low strip 8.1 on the south and west | 17.5 |
| MPE annex west of X5 | `41731383` | (267.2, 165.9) (269.5, 155.5) (275.3, 156.8) (274.4, 158.7) (274.3, 172.6) (271.9, 172.1) (273.1, 167.3) | about 14.5 | 14.5 |
| MPE X5 Verbindung (link) | `41731381` | (303.0, 165.5) (320.1, 169.5) (320.7, 172.5) (303.6, 168.5) | glass hall 15.3-17.8 | 17.3 |
| MPE X5 Ost | `5284473` | (318.5, 161.7) (364.1, 172.1) (362.5, 179.2) (361.0, 178.9) (360.1, 182.8) (361.6, 183.2) (359.6, 192.1) (323.0, 183.7) | 17.3-17.6, green roof, plant to 20.3 | 17.5 |

Ground 3.7-4.3 around MPE, 4.2-5.8 around MPA.

Further east, on the same site but not checked against an owner: X4 (`5284477` x 365-383, z 175-212, roof 12.4-12.5 with a
part to 15.9; `5284475` x 361-374, z 210-223, roof about 11.7), the guest casino "CG" (`5284474`, `5284541`, top 8.5-9.6),
`5284479` (x 393-406, z 180-198, top 13.7), `41731379` (a small link at x 373-383, z 171-177). `107650565` (x 300-318,
z 139-150, height 1.5) is at ground level: a flat structure, not a building.

## Measurements: MPA main building

World metres, y above 470 m.

A star around a round courtyard. LoD2 inner ring x 254.2-277.5, z 212.8-235.3: centre about (265.9, 224.1), radius about
11.5 (the laser's open part is smaller, radius 8-10, around (266-270, 228), because trees fill the edge).

- Ring and arms around the courtyard: roofs 14.2-14.8 (the bulk; laser median 14.4).
- South-west arm, two storeys: x 210-232, z 226-243, roof 11.4-11.8.
- East block, the tallest: roof 20.0-22.4, with a tower peaking at about 23.8 near (283-287, 225).
- South: a fan of wings, x 250-300, z 240-262.
- **Entrance:** a ramp-bridge from the south-west, about x 235-252, z 240-250, to the first floor (compare ESO).
- The connector X2C runs north from the ring at x 251-266 to X2 at z 168.

## LoD2 against the laser

- 5284459 (MPA) is one flat prism at 23.7: right only for the east tower; the bulk is 9 m lower, the south-west arm 12 m
  lower. Its outer outline is right where no neighbour or tree touches it.
- 5284432 (X2 west) has its top at 18.3; the roof is at 15.6-15.7 with plant up to 18.2.
- 5284462 (X5 West) includes a low strip (8.1) on its west and south sides: the 17.5 block itself is set back about 3 m from
  the LoD2 edge there (edge check at (274, 174), (299, 178), (291, 181)).
- The other parts agree within about 0.3 m.

## MPA and MPE as modelled (batch 5c)

One model, `mpampe` (about 10,200 triangles), in place of all thirteen LoD2 parts in the table above. World metres, y above
470 m. Materials reuse the kit; no new surfaces.

| part | form | heights | surfaces |
|---|---|---|---|
| MPA arms round the court | the LoD2 outer ring (73 points), wall by wall | roof 14.05, white coping 14.4 | `studiRender` with three ribbons |
| south-west wing (points 69-12) | two storeys | coping 11.6; step wall to the arms | `studiRender`, single windows every 3.6 m |
| south finger (points 50-63) | the fan in the south-east | 14.4 | grey concrete (`physicsPlanter`), narrow windows every 2.4 m |
| entrance (points 64-65) | glass between red walls, glass roof over the gap at 13.8 | 3.2-13.6 | `miRed`, `glassTall`, `miRoofGlass` |
| court | round, radius 11.2 round (265.9, 225.1) (aerial photo; LoD2's inner ring is a rough 19-gon); paved crescent on its east side | walls to 14.4 | `studiRender`, glass ground floor, two ribbons |
| east block | E1 17.8, E2 (x 282-291, z 217.6-228.4) 21.7, E3 (x 280-288, z 228-234) 20.0; octagonal shaft r 2.0 at (279.3, 224.6) to 23.8; a pale slope from 19.4 at z 234 down to the arms at z 241 | laser | grey concrete, `whitePanel` slope |
| stair towers | round, r 2.4, at (245.0, 255.8) and (235.4, 239.4) | to 15.0 | grey concrete |
| ramp-bridge | (237.6, 247.6) to (252.8, 238.65), 2.8 m wide, concrete parapets 1.0 m, three pillars, over a paved sunken court | deck 5.8 to 7.6 (laser 5.8 at the path, 7.5 at the top) | `plate`, `concrete` |
| AE | LoD2 outline; glass ground floor, two rows of windows; dome r 2.8 on a drum 15.2-16.4; fan plant on the west end | 15.6 | `studiRender`, `whitePanel` dome |
| X2C | LoD2 outline (two parts merged), three rows, plant box | 15.0 | `studiRender` |
| X2 | LoD2 outline (two parts merged); three storeys of punched pairs of windows every 2.9 m; west end with a row of windows on top and the entrance glazed over two storeys, the glass turning the north-west corner; steel flue r 0.35 to 17.3 at the north-west corner | gravel roof 15.6, coping 15.95 | `concrete`, `ribbon`, `glassTall`, `gravel` |
| X2 lanterns | two north lights, u 8-26 and 34-61.5 along the building from its north-west corner: glass nearly upright on the north (v 5.85 to 6.4, 15.6 to 18.1), ridge 18.2 at v 6.8, ribbed slope down to v 12.7; a smaller ribbed housing at u 28.5-32.5; four condensers, plant boxes, pipes along the north and west edges | laser section at x 214 | `glassDark`, `ribLight` |
| X2B, annex | flat blocks | 10.4, 10.0 | `concrete`, `bitumen` |
| X2L | gable along the long axis | eaves 10.4, ridge 12.3 | `whitePanel`, `ribLight` |
| X5 West | four-storey block set back behind a one-storey strip on the west and south | 17.5, strip 8.1 | `whitePanel`, `sedum` |
| annex west of X5, X5 Ost | flat blocks | 14.5, 17.5 | `whitePanel`, `sedum` |
| X5 link | glass bridge (laser 15.3-17.8) and a steel pergola of 7 x 7 beams over the gap (laser: a grid with the ground seen through it) | 17.3, pergola 17.8 | `glassTall`, `darkSteel` |

The court's footprint is cut north-south into two rings through the court (the bake takes no holes), so the court is not
painted as building and keeps its trees.

### Photo poses (pinhole with pitch, scratch solver)

| photo | camera (x, y, z) | yaw | pitch | vertical fov | fit |
|---|---|---|---|---|---|
| MPA 1 (south-west) | (220.1, 48.8, 266.4) | 44.0 | -46.7 | 72.8 | 6 points, rms 34 px of 1440 |
| MPA 2 (south-south-west) | (222.9, 57.2, 300.8) | 21.2 | -34.1 | 55.1 | 5 points, rms 12 px of 1200 |
| MPE (north-west) | (187.8, 45.5, 103.0) | 132.1 | -29.4 | 60.9 | 5 points, rms 19 px of 1440 (the three X2 roof corners within 5 px) |

### Same-angle checks

- **MPA from the south-west (photo 1):** outline, court, entrance with red walls and glass roof, ramp, both towers, the
  east block with its slope and AE with its dome sit where the photo has them. The render is framed slightly closer (fit
  34 px). Different: the arms' white walls carry plain ribbons where the photo shows sills and white rounded parapet lips;
  the ramp is one lane where the photo shows a ramp and a lower drive beside it; much fewer trees (tree layer).
- **MPA from the south-south-west (photo 2):** grey towers, finger and east block now read as in the photo. Different: the
  court's north-east wall is glazed over two storeys in the photo (here one glass row); the zigzag of small square windows
  that follows the stair in the arm south of the entrance is missing; the east block's shaft is octagonal here and looks
  more like a chamfered rectangle in the photo.
- **MPE from the north-west:** X2's corners, coping, the lanterns' upright glass and ribbed slopes, the housing between them,
  the flue and the west entrance match. Different: the photo (2016) has a car park where the MPP's new building stands
  today; the lantern glass reads light grey; the coping is a little thinner than the real one; X5 West's points fit only to
  about 50 px (identification of its corners unsure).
- **From the air (DOP 2025):** outlines and the court agree; the copings now read as bright rims as in the photo. Different:
  roof plant and the small domes are fewer; the court's crescent is paving here and may be a low glazed walk.

### Unsure

- The court's crescent (paving or a low glass roof) and its glazing all round.
- The east block's shaft (octagon or chamfered rectangle) and E1-E3's exact plan; the slope's material.
- X2's ground floor rows (the ground floor windows sit close to the lawn in the photo), the south face of X2 and X2B, the
  east end, X2L and X5's facades (no photo from the south or east).
- The ramp's lower drive and the sunken court's exact shape.

## Photo inventory

Looked at in batch 5c (single thumbnails, not in the repository): "MPI-Astrophysik 2016-08-15 1.jpg" and "2.jpg" (the MPA
from the south-west and south-south-west), "MPI-Extraterrestrische-Physik 2016-08-15.jpg" (MPE X2 from the north-west),
all CC BY 4.0. "ESO-Headquarters 2016-08-15 1.jpg" shows ESO and "Garching Universita.jpg" the LRZ and IAS area: neither
shows this site. No Panoramax photos. Still missing: any view from the north or east of the MPA, and of X5 and X2L.

## Modelling plan

Done in batch 5c as `tools/models/mpampe.mjs` (about 10,200 triangles); the plan as written in batch 5b:

- **MPE blocks (easy).** X2, X2B, X5 West and X5 Ost are flat-roofed blocks on their LoD2 outlines at the laser heights;
  window bands per storey (storey height not measured; about 3.5 m from the 11-12 m eaves of three-storey parts). Green
  roofs (`sedum`) on X5, gravel or bitumen on X2. X2L: a shallow gable (`roof` with ridge along the long side). X5
  Verbindung: a glazed hall (`glassWhite` or `glassTall`).
- **MPA (medium).** The star: split the LoD2 outline into the ring around the courtyard, the arms and the east block, each
  a block at its own height; the courtyard as a hole; the ramp-bridge like ESO's. The small dome on AE: a half sphere of
  about 2-3 m (`tube` rings or a faceted cap, `whiteSteel`).
- **Surfaces:** unknown until the facades are seen. Fetch the Commons photos first.

**Hard:** MPA's star plan and its height steps; nothing is known yet about its facades. **Leave out:** the courtyard trees
beyond what the tree layer gives.

## Left out or unsure

- Facades seen in photos only from the south-west (MPA) and the north-west (X2); the other faces follow those (batch 5c).
- Left out: interiors, the courtyard's own trees beyond the tree layer, the small roof domes, the ramp's lower drive.
- The MPA's architect (probably Fehling + Gogel) and the dates of X2 and X5.
- Which of X4, CG and 5284479 belong to MPE, MPA or the IPP site.
