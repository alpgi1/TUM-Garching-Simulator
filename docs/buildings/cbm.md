Status: modelled by hand in batch 5d (`tools/models/cbm.mjs`, 5,142 triangles); researched in batch 5b.

# Centre for Building Materials (CBM), the former Mensa

LoD2 `DEBY_LOD2_5284422` (main building with the paved deck in front), `DEBY_LOD2_104553068` (the eastern part of the
deck, flagged as a canopy), and small neighbours `DEBY_LOD2_108899895`, `108899872`, `108899896`, `5284513`.
Lichtenbergstraße 2, NavigaTUM 5302 "Centrum Baustoffe und Materialprüfung". Place `cbm`.

The old student canteen of the campus, opened in 1978 (TUM press release on the new Mensa, 2019): a low, stepped
building on a 7.2 m structural grid whose roofs fall in terraces from a small top storey in the middle to one-storey
wings at the edges, with white concrete beams that run north-south and stand up above every roof and stick out over the
facades. A raised paved deck on the south side, at the same level as the IAS plinth, is its forecourt. The canteen closed
in September 2019; the building was stripped from early 2021, converted into laboratories and offices for the Centre for
Building Materials and Materials Testing (TUM School of Engineering and Design) and opened on 14 April 2025, about
6,800 m² usable (ED news, 2025). Architect of the 1978 building and of the conversion: not found.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022 (Bayerische Vermessungsverwaltung) | outline and height of every roof terrace | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | roofs after the conversion, deck, planters, canopies | CC BY 4.0 |
| LoD2 2023 (same) | footprint | CC BY 4.0 |
| NavigaTUM image `5302_0` (south face across the deck during the conversion) | facade structure | CC0 |
| Commons "Kopffüßler (Horst Antes) Garching 1.jpg" (2026) | south-east part after the conversion: colours, frames, soffit, the east gable of the top storey, the blue canopy (camera solved) | CC BY 4.0 |
| Commons "Kopffüßler (Horst Antes) Garching 2.jpg" and "… 3.jpg" (2026) | the railing of the eastern deck; the west end of the deck and the NDB building next door | CC BY 4.0 |
| ED news "TUM ED bezieht alte Mensa in Garching nach Umbau" (2025); TUM press release 35678 (2019) | dates, use, area | facts only |
| OpenStreetMap (way 1209056336, building parts 23316550 and 191972710, roof 1325283762, footways, steps, entrances) | parts, passage under the deck, entrances | ODbL |

No Panoramax coverage. Photos are reference only; none is in the repository.

**Photos used in 5d** (Commons, single files): "Kopffüßler (Horst Antes) Garching 1.jpg", "… 2.jpg", "… 3.jpg". Not yet
used: the CC0 set
"Old-StuCafe-Garching.jpg", "Alte-Mensa-Garching-Verteilebeme.jpg", "Alte-Mensa-Garching-Schalter1.jpg",
"…Schalter2-3.jpg" shows the canteen before the conversion, mostly inside. No photo of the north, east or west sides is
known; the laser (2022) was taken during the conversion, the aerial photo (2025) after it.

## Measurements

World metres: x east, z south, y above 470 m. Local frame: origin at the south-west corner of the deck (176.3, -442.8),
u along bearing 98.1 degrees (east), **v at right angles, positive south**; the building lies at negative v (north of
the deck).

**Grid.** Beams every 7.2 m. Their lines (upstands seen in the laser) lie at u = 0.4 + 7.2 k (0.4, 7.6, 14.8, … 79.6).
The facades of the west steps stand at u -20.7, -6.3, 8.1, 22.5 and of the east steps at u 64.7, 79.1, 94.2: the plan is
nearly symmetric about u 43.6. The steps in v are 14.4 m (two bays): LoD2 corners at v -22.6, -36.0, -50.4, -64.8, -79.2.

**Roof levels** (laser, median of each bay; ribs ignored):

| Level | y | what |
|---|---|---|
| ground north and west | 3.4-3.8 | service road, footpaths |
| ground at the deck's west and east ends | 1.8-2.2 | sunken yards (east: shared with the IAS service yard) |
| a: outer roofs and the deck | 7.6-7.75 | one storey above the north ground; the deck is the ground-floor level |
| b: middle roofs | 11.1-11.4 | |
| c: top storey | 14.85-14.95 | |
| beam upstands | about 1.2-1.6 above each roof | 8.5-8.8 on level a, 12.3-12.9 on level b |

