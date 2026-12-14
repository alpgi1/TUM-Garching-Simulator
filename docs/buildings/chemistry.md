# Department of Chemistry

Model: `tools/models/chemistry.mjs` (about 18,100 triangles), materials `chemistry*` in `src/look/kitmaterials.js`.
First version in batch 5b.

Opened 1977-78, when the faculty moved from the city to Garching. Exposed board-marked concrete, a strict grid: four
laboratory towers (CH2, CH3 in the south, CH6, CH7 in the north) made of north-south blocks crossed by east-west bars.
Every crossing is a "node" that rises two storeys above the roofs, glazed to the west and east, with three white shafts
on its north and south faces. The long sides carry deep balconies on every upper floor, the bars' south sides narrow
ledges, the ends are closed concrete with recessed window bands. Two-storey wings close two courtyards between the
towers. To the south-west lies CH1, the hall and library building, with its rows of north-light roofs facing west; the
main entrance is at its south end, under two concrete canopies. Hofgebäude 1 and 2 stand in the yard to the east.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022, tiles 697/698_5348/5349 (Bayerische Vermessungsverwaltung) | every outline and height, balcony and ledge sections, canopies | CC BY 4.0 |
| DOP20 aerial photo 2025, 20 cm (same) | outlines, roofs, plant, paving, car parks | CC BY 4.0 |
| Oblique aerial from the west (NavigaTUM image `chemie_0`, by Graf-flugplatz) | massing, nodes, shafts, roofs, north lights, colours | CC BY-SA 3.0 |
| NavigaTUM image `5410_1` (Catalysis Research Center, by Andreas Heddergott / TUM) | the south tower's north-east corner: fascia, window and balcony bands, spiral stair | press image, reference only |
| Commons: "Kopffüßler (Horst Antes) Garching 1-7.jpg" (Gerd Fahrenhorst) | main entrance: doors, canopies, paving | CC BY 4.0 |
| Commons: "TB Chemie.jpg" | the library in CH1 (interior, only to read the hall's height) | see the file page |
| NavigaTUM room finder | building names and numbers | - |

Photos are reference only; none is in the repository.

## The grid

Everything is measured in the building's own grid: `a` runs east-north-east, `b` south-south-east, turned 8.118 degrees
from the map, origin at world (53.8, -708.8), the north-west corner of the north-west tower's first block.
World = origin + a (cos 8.118, sin 8.118) + b (-sin 8.118, cos 8.118). The structural bay is 7.2 m. Heights are world
metres. The ground falls from about 6.1 at the entrance in the south to about 0 in the north.

## Measurements

- **North towers:** finished floors 3.65, 7.65, 11.65, 15.65, 19.65 (five storeys above the ground floor), roof 23.45.
  Blocks 23.2 m wide (a 0-23.2 and 57.1-80.5), bars 16 m deep (b 29-45). Nodes at the crossings rise to 30.4, shafts
  to 32.2.
- **South towers:** one storey more (floor 23.65), roof 27.45, nodes 34.45, shafts 36.7. Blocks at a 57.1-80.5 and
  115-138.5, bars at b 108-124.
- **Fascia:** board-marked concrete from roof - 1.15 to roof + 0.55, 0.3 m in front of the window walls on balcony
  and ledge sides.
- **Balconies:** 1.45 m deep (the laser shows the upstand top 1.1-1.45 m outside the roof edge), slab at each floor,
  upstand to floor + 0.65, a white handrail at floor + 1.02. None at the ground floor. The front is a deep beam: in the
  photo of the south-east corner the concrete bands are as tall as the window bands, so the front reaches 1.0 m below the
  floor level (`DOWN`); its lower edge is not in the laser points and is estimated. Concrete posts at every bay.
- **Ledges** on the south sides of the bars: 0.8 m deep, steel rails at floor + 0.5 and + 1.05.
- **Window walls:** olive-grey, windows from floor + 0.85 to + 3.0, dark piers every 7.2 m, light blinds on about half
  the windows (the aerial photo shows many white blinds).
- **Spiral escape stairs** at ten corners, steel, a full turn per 4 m.
- **Low wings:** the two-storey infill round the courtyards (between the towers and CH1) to 11.8 with a sedum roof and
  three roof houses; the hall wing between the two north blocks (b 12-29) to 6.8 with skylight boxes; the lecture block
  north of it to 11.5 with a glass lantern; a one-storey part at 7.6.
- **Courtyard pavilion:** a round drum, radius 7 m, centre (39.5, 97.5), with a shallow dome.
- **CH1:** seven north-south bands (a -14.5 to 37.8), each a stepped profile along b from the laser (top 13.3, lower
  parts 9.9-11). Every band carries north lights (glass slope facing west, 1.0 m high). The main entrance is in the
  south face of the easternmost band at b 154: a recess 1.2 m deep with dark red doors and round windows. Two canopies
  over the terrace (top 8.65, a 23-37.4, b 154.8-159.2 and 164.9-169.2, white underneath), a narrow walkway canopy at
  a 39-40.8.
- **Hofgebäude 1** (a 87.8-108.2, b 57.6-93.6): a stepped roof with clerestories, ridge 11.35, two lean-to annexes;
  **Hofgebäude 2** a flat block to 6.8. A white container block west of Hofgebäude 1 (in the DOP 2025).
- **Roof plant:** a steel lattice and white boxes on the north-east tower's north block, a plant room on the
  south-west tower's north block.
- **Ground:** asphalt yard round Hofgebäude 1, the car park between the south towers, paving under the canopies and on
  the forecourt south of the entrance (a 7.5-58.5, b 169.5-186.5, from the DOP; trees at its southern edge kept).

The Catalysis Research Center's bridge (not part of this model) meets the north-east tower's east end at a 95.3,
b 37-44.6; the two meet flush.

## Same-angle checks

Renders and photos are in the scratch folder of the session, not in the repository.

1. **Oblique aerial from the west** (`chemie_0`, 1600 x 1200). Pose solved from 26 roof corners (rms 5.2 px): camera
   x -446.78, y 321.85, z -654.18, yaw 93.07, pitch -28.31, roll 1.73, vertical field of view 17.81 degrees.
   `sim.go([-446.8, 321.9, -654.2], { yaw: 93.07, pitch: -28.31, fov: 17.81 })`, `?t=15:30` for the photo's light.
   Massing, nodes, shafts, wings and CH1 agree within a metre or two. The photo's facades read lighter (more white
   blinds, white balcony fronts in the sun), its node glazing greener.
