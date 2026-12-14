Status: researched in batch 5b for a later wave; not modelled yet.

# Leibniz Supercomputing Centre (LRZ)

Leibniz-Rechenzentrum der Bayerischen Akademie der Wissenschaften, Boltzmannstraße 1, at the south-west entrance of the
campus on Anna-Boyksen-Straße (formerly Ludwig-Prandtl-Straße). Herzog + Partner (Thomas Herzog, Hanns Jörg Schrade), first
phase opened 2006, second phase built October 2009 to August 2011 by the same office. Separate volumes for separate uses,
all turned about 8 degrees clockwise from the grid, parallel to the street:

| Part | What | LoD2 | Built |
|---|---|---|---|
| Twin cube | the computer building, two cubes side by side under one stainless-steel mesh skin | `62016` (east cube), `14766678` (west cube) | 2006, 2011 |
| Bridge | glazed steel truss on the fourth storey, cube to institute | `41731355` | 2006 |
| Institute 1 | long four-storey office wing along the street | `108899874` (most of it) | 2006 |
| Lecture block | lecture and seminar wing at the east end, entrance hall between it and institute 1 | `5284426`, plus the east end of `108899874` | 2006 |
| Institute 2 | three storeys with a green roof, north of institute 1, a courtyard between them | `14766516` (west part) | 2011 |
| Visualisation centre (V2C) | a closed block of relief concrete at the east end of institute 2 | `14766516` (east part) | 2011 |
| Link head | the low top of the sunken passage from institute 1 to institute 2 | `14766514` | 2011 |

Not in LoD2: a glass-roofed bicycle shelter south of the west end of institute 1. Nearby but not part of the LRZ: the MI
building (north), Anna-Boyksen-Straße (south), a grid of planted trees east of the forecourt (OSM: land art).

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022, tiles 697/698_5349 (Bayerische Vermessungsverwaltung) | all outlines and heights | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | roofs, paving, lawns, the "LRZ" lettering in the lawn | CC BY 4.0 |
| T. Herzog, "Der Neubau in Garching", Akademie Aktuell 02/2006, pp. 16-19 (badw.de PDF) | facts on phase 1, ground plan, south and north elevations, east view | reference only |
| T. Herzog, "Blickfang am Eingang zum Forschungscampus", Akademie Aktuell 02/2012, pp. 20-23 (badw.de PDF) | facts on phase 2, plan, photos of the twin cube, institute 2, V2C | reference only |
| Haver & Boecker reference page "Leibniz Rechenzentrum" (architectural wire mesh) | eight photos of the single cube (2006-2009): mesh, squares, digits, bridge, plinth | reference only |
| LRZ news "LRZ expansion" (lrz.de, 28 October 2025) | planned northern extension, substation | reference only |
| Commons: "LRZ-Tag-Christoph-Rehbach.jpeg", "LRZ-Nacht-Christoph-Rehbach.jpeg" (already in the scratch folder `photos/5b/mathematics-and-informatics-mi/`) | east view and entrance, 2006 | Attribution (see the file pages) |
| OpenStreetMap | building parts and names, entrances, steps, tunnel, bike shelter | ODbL |

Photos are reference only; none is in the repository.

## Facts (from the sources)

- Twin cube: each cube is 27.5 m high with an edge of 35 m (Herzog 2006; Haver & Boecker). The west facade of the first cube
  was built as a removable steel frame so that the second cube could be added; the two were joined in 2011 with the artist
  Rainer Wittenborn, the joint being lined with slightly inclined mirrors. No public access. Outer layer: a "chain mail" of
  stainless-steel mesh, part of the electromagnetic shielding, semi-transparent depending on the light; behind it large
  squares in several greys, and red "binary" digits ("1" and "0") in the top corner squares of each face.
- Institute 1: four storeys, parallel to the street, closing the campus to the south. Service rooms face south behind a
  partly transparent outer sunshade facade; offices face north to the green. Ground floor largely glazed, so the lawn behind
  shows through from the street. Inside timber and bamboo. Pivoting windows developed for the LRZ ("Schwingfenster").
