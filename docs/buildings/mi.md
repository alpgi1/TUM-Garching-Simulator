# Mathematics and Informatics (MI)

Model: `tools/models/mi.mjs`, two parts: `mi` (wings, library, lecture hall 1, porches, square) and `mi-hall` (the
glass of the Magistrale, kept apart so that the hall can be opened later). First version in batch 5b, exterior only.

Built 2000-2002 by BMBW Architekten BDA + Partner (Munich), opened 14 November 2002, Boltzmannstraße 3. A glazed hall
of three storeys, the "Magistrale", about 150 m long, runs west-east; five office fingers stand on each side of it, the
north ones on a bar along the hall, the south ones on a second bar at a slightly different angle, so the hall widens
towards the east. An elliptical lecture hall of polished steel (lecture hall 1, 528 seats) stands in front of the east
gable, the library closes the west end.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022, tiles 697/698_5348/5349 (Bayerische Vermessungsverwaltung) | all outlines and heights, the galleries inside the hall | CC BY 4.0 |
| DOP20 aerial photo 2025, 20 cm (same) | roofs, solar panels, the square, porches | CC BY 4.0 |
| Commons: "TUM-Mathe-Informatik 2016-08-15 1.jpg", "… 2.jpg" (drone, from the east) | facades, window rhythm, lettering, drum, square | see the file pages |
| Commons: "110716031-TUM.JPG" (aerial from the south, 2011) | south wing, courts, half-round glass rooms | see the file page |
| Commons: "GAR Leibniz MI.jpg" (from the south-west) | library: black south side, silver west side | see the file page |
| Commons: "TUM.-.Parabelrutsche1.jpg", "TUM.-.Parabelrutsche2.jpg" | the slides, galleries, roof inside | see the file pages |
| Commons: "Tum-2.png.jpg", "TU München - Institut für Informatik.jpg", "TUM-FMI.jpg" | square, red porch, setts | see the file pages |
| NavigaTUM (nav.tum.de) | building parts 5601-5614, the slide's position and formula | facts only |
| TUM CIT web page on the Parabelrutsche | artists, opening date, tubes | facts only |
| TUM physics exercise sheet "Mechanik 18, Übung 8" | slide height and horizontal reach | facts only |
| Knauf reference page on the building | architects, hall length, lecture hall seats, library | facts only |

Photos are reference only; none is in the repository. Google imagery was not used.

**Same-angle checks.** Poses solved from known corners with a seven-parameter fit (position, yaw, pitch, roll, focal
length). In `tools/check/views.mjs` terms (`go` is `[x, y, z]`, fov vertical):

| Photo | Pose | rms |
|---|---|---|
| drone 2 (east) | go [159.72, 63.25, 98.5], yaw 272.2, pitch -23.2, fov 62.7 | 5.2 px |
| drone 1 (east-south-east) | go [151.32, 38.82, 103.11], yaw 272.3, pitch -21.4, fov 64.5 | 3.7 px |
| aerial 2011 (south) | go [-60.89, 250.17, 568.79], yaw 7.8, pitch -15.7, fov 38.1 | 1.3 px |
| GAR Leibniz MI (south-west) | go [-119.09, 12.96, 142.39], yaw 54.1, pitch -1.2, fov 79.4 | 5.3 px, unsure (below) |

## Measurements

