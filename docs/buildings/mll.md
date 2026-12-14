Status: researched in batch 5b for a later wave; not modelled yet.

# Maier-Leibnitz-Laboratorium (MLL), Am Coulombwall 6

Model: none yet.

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
| LMU visitor information on the MLL (PDF, Fakultät für Physik) | tandem, year, halls | short facts only |

No exterior photo found. Commons "Maier-Leibnitz-Laboratorium 01.jpg" to "25.jpg" (2011, CC BY-SA 2.5) are most likely
interiors; worth a look later. Panoramax has none.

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

## Modelling plan

- `block` + `roof` for the two blocks and the annex, the sunken court as a hole in the roof slab with inner walls down to 8.5;
  the hut with two sloping slabs (`terracotta`), the tanks as `tube`s with caps (16 sides).
- Facades unknown: assume light metal panels (`greyPanel`/`whitePanel`) with few windows, roller doors on the hall.
- About **2,500 triangles**. Easy in form; all facades need a photo.

## Left out or unsure

- Every facade, door and sign: no photo.
- What the south-west building 5323146 is.
- What the hut is used for (UCN: ultra-cold neutrons, by its name).
