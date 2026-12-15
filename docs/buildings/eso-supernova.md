Status: modelled by hand in batch 5c.

Model: `tools/models/esosupernova.mjs` (about 15,800 triangles), materials `esosupernova*` in `src/look/kitmaterials.js`.
It replaces LoD2 `DEBY_LOD2_107614221` and `DEBY_LOD2_107614358`.

# ESO Supernova Planetarium & Visitor Centre

LoD2 `DEBY_LOD2_107614221` (the building) and `DEBY_LOD2_107614358` (the entrance canopy). OSM way 390322530
(building:colour brown, building:material metal, height 17.4, 3 levels). On the ESO site, south and south-west of
the old ESO headquarters. The landmark of the southern part of the campus.

Two round cores, each wrapped in a spiralling, bulging metal shell; the two shells touch at a glazed waist and are
twisted against each other. The west core is dark and holds the planetarium, the east core is bright and carries a glass
dome over the exhibition. Visitors walk on the roof (a timber deck at about 19 around the glass dome, green roofs
elsewhere), but they reach it from inside: no ramp or stair leads up from the ground, so in the model the roof is out of
reach.

## Facts (from the sources below)

- Architects Bernhardt + Partner, Darmstadt. Structural engineers Bollinger + Grohmann. Built 2013-2018, completed April
  2018, opened 26 April 2018. Given by the Klaus Tschira Stiftung; ESO and HITS run it together. DGNB Gold.
- Reinforced concrete: two cores, each an inner and an outer shell, joined by spiral ramps; four floors including a
  basement. Gross floor area 7,307 m², usable 4,980 m², volume 30,026 m³, exhibition 2,192 m².
- Planetarium dome 14 m across, 109 seats, tilted, the largest tilted 360° dome in Germany.
- The skin is about 1,400 different 4 mm aluminium panels (Heinze), made by Frener & Reifer. The curved facade has bulges
  that hold narrow windows. The concrete shells were cast in about 700 unique formwork elements.
- The bright core carries a glass dome of about 16 m, the "star roof".

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022, tiles 698_5349 (Bayerische Vermessungsverwaltung) | shell outlines, lip heights, profiles, roofs, court | CC BY 4.0 |
| DOP20 aerial photo 2025, 20 cm (same) | roof surfaces, deck, dome, vents, paving | CC BY 4.0 |
| ESO image archive (cdn.eso.org), see the photo list | colours, panels, glazing, entrance, roof terrace | CC BY 4.0, credit ESO |
| supernova.eso.org (about, architecture); eso.org announcement ann16040 | facts | facts only |
| bollinger-grohmann.com project page; heinze.de object 12769677 | structure, skin | facts only |
| OpenStreetMap | entrance node, flagpoles, paths | ODbL |

Photos are reference only; none is in the repository. **Panoramax has no photo of this building** (bounding-box search
2026-12-14: none within the ESO site; the only campus sequence lies far to the north).

## Measurements

World metres: x east, z south, y above 470 m. Angles are compass degrees (0 north, clockwise) around each core's centre,
as `polar()` in the kit uses them.

### Centres

| | centre | how found |
|---|---|---|
| West core (dark, planetarium) | (174.32, 418.05) | circle fit to the inner drum wall, radius 12.54, rms 0.07 |
| East core (bright, glass dome) | (199.95, 410.2) | circle fit to the dome above y 20.45 (contour radius 6.63, rms 0.31); matches the dome centre on the aerial photo (199.85, 410.15) |

The two centres are 26.8 m apart; the east core lies on a bearing of about 73 degrees from the west core.

### West core: drum and roofs

- Inner drum: radius 12.54, roof 23.0-23.2, parapet about 23.3; green (sedum) roof with vent boxes and small skylights.
  Facing the ring roof the drum wall is dark grey panelling with glass doors, with a white overhanging cornice.
- Ring roof between the drum and the shell: 19.1, rising to 19.5-19.8 at the shell's lip.

