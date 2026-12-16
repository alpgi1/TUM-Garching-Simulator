# Mensa Garching

Model: `tools/models/mensa.mjs`, surfaces `mensa*` in `src/look/kitmaterials.js`. First version in batch 5b. Replaces the LoD2
building `DEBY_LOD2_108180799` (the only LoD2 part of the Mensa; the bicycle shelters south-east of it, `DEBY_LOD2_108899891` and
`...892`, are separate canopies and stay).

The student canteen at Boltzmannstraße 19, by meck architekten (Andreas Meck, Axel Frühauf), competition 2012, opened in September
2019; client Freistaat Bayern (Staatliches Bauamt München 2), landscape lohrer.hochrein. A square of 75.6 m
around a courtyard, two storeys of reinforced concrete under a coffered roof grid, clad in large untreated panels of laminated veneer
lumber (Kerto) with screw heads in rows, bands of glass in a light aluminium mullion-transom facade, and fabric screens (ZIP) that run
in ladder-like rails in front of the glass. The ground floor opens in three places: a passage from the north, a covered hall in front
of the cafeteria along the courtyard's north side, and an arcade to the south; all three are open to walk through, and so is the
courtyard.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022 (Bayerische Vermessungsverwaltung) | outline, roof, coping, plant deck, ledges, courtyard, ground | CC BY 4.0 |
| DOP20 aerial photo (same) | roof boxes, solar rows, paving around the building, places of the courtyard tables | CC BY 4.0 |
| meck architekten, project page "Mensa Campus Garching": ground and upper floor plans, photos by Michael Heinrich | layout of the ground floor (passage, hall, arcade, lobby, columns), facade details, courtyard and its furniture (pose solved), the letters (close-up) | reference only, not copied |
| heinze.de, object page "Mensa Campus Garching": photos, product list (RAICO facade, WAREMA ZIP screens, Metsä Wood Kerto) | north-west view (pose solved), the weathered colour of the timber, materials | reference only, not copied |
| Commons: "Neue Mensa Garching.jpg" (Vuxi, March 2020) | south-east view (pose solved), screens on the east side, the place of the letters | CC BY-SA 4.0 |
| Single-tree survey (as baked) | the three pines in the courtyard | as in `CREDITS.md` |
| OpenStreetMap | paths around the building | ODbL |

No Panoramax or other street-level imagery covers the building.

## Measurements

The building is turned 8° clockwise from the map grid. The model works in its own frame: u east along the north facade, v south along
the west facade, metres from the north-west corner of the roof at (242.52, -603.86). Heights are world metres (470 m above sea level =
0); the ground is at 4.3-4.4 north and west, 4.7 south, 4.45-4.65 in the courtyard, 3.25 on the delivery ramp east.

- Outline 75.6 × 75.6 m. The facade grid has 29 bays of 2.607 m from each corner; the timber panels are half a bay (1.30 m) wide.
- Courtyard u 13.03-41.71 (bays 5-16), v 33.89-62.57 (bays 13-24); laser coping edges u 13.1-41.5, v 34.0-62.2.
- Heights: ground-floor ceiling and head of the ground-floor glass 7.4; sill of the upper glass 8.15 (laser ledge 8.15-8.2, photo
  8.22); transom 9.68 (1.53 m above the sill in the close-up photo); head of the upper glass and top of the screen box 13.6; roof
  membrane 15.85; coping 16.4 (0.5 m wide outside, 0.8 m round the courtyard). The SE corner in the Commons photo reads 16.4 / 13.64
  / 8.22 / ground 4.7.
- Plant deck in the north of the roof: u 7.2-67.8, v 7.3-23.6, deck 17.45, upstand 18.6-18.7 about 1 m wide.
- Solar rows (aerial photo and laser): tilted south, back edge 16.55, front edge 15.95, 1.1 m deep. West group u 22.4-44.3 at v 24.5,
  29.6, 65.9, 71.0; east group u 45.4-70.6 at sixteen rows from v 24.5 to 71.1.

