# Mechanical engineering (MW) and its forecourt

Model: `tools/models/mw.mjs`, `tools/models/forecourt.mjs`, ground `tools/sites/forecourt.mjs`. First version in batch 5a.

Built 1994-97 by Henn (Munich): institutes as tapering blocks on both sides of a roofed "faculty street" 220 m long,
two long workshops outside them, a round lecture-hall building at the entrance on Boltzmannstraße.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022, tiles 697/698_5348/5349 (Bayerische Vermessungsverwaltung) | all outlines and heights | CC BY 4.0 |
| DOP20 aerial photo 2025, 20 cm (same) | paving, kerbs, roofs, trees | CC BY 4.0 |
| Commons: "Garching, Eberhard-von-Kuenheim-Bau, 2.jpeg" | front: window rows, lettering, truss, struts | see the file page |
| Commons: "Technische Universität München TUM Fakultät … IMG 1589.jpg", "Maschinenwesen.jpg", "Fakultät für Maschinenwesen … aussen.jpg" | louvred wing, shell | see the file pages |
| Commons: "Diagonale pour un lieu (Daniel Buren) Garching.jpg" | striped frames | see the file page |
| Commons aerials: "TUM Garching.JPG", "110716031-TUM.JPG", "Campus Garching.jpg" | roofs | see the file pages |
| Two photos by the owner: the forecourt through a frame, and an aerial from the south-east | target look | the owner's |
| OpenStreetMap | entrances, lamps, artwork positions | ODbL |

Photos are reference only; none is in the repository.

**The same-angle check.** The first Commons photo was taken from x 233.57, y 6.8, z -296.15 (solved with
`tools/survey/pose.mjs`, rms 6.1 px): yaw 220 degrees, horizontal field of view 65 degrees, pitch 0 with the picture
shifted up by 192 of 800 px. In the app, about the same view: `sim.go([233.57, -296.15], { h: 1.6, yaw: 220, pitch: 8 })`.

## Measurements

World metres: x east, z south, y above 470 m. Angles are compass degrees around the part's centre.

**Drum.** Centre (200.0, -250.6), radius 19.7, smooth white render with thin joints; foot 5.95 at the forecourt, parapet
22.0-22.15, roof ring 21.3. Set-back roof storey of dark standing-seam sheet, radius about 16.2, under a disc of about
24 facets: centre (199, -251.8), radius 16.8, plane y = 26.1 - 0.063 (x - 199) - 0.063 (z + 251.8), solar panels on it.

- Double-height glazing from 358 to 55.4 degrees, head 13.05, set back about 1.6 m; white round columns at 50.2, 32.8,
  15.1 and 358 degrees.
- Window pairs above, y 13.86-16.81, dark grey frames: 55.4-51.5 and 49.3-45.4; 37.6-33.7 and 31.6-27.6; 19.8-15.8 and
  13.6-9.8 degrees.
- Lettering, dark grey, y 20.0-20.6, from 55.4 to 5.9 degrees: "TECHNISCHE UNIVERSITÄT MÜNCHEN · FAKULTÄT FÜR
  MASCHINENWESEN · EBERHARD-VON-KUENHEIM-BAU". "FAKULTÄT FÜR MASCHINENWESEN" is set bolder (strokes 10 cm instead of 6 cm),
  as in the photo; its span there, about 56 to 39 degrees, matches the model's 55.4 to 37.4.

**Outer shell.** Grey metal panels leaning outwards by about 0.7 m. Centre (200.2, -250.9), radius 24.9 at the foot and 25.6
at the top, from 60 degrees (tip (221.8, -263.8)) clockwise to 199 degrees ((191.5, -227)). Foot 4.8-5.9, top 17.6, terrace
16.7 with square skylights. Joints at y 7.75, 10.2, 12.7, 14.8, 16.8, sheets about 2.2 m wide, small square windows. Its
north end stands out beyond a leaning wall of dark glass (60 to 53 degrees).

**Street roof.** x -38 to 212.9 (north edge) and 214.8 (south edge), z -279.6 to -265.3. Butterfly section: north edge
24.9, valley 23.95 at z -272.5, south edge 24.75. Light ribbed sheet on top, **dark grey ribbed sheet underneath**, white
trusses with the bottom chord at 21.4, open from x 204 eastwards. Struts: feet (208.4, -277.1) and (206.7, -278.6), top
(208.5, -278.6) at 21.4. White wall block at the corner to the louvred wing, y 17.7-22.

**Entrance.** Glass wall at x 202, z -271 to -279; doors 5.95-8.3; small dark sloping canopy 8.3-9.8.

**Louvred wing.** East curve (190.5, -341.5), (196.7, -333.3), (200.3, -321.7), (202.5, -310), (203.7, -298.3),
(203.3, -280); west side (183.3, -338), (181, -321.5), (178, -280). Roof 17.7, parapet 18.1. Ground floor set back up to y 9.5:
dark glazing, light panels, white columns 6 m apart, the first 2.1 m from the corner. Dark blue-grey blades above, dense
and in front of the facade. Skylights at x 186, z -321 to -294.

