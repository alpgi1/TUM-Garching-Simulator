Status: modelled by hand in batch 5d (`tools/models/cos.mjs`, 2,812 triangles); researched in batch 5b.

# Center for Organoid Systems (COS)

LoD2 `DEBY_LOD2_108698313` (NavigaTUM 5132, Boltzmannstraße 12; OSM way 1275027418, 5 levels, start date 2026) and the
small box `DEBY_LOD2_108899870` south of it (the annex, see below). Both are replaced by the model `cos`.

A box of four storeys clad in upright larch boards and battens, ringed by anthracite bands at every floor (a deep one over
the ground floor), with a technical storey of silver standing-seam sheet on top. The larch does not stop at a level line:
its top edge is one inclined plane, highest at the north-west corner and lowest at the south-east, where it is the parapet
of a roof terrace. The top storey is a C open to the east round a light court; east of it the terrace, and in the
north-east the building steps back twice.

## Facts

- Opened by TUM on 5 October 2026: a timber-hybrid modular research building ("Modul-Forschungsbau"), more than EUR 40 M
  (HighTech Agenda Bavaria, Heinz Nixdorf Foundation, TUM), nine research groups (TUM press release "TUM eröffnet neues
  Zentrum für Mini-Organe").
- NavigaTUM floors U1, EG, 01-04, about 150 rooms.
- Probably the "laboratory building in Garching" in a reference of the structural software maker Dlubal (structural design
  for execution: Lignaconsult; design: GFM; general contractor regineering GmbH; timber ZP GmbH): four storeys and a
  technical storey on the roof, about 30 x 40 m, glued-laminated skeleton with beech and steel beams and cross-laminated
  timber slabs; architects named there Lang Hugger Rampp. The reference gives the address as Boltzmannstraße 15, so this is
  likely but not certain. Not used for any measurement.

## What the model is based on

The 2022 laser points show only the excavation and the 2025 aerial photo shows the building under construction (white
membrane over the whole roof, the court opening, the lower south-east part and the steps in the north-east). The finished
building is known from the LoD2 2026 (outline from the cadastre of 20 October 2026, roof heights from source 6000) and from
three photos: NavigaTUM 5132_0 (winter 2025/26 or later, finished), and two photos from the Dlubal reference taken on
1 July 2025 (facade complete, site fences still up). The model follows the LoD2 outline and roof steps; everything on the
faces comes from the photos, with the camera of each photo solved against the LoD2 corners.

## Sources

| Source | Used for | Licence |
|---|---|---|
| LoD2 2026, roof heights from source 6000 (Bayerische Vermessungsverwaltung) | outline, roof steps, the annex box | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | outline, court opening, terrace and steps (under construction) | CC BY 4.0 |
| Laser points 2022 (same) | only the excavation | CC BY 4.0 |
| NavigaTUM photo of 5132 (`https://nav.tum.de/cdn/lg/5132_0.webp`), Alexander Pach | west and south faces, bands, windows, doors, top storey, annex, tank, stele | CC BY 4.0 |
| Dlubal reference "Laborgebäude in Garching" (photos P1080709, P1080711, 1 July 2025) | south face and its windows, top storey, roof hood, west face | reference only |
| TUM press release, 5 October 2026 | facts | facts only |
| OpenStreetMap | entrance, lamps, chargers, footway | ODbL |

Photos are reference only; none is in the repository. Panoramax has no coverage here; the Commons photos under this name
are older than the building.

## Measurements

World metres: x east, z south, y above 470 m. Frame of the model: origin at the north-west corner (362.4, -532.3), u along
the north face (bearing 98.1 degrees), v at right angles (about south); the box is u 0-29.0, v 0-39.2.

- Ground (baked terrain): 3.3-3.7 along the south face, 3.5 at the south-west corner, 3.9 at the north-west, 4.0-4.2 on the
  east side and at the annex.
- Bands: the deep one over the ground floor 8.4-9.1 (0.22 m proud), thin ones at 11.0, 15.0, 18.85 (LoD2 roof steps 11.1,
  15.1, 18.9; the solved cameras put the band tops there within 0.1 m).
- The top of the larch is a plane: 21.85 at the south-west corner, 23.4 at the north-west, 20.3 at the south-east (three
  solved photos; 21.65-22.0 at the south-west, 20.0-20.5 at the south-east, 23.1-23.5 at the north-west). In the model
  `23.4 - 0.0535 u - 0.0395 v`.
- The silver storey: coping 24.5 (photos 24.3-24.7; LoD2 says 23.8, which is taken as the roof inside the parapet). On the
  south face it ends at u 20.1 (LoD2; photos 19.8-19.9); louvre on its south face at u 2.45-4.4, 22.3-23.5.
- Window rows (sill, head): ground floor 4.45-6.5, floor 01 9.1-10.7, 02 13.1-14.5, 03 16.1-18.35; on the short faces taller
  narrow windows 9.2-10.8, 12.3-14.8, 16.1-18.7.
- West face: ten bays a floor, windows 2.2 m wide, the first 1.0 m from the south-west corner, 3.8 m apart (photo 5132_0
  with the solved camera: starts 1.1, 4.8, 8.6, 12.5, 16.0, 19.9, 23.6, 27.4, 31.2, 35.0).
- South face: two narrow windows a floor at u 11.7-13.0 and 20.3-21.6 (P1080709: 11.8-13.1 and 20.4-21.7; 5132_0: 11.5-12.7
  and 20.0-21.0). Ground floor from the west: dark corner post 0-0.6, glazed door 2.4-3.7, the double main entrance
  5.5-8.85 (head about 6.8), a glazed door 11.8-13.15, a dark service door 15.35-16.2 with a fire-brigade inlet beside it;
  dark joints in the boards at u 0.8, 5.0, 9.4, 14.1 (and on, the rest hidden by the annex).
- Roof: an exhaust hood near the south-west corner, about u 5.5-6.9, v 35.6-37.4, top about 26 (seen in P1080709 and
  P1080711, triangulated); two vents near the silver's east end; lightning rods about 2.6 m tall along the west and south.
- Annex (`108899870`): (366.9, -488.3) (374.9, -487.2) (374.2, -482.5) (366.2, -483.7), 3 m high (top 6.85). It belongs: the
  solved camera of 5132_0 puts the LoD2 box exactly on the low larch annex with a dark fascia and a door in its south face.
  A white upright tank (probably liquid nitrogen), about 2.4 m across with a dome top at about 8.75, stands behind its east
  end (from the photo ray; placed at u 21.0, v 46.3, a metre clear of the annex).
- Stele: the blue TUM sign "5132 Boltzmannstraße 12, Center for Organoid Systems and Tissue Engineering" at (347.2, -488.2),
  about 0.85 m wide and 2.55 m tall, on a low concrete plinth.
- Not part of COS: `DEBY_LOD2_108698307` (402-406, -497 to -487, 2.6 m), east of the building.

## Model (batch 5d)

- Larch walls from 3.6 m below ground to the inclined plane: below the deep band over the ground floor warmer, more orange
  boards (`cosLarchLow`, also the annex), above it pale natural larch, light beige with grey streaks and strong
  board-to-board variation (`cosLarch`; the overcast photo 5132_0 shows about #c8ad86 to #b9a07c there). Windows of three
  panes with a top light (`cosWindow`, 0.2 m deep, dark reveals), glazed doors (`glassDoor`) reaching into the ground.
- Bands as thin blocks in `darkSteel`; the floor 02 and 03 bands step back with the east face. Dark joints in the ground
  floor's boards, dark posts at the ground floor's corners.
- The silver storey (`physics2Roof`) as a C round the court: outer walls from the larch's edge up to 24.5, inner walls from
  the terrace (18.9) or the court's larch (15.1-18.9, windows of floor 03) up; membrane roof at 23.8 with a 0.3 m parapet.
  A door and louvres face the terrace.
- Terrace (membrane at 18.9) with thin larch parapets up to the inclined edge and a light railing along the south and east.
  The north-east steps (11.1 and 15.1, LoD2) as gravel roofs with low parapets.
- Annex as a larch box with a dark fascia and a larch-clad door, bitumen roof; the tank as a white column with a dome.
- Ground: paving along the south face and round the annex and tank, the car park in front of the south-west part.
- 2,812 triangles (1,998 solid).

## Same-angle checks (batch 5d)

Cameras solved in a scratch tool (pinhole with roll; LoD2 corners at the band heights 11.1, 15.1 and 18.9, plus the corners
of the concrete box Boltzmannstraße 10a for P1080709), rendered with `tools/check/views.mjs` and turned by the roll:

| Photo | Camera (x, y, z) | yaw, pitch, roll | vertical fov | fit |
|---|---|---|---|---|
| 5132_0 (3840 x 2565, principal point 2093, 1478) | 335.35, 6.20, -480.08 | 57.81, 10.16, -1.13 | 55.85 for a 1416 x 1000 render, cropped to 1299 x 868 | 8.8 px |
| P1080709 (1944 x 1296) | 346.70, 6.03, -442.55 | 22.27, 9.12, -0.64 | 26.84 | 4.8 px |
| P1080711 (1944 x 1296) | 311.37, 8.65, -461.78 | 44.43, 5.51, 0 | 26.66 | 2.9 px |

- **5132_0, from the south-west:** outline, bands, the inclined larch edge, the silver storey and its louvre, the ten bays of
  the west face, the narrow windows and the four doors of the south face, the annex, the tank and the stele sit where the
  photo has them. Different: the photo is overcast, so its larch looks paler than the sunlit render; the real boards are streakier; cars and the
  mulch bed along the west face are missing; the annex in the photo reaches a little further east than the LoD2 box.
- **P1080709, from the south behind Boltzmannstraße 10a:** the south face's windows, bands and the larch edge falling to the
  east, the silver storey's end, the terrace railing, the hood and the vents agree. Different: the concrete box 10a in front
  is LoD2 (taller and lighter than the real one); the real silver is bluish in sun.
- **P1080711, from Boltzmannstraße to the west-south-west:** the west face's bays and rows, the narrow sliver of silver at
  the north-west and the hood beside the south-west corner agree. Different: trees in front are placed differently.
- **Aerial (h 160, straight down) against the 2025 aerial photo:** outline, court opening, terrace and steps line up; the
  photo still shows the construction membrane.

## Left out or unsure

- The east and north faces have no photo: windows there follow the west and south faces; the east face's steps follow
  LoD2 (11.1 and 15.1, 1.5 m each). The terrace's north end then has a tall parapet where the inclined plane is high.
- The silver storey's height (24.5 here, LoD2 23.8) and the inclined plane are photo measurements, good to about 0.3 m.
- The ground floor on the south face east of the annex (the window at u 23.4-24.8 is a guess), the court's walls and floor,
  the roof plant except the hood and two vents.
- Whether the Dlubal reference is this building (the address differs).
- Interiors, the EV chargers, the TUM mark on the stele, the cars.
