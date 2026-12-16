The autumn model adds champagne frames, six roof lights and a dark screen. See [batch 36 coverage and open questions](city-details.md).

# Electrical and Computer Engineering (TUM building 5901)

LoD2 `DEBY_LOD2_108180750` (one building, all parts). OpenStreetMap way 796783211, Hans-Piloty-Straße 1. NavigaTUM 5901
"Elektro- und Informationstechnik" (floors U1, EG, 01, 02, 03, 05, DG). Not to be confused with the black canopy north of it
(`108180891`, y 9.36, x -393 to -341, z -335 to -321): that belongs to the dark office at Lichtenbergstraße 15 (`108180749`).

Facts: HENN (Munich) won the competition in 2016 for the Staatliches Bauamt München 2; the first phase opened on
10 May 2022. About 17,500 m², planned as the first of four buildings around a glazed forum (the later phases are not
built). Workshops, an experimental hall and clean rooms on the ground floor; laboratories, seminar rooms and offices above.

The building is an L of a two-storey west wing and a four-storey east block, both 91 m long, joined by a glazed atrium
in the south and a roof garden courtyard on top of the ground floor in the middle. Facades are a grid of light champagne
aluminium (pilasters per bay, a band per floor) with ribbon windows; closed bays are horizontal light-metal louvres.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022, tile 697_5348 (Bayerische Vermessungsverwaltung) | outline, all heights, plant, courtyard, storey bands on the facades | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | roof covering, paving, objects around | CC BY 4.0 |
| LoD2 2025 (same), roof polygons of 108180750 | cross-check: within 0.3 m of the laser | CC BY 4.0 |
| HENN project page "TUM School of Computation, Information and Technology" (henn.com/en/project/tum-school-computation-information-and-technology), photos HG Esch: n89 (from the north-west), n90 (west face, north end), n92 (from the west over the field), n93 (west face, frontal), n94 (east face, frontal), n97 (north face, frontal), n98 (from the north-east); ground plan g00, section s_g, site plan l | facade reading, bay counts, doors | © HENN / HG Esch, reference only |
| HENN news "New electrical eng. & IT faculty TU Munich opens in Garching" | facts | facts only |
| NavigaTUM 5901 (nav.tum.de), photos 5901_0 to 5901_7 (Uli Benz / TUM; HENN / TUM) | facade, entrance | free for reporting on TUM with credit; reference only |
| OpenStreetMap | address, levels (4), colour #818384, solar on roof | ODbL |

Panoramax has no photos in the west of the campus (search of lon 11.6595-11.667, lat 48.263-48.271 on 2026-12-14). Commons (`docs/buildings/photos.md`) has no
photo of this building. Photos are reference only; none is in the repository. Poses must be solved with
`tools/survey/pose.mjs` from laser corners; the HENN photos n93, n94 and n97 are frontal (camera headings about 98, 278 and
188 degrees) and good for that.

## Measurements

World metres, y above 470 m. The building is turned 8.1 degrees: its long sides run to heading 8.1. Frame used below:
origin (-445.7, -218.6), u to the north along the west face (0.141, -0.990), v to the east (0.990, 0.141).

**Outline** (laser, outer face of the parapet): SW (-446.3, -218.3), SE (-388.3, -210.0), NE (-375.4, -299.9),
NW (-433.5, -308.4). 90.8 m long, 58.5 m wide. Ground 5.6-5.8 all round (forecourt south 5.7).

**West wing** (two storeys, v 0-23.9): the step to the east block runs (-422.1, -214.8) to (-409.3, -304.8). Green roof
(extensive, brownish on the aerial photo) at 15.0-15.2, parapet 15.3-15.4 with a light border about 1 m wide, a railing at
16.2 set back about 1.4 m from the north and south ends, two light gravel paths across at z about -273 and -253, small
square skylights. Height 9.5-9.7 m.

**East block** (four storeys, v 23.9-58.5): roof deck 23.4-23.5, parapet 23.8-23.9. Storey bands on the facades at
y 10.9, 14.9, 18.9 and 22.75: ground floor 5.2 m, upper storeys 4.0 m, parapet band about 1.1 m.

