# Physics Department: Physik I, Physik II, Physik III

Model: `tools/models/physics.mjs` (three models: `physics1`, `physics2`, `physics3`). First version in batch 5b.

- **Physik I** (1969-72; the 1970 photos are credited to Architekturbüro Fred Angerer): a low grid of three-storey
  wings around three courtyards, 150.8 x 73.8 m, bands of exposed-aggregate concrete with recessed window rows between
  them. The library stands on round columns over the south lawn and is joined to the main block by a glazed neck. The
  lecture halls sit in the middle courtyard under two tent roofs; a newer hall fills the west courtyard.
- **Physik II** (north of the west half of Physik I): a square ring of two storeys around a small courtyard under a
  hipped metal roof, linked to Physik I by a glazed bridge.
- **Physik III** (Cukrowicz Nachbaur Architekten, completed 2025): a square block with a courtyard, three bands of
  galvanised panels with two ribbon windows, a glazed ground floor behind close vertical fins, plant rooms with green
  roofs.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022 (Bayerische Vermessungsverwaltung) | all outlines and heights, roofs, skylights, plant, terrace, library | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | roofs, courtyards, paving | CC BY 4.0 |
| TUM brochure "50 Jahre Physik-Department" (2016), ph.nat.tum.de: photo of the south entrance (Andreas Battenberg / TUM), 1970 photos of the south front and of the library on its columns (Architekturbüro Fred Angerer) | south front, entrance, planters, library | reference only |
| Commons: "110403019-TUM.JPG" (aerial from the north, 2011) | north fronts, roofs, Physik II, bridge | see the file page |
| cn-architekten.at project page "Institut für Physik Campus Garching TU München" and heinze.de object page | Physik III fronts, panel and fin rhythm, completion 09.2025 | reference only |
| OpenStreetMap | footbridges, entrances | ODbL |

Photos are reference only; none is in the repository. The photo folders `physics-i` and `physics-ii` held no usable
view of these buildings; Panoramax has no coverage here.

## Same-angle checks

Poses solved with `tools/survey/pose.mjs` from known corners; in the app with `sim.go([x, y, z], { yaw, pitch, fov })`
(y absolute).

