Status: researched in batch 5b for a later wave; not modelled yet.

# The fence round the reactor site and its gates

Model: none yet. The player must not walk into the site of the Atom-Ei and FRM II: the fence is a collision line.

The site of the Atom-Ei (`atom-ei.md`), FRM II (`frm2.md`), the Zyklotron (`zyklotron.md`) and the support buildings is closed by
a security fence. OpenStreetMap maps it as `barrier=fence`, `fence_type=barbed_wire`, `height=3`, in three ways; the laser
confirms it (for example at (456, -275.9) top 6.9, 2.5-2.8 m above the ground, and along the whole north line).

## Sources

| Source | Used for | Licence |
|---|---|---|
| OpenStreetMap ways 200723590, 253517564, 449987542 | the line | ODbL |
| Laser points 2022 (single-return points 1-3.4 m above the ground) | check of the line, height | CC BY 4.0 |
| DOP20 aerial photo 2025 | check of the line, gates | CC BY 4.0 |
| Commons: "Atomei.JPG" (2010) | outer fence: flat vertical bars, Y outriggers with barbed wire | CC BY 3.0 de |
| Commons: "Forschungs-Neutronenquelle Heinz Maier-Leibnitz.jpg" (2009) | inner double fence round FRM II with a zig-zag top | CC BY 3.0 de |

## The line

World metres (x, z). The two main ways and the gap closed by a building:

- **Way 200723590** (743 m), from the Zyklotron round the south, east and north to the gate building:
  (412.8, -260.2) (415.6, -259.8) (416.3, -259.7) (421.2, -259.1) (430.7, -257.9) (430.8, -279.8) (434.2, -279.4) (436.9, -279.0)
  (439.8, -278.5) (443.3, -278.0) (482.0, -272.4) (473.3, -210.2) (492.7, -207.5) (491.8, -202.3) (499.2, -201.3) (513.1, -199.6)
  (516.4, -199.1) (519.5, -198.7) (523.3, -198.2) (527.2, -197.7) (531.3, -197.1) (539.5, -199.5) (575.9, -209.7) (616.2, -221.0)
  (634.5, -358.5) (629.2, -360.1) (554.5, -381.9) (553.4, -382.3) (549.7, -383.4) (543.8, -385.4) (542.3, -385.9) (506.3, -397.7)
  (487.9, -403.7) (445.0, -417.8) (380.9, -425.8) (360.9, -428.8) (358.7, -415.4), ending at the gate building's north-west corner.
- **Way 253517564** (131 m), the west side: (364.6, -271.2) (361.9, -271.6) (359.0, -272.0) (351.9, -273.0) (352.2, -275.3)
  (358.2, -318.9) (364.4, -361.7) (360.7, -362.3) (362.1, -371.8) (363.4, -379.7) (363.8, -383.4) (364.5, -386.4), ending at the
  gate building's south-west corner.
- **Way 449987542**, a short spur south: (527.2, -197.7) (521.4, -184.8) (520.9, -183.8).
- The gap from (364.6, -271.2) to (412.8, -260.2) is closed by the Zyklotron hall: its south wall is the boundary. The gate
  building closes the gap between the west and north ends.
- Inside: the Atom-Ei, FRM II, the cooling tower, UTA, IAZ, UYA, UYC, UYL, UYW, UST, USB. Outside: the RCM buildings
  (x 440-475, z -270 to -190), Physics I.

## Gates

Where private roads and paths cross the line (OSM and the aerial photo):

| gate | at | kind |
|---|---|---|
| main entrance | through the gate building, door at (354.2, -400.3), path from (346.2, -401.9) | people, with the guard |
| vehicle gate | (363.8, -383.4), road from Walther-von-Dyck-Straße at (339.8, -386.9) | vehicle lock |
| south-west | (359.0, -272.0) | road gate |
| south | (516.4, -199.1) | road gate |
| north-east | (553.4, -382.3), driveway 997366922 / 32462293 | road gate |

All are closed for the player.

## How it looks (reading of photos)

- Outer fence: posts and panels of flat vertical bars, dark grey-green, about 2.2 m to the top rail; Y-shaped outriggers at
  every post with three or four strands of barbed wire each side, total about 2.8-3 m. Bars about 0.2 m apart (unsure).
- Round FRM II an inner double fence with a zig-zag top; not measured.
- Along the south (z -280 to -272) the fence passes 4-6 m from the Atom-Ei's canopy ring: this is where the public sees the egg.

## Modelling plan

- Collision: a thin solid wall 3 m high along both ways (and the spur), so `check:walk` keeps the player out; gates closed.
- Look: 874 m of bars as geometry would be far too many triangles. Draw the fence as panels with a bars pattern that needs
  transparency (a new alpha-tested `bars` surface: posts every 2.5 m as `beam`, the bar field as two faces per panel), plus
  outriggers as `beam`s and barbed wire as a few thin lines. About 350 panels × (2 + 12 for the post and outrigger) ≈ 5,000
  triangles. The kit has no transparent surface yet: this is the main new piece of work, and it is wanted for other campus
  fences too.
- Leave out: the inner double fence (inside, hard to see), cameras and lights on posts.

## Left out or unsure

- The exact bar spacing and colour (one photo).
- Whether every gate is a sliding gate or a barrier.
- The south part of way 200723590 (x 473-640, z -210 to -199) runs through trees; checked in the aerial photo only in parts.
