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
| DOP20 aerial photo (same) | roof boxes, solar rows, paving around the building | CC BY 4.0 |
| meck architekten, project page "Mensa Campus Garching": ground and upper floor plans, photos by Michael Heinrich | layout of the ground floor (passage, hall, arcade, lobby, columns), facade details, courtyard (pose solved) | reference only, not copied |
| heinze.de, object page "Mensa Campus Garching": photos, product list (RAICO facade, WAREMA ZIP screens, Metsä Wood Kerto) | north-west view (pose solved), materials | reference only, not copied |
| Commons: "Neue Mensa Garching.jpg" (Vuxi, March 2020) | south-east view (pose solved), screens on the east side | CC BY-SA 4.0 |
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

- `mensaTimber`: colour and panel joints only (1.30 m × 3.1 m, joints at 7.4, 10.5, 13.6). **There is no timber texture yet**; the
  real panels show the blotchy veneer of Kerto and rows of screw heads, and a timber texture layer would help most at player height.
  The colour is a pale honey between the architects' photos (2019) and the overcast photo from the north-west; untreated, the panels
  may have greyed since.
- `mensaGlass` (2.607 m panes), `mensaGlassLow` (1.30 m, ground floor), `mensaAlu` (frames, ladders, coping), `mensaScreen`,
  `mensaRoof` (light membrane), `mensaSoffit` (wood-wool panels over the open parts), `mensaLed` (the red signs).

## Left out or unsure

- Inside: no rooms, no grand stair, no coffered ceiling; doors are closed glass.
- The north band's height (8.15-11.6) and extent come from one oblique photo and are less certain than the other fronts.
- Column positions in the passage, hall and arcade are read from the small plan (about ±0.3 m).
- The courtyard's three pines are drawn by the bake as broad-leaved trees (it picks the kind at random outside woods); the tree beds
  are square patches of lawn, really round beds of gravel. Courtyard furniture (round tables, benches) and the sculpture are left out.
- The "MENSA" letters on the east front next to the porch, the lightning rods on the roof and the lights on the walls are left out.
- Whether the screens are up or down changes by the hour; the model shows the east ones down.
