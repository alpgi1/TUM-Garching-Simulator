Status: researched in batch 5b for a later wave; not modelled yet.

# Center for Energy and Information (ZEI)

LoD2 `DEBY_LOD2_105263801`, Lichtenbergstraße 4a, NavigaTUM 5414. Place `zei`.

A deep-blue box of three storeys with ribbon windows, a set-back top storey on its northern half and a large steel
louvre canopy that floats about 2 m above the roof over the southern half and cantilevers 3.7 m over the south facade.
Foundation stone July 2015, topping-out January 2016, completed early 2017; about 17 million euros, about 5,500 m² gross
floor area, offices for nearly 100 researchers, a forum hall for about 200 people and an open atrium on the ground floor,
photovoltaics on the roof; described by TUM as its most energy-efficient building (TUM press releases 32533, 32876,
33997). Architect: not found.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022 (Bayerische Vermessungsverwaltung) | outline, heights, canopy, top storey | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | roofs, skylights, solar panels, forecourt | CC BY 4.0 |
| LoD2 2023 (same) | footprint | CC BY 4.0 |
| Commons "Garching Lichtenbergstrasse 4a ZEI MEP.jpg" (from the south-east, 2022; copy seen in another agent's scratch folder) | facades, canopy structure, colours | CC BY-SA 4.0 |
| NavigaTUM images `5414_0` (construction), `5414_1` (ground floor detail), `5414_2`, `5414_3` (inside) | ground floor | TUM press photos, reference only |
| TUM press releases 32533 (2015), 32876/32884 (2016), 33997/33998 (2017) | dates, cost, programme | facts only |
| OpenStreetMap (way 369099969, parking, charging station, benches, paths) | forecourt | ODbL |

No Panoramax coverage. Photos are reference only; none is in the repository.

**Photos to fetch later** (Commons): "Garching Lichtenbergstrasse 4a ZEI MEP.jpg" (CC BY-SA 4.0, the main view);
"Kopffüßler (Horst Antes) Garching 6.jpg" and "… 7.jpg" (CC BY 4.0, 2026) may show the west or north side. No photo of the
north and west faces is known.

## Measurements

World metres: x east, z south, y above 470 m. Local frame: origin at the north-west corner (-11.8, -499.7), u along
bearing 98.1 degrees (east), v at right angles (south).

**Footprint** (LoD2 and laser agree): (-11.8, -499.7), (24.3, -494.6), (18.6, -454.7), (-17.4, -459.8); local u 0-36.5,
v 0-40.3. The south face (v 40.3) faces Lichtenbergstraße.

**Heights.**

| Part | y |
|---|---|
| ground all round | 4.3-4.5 |
| main roof / parapet | 16.85-16.95 / 17.7 |
| storeys | about 4.2 (ground 4.4, floors about 8.6 and 12.8) |
| top storey roof (northern half) | 21.6-21.9 |
| louvre canopy slats | 18.95-19.0, beams and edge up to 19.4 |
| solar panels on the canopy | 19.5-20.5 |

**Top storey.** u 3.75-34.25, v 2.25-17.75, set back about 2-3.75 m from the outer walls, flat roof with two small roof
lights and a few vents. Along the north edge of the main roof (v 0.75-2) the laser falls through to the ground-floor level
in places: probably a glazed light slot along the north facade.

**Louvre canopy.** Over a U around the atrium roof: the west strip u 0-4.5 and the east strip u 31.5-36.5 from v 18 to the
south, and the full width from v 31 to v 44, that is 3.7 m beyond the south facade. In the photo: light grey steel beams
running north-south about every 3 m, cantilevered over the south face, carrying horizontal slats parallel to the south
face; the laser shows them about 0.75-1 m apart. Solar panels lie on it over u 4.5-31, v 31-40 (dark in the aerial
photo).

**Atrium roof.** u 4.5-31.5, v 18-31 at 17.0, with eight square skylight domes in two rows of four (u 13-27, v 22-27) and
two narrow roof lights along u 5.5 and 8.

**Facades** (photo reading). Deep blue panels (enamelled glass or coated metal) in horizontal bands with thin light
joints, panels about 2.5 m long. South face: ribbon windows on floors 1 and 2 from about one third of the width to the
east corner, turning the corner for about two panes; panes about 1.2 m wide, light aluminium frames. Ground floor: dark
framed glazing in the middle (the entrance and forum), light grey panels and glass at the corners. East face: shorter
window bands and single windows. The blue band above the second-floor windows runs up to the parapet. A slim grey sign
stele and TUM flags at the south-east corner.

**Forecourt.** Parking along the south face with four charging spaces (OSM 983611255, (11.3-18.4, -453 to -442)), benches,
small lawn patches, bicycle stands (13.2, -455.0) and along the east side (24-30, -491 to -481); a service driveway along
the east side (OSM 30982969) and a footpath along the west and north. North of the building a low concrete wall (0.5 m,
OSM 983606054) and then the building at Lichtenbergstraße 4b (OSM 1351252291, not in this dossier).

## Modelling plan

`tools/models/zei.mjs`, `new Model('zei', { replaces: ['DEBY_LOD2_105263801'] })`. A simple building with a striking roof.

- Box: `wall` 4.4-17.7 with `openings` for the ribbon windows; a new surface **blueEnamel**: deep blue, glossy, with
  horizontal joints every 1.4 m and vertical every 2.5 m (`panel` pattern; `blue` with a panel pattern is the stand-in).
  Windows in `glassDark` with light frames (`glass` pattern 1.2 m).
- Ground floor: `glassDark` and `whitePanel` sections, entrance doors (`glassDoor`).
- Top storey: `wall` of the same panels with a window band (unknown), flat roof.
- Canopy: about 13 north-south `beam`s (light grey steel) and the slats as a few long thin `box`es or, cheaper, one
  `slab` with a slat texture and alpha (a new **louvreSlats** surface with transparency) so that its shadow stripes the
  facade; solar panels (`solar`) on top.
- Roof: `gravel` or `bitumen`, skylight domes (`glassWhite`), parapet cap `whiteSteel`.
- Forecourt: parking, charging posts, benches, lawn patches (`tools/sites/`).
- Triangles: about 4,000-6,000 (with slats as geometry about 2,000 more).

**Hard parts.** The canopy: many thin parts, and its shadow should stripe the south face. The north and west faces have no
photo.

**Leave out.** The interior, the stele text, flags (could come later as props).

## Left out or unsure

- North and west facades and the window layout of the top storey.
- The architect.
- The exact panel size and whether the blue cladding is glass or metal.