Storey height 3.6 m (half the grid). NavigaTUM lists the floors U2, U1, TP, EG, Z1, 01, 02.

Extent of each level, by bands of v (local u ranges):

| v band | level a (7.6) | level b (11.2) | level c (14.85) |
|---|---|---|---|
| -79.2 to -72 | 22.5-65 | | |
| -72 to -64.8 | 22.5-65 | 22.5-65 | |
| -64.8 to -57.6 | 8.1-79.1 | 22.5-65 | |
| -57.6 to -50.4 | 8.1-79.1 | 8-80 | |
| -50.4 to -46 | -6.3-94.2 | 8-80 | |
| -46 to -43.2 | -6.3-94.2 | 8-80 | 36-59 |
| -43.2 to -36.5 | -6.3-94.2 | -6.5-79.5 | 36-59 |
| -36.5 to -36 | -20.7-94.2 | -6.5-79.5 | 28.5-51.8 |
| -36 to -28.8 | -20.7-94.2 | -6.5-65 | 28.5-51.8 |
| -28.8 to -27 | -20.7-94.2 | -6.5-58 | 28.5-51.8 |
| -27 to -21.6 | -20.7-94.2 | -6.5-58 | |
| -21.6 to -12.25 | 0-80 (deck) | 8-50.8 (roof edge at v -12.25) | |
| -12.25 to 0 | 0-80 (deck) | | |

Key points in world coordinates: north corners of level a (209.7, -518.0) and (251.8, -512.1); level b at its widest
(192.3, -498.7) to (263.6, -488.6); west tip of level b (176.0, -486.5) to (172.9, -465.1); top storey corners
(218.4, -483.3), (241.2, -480.0), (208.3, -465.5), (231.4, -462.2); deck south edge (176.3, -442.8) to (234.1, -434.6);
south edge of the level-b roof (178.0, -454.9) to (228.3, -447.8).

**South face and deck.** From the photos: a glazed ground floor at deck level behind slim round white columns, under a
deep overhang. The beam ends project as massive off-white concrete blocks with a notched underside; between them a
timber-clad soffit (after the conversion). Above, the level-b terraces with green panelled parapets and white steel
railings; the top storey behind with sloping grey glazing and dark grey sheet. Window frames dark green. The glazing
line is not visible from above; it lies 2-4 m behind the roof edge at v -12.25 (a guess from the photos).

The deck: grey concrete pavers at 7.6, with square planters (u 6-12 and 18-24 at v -12 to -8, u 49-55 at v -20 to -15),
trees along the south edge, bicycle stands and the Horst Antes "Kopffüßler" sculptures. Its south edge drops about 3.5 m
to Lichtenbergstraße (3.8-4.4); 12 steps at the west end (OSM 191972704, (172.9, -434.6) to (169.8, -429.9)); a footpath
passes under the deck's east part in a tunnel (OSM 191972711, (250.1, -437.1) to (223.0, -434.2)). The eastern deck
(LoD2 104553068, local u 50-80, v -22 to 7) joins the IAS plinth at the same height. A blue steel frame canopy stands on it
(OSM 1325283762, (243.9, -440.8), (247.5, -440.3), (245.7, -426.0), (242.1, -426.5); about 3 m high, roof brownish in the
aerial photo).

**Roofs.** Light green membrane in the aerial photo (2025), the beam upstands as light stripes; on the top storey and on
level b in the middle ducts, plant and a few solar panels; no part higher than 16.1 in the 2022 laser. The photo of 2026
shows louvred plant boxes and a rooftop railing that may be newer than the laser.

**Entrances (OSM).** (195.7, -451.8) and (233.1, -453.5) from the deck; (259.5, -471.1) on the east; (168.1, -463.4) on
the west ("Campus-Cneipe C2", the student bar).

**Small neighbours.** `108899895` (x 162-170.9, z -501.3 to -489.6, top about 6.8): a canopy west of the building;
`108899872` (x 163.5-171.4, z -504.5 to -500.5, 3 m): a shed next to it; `108899896` (x 187.8-202.7, z -522.4 to -513.2,
top about 8.7, OSM roof 1335945608): a loading canopy on the north side; `5284513` (x 272.7-282.1, z -456.1 to -449.9,
3.5 m): a small box in the IAS service yard. They can be modelled with the CBM as simple boxes and canopies.

