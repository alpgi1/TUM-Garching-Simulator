Status: modelled by hand in batch 5d (`tools/models/ndb.mjs`, 4,628 triangles); researched in batch 5d.

# NDB building (Naturwissenschaftliche Didaktik und Bauchemie)

LoD2 `DEBY_LOD2_108899871`, Lichtenbergstraße 2c. NavigaTUM 5305 "Modulbau NDB 2" (OSM `ref` 5303). No place yet.

A modular building for science education and construction chemistry west of the Centre for Building Materials, built
2025-2026 by ALHO from prefabricated steel modules: 56 modules, 3,240 m² gross floor area, five levels (ALHO reference
page "Modulares Forschungsgebäude für die TUM in Garching"). NavigaTUM lists the floors EG, 01, 02, 03 and DG and 124
rooms (laboratories for environmental analysis and chemical synthesis, seminar rooms, offices). OSM still tags it
`building=construction` (check date 10 December 2025). Architect: not found.

## Sources

| Source | Used for | Licence |
|---|---|---|
| LoD2 2026 (Bayerische Vermessungsverwaltung; created 28 October 2026 from 2025 data) | footprint, heights of the construction state | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | construction state from above | CC BY 4.0 |
| Laser points 2022 (same) | the ground before the building (nothing built yet) | CC BY 4.0 |
| OpenStreetMap way 1115732914 (`description` "Neubau NDB - Naturwissenschaftliche Didaktik und Bauchemie") | name, address | ODbL |
| NavigaTUM building 5305 | floors, rooms, position | facts only |
| ALHO reference page with a visualisation of the finished building | modules, area, levels; the facade design | facts only; the image is reference only |
| Commons "Kopffüßler (Horst Antes) Garching 3.jpg" (March 2026) | the east face under scaffolding: storeys, blue window elements, the roof storey, the ALHO banner | CC BY 4.0 |

No Panoramax coverage. No photo of the finished building is known; none is in the repository.

## Measurements

World metres: x east, z south, y above 470 m. Local frame of the model: origin at the south-west corner (126.8, -439.1),
u along bearing 98.1 degrees (east, the short side), v at right angles (south); the building lies at negative v.

- **Footprint** (LoD2): 16.1 x 78.1 m, corners (126.8, -439.1), (137.9, -516.4), (153.8, -514.2), (142.7, -436.8);
  turned like the campus grid. LoD2: measured height 23.36 m, five storeys above ground, function 31001_3020 (research),
  ground 3.21.
- **Ground** (terrain): 3.2-3.9 along the long sides, 4.6 at the south end by Lichtenbergstraße.
- **Construction state 2025** (LoD2 roofs): v -78 to -27.5 one storey (7.9); v -29.4 to -19.5 at full height (20.3-21.1,
  and 23.4-26.6 on a core); v -21.5 to 0 at 12.0-13.1, the top of a tall ground floor.
- **Finished building** (visualisation, photo of March 2026): a box of four storeys clad in light grey panels with
  diagonal joints. Windows in anthracite frames in rows, each with a blue-violet reveal and a blue flap standing out at an
  angle on one side. At the south end a block whose ground floor is two storeys high behind dark blue horizontal louvres
  that wrap the south-east corner; two storeys of windows above it (four wide windows on the south face); the glazed
  entrance is cut into the louvres on the east face. On the middle of the north part a roof storey set back from the
  faces, glazed in narrow grey frames (photo: from about v -53 to -25, read with a camera 3 m behind the sculpture whose
  position the aerial photo gives, give or take 2 m). The parapet at 21.1 and the roof storey at 23.4 follow the LoD2 heights; the storeys are 4.1 m (EG floor 3.9).
- **Photo** (east face, March 2026, under scaffolding with a black membrane): four rows of windows with blue elements on
  the north part, the roof storey's vertical mullions, the ground floor's glazing in brown frames at the south part.

## Model (batch 5d)

One model `ndb` in place of `DEBY_LOD2_108899871`, in the frame above.

- **Box**: walls of light grey panels (`ndbPanel`, upright joints every 1.5 m) from below the ground to the parapet at
  21.1; a gravel roof at 20.3 behind a grey coping. Windows 1.3 x 1.95 m at a pitch of 2.4 m (sill 1.0 over each floor at
  3.9, 8.0, 12.1, 16.2) in anthracite frames (`ndbWindow`) with blue reveals (`ndbBlue`) and a blue flap at 45 degrees
  on one jamb, on all four floors of the north part and on the two upper floors of the south block; four wide windows a
  floor on the south face; four tall windows in the south block's west ground floor (no photo).
- **South block** (v -27 to 0): dark blue horizontal louvres (`ndbLouvre`) 0.4 m in front of the tall ground floor on the
  south and the east, up to 12.0; the entrance on the east at v -14.5 to -6.5: glass in brown frames (`ndbGlass`) up to
  8.4 with double doors, the louvres over it.
- **Roof storey**: v -53 to -24, set back 1.6 m from the long faces, a glass band in grey frames from 20.7 to 22.95,
  roof at 23.4 with a coping at 23.8, a lift overrun to 25.0 at its south end; two plant boxes on the main roof to the north.
- **Ground**: a paved strip before the entrance (visualisation).

## Same-angle checks (batch 5d)

| Photo | Camera | What still differs |
|---|---|---|
| Commons "Kopffüßler (Horst Antes) Garching 3.jpg" (March 2026) | `go` [183.88, 9.05, -448.48], yaw 304.1, pitch -5, fov 49 at 1200 x 900 (see cbm.md) | storey heights, the roof storey's extent and the south block line up; the building is under scaffolding and black membrane, so the facade cannot be compared in detail |
| DOP20 2025 (from above) | as for the CBM (cbm.md) | the aerial shows the construction state (the north part one storey); the model shows the finished building |
| ALHO visualisation | not matched (an artist's view) | the model follows its facade design |

Player view: `play` [154.52, -445.9] yaw 278.1 pitch -5, at the entrance on the east face.

## Left out or unsure

- The diagonal joints of the panels: the kit's panel pattern has upright joints only (shared need).
- The window layout on the west and north faces and on the north part's ground floor (no photo); the flat entrance
  canopy over the north part's ground floor seen in the visualisation.
- The extent of the roof storey and of the south block (read from one photo of the building under scaffolding).
- ALHO's 3,240 m² do not fill four storeys of the 78 m footprint (that would be about 5,000 m²); the 2025 LoD2 has the
  north 50 m at one storey. If the north part stays low, the model is too high there. A photo of the finished building
  would settle it.
- The surroundings: OpenStreetMap still has the construction site, so the ground round the building is drawn as bare earth.
