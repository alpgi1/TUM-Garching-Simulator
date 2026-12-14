Status: researched in batch 5b for a later wave; not modelled yet.

# ESO Supernova Planetarium & Visitor Centre

LoD2 `DEBY_LOD2_107614221` (the building) and `DEBY_LOD2_107614358` (the entrance canopy). OSM way 390322530
(building:colour brown, building:material metal, height 17.4, 3 levels). On the ESO site, south and south-west of
the old ESO headquarters. The landmark of the southern part of the campus.

Two round cores, each wrapped in a spiralling, bulging metal shell; the two shells touch at a glazed waist and are
twisted against each other. The west core is dark and holds the planetarium, the east core is bright and carries a glass
dome over the exhibition. The roofs are walkable: a timber deck at about 19 around the glass dome, green roofs elsewhere.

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
- Four white vent boxes at about (193, 404), (207, 404), (209.5, 418), (194, 421), top about 22.6; round steel cowls.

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
- Deck #717077 (weathered grey timber); dome upstand #acad9d.

## LoD2 against the laser

- 107614221 is one flat prism, ground 2.7 + 20.7 = top 23.4, on a 45-point outline. The outline follows the laser within
  about ±2 m (median 0.25 m), but cuts the bulges and misses the overhang in places (up to 3.5 m, e.g. at (176, 400),
  (214, 407), (185, 431)). It has no shells, no ring roof, no deck, no dome, no drum and no sunken court; its top is the
  drum's roof, 2-3 m above the rest.
- 107614358 (canopy) is right in outline; its top 11.4 is 0.2-0.6 m high.

## Photo inventory

ESO image archive, `https://cdn.eso.org/images/screen/<id>.jpg`, CC BY 4.0, credit ESO. Positions are estimated from what
the photo shows; none is solved with `pose.mjs` yet.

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

## Modelling plan

One file, `tools/models/supernova.mjs`, in the style of `mw.mjs`. About 12,000-18,000 triangles.

1. **Shell segments.** Per core a list of segments `{ a0, a1, r0, r1 }` (start and end angle, radius at both ends) taken
   from the lip table and the segment ends above: six for the west core, four for the east. Each segment is a spiral
   path (`polar(cx, cz, r0 + (r1 - r0) t, a0 + (a1 - a0) t)` at 3-degree steps) built as two or three stacked `wall` bands
   with `round: true`: the main band from the ground to the shoulder, leaning outwards going down (negative `lean`, about
   1-2 m over 13 m), then one or two short bands that turn inwards to the lip. The top is a function: the lip height
   interpolated from the table by angle. Where segments overlap, the next segment starts 1-2 m further in; fill the
   overlap with a narrow upright strip of dark glass.
2. **Panels.** A new surface `bronzePanel`: panel pattern about [1.3, 4.0, 0.02], colour about #b8a594, metalness about
   0.6, roughness 0.35-0.45, thin dark joints. Dark soffit under each shoulder (`darkSteel` or a dark `seamDark`).
   Narrow windows as `openings` in the main band, a few per segment, in the bulges.
3. **Cores.** West: drum `wall` (radius 12.54, closed) from the ring roof to 23.2 with a white cornice and parapet; sedum
   slab on top; ring roof slab at 19.1 with a hole for the drum. East: upstand ring (radius 8.25, 19.2 to 19.8); deck slab
   at 19.1 with holes for the dome and the drum; green roof ring.
4. **Glass dome.** A faceted spherical cap (radius about 17, base radius 8.25, apex 21.8): 4-5 rings of 24 segments,
   about 250 triangles, `glassBlue`; a mesh railing (`thin` frame plus `railGlass` or a light mesh surface, 1.1 m).
5. **Waists.** North: canopy slab at 11 on the LoD2 outline, white edge; glazed wall above to about 17.5 (`glassDark`
   with a storey frame), doors under the canopy, lettering "ESO Supernova" with the logo (`letters`). South: full-height
   glazing 3.0-19.
6. **Vents and roof plant.** Four white boxes (`whitePanel`), round cowls (`tube`, `greySteel`), skylights on the drum.
7. **Ground.** The sunken court needs a site file (like `tools/sites/forecourt.mjs`): floor 2.9-3.4, grass slope to 6.0,
   white cylinders (`tube`). Check first whether the DGM1 terrain already has it (it should). The turning circle,
   path ring and grass pavers are ground-raster work.

**Hard:** the twist. The bands of neighbouring segments overlap and their tops rise and fall, so the shoulders must meet
the ring roof and the deck without gaps (the `round` normals help); keep each segment's start inside the previous one's
end. The ledges where a lower band sticks out need a short slab each. **Leave out:** the interior, the spiral ramps
(behind glass only at the slots), the exhibition. **New:** `bronzePanel`; a grey timber surface for the deck (no timber
texture exists yet: a stripe pattern of boards in grey would do).

## Left out or unsure

- The segment ends are read from the laser at 10-degree spacing and from side views; a better split needs the drone
  photos (DJI_0009, 20180422-DJI_0040) solved against the laser.
- The panel size and joint pattern are read from photos at an unknown scale.
- The purpose and exact size of the white cylinders in the sunken court.
- Whether the roof terrace is open to visitors (photos show people on it; it matters only for collision and access).
