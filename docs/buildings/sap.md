The autumn model joins split elevations and adds glazed bands, folded crown panels, cafe film, lettering and solar zones. See [coverage and references](city-details.md).

# SAP Labs Munich (TUM building 5933)

LoD2 `DEBY_LOD2_108698296` (one building with all parts). OpenStreetMap way 1097716791, Friedrich-Ludwig-Bauer-Straße 5.
NavigaTUM 5933.

Facts: SCOPE Architekten (Stuttgart); landscape Hofmann_röttgen; building services ENTEC; structure Gruninger + Schrüfer.
Construction started on 14 July 2021, opened in June 2024. 19,000 m² (ArchDaily gives 25,500 m²), about 600-700 SAP staff
and 120 TUM. A five-storey atrium foyer, a public café ("Five"), an auditorium; main entrance on the north side.

A white five-storey square block (60.6 m) with a glass atrium roof, and south of it a lower ring: a three-storey U around
a courtyard (the TUM part) and a one-storey base with green roofs, terraces and a roof garden.

## Sources

| Source | Used for | Licence |
|---|---|---|
| LoD2 2025 (Bayerische Vermessungsverwaltung), created 2025-06-05, roof heights from source 5000 | all outlines and roof heights | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | roof covering, solar, plant, ground around | CC BY 4.0 |
| Laser points 2022 | **not usable**: the site was a construction pit with cranes | CC BY 4.0 |
| DGM1 (same) | ground 5.9-6.2 around, from the time of the building site | CC BY 4.0 |
| ArchDaily "SAP Labs Munich Campus / SCOPE Architekten GmbH" (archdaily.com/1030621), photos Zooey Braun: ZB761-03 (north face, frontal), ZB761-04 (from the south-east), ZB761-02, -25, -33, and "_31" (west side, outdoor stair and terrace); site plan, ground and first floor plans | facade reading, plans, facts | © SCOPE / Zooey Braun, reference only |
| NavigaTUM 5933 (nav.tum.de), photo 5933_0 (Alexander Pach) | north face, sign, café windows | free for reporting on TUM with credit; reference only |
| OpenStreetMap | address | ODbL |

No Panoramax photos (search of the west of the campus on 2026-12-14) and nothing on Commons. Photos are reference only;
none is in the repository. ZB761-03 is a shift-lens frontal view of the north face (camera heading about 188): good for
`tools/survey/pose.mjs` with the LoD2 corners.

## Measurements

World metres, y above 470 m. The block is turned 8.2 degrees. LoD2 parts (roof heights):

- **Main block**, roof 28.31: (-558.4, -61.0), (-556.4, -60.7), (-533.7, -57.5), (-523.4, -56.0), (-506.0, -53.5),
  (-498.4, -52.5), (-492.4, -94.6), (-490.7, -106.9), (-489.9, -112.4), (-509.2, -115.2), (-527.8, -117.8),
  (-549.9, -121.0), (-553.2, -97.9), (-554.3, -90.0), (-555.7, -80.0). The north face runs (-549.9, -121.0) to
  (-489.9, -112.4), 60.6 m.
- **Plant boxes**: 30.89 at (-546.0, -67.4), (-544.8, -75.8), (-548.8, -76.3), (-550.0, -68.0) and at (-538.2, -98.1),
  (-534.2, -97.5), (-532.9, -106.1), (-539.2, -107.0), (-540.3, -100.0); 30.01 at (-507.8, -93.8), (-505.0, -95.4),
  (-504.3, -102.2), (-510.9, -103.1), (-512.1, -94.4).
- **TUM wing**, a U open to the north around the courtyard, roof 19.98: (-561.1, -27.8), (-528.1, -23.0), (-523.4, -56.0),
  (-533.7, -57.5), (-535.7, -43.5), (-558.4, -46.8), (-556.4, -60.7), (-558.4, -61.0), (-555.7, -80.0), (-572.7, -82.5),
  (-580.1, -30.5).
- **Courtyard**, 11.19: (-535.7, -43.5), (-533.7, -57.5), (-556.4, -60.7), (-558.4, -46.8). The aerial photo shows
  dark paving with parking bays and two cars in it.
- **Base ring**, 12.29 (green roofs, terraces): (-512.5, -8.6), (-506.0, -53.5), (-523.4, -56.0), (-528.1, -23.0),
  (-561.1, -27.8), (-580.1, -30.5), (-572.7, -82.5), (-555.7, -80.0), (-554.3, -90.0), (-569.1, -92.1), (-568.0, -100.0),
  (-567.6, -103.1), (-587.0, -105.9), (-590.2, -83.7), (-592.6, -67.1), (-599.2, -21.0).