- Lecture block: entered from a forecourt in the east through a multi-storey entrance hall.
- Phase 2: the computer volume doubled, the institute rooms grew by about 40 % (institute 2, which forms a quiet courtyard
  with institute 1; same pivoting windows; fine timber louvres between the double panes on its south side), and the V2C was
  added: a heavy closed block whose precast concrete skin repeats the cube's mesh as a rigid relief. A sunken walkway by the
  artist Albert Hien links phase 1 and 2 underground (red light inside). Cost 49.2 M euro.
- Planned (LRZ, 2025): a five-storey northern extension of the computer building for power and cooling, completion by 2032,
  and a new substation near the Staatsbibliothek's storage library (groundbreaking October 2025). The existing computer
  building is being renovated for the "Blue Lion" system (from 2027). Neither change is in the 2022 laser or the 2025 photo.

## Measurements

World metres: x east, z south, y above 470 m. Each volume is measured in its own frame: `u` along the street at the given
angle (clockwise from east), `v` at right angles towards the south. `rect.mjs`, `prof.mjs` and `corners.mjs` in the
research scratch folder did the conversion; the corners below are world coordinates.

**Twin cube** (frame centre (-108.5, 163.5), 7.97 degrees). Outer corners: NW (-139.6, 140.6), NE (-72.3, 150.0),
SE (-77.4, 186.4), SW (-144.7, 177.0); 67.9 x 36.8 m. The LoD2 footprints agree within 0.3 m.

- Ground 5.5 all round (5.6-6.2 on the south side; a shallow swale at 4.2 north of it).
- Roof rim (top of the facade zone) y 33.0, i.e. 27.5 m above the ground, about 4.6-5 m wide all round, flat.
- Inside the rim the plant deck lies lower, at y 30.6, with a walkway grating at 31.9: inner rectangle (-135.7, 145.8)
  (-77.5, 153.9) (-81.3, 181.2) (-139.5, 173.1). On the deck: in the west half seven large dry coolers (about 6 x 5 m, top
  36.0) in a north row of four and a south row of three, two smaller square units; in the east half fan housings and
  stacks (34.2, up to 37.5); thin posts to 37.5-37.8 along the edges (lightning rods and the white steel frame, see below).
- The joint between the cubes: a raised strip at y 33.4-33.5, 3.5 m wide, centred 0.25 m west of the frame centre: north
  end (-107.9, 145.0) to (-104.5, 145.5), south end (-113.0, 181.4) to (-109.6, 181.9). So both cubes are about 32-33 m
  wide plus the joint. The LoD2 split line is 2 m further west; it does not matter for the model.
- Facade build-up (points from the side, `pts-cube-north.png`): the mesh layer at the outer line, a second layer 0.8 m
  behind it, and between them an open gap whose points reach y 0, so the facade runs down into an area well about 5 m deep.
  Along the south face of the west cube the laser also reaches the ground through the rim: the outer zone is partly open
  or grated.
- Photos (Haver & Boecker, Herzog 2012): the squares are about one tenth of the face wide (about 3.4 m) and one eighth high,
  in three or four greys behind the vertical mesh strands; a red "1" on one top corner square and a red "0" on the other,
  each about one square wide and two high, seen through the mesh (salmon red). A light precast-concrete wall about 2 m high
  borders the base on the north and west (the area well), with small square openings. Since 2011 a white tubular steel
  frame with posts runs round the top edge (a facade access rail, reading of the photos). On the east face, at the bridge, a
  deep square portal frame in the mesh.

**Bridge** (`41731355`): from the cube's east face (x -77) to the west end of institute 1 (x -63.3), 2.6 m wide (frame v
-4.4 to -1.8 of institute 1). Roof 19.55, underside of the truss 16.4: a steel truss 3.1 m deep with V diagonals, glazed
sides, light grey frame. Under it a covered path (OSM) and something at 6.5-8.2 by the cube (a canopy over a service door,
unsure).

