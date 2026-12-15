Status: modelled by hand in batch 5d (`tools/models/mll.mjs`, id `sww`), without a photo of the building.

# Chair of Urban Water Systems Engineering (Siedlungswasserwirtschaft), Am Coulombwall 3

LoD2: `DEBY_LOD2_5323126`, unnamed in LoD2. It stands north of the Maier-Leibnitz-Laboratorium across Am Coulombwall
(`docs/buildings/mll.md`) and east of the ZQE (`docs/buildings/zqe.md`).

## Facts

- NavigaTUM building 5111 "Siedlungswasserwirtschaft", Am Coulombwall 3, 106 rooms; floors U1, EG, 01, 02 and DG.
- OpenStreetMap way 22998818: building=university, building:levels=2; steps (5) down from its south side.
- The chair's own pages give the same address; they show drone views of its test site and a map, not the building.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022 (Bayerische Vermessungsverwaltung) | heights: roof, top storey, porch, roof lights, ground | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | outline, roof lights, the porch's glazed half | CC BY 4.0 |
| LoD2 buildings (same) | outline | CC BY 4.0 |
| OpenStreetMap | levels, steps | ODbL |
| NavigaTUM | name, floors | facts only |

No photo of the building was found (the chair's website and annual report 2022, NavigaTUM, Wikimedia Commons; Panoramax
has no coverage). Every face is a guess.

## Measurements

Frame: origin (720.4, -705.4), the north-west corner; u along bearing 98.1 degrees, v at right angles to the south.
World metres, y above 470 m.

- Block u 0-59.6, v 0-20.6; roof 12.7, coping 12.9. Ground 3.7-3.9 north, 4.2-4.4 south, a bank rising to 5.5 east.
- Set-back top storey u 5.95-45.0, v 7.13-14.0, coping about 15.35, roof 15.05; vents at u 21.3-24.9, v 9.6-11.6 and a
  white hatch at (32.7, 11.9).
- Roof lights (rectified aerial): a dark row at v 5.6 (u 11.6, 19.4, 25.9, 32.5, 38.8), a white row at v 14.4 (u 11.8,
  19.4, 25.9, 32.5, 41.3, 47.7, 54.4), and a white field over the east end at v 2.6, 6.2 and 9.7.
- A single-storey porch on the south, u 28.4-44.5, v 20.6-24.4, top 8.75: the west half under a dark roof, the east half
  under glass. The OpenStreetMap steps come down from it at u about 33.7, so its floor (the raised ground floor) lies at
  about 5.1.

## As modelled (batch 5d)

Model `sww` in `tools/models/mll.mjs`, 586 triangles; replaces `DEBY_LOD2_5323126`. Walls start at 0.2.

| Part | Form (local u, v; heights y) | Source |
|---|---|---|
| block | u 0-59.6, v 0-20.6 in light concrete; roof 12.7, coping 12.9 | LoD2, laser |
| faces | window ribbons on the long faces: basement lights 4.45-4.9 (north only), the raised ground floor 6.0-8.1 and the upper floor 9.6-11.9, 1.25 m panes in light frames, 1.2 m from the corners; the ends closed | assumed |
| top storey | u 5.95-45, v 7.1-14, roof 15.05, coping 15.35, a ribbon 13.3-14.7 on its long faces; five vents and a hatch | laser, aerial; ribbon assumed |
| roof lights | 27 boxes 1.2 m square, 0.35 m high: glass in the north row, white in the others | aerial |
| porch | u 28.5-44.5, v 20.6-24.4, top 8.75; dark roof west of u 35.2, glass east of it; glass on the south u 35.2-41.5, glass doors u 32.8-35.0 at the raised floor 5.1 | laser, aerial; faces assumed |
| steps | four steps of 0.17 m and 0.35 m deep, u 32.8-35.0, v 24.4-25.8 | OpenStreetMap |

New surface: `swwWindow` (1.25 m panes, 1.5 m high, in light frames). The rest reuses `concrete`, `greySteel`,
`atomeiRoof`, `bitumen`, `miRoofGlass`, `glassWhite`, `glassDoor`, `whiteSteel` and `glassBlue`.

Footprints: the block and the porch.

### Same-angle checks

No photo; checked against the aerial photo (DOP 2025) from 200 m together with the MLL: outline, top storey, the rows of
roof lights, the porch with its glazed half.

### Checks

`npm run check:map`: no problems. `npm run check:walk -- --model sww --runs 300`: 48 approach walks and 300 random runs,
no problems.

### Unsure

- Everything on the faces: material, colour, windows, doors. A photo from Am Coulombwall would settle it.
- How the floors sit (NavigaTUM lists U1, EG, 01, 02 and DG; the model reads 02 as the set-back top storey).