- **Outdoor stair** from 8.39 to 12.39 (up to the base roof on the west side): (-554.3, -90.0), (-553.2, -97.9),
  (-568.0, -100.0), (-569.1, -92.3).

LoD2 gives the ground as 4.49 (HoeheGrund, a low point, probably the garage ramp) and the eaves as 8.39; the DGM has
5.9-6.2 around the building. Take 6.0 for the forecourt until a newer survey exists.

**Roof** (aerial photo 2025): white parapet; a rust-red band 3-4 m wide inside the parapet all round (a walkway or gravel
strip; unconfirmed); solar in a band along the north (x -548 to -494, z -118 to -105) and in the south-east
(x -518 to -498, z -78 to -58); the glass atrium roof in the middle (about x -538 to -516, z -103 to -80, blue-grey panes)
between two plant blocks (x -546 to -538 and -517 to -507). Base ring: a restaurant terrace with parasols on the west and
north-west part, green roofs with paths, and a roof garden with trees on the east part.

**North face** (ZB761-03, scaled by the 60.6 m width; heights above the forecourt):

| Band | from - to (m) | world y (ground 6.0) | rhythm |
|---|---|---|---|
| Ground floor, glazing set back behind white columns | 0-4.4 | 6.0-10.4 | columns every 8.1 m (7 bays) |
| White spandrel band | 4.4-6.1 | 10.4-12.1 | |
| Storeys 1-2, glazing with white mullion fins, dark transom band at each floor | 6.1-12.7 | 12.1-18.7 | fins every 2.7 m |
| White band (projects slightly) | 12.7-13.9 | 18.7-19.9 | |
| Storeys 3-4, dense white vertical fins | 13.9-20.7 | 19.9-26.7 | fins every 1.35 m |
| Crown of folded white vertical panels (about 44 folds) | 20.7-24.7 | 26.7-30.7 | 1.35 m |

The crown top (30.7) is 2.4 m above the LoD2 roof (28.31) and level with the plant boxes: the crown probably screens
the plant, with the roof deck behind it. Check with a pose solve before modelling.

- "SAP | TUM" sign (blue panel, white letters) at the top left of the north face, in the crown.
- Main entrance doors in the fourth and fifth bay from the west (about 34-37 m from the north-west corner); the café "Five"
  in the eastern 22 m of the ground floor, its windows with a graphic film of white triangles and the word "Five".
- ZB761-04 (from the south-east): the base has white vertical fins on its ground floor (garage), a white fascia, set-back
  glazed storeys above and roof-garden trees. "_31": the outdoor stair and the terrace with parasols on the west.

**Around** (aerial photo): north, a forecourt shared with Siemens: gravel squares with benches and tables, paving with
drainage channels, a lawn with a large stone; a grassy retention basin (x -590 to -565, z -125 to -108). South: parking.

## Modelling plan

- Parts: main block (columns, set-back ground floor glazing, spandrels, fins, crown), atrium roof, plant blocks, solar,
  TUM wing, courtyard, base ring with terraces and green roofs, outdoor stair, sign.
  `replaces: ['DEBY_LOD2_108698296']`.
- Fins and crown folds need geometry (they are the building's look from 10-100 m): beams of 0.1 x 0.4 m every 1.35 m and
  2.7 m around four faces (about 270 fins), the crown as a folded strip. Ground floor columns as boxes, glazing with depth.
- Surfaces: `glassWhite` (new pane size 2.7 x 3.3 m) and a variant for the dense storeys, `whiteSteel`/`white` for fins,
  spandrels and crown, `solar`, `glassBlue` for the atrium roof, `sedum`, `gravel`, `plate`, `terracotta`-like for the
  red band. New: `sapSign` or a letters texture for "SAP | TUM" and "Five" (a texture need; say so in the report).
- Triangle estimate: 8,000-11,000 (fins about 3,000, columns and crown about 2,000).
- Hard: the ground floor height and the crown versus LoD2 roof height (see above); the courtyard at 11.19 with cars,
  which looks like a parking deck on top of the garage; the south faces have no frontal photo.
- Leave out: the café's window graphics beyond a plain film colour, parasols (or simple cones), the roof garden trees
  beyond a few crowns.

## Left out or unsure

- No laser data of the finished building: every height is LoD2 or a photo reading.
- The courtyard: a raised parking deck or a sunken yard; the aerial photo alone does not tell.
- Storeys of the TUM wing (roof 14 m above ground: three or four) and its facades: only glimpses in ZB761-04.
- Architect's facade materials (aluminium or coated steel for the fins) not stated in the sources at hand.
