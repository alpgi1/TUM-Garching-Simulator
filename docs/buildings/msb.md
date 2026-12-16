The autumn model now follows David Bonello’s public eastern view of the annex (NavigaTUM 5701, CC0). See [coverage and references](city-details.md).

# Munich School of BioEngineering (MIBE, building 5701)

Boltzmannstraße 11, between the Interim Audimax (south-west), the U6 exit C and Galileo (east). NavigaTUM 5701, now
"Munich Institute of Biomedical Engineering (MIBE)", formerly IMETUM (central institute for medical engineering), ZIMT and
MSB. Two three-storey flat-roofed blocks joined by a low link, with a round one-storey annex at the east end that carries a
roof terrace. Turned about 8.1 degrees clockwise from the grid.

| Part | What | LoD2 |
|---|---|---|
| West block | about 30 x 30 m, three storeys, roof plant in the middle | `5284429` (with the link) |
| Link | a low passage with a rounded white roof between the blocks | the east tongue of `5284429` |
| East block | about 51 x 30 m, three storeys, a long plant housing on the roof | `5284430` |
| Round annex | a one-storey half round at the east end with a roof terrace | part of `5284430` |

LoD2 gives the whole of `5284430` one height (9.1 m), according to the earlier inventory. The current pack has a separate terrace roof at 10.22 m.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022, tile 698_5349 (Bayerische Vermessungsverwaltung) | outlines, heights, roof plant, the annex | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | roof coverings, terrace, roads | CC BY 4.0 |
| OpenStreetMap (way 179243756 and its building parts 1582482711-14) | address, storeys, part heights | ODbL |
| NavigaTUM, building 5701 | names, 204 rooms | reference only |
| Panoramax photo 6e0ba14b-fca8-4ff4-aeca-2782e6f010d9 (2021-09-29, iPhone XR, collection 8f5263ba...) | the south facade of the east block, behind trees | CC BY-SA 4.0 |

## Facts (from the sources)

- University building of the TUM with three storeys (OSM), 204 rooms (NavigaTUM). Building parts in OSM: both blocks
  three storeys; the round annex 5 m high; the link 4 m high.
- Architect and year: not found.

## Measurements

World metres: x east, z south, y above 470 m. Ground 4.9-5.0 all round.

- **West block**: LoD2 outline (65.5, -98.9) (66.6, -106.5) (68.1, -106.3) (69.5, -116.1) (98.9, -111.9) (97.5, -102.4)
  (108.9, -100.7) (107.7, -92.6) (96.4, -94.3) (95.0, -84.7) (65.6, -88.9) (67.0, -98.7), with a 1.5 m step in the west
  wall and the link on the east. Roof 13.9-14.0, parapet 14.3 (9.3 m above the ground: three storeys of about 3.1 m).
  Roof plant in the middle, x 68.6-87.6, z -109.6 to -91.6, up to 18.1: a long louvred housing (light blue-grey) along the
  frame's east axis at z about -99 to -96 with ducts and boxes round it.
- **East block**: corners from the laser (110.3, -111.7) (161.4, -104.4) (157.2, -74.3) (106.0, -81.6); roof 13.9-14.0,
  parapet 14.3. Plant: a long louvred housing x 115-152, z -97 to -89 (it follows the frame), tops 15.8-17.7; small fans
  and boxes at 15.5-16.
- The laser roof edges lie about 1-2 m outside the LoD2 lines on the north and south sides of both blocks (at x 134 the
  roof spans z -108.3 to -78.5, LoD2 -106.9 to -79.1; at x 82 z -116.5 to -85.5, LoD2 -114.3 to -86.6). Either the upper
  storeys overhang the ground-floor wall or LoD2 is simply off; the photo below does not settle it.
- **Link**: x 97-107, z about -101 to -94, roof 9.5 (4.5 m above the ground); on the aerial photo a white, rounded roof
  (a barrel or a curved canopy), trees on both sides.
- **Round annex**: at the east end of the east block, a half round of about 10 m radius centred near (160.5, -89),
  reaching x 171 and z -99 to -80.5. Roof terrace at 10.0 (5 m above the ground, matches OSM), edged by a ring whose top
  is 12.8-13.2 (a wall or a railing screen about 3 m high, white on the photo; unsure). On the terrace: paving with shrubs
  along the curved edge and some red-orange furniture.
- **Grounds**: a service road loops round the round annex (asphalt, a turning circle, x 160-182) with cars parked on it;
  perpendicular parking along the south side of the west block (about (83, -73)) and north of the east block (about
  (169, -121)); paved paths on the north and south. A lawn with trees south of the east block. The "Riedmair" café
  container at (181.8, -105.7), outside the dossier.

## Photo inventory

| Photo | Where from | Shows |
|---|---|---|
| [5701_0](https://nav.tum.de/cdn/lg/5701_0.webp), David Bonello (CC0) | east | warm masonry, pale window frames, dark projecting name band, masonry parapet and metal trellis |
| Panoramax 6e0ba14b (2021-09-29) | (144, -33), heading 10 | the south facade of the east block from 47 m behind a row of trees: a ground floor of light grey concrete blocks with a few small square windows and doors, a white band, then two storeys of long window ribbons with white frames and light grey spandrels; parked cars along the facade; Galileo at the right edge |
| Panoramax fb81b015 (same sequence) | (143, -31), heading 15 | the same view one step back |

See [planting](planting.md) for the corresponding June 2022 Commons photograph of the trellis in leaf.
No verified view of the north side or west block was found.

## Modelling plan

One model `msb` replacing `5284429` and `5284430`. Walls from `FOOT`, everything in the 8.1 degree frame.

- **Blocks**: two `block`s to 14.3 (roof 13.95). Ground floor: a new surface `msbBlock` (light grey concrete blocks, a
  `panel` pattern of about 0.4 x 0.2 m) with small square windows; a white band (`white`) at about 8.0; upper two storeys:
  window ribbons (`ribbon` with a 3.1 m storey, white frames) on light grey spandrels (`greyPanel`). About 1,400
  triangles for both blocks with the step and the plinth line.
- **Roof plant**: two long louvre housings (`louvre`, light blue-grey) as `box`es with ducts as `tube`s and a few fans.
  About 600.
- **Link**: a `block` to 9.5 with a rounded `roof` in `white`, glass sides (`glassDark`). About 200.
- **Round annex**: a `wall` with `round` (24 segments) to 10.0 in `msbBlock` with ribbon glazing, a `slab` terrace in
  `plate`, a masonry parapet to about 11.7 and the trellis to 13.0. About 500.
- **Ground** (`m.ground`): the turning circle and parking bays (`asphalt`), paths (`slabs`).

Total about 2,700 triangles. Moderate; the open questions are the overhang and the round annex.

New surfaces: `msbBlock` (light grey concrete block). No new texture strictly needed.

## Left out or unsure

- The west block and north faces are still inferred. A circle fit to eleven annex chords gives centre (162.45, −88.94) and radius 8.85 m.
- Whether the upper storeys overhang (laser roof edge outside the LoD2 lines).
- The 3 m silhouette includes both parapet and trellis. Their relative heights are estimated from 5701_0.
- Architect and year of construction.
