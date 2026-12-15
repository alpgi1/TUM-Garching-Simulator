Status: modelled by hand in batch 5d (`tools/models/nmr.mjs`, ids `nmr`, `nmryard`, `nmrcanopy`, section "NMR as modelled");
researched in batch 5b.

# Bavarian NMR Center (Bayerisches NMR-Zentrum)

LoD2 `DEBY_LOD2_108180798`, Ernst-Otto-Fischer-Straße 2, NavigaTUM 5413. Place `nmr`.

A long low research building in three strips: a windowless-looking spectrometer hall of about 8.7 m on the north, a
narrow three-storey spine in the middle (the highest part), and two storeys of laboratories and offices on the south with
a green roof, solar panels and two first-floor patios. Cornerstone November 2015, topping-out May 2016, opened 19 October
2018; about 1,800 m² for researchers, of which the NMR hall is 690 m² and 8 m high; about 34 million euros (TUM) or 37.5
million including equipment (Bavarian government). Architect: not found.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022 (Bayerische Vermessungsverwaltung) | outline, heights of the three strips, patios | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | roofs, solar panels, surroundings | CC BY 4.0 |
| LoD2 2023 (same) | footprint | CC BY 4.0 |
| Photo of the west front on the centre's website (bnmrz.org, `IMG_2897_mod.jpg`, 2022) | all of the west front: cladding, heights, windows, the spine's ends | reference only |
| NavigaTUM image `5413_0` (topping-out 2016, in scaffolding) | storeys, the porch and its column | TUM press photo, reference only |
| TUM press releases 32744 (2015), 33097 (2016), 35011/35014 (2018); Bavarian government release 2018 | dates, areas, cost | facts only |
| OpenStreetMap (way 369099966; parts 1414114998-1414115002 with levels; entrances) | storeys per part, entrances | ODbL |

No Panoramax coverage. Photos are reference only; none is in the repository.

