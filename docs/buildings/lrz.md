Status: modelled by hand in batch 5c (`tools/models/lrz.mjs`, 8,252 triangles); researched in batch 5b.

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

## Model (batch 5c)

One model `lrz` in place of `62016`, `14766678`, `41731355`, `108899874`, `5284426`, `14766516`, `14766514`, every part in
its own frame as measured above (cube 7.97 degrees, the rest 8.2), walls from 0.8 (about 4.7 m below the ground).

- **Twin cube**: each face a grid of squares, 10 columns on the east and west faces and 9 on each side of the joint on the
  north and south, 8 rows from the ground to 32.65, then a white fascia to 33.0. Every square is its own quad in one of
  three greys (`lrzMesh`, `lrzMeshDark`, `lrzMeshLight`) whose coordinates start at 0, so the shader's ribs (the mesh
  strands, 0.24 m) begin anew at every square; light aluminium bars at the row joints (the photos show the horizontal joints
  much more than the vertical ones). The two top squares at both ends of every face of each cube are salmon (`lrzDigit`)
  with a light "1" on the left and "0" on the right, seen from outside (all photos agree). **The mesh is see-through in
  reality; here it is an opaque face**: the kit has no cut-out surface, so the veil and the squares behind it are one
  layer, which reads right from about 20 m on and too solid closer. The joint: a 3.5 m recess 0.8 m deep lined with mirror
  glass and a thin red line, capped at 33.45. The east face's deep white portal at the bridge. Roof: rim at 33.0, plant deck
  at 30.6 inside a grey inner wall, grating at 31.9, seven dry coolers (to 35.8) and the fan and stack units of the aerial
  photo, the white tubular rail frame (36.0, posts to 37.8) and lightning rods to 37.7 in `m.thin`.
- **Bridge**: glazed box 16.4-19.55 with V trusses, all `m.thin` (above head height).
- **Institute 1**: north half and south half as one outline, roof 19.85 behind a parapet to 20.25. North: concrete to 5.6,
  then four storey bands of windows in grey frames, 2.6 m bays, about a third of the lower three storeys behind orange-brown
  blinds (`lrzTimber`). South: glazed wall behind the sunshade: grating shelves at 8.75, 11.95, 15.15 and 18.35 (laser),
  each carrying a band of grey perforated louvres (`lrzLouvre`) 2 m high, the top one to the parapet, with a thin dark-red
  edge at the foot, white posts at both ends (photos 2006, 2012). East: the entrance hall's translucent glass
  (`lrzTranslucent`) over glass doors, clear glass at its south end, the red block's rendered east face (`lrzRed`) on a light
  plinth and its glazed north side (`lrzGlass`). The dark steel canopy over the doors at 9.7-10.0 on two rods (night photo;
  the dossier's "glass canopy" was wrong). The light well is not cut (the terrain has no rotated holes): its concrete edge
  and the clipped hedge (`lrzHedge`, top 5.55) stand on the terrain.
- **Lecture block**: halls to 17.5 (red east face with its joint, silver elsewhere, white coping, photovoltaic on the roof),
  the bar to 21.6 thickened to the north, the stair tower at its east end glazed to the north and east in teal with white
  frames and a louvre band 20.1-21.6 at the top, silver to the south like the bar (Tag photo). In front of the bar's south
  face the louvre screen (6.0-17.25, laser top 17.2) and a cover at 16.4 over the narrow well between bar and institute 1.
  Two concrete walls (top 7.4) along the sunken strip, timber benches lit from below on the first one (night photo).
- **Institute 2**: three storeys to 16.0 with a green roof at 15.6, windows all round; on the south grating shelves at
  the floors, timber louvres in the lower half of each storey's glass, slim white columns (photo 2012).
- **V2C**: closed block to 17.05 in light precast relief (`lrzRelief`, panels 3.4 x 4.0 m), roof 16.4 inside the rim.
- **Link head**: concrete box to 6.4 with a glass door to the north, across the hedge line (laser: the hedge stops there).
- **Bicycle shelter**: glass roof at 8.3 on posts, `m.thin`.
- **Ground**: paving on the forecourt, round the red block's north side and between the two walls (aerial photo).

Measured again in 5c (laser): the hedge runs along the light well from u -62.5 to 43 (institute 1 frame, v -9.05 to -7.95)
and turns along the well's west end; it stops at u 28.3-33.6 for the link head. The canopy is at 9.9-10.0 over u 51.25 to
55.6, v -5.25 to -0.45. In the lecture block frame: the sunken strip lies at 4.1 between v 7.6 and 8.6; the walls stand at v
8.8-9.1 (u -9.75 to 19.6) and v 10.85-11.15 (u -4.5 to 20.4); the forecourt falls from 6.4 at the entrance to 5.4 at u 20.

## Same-angle checks (batch 5c)

Rendered with `tools/check/views.mjs` (trees hidden where the photo predates them).

| Photo | Camera | What still differs |
|---|---|---|
| "LRZ-Tag-Christoph-Rehbach.jpeg" (2006, east end) | `go` [142.4, 226.6], h 7.5, yaw 292.6, pitch -1, vertical fov 19.6, 1920 x 1382 | every volume, edge and colour block sits where the photo has it; the photo's stair tower glass is deeper teal and its louvre screen lighter and finer; the forecourt's steps and ramp are left to the terrain |
| Herzog 2012, p. 21 (twin cube and institute 1 from the south-east) | solved from four corners, rms 5.7 px (the crop's centre is unknown): `go` [124.7, 7.2, 280.4], yaw 297.1, pitch 2.9, fov 10.0 | heights match (cube top 155 px above institute 1 in both); the render shows the cube's south face a little wider, so the pose is a few degrees off; the real mesh is more even in tone and the sunshade's red edges thinner and darker |
| Haver & Boecker / Herzog 2006 (single cube, east face, from the courtyard) | compared with `go` [-95, 112], h 8, yaw 200 (north face, same build-up) | the strands, row joints and salmon squares read alike; the real veil lets the squares show through more softly |
| Herzog 2012 (institute 1, north face from the courtyard) | `go` [-9.2, 177.1], h 1.6, yaw 245, pitch 12, fov 62 | grid, blinds and hedge read alike; the real blinds are lighter and translucent, the window grid finer (two panes a bay with transoms) |
| DOP20 2025 (from above) | `go` [-30, 180], h 200, pitch -90, fov 33.4 | outlines and roof plant agree; the bicycle shelter's glass roof reads blue like solar panels from above |

## Left out or unsure

- The exact pattern of the squares (which grey where) is not known; the model draws them at random. "1" on the left and
  "0" on the right of every face fits all photos, but the west faces and the north face of the west cube have no photo.
- The mesh is opaque in the model (see above); a cut-out surface would let the squares show through it.
- The light wells (north of institute 1, south of the bar, south of institute 2) and the area well round the cube are not
  cut into the ground; the forecourt's steps and ramp are left to the terrain.
- The current state of the cube's facade during the renovation for "Blue Lion" (from 2025) is unknown.
- The north facades of institute 2 and the lecture block, and the west face of the lecture block, have no photo.
- Heights of the lower floors on the north side (light well 2.55) come from the laser; the floor levels inside are not known.
- The sunken walkway by Albert Hien is underground and left out except for its head.
- Planned: the northern extension of the computer building (by 2032) and the substation near the storage library are not
  built in the data and are left out.
