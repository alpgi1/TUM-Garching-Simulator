The autumn model follows Frank Elsinga’s east elevation (NavigaTUM 5620, CC0). See [coverage and references](city-details.md).

# Interim Audimax (Interimshörsäle I)

A temporary lecture hall building north of the Mathematics and Informatics building (MI), Boltzmannstraße 5, NavigaTUM
"interims-i". Deubzer König + Rimmel Architekten, Munich, handed over in October 2011. A plain two-storey box of timber
with a black-glazed board facade, two raked lecture halls inside, turned 8 degrees clockwise from the grid like MI.

| Part | What | LoD2 |
|---|---|---|
| Hall building | the whole building, flat roof, height 10, eave 8.6, ground 5.1 | `52738490` |

Not in LoD2: the raised roofs of the two halls and the plant on the roof, a small technical box north of the building.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022, tile 698_5349 (Bayerische Vermessungsverwaltung) | outline, roof levels | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | roof coverings, surroundings | CC BY 4.0 |
| Baunetz Wissen, "Interims Audimax der TU München in Garching"; world-architects, "Interims-Audimax TU München"; Bavarian building ministry leaflet "Holzbau Interimshörsäle TU München" | facts below | reference only |
| OpenStreetMap (way 104255082 and entrances, toilets, paths) | name, address, material, colour, main entrance | ODbL |
| Commons "TUM-FMI.jpg" (CC0, already in the scratch folder `photos/5b/interim-audimax/`) | the corner at dusk | CC0 |

## Facts (from the sources)

- Built by the Free State of Bavaria for the growing number of TUM students, planned and
  built in about nine months on about 60 % of the usual budget; meant to last 10-20 years. Planning December 2009, start
  November 2010, handover October 2011. Usable area 860 m², gross floor area 1,290 m², 8,500 m³, total cost 3.65 M euro.
- Two lecture halls with 479 and 288 seats (over 700 together).
- Timber skeleton filled with timber-frame walls. Facade: spruce boards with a black glaze (so that the four sides do not
  weather unevenly), fixed on a substructure of wave-cut laminated veneer lumber; the grid lets the substructure shift by
  one module, so the boards form a gentle wave.
- OSM: two storeys, height 10 m, material wood, colour black, roof light grey (#D8D7D7).

## Measurements

World metres: x east, z south, y above 470 m. Frame centre (86.1, -22.65), 8 degrees.

- Outer corners: NW (73.0, -39.1), NE (103.4, -34.9), SE (99.3, -6.1), SW (68.9, -10.4); 30.7 x 28.4 m. The LoD2
  footprint agrees within 0.4 m.
- Ground 4.9-5.1 on the west and north, 5.1-5.5 on the east, 5.2 on the south.
- Parapet (a light rim about 1.5 m wide round the roof edge) at 15.1, i.e. 10 m above the ground. Main roof 13.5-13.6,
  light grey.
- Inside the rim a second light ring at 15.1 (a parapet or walkway) encloses the hall zone: x about 72-90, z -36 to -14,
  with a bay to the east at x 90-98, z -30 to -20 that holds roof plant.
- Two raised roof fields inside it, light blue-grey ribbed metal with dark cross bands (roof lights or vents) on the aerial
  photo, tops 16.4-17.0: north field about x 76-88, z -31 to -27; south field about x 74-88, z -26 to -21. They are
  probably the roofs over the two halls; which is the large hall is not known.
- A few small white boxes on the roof (hatches or fans) near the corners.
- Main entrance (OSM) on the east side at (100.7, -16.8); toilets inside near the east wall.
- North of the building at about (80-87, -46 to -42) a small white box about 7 x 4 m, top about 7.5 (2.5 m high), with
  five dark squares on the roof (a ventilation unit, unsure); a path along z -44.
- South: lawn falling to a detention basin with tall shrubs at about (77-90, -5 to 1); paths on the west (x about 67) and
  south-west.
- East: concrete footways and a row of benches (wood and concrete) along x 110-113, bicycle stands at (111.4, -34.4).

## Photo inventory

| Photo | Where from | Shows |
|---|---|---|
| [5620_0](https://nav.tum.de/cdn/lg/5620_0.webp), Frank Elsinga (CC0) | from the southeast | horizontal black boards, one long upper band with eleven large panes, central glazed entrance bank |
| "TUM-FMI.jpg" (CC0, a 2 December, year not given) | from the MI forecourt, the building at the right edge, close | black board facade with a slight vertical wave, a band of large windows with thin dark mullions on the upper storey reflecting the sunset, flat top with a thin edge |

The Panoramax sequence of 2021-09-29 (collection 8f5263ba..., photos 9c3de5eb to 1deb4f32) passes 46-54 m east of the
building at x 116-140, z -21 to 13, but every photo faces north-east (azimuth 18-46) and the building lies at a bearing
of 270-320: it is not in the frame. NavigaTUM 5620 provides the east elevation. ArchDaily ("Interims Audimax / Deubzer König +
Rimmel Architekten", 2012) and world-architects have additional photographs of the building.

## Modelling plan

One model `interim-audimax` replacing `52738490`.

- Walls: a `block` 30.7 x 28.4 m to 15.1 with a new surface `audTimber`: near-black (about #1b1a18), slightly warm, matte,
  a `rib` pattern of horizontal boards on a 0.12 m course; the wave can be a slow sine in the colour or a normal tilt with a
  period of a few metres. Windows: large panes in `glassDark` with thin dark frames on the upper storey (mapped from 5620_0), a glazed entrance in `glassDoor` on the east side.
- Roof: the main roof `slab` at 13.55 in `bitumen` or `gravel`, the rim at 15.1 in `whiteSteel`, the inner ring, the two
  raised hall roofs as `block`s to 16.4-17.0 in `ribLight` with dark bands, the plant as `box`es.
- Ground: the technical box north, the bench row and the paths (`m.ground`).

About 1,200 triangles. Easy; the only risk is that a black box looks like a hole in the scene: the timber needs a little
sheen and the wave to read as material.

New surfaces: `audTimber`. No texture needed; a timber texture would help but is not required.

## Left out or unsure

- The window pattern on the north and west walls remains uncertain.
- Whether the two raised roof fields are the hall roofs and which hall is which.
- The building is temporary; its future (and that of the paths round it) is not known.