**Photos.** The centre's own website shows the finished building from the west lawn (2022, sunny), the one photo of it
known; it was found in batch 5d. The Commons "Spiritus Agens (Werner Mally) Garching 1-3.jpg" (CC BY 4.0, 2026) show the
meadow and the sculpture, the building barely; "Fire-fighting-facility node-4417634760.jpg" and "…node-4417628106.jpg"
(CC BY 2.0, 2016) predate completion. **Still wanted:** the south front with the entrance, the east front towards the yard
and the north front (the owner's photos, or a new Commons upload).

## Measurements

World metres: x east, z south, y above 470 m. Local frame: origin at the north-west corner (49.1, -764.7), u along bearing
98.1 degrees (east), v at right angles (south).

**Footprint** (LoD2; laser agrees): (49.1, -764.7), (110.1, -756.0), (108.2, -743.1), (104.1, -743.6), (103.5, -739.3),
(104.5, -739.1), (102.3, -723.7), (43.2, -732.2), (45.4, -747.5), (46.9, -747.3). Local: the hall u 0-61.6, v 0-13;
the south part u -1.25 to 58.45, v 17.5-33.1; a small notch at the east end between them (u 57.4-58.5, v 13-17.5).

**Strips** (OSM parts and laser):

| Strip | local v | levels (OSM) | roof y | roof surface |
|---|---|---|---|---|
| NMR hall (north) | 0-12 | 2 | 11.45-11.5 | grey membrane, no plant |
| spine | 12.25-18.5 | 3 | 15.75 (one object to 17.3) | white |
| laboratories and offices (south) | 18.5-33 | 2 | 11.55-11.6 | green roof with rows of solar panels |
| two patios in the south part | u 15.5-21 and 37-43.5, v 19-22.5 | 1 | 7.75 | planted |

Ground 2.2-3.2 (north about 3.0, south 2.2-2.7). The patios lie at first-floor level (world: (61.1, -744.1) to
(68.0, -738.8) and (82.5, -741.0) to (89.5, -736.0)). Storeys about 4.4 m on the south part (2.6 to 7.75 to 11.6).

**Facades** (west photo; the topping-out photo agrees). Red metal planks about 0.5 m high laid horizontally in long
lengths on the hall and the south part; the spine's upper storey a white box in fine horizontal profiles; the spine's ends
below the box glazed and set back, with white louvres over a double door. On the south part's west front a first-floor
band window in white frames and a corner window, and on the ground floor a glass wall with pale curtains that turns the
corner into a porch on a round column. The other fronts have no photo.

**Entrances (OSM).** Main (58.2, -729.6) on the south face near the west end, from a forecourt with bicycle stands
(60.9, -716.2); service (103.8, -741.2) on the east, towards the delivery yard. Picnic tables on the west lawn
(41, -748 to -746).

**Neighbours.** East of the building the waste and refilling yard of the campus ("Umfüllstation / Wertstoffhof"; OSM
way 172215383, NavigaTUM 5409 "Entsorgungszentrum"), modelled in batch 5d as `nmryard` and `nmrcanopy`:
`DEBY_LOD2_108180795`, `108180796`, `108180800` (sheds, 3.7-6.8 m), `108180793` (OSM 953220088, a shed, 4.4 m) and
`108180878` (a large canopy, OSM roof 953220089, 6.2 m). The sculpture "Spiritus Agens" (Werner Mally, 2018, stainless
steel, 4.6 x 5.2 x 3 m) stands on the meadow nearby.

## Modelling plan (batch 5b, superseded by "NMR as modelled")

`tools/models/nmr.mjs`, `new Model('nmr', { replaces: ['DEBY_LOD2_108180798'] })`.

- Massing from the table: three `block`s, the patios cut into the south part, parapets.
- Until a photo exists: hall in a closed light panel (`greyPanel`), spine and south part with window bands (`ribbon`)
  over light panels; ground floor glazed and recessed on columns at the east end of the south face as in the 2016 photo.
- Roofs: `bitumen` on the hall, `whitePanel`-like membrane on the spine, `sedum` and `solar` rows on the south part.
- Triangles: about 3,000-5,000.

**Hard parts.** No photo of the finished building.

**Leave out.** The recycling yard sheds (a separate small task), the sculpture (artworks wave).

## Left out or unsure (batch 5b)

- The architect.
- The south, east and north fronts (see "Unsure" below).

## NMR as modelled (batch 5d)

`tools/models/nmr.mjs` holds three models: `nmr` (the centre, replaces `DEBY_LOD2_108180798`, 1,155 triangles), `nmryard`
(the four sheds and the tanks of the yard, replaces `DEBY_LOD2_108180795`, `108180796`, `108180800` and `108180793`, 554
triangles) and `nmrcanopy` (the yard's canopy, replaces `DEBY_LOD2_108180878`, 488 triangles). The canopy is its own model
so that it can be left out of `MODELS` on its own. Frame: origin (49.1, -764.7), u along bearing 98.1 degrees, v at right
angles to the south. World metres, y above 470 m. Walls start 3.6 m below the ground (2.7 on the west).

New surfaces (`src/look/kitmaterials.js`): `nmrRed` (planks 0.52 m high and 6.6 m long with dark joints, each a slightly
different red), `nmrSiding` (the box's white profiles every 0.14 m) and `nmrGlass` (the curtained glass wall: 1.85 m panes
in dark frames, pale curtains drawn behind). The rest reuses existing surfaces (`esohqWindow` for the white-framed
windows, `galileoRoof` for the green roof, `frm2Membrane`, `ribLight`, `atomeiCanopy` and others).

| Part | Form (local u, v; heights y) | Source |
|---|---|---|
| hall | u 0-61.6, v 0-13.06; red planks all round to the parapet 11.82, roof 11.47 behind a 0.55 m coping; no windows | laser, west photo |
| hall, east front | a sectional door v 4.5-8.5 to 7.0 and a steel door v 10.2-11.3 | assumed |
| stack | u 25.9-27.6, v 10.6-12.3 against the box, to 17.0, a round cap to 17.3; a hatch on the hall roof | laser |
| spine box | u 0.1-57.5, v 12.3-18.4, white profiles from 11.05 to the parapet 15.95, roof 15.72; five window bands 12.4-14.6 over the green roof on the south | laser, west photo; windows assumed |
| spine ends | at u 0 and 57.5, v 13.06-17.54: glass 0.55 m back between the red strips, a double door 2.6 m wide to 5.3 in a dark frame, white louvres every 0.3 m from 6.0 to 11.05 | west photo (doors 2.37-5.26, louvres 5.98-11.15) |
| laboratories and offices | u -1.25 to 58.45, v 17.54-33.1; parapet 11.82, roof 11.42 | laser |
| first floor | band windows sill 8.5, head 10.36 in white frames with a transom, blinds and screens: on the south u 3.88-11.52, 14.32-21.96, 24.76-32.4, 35.2-42.84, 45.64-53.28; corner windows 2.33 m each way at both south corners; on the west v 19.69-27.33 (white screen, venetian blind, clear), the same on the east | west photo; south and east assumed |
| ground floor | the glass wall with pale curtains from u 12 on the south round the corner to v 19.8 on the west, 2.7-6.1, a door at v 24.14-25.26; the entrance doors u 12.7-14.9 in the porch; laboratory windows 3.85-6.1 along the south and east | west photo, OpenStreetMap entrance; laboratory windows assumed |
| porch | u -1.25 to 17, v 30.65-33.1, ceiling 7.2, a round white column at the corner | topping-out photo, laser |
| patios | u 14.9-21.6 and 36.8-43.4, v 18.4-22.9, floor 7.75 paved; window doors on three sides, the box's white face on the fourth; a table | laser, aerial photo |
| roof | green roof inside a red coping; solar rows facing south (u 1.75-7.25 in two rows, u 18.25-55.25 and 1.75-55.25 in one each, u 46.75-55.25 in two higher ones); a gravel patch with a hatch at u 9.25-14.3, v 21.75-26 | aerial photo, laser 11.9-12.05 |
| ground | paving on the west strip from the spine's door to the porch, the porch and the path to the street (u 12-16); asphalt on the service yard east of the building (to u 64.5) | aerial photo |
| shed 108180796 | u 70.3-77.65, v 11.2-31.2, ribbed light sheeting to 6.4, roof 6.12; two roller doors 3.5 m wide and a steel door on the west; three roof vents | laser; doors assumed |
| shed 108180795 | u 77.65-84.85, v 11.27-31.1, walls to 8.45, a barrel roof 7.9 m across to 9.37 that runs from v 9.0 to 33.2 (over both ends), white on top and grey beneath; arched gables; a door 4 m wide on the south | laser, aerial photo; door assumed |
| shed 108180800 | u 84.75-93, v 10.05-32.3, roof falling east from 7.35 to 6.73, three roller doors 4 m wide on the east | laser; doors assumed |
| shed 108180793 | u 77.15-92.74, v 0.13-11.27 with a notch, walls to 7.25, roof 7.05; a roller door and a steel door on the west | laser |
| tanks and cage | two upright tanks 2 m across at u 71.75 and 74.2, v 9.3, to 10.0; a vaporiser to 6.5; a gas cage u 70-73.4, v 0.2-6.2 to 5.2; a container u 74-76.5, v 0-6.4 to 5.45 | laser, aerial photo |
| canopy | an L of open bays: the north wing u 92.74-109.45, v 0.13-14.1 in three saw-teeth rising south (8.15-8.32 to 9.08-9.15), the east wing u 109.45-120.4, v 0.13-31.6 in two bays falling east (9.18 to 8.37, 9.2 to 8.17); light sheets, grey beneath, on 18 steel columns with eaves beams at 7.95; no footprint | laser, aerial photo; structure assumed |
| yard ground | asphalt u 93-120.4, v 0.13-32.3 (the raster had lawn there) | aerial photo |

Footprints: the centre without its porch, each shed, the tanks, the cage, the vaporiser and the container.

### Photo pose (scratch solver `tools/survey/pose.mjs`)

| photo | camera (x, y, z) | yaw | pitch | vertical fov | fit |
|---|---|---|---|---|---|
| bnmrz.org `IMG_2897_mod.jpg` (west front from the lawn, 2022, sunny) | (14.0, 3.52, -760.34) | 111.0 | 1.3 | 50.3 | 7 points (the hall's corners, the spine's ends, the south part's corners), rms 3.8 px of 1200 |

### Same-angle checks

- **West (website photo):** outline and heights of the three strips, the box over the slot, the slot's door and louvres,
  the first-floor band with its screen, blind and clear panes, the corner window, the curtained glass wall, the porch.
  Different: the photo has the west front in sun, the render (11:00) in shade, so the red reads darker and the box grey;
  the real planks' overlaps cast sharper shadow lines; the curtains are greener. The sculpture and the young trees in
  front are not part of this model.
- **From the air (DOP 2025, rendered from 600 m):** outline, the three strips, the patios with their red rims, the solar
  rows, the hatch, the stack; the sheds, the barrel roof, the tanks, the canopy's L. Different: the yellow and black
  hatched loading zone in the yard is not drawn (no ground class for it); the hall's roof is a darker grey in the photo;
  the gas cage holds racks of bottles that read as white rings.
- **Player views:** at the main entrance under the porch, from the south-west, at the service entrance on the east and in
  the yard.

### Checks

`npm run check:map`: no problems. `npm run check:walk -- --model nmr --runs 300` (and the same for `nmryard` and
`nmrcanopy`): 48 approach walks, 300 random runs of 16 s, no problems. `npm run check:walk -- random --runs 200 --seed 2`:
no problems.

### Unsure

- The south, east and north fronts have no photo. The south and east repeat the west front's language (white-framed band
  windows on the first floor, laboratory windows on the ground floor) in a rhythm of 10.44 m; the blinds there are placed
  at random. The hall is closed on all sides; its doors on the east are a guess.
- The box's south windows over the green roof (it may be plant behind louvres instead).
- How far the porch reaches east (u 17) and whether it has more than the one column the topping-out photo shows; the laser
  sees the ground under its ceiling to u 14.
- The yard has no photo: the sheeting, the doors and the canopy's columns are guesses; heights and outlines are the
  laser's.
