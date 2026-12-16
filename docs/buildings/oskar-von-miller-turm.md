The tower has a tapered skin, measuring booms and mast in the autumn model. See [batch 36 coverage and open questions](city-details.md).

# Oskar-von-Miller-Turm (weather tower)

![Autumn tower seen from the southwest](../shots/b36-03-weather-tower.jpg)

Reproduce the view with `?at=-334,287,37,9,17` and medium graphics. The game capture uses a 51° field of view.

The meteorological measuring tower of the TUM, at the far west of the campus on Anna-Boyksen-Straße, in the open field
west of the LRZ (NavigaTUM building 7910, "Oskar-von-Miller-Turm (Meteo-Mast)"). Deubzer König + Rimmel Architekten,
Munich, built 2009-2010. A slim oval tower with a skin of translucent acrylic bands, one vertical side and one side that
leans in, measuring booms on four sides and a mast on top. A landmark from the U6 and the motorway, lit at night.

| Part | What | LoD2 |
|---|---|---|
| Tower | the whole tower as one flat-topped prism, height 46.2, ground 6.1 | `8486667` |

Not in LoD2: the taper, the booms, the mast, the steel box on the south side (entrance and measuring room), the fence
and the gravel area round the tower.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022, tile 697_5349 (Bayerische Vermessungsverwaltung) | plan at several heights, panel rows, booms, mast | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | top cap, gravel area, fence, the box | CC BY 4.0 |
| "Leuchtturm der Wissenschaft", Baukultur 6/2010 (DAI), article on the tower (PDF) | facts below | reference only |
| ArchDaily, "Oskar von Miller Tower / Deubzer König + Rimmel Architekten" (2011), photos by Henning Köpke, section, two plans | shape, skin, booms, inside | reference only |
| NavigaTUM, building 7910 | name and address; it has no photos | reference only |

Photos are reference only; none is in the repository.

## Facts (from the sources)

- Owner TUM (meteorological measurements); named after Oskar von Miller. Architects Deubzer König + Rimmel, Munich; structure Barthel & Maus; steelwork and facade Schlosserei Hackl; plastic panels Zeiler k-tec.
  Built 2009-2010.
- Published size: building 52 m high, 62 m with the measuring mast; base 7 m wide and 15 m long; the oval plan narrows
  towards the top. Facade area 1,200 m².
- Structure: a reinforced-concrete core (two wall shells round a lift and a stair, round windows in the walls) that steps
  back over four levels; a steel ring construction is hung from it and carries the skin; an open stair winds up between
  core and skin.
- Skin: 251 thermoformed panels of translucent acrylic glass (PLEXIGLAS, 25 mm), up to 6.30 m long and 1.51 m high, in
  overlapping horizontal rows, so the tower reads as a stack of shallow shingled bands.
- Measuring booms in four directions at 5, 10, 20, 35 and 50 m above the ground.
- About 5,000 LEDs behind the skin (Wikipedia: 1,350 for the TUM logo near the top, 3,750 for a weather display that
  shows text such as the temperature low down on the tower).
- The entrance and the measuring room ("Messbox") are steel boxes with an angular metal facade, pushed out through the
  skin at the foot.

## Measurements

World metres: x east, z south, y above 470 m. Laser points seen from the side with `tools/survey/points.mjs`
(`pts-tower-x.png`, `pts-tower-z.png` in the research scratch folder) and sliced by height.

- Ground 6.1-6.2, flat. The tower stands in a pale gravel or bare ellipse of about 38 x 28 m, x -306 to -268,
  z 209 to 240, with a fence along its edge (a dark line on the photo south of the tower at z about 232-234; ArchDaily
  shows a wire fence). Meadow all round.
- Plan at y 8 (the foot): an egg, x -292.3 to -278.0, z 220.3 to 227.2 (14.3 x 6.9 m); the west end is a half circle of
  about 3.45 m radius centred near (-288.8, 223.7), the east end comes to a blunt point at (-278.0, 222.3-224.7). The LoD2
  outline matches this foot within 0.5 m: (-292.1, 224) (-291.5, 222.1) (-290.5, 221.2) (-286.7, 220.5) (-279.2, 221.6)
  (-277.1, 223.5) (-279.7, 225.7) (-286.4, 227.1) (-290.3, 226.8) (-291.4, 226).
- Plan at y 29.5: x -292.2 to -280.5, z 220.8 to 226.9. Plan at y 53.2 (top): x -292.3 to -285.5, z 221.4 to 226.5.
  So the west half circle stays vertical and the east point leans in, from x -278.0 at the foot to -285.5 at the top
  (7.5 m over 45 m, about 9.5 degrees); the width also shrinks a little, from 6.9 to 5.1 m. Near the top the plan is almost
  a circle. This matches the ArchDaily section (one vertical side, one leaning side).