### East core: dome and deck

- Glass dome: base radius about 8.25 (16.5 m across), on a light upstand ring (beige, top 19.7-19.9). Apex 21.8, so a
  flat spherical cap of about 17 m radius. Triangulated blue glass; a stainless mesh railing round it.
- Timber deck (grey boards) at 19.0-19.2 around the dome and across the waist to the west core. A green roof ring north
  and east of the dome.
- Four white vent boxes at about (192.5, 403.6), (207.4, 404.0), (208.5, 417.4), (194.1, 421.0), top 20.2-20.4 (laser,
  points within 1 m of each); low round cowls on them. Two single returns at 22.6 near (205.2, 401.2) and (209.7, 414.0)
  are thin masts (left out).

### Shell lip and outline

The lip (top edge of the shell) is not level: it rises and falls between 19.9 and 21.3. Each shell is made of spiral
segments: along a segment the radius grows clockwise, then drops at its end, where the next segment starts further in;
narrow vertical glazed slots fill the overlaps.

- Segment ends (radius drops), west core: about 9, 201, 222, 261, 291 and 336 degrees (noisy between 177 and 189).
- Segment ends, east core: about 48 degrees at (209.4, 401.7) and 126 degrees at (211, 418.2); small steps near 162 and 201.

The tables: *rim* is the highest point of the shell along the ray (outside the drum or dome), *lip* is the last point
with top above 17 (the edge of the roof seen from above), *outer* the last point with top above 9 (the widest part of the
shell, under the lip). Sampled on the 0.5 m survey grid; trees touch a few samples.

West core, around (174.32, 418.05). Between 50 and 100 degrees the west core meets the east core (the waist).

| deg | rim r | rim y | lip r | lip (x, z) | outer r | outer (x, z) |
|---|---|---|---|---|---|---|
| 310 | 15.4 | 21.1 | 17.6 | (160.8, 406.7) | 18.3 | (160.3, 406.3) |
| 320 | 15.7 | 21.2 | 18.3 | (162.6, 404.1) | 18.6 | (162.3, 403.8) |
| 330 | 15.9 | 21.2 | 18.8 | (164.9, 401.8) | 19.6 | (164.5, 401.1) |
| 340 | 16.3 | 21.2 | 18.1 | (168.1, 401.0) | 18.4 | (168.0, 400.8) |
| 350 | 16.3 | 20.9 | 16.5 | (171.5, 401.8) | 16.5 | (171.5, 401.8) |
| 0 | 16.3 | 20.5 | 17.8 | (174.3, 400.3) | 18.5 | (174.3, 399.6) |
| 10 | 14.8 | 20.0 | 15.4 | (177.0, 402.9) | 18.8 | (177.6, 399.6) |
| 20 | 15.2 | 20.1 | 16.0 | (179.8, 403.0) | 19.6 | (181.0, 399.6) |
| 30 | 14.9 | 20.2 | 17.4 | (183.0, 403.0) | (canopy) | |
| 110 | 14.6 | 20.2 | 18.0 | (191.2, 424.2) | 18.0 | (191.2, 424.2) |
| 120 | 13.9 | 19.8 | 15.5 | (187.7, 425.8) | 15.5 | (187.7, 425.8) |
| 130 | 13.7 | 19.9 | 15.1 | (185.9, 427.8) | 15.1 | (185.9, 427.8) |
| 140 | 14.3 | 20.2 | 17.5 | (185.6, 431.5) | 17.8 | (185.7, 431.6) |
| 150 | 16.4 | 20.3 | 18.1 | (183.4, 433.7) | 18.6 | (183.6, 434.2) |
| 160 | 17.1 | 20.7 | 18.3 | (180.6, 435.2) | 19.6 | (181.0, 436.5) |
| 170 | 17.6 | 20.9 | 18.9 | (177.6, 436.6) | 20.5 | (177.9, 438.2) |
| 180 | 18.2 | 21.1 | 19.6 | (174.3, 437.7) | 19.9 | (174.3, 437.9) |
| 190 | 18.8 | 21.3 | 20.3 | (170.8, 438.0) | 20.3 | (170.8, 438.0) |
| 200 | 15.9 | 21.0 | 19.6 | (167.6, 436.5) | 20.1 | (167.4, 437.0) |
| 210 | 17.7 | 20.6 | 19.5 | (164.6, 434.9) | 20.1 | (164.3, 435.5) |
| 220 | 17.7 | 20.4 | 18.8 | (162.3, 432.4) | 18.8 | (162.3, 432.4) |
| 230 | 16.2 | 20.1 | 17.6 | (160.8, 429.4) | 18.5 | (160.1, 429.9) |
| 240 | 16.9 | 20.1 | 18.8 | (158.1, 427.4) | 19.4 | (157.5, 427.7) |
| 250 | 17.2 | 20.1 | 19.8 | (155.8, 424.8) | 20.5 | (155.1, 425.1) |
| 260 | 17.7 | 20.2 | 20.9 | (153.8, 421.7) | 21.6 | (153.0, 421.8) |
| 270 | 16.1 | 20.8 | 19.5 | (154.8, 418.1) | 19.8 | (154.6, 418.1) |
| 280 | 17.9 | 20.7 | 19.5 | (155.1, 414.7) | 20.1 | (154.5, 414.6) |
| 290 | 15.1 | 20.6 | 17.0 | (158.3, 412.2) | 17.6 | (157.8, 412.0) |
| 300 | 15.4 | 20.9 | 17.0 | (159.6, 409.6) | 17.6 | (159.1, 409.2) |

