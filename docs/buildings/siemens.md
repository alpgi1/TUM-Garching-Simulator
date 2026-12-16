The autumn model joins the south window grid and adds the wide pier, lobby glazing, signs and solar zones. See [coverage and references](city-details.md).

# Siemens Technology Center Garching (TUM building 5932)

LoD2 `DEBY_LOD2_108858948` (the building) and `DEBY_LOD2_108858996` (the entrance canopy along its south face, an
unnamed annex that belongs to it). OpenStreetMap relation 17551995, Friedrich-Ludwig-Bauer-Straße 3. NavigaTUM 5932.

Facts (Siemens press releases and feature, 2022 and 2024): planned and built by Siemens Real Estate, with Drees & Sommer as
consultant; topping-out on 11 July 2022, opened on 17 April 2024 as the first phase (a second phase is planned for
about 2027). Four storeys around two inner courtyards, aluminium facade, solar on the roof, LEED Gold. The architect is not
named in the sources found.

A silver, four-storey block on a trapezoid plan with punched windows, a recessed black-glass ground floor under a
canopy on the south (towards SAP), and two small courtyards.

## Sources

| Source | Used for | Licence |
|---|---|---|
| LoD2 2025 (Bayerische Vermessungsverwaltung), created 2025, four storeys | outline, roof, courtyards, plant, canopy | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | roof covering, solar, plant, forecourt | CC BY 4.0 |
| Laser points 2022 | **not usable**: construction site | CC BY 4.0 |
| DGM1 | ground 5.6-6.4 (forecourt about 6.0), from the building-site time | CC BY 4.0 |
| Siemens press photos "GarchinAussenansicht.jpg" (from the south-east: south face left, east face right) and "GarchingAussenansichtFassadeSTCG.jpg" (facade detail), on assets.new.siemens.com | facade, signs, canopy | © Siemens, press use; reference only |
| Siemens press feature "Siemens eröffnet nördlich von München seinen weltweit größten Forschungsstandort" (press.siemens.com), press release 2024 and topping-out release 2022 | facts | facts only |
| NavigaTUM 5932 (nav.tum.de), photo 5932_0 (south face, frontal, from the SAP forecourt, camera heading about 8) | window count, storey heights, canopy | free for reporting on TUM with credit; reference only |
| OpenStreetMap | address | ODbL |

No Panoramax photos (west of the campus, search of 2026-12-14). Commons "111003018N.jpg" (listed in `photos.md`) dates
from 2011, before the building: not useful. Photos are reference only; none is in the repository.

## Measurements

World metres, y above 470 m. LoD2 parts:

- **Main roof** 23.03 (gravel, with two courtyard holes) on a trapezoid: (-555.3, -162.2), (-541.6, -205.4),
  (-477.1, -202.3), (-484.3, -152.0). South face 71.7 m (heading 98), east face 50.8 m, north face 64.6 m, west face 45.3 m
  (slanted about 17.6 degrees against the others).
- **Courtyards**: west, floor 10.86: (-521.8, -169.1), (-520.2, -180.1), (-531.2, -183.5), (-531.7, -170.6); east, floor
  10.73: (-500.3, -168.4), (-496.6, -186.0), (-501.8, -186.4), (-503.6, -173.7), (-510.5, -174.7), (-510.7, -169.9).
  Both lie about 4.8 m above the ground, on top of the ground floor.
- **Plant box** 26.32: (-505.8, -195.4), (-505.5, -203.7), (-512.2, -204.0), (-512.5, -195.7).
- **Canopy** (`108858996`) 9.58, about 3.6 m above the forecourt: (-481.5, -149.2), (-481.0, -153.0), (-484.1, -153.5),
  (-484.3, -152.0), (-519.0, -157.0), (-519.4, -154.6). It covers the eastern 38 m of the south face, about 3 m deep.

Ground: LoD2 HoeheGrund 3.2 is a low point (probably a ramp); use the DGM's 6.0 at the forecourt.

**Roof** (aerial photo 2025): tan gravel; solar arrays in the west and east parts; plant area along the north
(x -537 to -497, z -205 to -186) with ducts and a stair and lift head; a light strip (skylights) in the middle at
x -520 to -508, z -190 to -160; the two courtyards with planting.

**South face** (5932_0 scaled by its 71.7 m width; heights above the forecourt at 6.0):

- Ground floor 4.2 m (y 6.0-10.2); three upper storeys of about 3.95 m (to y 22.0); a closed parapet band of about
  1.4 m (to y 23.4, LoD2 23.03).
- Window grid about 2.7 m: 11 windows west of a wider pier near the middle and 13 east of it in each upper storey;
  punched windows, single or in pairs, with deep reveals and external venetian blinds (grey when lowered).
- Cladding: silver-white aluminium panels of varying width, a vertical joint pattern and horizontal joints at each floor.
- Ground floor: west part flush, glazed (curtains behind); east part (under the canopy) recessed black mirror glass with
  the entrance and the 3D letters "Siemens Technology Center Garching" on the glass.
- Signs at the top of the south face near the south-east corner: "SIEMENS" in petrol letters and a blue "TUM" logo to
  its left. The east face (press photo) has the same panels and windows.

**Around**: south, the paved forecourt shared with SAP (benches, tables, gravel squares, a dark stone, young trees,
bicycle stands, lamp posts); lawn to the west.

## Modelling plan

- Parts: block with four faces, recessed ground floor and canopy (solid underside, it is a walkway), two courtyards
  (walls from 10.8 up), parapet, plant box and screens, solar, skylight strip, signs.
  `replaces: ['DEBY_LOD2_108858948', 'DEBY_LOD2_108858996']`.
- Windows as real openings with 0.25 m reveals on all upper storeys (they make the facade from 10-100 m); blinds as a
  `louvre`-like inner surface on some windows, chosen at random but fixed.
- Surfaces: new `siemensPanel` (silver aluminium, about #d8dadb, metallic 0.6, `panel` pattern with 1.35 m x 3.95 m and
  thin joints), `glassDark` for windows, `black` mirror glass on the ground floor (a dark, low-roughness surface), `gravel`,
  `solar`, `white` for the canopy soffit. Letters: `letters` in petrol (new `siemensPetrol`, about #009999) and `blue`.
- Triangle estimate: 5,000-7,000 (about 280 windows with reveals).
- Hard: the slanted west face meets the others at odd angles; the window pattern on the north and west faces is not
  photographed (keep the 2.7 m grid, plain).
- Leave out: the 3D entrance lettering (or a flat band), courtyard planting beyond a lawn and a few trees.

## Left out or unsure

- No laser data of the finished building; heights from LoD2 and photos.
- The architect; the window rhythm of the north and west faces; what the skylight strip is (glass or plant).
