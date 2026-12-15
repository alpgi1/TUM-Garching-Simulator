Status: modelled by hand in batch 5d (`tools/models/mll.mjs`, id `mll`, section "MLL as modelled"); researched in batch
5b. Its neighbour north, LoD2 `5323126`, is the Chair of Urban Water Systems Engineering: `docs/buildings/sww.md` (model
`sww` in the same file).

# Maier-Leibnitz-Laboratorium (MLL), Am Coulombwall 6

Model: `mll` in `tools/models/mll.mjs`.

The accelerator laboratory run jointly by LMU and TUM: the MP tandem Van de Graaff accelerator, commissioned in 1970, in a
pressure tank about 25 m long, with experiment halls I and II (LMU visitor information). A large flat-roofed hall block with a
sunken inner court on the roof, a lower block south, and a ring of small annexes: a low hall east, a red gable hut, horizontal
gas tanks north. Outside the reactor fence, at the east edge of campus.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022 (Bayerische Vermessungsverwaltung) | heights, inner court, annexes, tanks | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | outlines, roof colours, parking | CC BY 4.0 |
| LoD2 buildings (same) | parts | CC BY 4.0 |
| OpenStreetMap | car park (683348596), roads | ODbL |
| LMU visitor information on the MLL (PDF, Fakultät für Physik) | tandem, year, halls; its cover photo of the west front from a roof (posed, batch 5d) | short facts only; photo for reference |
| Commons "Maier-Leibnitz-Laboratorium 01.jpg" (2011) | the entrance: panels, ground floor, canopy | CC BY-SA 2.5 |
| NavigaTUM 5120, 5121, 5160 | the LMU accelerator, the Atlas hall, the UCN test stand in the hut | facts only |

Commons "Maier-Leibnitz-Laboratorium 02.jpg" to "25.jpg" are interiors. Panoramax has none.

## LoD2 parts

| LoD2 | outline | top | what it is |
|---|---|---|---|
| 5323124 | (704.1, -587.8) (710.8, -635.6) (768.5, -627.3) (761.7, -579.6) | 13.6 | main block with the accelerator hall (OSM 23316538, "office", 2 levels) |
| 5323125 | (721.7, -554.5) to (755.9, -580.4) | 12.2 | south block (same OSM way) |
| 5323151 | x 765.4-780.3, z -630.9 to -600.8 | 9.9 | east annex, joined to the main block: include it |
| 5323150 | x 762-776, z -601 to -572 | 9.1 | the red gable hut, "UCN-Hütte" in LoD2 and OSM (159713511) |
| 5323149 | x 753-766, z -635 to -630, h 2.9 | 7.3 | the westmost of the tanks north, or a shed beside them |
| 5323146 | x 700-717, z -575 to -556, h 10.5 | 14.7 | a separate unnamed building south-west (OSM 683348597): not part of the MLL as far as known |
| 108180748 | x 726-735, z -549 to -538, h 3.8 | 8.0 | a shed south of the south block |
| 108698317 | x 710-716, z -664 to -653 | 7.2 | a canopy north-west (most likely bicycles) |

The main parts are right. LoD2 misses the sunken court on the main roof (it shows a flat 13.1 roof) and most of the horizontal tanks.

## Measurements

World metres, y above 470 m; ground 4.2-4.4.

- Main block: roof 13.0-13.3 (bitumen membrane, dark grey in the aerial photo), parapet 13.6-13.7. A sunken court or light
  well at x 722.5-740, z -611 to -596, floor 8.5-8.6, with plant inside (11.2-11.8 at x 729-737) and a light parapet. Roof
  plant: a box at about (718, -614) and a smaller one at (735, -623).
- South block: flat roof 11.9-12.1, parapet 12.1-12.3, light grey roof; a faint north-south line at x about 737 in the aerial
  photo (a joint; the laser shows no ridge).
- East annex: roof 9.8 (x 767-777.5, z -628 to -609), lower steps at 8.8 north and south of it (z -631 to -628 and -609 to -604),
  and a lower part 7.3-7.4 at z -604 to -597.