2. **South-east corner of the south-east tower** (`5410_1`, the chemistry building beside the CRC). The photo is
   taken from about 160 m east, past the CRC; the model's trees hide that spot, so the check uses the same line of
   sight from 50 m: `sim.go([229.16, -618.93], { h: 7, yaw: -103.2, pitch: 9, fov: 25.4 })`. This photo made the
   balcony fronts deeper and the windows lower. The spiral stair stands at the same corner. The photo's concrete is
   darker and weathered (overcast day).
3. **Main entrance from the south** (Kopffüßler 5). The pose is not certain: the photo is close to the doors
   (about 13 m) and low. `sim.go([61.48, -528.91], { h: 1.5, yaw: 13, pitch: 9, fov: 57 })`. Paved forecourt, red
   doors with round windows, blue sign and canopies agree; the photo's canopy looks deeper, and the entrance layout
   (which canopy the doors stand under) is the least certain part of the model.
4. **Top-down against DOP 2025:** `sim.go([111, -615], { h: 200, pitch: -90, fov: 50 })`. Outlines and courtyards
   agree.

Player views at the entrance: `sim.play([63.81, -545.25], { yaw: 8 })` and `sim.play([73.64, -536.27], { yaw: -30 })`.

## Left out or unsure

- Architect and exact opening year not confirmed (faculty in Garching from 1977-78).
- The main entrance: doors, recess and how the canopies meet the building are read from one photo and the laser.
- The balcony downstand depth, window heights and the frame colour are estimated from photos.
- North lights: blue in the older oblique photo, white in the DOP 2025 (maybe renewed); kept blue.
- Windows in the end faces, ground-floor entrances of the towers, and the many small roof units are simplified.
- No interiors (the library hall is closed).