| Photo | Camera | Notes |
|---|---|---|
| Brochure p. 2, the south entrance | (563.51, 7.4, -402.09), yaw -45.9, pitch 0, vertical fov 35.8, 1328 x 885; rms 1.4 px | the sign, doors, steps and planter line up; the planter's corner was moved to the photo (u 63.2) |
| Physik III from the north-east (architect's page, GARC_03) | (687.25, 7.35, -577.39), yaw 231.5, vertical fov 65 with the picture shifted 199 px up (render it with pitch 0 and fov 74.3 at 810 x 1279, then crop); rms 5.3 px | heights of fin storey, bands and strips match after the strips were made 0.85 m |
| Commons 110403019-TUM.JPG, aerial from the north | (601.66, 218.9, -1096.48), yaw 189.3, pitch -15.4, fov 30.2; rms 16 px | roofs, wings, skylights, Physik II, the bridge; Physik III did not exist yet, the west courtyard was a garden |
| DOP 2025, x 480-670, z -577 to -387 | `go([575, -482], { h: 200, pitch: -90, fov: 50 })` | roof fields, upstands, skylights, light wells, tents, plant rooms match |

Player views at the main entrance: `sim.play([539.14, -415.25], { yaw: 8, pitch: -5 })` and
`sim.play([556.1, -406.8], { yaw: -35, pitch: -5 })`.

## Measurements

World metres: x east, z south, y above 470 m. Each building has its own frame: `u` along the long side, `w`
perpendicular, both in metres (`frame()` in the model).

### Physik I

Frame: origin (489.9, -438.4) at the south-west corner, `u` towards (149.3, 21.2) (8.1 degrees south of east), `w`
north. Outline 0-150.8 by 0-73.8; courtyards u 19-44, 63-88, 107-131, all w 12-62.

- Bands of concrete panels 6.28 m long (laser and the south photo); the north and south fronts have 24 panels, the
  courtyard fronts are rounded to whole panels.
- Window rows (recessed 0.85 m): R0 4.4-5.9 (towards the sunken lawn), R1 7.0-9.5, R2 10.7-13.3; parapet 15.1, roof
  14.5 (gravel), ground at the fronts 4.0 (sunken lawn) to 6.5 (entrance terrace).
- Per 6.28 m going east from a joint: a narrow pier of about 0.65 m, a window of 1.95 m (two sashes), a wide pier of
  about 1.7 m in dark vertical boards, a second window of 1.95 m. External blinds, many half or fully down.
- Skylights: long sloped strips over the three north-south wings, u 10-14.5, 50.5-55.3, 141-145.4, w 12.4-61.4, rising
  from 15.35 to 16.0. Three light wells in the wing at u 94.5-100. Upstands along every structural line (laser).
- Entrance terrace: ground 6.5 at u 45-61.5, w -1 to -9.5; four steps up from 5.85 at w -12 to -10; planter u 54.5-63.2,
  w -11.2 to -12.5, top 7.3, and a raised bed u 60.2-63.2, w -3.5 to -11.2; a wall at u 43.4-44 between terrace and
  sunken lawn. Name board above the doors at u 50.2 (under the panel joint at u 50.24).
- Library: box u 87.5-107, w -31.5 to -12, walls 10.7-18, roof 17.3; on a slab at 10.7 projecting about 1 m with a
  chamfered edge down to 9.6; eight round columns of about 1.1 m in a 6.25 m grid with a glazed stair core in the
  middle; a neck u 94-100.5, w -12 to 0, floor 10.7, roof 13.7-13.9, glazed on both sides.
- Lecture halls in the middle courtyard: two tent roofs (eaves 6.3-8.3, ridges up to 13.1) from the laser; a newer
  flat hall in the west courtyard, u 19-44, w 30.3-56.2, roof 10.6 (on the 2022 laser and the 2025 photo, a garden in
  2011).

### Physik II

- Ring outline from the laser (north side with a recessed entrance, a diagonal corner), eaves 11.2, ridge 12.8 around
  the courtyard; walls white render with two rows of windows 1.5 m wide at a 3 m pitch (4.5-6.3, 8.2-10.0).
- North entrance: glass and a red panel under a gallery slab at 7.2-7.5 on two columns.
- Bridge to Physik I: from (546.9, -504.95) to (550.88, -531.56), 3.2 m wide, floor 6.8, roof 10.0, a ribbon window
  7.9-9.5; open underneath.

### Physik III

Frame: origin (588.2, -514.9) at the south-west corner, `u` towards (63.5, 9.0), `w` north. Outline 64.15 x 55.75,
courtyard u 18.6-45.6, w 18.6-37.2 (the laser; the LoD2 courtyard is about 1 m larger).

- Ground 2.2 (south) to 3.6 (west); fin storey up to 5.9 with storey-high glazing 0.45 m behind fins every 0.43 m (a
  sixth of a panel); three panel bands 5.9-8.65, 9.5-13.625, 14.475-18.6 with ribbon windows between them.
- Panels about 2.57 x 1.375 m (photos; 25 panels on the long fronts): hung galvanised metal panels and fins (the
  architect's text), dull light grey with darker mottling in the photos, so the surface is matt rather than shiny.
- Roof 17.3 (green and gravel), parapet 18.2-18.6; plant rooms u 10-18.1, w 6-45 and u 46.1-54, w 11-45, up to
  20.3-21.3, flush with the courtyard sides; a smaller box at u 52.5-58, w 7.5-12.5.
- Courtyard: ground 3.4, horizontal grilles about 0.9 m deep every 2 m of height (laser).

## The model

- `replaces`: Physik I `DEBY_LOD2_5323136`, `DEBY_LOD2_5323121` (library); Physik II `DEBY_LOD2_5323119`,
  `DEBY_LOD2_41731131`, `DEBY_LOD2_41731133`, `DEBY_LOD2_41731385` (bridge); Physik III `DEBY_LOD2_108698299`.
- Triangles: physics1 6431, physics2 1996, physics3 4112 (12,539 together).
- Footprints are the wings only, so the courtyards keep their lawns and trees.
- Surfaces: `physicsBand`, `physicsPlanter`, `physicsBoard`, `physicsGlass`, `physicsBlind`, `physicsRoof`,
  `physicsSky`, `physicsHall`, `physicsLib`, `physicsLouvre`, `physics2Roof`, `physics2Red`, `physics3Panel`,
  `physics3Dark`, `physics3Fin`, `physics3Frame`, `physics3Glass`, `physics3Win`, `physics3Rib`, `physics3Roof`.
- The models sit far from the world origin; `Local` (in the model file) gives slabs texture coordinates relative to a
  point near each building, because the kit's world coordinates overflow the packed range there.

## Unsure, simplified or left out

- The library's look today: only the 1970 photo shows it (dark panels, glazed band under the roof); the louvres and
  window bays follow it and the laser, not a recent photo.
- Small blocks and footbridges south of the library (u 97-100.5 and 104.5-106.5, OSM footway bridges on levels 1-2)
  are not modelled.
- Physik II: the window layout is simplified to a regular rhythm; the bike shelter under the bridge is not modelled.
- Physik III: the west front's entrance is placed from the plan view only; the south and west fronts have no photo
  of their own and repeat the north-east corner. The courtyard grilles are simplified to plain slats.
- The east-west fronts of Physik I use the same 6.28 m panel rhythm, rounded to the front's length (about 6.15 m).
- Bike shelters `DEBY_LOD2_108698320`, `DEBY_LOD2_108698321` and the container `DEBY_LOD2_108698311` were left as LoD2 here; batch 5d models them by hand (`physicsyard.mjs`, see `p1.md`).
- OSM entrance props still add doors and, at the main entrance, a small canopy that does not exist (shared code).