East core, around (199.95, 410.2). Between 210 and 300 degrees it meets the west core. The rim at 330 and 30 degrees
(22.6) is a vent box, not the shell.

| deg | rim r | rim y | lip r | lip (x, z) | outer r | outer (x, z) |
|---|---|---|---|---|---|---|
| 300 | 13.6 | 20.0 | 14.6 | (187.3, 402.9) | (canopy) | |
| 310 | 13.6 | 20.1 | 13.6 | (189.5, 401.4) | (canopy) | |
| 320 | 10.8 | 20.4 | 15.3 | (190.1, 398.5) | 15.9 | (189.7, 398.0) |
| 330 | | | 15.4 | (192.3, 396.9) | 16.4 | (191.8, 396.0) |
| 340 | 13.8 | 20.5 | 15.6 | (194.6, 395.5) | 16.6 | (194.3, 394.6) |
| 350 | 14.0 | 20.7 | 15.6 | (197.2, 394.8) | 17.1 | (197.0, 393.3) |
| 0 | 14.0 | 20.8 | 15.6 | (199.9, 394.6) | 16.6 | (199.9, 393.6) |
| 10 | 14.0 | 20.7 | 15.9 | (202.7, 394.6) | 16.4 | (202.8, 394.1) |
| 20 | 13.9 | 20.5 | 15.6 | (205.3, 395.5) | 16.6 | (205.6, 394.6) |
| 30 | | | 15.5 | (207.7, 396.8) | 16.6 | (208.3, 395.8) |
| 40 | 14.0 | 20.4 | 15.5 | (209.9, 398.3) | 16.0 | (210.2, 397.9) |
| 50 | 10.5 | 20.4 | 13.1 | (210.0, 401.8) | 13.4 | (210.2, 401.6) |
| 60 | 12.0 | 19.9 | 13.4 | (211.5, 403.5) | 14.4 | (212.4, 403.0) |
| 70 | 12.9 | 20.0 | 13.6 | (212.8, 405.5) | 15.4 | (214.4, 404.9) |
| 80 | 13.0 | 20.1 | 14.0 | (213.7, 407.8) | 16.3 | (216.0, 407.4) |
| 90 | 13.4 | 20.1 | 14.5 | (214.4, 410.2) | 16.0 | (215.9, 410.2) |
| 100 | 13.4 | 20.2 | 15.0 | (214.7, 412.8) | 16.8 | (216.4, 413.1) |
| 110 | 14.1 | 20.5 | 15.6 | (214.6, 415.5) | 15.6 | (214.6, 415.5) |
| 120 | 14.1 | 20.7 | 15.9 | (213.7, 418.1) | 16.5 | (214.2, 418.4) |
| 130 | 12.9 | 20.1 | 14.0 | (210.7, 419.2) | 14.4 | (211.0, 419.4) |
| 140 | 13.4 | 20.3 | 14.8 | (209.4, 421.5) | 15.6 | (210.0, 422.2) |
| 150 | 13.8 | 20.5 | 15.6 | (207.8, 423.7) | 16.1 | (208.0, 424.2) |
| 160 | 14.3 | 20.5 | 16.8 | (205.7, 425.9) | 17.6 | (206.0, 426.8) |
| 170 | 14.8 | 20.6 | 16.0 | (202.7, 426.0) | 17.0 | (202.9, 426.9) |
| 180 | 15.6 | 20.8 | 16.8 | (199.9, 426.9) | 17.0 | (199.9, 427.2) |
| 190 | 15.1 | 19.5 | 16.5 | (197.1, 426.4) | 17.3 | (197.0, 427.2) |
| 200 | 13.1 | 20.1 | 14.6 | (194.9, 423.9) | 15.1 | (194.8, 424.4) |
| 210 | | 20.2 | 15.4 | (192.3, 423.5) | 15.4 | (192.3, 423.5) |

