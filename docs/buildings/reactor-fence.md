Status: modelled by hand in batch 5c.

# The fence round the reactor site and its gates

Model: `tools/models/reactorfence.mjs` (id `reactorfence`, 19,868 triangles, 14,378 of them solid). It replaces no LoD2 part.
The player must not walk into the site of the Atom-Ei and FRM II: the fence is a collision line, every gate is shut.

The site of the Atom-Ei (`atom-ei.md`), FRM II (`frm2.md`), the Zyklotron (`zyklotron.md`) and the support buildings is closed by
a security fence. OpenStreetMap maps it as `barrier=fence`, `fence_type=barbed_wire`, `height=3`, in three ways; the laser
confirms it (for example at (456, -275.9) top 6.9, 2.5-2.8 m above the ground, and along the whole north line).

## Sources

| Source | Used for | Licence |
|---|---|---|
| OpenStreetMap ways 200723590, 253517564, 449987542 | the line | ODbL |
| Laser points 2022 (single-return points 1-3.4 m above the ground) | check of the line, height | CC BY 4.0 |
| DOP20 aerial photo 2025 | check of the line, gates | CC BY 4.0 |
| Baked terrain (DGM1, `data/pack`, 2026-12-15) | the ground under every post | CC BY 4.0 |
| Commons: "Atomei.JPG" (2010, north) | bars, posts, top rail, arms with barbed wire | CC BY 3.0 de |
| Commons: "Forschungs-Neutronenquelle Heinz Maier-Leibnitz.jpg" (2009, north) | bars, posts, a sliding gate; the Y arms on the posts behind it; the inner double fence round FRM II with its zig-zag top | CC BY 3.0 de |

**Checks** (batch 5c): the 2009 north photo at its pose (`frm2.md`), player views along the south line by the Atom-Ei and at
the gate building, and the walk checks below.

## The line

World metres (x, z). The two main ways and the gap closed by a building:

- **Way 200723590** (743 m), from the Zyklotron round the south, east and north to the gate building:
  (412.8, -260.2) (415.6, -259.8) (416.3, -259.7) (421.2, -259.1) (430.7, -257.9) (430.8, -279.8) (434.2, -279.4) (436.9, -279.0)
  (439.8, -278.5) (443.3, -278.0) (482.0, -272.4) (473.3, -210.2) (492.7, -207.5) (491.8, -202.3) (499.2, -201.3) (513.1, -199.6)
  (516.4, -199.1) (519.5, -198.7) (523.3, -198.2) (527.2, -197.7) (531.3, -197.1) (539.5, -199.5) (575.9, -209.7) (616.2, -221.0)
  (634.5, -358.5) (629.2, -360.1) (554.5, -381.9) (553.4, -382.3) (549.7, -383.4) (543.8, -385.4) (542.3, -385.9) (506.3, -397.7)
  (487.9, -403.7) (445.0, -417.8) (380.9, -425.8) (360.9, -428.8) (358.7, -415.4), ending at the gate building's north-west corner.
  The model starts it at (412.6, -261.0), 0.3 m inside the Zyklotron's south wall (the way's first point is 0.4 m outside it),
  and ends it at (358.9, -414.0), inside the gate building's north wall.
- **Way 253517564** (131 m), the west side: (364.6, -271.2) (361.9, -271.6) (359.0, -272.0) (351.9, -273.0) (352.2, -275.3)
  (358.2, -318.9) (364.4, -361.7) (360.7, -362.3) (362.1, -371.8) (363.4, -379.7) (363.8, -383.4) (364.5, -386.4), ending at the
  gate building's south-east corner; its first point lies 0.5 m inside the Zyklotron's west wall. The model ends it at
  (364.3, -388.6), inside the gate building's south wall.
- **Way 449987542**, a short spur south: (527.2, -197.7) (521.4, -184.8) (520.9, -183.8). Public on both sides.
- The gap from (364.6, -271.2) to (412.8, -260.2) is closed by the Zyklotron hall: its south wall is the boundary. The gate
  building closes the gap between the west and north ends.
- Where it passes the RCM building 52738494 the line touches its north-east corner (3 cm): the strip between the fence and the
  building's north wall, 3 m wide, is public and ends in a plain corner.
- Inside: the Atom-Ei, FRM II, the cooling tower, UTA, IAZ, UYA, UYC, UYL, UYW, UST, USB. Outside: the RCM buildings
  (x 440-475, z -270 to -190), Physics I.
- Ground under the posts: 3.95-5.34 on the main line (highest in the south-east, x 540-600), 4.17-4.40 on the west side.

## Gates

Where private roads and paths cross the line (OSM and the aerial photo):

| gate | at | kind |
|---|---|---|
| main entrance | through the gate building, door at (354.2, -400.3), path from (346.2, -401.9) | people, with the guard |
| vehicle gate | (363.8, -383.4), road from Walther-von-Dyck-Straße at (339.8, -386.9) | vehicle lock |
| south-west | (359.0, -272.0) | road gate |
| south | (516.4, -199.1) | road gate |
| north-east | (553.4, -382.3), driveway 997366922 / 32462293 | road gate (a sliding gate of bars in the 2009 photo) |

All are closed for the player and drawn like the fence.

## How it looks (reading of photos)

- Flat upright bars in dark grey-green, about 45 % bar to 55 % gap, from just above the ground to a flat top rail; a low
  bottom rail; square posts; about 2.2 m to the top rail.
- On every post a Y of two arms (2009 photo; Atomei.JPG shows the arms from the side), strands of barbed wire along them, total
  about 2.7-2.8 m (laser 2.5-2.8 m).
- Round FRM II an inner double fence with a zig-zag top (2009 photo); not measured.

## The model

- Posts at every vertex and evenly between, at most 2.5 m apart: 320 on the main line, 60 on the west side, 8 on the spur.
  Each post 0.1 m square from 0.3 m below the ground to 2.24 m above it, the side towards the site left out.
- Bars 0.07 m wide at about 0.18 m (one face each, towards the public; both faces on the spur) from 0.3 m below the ground to
  the top rail; the top rail (2.14-2.2 m) and the bottom rail (0.08-0.14 m) 2 cm in front of them. Bars, rails and posts are
  solid: the gaps are 0.11 m, the player cannot pass.
- On every post two arms 0.6 m long leaning 30 degrees out and in (`greySteel`), two strands of wire 1 cm thick along each
  (`greySteel`): thin. The top of the arms is 2.76 m above the ground.
- The ground under each post was sampled from the baked terrain and is kept in the model in centimetres (models do not read
  raw data); between posts it is interpolated.
- New surface (`src/look/kitmaterials.js`): `reactorfenceGreen`.
- Walk checks: `check:walk --model reactorfence --runs 300` and `check:walk random --runs 200 --seed 2`, no problems.

## Left out or unsure

- The inner double fence round FRM II (inside, out of reach), cameras and lights on posts, signs.
- The gates as such: each is drawn as fence. Whether each is a sliding gate or a barrier is not known.
- The bar spacing and colour come from two photos of the north side; the arms may differ along the line (Atomei.JPG shows
  single arms, which may be the same Y seen from the side).
- Bars face one way: from inside the site (where the player cannot go) they are not drawn, and with the sun behind them they
  may cast no shadow.
- The south part of way 200723590 (x 473-640, z -210 to -199) runs through trees; checked in the aerial photo only in parts.
- If the terrain is baked again with other heights, the sampled ground will be off; re-sample it then.
