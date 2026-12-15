Status: MPP modelled by hand in batch 5c (`tools/models/mpp.mjs`, section "MPP as modelled"); IPP and MPCDF researched in
batch 5b for a later wave, not modelled yet.

# Max Planck site east: IPP, MPCDF and the new MPI for Physics

The Max Planck land-use polygon (OSM way 242534848, "Max-Planck Institute") spans x 153-785, z -137 to 382 and holds 123
LoD2 buildings with 58,353 m² of footprint, all inside the data area. MPA and MPE in its west part have their own dossier
(`mpa-mpe.md`). This file covers the rest: the Max Planck Institute for Plasma Physics (IPP) with ASDEX Upgrade, the Max
Planck Computing and Data Facility (MPCDF), and the new building of the Max Planck Institute for Physics (MPP) on
Boltzmannstraße. It is a **site inventory** with detailed measurements only for MPP, the one building that faces the main
campus street; the IPP halls need their own measuring when their wave comes.

## Facts

- **IPP** (address Boltzmannstraße 2): founded 1960, part of the Max Planck Society since 1971. Main building D2, with the
  visitor centre and library near it.
- **ASDEX Upgrade** (tokamak) stands in hall L6: assembled from 1988, inaugurated 2 August 1990, first plasma 21 March 1991.
  The hall's walls are 2 m and its ceiling 1.8 m thick (radiation shielding).
- **MPCDF**: the computing centre, building D2B ("Rechenzentrum Garching").
- **MPP**, Boltzmannstraße 8: by Brechensbauer Weinhart + Partner (Munich); the institute moved from Munich at the end of
  2023, inauguration 27/28 June 2024, cost 72.8 million euros. Two units under one facade that wraps them like a clasp: a
  laboratory and office building, and a workshop building; 11 seminar rooms, Café Heisenberg in the entrance hall. Solar
  panels on the roof (OSM).
- Also on the site: "Excellence Cluster Universe (R1)" (LoD2 5284483), the Max Planck Semiconductor Laboratory (HLL,
  Isarauenweg 1; an OSM node only, under construction).

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022 (Bayerische Vermessungsverwaltung) | heights | CC BY 4.0 |
| DOP20 aerial photo 2025, 20 cm (same) | MPP roofs, solar panels, courtyard | CC BY 4.0 |
| ipp.mpg.de (history, ASDEX Upgrade); mpg.de 22137904 and 22137993 (MPP inauguration) | facts | facts only |
| OpenStreetMap | building names (IPP codes), MPP architect and levels | ODbL |
| Photo of the MPP west side with the entrance, Massimo Fiorito, on mpp.mpg.de and bauen.mpg.de (press photos, 2024) | MPP rows, box, hall, beam; same-angle check | © photographer, looked at only |
| Photo of the MPP from U6 exit C (north-west), Massimo Fiorito, mpp.mpg.de (2024) | MPP workshop faces, belt; same-angle check | © photographer, looked at only |
| Commons "Luftaufnahme Wiki.jpg", GradIrm, 7 August 2025 (aerial from the south-west) | MPP roofs, south face; same-angle check | CC BY-SA 4.0 |

**Panoramax has one photo near the MPP (2021, from (144, -33), before completion) and none of the rest.** Nothing
downloaded is in the repository.

## MPP (LoD2 `DEBY_LOD2_108427330`, OSM way 887356258, 3 levels)

World metres, y above 470 m. Ground 4.6-5.0 all round.

LoD2 outline (12 points, clockwise from the south-west): (202.0, 112.4) (208.7, 83.1) (204.0, 81.9) (208.2, 63.3)
(213.0, 64.4) (226.0, 7.5) (271.0, 17.7) (262.1, 57.1) (249.1, 54.1) (247.2, 62.7) (278.5, 69.8) (265.4, 126.9); inner ring
x 228-245.8, z 49.7-62. Both units are turned about 13 degrees clockwise from the grid. The outline fits the laser within
0.25 m; only the west facade at z 63-83 stands 1.5-2 m further out.

- **Laboratory and office unit (south).** About 67 x 62 m: (214.0, 51.9) (279.3, 67.0) (265.4, 127.2) (200.1, 112.1) (rectangle
  fitted to the laser; the north-west corner is where the units join). Roof 22.4-22.9 with solar panels (to 23.5-23.9) and
  plant (to 25.8-27.0 near (215-230, 57-68)). A courtyard in the middle, roughly x 222-271, z 68-114, whose floor is a roof
  deck at 15.2-15.7 (over the lower floors) with lawn, paths and small white pavilions or skylights at 16.3-17.0. On the
  courtyard's west side a strip at 18.8.
