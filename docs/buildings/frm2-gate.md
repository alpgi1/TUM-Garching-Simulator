Status: researched in batch 5b for a later wave; not modelled yet.

# FRM II gate building (Zugangsgebäude: gate and seminar room)

Model: none yet. The way in to the reactor site; the fence (`reactor-fence.md`) ends at two of its corners.

FRM II codes UYE (Pfortengebäude, gate) and UYG (Pfortenerweiterungsgebäude, gate extension), TUM building 5207 (OSM 172214457,
one level). Visitors and staff pass the guard here; it also holds a seminar room. A single-storey flat-roofed pavilion with a
deep roof overhang all round and a glazed roof light.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022 (Bayerische Vermessungsverwaltung) | roof height, overhang, roof light | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | outline, roof light, parking | CC BY 4.0 |
| LoD2 buildings (same) | parts | CC BY 4.0 |
| OpenStreetMap | ref, entrance node, paths, fence | ODbL |
| "FRM II, Übersicht über die Gesamtanlage" (2022, PDF) | codes UYE, UYG | short facts only |

No ground photo found, on Commons or Panoramax. This is the one building of the group that needs a photo before modelling: the
owner's own photo from the west car park would settle it.

## LoD2 parts

| LoD2 | function | outline | what it is |
|---|---|---|---|
| 31360854 | 51009_1610 (canopy) | (351.5, -388) (355.7, -416.8) (371, -414.5) (366.8, -385.8) | the roof with its overhang |
| 107614301 | 31001_2000 | (353.9, -389.5) (357.6, -414.7) (368.5, -413.1) (364.8, -387.9) | the walls |

Both are right: the roof overhangs the walls by about 2 m on the long sides and 1.5 m at the ends. The plan is turned about 8
degrees (long axis 352 degrees).

## Measurements

- Ground 4.3-4.4. Roof 8.1-8.2 (about 3.8 m above the ground), flat; a thin edge, no parapet visible in the laser.
- Roof light: a raised glazed box at about x 357-365, z -402.5 to -397, top about 9.0, in rows of panes (aerial photo).
- Main entrance on the west side at (354.2, -400.3), reached by a path from the car park at (346.2, -401.9).
- Car park west of it (x 341-355, z -425 to -385, asphalt, cars nose-in along the wall). Lawn and trees north-east; the
  vehicle gate is just south (363.8, -383.4).
- The fence meets the building at the north-west (358.7, -415.4) and the south-west (364.5, -386.4) corner.

## Modelling plan

- `block` on the wall outline to 7.8 (facade unknown: assume glass and light panels, `glassDark` openings, `whitePanel`), the
  roof as a `block` 0.35 thick on the canopy outline, the roof light as a small `block` with `glassBlue` sides and top.
- About **600 triangles**. Easy once a photo shows the facade.

## Left out or unsure

- Every facade detail: no photo.
- Where the vehicle lock is (in the building or beside it at the vehicle gate).