**Next door.** `DEBY_LOD2_108899871` (x 126.8-153.8, z -516 to -437) is the new NDB building ("Naturwissenschaftliche
Didaktik und Bauchemie", OSM 1115732914, still `building=construction`, Lichtenbergstraße 2c), not part of this dossier.

**Measured again in 5d.** The deck's sculptures stand at (54, 1.7) and (4, -8) in the frame (aerial: dark blobs, matching
the photos' cameras within 2 m). The blue canopy has five posts a side, about 3.5 m apart, and its edge beams at about 10.8
(one photo with a solved camera, rms 19 px). The east end of the top storey (u 58.8) is a closed concrete gable with a
roof door and a ladder (photos 2019 and 2026). `108899895` and `108899872` are a van and a site container parked west of
the building in the 2025 aerial photo; the 2022 laser has nothing there.

## Model (batch 5d)

One model `cbm` in place of `DEBY_LOD2_5284422`, `104553068`, `108899896`, `5284513`, `108899895` and `108899872`, in the
frame above.

- **Roof bands**: nine bands between the beam lines, each extruded from a profile in v from the north eave to the south
  eave: the rims at 7.7, the middle roofs at 11.25, the top storey at 14.9 (u 28.45-58.75). The north faces of the steps
  are sloping glass (`glassDark`); the top storey's long south slope is glazed in light frames (`ribbon`), the short ones
  dark sheet (`seamDark`). Flat roofs in a light green membrane (`cbmMembrane`), the top storey in `mensaRoof`. Fascias and
  band ends pale grey concrete (`cbmConcrete`, off-white under cloud, a warm grey in sun); the soffits timber (`cbmTimber`) at 7.0 under the rims and 10.4 under the
  middle roofs.
- **Twin beams**: two beams 0.5 m wide with a 0.5 m gap on every grid line u = 0.4 + 7.2 k, standing 1.0 m over the rims
  and the top storey and 1.25 m over the middle roofs, following the slopes; the heads stick out 0.5 m beyond both eaves
  and reach 0.25-0.35 m below the fascias.
- **Walls**: the LoD2 outline (the facades 0.5 m inside the grid lines) in pale grey concrete from below the ground. North,
  east and west: a band of windows in dark green frames (`cbmWindow`, `cbmFrame`) under the rims and a second where a middle
  roof reaches the facade; clerestories where a middle roof stands over a rim. South: the ground floor at deck level is
  glass in dark green frames over a light sill (8.1 to 9.7) with a timber-clad band up to the soffit (photos 2026), set
  back to v -15.4 behind square concrete columns under the eaves; doors from OSM at
  u 16.7-19.1 and 53.5-55.9; the student bar's door on the west yard. The top storey's ends are glass between the beams,
  except the closed east gable with its door.
- **Roof furniture**: white tube railings and green membrane upstands along the south eaves; three air handling units on
  the north rim (u 44-64.4, aerial 2025, height a guess) with a duct; louvred plant boxes, a roof light and a flue on the
  middle roofs and the top storey.
- **Deck**: a solid block at 7.6 paved in small grey concrete blocks (`cbmPaver`: the ground set's 20 x 10 cm blocks in
  running bond, weathered grey), two planters (u 7.8-14.5 and 22.2-28.6) and an octagonal one at (61.5, -17.5) of grasses
  and shrubs (`cbmPlanter`, the meadow texture); glass railings on stainless posts (the glass stops the player and the bike) along the
  south and west edges, the IAS service yard and the east plaza; the abutment of the eastern deck with the tunnel's west mouth (OSM 191972711, the passage itself left
  closed and dark); the retaining walls of the IAS service yard with the tunnel's east mouth, and of the east plaza; the
  blue canopy (blue posts and edge beams, roof 11.1-11.28, brownish red on top). The terrain's ramp into the IAS service
  yard left a pit between the yard's north wall and the box: a paved block at 7.8 fills it.
- **Neighbours**: the loading canopy on the north yard (`108899896`: a white roof 8.3-8.7 on six steel posts) and the box
  at the edge of the IAS service yard (`5284513`, concrete, gravel roof at 7.9). The van and the container are not drawn.