**Institute 1** (frame centre (-6.5, 193.6), 8.2 degrees). Wall corners: (-62.6, 179.6) (45.1, 195.1) (44.0, 202.2)
(50.2, 203.1) (49.5, 207.8) (-52.4, 193.1) (-51.7, 188.4) (-63.6, 186.7). The north half is 7.2 m deep and runs 12 m further
west than the south half (to the bridge); at the east end the south half runs 6.2 m further east than the north half.
Depth 12 m wall to wall; the sunshade facade stands 1.0-1.1 m in front of the south wall, line (-52.6, 194.2) to
(49.4, 208.9).

- Roof 19.8-19.9, parapet 20.2-20.3; a few plant boxes on the roof up to about 21. Pavement on the south 5.6-5.8.
- South facade (section at x 0): horizontal sunshade bands at y 8.75, 11.95, 15.15 and 18.35, i.e. 3.2 m apart, projecting
  1 m. The 2012 photo shows them as grey perforated louvres with thin orange-red edges, in four bands from the ground floor
  to the roof; the 2006 east view shows white fins at their ends. Emergency doors on the south side at (-6.7, 200.0) and
  (-45.7, 194.5), each with four steps (OSM).
- North facade: a light well along the whole north side, floor 2.55, about 2 m wide (z 186.6 to 188.5 at x 0), edged by a
  clipped hedge about 1.5 m high (top 5.55); the lower floor opens onto it, set back about 2 m under the upper storeys. The
  upper north facade (2012 photo) is a grid of large windows with pivoting sashes and orange-brown panels in bands.
- East end: the south half ends in a red rendered slab (the "red wall" of the photos), about 6.6 m wide, full height; the
  north half ends 6.2 m further west in the entrance hall (below).

**Lecture block** (frame centre (56, 188), 8.2 degrees):

- North part (lecture halls): (40.5, 177.4) (69.8, 181.6) (68.5, 190.6) (39.2, 186.4); roof 17.3, parapet 17.5; ground 4.5-4.9
  on the north and east. East face red render with one vertical joint (2006 photo), north face with two shaft boxes (plan).
  Dark rectangles on the roof (photovoltaic or skylights).
- South bar (foyer and seminar rooms): (37.3, 188.2) (75.4, 193.7) (74.8, 197.8) (36.7, 192.3), thickened to the north between
  (41.5, 186.7) and (66.2, 190.3); roof 21.1, parapet 21.6. Its east end, 4.1 m deep, is a full-height glass stair tower with
  a louvre band near the top; the south face is silver standing-seam sheet with a band of dark horizontal louvres in the
  lower half (2006 photos).
- Entrance hall: in front of the east end of the north half of institute 1, between it and the bar; a translucent glass
  facade of four storeys with a glazed stair beside it (night photo), doors under a glass canopy at y 10.0 covering about
  (44.5-49.5, 195.5-200.5). Main entrance (OSM) (48.2, 201.0).
- Forecourt: paving at 6.0-6.4, about (50-80, 193-210), reached by three steps from the south (52.5, 201.7) and from the east
  (71.3, 204.8) and a ramp (65.0, 199.2). Along the bar's south face a sunken strip at 4.1, 1-1.5 m wide, behind a concrete
  wall with built-in light benches (top 7.4).
- External metal stair on the west side of the bar (OSM, 11 steps) near (36.2, 189.2).

**Institute 2 and V2C** (frame centre (-1, 165), 8.2 degrees). Outline: (-24.6, 153.5) (31.6, 161.6) (29.5, 176.3) (16.9, 174.5)
(18.0, 167.1) (11.5, 166.2) (10.7, 171.6) (-32.4, 165.4) (-31.3, 158.1) (-25.4, 159.0); the north-west corner is cut back 6 x
5.5 m, a notch between institute 2 and the V2C opens to the south. Agrees with the LoD2 footprint within about 0.5 m.

- Institute 2: green roof 15.5-15.7 (sedum on the aerial photo), ground 4.6-4.8 on the north. Three storeys (OSM). A sunken
  strip at 1.8 along its south side, 2 m wide at x -20 and 7 m wide at x 15 (a lower courtyard).