**Institutes** (roof 21.3, parapet 21.8, five storeys of 3.26 m, white panels, window bands, gravel roofs):

| | corners |
|---|---|
| N1 | (4.7, -364.7) (19.7, -362.5) (30, -280.3) (-6.7, -280.3) |
| N2 | (62.2, -356.3) (76.7, -354.7) (86.2, -280.3) (51.3, -280.3) |
| N3 | (118.7, -348.3) (133.7, -346.7) (142, -280) (109.7, -280) |
| S1 | (-31.1, -265.7) (-0.7, -265.7) (-9.3, -205.7) (-23.8, -207.2) |
| S2 | (25.1, -265.7) (57.3, -265.7) (48, -197.7) (32.7, -199.9) |
| S3 | (80.7, -265.7) (115.6, -265.7) (105.1, -189.2) (90, -190.8) |
| S4 | (137.3, -265.7) (173.3, -265.7) (161.6, -181) (147.1, -182.8) |
| slab | (173.7, -323.3) (181.7, -322.3) (175.8, -280) (168, -280) |

Blue glass roofs over the halls between them curve from y 21.5 up to 24 at the street. Links about 16.5 high. A second
drum at (-26.7, -289.7), radius 15.3, y 18.5; a half-round room at (98, -280), radius 9-12, y 16.

**Workshops** (roof 16.5, raised strip 19, low front about 9.5-10 with green roofs, skylight boxes every 14.2 m). North:
(-19.2, -406.3) (168.5, -379.7) (163.7, -344.2) (-23.7, -370.7). South: (-39.3, -207.7) (161.1, -179) (153.6, -123.2)
(88.4, -131.7) (90.9, -152.1) (-44.4, -171.2).

**Forecourt.** Plateau at 5.9-6.0 in front of the entrance (x 203-228, z -290 to -262), falling to 5.4 in the north and 5.2
at x 232; three curved steps of about 12 cm. Grey setts crossed by light slab bands about 14.4 m apart. Six flagpoles with
blue flags, x 240 to 237, z -346 to -324. Standing stone (236, -364), 8.0 high. Terracotta seats along the footway
(x 219 to 197, z -217 to -63).

**Daniel Buren, "Diagonale pour un lieu".** Square frames in north-south planes. From the laser points: 3.95 m wide and high,
bars about 43 cm high and 40 cm deep.

| | x | z | lower edge | upper edge |
|---|---|---|---|---|
| on the plateau, on two feet | 226.48 | -274.3 to -270.35 | 6.52 | 10.47 |
| by the U6, on the ground | 251.62 | -274.25 to -270.3 | 5.2 | 9.15 |

Upright red and white stripes, 8.7 cm wide, Buren's usual width: the Commons photo shows 43-44 stripes along a 3.95 m bar (counted
along the top bar, 2026-12-14), which gives about 9 cm per stripe; part of a stripe at each end is not counted. The earlier estimate of 12-15 cm was wrong.

## Left out or unsure

- The temporary lecture hall that has stood on the forecourt since about 2023 is left out on purpose: the forecourt is
  shown open, as designed.
- The back of the building still lacks a usable straight-on elevation. Its window bands are estimates.
- The artwork by Daniel Buren and the TUM name may need permission before a public release.

## Faculty Street, batch 28

