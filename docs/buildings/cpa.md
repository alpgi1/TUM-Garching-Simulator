Status: researched in batch 5b for a later wave; not modelled yet.

# Center for Functional Protein Assemblies (CPA)

LoD2 `DEBY_LOD2_108180803`, Ernst-Otto-Fischer-Straße 8, NavigaTUM 5415. Place `cpa`.

A four-storey box of 66 by 37 m around an open courtyard, clad in square metal panels in a pixel pattern of white, silver
and blues, with window groups of varying width, and a set-back plant storey along its north side. The facade is an
artwork by Ina Rena Rosenthal (competition): four horizontal bands standing for the four levels of protein structure.
Planning Carpus+Partner (Aachen) per TUM; landscape Nowak und Partner. About 4,000 m², about 40 million euros;
cornerstone October 2017, topping-out August 2018, opened 11 October 2022 (TUM press releases).

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022 (Bayerische Vermessungsverwaltung) | outline, heights, courtyard, plant storey | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | roofs, courtyard, solar panels | CC BY 4.0 |
| LoD2 2023 (same) | footprint | CC BY 4.0 |
| Commons "Garching Ernst-Otto-Fischer-Strasse 8 TUM CFPA a.jpg" (from the south-west, 2022; copy seen in another agent's scratch folder) | south and west faces, colours, windows, plant storey, annexe | CC BY-SA 4.0 |
| NavigaTUM image `5415_0` (south face across the Hirsch lawn, photo Astrid Eckert) | south face pattern and window rows | TUM press photo, reference only |
| NavigaTUM image `5415_1` (rendering, Carpus+Partner) | not used for geometry | press image |
| TUM press releases 2017, 2018, 2022 | artist, planners, dates, cost | facts only |
| OpenStreetMap (way 683348602, entrances, parking) | entrances | ODbL |

No Panoramax coverage. Photos are reference only; none is in the repository.

**Photos to fetch later** (Commons): "Garching Ernst-Otto-Fischer-Strasse 8 TUM CFPA a.jpg" (CC BY-SA 4.0, the main view);
"Rœhren.der Hirsch (Roland Fuhrmann) Garching 1.jpg", "… 2.jpg", "… 3.jpg" (CC BY 4.0, 2026) and "Garching campus
sculpture 1 a.jpg" / "… 1 b.jpg" (CC BY-SA 4.0) show the south face behind the Hirsch columns. No photo of the north or
east faces or of the courtyard is known.

## Measurements

World metres: x east, z south, y above 470 m. Local frame: origin at the north-west corner (271.5, -746.2), u along
bearing 98.1 degrees (east), v at right angles (south).

**Footprint** (LoD2 and laser agree): (271.5, -746.2), (336.9, -737.2), (331.9, -700.3), (266.5, -709.3); local u 0-66,
v 0-37. The south face (v 37) faces Ernst-Otto-Fischer-Straße with a row of parking spaces.

**Heights.**

| Part | y |
|---|---|
| ground all round | 3.9-4.1 |
| main roof / parapet | 21.0-21.1 / 21.7-21.8 |
| storeys | four of about 4.25 (EG, 01, 02, 03) |
| plant storey (DG) roof / edge | 26.4-26.5 / 27.0 |
| raised roof part west of the courtyard | 22.3, a box to 24.95 |
| solar panel frames east of the courtyard | 24.1-24.3 |

**Plant storey.** u 2.5-64.5, v 2.5-13.25 (world (274.6, -742.9) to (335.8, -734.3) along its north edge), set back 2.5 m
from the north, west and east faces and 23.75 m from the south face, so from the street it shows as a box behind the
parapet. In the photo: light grey panels with horizontal louvres.

**Courtyard.** Open to the sky down to the ground (4.0): u 25-41, v 17.5-29.5 (world about (296.0, -726.9) to
(310.2, -714.9)), about 16 by 12 m, planted with trees (aerial photo).

**Roof.** Light grey membrane. West of the courtyard a raised part u 7.75-19, v 15-28 (skylight or plant platform); east of
it rows of solar panels on frames, u 47-62, v 15-21, and more in the south-east quarter (aerial photo).

**Facades** (photo reading). Square panels about 1.2-1.5 m in a pixel pattern from white and silver to light and deep
blue, arranged in four horizontal bands (one per storey). Windows in groups of two to five panes with dark frames, varying
in width and set irregularly from storey to storey; about 11 groups on the long face and 8 on the short face per storey.
Ground floor on the south partly glazed (the entrance area). A small white rendered annexe with a door stands at the
south-west corner, about one storey high. Thin roof antennas.

**Entrances (OSM).** (285.5, -706.6) on the south face, west part; a stair exit (269.0, -728.0) on the west face.
Parking spaces along the street (OSM 1291901754-56).

**Neighbours.** `DEBY_LOD2_107614232` (x 338.3-342.8, z -694.8 to -690.3, 2.9 m) is a small shed east of the building;
OSM ways 1376891690/92/93 (x 337-349) are more small buildings there (not in LoD2's target list).

## Modelling plan

`tools/models/cpa.mjs`, `new Model('cpa', { replaces: ['DEBY_LOD2_108180803'] })`.

- Box: `wall` 4.0-21.8 with `openings` for the window groups (a list per storey and face, read from the photos).
- A new surface **pixelPanel**: a texture of square panels in blues, silver and white with fine joints, generated in code
  from a seeded pattern per band (four bands with different mixes). This is the look of the building; it is cheap as a
  texture and needs no extra geometry.
- Windows `glassDark` with dark frames. Plant storey: `louvre` on a `greyPanel` box. Courtyard: inner walls (guessed:
  the same panels, or plain), floor with trees. Annexe: small `plaster` box.
- Roof: membrane, raised part, `solar` rows, parapet cap.
- Triangles: about 4,000-6,000.

**Hard parts.** The panel pattern: it must read as the artwork (four bands, gradient) and not as noise. The north and east
faces have no photo.

**Leave out.** Courtyard details, the interior.

## Left out or unsure

- North and east facades and the courtyard facades.
- The exact panel size and colour set; the rule of the four bands (read from a sharp photo).
- Whether Carpus+Partner were the architects or the general planners.