- **Workshop unit (north).** About 55 x 49 m: (218.4, 6.3) (273.0, 13.2) (266.8, 62.2) (212.1, 55.3) (fitted). Roof edge band
  at 19.0-19.5 round a recessed field at 18.1-18.2 (about x 227-275, z 13-50) with eight square skylights; green roof.
- **Between the units:** at x 237-280, z 54-63 the laser reaches the ground (4.7-5.0): an open lane, crossed by a low
  structure at about 11-12 at x 237-243. The units are joined on the west, x 212-235, where the roof carries plant.
- West of the building a long covered walk or shelter along Boltzmannstraße (OSM way 1125815236, "roof", x 226-239,
  z -26 to 9), and bicycle stands.

**LoD2 errors:** one prism, top 25.5 = ground 1.9 + 23.6: the ground is 3 m too low and the roof is the plant's height, not
the 22.5 of the main roof or the 19 of the workshop.

## MPP as modelled (batch 5c)

`tools/models/mpp.mjs`, 9,320 triangles, replaces `DEBY_LOD2_108427330` (the MPP) and `DEBY_LOD2_108427328` (the low store
north of the workshops, the "roof" of OSM way 1125815236). Everything is laid out in the building's own frame: origin
(215.78, 55.2) = the laboratories' north-west corner, u along the long sides (13.4 degrees clockwise from east), v across.

**Lesson: the laser of 2022 is a construction site.** Scaffolds stand 1-2 m in front of the west face (decks every 2 m,
7 to 23, railing to 25; `tools/survey/points.mjs` shows them at once) and two bays wide round the entrance box, and the
first model took them for a projecting "clasp" band 2.3 m in front of the west face and a box 8.3 m deep. The photo poses
showed both wrong: the west face is one plane (u 0), and the box is 5.5 m deep. Read every MPP laser edge with the points
view before trusting it.

| Part | Plan (u, v) | Heights |
|---|---|---|
| laboratories | u 0-64.3, v -0.6-58.4; courtyard u 14.5-51, v 12.8-45.2 | roof 22.5, coping 22.9; court deck 15.4 |
| court wing (one storey on the deck) | u 14.5-18.5, v 27-41 | roof 19.0 |
| workshops | u -0.3-45.3, v -49 to -8.6 | edge 19.05, coping 19.45; green field 18.15 over u 9-44.6, v -37.8 to -21; eight skylights |
| hall between the units | u 0-14, v -8.6 to -0.6 | terrace 17.45 to u 4.5, roof house to 19.05 behind |
| beam over the hall (the workshops' top band running on) | u -0.3-1.2 | 18.25-19.6 |
| belt (ribbed, 0.8 m proud) | workshops' west face v -47 to -8.6; labs' north-west corner v -2.1 to 8 | 13.8-15.2 |
| entrance box | u -5.5-0, v 8-28.5 | 9.6-15.7; perforated shutters 10.4-14.6 |
| link across the yard | u 26-33, v -8.6 to -0.6 | 10.8 (laser 2022; unsure) |
| store north | u -1.2-4.95, v -83.4 to -49 | 7.6 |

Rows (west photo, heights read on the solved pose): ground floor glass 5.0-7.8 (set back 0.5 m, on the south side 1.5 m),
high windows 8.3-8.8, band to 11.0, storey 1 ribbon 11.0-13.0, strip 13.3-13.8, band to 15.2, storey 2 tall windows with a
transom 15.2-18.2, band to 19.4, storey 3 ribbon 19.4-21.6, parapet to 22.9. The workshops' west face has the same rows up
to storey 2; its north, east and south faces have ribbons at 10.3-12.7 and 14.9-17.2 (north photo). The hall: glass ground
floor and high windows, band to 11.0, glass 11.0-16.3, dark fascia to 17.45 and a railing.

Materials: `mppClad` (bronze ribbed sheet), `mppPanel` (smooth dark panels of the box, fascia, infills), `mppMesh`
(perforated shutters), `mppRibbon` and `mppTall` (window ribbons in bronze frames); court walls `studiRender`.

**Photo poses** (`tools/survey/pose.mjs`):

| Photo | Camera (x, y, z) | Yaw | f (px) | Horizon | Fit |
|---|---|---|---|---|---|
| west side, 3000 x 2002 | (194.1, 7.21, 40.0) | 150.1 | 1518 | y 1488 | 3.4 px on the two west corners; box within 30 px |
| from U6 exit C, 3000 x 2000 | (223.3, 9.35, -93.3) | 173.8 | 4215 | y 1464 | 18 px; rendered from (224.0, 10.5, -76.0), fov 43.8, because the exit's roof is in the way |
| aerial from the south-west, 1920 x 1080 | (95.9, 76.9, 183.7) | 56.8 | 2037 | y -102 | 15 px (a drone photo with its verticals straightened) |

**Same-angle checks** (renders in the batch scratch folder, `mpp4-west`, `mpp2-nw`, `mpp4-sw-air`, `mpp3-air`): the outline,
the corners, the box, the hall with its beam and the roof plant match within a few pixels. What still differs: the window
ribbons are single big panes where the real ones are narrow casements in bronze frames; the glass reads grey against the
dark ribbons of the photos; the green roofs are a uniform brown where the real sedum is mottled red and green; the court
garden is lawn only; the forecourt furniture, the bicycle stands and the parasols of the café terrace are missing.

**Unsure:** the link across the yard (only in the laser of 2022); the hall's roof house (2022: one roof at 18.9 over the whole
hall; the 2025 aerial and the west photo show the terrace and a white house); the belt across the hall (not modelled: the
west photo shows none); the store's south end (glazed in the aerial photo, modelled as a glass strip).