### Shell profile

Radial side views of the laser points (west core at 255, 330, 165 degrees; east core at 150 and 60 degrees) show the same
build-up everywhere:

- At the top a rounded shoulder: the roof edge (lip) turns down and outwards over about 1-1.5 m.
- Below it the facade leans outwards going down, so its widest line lies 0.5-2.5 m beyond the lip (the *outer* column);
  some segments are nearly upright (west 350 and 110-130, east 110 degrees).
- Where a segment overlaps the next, the lower band sticks out and forms a ledge: west core at 255 degrees y 17.2, at 330
  degrees y 18.3, at 165 degrees y 14.3; east core at 150 degrees y 17.8, at 60 degrees y 16.8.
- The facade foot at z 415: east side x 214.2-215, west side about x 153.8.

### Waists, canopy and entrance

- **North waist (main entrance).** Entrance node (OSM) at (182.6, 398.8). Flat canopy, LoD2 107614358, roof 10.8-11.2 (LoD2
  11.4): (176.9, 402.0) (177.3, 399.4) (182.5, 398.9) (187.1, 396.2) (190.1, 401.5) (183.6, 403.2). Above it a two-storey
  glazed curtain wall between the shells, about x 183-190. "ESO Supernova" with the ESO logo over the doors (photo BX-22).
- **South waist.** Full-height glazing about x 186-194, z 422-426, from about 3.0 (the sunken court) to 19.

### Ground around

- Ground north 6.0-6.6, east 5.6-5.9, west 6.2.
- **Sunken court along the south side.** Floor 2.9-3.0 at x 190-196, z 424-432, and 3.4 at z 434-439, rising as a grass
  slope to 6.0-6.1 by z 443 (at x 175 and x 192). LoD2's ground of 2.7 is this court. It gives the basement a glazed
  strip. White upright cylinders, about 3-4 m tall, stand in it (purpose not known).
- North-west: an asphalt turning circle at about (172, 375), radius 10-12, with a planted island and a border of setts.
  North-east: a curved asphalt drive. A concrete path rings the east and south sides. Areas of grass pavers (round holes).
  Five or more flagpoles on the north lawn, a bronze sculpture by the entrance, bollard lights.
- LoD2 107633356 (x 134-152, z 368-381, function 53001_1800, height 1.5) is at ground level in the laser: a flat structure,
  not a building. A small white panelled structure stands at about (148, 450).