[HENN's project archive](https://www.henn.com/en/project/tum-faculty-mechanical-engineering)
describes the 220 m street and seven institutes. Views 1, 5 and 7 (the atrium, suspended striped
frames and long view) show the white gallery fronts, exposed steel roof, overhead bridges,
dark railings and pale polished paving. The curved reading area appears in view 8.
The [glass apparatus](https://commons.wikimedia.org/wiki/File:Forschungs-Campus_Garching_-_der_Versuch_in_der_Fakult%C3%A4t_f%C3%BCr_Maschinenwesen.jpg)
informs the small display. No reference pixels are included.

One 1.90 m bay on the court is open. The entire surveyed roof footprint includes the approach and
west return, so its through distance differs from HENN's programme length. A shallow apron meets the
floor at 6.01. The terrain grid, interpolated through the roof, is capped under the slab. The ground
floor and study tables are reachable. The gallery, overhead bridge positions, desk arrangement,
striped-frame spacing and apparatus location are visual estimates. The dark line in the floor is a guide.

## Windfang West

The [Magistrale](https://www.openstreetmap.org/way/407881869) carries permissive foot traffic to the
[west entrance](https://www.openstreetmap.org/node/244232281), where a [paved footway](https://www.openstreetmap.org/way/999581091)
continues west. The coarse entrance point falls inside the neighbouring room on the detailed indoor map.
The model follows the [vestibule outline](https://www.openstreetmap.org/way/1430503415)
and the [outer](https://www.openstreetmap.org/node/13149097535) and [inner](https://www.openstreetmap.org/node/13149097533)
door positions. The TUM [room directory](https://nav.tum.de/api/locations/5508.EG.899A) names the vestibule
Windfang West Cafeteria. Its coordinates also come from OSM.

The 3.05 m high room is recessed beneath the overhang. Its paired openings turn the walk slightly south.
Opening widths, threshold, cladding, lighting and hardware are visual estimates. The mapped west entrance
has limited wheelchair access. Real opening times and accessibility may differ. The institute doors and
upper galleries remain closed. The [directory of 5509](https://nav.tum.de/api/locations/5509) and HENN's
historical images do not verify a continuous public upstairs route.

Run `node tools/check/avenue.mjs` to walk from the forecourt through both western doors to the footway
and back with the furnishings solid. See [public routes](public-routes.md) for the other checks.

## The east foyer and gallery details, batch 39

The opening through the court wall is centred at (202, -275.55). Its floor guide now bends
from (185, -275.55) to (175, -272.45) to meet the street line. The first 15 m of the south
wall are a return in front of the drum at z -270.71. The regular south gallery stops at x 187.
The door approach at (189.75, -273.05) is free of columns, tables and casework.

**What the photographs establish**

| Reference | Detail carried across |
|---|---|
| HENN [0112_n1068](https://www.henn.com/sites/default/files/styles/content__zoomed/public/oamedia/node/14/0112_n1068_website.jpg?itok=OYReV6g2) | The line of light wooden seats, white atrium corners, overhead crossings and dark longitudinal floor stripe |
| HENN [0112_n1066](https://www.henn.com/sites/default/files/styles/content__zoomed/public/oamedia/node/14/0112_n1066_website.jpg?itok=AzohVCPC) | Thin horizontal railings and dark uprights on the bridge edges, white reveals, people on the gallery |
| HENN [0112_n1062](https://www.henn.com/sites/default/files/styles/content__zoomed/public/oamedia/node/14/0112_n1062_website.jpg?itok=MPgUy9RB) | Stacked open flights, rounded projecting steel landings, blue-grey lower wall and white panel joints, continuous bands of high windows |
| HENN [0112_n1063](https://www.henn.com/sites/default/files/styles/content__zoomed/public/oamedia/node/14/0112_n1063_website.jpg?itok=h_W4IUrj) | Reading room furniture. Pale shelf with round spacers, silver task lamp, blue chair shell and bent sled base. The street tables deliberately borrow this design |
| Commons [wide view](https://commons.wikimedia.org/wiki/File:Forschungs-Campus_Garching_-_der_Versuch_in_der_Fakult%C3%A4t_f%C3%BCr_Maschinenwesen.jpg) and [detail](https://commons.wikimedia.org/wiki/File:Forschungs-Campus_Garching_-_der_Versuch_in_der_Fakult%C3%A4t_f%C3%BCr_Maschinenwesen_-_(1).jpg) | Three visible illuminated vessels at different heights, dark flange pairs, graduations, silver frame and the INFORMATION / START panel. The display is static scenery, with no simulated readouts |

The photos establish appearances only. Exact dimensions, occupancy, lighting, notice designs and positions
of the seats, desks and experiment remain interpretations. The small labels and graphics are drawn at run time.

**Positions and limits**

The TUM directory records [Magistrale](https://nav.tum.de/api/locations/5509.EG.901) and
[Galerie](https://nav.tum.de/api/locations/5509.01.901) as distinct spaces. The three east-going runs
use OpenStreetMap x extents from [1474166511](https://www.openstreetmap.org/way/1474166511),
[1474165150](https://www.openstreetmap.org/way/1474165150) and
[1474137871](https://www.openstreetmap.org/way/1474137871), rounded to about 130.93–133.80,
75.24–78.12 and 19.14–22.01 m. The existing pack has a continuous north gallery with no stair wells.
The visible flights therefore shift about 3–4 m into the hall to meet its front edge, with rounded
half-landings and 11 treads per flight inferred from the photograph. The three full landings
line up with the tops of the baked slabs at 10.24, 14.21 and 18.18. A low strap at each foot marks
the simulated access limit. Only the ground floor can be explored here.

The entrance label for the [Fachschaft Maschinenbau](https://www.openstreetmap.org/way/1459277987)
uses the mapped name and 0101 reference. Its x position is within the recorded 166.34–173.76 frontage
and its depth follows the existing south wall. Map data © OpenStreetMap contributors, ODbL.

**Reproducible checks**

Run `node tools/check/mwStreet.mjs` to test the entrance, drum approach, display and student council
round trip with collision at 30, 60 and 120 Hz. The check also counts fitted stair parts, verifies
clearances and exercises distant-bay culling. Suggested standing views with `sim.go([x, y, z], {yaw, pitch})`
in metres and degrees follow.

| View | x | y | z | yaw | pitch |
|---|---:|---:|---:|---:|---:|
| Into the street from the court doors | 198.7 | 7.7 | -274 | 260 | 11 |
| Illuminated case | 194.8 | 7.4 | -274.15 | 183 | -6 |
| First bridge and Fachschaft | 174.25 | 7.7 | -270 | 244 | 11 |
| Rounded landings and green frame | 143.2 | 7.8 | -271.2 | 292 | 20 |

### In-game view

![Open stairs and projecting landings seen from the ground floor](../shots/b39-01-faculty-street.jpg)

The blue lift sign beside the display leads to [MW 2001](mw2001.md). Its position is a game shortcut.