- Panel rows: the laser shows edges every 1.65 m: y 8.0, 9.6, 11.2, 12.9, 14.5, 16.25, 17.9, 19.55, 21.15, 22.8, 24.45,
  26.2, 27.85, 29.5, 31.15, 32.8, 34.45, 36.1, 37.75, 39.4, 41.25, 43.0, 44.65, 46.35, 48.05, 49.75, 51.45-51.8: 27 rows
  of 1.51 m panels with lapped joints. Below 8.0 a taller base band (the photos show a lit zone with the weather display).
- Top: a flat cap at 53.1-53.2, about 1.5 m above the last row (a ring of railing in the photos), 47 m above the ground.
- Mast: a single thin pole from the cap at (-288.7, 223.7), round the centre of the west half circle, up to y 70.0
  (64 m above the ground); a cluster of instruments about 1 m across at 66.3-68.3. No boom is visible on the mast at the
  published 50 m level; the laser only sees the pole there.
- Booms (thin dark grey tubes with instruments at their tips, ArchDaily photos): four levels at y 11.3, 16.3, 26.3 and
  41.3 (5.2, 10.2, 20.2 and 35.2 m above the ground, matching the published 5, 10, 20, 35 m). At each level one boom
  points west, one east and two north and south from about x -289:
  - west tips at x about -298.8 (at 41.3: -301.5);
  - east tips at x about -273.4, -274.5, -275.6 and -277.2 from the lowest to the highest level (they follow the leaning
    east point and stick out 4.5-8 m beyond it);
  - north tips at z about 215.5-215.8, south tips at z 232.0-232.5, about 5 m beyond the skin.
- Steel box on the south side: x about -289.5 to -282.5, sticking out to z 228.3-228.5 (1.1-1.3 m beyond the skin),
  from the ground to a top of 14.5-15.0; a light grey roof on the aerial photo, a short path or apron in front of it to the
  south. The plans show a second, smaller box at the foot.

## Photo inventory

There is no Panoramax coverage within 150 m of the tower (searched 2026-12-14). The ArchDaily photos (Henning Köpke)
cover all sides by day and at dusk, a close-up of the shingled skin and booms, the core and stair inside, and the box.

Commons titles to fetch later (from `photos.md`): "Oskar-von-Miller-Turm.JPG" (public domain, 2010-08-26),
"Oskar-von-Miller-Turm, 3.jpeg", "..., 4.jpeg" (CC BY-SA 3.0, 2015-10-09), "Oskar-von-Miller-Turm, 5.jpeg" (CC0,
2015-10-09), "Wettermast Garching.JPG" (CC BY-SA 3.0, 2011), "20220709 Sicus 01.jpg" and "02.jpg" (CC BY 4.0, 2022),
"Oskar-von-Miller-Turm 150-Jahre-TUM.jpg". The CC0 and public-domain ones are the safest to keep for texture work.

## Modelling plan

One model `ovm-tower` replacing `8486667`.

- **Skin**: 27 rows, each a short ring wall built with `m.wall` and `round` from a 24-32 point egg outline that is
  interpolated by height (west half circle fixed, east point moving from x -278.0 to -285.5, width 6.9 to 5.1). Lean each
  row out a little at its bottom edge (2-3 cm) so that the lapped joint throws a thin shadow line, or leave a 3 cm step
  between rows. A new surface `ovmAcrylic`: milky white, slightly blue, low roughness, a little emissive in the evening
  (`lit`-like at night), no texture pattern or a faint `stripe` for the panel ends. About 27 x 32 x 2 = 1,700 triangles.
- **Base band and cap**: a taller first band to 8.0 in the same surface; the cap as a `slab` at 53.2 with a `railGlass`
  or `m.thin` railing ring.
- **Booms**: 16 `tube`s (radius about 0.08 m) in `darkSteel` or `greySteel`, with small `box`es at the tips; about 600
  triangles. The mast: one `tube` 17 m long, tapering, with a small box cluster at 66.3-68.3; about 100.
- **Box**: a `block` 7 x 1.3 m to 15.0 in `greyPanel` or `plate` with a door; a smaller box at the foot from the plans.
- **Lights**: the TUM logo near the top and the weather display low down are LED patterns behind the skin; draw them as
  emissive quads only if the night look needs them (later).
- **Ground** (`m.ground`): the gravel ellipse in `gravel`, the fence as a `thin` line of posts and a mesh band (no
  transparency: posts only, or leave the fence out).

Total about 2,800 triangles. Hard: the skin must read as translucent and soft, not as a grey stack of rings; the lean
must be smooth from row to row; the booms are thin enough to shimmer at a distance (use `thin` and keep them dark).

New surfaces: `ovmAcrylic` (and a night variant if lights are added). No new texture.

## Left out or unsure

- The published height (52 m building, 62 m with mast) does not match the laser (cap 47 m, mast top 64 m above the
  ground); the laser wins for the model, the difference is probably a different reference point.
- The 50 m boom level from the article is not in the laser.
- The second box at the foot and the exact door positions are only in the small ArchDaily plans; no photo from the north.
- The fence line is guessed from the photo; its height is not in the laser.