- V2C: (18.0, 159.6) (31.6, 161.6) (29.5, 176.3) (15.8, 174.3); roof 16.4 inside a rim at 17.0-17.1; light grey precast
  concrete panels with a relief of small slanted dents (2012 photo), about 1.5 m wide joints.
- Link head (`14766514`): (22.8, 190.0) (23.6, 184.4) (28.5, 185.1) (27.7, 190.8), roof 6.4, about 2.2 m above the lawn; the
  underground corridor (OSM, level -1) leaves it north-westwards.

**Courtyard and grounds**

- The lawn between institute 1 and institute 2 lies at 4.2-4.4, about 1 m below the streets.
- North-west of institute 2, a sunken lawn at 4.2 (about x -60 to -38, z 148 to 168) with the letters "LRZ" planted in it,
  about 15 m tall and 21 m long together, clearly visible from the air.
- Bicycle shelter (not in LoD2): glass roof at 8.3, about 20 x 3 m, from (-67, 195.8) to (-47.5, 198.6) and 3 m south.
- Service road "Via Apostolescu" round the west and north sides of the cube (asphalt and paving); paths at 5.6-5.8 along
  the south side of institute 1, tree row along the street.

## Photo inventory

There is no Panoramax coverage within 150 m of the LRZ (searched 2026-12-14). Usable views:

| Photo | Where from | Shows |
|---|---|---|
| "LRZ-Tag-Christoph-Rehbach.jpeg" (2006, 1920 px) | solved with `tools/survey/pose.mjs` from six corners, rms 13 px: x 142.4, y 13.0 (about 7.5 m above the ground), z 226.6, yaw 292.6, horizontal field of view 27 degrees, pitch about -1 | the east end: red slab, entrance hall, bar with glass stair tower, red lecture-hall face, cube behind, an MI finger on the right |
| "LRZ-Nacht-Christoph-Rehbach.jpeg" (2006) | from the steps east of the forecourt, about (80, 203), looking west, eye height | red slab, translucent entrance hall, canopy, ramp, light benches, the bar's louvres |
| Herzog 2012, p. 21 (bottom) | from the south-west on Anna-Boyksen-Straße | the twin cube with digits and the white roof frame, the south facade of institute 1 |
| Haver & Boecker photos 1-7 | around the single cube, 2006-2009 | mesh, squares, digits, plinth wall, bridge, the stone sculpture |

Commons titles to fetch later (from `photos.md`): "LRZ Twin Cube - HDR.jpg" and "LRZ Twin Cube bei Vollmond.jpg" (2012),
"Leibniz-Rechenzentrum Westseite Herbst 2012.jpg" (the west side), "Leibniz Rechenzentrum 1.jpg" (2006), "GAR Leibniz
Würfel.jpg", "GAR Leibniz MI.jpg", "GAR Leibniz Stele.jpg", "Forschungs-Campus Garching LRZ (4043573023).jpg" (2009),
"HLRBII building.JPG", "2013-12-03 TUM Campus Garching bei Nacht 1781.jpg" and "... 1767.jpg", "Steinerner Baum (Karl
Knappe) Garching 1.jpg" to "3.jpg" (probably the stacked stone sculpture next to the cube; not checked), "Aerial view of TUM Forschungszentrum
(170818022-cc).tiff".

## Modelling plan

One model `lrz` replacing `62016`, `14766678`, `41731355`, `108899874`, `5284426`, `14766516`, `14766514`. Build every part
in its rotated frame (a helper that maps (u, v) to world, as above), walls from `FOOT`.