### Colours and panels (read from the photos, not facts)

- Panels: warm champagne-bronze metallic; sunlit about #b5a292 to #c8b6aa, in shade #8d7d6c. Soffits under the overhangs
  dark.
- Panels about 1.2-1.5 m wide and one band (3.5-4.5 m) tall; the bands are separated by thin dark joints or slots, which
  follow the spiral rather than staying level.
- Narrow vertical windows sit in the bulges; glass reads about #3d495f.
- Deck #717077 (weathered grey timber; in the April drone photo it reads warmer, which the model follows); dome upstand
  #acad9d.

## LoD2 against the laser

- 107614221 is one flat prism, ground 2.7 + 20.7 = top 23.4, on a 45-point outline. The outline follows the laser within
  about ±2 m (median 0.25 m), but cuts the bulges and misses the overhang in places (up to 3.5 m, e.g. at (176, 400),
  (214, 407), (185, 431)). It has no shells, no ring roof, no deck, no dome, no drum and no sunken court; its top is the
  drum's roof, 2-3 m above the rest.
- 107614358 (canopy) is right in outline; its top 11.4 is 0.2-0.6 m high.

## Photo inventory

ESO image archive, `https://cdn.eso.org/images/screen/<id>.jpg`, CC BY 4.0, credit ESO. Positions are estimated from what
the photo shows (see "Same-angle checks"); none is solved with `pose.mjs`.

| id | shows | from |
|---|---|---|
| BX-22-CC | north side: entrance, canopy, lettering, flags, drive, grass pavers | north, ground level |
| BX-01-CC2 | south waist glazing, sunken court, white columns | south, at the court |
| BX-25_CC | panel detail, overhang, dark soffit | close |
| BX-35-CC, upr_IMG_5603-CC | roof deck, glass dome, mesh railing; view north-east to the old headquarters | roof |
| upr_IMG_5794-CC | south-west close-up at the sunken court | south-west |
| upr_IMG_5600-CC | facade and panels | ground level |
| upr_kh9a1127-cc-crop | whole building from the south-west field (November 2017) | south-west |
| 20180422-DJI_0040-CC | drone from the north looking south; the 2013 extension behind | north, high |
| DJI_0009-CC | near top-down of the whole ESO site, north roughly up | above |
| potw1810a | from the roof of the old headquarters looking south-west | north-east, high |
| potw2443a | night view from the north-east, raised | north-east |
| 2018_04_17_es_moon-venus_4-cc | evening silhouette | west |

Commons (not downloaded, titles from `photos.md`, all CC BY 4.0 ESO): "Panorama of ESO Supernova (PANO0001 PANO0021-21-images-CC).tiff",
"Supernova from above (20180422-DJI 0040-CC).tiff", "A Supernova in progress! (dji 0100-cc).tiff" and its siblings
(0102, 0104, 0110, 0111, 0123, 0149-0205: drone views during construction, useful for the shell structure), "Panelling the
Supernova (20170904 144422-CC).tiff", "Building the Star-roof (160420-ZAG-91-CC).tiff", "Constructing the Star-roof
(160225-ZAG-10-CC).tiff", "Follow the grey brick road (20170824 093854-CC).tiff". The "foto-150616-…" titles ("takes its
place", "keeps things green", "nearly ready to go", "in detail") are dated June 2015, before the shell stood: probably
renderings; check before using them.

## How the model is built

Everything is drawn from the laser points and the aerial photo, checked against the photos.

**Plates.** Each plate is a profile lofted along a spiral round its core's centre: at compass angle `a` it stands at radius
`r(a)` (linear in `a`), so it grows clockwise and drops back at its end, where the next plate starts further in. Two
kinds of plate, both from the radial side views of the laser points:

