Status: modelled by hand in batch 5d (`tools/models/lmu-physik.mjs`, id `lmu-physik`, 6,867 triangles, section "LMU
Physics as modelled"); researched in batch 5b.

# LMU Physics: main building, workshop building and links

LoD2: `DEBY_LOD2_5284442` (one footprint with a courtyard hole for all three parts) and the small box `DEBY_LOD2_5284533`
east of the workshop. NavigaTUM 5109 "Physik LMU" (main building) and 5123 "Physik Werkstattgebäude LMU" (workshop), both
Am Coulombwall 1.

A four-storey slab building of the LMU Faculty of Physics with exposed concrete floor slabs that project on all sides, and
north of it a long low workshop building, joined by two one-storey links. The workshop was raised by one storey in
2014-16 for CALA (see `cala-lex.md`).

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022, tile 698_5348 (Bayerische Vermessungsverwaltung) | all outlines and heights | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | roofs, solar, terraces, parking | CC BY 4.0 |
| LoD2 2026 (same), `data/raw/lod2/698_5348.gml` | roof heights per part | CC BY 4.0 |
| NavigaTUM photo of 5123 (`https://nav.tum.de/cdn/lg/5123_0.webp`), Alexander Pach. Despite the label it shows the **main building from the south-west** | facade: slabs, posts, rails, ground floor, LMU signs | CC BY 4.0 |
| CALA project sheet, Bavarian State Building Ministry (`bauministerium.bayern.de`, project database, "stbam2_lmu_cala.pdf"), photos Sebastian Arlt | the added storey on the workshop, architects | facts only; photos are reference only, all rights reserved |
| Commons: "Garching Am Coulombwall 1 LMU.jpg" (2022-06-23) | main building from the south-west: posts, windows, ground floor; same-angle check | CC BY-SA 4.0, looked at only |
| Commons aerial "110403019-TUM.JPG" (April 2011, looking roughly south) | the workshop before the added storey | CC BY-SA 3.0 (check the file page) |
| NavigaTUM API (`nav.tum.de/api/locations/5109`, `5123`) | names, address, floors | ODbL / CC BY 4.0 |
| OpenStreetMap | street, parking, lamps | ODbL |

Photos are reference only; none is in the repository. **Panoramax has no coverage here** (bounding-box search and
vector tiles empty, December 2026).

## Measurements

World metres: x east, z south, y above 470 m. Ground around the main block 4.3-4.4, at the workshop 4.0-4.3.

**Main building.** Outline at the roof cornice (laser; the aerial agrees within 0.6 m), clockwise from NW:
(376.3, -625.0) (459.1, -613.2) (455.4, -587.4) (372.7, -599.2), 83.6 x 26.0 m, long axis about 8 degrees off east.

- Roof 19.9-20.0, cornice top 20.4-20.5, cornice band about 1 m deep.
- Slab tops (side view of the laser points at x 413): 8.2, 12.0, 15.9, roof 19.9, so storeys of 3.8-3.9 m above a
  higher ground floor (4.4 to 8.2). Four storeys above ground; NavigaTUM lists U1, EG, 01-04 (04 is probably the roof
  boxes).
- Slab edges project about 1.1 m beyond the facade (south side at x 413: facade z -595.3, slab edge -594.2). Corrected in
  batch 5d: back-projected from two solved photos, the facade stands 1.8 m and the ground-floor wall 2.0 m behind the slab
  edge (the laser edge at 1.1 m was a rail or a blind).
- Rails at 9.2, 13.05, 16.9 (about 1 m above each slab).
- Three roof boxes, 2.6 m high, top 22.6, rim 23.1-23.2, clockwise from NW:
  - (382.4, -617.4) (393.9, -615.7) (392.2, -603.5) (380.6, -605.2)
  - (410.8, -612.9) (423.0, -611.2) (421.4, -599.4) (409.1, -601.2)
  - (439.3, -609.0) (451.1, -607.3) (449.3, -594.9) (437.6, -596.6)
- Two open light wells of about 6 x 7 m down to the ground (4.4-5.1), with a raised rim at 20.3-20.4: about x 398.0-405.0,
  z -612.0 to -604.9 and x 426.9-433.2, z -607.4 to -601.2 (LoD2 and laser agree). LoD2 models them as courtyard roofs at
  4.67.

**Facade of the main building** (photo 5123_0; reading, not measured):

- Exposed warm grey concrete slab bands about 0.45 m high at every floor; the band over the ground floor is deeper (about
  0.9 m) and carries two white LMU signs at the south-west corner (green "LMU" logo with the university's name).
- Slender light grey steel posts from slab to slab in front of the facade, in pairs with alternating narrow and wide gaps;
  paired posts at the corners. Count the bays on a straight-on photo before modelling.
- A light grey horizontal rail about 1 m above each slab, a dark grey spandrel band below it.
- Facade behind: anthracite panels with light-framed windows (two to four panes), many with external blinds.
- Ground floor set back behind square concrete columns at the slab edge; anthracite panels and windows behind. The roof of
  the west link meets the main building under its projecting first slab.
- Year and architect of the main building: not found. The CALA sheet names Sturm & Viermetz as architects of the
  existing building ("Altbau"); whether that is the original architect or the 2014-16 renovation is unclear.

**Workshop building.** Overall outline (laser), clockwise from NW: (382.4, -667.8) (464.6, -655.5) (461.1, -630.5)
(379.1, -642.2).

- Lower roof 9.5-9.65: extensive green roof with four rows of solar panels on stands (top 10.4-10.9) at x 384-404,
  z -665 to -645; a terrace strip along the north; a north-east part at 9.7: (443.1, -659.1) (466.1, -655.8)
  (464.6, -645.0) (441.5, -648.3).
- Added storey (2014-16), roof 13.2-13.65, an L-shape, approximately: (417.2, -661.3) (443.0, -657.6) (442.3, -652.4)
  (463.5, -649.4) (461.0, -631.8) (431.0, -636.0) (432.0, -643.5) (416.0, -645.8). LoD2 has it at 13.47
  (x 415.5-463.7, z -661.2 to -632.0). A raised box at 14.0: (437.2, -649.1) (453.0, -646.9) (452.3, -642.1)
  (436.5, -644.4).
- Fact (CALA sheet): the added storey is a light metal structure with prefabricated timber elements; all roofs green;
  a large solar array.
- Added storey from the CALA photos (reading): dark grey steel-and-glass curtain wall with doors to the terrace, a deep dark
  fascia with gutter and downpipes, a closed part with horizontal dark louvres. Terrace: concrete slabs, sedum beds with
  timber edging, a white pebble strip, a dark steel bar railing along the north edge.
- The 2011 aerial shows the workshop as a single storey with a deep roof overhang on slender columns along the north.

**Links** (one storey, roof 7.4-7.5):

- West link: about x 394.6-400.9, closed roof 7.4 from the workshop's south wall (z -640) to the main building's cornice
  line (z -622); section at x 397.5.
- East link: about x 434.8-443.9, closed roof 7.4 from the main building (z -616) to about z -627.5. Between there and the
  workshop (z -628 to -635) the laser sees the ground (4.4) under something at 7.5-11: tree crowns or a pergola; check on the
  aerial photo.

**Small box `5284533`.** (477.4, -656.6) (485.2, -655.5) (484.1, -647.8) (476.3, -648.9), flat dark grey roof at 7.0,
ground 4.0-4.15: 3 m high, LoD2 matches. Use unknown (a store or plant room); ALKIS function "business".

**Around.** Parking with concrete-block paving south and east of the main building; lawn with wooden benches on concrete
blocks to the west; Am Coulombwall runs north of the workshop. No entrances in OSM: the photo shows doors in the
ground floor of the south side.

## Photos for the same-angle check

| Photo | Position (estimate) | Shows |
|---|---|---|
| NavigaTUM 5123_0 | from the south-west, about 30-40 m from the corner (373, -599), eye height | west and south facades, the west link and workshop behind |
| Commons "Garching Am Coulombwall 1 LMU.jpg" (2022) | unknown until fetched | main building |
| CALA sheet photo "Aufstockung ... (links) und Neubau CALA (rechts)" | on the workshop terrace, looking east | added storey and terrace |

## Modelling plan

- One model `lmu-physik` replacing `DEBY_LOD2_5284442` and `DEBY_LOD2_5284533`; three outlines in `m.foot` (main,
  workshop, links) plus the box.
- Main block: `slab` for each floor band (`concrete`, warmer than the current one: a new `lmuConcrete` about `#bdb3a4`
  with the concrete texture), the deeper first band, the cornice. Facade walls set back 1.1 m: `wall` with `openings` per
  window, or a new `lmuRibbon` glass pattern (anthracite `color`, light frames) if the window rhythm is regular; anthracite
  panels as `greyPanel` darkened (new `lmuPanel` about `#3f4448`). Posts and rails: `beam`/`column` in `whiteSteel` or
  `greySteel`, in `m.thin`.
- Ground floor: square `column`s at the slab edge, recessed wall with doors (`glassDoor`).
- Roof: `gravel` (check the aerial: grey gravel), three boxes as `block` with a light rim, light wells as holes in the roof
  slab with inner walls in the facade materials (they reach the ground).
- Workshop: `block` walls (light render or grey panels; no good photo of the north and west sides, keep plain), `sedum`
  roof, `solar` rows as tilted `box`es; added storey: `glassDark` curtain wall, dark fascia, `louvre` part, terrace with
  `plate`, railing in `m.thin`.
- LMU signs: two white boxes with a green logo square (`green`, `white`).
- Triangles: about 5,000-6,500 (posts and rails are most of it: about 220 posts).
- Hard: the post rhythm (needs a straight-on photo); the ground-floor recess depth (not visible in the laser; assume
  2 m behind the column line); the light wells.
- Leave out: blinds, interiors, the roof antennas.

## Left out or unsure

- The window and post rhythm of the north and east facades: no photo yet.
- The north side of the workshop and the area between the east link and the workshop.
- Architect and year of the main building (1970s style; not confirmed).

## LMU Physics as modelled (batch 5d)

One model, `lmu-physik` (6,867 triangles), in place of `DEBY_LOD2_5284442` and `DEBY_LOD2_5284533`. The plan has its own
frame: u along the long sides (east, turned 8.1 degrees to the south), w across them (north), from the main building's
south-west slab corner (372.85, -599.45). The workshop lies on the same frame (u -0.2 to 83, w 43.2 to 69). New surfaces:
`lmuConcrete`, `lmuSlab`, `lmuPanel`, `lmuPanelLow`, `lmuWindow`, `lmuWsPanel`, `lmuCurtain`, `lmuCladding`.

| part | form | heights | surfaces |
|---|---|---|---|
| slab edges | 83.5 x 25.85 m on all four sides; the facade 1.8 m behind the edge, the ground-floor wall 2.0 m | first edge 7.3-8.2, then 11.5-12.0 and 15.4-15.9; cornice 19.25-20.45, roof 19.9 | `lmuConcrete` faces (precast lengths of 3.65 m, rain streaks), `lmuSlab` tops and undersides |
| posts and rails | flat bars 0.07 x 0.26 in pairs 2.45 m apart: every 7.305 m from u 0.35 on the long sides (12 pairs), every 7.32 m from w 0.45 on the short ones (4 pairs); one flat rail a metre over each slab | posts 8.2-19.25, rails 9.2, 13.05, 16.9 | `mensaAlu` |
| upper storeys | anthracite panels; window groups of 1 m panes (a transom 1.35 m over the sill), one of six layouts a bay and storey; balcony doors; about 40 % with the blind down | sills 0.85 over the slab, heads 3.05 | `lmuPanel`, `lmuWindow`, `physicsBlind` |
| ground floor | south and west windows and doors back-projected from NavigaTUM 5123 (south: windows u 3.5-8.3, 10.1-11.7, 13.1-16.3, 25-28.2, 33-37.5, the main entrance 17.8-21.7; west: a door w 6.8-8.6, windows 10.3-15, 18.6-22.2, a blank wall south of the door); north and east a window a bay and doors to the links | windows 5.25-7.15 | `lmuPanelLow`, `lmuWindow`, `glassDoor` |
| columns | 0.5 m square along the south and west sides only, under the first post of each pair, centres 0.85 m in; one flush with the south-west corner. North and east the slab is a cantilever (the north-west corner has no column on the photos) | to 7.3 | `lmuSlab` |
| signs | two white boxes at the south-west corner on the first edge, 1.6 m (south) and 1.5 m (west) wide, green LMU logo and four lines of the name | 7.62-8.27 | `white`, `green`, `letters` |
| roof | gravel; three plant boxes 11.6 x 12.3 m at u 12.76, 41.87, 70.35 (ribbed light cladding, a grey rim); two light wells 6.4 x 6.8 m at u 23.9-30.3 and 52.75-59.15 (w 9.5-16.3) down to a gravel floor, a window band a storey | boxes 22.6, rim 23.15; well rims 20.35, floors 4.6 | `gravel`, `ribLight`, `atomeiRoof` |
| workshop | the roof outline (laser) under a concrete fascia; walls 1.5 m back in the west and south behind concrete piers every 7.3 m, 3 m back in the north behind slender round columns and glass, flush in the east with a grating over the light well (u 83-85.2) | soffit 8.9, roof 9.6, coping 10.05, railing to 11.1 | `concrete`, `lmuWsPanel`, `lmuCurtain`, `sedum`, `darkSteel` |
| lower roof | four solar rows over the west part (u 2.5-23.5, w 52.2-64.2), a skylight, a vent; terraces of concrete slabs north of the added storey and south of its west part with a green bed, a long red-brown sedum bed and white pebbles (CALA sheet), a white plant box; posts and rails round the edge | 9.6-10.85 | `solar`, `iasPaving`, `sedum`, `esohqSedum`, `gravel` |
| added storey | the L of the laser outline, walls 0.9 m back under a thin light fascia; curtain walls except the west part's east face and the east part's east face (dark horizontal cladding, a silver louvre panel); a raised light box | walls 9.6-12.95, roof 13.45, coping 13.55, box 14.0 | `lmuCurtain`, `lmuCladding`, `mensaAlu`, `darkSteel` soffit, `galileoRoof` |
| links | open walkways under 0.4 m concrete roofs, u 18.2-21.9 and 61.5-65.1, from the main building's ground-floor wall to the workshop's wall, on slender steel posts | 7.0-7.4 (laser 7.4) | `lmuSlab`, `bitumen`, `darkSteel` |
| small box | u 95.8-102.9, w 63.8-70.95, a steel door in the west | gravel roof 6.7, coping 7.0 | `concrete`, `gravel` |

### Photo poses (scratch solver: position, yaw, pitch, roll, focal length)

| photo | camera (x, y, z) | yaw | pitch | vertical fov | fit |
|---|---|---|---|---|---|
| Commons "Garching Am Coulombwall 1 LMU.jpg" | (350.87, 5.49, -588.16) | 63.12 | 9.09 | 48.6 (1920 x 1440) | slab corners, cornice and ground, roll -1.5, rms 2.5 px |
| NavigaTUM 5123_0 | (353.46, 5.62, -585.95) | 55.07 | 13.67 | 43.8 (3840 x 1992) | seven corner points, roll -0.9, rms 2 px |
| Commons "110403019-TUM.JPG" (aerial 2011) | (568.98, 229.5, -1082.63) | 186.4 | -16.81 | 29.26 (1920 x 1442) | eight roof corners of both buildings, roll -2.75, rms 4 px |
| CALA sheet, the terrace looking west | (460.22, 11.93, -652.67) | 290.68 | -2.36 | 57.0 (1559 x 684) | position fixed at u 79, w 65 on the terrace; the west part's corners, rms 6 px |

### Same-angle checks

- **South-west (Commons 2022 and NavigaTUM 5123):** the slab edges, the cornice, every post pair, the corner column, the
  ground-floor columns and the signs line up with the photos within a few pixels; the workshop's fascia, piers and railing
  behind on the left too. Different: the photos' windows are longer bands in most bays and mirror the trees; the photos'
  concrete is greyer with darker streaks; the small camera and the lightning rod on the cornice are left out.
- **Aerial 2011 from the north:** both outlines, the plant boxes, the wells, the north overhang of the workshop with its
  slender columns and the dark glass behind agree. The photo is older than the added storey and the green roof.
- **Terrace (CALA sheet):** the curtain wall, the west part's cladded east face with its louvre, the beds and the railing
  sit where the photo has them (the pose is approximate). Different: the photo's fascia carries a gutter and downpipes all
  along and a raised metal edge on the west part; the west part's roof reaches over the north walkway on a round column.
- **From the air (DOP 2025):** outlines, the boxes, the wells, the solar rows, the added storey, the raised box, the
  terraces and the links agree. The real roof of the added storey is olive-brown, which `galileoRoof` follows.

Player views: `play` [391.27, -588.75] yaw 8.1 (the main entrance) and `play` [361.8, -592.9] yaw 40 (the signed corner),
pitch -5.

### Unsure

- The window layout of the north and east facades and of the ground floor there (no photo; the same mix as the south).
- The workshop's south and east walls, the links' posts and the small box's walls: no photo, kept plain.
- The railings are posts and rails only: their vertical bars are left out (no see-through surfaces).
- Whether a column stands under the south-east corner (the photos do not reach it; modelled as a cantilever like the
  north-west one).