## Site inventory (larger buildings)

Laser heights are percentiles of the top surface inside each LoD2 footprint (0.5 m grid): a median near the LoD2 top means
the prism is about right; a wide spread means steps, sheds or plant. MPA and MPE parts are in `mpa-mpe.md`.

| LoD2 | name (OSM) | x | z | area m² | LoD2 top | laser median | laser p90 |
|---|---|---|---|---|---|---|---|
| 108427330 | MPP, Boltzmannstraße 8 | 202 to 279 | 8 to 127 | 5913 | 25.5 | 19.1 | 22.9 |
| 5323132 | L6 | 548 to 615 | 84 to 175 | 4054 | 19.8 | 19.1 | 19.8 |
| 5284497 | ZW | 467 to 542 | 207 to 273 | 3287 | 15.7 | 11.7 | 16.0 |
| 5284494 | I1 | 430 to 539 | 91 to 140 | 2622 | 15.3 | 14.2 | 14.5 |
| 5323133 | L5 | 572 to 624 | -7 to 64 | 2340 | 17.0 | 11.4 | 17.0 |
| 108698306 | unnamed office | 587 to 667 | -61 to -7 | 2315 | 22.1 | 20.0 | 22.2 |
| 5284476 | C2 | 341 to 390 | 87 to 133 | 1562 | 16.4 | 14.8 | 15.0 |
| 5284478 | D2A | 362 to 402 | -9 to 51 | 1485 | 15.0 | 13.1 | 14.9 |
| 5284485 | D2 | 400 to 445 | -5 to 44 | 1321 | 18.4 | 16.8 | 17.0 |
| 5323139 | L6 | 542 to 597 | 165 to 194 | 1084 | 20.0 | 19.1 | 21.5 |
| 5323186 | HS1 | 626 to 657 | 42 to 97 | 1071 | 12.6 | 11.5 | 12.4 |
| 5284480 | EZ2+3 | 387 to 416 | 185 to 253 | 974 | 20.4 | 20.5 | 20.6 |
| 5284489 | L7 | 438 to 479 | 37 to 71 | 943 | 19.2 | 17.0 | 17.1 |
| 5323188 | HS2+HS3 | 638 to 668 | -3 to 47 | 915 | 12.6 | 11.6 | 12.4 |
| 5323182 | NI2 | 614 to 644 | 102 to 147 | 870 | 12.7 | 11.6 | 12.5 |
| 5284464 | unnamed | 283 to 310 | 4 to 61 | 824 | 17.6 | 15.4 | 15.7 |
| 5284487 | EZ4 | 423 to 461 | 187 to 215 | 697 | 19.3 | 19.2 | 19.4 |
| 5284486 | EZ1 | 423 to 451 | 225 to 261 | 668 | 16.5 | 16.4 | 18.3 |
| 5284463 | unnamed | 259 to 315 | -15 to 9 | 639 | 8.9 | 9.0 | 9.1 |
| 5284501 | F1 | 469 to 493 | 286 to 331 | 639 | 10.9 | 10.2 | 10.8 |
| 5284484 | T1 | 400 to 438 | -71 to -36 | 601 | 11.8 | 11.7 | 11.9 |
| 5284488 | L7A | 432 to 473 | 63 to 94 | 585 | 16.9 | 13.0 | 16.9 |
| 5284495 | L3 | 475 to 501 | 13 to 45 | 578 | 12.8 | 12.7 | 12.8 |
| 5284498 | L1 | 491 to 517 | -55 to -23 | 577 | 12.7 | 12.6 | 12.7 |
| 5323130 | L2 | 544 to 570 | -43 to -11 | 577 | 13.0 | 12.6 | 12.7 |
| 5323138 | L4 | 529 to 555 | 25 to 57 | 573 | 12.7 | 12.7 | 12.8 |
| 107408348 | NI3 | 612 to 634 | 143 to 175 | 488 | 12.1 | 11.3 | 12.1 |
| 5284491 | R2/R3 | 438 to 485 | -92 to -73 | 488 | 11.8 | 11.8 | 12.0 |
| 5284416 | HZ | 522 to 549 | 295 to 326 | 484 | 16.4 | 11.3 | 16.5 |
| 5323192 | D3 | 516 to 548 | 61 to 82 | 449 | 14.0 | 13.9 | 14.2 |
| 5323140 | ZW2 | 564 to 586 | 262 to 288 | 446 | 18.7 | 16.5 | 18.3 |
| 5284499 | W2 | 506 to 530 | 9 to 34 | 438 | 14.2 | 13.4 | 14.0 |
| 5323137 | W1 | 515 to 540 | -32 to -7 | 436 | 14.3 | 13.4 | 13.9 |
| 5284483 | Excellence Cluster Universe (R1) | 397 to 439 | -96 to -81 | 432 | 15.3 | 15.2 | 15.4 |
| 5284481 | EZ2 | 396 to 418 | 218 to 262 | 430 | 13.8 | 13.7 | 14.0 |
| 8486668 | Rechenzentrum Garching | 359 to 388 | 45 to 66 | 430 | 12.4 | 12.4 | 13.3 |
| 5323174 | M1 | 568 to 590 | 236 to 262 | 418 | 17.9 | 17.6 | 17.8 |
| 5323180 | PK1 | 598 to 624 | 72 to 94 | 387 | 11.7 | 11.1 | 11.6 |
| 5323173 | X6 | 547 to 579 | -74 to -54 | 384 | 10.5 | 9.6 | 10.3 |
| 5284551 | LS | 488 to 532 | 268 to 285 | 358 | 10.7 | 8.7 | 10.7 |
| 5323131 | PK2 | 556 to 582 | 187 to 205 | 313 | 11.3 | 11.3 | 12.6 |
| 41731181 | L5E | 610 to 627 | 41 to 71 | 300 | 10.4 | 10.8 | 10.9 |
| 5284556 | F3 | 440 to 471 | 278 to 293 | 295 | 9.3 | 9.3 | 9.4 |
| 5284492 | D1 | 462 to 478 | -62 to -35 | 264 | 12.8 | 12.8 | 12.9 |

