Status: modelled by hand in batch 5d (`tools/models/cpa.mjs`, id `cpa`, section "CPA as modelled"); researched in batch 5b.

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
| Commons "Garching Ernst-Otto-Fischer-Strasse 8 TUM CFPA a.jpg" (from the south-east, 2022) | south and east faces, colours, windows, plant storey, the two sheds | CC BY-SA 4.0 |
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
Ground floor on the south partly glazed (the entrance area). A small white shed with a door stands at the south-east
corner, about one storey high (see "Neighbours"). Thin roof antennas.

**Entrances (OSM).** (285.5, -706.6) on the south face, west part; a stair exit (269.0, -728.0) on the west face.
Parking spaces along the street (OSM 1291901754-56).

**Neighbours.** `DEBY_LOD2_107614232` (x 338.3-342.8, z -694.8 to -690.3, 2.9 m) is the white shed by the south-east
corner, seen in the Commons photo; it is modelled with the CPA. OSM ways 1376891690/92/93 (x 337-349) are a grey shed
beside it and a container in the yard off the north-east corner (not in LoD2).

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

## CPA as modelled (batch 5d)

`tools/models/cpa.mjs`, model `cpa`, replaces `DEBY_LOD2_108180803` and `DEBY_LOD2_107614232`; 4,342 triangles. Frame:
origin (271.5, -746.2), u along bearing 97.84 degrees (the LoD2 north edge; the 98.1 degrees above leaves it 0.3 m off at
the east end), v at right angles to the south. World metres, y above 470 m. Walls start 3.6 m below the ground (4.05).

New surfaces (`src/look/kitmaterials.js`): `cpaPanel` (the pixel panels: 0.6 by 0.705 m, glossy, each a shade of cobalt
of its own from deep navy to a bright ultramarine, with no violet in it; the frontal photo shows six rows a storey and
twelve panels to a window step), `cpaPanelPale` (pale sky-blue to near-white panels, laid 8 mm proud over about one whole
panel in ten, in small clusters, on the outer faces and the court; after the lead's review) and `cpaGlass` (1.2 m panes
in dark frames, a transom 1.39 m over the sill). The rest reuses existing surfaces.

| Part | Form (local u, v; heights y) | Source |
|---|---|---|
| box | panel faces u -0.1 to 66.25, v -0.2 to 37.45 (0.1-0.25 m outside LoD2: the panels); parapet 21.8 with a light coping 0.45 m wide, roof 21.05 | laser |
| storeys | floors 4.1, 8.3, 12.6, 16.85; windows 9.0-11.05, 13.3-15.35, 17.55-19.6, ground floor 4.5-6.75 | frontal photo (37.9 px/m) |
| window groups | 5.94 m wide every 7.23 m; first and third upper floors 1.28 m from the corners of the long faces (1.39 m on the short ones), nine and five groups; second floor and ground floor half a step along, with narrow groups at the ends: on the second floor they wrap round all four corners (3.65 m each way), on the ground floor they stop 0.35 m short; glass 0.25 m back, a quarter of the upper groups with a blind down over one or two panes | frontal photo, Commons photo |
| entrance hall | the south front's ground floor glazed from u 2.0 to 18.13 under the panels, 0.8 m back, doors at u 10.05-12.4, a frame at 6.18 | frontal photo |
| west door | a glazed door at the south end of the west face's third ground-floor group (v about 18) | OpenStreetMap entrance |
| court | u 25.5-40.65, v 17.9-29.4, open to the ground (4.0); rim 21.7; the same panels and window groups (two per floor on the long sides, one on the short); a one-storey wing along its west side to u 28.9 (roof 8.55, edge 8.98) with glass to the court | laser; faces guessed |
| plant storey | u 1.45-64.8, v 1.35-14.45 (1.5 m in from the north, west and east faces), light grey panels to 27.05, a 0.9 m rim round a roof at 26.35, louvred vents | laser, Commons photo |
| roof west of the court | a raised part u 7.5-19.25, v 16.75-30.25 to 22.25 with three domed skylights (22.8) and a plant box (u 14.5-17.75, v 25.5-29.2, to 25.2) | laser, aerial photo |
| roof east of the court | coolers u 45-51 and 55.5-61.75, v 17.75-20.75 to 24.3 with two rows of fans, a taller unit between them to 25.1; solar panels in rows every 1.5 m from v 22 to 35.5 in two fields (u 44.5-53, 54-62.5) | laser, aerial photo |
| lightning rods | ten on the south parapet (frontal photo), five on the plant storey | photos |
| white shed (LoD2 107614232) | LoD2 outline, roof 6.8 falling to the north from 7.2, white south front with a grey double door, horizontally ribbed sides, a grilled fascia | laser, Commons photo |
| grey shed (OSM 1376891690) | u 71.85-76.75, v 31.55-37.75, roof 6.95 with a 0.2 m rim to 7.15, light grey panels | laser, Commons photo |
| yard | a container u 72.9-75.6, v 3.35-6.75 to 6.12 and two upright tanks (1.9 m across, to 8.1) at u 76.65, v 10.45 and 13.45, on a paved pad | laser, aerial photo |