- *Upper plates* (the top band, out of reach, `thin`): the inner face stands on the roof (19.1) 1.2 m inside the rim,
  the top strip rises 0.5 m outwards to the rim at `y(a)`, then a rounded shoulder leans out 0.95 m over the first
  2.8 m down; a dark soffit closes its foot 3.1 m below the rim (the ledges in the laser points at 17.0-18.3).
- *Lower plates* (solid): from a ledge just under the upper band's foot the plate leans out to its widest line at y 11,
  then turns in to its foot 1.1 m inside the bulge (the ground is seen 1.1 m under the overhang). Dark joints at 14.6 and
  10.2 split it into three bands (photos). The upper two lap like shingles: each leans out 0.32 m more towards its lower
  edge, which stands proud of the band below over a dark step (photos: the bands' edges read strongly). Where a lower plate ends above the ground (west core 137-205 degrees, at
  5.7) a dark soffit closes it over a glazed basement storey on the sunken court.

Where a plate's end stands proud of its neighbour, its end is closed by a dark glass slot (`esosupernovaSlot`): the
narrow glazed slots of the photos. A dark wall inside each core (radius 12.6 west, 11.4 east) closes every gap.

Fits to the rim (highest point per ray) and to the widest line (last point above 9 m), 1-degree rays, rms 0.1-0.4 m.
`a0`-`a1` is the arc drawn, a little longer than the measured plate where it runs on hidden behind its neighbour.

| core | band | a0-a1 | r(a) | rim y(a) |
|---|---|---|---|---|
| west | upper | 141-199 | 16.36 at 146 to 18.97 at 196 | 20.37 to 21.44 |
| west | upper | 195-222 | 16.30 at 200 to 18.40 at 220 | 21.01 at 201 to 20.51 at 220 |
| west | upper | 218-291 | 16.41 at 225 to 18.28 at 288 | 19.82 to 20.85 |
| west | upper | 287-343 | 15.23 at 293 to 16.07 at 336 | 20.83 to 21.26 |
| west | upper | 339-373 | 16.60 at 341 to 16.66 at 368 | 21.29 to 20.21 |
| west | lower | 137-179 | 18.01 at 137 to 20.83 at 177 | foot 5.7 |
| west | lower | 175-205 | 20.17 | foot 5.7 |
| west | lower | 203-220 | 20.17 | |
| west | lower | 216-263 | 17.85 at 223 to 21.75 at 261 | |
| west | lower | 259-291 | 20.34 at 265 to 20.19 at 289 | |
| west | lower | 287-339 | 17.22 at 293 to 19.93 at 337 | |
| west | lower | 335-380 | 18.40 at 341 to 18.86 at 368 | |
| east | upper | 308-406 | 13.85 at 304 to 14.05 at 404 | 20.7 at 366, falling 0.00018 per degree² |
| east | upper | 42-126 | 11.85 at 50 to 14.38 at 123 | 19.75 to 20.59 |
| east | upper | 122-187 | 12.56 at 128 to 15.67 at 183 | 20.10 to 20.82 |
| east | lower | 299-406 | 16.6 | |
| east | lower | 42-105 | 14.05 at 50 to 16.88 at 103 | |
| east | lower | 101-128 | 15.85 at 105 to 16.77 at 126 | |
| east | lower | 124-168 | 14.63 at 130 to 18.14 at 167 | |
| east | lower | 164-201 | 17.24 | |

The upper and lower plates end at different angles (west upper 198, 222, 290, 338, 10; lower 178, 218, 262, 290, 338,
10; east upper 46, 126, 186; lower 46, 104, 128, 168, 200): this is the twist of the skin.

**Waists.** North: a band of the skin spans between the cores, lip 20.1 at z 404.3, its foot sloping out to 17.3 at
z 403 (laser); glass below it down to the canopy (11.2). The canopy follows the aerial photo's outline (tip at 186.6,
396.5), top 11.2, a light soffit at 10.0, a 1.2 m fascia with "ESO Supernova" and the logo at its east end (photo
BX-22). Under it the entrance glass on the LoD2 line z 402.9 with two pairs of closed doors. South: band lip 20.05, glass
on the LoD2 line from the court (2.85) to 18.6, a light band across it at the first floor (5.75-6.35, photo BX-01).