- **Twin cube**: `block` 67.9 x 36.8 to y 33.0 with a new surface `lrzMesh` (silver grey, metal, `rib` pattern of about 4 cm
  strands) for the outer faces. The squares: thin offset quads (2 cm proud) in three greys (`lrzMesh`, `lrzMeshDark`,
  `lrzMeshLight`, same rib) on a 3.4 x 3.4 m grid; the digits as salmon-red quads (`lrzDigit`) in the top corner squares of
  every face of each cube. Joint: a recessed 3.5 m strip of dark mirror glass (`glassDark` with large panes) with a thin red
  line, slightly higher at the top (33.5). Roof: rim slab at 33.0, deck at 30.6 (`bitumen` or `plate`), coolers as `box`es
  (`whiteSteel` sides, `louvre` tops), stacks as `tube`s, posts and the white top frame as `beam`s in `m.thin`. Base: a
  concrete wall (`concrete`) 2 m high on the north and west, the area well not modelled (closed by the ground). About 2,500
  triangles.
- **Bridge**: a glazed box (`glassWhite`) 13.7 m long between y 16.4 and 19.55 with truss diagonals as `beam`s in `m.thin`,
  portal frame on the cube. About 300 triangles.
- **Institute 1**: walls 4 storeys of 3.2 m to 19.85 with parapet 20.25. South: a glazed wall (`ribbon` with the 3.2 m storey)
  set back, the four louvre bands as `slab`/`box` strips 1 m deep with an `orange` edge line, the red east slab (`orange`
  or a new `lrzRed` render, the photos read about #c8452c). North: `glassDark` with 3.2 m storeys and orange-brown parapet
  panels (new `lrzOrangePanel`), the light well as a sunken strip (wall down to 2.55, `concrete` edge) with a hedge line.
  About 2,000 triangles.
- **Lecture block**: north part `block` to 17.5 with red render on the east and silver panels elsewhere (`greyPanel` or
  `ribLight`), bar `block` to 21.6 in `ribLight` with a `louvre` band, glass stair tower (`glassBlue` or `glassTall`) at the
  east end, entrance hall translucent (`glassWhite` with a pale `color`, or a new `lrzTranslucent`), glass canopy in
  `m.thin` with a solid underside. Forecourt steps and ramp as geometry, ground `plate`. About 1,500 triangles.
- **Institute 2 and V2C**: institute 2 three storeys to 15.7 with `sedum` roof, south facade `ribbon` with timber-brown
  panes (new `lrzTimber`, there is no timber texture yet), north `glassDark`; V2C `block` to 17.1 in a new `lrzRelief`
  (light concrete with a fine `panel` grid of 1.5 m, the relief itself as colour only); the link head a small `block`.
  About 1,200 triangles.
- **Ground** (`m.ground`): forecourt `plate`, paths `slabs`, the service road `asphalt`, the bike shelter's floor `plate`.
  The sunken courtyard and the "LRZ" letters need terrain shaping that the kit does not do: leave the lawn to the terrain
  and mention it to the lead (the DGM1 terrain already has the 1 m dip).

Total about 8,000 triangles. Hard: the mesh skin (it must read as a semi-transparent veil with squares behind, not as grey
panels: test both from 300 m and from the path along the north side), the stepped east end, and the light wells.

New surfaces: `lrzMesh`, `lrzMeshDark`, `lrzMeshLight`, `lrzDigit`, `lrzRed`, `lrzOrangePanel`, `lrzTimber`, `lrzRelief`,
maybe `lrzTranslucent`. No new texture is strictly needed; a timber texture would help institute 2.

## Left out or unsure

- The exact pattern of the squares and which corner carries "1" or "0" on each face of the twin cube after 2011: the photos
  show the single cube (2006-2009) and one south-west view of the twin; fetch "LRZ Twin Cube - HDR.jpg" and "Leibniz-
  Rechenzentrum Westseite Herbst 2012.jpg" before modelling.
- The current state of the cube's facade during the renovation for "Blue Lion" (from 2025) is unknown.
- The north facades of institute 2 and the lecture block, and the west face of the lecture block, have no photo.
- Heights of the lower floors on the north side (light well 2.55) come from the laser; the floor levels inside are not known.
- The sunken walkway by Albert Hien is underground and left out except for its head.
- Planned: the northern extension of the computer building (by 2032) and the substation near the storage library are not
  built in the data and are left out.
