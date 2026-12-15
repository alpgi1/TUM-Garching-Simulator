Status: modelled by hand in batch 5c.

Models: `tools/models/esohq.mjs`, two of them, materials `esohq*` in `src/look/kitmaterials.js`.
- `esohq`, the 1980 building with the ramp-bridge (about 10,700 triangles): replaces LoD2 `DEBY_LOD2_5284500` and
  `DEBY_LOD2_5284411` (the ramp's landing).
- `esohq-2013`, the office building, the technical building and the bridge (about 3,900 triangles): replaces LoD2
  `DEBY_LOD2_107614228` and `DEBY_LOD2_108858976`; the latter no longer stands (aerial photo 2025 and laser 2022 show
  lawn and trees where it was), so nothing takes its place.

# ESO Headquarters: the 1980 building and the 2013 extension

The European Southern Observatory's headquarters, Karl-Schwarzschild-Straße 2, at the south edge of the campus. Three
parts: the original building of 1980, the office building of 2013 with its round technical building, and a glazed
bridge that joins them. The Supernova (separate dossier, `eso-supernova.md`) stands south-west of the original
building. All of it lies inside the data area; the ESO land-use polygon spans x 129-384, z 247-543.

**Correction to the task list:** the 1980 building is by **Fehling + Gogel** (Berlin), not Auer Weber. Auer + Weber +
Assoziierte designed the 2013 extension.

| part | LoD2 | OSM | in the data |
|---|---|---|---|
| Original building (1980) | `DEBY_LOD2_5284500` | relation 18782241, 4 levels, wikidata Q116281536 | one flat prism, top 22.8 |
| Small round structure by the entrance | `DEBY_LOD2_5284411` | - | top 9.3 |
| Office building, technical building and bridge (2013) | `DEBY_LOD2_107614228` | relation 3880751 (multipolygon) | one prism, top 19.1, four inner rings |
| Small building north of the technical building | `DEBY_LOD2_108858976` | way 1362882359, 1 level | top 13.2, roof type 3900 |

## Facts

**Original building.** Fehling + Gogel, planned from 1976, inaugurated 1980 (ESO gives 1981 for the move). Two to five
storeys of circle segments, mirrored on an axis and concave outwards; where they meet, a top-lit stair hall. Visitors
arrive from the north over a long ramp-bridge into the first-floor foyer; the delivery drive runs under the entrance. A
workshop wing projects to the south-west. Four stair cores. Bauwelt (2014) also describes the neighbouring Max Planck
building (see `mpa-mpe.md`) as theirs.

**Extension.** Auer + Weber + Assoziierte, competition 2008, built 2012-2013, inaugurated 4 December 2013. Office building
of three linked round lobes with two courtyards, three storeys, about 10,300 m² (Bauwelt: about 14,000 m² gross, 270
workplaces). The upper floors hang from the roof slab, so the column-free ground floor opens to the courtyards under wide
cantilevers. Technical building about 2,900 m², two storeys, round. A glazed bridge on white round columns forks from the
old building's cafeteria to both.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022 (Bayerische Vermessungsverwaltung) | heights of every part, lobe circles, bridge | CC BY 4.0 |
| DOP20 aerial photo 2025, 20 cm (same) | roof surfaces, glass pyramid, plan shapes | CC BY 4.0 |
| ESO image archive (cdn.eso.org): dsc_0602-cc, dsc_0604-cc, DJI_0009-CC, potw1810a, eso1350a-e | colours, facades | CC BY 4.0, credit ESO |
| eso.org eso1350 (press release); archdaily 552657; Bauwelt 25/2014 pp. 24-31 | facts on the extension | facts only |
| hiddenarchitecture.net (European Southern Observatory) | facts on the 1980 building | facts only |
| Wikimedia Commons: "ESO-Headquarters 2016-08-15 2.jpg" | the 1980 building's north and west sides | CC BY 4.0 |
| OpenStreetMap | reception node, levels, outlines | ODbL |

Photos are reference only; none is in the repository. **Panoramax has no photo of the ESO site.**

## Measurements: original building

World metres, y above 470 m. Ground about 4.1-6.5 (4.5-4.7 south-west, 5.5-6.5 north).

The plan is an X of concave arcs: a top-lit stair hall at the crossing (about x 231-248, z 334-357) with arms to the
north, north-west, east and south, and a round block in the south-west.

| part | where | roof |
|---|---|---|
| East arc (the tallest part, concave to the east) | x 233-285, z 345-390 | 22.7-23.2, locally 24.2 |
| Central spine and stair hall | the crossing | 16.3-16.4, with a raised strip 17.4-18.6 (the hall's glazed roof) |
| North-west segment | x 205-216, z 321-333 | 17.9-18.0 |
| North arm | x 232-245, z 296-320 | 12.7-13.1 (z 296-306), 19.2-19.4 (z 307-320) |
| North-east segment | x 263-279, z 334-347 | about 19-20 |
| Round block, south-west | centre about (217, 356) | see below |

**Round block.** Centre about (217, 356) (from the octagonal pyramid on the aerial photo and the sections). Its roof is a
green disc at 11.1-11.4, radius about 14-15, with a ring of small skylights and an **octagonal glass pyramid** in the
middle (peak about 13.5). Around it, on the north and east, ring roofs at 13.3-13.5 and 16.4-16.8. On the south and west a
single-storey ring of terraces at 7.9-8.3 out to a radius of 27.5 (outer edge (189.3, 356) in the west, (209.7, 383.4)
south-south-west), with an outer ring at 10.4-10.8 on part of it; on the south side a sunken strip (4.7-7.3) runs at
radius 17-21.

**Ramp-bridge.** From about (200, 290) in the north-west to the entrance at about (230, 335): the long diagonal on the
aerial photo. Reception node (OSM) at (230.2, 331.8). LoD2 5284411, a nine-sided outline around (226, 325) with top about
9.3, is the landing at its top (laser: the deck rises from 6.5 at (190.9, 271.5) to 9.2 at the landing; about 3 m wide;
on an embankment for its first 13 m, then a bridge over the drive).

**Surfaces** (read from photos dsc_0602 and potw1810a): white or light grey panels with ribbon windows and white blinds;
dark grey ribbed metal on the stair towers; gravel roofs with light edges; reddish parapet edges in places; the round
block's sedum roof with the glass pyramid.

## Measurements: 2013 extension

Ground 5.3-5.6.

**Office building**, three round lobes in a row from west to east, linked:

| lobe | centre | radius | courtyard |
|---|---|---|---|
| West | (279.16, 447.51) | 24.51 | yes: about (278.7, 447.5), radius about 11.3 (LoD2 inner ring x 267.6-289.8, z 436.2-458.9) |
| Middle | about (325.5, 434) | about 21 | no: a round conference drum inside, radius about 14, roof 18.4 |
| East | (342.36, 472.91) | 19.49 | yes: about (342, 473), radius about 8 (LoD2 inner ring x 334.3-350.3, z 465.7-480.9) |

Roofs: edge strip 16.7-16.9, main roof 17.9-18.0, raised parts 18.4-18.6. Red-brown sedum on the roofs (aerial photo).
Two small light wells (LoD2 inner rings at x 300.5-308, z 436-444 and x 330.8-336.6, z 451-457).

**Technical building.** Centre (325.18, 371.49), radius 20.83, roof 19.8-20.0; lower parts at 14.2-16.5 on its north and
south sides. Black ribbed cylinder with a band of glazing and a mesh top (photo dsc_0604).

**Bridge.** Roof 12.4-13.1. A Y: from the old building at about (262, 390) to a fork at about (297, 397), one branch to the
technical building, one to the office building.

**Facades** (read from photos eso1350 and dsc_0604): black or anthracite vertical fins in front of full-height glazing
bands; the ground floor set back and glazed.

## LoD2 against the laser

- 5284500 (original) is one flat prism at 22.8 on a 94-point outline; the outline is right (median offset 0.25 m), but the
  heights step from 8 to 23 in reality. Its low south-west terraces (7.9-8.3) are inside the outline at 22.8.
- 107614228 (extension) lumps the office building, the technical building and the bridge into one prism at 19.1. The
  outline fits the office building within about 0.5 m, but on the north side of the technical building (x 305-340,
  z 355-380) the laser reaches up to 4 m beyond it: the LoD2 outline stops at z 354.9 while the fitted cylinder reaches
  z 350.7.
- 108858976 (x 305-325, z 328-344, top 13.2) is an unnamed one-storey building; not checked further.

## Photo inventory

ESO image archive, `https://cdn.eso.org/images/screen/<id>.jpg`, CC BY 4.0, credit ESO:

| id | shows |
|---|---|
| dsc_0602-cc | original building from above |
| DJI_0009-CC | the whole site from above, north roughly up |
| potw1810a | from the original building's roof looking south-west, with the round block's glass pyramid |
| dsc_0604-cc | extension: technical building and bridge |
| eso1350a, eso1350b, eso1350c, eso1350e | extension, technical building |
| 20180422-DJI_0040-CC | drone from the north: Supernova with the extension behind |

Commons (titles from `photos.md`; only the first was looked at, in batch 5c): "ESO-Headquarters 2016-08-15 2.jpg" (CC BY
4.0, a drone view from the north-west), "MPI-Astrophysik
2016-08-15 1.jpg" and "2.jpg" (CC BY 4.0, filed under ESO), "ESO Headquarters.jpg" (CC BY 3.0, 1997, before the extension),
"Aerial view of ESO Headquarters (DJI 0009-CC).tiff", "The ESO Garching Headquarters (foto-150616-162259-cc).tiff",
"Panorama of ESO Headquarters (PANO0001-2 PANO0034-2-34-images-2-CC).tiff" (all CC BY 4.0 ESO).

## How the model is built

Heights are world metres (y above 470 m). Walls start at 3.8, below the lowest ground.

**The 1980 building** (`esohq`). The LoD2 outline (94 points) is cut into parts of one roof height each, in this order
(each part is the rest of the outline inside its shape); every part gets walls to 0.45 m above its roof (the parapet,
with a light coping inside), a gravel roof and one ribbon window per storey (ground floor 5.4, storey 3.1 m):

| part | shape | roof | skin |
|---|---|---|---|
| light well | ring r 17.6-20.6 round (217, 356), 135-268 degrees | open | - |
| outer ring | ring r 20.6-28.6, 132-296 degrees | 8.1 | ribbed |
| inner ring | ring r 14.6-17.6, 132-300 degrees | 7.9 | white |
| round block's north-east terrace | ring r 8.7-14.6, 5-118 degrees | 9.9 | white |
| round block (drum) | disc r 14.6 | 11.25, sedum | white |
| court | x 240.5-247.5, z 361.5-368.5 | 8.8 | ribbed |
| north-west stair tower | x 212-220, z 329-337.5 | 19.8 | white |
| north-west wing | x 200-220, z 316-337.5 | 17.9 | ribbed |
| north arm, low and high | x 226-250, z 290-307 / x 236.5-250, z 307-321 | 12.9 / 19.3 | ribbed / white |
| north-east wing | x 258-292, z 326-341.5 | 19.5 | ribbed |
| east arc and south wing | east of x 256-257.5 and south of z 370.5 (x 228-292) | 22.9 | ribbed |
| halls and arms | the rest | 16.4 | ribbed |

- Skins: ribbed grey metal (`esohqRib`) with 1.4 m windows, or white panels (`esohqWhite`) with 1.7 m windows. A ribbed
  part turns white on the sides that face the round block within 42 m and on the south wing's bulge over the garden
  (x 238-266, facing south): photo dsc_0602 shows white spandrel bands round the garden courts, the 2016 drone view and
  dsc_0604 ribbed metal on the outer sides.
- The round block: an octagonal glass pyramid (r 3.6, apex 13.6) and eight round skylights at r 7.6 on the sedum.
- The stair hall's glazed ridge on the halls' roof from (241.5, 346) to (248.5, 363.5), 16.85-18.4.
- The ramp-bridge: a deck from 6.5 at (190.9, 271.5) to 9.25 at the landing, 3 m wide, with concrete walls 1.1 m high on
  both sides (closed down to the ground for the first 30 m, open underneath beyond), a white rail cap and white piers
  every 8 m; the nine-sided landing at 9.25 and a short deck at 9.28 to the entrance doors (closed glass doors on the
  first floor at (230.6, 332.2)).
- A grating at 6.6-9.8 along the south facade (x 242-257, z 380-391): OpenStreetMap has a low wall 0.5-0.8 m off the
  facade along a sunken strip, and the grating closes the slot so that the player cannot drop into it and stay there.

**The office building** (`esohq-2013`). The LoD2 outline (103 points) gives the office building, the bridge and the
technical building's ring; the two courtyards are its inner rings.
- Ground floor set back 2.4 m under the hanging upper floors (floor of the first storey 9.3): a light closed wall outside
  (photo eso1350a), glass towards the courtyards, light soffits.
- Upper floors 9.3-16.2: dark glass behind anthracite fins, one every 1.35 m, 0.6 m deep, turned 40 degrees; a dark
  fascia to 16.9.
- Roof: a dark edge strip at 16.8, 1.6 m wide, then the red-brown sedum at 17.9 (laser 16.7-16.9 and 17.9-18.0); the two
  round light wells (r 3.7 at (304.3, 439.9), r 2.9 at (333.7, 454.3)); the middle lobe's conference drum (r 13.6 at
  (325.3, 433.2)) with a light roof at 18.5 and a glazed strip.
- Technical building: a black ribbed cylinder (centre (325.18, 371.49), r 20.83, a circle fit to the laser) to 15.9. The
  middle, between chords at z 358 and 384, is glazed above the rim and roofed at 19.9 (laser 19.8-20.0); north and south
  of it plant yards at 14.2 inside the rim, with louvres on the north, four white cooling units on the south and three
  white boxes on the roof.
- Bridge: a glazed storey 9.1-12.5 between dark fascias, soffit 8.45, a dark roof at 13.0 (laser 12.4-13.1), on seven
  white round columns; it forks at about (297, 396) to the technical building and the office building.

## Same-angle checks

Rendered with `tools/check/views.mjs`. A `go` form `[x, y, z]` gives y absolute (world metres). Comparison images are
kept out of the repository.

| photo | pose | matches | still differs |
|---|---|---|---|
| dsc_0602-cc (round block from the south) | `go [228, 57, 425]`, yaw 357, pitch -38, fov 38, 1200x800 | the round block's rings, drum, pyramid and skylights; the white garden facades; the stair tower; the tall east part | the photo's drum is wider against the rings (a pose fit to six points leaves 30 px, so a radius or height is off by a metre or so); its sedum is greener; the real windows have white blinds; the light well is wider and the inner ring is two storeys |
| dsc_0604-cc (extension from the west) | `go [242, 36, 404]`, yaw 95, pitch -27, fov 53, 1200x800 | the bridge's fork and columns, the technical building, the office lobe with its fins, sedum, wells and conference drum | the photo's technical building has a glazed band behind a grid round its whole upper half and a pergola on the roof; the bridge's glass alternates with dark solid panels |
| ESO-Headquarters 2016-08-15 2 (Commons, drone from the north-west) | `go [166, 228]`, h 100, yaw 148, pitch -32, fov 52, 1200x900 | layout of the whole site: ramp, wings, round block, extension and Supernova | pose set by eye, the photo's camera stands further west and lower; the photo shows more white stair towers (four) than the model (two) and a brown cast on the ribbed metal |

Player views: `play [186, 263]` yaw 147 (the foot of the ramp), `go [258, 405]` h 1.7, yaw 120 (the office building
from the bridge's garden).

Walk checks after the full bake: `npm run check:walk -- --model esohq --runs 300`, `-- --model esohq-2013 --runs 300` and
`-- random --runs 200 --seed 2` all end with "no problems"; so does `npm run check:map`.

## Left out or unsure

- The fence round the grounds is not modelled: the OpenStreetMap cache lacks most of its nodes and the app has no fence
  yet. The grounds are open to the player.
- The parts' shapes come from the laser at about 1 m; the storey heights of the 1980 building are not measured (four rows
  of windows under 17.9 suggest 3.1 m).
- Two of the four white stair towers seen in the 2016 photo are modelled; the others are ribbed like their wings.
- Which sides of the 1980 building are white and which ribbed is read from three photos; sides that none of them shows
  are ribbed.
- The round block's outer ring at 10.4-10.8 (on part of the south and west, from the laser) and the ring roofs at
  13.3-13.5 north and east of the drum are folded into the neighbouring parts.
- The office fins are drawn as flat plates of one angle; the real ones are shaped and their angle may vary.
- The purpose of the court (8.8) between the halls.
- No interiors; doors are closed.