World metres: x east, z south, y above 470 m. Two local frames around O = (0, 80): world = O + u (cos t, sin t) +
v (-sin t, cos t). North frame NF: t = 8.1 degrees (the north wing, the hall's north side, the library, the drum). South
frame SF: t = 13.3 degrees (the south wing). u runs east along the hall, v south.

**Storeys.** Ground floor 6.6 (the square in front is 6.5-6.6), upper floors 11.1, 14.75, 18.35; flat roof 22.1 behind
a parapet to 22.5 with an aluminium coping. Silver-blue aluminium panels, 1.8 x 0.91 m. Window pairs at a pitch of
3.6 m with white frames: a taller ground-floor band (sill 7.15, head 9.8) and three upper bands (12.0-13.5, 15.65-17.15,
19.25-20.75). Each finger has a glazed stair slot near the hall and a glass strip that wraps the corner at the tip.

**North wing (NF).** Five fingers 12.95 m wide, west faces at u -104.1, -69.55, -35.05, -0.7, 33.85; tips at
v -69.65, courts end at v -20.6, the bar's hall face at v -11.3; west of the hall the bar steps out to v -9.3 along an
open passage. Gables of the hall: west u -77.5, east u 76.7.

**South wing (SF).** Five fingers 12.9 m wide, west faces at u -45.85, -13.9, 18.1, 50.1, 82.1; tips at v 56.8, courts
start at v 15.0, the bar's hall face at v 5.2; east end u 95.0. A two-storey annex fills the S1/S2 court at the bar
(roof 11.0). Half-round glass rooms stand in two courts: S3/S4 centre SF (40.55, 15), radius 6.2, in a sunken court at
2.9-3.0 that ramps up to 4.6; S4/S5 centre SF (72.55, 15), radius 5.7. Balconies with glass rails run along the courts
at the upper floors.

**Roof strips.** A white plant storey runs on each bar: north NF u -104..46.7, v -19.3..-11.8; south SF u -45.7..95.1,
v 6.3..13.8; walls to 25.0, an almost flat hipped roof (eaves 25.05-25.2, ridge 25.35). Plant boxes on top.

**Solar panels.** On every finger (two columns, three rows), both strips, the library and its upper storey (DOP 2025).
The 2011 and 2016 photos still show gravel roofs.

**Library (NF).** u -100.3..-62.0, v -2.7..30.0, walls to 16.7. South, east and north (along the passage) black glass
panels with three window bands (7.9-9.0, 10.7-11.8, 13.5-14.6) of small white-framed openings; the west side is an
office strip in the silver panels with three ribbon windows. Gravel roof 16.0. An L-shaped white upper storey
(NF u -88.5..-76.3 / -80.7, v -1..24.5, roof 19.5-19.9) and beside it a sunken glass roof (u -80.5..-74.3, v 5.5..23.3)
that falls from 15.8 in the west to 11.8 in the east. Four roof lights at u -97.

**Lecture hall 1.** An ellipse in plan: centre NF (84.65, -6.15), semi-axes 12.46 m along 56.6 degrees and 17.18 m
across (fit to the laser edge, residuals under 0.5 m). Polished steel in tall panels to 12.9, aluminium fascia to 13.5,
gravel roof 12.9 that continues into the hall to about u 68.5.

**Entrances.** East: under a flat canopy (NF u 76.7..85.5, from v 7 to the south bar, top 11.0) between the east gable,
the drum and the fifth south finger; glass doors in the gable. Red porches (walls to 9.9) with glass doors: north side
NF (55.3..60.3, -17.7..-12.5), south side NF (-56.2..-51.9, 1.3..5.0), west at the end of the passage NF
(-81.0..-75.8, -8.3..-5.0).

**Lettering.** "MATHEMATIK INFORMATIK", white, about 1 m tall, on the east parapet of the fifth north finger from
NF (46.2, -25.6) to (46.2, -40.0), with the blue TUM logo before it at v -24.4.

**Square.** Granite setts with light bands of slabs about 1 m wide and 9 m apart, along the hall: x 101-123 from z -45
to 104, and x 57-101 from z 52 to 104. The grove of small trees north of the drum stands on setts too (ground photo),
but is left to the baked ground so that its trees stay.

## The Magistrale inside (for the slide record)

Not modelled in 5b; the hall is closed by its glass. Measured from the laser points that fall through the glass roof and
from the photos.

- **Length**: 154.2 m between the gables (NF u -77.5 to 76.7), world (-75.1, 57.9) to (77.5, 79.6) along the north side.
- **Width** between the bars' hall faces (north v_N -11.3, south the line v_S 5.2): 9.5 m at the west gable, 12.2 m at
  u -47, 16.5 m at u 0, 19.3 m at u 30, 23.5 m at the east gable. Above the library the south side leans out.
- **Floor**: about 5.0-5.3 (u -60..-47), roughly 1.3 m below the ground floor of the wings.
- **Roof**: glass, rising to the south: y = 22.75 + 0.142 (v_N + 10). North edge (v_N -10.9) 22.6, south edge 24.9 at
  u 0 and 25.9 at the east gable. Rafters about every 5.2 m. The north wall of glass leans outwards 1.7 m over 16 m,
  from 6.6; the west part of the south side leans 0.148 m per metre.
- **Galleries**: along both sides at 11.1, 14.75 and 18.35 (the upper floors); the north gallery edges at v_N
  -10.5..-10.0. Bridges across the hall at 14.7 near u_N -31..-30 and 29..31, and at 18.3 near u -21 and 21.
- **Stairs**: a flight from u_N -47 (4.9) up to -31 (14.7) at v_N about -2, about 35 degrees; a sloped element from
  u_N 21 (18.3) down to 42 (10.7) at v_N about -6.
- **Slides** ("Parabelrutschen", by Brunner / Ritz, opened 10 December 2002): two parallel tubes of polished steel side
  by side (Salzgitter steel, 1 m diameter, 12 mm wall), from the third upper floor to the hall floor, 13 m of height.
  Each is a branch of a parabola in a vertical plane, y = h x^2 / d^2 with h = 13 m and d = 15 m (horizontal reach of a
  branch); the top slope is then 60 degrees and the tube about 20.7 m long, running out flat at the floor. NavigaTUM
  places the slide at lat 48.26254, lon 11.66796: world (-2.1, 77.8), NF (-2.4, -1.9), the middle of the hall. The
  photos show the starts on the south gallery of the third floor and the run-outs on the floor towards the north
  side; the exact start and end points, and whether the tubes run along or across the hall, are not measured yet.

### Modelled in batch 6 (`mi-magistrale`, `tools/models/magistrale.mjs`; numbers in `src/world/magistrale.js`)

Measured again from the laser points through the roof and from the photos "TUM MI slides.jpg", "TUM MI Rutsche.jpg",
"TUM.-.Parabelrutsche1.jpg" and "TUM.-.Parabelrutsche2.jpg" (Wikimedia Commons). NF / SF: the north and south frames
of `mi.mjs`.

- **Floor**: one level at 6.55 (laser 6.5-6.6 over most of the hall, the wings' ground floor). Dark grey tiles about
  0.6 m (photos). The zone u -64..-47 that reads 5.0-5.3 is modelled flat (unsure: a sunken part or a laser artefact).
- **Galleries**: decks at 11.10, 14.75 and 18.35 (laser 11.10, 14.72, 18.34), 0.35 m slabs, blue floors, white edges
  and soffits. North edge NF v -10.35 (laser -10.6..-10.0), south edge on the SF line v 5.2. Behind the edges the
  laser sees nothing, so the office fronts are assumed 2 m back (NF v -12.35, SF v 7.2): white walls with a blue-grey
  door and a window every 7.2 m (not measured). The south galleries end at SF u -45.85 (the south wing's west end),
  the north ones at NF u 46.8.
- **Bridges** (laser decks): level 1 at u -40.68..-37.98 and 38.70..41.52, level 2 at -31.21..-28.45 and
  29.47..32.12, level 3 at -21.28..-18.89 and 20.52..23.00. Steel sides, 0.5 m deep.
- **Stairs**: two long steel stairs over the bridges (laser profiles), each three flights of one storey: west along
  NF v -1.0 from the floor at u -49.3 to u -21.28; east from u 50.6 (v -4.4) to u 23.01 (v -6.4), slightly across
  the hall. This east stair is the "sloped element" read in 5b. Open risers of 18-20 cm, 1.6 m wide.
- **Railings** (photos): upright bars every 11 cm, a wooden handrail at 1 m, posts about every 1.6 m. The bars are one
  quad each, drawn by a material (`src/look/bars.js`); a hidden strip over the handrail stops jumps over it.
- **Roof steel**: girders every 5.2 m, purlins every 3 m under the glass (thin, not solid).
- **Slides**: two tubes, 1 m inside, 12 mm wall, each 29.95 m of line: a parabola in height (drop 11.26 m over 19.03 m
  of plan, 49.8 degrees at the top after a 1.6 m rounding), curling in plan from across the hall into a 5.2 m open
  trough on the floor. They start beside the third-floor bridges (platforms of chequer plate, a bar to swing in by),
  run out side by side in the north half of the hall, pointing opposite ways. Hangers to the roof girders and saddles
  on the floor. The tubes are drawn by `src/world/slides.js`; the model holds only their solid (hidden) parts.
- **Mats**: a stack of eight on a small table beside the run-outs (photo "TUM.-.Parabelrutsche2.jpg").
- **Entrances**: the north porch (u 55.3..60.3), the west porch and the east gable's middle door are open (glass
  doors left out); the other glass doors stay closed.

### Unsure (photos by the owner would settle these)

- Where exactly the slides start and end, which way their lanes run and in which order; the start platforms (the real
  start is not documented). The exercise sheet's d = 15 m would give 60 degrees at the top; the plan here gives 50.
- The supports: hangers, saddles, the bracket under the top. Where the mats really lie.
- The office fronts: depth of the galleries, door and window rhythm, notice boards; full-height columns at the
  gallery edges (one photo suggests them; not modelled).
- The floor zone in the west that the laser puts 1.3 m lower; the east stair's diagonal; the lamps.

### Inside the hall in autumn (batch 8)

The frame, heights, walkable surfaces and slide trajectories are still the surveyed batch 6 model.
The new layer in `src/autumn/magistrale.js` uses both NF and SF so the tables do not drift away from
the south wall towards the east. A local kit registers solids in world coordinates even when the
camera is outside the visible group. Use `?look=autumn&crowd=0` for the furnished hall without people.

| Reference checked | Evidence and interpretation |
|---|---|
| [Gallery looking west](https://commons.wikimedia.org/wiki/File:MI-Geb%C3%A4ude_der_TU_M%C3%BCnchen_Magistrale2.JPG) and [reverse view](https://commons.wikimedia.org/wiki/File:MI-Geb%C3%A4ude_der_TU_M%C3%BCnchen_Magistrale1.JPG) | Dark, glossy floor, slide markings, pale slab tables and long benches, notice cabinets, plain doors and bright linear lights. The two views establish the relative arrangement. |
| [Slides](https://commons.wikimedia.org/wiki/File:TUM_MI_slides.jpg) and [hall](https://commons.wikimedia.org/wiki/File:TUM_MI_Magistrale.jpg) | Orange and two blues on the hangings, coloured wing numbers on the rails, high pendants. Hangings and table count vary by date. |
| [West end](https://commons.wikimedia.org/wiki/File:TUM_MI_Tensegrity.jpg) | A suspended sphere just beyond the bridges. The size, cable pattern and attachment points are approximate. |
| [2005 view](https://commons.wikimedia.org/wiki/File:050322-tumuenchen-parabeln.jpg), [other side](https://commons.wikimedia.org/wiki/File:Tum-fmi-parabel.jpg), [mouth and mats](https://commons.wikimedia.org/wiki/File:TUM.-.Parabelrutsche2.jpg) | Opposing run-outs, mat table, seating on both sides beyond the slides, indoor greenery and glazed fronts. These views do not resolve the exact start hardware or slope. |
| [NavigaTUM](https://nav.tum.de/api/locations/5610.EG.013) | The Information Desk at 00.10.013 projects to SF (−17.2, 8.2). Its counter faces the hall. The coordinates of buildings 5605 through 5612 identify the corresponding fingers. The flags identify wings. |

Desk heights (0.758 m), seat heights (0.458 m), distances, study materials, notice layouts and people
are illustrative. The tile highlight projects the reflected view direction onto the roof or gable
and approximates the broad blur between the galleries. It does not reflect moving objects. The room
fronts are closed. No photographs are embedded, and no occupant or announcement was transcribed.


## East square in autumn (batch 9)

The [drone view](https://commons.wikimedia.org/wiki/File:TUM-Mathe-Informatik_2016-08-15_1.jpg),
[view of the square](https://commons.wikimedia.org/wiki/File:TU_M%C3%BCnchen_-_Institut_f%C3%BCr_Informatik.jpg)
and [entrance](https://commons.wikimedia.org/wiki/File:TUM-FMI.jpg) informed the four poles, low concrete
seats, grate and porch. The existing surveyed footprint, tree rows and drum fix the layout. Flag cloth,
seat lengths, fixings, sign layouts and people are interpretations. The red porch stays open to the hall.

The polished drum uses four views rendered from the model with the outer shell and its roof hidden.
Rebuild with `node tools/bake/drum.mjs` while the server is on port 5391. The reflection moves with the
viewer, with a fixed daylight scene at the centre of the drum. It omits passing characters and changes
of light. The steepest rays blend to a gradient. Compare with `&probe=0`.

## Left out or unsure

- The hall glass stays one part (`mi-hall`) with an inner face. See M11 below for the bistro and Information.
- The photo from the south-west fits the MI corners (rms 5.3 px) but not the LRZ beside it, and the camera height of
  13 m is odd; the reading that the library's west side is silver and not black rests on it.
- Colours: the drum and the hall's glass are darker in the software render than in the photos; the facade's blue is
  approximate. The square's setts use the dark 'darksett' class (added after the model).
- The roof strips' long sides are drawn white; the photo from the south-west shows a darker recessed band under the
  eaves on the hall side.
- Interior courts of the north wing (lawns, trees) and the grove keep the baked ground and trees.
- The lettering's glyphs are simple strokes; the TUM logo is a blue box.
- The north and east entrances to the Magistrale are open. Room doors except the main bistro entrance remain closed.
  The passage west of the hall between the north wing and the library stays walkable.
- Triangles: `mi` 8707, `mi-hall` 294.

## Batch 29 · South frontage and the slide check (historical)

The M11 and M12 pass below supersedes the frontage, central gallery depth and lane assignment.

The [room directory](https://nav.tum.de/api/locations/5610.EG.021) identifies **Cafeteria,
00.10.021** on the ground floor at Boltzmannstraße 3. Its point projects to SF (5.35, 9.10).
The service window faces the hall directly in front of this location. The counter, lighting and
closed side door are a reconstruction. The [operator's public list](https://www.studierendenwerk-muenchen-oberbayern.de/gastronomie/standorte-und-oeffnungszeiten/garching/)
does not establish an active tenant at this address. No hours or service are implied.
[MPIC course notes](https://nav.tum.de/api/locations/5606.EG.039) belong to 00.06.039,
SF (53.54, 31.39). A direction panel at wing 6 points into the wing. There is no evidence for a
public shop opening into the hall at that point. The book displays beside Information remain anonymous.

The gallery and reverse gallery views cited above show opposed troughs, grey rolled edges and markings
continuing along the floor. A fresh comparison against the 2005 and reverse gallery views supports that arrangement.
The lane assignment remains provisional. Measured from the *simulation* at 5 cm intervals in NF:

| Approach | Entry u,v | Mouth u,v | Last tip u,v |
|---|---|---|---|
| West bridge | -17.55, 1.95 | 0.64, -6.75 | 5.83, -6.39 |
| East bridge | 19.23, 3.55 | 1.04, -5.15 | -4.15, -4.79 |

Each floor line now starts at the end of its own rim. The top curves from about 1° to about 46°
after 1.6 m of travel. The views cannot resolve this curve, the exact bar and platform clearances,
the underside supports or the 2 m gallery depth. Kept the survey and the tested entry interaction.
The lower part of the west floor remains unresolved.

## M11 · FMI Bistro and Information

[Wilhelm & Lehmann](https://www.wilhelm-gastronomie.de/Uni-Gastronomie/) lists **FMI Bistro** at
Boltzmannstraße 3. Its hall photo (`tum_innen_big.jpg`) shows glazed units with dark vertical frames,
doors, numbered wing signs, white columns and side seating. Temporary event layouts were excluded.
The name agrees with [OpenStreetMap way 104405226](https://www.openstreetmap.org/way/104405226)
and the room matches [00.10.021](https://nav.tum.de/api/locations/5610.EG.021).

To reproduce the controls, project [the OSM extract](https://api.openstreetmap.org/api/0.6/map?bbox=11.6662,48.2616,11.6692,48.2629)
through `latLonToWorld(lat, lon)`, then `SF.l(x, z)` for the south wall or `NF.l(x, z)` for the slides.
All map controls are approximate, in metres. © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright).

- The mapped bistro extends from u −0.93 to 11.63 and v 6.51 to 11.70. Rounded controls in
  `src/world/miBistro.js` drive both the baked shell and the furnishings. The open hall entrance is at
  (6.33, 6.55), node 13808227038. The side door at (11.60, 9.63), node 1224163373, stays shut.
  The 1.86 m opening width, service counter, trays, lights and people are illustrative.
  No claim is made about today's menu or hours.
- [Information](https://nav.tum.de/api/locations/5610.EG.013) matches
  [way 1510518051](https://www.openstreetmap.org/way/1510518051) at u −19.18 to −15.21.
  [Node 13808227028](https://www.openstreetmap.org/node/13808227028) places the 1.01 × 2.125 m
  door at (−18.48, 6.48). The adjacent directory entries 014–017 and 020 describe a lift, corridor,
  washrooms and a utility room. The speculative book display is gone. Nodes 13918049002 and
  14358210515 place two vending machines by wing 8, near (16.98, 6.72) and (16.36, 6.77).

## M12 · Gallery depth and slide order

The inner edges of the southern upper galleries run near v 3.67 on floors
[1](https://www.openstreetmap.org/way/1510497764),
[2](https://www.openstreetmap.org/way/1552546513) and
[3](https://www.openstreetmap.org/way/1510484435) ([continuation](https://www.openstreetmap.org/way/1552546517)).
Office faces near v 6.57 give a model depth of 2.90 m. The revised central span covers u −15 to 16.
The cutoffs keep the old 2 m sections beside the stairs and bridges until their junctions are better
documented. The north gallery is unchanged.

At NF u = 0 the mapped [west slide](https://www.openstreetmap.org/way/380373189) interpolates to
v ≈ −8.65 and the [east slide](https://www.openstreetmap.org/way/380373190) to v ≈ −8.00.
This supports the west approach finishing in the northern lane. A 0.65 m separation is less than
one tube diameter at equal height. The mapped ways extend well past the visible tips and supply
no height profile. Keep the tested paths above. The exact bends, supports and entry clearances
still need a survey.

Run `node tools/check/interior.mjs` after baking to walk through the bistro and back, test the
glazing, traverse all three central galleries and verify the slide order and runouts.
Run `node tools/check/slide.mjs routes ride edges bike --furnished` for the approaches and rides.

## Batch 38 · The western gallery and ix-quadrat

[TUM Mathematics](https://www.math.cit.tum.de/math/department/outreach-activities/ix-quadrat/)
places the 9 × 9 m exhibition across from the south entrance and names symmetry as a theme.
Its photograph shows a yellow geometric frame and its reflections. The department describes
objects behind glass alongside hands-on exhibits. The
[room directory](https://nav.tum.de/api/locations/5609.EG.011) confirms 00.09.011.
[OSM way 104405109](https://www.openstreetmap.org/way/104405109) puts the hall frontage
at NF (−51.11, −12.04) to (−41.26, −11.13), with the
[entrance](https://www.openstreetmap.org/node/2092245139) at (−47.36, −11.69).
The [west bay view](https://commons.wikimedia.org/wiki/File:TUM_MI_Tensegrity.jpg)
shows blue framing opposite the red porch and slender silver struts on the suspended sphere.

The ground-floor model now follows that diagonal. The two yellow frames, four wireframe solids,
illumination and sign are original interpretations of the exhibition's subject. The room remains
closed. No particular window contents, opening dates or exact frame dimensions are implied.
The [site map](https://www.openstreetmap.org/node/13692205033) near NF (−59.41, −12.61)
moves forward to the existing wall and uses a schematic of MI's wings. The
[suspended sculpture](https://www.openstreetmap.org/node/13692205035) moves to NF (−51, −5.4)
with silver struts and fine tension lines. Its icosahedral arrangement, height, size and attachments
to adjacent roof beams are approximate. The test in `tools/check/interior.mjs` walks the
50 m return route past both the map and the exhibition. The mapped points use the same
OpenStreetMap extract, projection and attribution as M11 above.

## Batch 39 · Glass walls, the north frontage and the slide run-outs

The hall's roof and glazed ends already had clear inner faces in `mi-hall`. From indoors
the exterior kit's window pattern is invisible. The roof photographs and the views from
the galleries show a steel grid within the glass. The new `src/autumn/miEnvelope.js`
follows the surveyed NF and SF roof slopes, including the inclined walls. It adds
mullions, transoms, perimeter caps and opaque returns above the drum and beside the
library. The sill bridges the gap between the model floor at 6.55 and the north
glazing at 6.60. The lecture drum meets the inclined glass near u 72.60 on
the roof but recedes to u 73.22 at ground level. A slanted metal closure seals the
resulting tapered opening. The east entrance is the middle 2.4 m of the bay between the
drum and the south wing. All three original entrances keep their clear passage.
The interior layer is visible in the furnished autumn hall and uses the existing
instanced section meshes. The panes still transmit daylight.

The [meeting room projection](https://www.openstreetmap.org/way/106374238)
extends from NF u 12.17 to 18.51 on the north side of the hall, with a height tag
of 4.18 m and its [door](https://www.openstreetmap.org/node/1224163326) at
(15.43, −11.26). OSM calls it bits@work. The [TUM directory](https://nav.tum.de/api/locations/5607.EG.024)
calls 00.07.024 a meeting room. The sign follows the directory. The green glazed
bay and adjacent colour-coded waste cabinets draw on the
[ground floor at right in this gallery photograph](https://commons.wikimedia.org/wiki/File:MI-Geb%C3%A4ude_der_TU_M%C3%BCnchen_Magistrale2.JPG).
The visible work surfaces, screens and whiteboards give depth behind the glass.
They are an interpretation of a closed room, not an inventory.

The north ground-floor panels use the door positions along the
[mapped corridor](https://www.openstreetmap.org/way/104405158), projected onto
the simulator's existing wall. The two entrances to the
[large computer room](https://nav.tum.de/api/locations/5605.EG.011) are at
u 22.79 and 31.82. The two exercise rooms
[00.07.014](https://nav.tum.de/api/locations/5607.EG.014) and
[00.09.022](https://nav.tum.de/api/locations/5609.EG.022) have plaques at
u −11.01 and −20.08. Widths, signage designs and notice contents are illustrative.

The [reverse view](https://commons.wikimedia.org/wiki/File:MI-Geb%C3%A4ude_der_TU_M%C3%BCnchen_Magistrale1.JPG)
shows the narrow gallery uprights continuing to the next soffit, metal lips below the
railings, and short markings across the floor lines. The
[view from the slides](https://commons.wikimedia.org/wiki/File:TUM_MI_slides.jpg)
shows two rows of desks on the north side. The added short row leaves the west
stair approach clear. Floor divisions are decorative, with no change to slide physics.
The gauge of the steelwork, grille pattern, number of tables, exact spacing of the
marks and positions of the cabinets are approximations. The plan sources use the
same OSM extract and attribution as M11. No photos or notice text are packaged.

`node tools/check/interior.mjs` casts sightlines through the actual instanced geometry
at three heights across each portal and checks the north sill, upper returns, new
frontage, room positions and meeting-room backing. The furnished route, railing
and bike tests remain in `tools/check/slide.mjs`.

### In-game view

![Meeting-room frontage beneath the gallery](../shots/b39-02-mi.jpg)

## Batch 41 · From the coffee counter to the Rechnerhalle

Three visitor photos supplied the visual references. One shows a walk-up
coffee bar next to wing 8, with the glazed FMI Bistro farther down the hall.
Another shows the pale double door beneath a wooden abacus, beside two
glass noticeboards. The third looks along the rows of computers towards
the courtyard windows. The simulator uses original shapes, lettering and
fictional students. The photos and their subjects are absent from the build.

![Coffee counter beside wing 8, looking along the gallery](../shots/b41-01-coffee.jpg)

The counter front is at SF v 4.77, from u 27.27 to 32.58. These coordinates
are estimates based on the wing number, columns and space for the queue.
The coffee machine, oak top, cross bracing, menu, display, ficus and bin
are separate from the Bistro. The menu and bulletin artwork are illustrative.

![Main entrance with abacus and glazed bulletin boards](../shots/b41-02-door.jpg)

The [TUM directory](https://nav.tum.de/api/locations/5605.EG.011) identifies
00.05.011. The [mapped outline](https://www.openstreetmap.org/way/106374207)
and [western](https://www.openstreetmap.org/node/4264507650) and
[eastern](https://www.openstreetmap.org/node/4264507648) door nodes give
a pair of 2.01 m openings with heights of 2.22 and 2.125 m. Map data
© OpenStreetMap contributors, ODbL, as above. Both centres from batch 39
are retained at NF v −12.35 to meet the existing hall. Attribution of
the abacus to the eastern door is inferred from its relation to the café.

The fitted envelope spans NF u 19.74 to 37.62 and reaches v −29.92. A
cut in the old wing wall allows a continuous floor with two entrances and
a view through the glazed rear wall into the actual courtyard. The doors
swing automatically and stay open for the follow camera. They close the
view from the hall once the player has passed. The rear glazing and service
doors do not provide additional routes.

![Desk rows, fluorescent strips, projector and courtyard windows](../shots/b41-03-room.jpg)

The ceiling height, fixtures, seating plan, workstation numbers and cast
are estimates from one interior view. Three double rows give 48 places.
The paired monitors, rolling chairs, laptops, bags, jackets, cables, power
strips, air ducts, suspended lights and projector use shared geometry.
The open laptop at 1-6-1 starts the [PGdP exercise](../ACTIVITIES.md#pgdp--java-exam).

Run `node tools/check/rechner.mjs`, `node tools/check/rechnerDoors.mjs --walk`
and `node tools/check/interior.mjs` after baking the model and occlusion packs.