Points of interest (OSM): IPP visitor centre (382.7, 15.6), library (384.3, 2.0), canteen (361.6, 109.2), the "IPP-Baum"
landmark (261.1, -47), ASDEX Upgrade node (585.7, 163.3) in L6, IPP gate "IPP-Pforte" (LoD2 5284433 and 104553096, x 233-243,
z -47 to -28).

**Unknown buildings:** `108698306` (x 587-667, z -61 to -7, an office per OSM, roof 20.0-22.6) has no name; it may be a recent
IPP building. `5284463`, `5284464` and `104553217` (OSM way 1577594962, x 258-325, z -15 to 61, roofs 9.0 and 15.4) are
unnamed too.

**LoD2 against the laser:** most IPP prisms are within 0.5 m (L1-L4, D1, D3, T1, EZ2+3, R2/R3). Too high: D2 (18.4 against a
roof at 16.8), C2 (16.4 against 14.8), D2A (15.0 against 13.1), I1, ZW and L5 (their prisms take the top of a taller part
for the whole). The shed-roofed halls HS1, HS2+3 and NI2 are flat in LoD2 (laser 10.6-12.6 across the sheds).

## Photo inventory

Commons (not downloaded, titles from `photos.md`, CC BY-SA 4.0, June 2022): "Garching Isarstrasse D2.jpg", "Garching
Isarstrasse D2A.jpg", "Garching campus D2B MPCDF.jpg", "Garching campus Garchinger Muehlbach.jpg", "Garching campus sundial
a.jpg". No photo of L6 is known yet. MPP: see Sources (two press photos looked at, one Commons aerial).

## Modelling plan

- **MPP:** done in batch 5c (section "MPP as modelled").
- **IPP:** most buildings are plain flat blocks; LoD2 with corrected heights (laser median) is a fair start. Hand-model D2
  (main building and entrance), L6 (the ASDEX hall, LoD2 5323132 and 5323139, x 542-615, z 84-194, roof 19.1-19.8), the visitor centre and the MPCDF.
  Shed roofs for HS1, HS2+3, NI2. Budget per building 500-2,000 triangles; the whole site 30,000-50,000 if all are done.
- **Hard:** nothing geometric; the work is the number of buildings and the missing photos.

## Left out or unsure

- Facades of everything on this site except the MPP (no photo looked at).
- What 108698306 and the buildings of OSM way 1577594962 are.
- The heights inside L6 beyond the roof (only the hall's outside matters).