Footprint: the box split round the court (four parts) with the entrance hall's recess cut out, the court's wing, the two
sheds and the container. The recess and an apron before it, as far as the path from the street at u 18-20, are paved.

### Photo poses (scratch solver `tools/survey/pose.mjs`)

| photo | camera (x, y, z) | yaw | pitch | vertical fov | fit |
|---|---|---|---|---|---|
| Commons "…TUM CFPA a.jpg" (south-east, sunny) | (375.06, 5.12, -659.8) | 314.1 | 6.2 | 32.5 | 21 points (corners, window groups on both faces, the corner windows), rms 4.5 px of 1920 |
| NavigaTUM 5415_0 (frontal from the Hirsch lawn, dusk) | (294.14, 7.9, -637.92) | 8.0 | -1.3 | 53.1 | 12 points on the face; a frontal view fixes only scale, so the focal length (24 mm) and the height (1.6 m over the lawn, 6.3) were set |
| Commons "Rœhren.der Hirsch (Roland Fuhrmann) Garching 1.jpg" (from the south-south-east across the lawn, 2026, telephoto) | (346.74, 5.92, -607.04) | 321.2 | 2.4 | 27.4 | 18 points on the south face, rms 2.5 px of 1920; the CRC's east front stands at the left of the same photo |

### Same-angle checks

- **South-east (Commons):** outline, the plant storey's place and height behind the parapet, all window groups on the
  south and east faces with the second floor's corner windows, the blinds, the rods, both sheds. Different: the real
  panels each run from white to blue and some carry circles; the model's panels are flat shades of cobalt (east face:
  median about #3559ba against the photo's #345db5). The south face, seen at a glancing angle, mirrors the bright sky in
  the photo and reads pale; the model's stays blue. The grey shed's east face is darker in the photo.
- **South, frontal (NavigaTUM):** size, the rows and the groups on the step, the entrance hall's glass at the west end,
  the plant box over the roof edge. Different: at dusk under cloud the panels read white and lavender with blue; the
  hall is lit inside; the photo has fewer blinds down.
- **South-south-east (Hirsch photo, rendered without the app's trees, which are bare in the photo):** the face's place,
  height and window steps, the entrance hall's dark glass at the west end, the plant box over the parapet; the CRC beside
  it sits where the photo has it. Different: in the photo's low spring sun the south face reads much lighter (many pale
  panels, sky glare) than the model's cobalt; the windows read dark in the photo and light in the render.
- **From the air (DOP 2025):** outline, plant storey, court, the raised part with its domes, the coolers' rows of fans,
  the solar fields, the sheds and the yard. Different: the court is planted with trees in the photo (the tree survey has
  none there, so the court is a lawn); the tank trailer parked in the yard is left out.

### Unsure

- The north and west faces and the court have no photo: they repeat the south and east faces' rhythm; the court's
  windows and its wing's glass are guesses.
- The ground floor of the north and east faces (hidden in the photos); there may be service doors.
- The entrance hall's depth (0.8 m) and whether the panels above it rest on columns.
- The panels' pattern: the four bands of the artwork and the motifs are not drawn.