- Red gable hut: ridge 9.0-9.1 running north-south at x about 768, eaves 7.8, span x 763-773; red roof.
- Tanks north: three horizontal white cylinders at x 755-790, z -645 to -630, tops 7.0-7.8 (about 3.5 m across), lying east-west.
- Ground: asphalt road and car park west (x 690-705), a road along the north, trees and meadow south and east.

## Modelling plan (batch 5b, superseded by "MLL as modelled")

- `block` + `roof` for the two blocks and the annex, the sunken court as a hole in the roof slab with inner walls down to 8.5;
  the hut with two sloping slabs (`terracotta`), the tanks as `tube`s with caps (16 sides).
- Facades unknown: assume light metal panels (`greyPanel`/`whitePanel`) with few windows, roller doors on the hall.
- About **2,500 triangles**. Easy in form; all facades need a photo.

## Left out or unsure (batch 5b)

- Every facade, door and sign: no photo.
- What the south-west building 5323146 is.
- What the hut is used for (UCN: ultra-cold neutrons, by its name).

## MLL as modelled (batch 5d)

`tools/models/mll.mjs`, model `mll`: replaces `DEBY_LOD2_5323124` (main block), `5323125` (south hall), `5323151` (east
annex), `5323150` (UCN hut) and `5323149` (shed by the tanks); 1,174 triangles. Frame: origin (710.8, -635.6), the main
block's north-west corner; u along bearing 98.1 degrees, v at right angles to the south. World metres, y above 470 m;
ground 4.25 all round (laser 4.2-4.3); walls start at 0.65.