- **Ground**: grey setts (`sett`, the nearest ground class to the deck's blocks) where the terrain carries the eastern deck
  and the east plaza; asphalt in the IAS service yard.

## Same-angle checks (batch 5d)

Rendered with `tools/check/views.mjs`. Cameras solved with `tools/survey/pose.mjs` where points allowed it.

| Photo | Camera | What still differs |
|---|---|---|
| Commons "Kopffüßler (Horst Antes) Garching 1.jpg" (2026) | solved from ten points (three canopy posts, a column, a door) with the eye fixed at 9.1, rms 19 px: `go` [224.84, 9.1, -429.34], yaw 40.9, pitch -11.1, fov 49 at 1200 x 900 | column, door, eave, timber band and canopy line up; the deck's small pavers now match in size and tone (review in 5d; the first render had 1 m slabs and cream concrete); the roof plant on the middle roof is fuller in the photo |
| Commons "… Garching 3.jpg" (March 2026) | 3 m behind the sculpture at (4, -8) (aerial), facing it: `go` [183.88, 9.05, -448.48], yaw 304.1, pitch -5, fov 49 at 1200 x 900 | the deck's railing, the west wing's eave and the NDB's storeys line up; the photo has a stainless flue and a grey pipe at the deck's west end and white blinds on the west wing's windows |
| NavigaTUM `5302_0` (during the conversion) | solved from two columns and a sculpture with the eye at 9.1, rms 11 px: `go` [241.96, 9.1, -431.04], yaw -46.4, pitch 3.5, fov 51.7 at 1200 x 800 | eaves, beam heads, the top storey's glazed slope and its closed east gable line up; the photo is older than the timber soffits; the slope's glass reflects a grey sky there, a blue one in the render |
| DOP20 2025 (from above) | `go` [211.28, 182, -475.7], yaw 8.1, pitch -89.9, fov 39.3 at 1400 x 625 (the crop u -110 to 170, v -100 to 25) | plan, beam lines, the dark north slopes, the top storey, planters and canopy agree; the real roofs carry more plant and read greyer |

Player views: `play` [236.55, -440.29] yaw -11.9 (the east door) and `play` [226.65, -441.7] yaw -66.9 (along the deck to
the main entrance), pitch -5. West of u 44 the terrain lies about 4.8 m under the deck, so `play` (and any free-spot search)
lands beside the deck there; on foot the deck is reached from the eastern deck.

## Modelling plan (batch 5b)

`tools/models/cbm.mjs`, replacing `5284422` and `104553068` (and the four small neighbours if they are done here).

- Build from the table above: each level as a `block`/`slab` of its outline (three stepped polygons), walls of glass and
  light panels between the beam lines. Glazing in `glassDark` with dark green frames (a new frame colour, or `green`).
- Beams: one `beam` per grid line and level, running north-south, standing up about 1.4 m and projecting beyond the
  facade with a notched end, in a new **lightConcrete** (cream-white, slightly rough) or `plaster`.
- Soffits under the overhangs: a new **timber** surface (also needed for the Manchot building and the Kinderhaus).
- Terrace parapets: green panels (`green`) and `whiteSteel` railings. Top storey: sloping glazing (`glassDark`) and
  `seamDark`.
- Roofs: a light green membrane (new **greenMembrane**, or `greyPanel` tinted), plant boxes in `louvre`.
- Deck: `slab` at 7.6 with paver texture, edge wall to the street, steps, planters, the tunnel opening, the blue canopy
  (`blue` posts, thin roof).
- Triangles: about 10,000-14,000 (many beams, stepped walls).

**Hard parts.** The stepped plan with three levels; the beam ends; no photo of the north, east and west sides; the laser
is older than the conversion.

**Leave out.** Interior, sculptures (separate artworks), bicycles, the construction site of the NDB next door.

## Left out or unsure

- The facades on the north, east and west (no photo): the window bands are a guess. The glazing line on the south
  (v -15.4) and the columns in front of it are read from photos, not measured.
- The heights of the air handling units and of the roof plant (aerial 2025 only; the 2022 laser is older).
- The blue canopy's height rests on one photo with a solved camera.
- The deck is solid down to the ground; what is under it (storage, delivery) is not known. The footpath tunnel is two
  dark mouths, not a passage.
- The Horst Antes sculptures on the deck (artworks) and a stainless flue with a grey pipe at the west end of the deck
  (2026 photo, position not measured) are not modelled.
- Where the terrain carries the deck (east of u 44 and the east plaza) the ground is `sett`, square setts rather than the
  deck's 20 x 10 cm blocks: a grey block ground class would let both match (shared need). The 2019 photo shows planting
  beds on the eastern deck; the 2025 aerial does not, so none are drawn there.
- The ramps beside the retaining walls are the game terrain's; a site shape in `tools/sites/` would let the terrain follow
  the walls.
- The architect of 1978 and of the conversion.
