The autumn model now carries the metal and brick south elevation and raised roof housing. See [coverage and references](city-details.md).

# Rechenzentrum Garching (MPCDF, building D2B)

The data centre of the Max Planck Computing and Data Facility (MPCDF, until 2014 "Rechenzentrum Garching der
Max-Planck-Gesellschaft", RZG), building D2B on the site of the Max Planck Institute for Plasma Physics (IPP), east of
the campus centre, Gießenbachstraße 2. Private, fenced IPP grounds. A plain single-storey box with two basement levels,
turned about 13 degrees clockwise from the grid, built against the IPP office building D2A on its north side.

| Part | What | LoD2 |
|---|---|---|
| South hall | the south part of D2B, roof 12.3 | `8486668` ("Rechenzentrum Garching") |
| East annex | a low strip along the east side | `8486872` ("Rechenzentrum Garching") |
| North hall | the north part of D2B, roof 11.6 | inside `5284478` ("D2A"), whose south half it is |

So LoD2 and OSM split the complex differently: OSM way 28260003 (D2B) runs from z 18.5 to 65, LoD2 `8486668` only from
z 44.5 to 66.2, and LoD2 `5284478` ("D2A") covers both the real D2A (z -8.5 to 25) and the north half of D2B. A model of
D2B must take over the south half of `5284478` or be built together with D2A. D2A itself (`5284478`, `41731377`) and D2
(`5284485`) belong to the IPP group and are not part of this dossier.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022, tile 698_5349 (Bayerische Vermessungsverwaltung) | outlines, roof heights, plant | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | roof coverings, plant, paths | CC BY 4.0 |
| OpenStreetMap (way 28260003 with names, operator, levels, note on D2/D2A/D2B) | name, parts, levels | ODbL |
| mpg.de "Max Planck Computing and Data Facility (MPCDF)" | history | reference only |

## Facts (from the sources)

- Operator MPCDF, the central computing and data facility of the Max Planck Society; founded about 1960/61 as the
  computing centre of the IPP, renamed MPCDF in 2014. The offices are in D2 and D2A; D2B holds the computer halls
  (OSM note). OSM: one storey above ground, two below, "start_date 1960" (the institution, not necessarily this
  building).
- Architect and building year of D2B: not found. A new MPCDF data centre is planned in Martinsried, not here.

## Measurements

World metres: x east, z south, y above 470 m. Ground 5.0-5.3 on the west and north, 5.2-5.7 on the south, 4.8 at the
south-west corner. Walls turned about 13 degrees (the south edge runs from (358.7, 60.2) to (384.7, 66.2)).

- Outline of D2B (OSM, matches the laser within about 0.5 m): (368.4, 18.5) (394.4, 24.6) (391.2, 39.2) (395.9, 40.3)
  (392.0, 57.7) (387.2, 56.6) (385.3, 65.0) (359.2, 59.3) (361.4, 49.3) (358.4, 48.6) (359.5, 44.0) (362.2, 44.5);
  about 26 m wide and 45 m long. North of z about 25 it adjoins the higher D2A (roof 15-15.8 with chillers up to 17.5).
- North hall (z about 25 to 47 at x 375): flat roof at 11.6, light membrane with rust-coloured stains on the aerial photo;
  a parapet at 12.8-12.9 on the east edge (x 391-392).
- South hall (z about 47 to 64 at x 375): flat roof 12.2-12.4, rising slightly to the south, parapet 12.9 round the edge;
  light grey on the aerial photo with four small roof lights near the south edge and two near the west edge. The LoD2
  footprint `8486668` matches it: (358.7, 60.2) (362.3, 44.5) (388.2, 50.5) (384.7, 66.2).
- Plant box on the joint between the halls: x 367.9-381.6, z 46.4-53.9 (in the grid, the box is turned like the
  building), mostly at 15.2-15.3 with parts to 16.8; a dark blue-grey top (louvres or glass) on the aerial photo.
- East annex (`8486872`): x 387-395.6, z 39.6-58.6, flat top 8.5-8.6 (9.4 at most), white or translucent roof panels on
  the photo; it fills the step in the east wall between z 40 and 57.
- West side: a porch or entrance box at x 358.9-362.1, z 43.9-49.9, top 9.4 (the bump in the OSM outline); north of it a
  low strip at 8.0-8.7, x 360.6-365.6, z 28-40, dark blue on the photo (a canopy or a covered ramp, unsure).
- Grounds: lawn all round; a paved path along the west side at x about 350-355 and a diagonal path east of the building
  (x 395-405); a footway (OSM) along the south side. Single trees south and south-west.

## Photo inventory

The [public south view](https://commons.wikimedia.org/wiki/File:Garching_campus_D2B_MPCDF.jpg) by JiriMatejicek (2022, CC BY-SA 4.0)
shows a silver upper skin, blue end panels, a buff lower wall and green lettering. The aspect agrees with the
surveyed south edge and low east annex. The panel widths and lettering are estimates.

## Modelling plan

One model `mpcdf-d2b` replacing `8486668`, `8486872` and the south half of `5284478` (or, better, one IPP model with D2A).

- Two flat `block`s (north to 11.6, south to 12.3) with a 0.6 m parapet, silver panels over a brick base
  and few windows (a computer hall); the plant box as a `block` in `louvre`; the east annex and the west
  porch as small `block`s; the roof lights as `box`es. Roofs `bitumen` (north) and `gravel` or `plate` (south).
- About 800 triangles before signs and the brick pattern.

New surfaces: none expected.

## Left out or unsure

- Window and door placement outside the photographed elevation.
- The split with D2A: where exactly the D2A wall stands at z 18.5-25 (the laser shows the step at z about 25, OSM at
  18.5-24.6).
- The strip on the west side at 8.0-8.7 (canopy, ramp or pipe bridge).