New surfaces (`src/look/kitmaterials.js`): `mllAggregate` (storey-high panels of light exposed-aggregate concrete,
1.6 m wide, joints only upright), `mllWindow` (the window band's 1.6 m panes in black frames), `mllGlassGF` (the ground
floor's glass, 1.25 m high between the sill panels and the louvre band), `mllRoller` (roller doors in light slats) and
`mllRedRoof` (the faded red sheet of the garages, the hut and the cabin). The rest reuses existing surfaces: `black`
sill panels, louvre band and columns, `glassDoor`, `greySteel` sills, doors, rods and fascias, `mensaAlu` canopy,
`atomeiRoof` membrane, `concrete` and `whiteSteel` copings, `frm2Membrane` and `mensaRoof` on the south hall, `ribLight`
walls of the south hall, garages, hut and container, `ribDark`, `greyPanel`, `mensaRust`, `bitumen`, `gravel`, `sedum`,
`blue`, `louvre`, `whitePanel`.

| Part | Form (local u, v; heights y) | Source |
|---|---|---|
| main block | u 0-58.3, v 0-48.3; roof 13.2, coping 13.65, 0.5 m wide | LoD2, laser (13.2, 13.6-13.7) |
| west front | panels from the ground to the coping, joints every 1.6 m from the north corner; at v 0-12.8 and 46.4-48.3 full height, a roller door v 1.7-6.15 to 7.25; at v 12.8-46.4 bands: the ground floor 1.5 m back under a soffit at 6.9, a band of panels 6.9-8.5, the window band 8.5-11.45 set 0.45 m back, panels to the top | LMU photo, posed (camera (621.8, 20.8, -634.7), yaw 102.5, f 1060 px, rms 1.9 px), entrance photo |
| ground floor | behind the arcade: black sill panels to 5.1, glass to 6.35, a black louvre band to the soffit; glass doors v 16.6-19.8 to 6.35; black columns at v 19.8, 26.4, 33.6 and 40 | entrance photo; the columns south of the door assumed |
| canopy | u -2.2-0, v 16.6-19.75, 6.55-6.8, on two rods to the band above; the lettering "BESCHLEUNIGERLABORATORIUM" left out | laser (6.7-6.8), entrance photo |
| other faces | panels; a steel door on the north at u 38.6; the window band turns the south-west corner to u 1.9-20.5, a steel door on the south at u 11.1; the east front plain | assumed |
| sunken court | u 16.1-34.2, v 23.05-37.35, floor 8.55 in gravel with a planted corner and two planters, white rim 0.45 m wide; its faces in panels with a window band 9.4-11.45 | LoD2, laser, aerial (white rim, plants); faces assumed |
| roof plant | a dark box u 7.6-14.2, v 18.4-23.2 to 14.9; two brown boxes; eight white hatches 1.1 m square | laser, aerial |
| south hall | u 22.2-52.4, v 48.3-78.8, light corrugated sheet, roof 12.0 behind a parapet to 12.25, a darker strip u 35.9-38.1; roller door on the south u 38.5-44.5 to 8.75, steel doors west and east | LoD2, laser, aerial, LMU photo; doors assumed |
| east annex | three flat parts in panels: north u 57.1-69.7, v -3.6-0 at 8.85 with a vent to 10.1; a vestibule u 55.1-57.1; the middle u 58.3-69.7, v -0.4-13.6 at 9.85; south v 13.6-18.8 at 8.85 with a dark roof; light copings; a roller door and a steel door east | laser, aerial; faces assumed |
| garages | u 58.3-65.3, v 18.8-26.7, red sheet roof falling east 7.8 to 7.3, two roller doors east | OpenStreetMap "garages", laser, aerial |
| UCN hut | u 58.3-70, v 26.7-55, light corrugated walls to 7.4, red gable roof, ridge 9.15 at u 64.15, 0.35 m over the east wall and the south gable; a roller door and a steel door east | LoD2, OpenStreetMap, laser, aerial; doors assumed |
| north yard | two white tanks 2.8 m across along u 39.6-58.6, axes v -13.95 and -10.1 at 6.4, coned ends, on concrete saddles; a cabin u 43-51.55, v -7.95 to -5.1 to 7.9 under a red roof; a white container u 51.55-63.8 to 7.0; the shed u 42.1-54.5, v -5.1 to -2.2, roof 8.2 to 7.2; two containers u 11.5-16.4 by the north-west corner | laser 2022 (tanks 7.8), aerial 2025 (the two containers) |
| south-west | two light boxes u 2.2-4.6 and 8-10.8, v 51.4-53.6, 2.6 m high | laser, aerial |
| ground | paving along the west front (u -4.6-0, v -1 to 33) and in the arcade; gravel round the tanks; paving east of the garages and along the hut and the annex | aerial |

Footprints: the main block with the arcade's notch, the south hall, the annex, the garages, the hut, the shed, the cabin
and the container.

### Same-angle checks

- **LMU visitor information, west front from a roof** (cover photo, posed with `tools/survey/pose.mjs`), against a render
  from the same camera: outline, height, the roller door, the banded part with the window band and the arcade, the roof
  plant, the south hall behind. Different: the trees and the car park in front (ground and trees are the bake's), the
  sculpture by the road; the photo's panels look lighter and more streaked.
- **Entrance photo (Commons 01)**, against a render from about 7 m south-west: the full-height panel north of the arcade,
  the bands above, the sill panels, glass and louvre band, the doors and the column south of them, the canopy on its rods.
  Different: the canopy's lettering and the BMZ sign are missing; the photo's aggregate is coarser; a door stands open.
- **From the air (DOP 2025)**, from 200 m: outline of every part, the court with its white rim, roof plant, red roofs, the
  annex's dark step, tanks, cabin, container, shed, the two containers, the boxes south-west. Different: the court's floor
  is dark in the photo (shade, plants); the photo's roofs are patchier.
- **Player views**: in front of the entrance looking north-east, and from the north-west corner along the west front.

### Checks

`npm run check:map`: no problems. `npm run check:walk -- --model mll --runs 300`: 48 approach walks and 300 random runs,
no problems.

### Unsure

- The north, east and south faces and the court's faces (no photo): plain panels, the window band on the south assumed.
- The doors other than the entrance and the roller door on the west.
- The tanks' use (most likely the tandem's insulating gas) and their ends; the cabin, container and shed.
- The south hall's doors and the hut's and garages' doors.
- Left out: the canopy's lettering, the BMZ sign, the sculpture by the road, the building `5323146` south-west (OSM
  683348597, not part of the MLL as far as known) and the shed `108180748` south of the south hall; both stay LoD2.