Ground floor (architects' plan, checked against the photos):

| Part | u | v | |
|---|---|---|---|
| north block | 0-13.03 | 0-23.46 | closed |
| passage | 13.03-18.25 | 0-23.46 | open, columns at u 16.98 every 5.25 m |
| kitchen | 18.25-75.6 | 0-23.46 | closed; dark back wall to the hall with the lit signs "« CAFETERIA" and "MENSA »" |
| hall | 13.03-41.71 | 23.46-33.89 | open to the courtyard, columns at u 16.98-37.84 × v 27.3, 32.55 |
| cafeteria | 0-13.03 | 23.46-62.57 | glass to the hall and the courtyard, glass on the west front |
| south block | 0-13.03 | 62.57-75.6 | closed |
| arcade | 13.03-41.71 | 62.57-75.6 | open to the south and the courtyard, columns × v 63.9, 69.15, 74.4 |
| lobby, foyer | 41.71-52.14 | 23.46-75.6 | glass to the hall, courtyard, arcade and south |
| east part | 52.14-75.6 | 23.46-75.6 | closed; entrance porch at v 23.46-28.68, 1.8 m deep |

Upper floor: the dining hall wraps the west, south and east sides behind a continuous band of glass (8.15-13.6), round the SW and SE
corners; the courtyard faces are glazed the same way above a timber band. North front: a lower band of glass (8.15-11.6) at u
13.03-54.75 in front of the servery (photo from the north-west, pose below); north-west block: six small windows on the west front at
v 2.6-10.4, 8.3-11.5; north-east block: one window on the east front at v 1.3-7.8, 9.6-12.6. East front, ground floor: the loading bay
at v 6.4-16.4 down at the ramp (3.3-7.4), the porch, a dark glass band at v 44.7-61.8. West front, ground floor: the cafeteria's glass
at v 7.8-62.6.

The screen rails are ladders about 0.27 m deep standing out from the glass at every bay line, two bars with a rung every 0.78 m,
hanging from the screen box under the head (close-up photo; seen edge-on in the middle, from the side further out). On the east
front the screens are let down to about 10.0, as in the Commons photo of March 2020 (morning sun); elsewhere they are rolled up.

Camera poses (`tools/survey/pose.mjs`, p = [x, y, z, yaw, shift, f]) used for the comparisons:

| Photo | pose | rms |
|---|---|---|
| Commons "Neue Mensa Garching.jpg" (1920 × 1440), from the south-east | [337.016, 4.944, -480.687, -0.661, 0.11, 1554.0] | 10.4 px |
| heinze.de, view from the north-west (960 × 640) | [218.757, 5.171, -611.4, 2.429, 0.189, 465.97] | 2.0 px |
| meck architekten, courtyard looking north (2600 × 1733) | [255.384, 6.427, -539.974, 0.154, 0.423, 1176.1] | 5.0 px |

All three are shift-corrected (vertical lines upright), so the renders use pitch 0 and a taller field of view, cropped at the top.

## Surfaces

- `mensaTimber`: the `timber` texture (okoume veneer, 1 m tile, its grain up the panels) under panel
  joints (1.30 m × 3.1 m, joints at 7.4, 10.5, 13.6). The colour is the weathered state of the photo from the north-west (2023):
  a pale greyish beige. The panels of the architects' photos (2019) and of the Commons photo (2020) are golden because the wood
  was new and the sun low. The panels weathered unevenly (single panels differ by up to a quarter in brightness in the photos
  from the north-west and of the west front): the shader gives every panel its own shade (`vary: 0.4`). The real pattern runs
  more by column, and the ground floor is darker on the whole; the model does not follow that.
- Checked against the photo from the north-west, rendered at 15:30 so that the west front is lit as in the photo: the lit timber
  between the windows reads (169, 156, 142) in the photo and (171, 161, 146) in the render; the spread of tone between panels is 0.17
  and 0.10 of the mean.
- `mensaGlass` (2.607 m panes), `mensaGlassLow` (1.30 m, ground floor), `mensaAlu` (frames, ladders, coping, letters), `mensaScreen`,
  `mensaRoof` (light membrane), `mensaSoffit` (wood-wool panels over the open parts), `mensaLed` (the red signs), `mensaSlat` (the
  grey weathered slats of the outdoor tables), `mensaGalv` (their galvanised frames), `mensaRust` (the weathering steel of the
  sculpture).

## Courtyard and outdoor furniture

From the architects' photo of the courtyard (2019, pose solved: the long tables' end posts projected onto the ground, the round
tables placed by the size of their tops), checked against the aerial photo (2025, summer: the round tops and the long tables are
visible north of the building's shadow). Positions are regularised so that every gap is either at most 0.34 m (no way through) or
at least 0.74 m (the player is 0.6 m wide).

- Floor: a grey surface of fine chippings. No ground class is meant for it; `asphalt` is the nearest in look (the same fine texture as
  `path`; with `path`, the sunlit floor came out a fifth too bright against the tables). In the sunlit photo the floor reads (165, 166,
  167) and the table tops (190, 192, 191); in the render at the same pose and a June noon, (179, 180, 179) and (195, 193, 187).
- Tree beds: round beds of dark grey gravel, 1.6 m in radius, under the three pines; painted `rail` (ballast, the nearest look). A
  0.2 m square under each trunk stays unpainted so that the bake keeps the surveyed tree; `trees` marks the three as conifers.
- 13 round picnic tables between the pines: a slatted top 1.8 m across with a galvanised disc in the middle, three curved benches
  (84° each, 1.05-1.38 m from the centre), splayed galvanised legs, top 0.76 and seats 0.46 above the ground.
- 10 long tables with a bench on each side in a row along the cafeteria's glass (u 14.25-18.25), 1.2 m clear of the doors: top 4 m by
  0.76 m at 0.74, seats 0.3 m deep at 0.45, two galvanised frames. They stand 2.0 m apart in twos (no way between) and 2.4-2.5 m
  between the twos.
- Each table stands level at the highest point of the laser ground under it; its legs reach 0.12-0.15 m lower where the ground falls.
- The sculpture north-east of the pines: two head profiles cut from thick weathering steel, 2.0 m high, one behind the other. The
  real one is a single block about 1.2 m wide with a figure cut through it; the model gives its outline and colour only.
- Tables, benches and the sculpture are solid. Walking, the player stops at the benches (0.45 m is above the 0.35 m taken in
  stride); a hop lands on a seat or straight on a table top, and one can stand on both and walk off again (checked in Node with the
  same Body and CollisionWorld as `check:walk`).
- Triangles: the 23 tables 4,410 (about 250 a round table, 116 a long one), the sculpture 112, the letters 38.

The letters M E N S A in light steel stand on the east front south of the entrance porch, at eye height (6.25-6.54, the porch's
edge at v 28.68, the letters from v 29.3 to 32.2): Commons photo of 2020 for the place, the architects' close-up for the letters
(0.29 m high, strokes 35 mm, about 40 mm off the wall, letter widths and spacing from the panel width).

## Public rooms (batch 11)

The [architects' page](https://meck-architekten.de/projekte/mensa-campus-garching) includes Michael
Heinrich's photographs and [both floor plans](https://meck-architekten.de/media/pages/projekte/mensa-campus-garching/1bf802a8f5-1762204672/mga-website-zeichnungen-x2000-q80.png).
The lobby follows the eastern glazing of the court, with a connection to the porch on the east facade.
The stair runs north. The lower cafe opens towards the courtyard. Upstairs the service islands occupy
the north side, with two banks of tables on the west, four on the east, and a transverse row on the
south. Walking along the inner glazing completes a circuit of the court.

| What the drawings and photographs establish | Representation in the game |
|---|---|
| Wide straight flight with dark treads, concrete cheeks and dark rails | Opening u 47.08–52.14, v 33.9–52.1. The 22 shallow steps are an estimate from the stair lines in plan. |
| Dining floor just above the timber band, with unobstructed views through the tall glazing | Upper level at 8.15. Lobby and cafe at 4.80, a small step above the existing ground at the open doorways. Glass panels still stop a walker. |
| Concrete grid, small suspended lights, dark round columns and grey floor | Coffers follow the 2.607 m bay. Eight column axes span the upper level with extra rows in the servery. Individual fixtures are approximate. |
| Vivid yellow shells, pale rectangular tops, white counters with illuminated hoods | 99 indoor tables, a mix of occupied and empty seats, trays and four serving islands. The lower cafe borrows the upstairs palette. |
| Three benches around each round outdoor table and long benches along the cafe | The bake and the people use one set of positions in `src/world/mensa.js`. |

The public shell, glazed openings, columns, stairs and floors are in the shared model. Autumn adds
the suspended ceiling grid, furniture, lights, signs and diners. The layout regularises the openings
and seating for walking clearance. Menu text, food, table occupancy and details of the service counters
are illustrative. The references contain no evidence for a particular day's menu.
Run `node tools/check/dining.mjs` to exercise the openings, stairs and upstairs circuit.

## Left out or unsure

- Service spaces, kitchens and secondary stairs remain closed. The north side behind the counters is simplified.
- The north band's height (8.15-11.6) and extent come from one oblique photo and are less certain than the other fronts.
- Column positions in the passage, hall and arcade are read from the small plan (about ±0.3 m).
- Furniture moves: the photo of 2019 shows ten long tables, the aerial photo of 2025 only four, about 5 m apart; the model follows
  the photo. Round tables are placed to about ±0.5 m (the near ones better), their turn is a guess.
- The tree models are generic pines with branches low down; the real ones are bare for the lower half of their height or more.
- The real panels' horizontal joints are staggered from column to column; the model's are in level rows.
- The lightning rods on the roof and the lights on the walls are left out.
- Whether the screens are up or down changes by the hour; the model shows the east ones down.

### North passage, batch 29

The ground plan and the photograph from the north-west put the public passage between bays 5 and 7.
A second piece of the kitchen wall in `diningHall.mjs` ran across it. Begin that return at bay 7.
The test crosses from outside through the passage, turns along the hall and reverses the route.
