The cyclotron has a metal ridge and a revised finish. The auxiliary buildings have new trim. See [batch 36 coverage and open questions](city-details.md).

# 5202 Zyklotron (FRM II "Flachbau 3 / Zyklotron")

Model: none yet. Its south wall is part of the reactor site's boundary (`reactor-fence.md`).

FRM II code UYZ, "Flachbau 3 / Zyklotron" (OSM 27237056, one level): a long low hall with a very shallow gable roof and a
two-storey flat-roofed block on its north side. Inside the fence; seen from the road south of it.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022 (Bayerische Vermessungsverwaltung) | heights, ridge, rooftop units | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | outline, roof colour, the new structure north | CC BY 4.0 |
| LoD2 buildings (same) | parts | CC BY 4.0 |
| OpenStreetMap, "FRM II, Übersicht über die Gesamtanlage" (2022, PDF) | name and code | ODbL; short facts only |

No ground photo found (Commons or Panoramax); none of the Atom-Ei photos show it.

## LoD2 parts

| LoD2 | outline | what it is |
|---|---|---|
| 5284438 | x 363.6-415.5, z -280 to -260.5 (52 × 13 m, turned about 8 degrees) | the hall, gable roof along its length |
| 5284441 | (391.5, -276.3) to (411.2, -283.9), x 392-411, z -287 to -274 | the flat block north of the hall |

Missing: a **white-roofed structure at x 368-389, z -289 to -280** north of the hall. It is in the 2025 aerial photo but not in
the 2022 laser points (the ground shows 4.1 there) and not in LoD2: built after 2022. Model it from the aerial photo as a box
of unknown height (assume 4 m), or leave it out until a photo shows it.

## Measurements

- Ground 4.0-4.1.
- Hall: eaves 8.8, ridge 9.0-9.1 along the long axis (small bumps to 9.3, vents), a very shallow gable (about 2 degrees).
  Light blue-grey metal roof (aerial photo), most likely trapezoidal sheet.
- Block: flat roof 13.2 with a parapet, roof units at 14.1 and 15.9 (a large unit in the east part, x 405-410).
- Ground around: asphalt road south (the fence runs on the hall's south wall), trees along the south side, gravel and lawn north.

## Modelling plan

- Hall: `wall` on the outline to 8.8 with gable ends, two sloping `slab`s for the roof (`ribLight`), facades unknown (assume
  `greyPanel` or `ribLight` sheet, a few doors). Block: `block` + `roof`, units as `box`es.
- About **800 triangles**. Easy; facades need a photo.

## Left out or unsure

- All facades and doors: no photo.
- The new structure north (height, material).
