Status: modelled by hand in batch 5c.

# FRM II gate building (Zugangsgebäude: gate and seminar room)

Model: `tools/models/frm2gate.mjs` (id `frm2gate`, 222 triangles, 180 of them solid), exterior only. It replaces both LoD2
parts below. The way in to the reactor site; the fence (`reactor-fence.md`) runs into two of its walls.

FRM II codes UYE (Pfortengebäude, gate) and UYG (Pfortenerweiterungsgebäude, gate extension), TUM building 5207 (OSM 172214457,
one level). Visitors and staff pass the guard here; it also holds a seminar room. A single-storey flat-roofed pavilion with a
deep roof overhang all round and a glazed roof light.

## LoD2 parts

| LoD2 | function | outline | what it is |
|---|---|---|---|
| 107614301 | 31001_2000 | (353.9, -389.5) (357.6, -414.7) (368.5, -413.1) (364.8, -387.9) | the walls |
| 31360854 | 51009_1610 (canopy) | (351.5, -388) (355.7, -416.8) (371, -414.5) (366.8, -385.8) | the roof with its overhang |

Both are right. The model replaces 107614301 first (its footprint takes the model's outline) and 31360854.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022 (Bayerische Vermessungsverwaltung) | roof height, edge, roof light, ground | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | outline, white roof edge, roof light (7 by 2 panes), vents, paving | CC BY 4.0 |
| LoD2 buildings (same) | the two parts | CC BY 4.0 |
| OpenStreetMap | ref, entrance node, paths, the fence's ends | ODbL |
| "FRM II, Übersicht über die Gesamtanlage" (2022, PDF) | codes UYE, UYG | short facts only |

No ground photo found, on Commons or Panoramax: the faces are a guess (below). The owner's own photo from the west car park
would settle them.

**Checks** (batch 5c): an aerial render against the DOP crop (x 335-385, z -435 to -375) at
go [361, 404, -397.6], yaw 0, pitch -88.8, fov 9, and player views from the car park (west) and the vehicle gate (south).

## Measurements

World metres, y above 470 m. The model works in the building's own frame: **u** along its long side (compass 8.3 degrees,
about north), **v** across it (about east), from the roof's south-west corner **(351.5, -388)**.

- Ground 4.3-4.4.
- Roof: u 0-29.1, v 0-15.46, flat, top **8.05-8.15**; its outer edge reads 7.9 in the laser. A white edge all round in the
  aerial photo, no parapet visible in the laser.
- Walls: u 1.82-27.3, v 2.17-13.19 (LoD2 107614301): the roof overhangs them by 1.8 m at the ends and 2.2-2.3 m at the sides.
- Roof light: u 11-16, v 4-11 (world about x 357-365, z -402.5 to -397), top **8.9-9.0**, white frames, 7 panes along v and
  2 along u.
- Two small vents on the roof, at about (357, -411.5) and (358, -393.5).
- The entrance on the west at (354.2, -400.3) (OSM), u 12.6, reached by a path from the car park at (346.2, -401.9).
- The fence (OSM) meets the north wall at about v 3.2-3.6 (1 m from the north-west corner) and the south wall at about
  v 12.6 (0.6 m from the south-east corner): the west and south faces are public, the north and east look into the site.
- Car park west of it (x 341-355, z -425 to -385, asphalt, cars nose-in along the wall), paving all round under the roof, lawn
  and trees north-east; the vehicle gate just south (363.8, -383.4).

## The model

- **Walls** in light panels (`whitePanel`) from 3.6 m below the ground to the soffit at 7.62, with set-back windows in grey
  aluminium frames (`frm2gateGlass`, 1.45 m panes, from 0.9 m above the ground) and two glass doors: the entrance on the west
  at u 11.7-14.1 and the way into the site on the east. A guess, see above.
- **Roof**: white soffit at 7.62, a white edge to 8.2, the roof (light grey, `frm2Membrane`) at 8.08 inside a low white upstand.
- **Roof light** (thin): white upstand, grey frame, glazed top (`frm2gateSkylight`, 7 by 2 panes). Two vents (thin).
- **Footprint**: the walls. **Ground**: paving under the overhang.
- New surfaces (`src/look/kitmaterials.js`): `frm2gateGlass`, `frm2gateSkylight`.
- Walk checks: `check:walk --model frm2gate --runs 300` and `check:walk random --runs 200 --seed 2`, no problems.

## Left out or unsure

- Every face: no photo. The windows, doors and panels are a plausible pavilion of the 1990s, nothing more.
- Where the vehicle lock is (in the building or beside it at the vehicle gate), turnstiles, signs, lights, the guard's counter.