**Roofs** (all `thin`; out of reach): the deck at 19.1 between and around the cores, sedum on the west core's ring
(140-335 degrees) and round the dome (north, east and south); the round glass pavilion on the west core (radius 12.3,
glass 19.1-22.55, a light cornice to 23.3, a green roof rising from 22.8 at the edge to 23.2, six boxes and skylights);
the star roof (a light upstand at radius 8.6 to 19.85, a glass cap of base radius 8.25 and apex 21.85, a sphere of 18.0 m
radius, five rings of 30 facets); four vent boxes; stainless railings with mesh (1.1 m) inside the waist bands, along
the deck's plates and round the dome's deck side.

**Ground and around.** A panel-faced plinth along the south-west foot from (150.6, 420.2) to (163.4, 437.3), top 7.65,
1.8 m wide at its north end and 0.9 m at its south end (aerial photo), with a terrace at 6.8 between it and the shell
(laser). Three white cylinders (radius 0.32, 4.4-4.9 m tall) stand in the sunken court. Footprint (for the map): the
lower plates' feet, the basement glass and the waist glass lines. Ground: a gravel strip along the shells' feet where
they reach the ground, light slabs in the sunken court, paving under the canopy.

## Same-angle checks

Rendered with `tools/check/views.mjs` (`go` poses below; positions set by eye, not solved). Comparison images are kept
out of the repository.

| photo | pose | matches | still differs |
|---|---|---|---|
| DOP20 crop x 145-225, z 385-450 | `go [185, 417.5]`, h 400, pitch -89.99, fov 9.29, 800x650 | both shells' outlines, the waists, dome, pavilion ring, deck, vents, court | the photo's west ring roof is darker and narrower; the pavilion roof has an inner ring that is not modelled |
| BX-22-CC (north, dusk) | `go [172, 366]`, h 1.6, yaw 152, pitch 8, fov 65 | east core left, waist glass, canopy with lettering, west core right with its slot | the photo is wider and lit at dusk; its canopy reads as a light band in front of the glass |
| 20180422-DJI_0040-CC (drone, north) | `go [205, 345]`, h 48, yaw 195, pitch -30, fov 38 | massing, the twisted bands and their lapped edges, dome, pavilion, vents, timber deck | the pavilion's glass is darker in the photo and its roof red-brown (April); the photo's panels shine more in the low sun |
| upr_kh9a1127-cc-crop (south-west field) | `go [160, 478]`, h 1.7, yaw 17, pitch 10, fov 50 | shell bands and ledges, the plinth at the left, the south waist glass | the photo's upper plates step out more sharply at their ends |
| BX-01-CC2 (south court, fisheye) | `go [192, 462]`, h 4, yaw 0, pitch 12, fov 65 | basement glass under the west core, court, white cylinders, first-floor band | the real waist glass is narrower at the top, where the shells nearly meet |

Player views: `play [181, 390]` yaw 170 (the entrance and the lettering), `play [150, 440]` yaw 45 (the plinth).

Walk checks after the full bake: `npm run check:walk -- --model esosupernova --runs 300` and
`npm run check:walk -- random --runs 200 --seed 2` both end with "no problems"; so does `npm run check:map`.

## Left out or unsure

- The segment ends come from 1-degree laser fits; where a plate runs on hidden behind its neighbour its true end is a
  guess.
- The panel size (1.45 m) and the joint heights are read from photos at an unknown scale.
- The purpose of the white cylinders in the sunken court, and of the plinth and terrace on the south-west.
- The roof is out of reach: visitors get there from inside, which the model has no way to show.
- No interior; the glass shows the shader's rooms only. The narrow windows in the bulges are left to the slots.
- Panoramax has no photo of the building; all photos are ESO's (dusk and drone views mostly).