- **Atrium roof** (glass, about six north-light saw teeth, 24.5-25.0): (-411.4, -221.8), (-399.5, -220.1), (-396.1, -243.9),
  (-408.0, -245.6).
- **Courtyard** (open, roof garden on top of the ground floor, floor 11.1-11.2, small trees 13.7-14.8): (-403.9, -254.7),
  (-394.9, -253.4), (-389.4, -292.1), (-398.4, -293.4).
- **Plant screen**: black louvres, top 26.9-27.0, a band along the west edge of the east block from u 3.5 to 87, v 25.7-32.8
  (25-35 in the south third): about (-419.8, -218.4), (-412.7, -217.4), (-401.0, -300.1), (-408.0, -301.1). Ducts inside at
  25.0 and six recoolers of about 4 x 4 m in the north part; the laser partly sees through the louvres.
- **Solar**: three groups on the east strip (v 47-55), low tilt, top 23.6-23.7.
- **Stair and lift heads** at u 3-5 and u 83-85, 25.8-26.8.

**Doors** (ground plan g00): main entrance on the east face into the atrium, (-385.2, -228.8) to (-384.5, -233.7); a second
door (-382.9, -244.5) to (-382.1, -250.0). Hall doors on the west face at about (-445.4, -220.4), (-441.9, -245.1),
(-437.8, -273.8), (-437.4, -277.0).

**Facades** (photos, scaled by the laser outline):

- West face (n93): 11 bays of about 8.25 m. Upper storey of the low wing: bays 1-4 glazed, 5-11 louvred; ground floor
  bays 1-4 louvred, 5-11 glazed (counted from the south).
- East face (n94): 11 bays, four storeys, ground floor fully glazed; four silver air-intake cylinders on the lawn in front
  at about (-368, -272), (-368, -267), (-364, -252), (-364, -247). Bicycle stands along the face.
- North face (n97): the four-storey part has three bays of about 11.5 m (two glazed, one louvred); the low part three bays
  of about 8 m, louvred, with a door.
- Windows: a large fixed pane and narrow dark-framed sashes per bay; the lower third of each pane is opaque blue-grey.
  Frames, pilasters and floor bands light champagne / silver-grey anodised aluminium.

**Around**: asphalt road along the west and north sides (curving at the north-west corner); paved forecourt on the south
(z -211 to -195) with a round object at about (-415, -206) and two cylinders at (-399, -207) and (-394, -207); footway and
lawn on the east.

## Modelling plan

- Parts: west wing block, east block, atrium (glass walls and saw-tooth roof), courtyard (walls of the upper storeys
  around an open roof garden on the ground-floor roof), plant screen, solar groups, stair heads, entrance canopy if any.
  `replaces: ['DEBY_LOD2_108180750']`; leave `108180891` to the neighbour.
- Facades: one wall per face with the 8.25 m bay grid; pilasters and floor bands as thin beams (they read from 100 m);
  glazed bays with a ribbon-like glass of 4.0 m storeys and a 5.2 m ground floor; louvred bays as a louvre surface.
  Real openings with depth only on the ground floor near the doors.
- Surfaces: `glassTall`/`ribbon` (new pane sizes), `sedum` and `gravel` on the low roof, `solar`, `black` or `darkSteel`
  for the plant screen, `glassBlue` for the atrium roof. New: `eceFrame` (champagne anodised, about #b8b4a6, metallic) and
  `eceLouvre` (light metal louvres running horizontally: the `rib` pattern runs along v, so either swap u and v on those
  walls or add a horizontal variant; say which in the report).
- Triangle estimate: 6,000-8,000 (most of it pilasters and bands, the saw-tooth roof and the recoolers).
- Hard: the louvred bays must read as louvres from the player without geometry per blade; the courtyard sits on the
  ground floor roof, so its walls start at 11.1, not at the ground.
- Leave out: recooler details beyond boxes, the ducts, interior of the atrium.

## Left out or unsure

- Which bays of the south face are glazed: no frontal photo of it; HENN n89/n98 show the corners only.
- The lettering at the entrance (if any) is not visible in the photos at hand.
- Courtyard planting is read from the laser (small trees) and the aerial photo only.
