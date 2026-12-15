Status: both modelled by hand in batch 5d: WSI in `tools/models/wsi.mjs` (id `wsi`, section "WSI as modelled"), ZNN in
`tools/models/znn.mjs` (id `znn`, section "ZNN as modelled").

# Walter Schottky Institute (WSI) and Center for Nanotechnology and Nanomaterials (ZNN)

LoD2: `DEBY_LOD2_5323120` (WSI, NavigaTUM 5112, Am Coulombwall 4), `DEBY_LOD2_8486665` (ZNN, NavigaTUM 5115, Am
Coulombwall 4a), and the WSI annexes `DEBY_LOD2_108698314` (container stack) and `DEBY_LOD2_5323143` (transformer or
service building). One file because ZNN was built as the extension of the WSI on a square next to it; two models.

## Facts

- WSI: opened 14 July 1988, funded by Siemens and the Free State of Bavaria; about 2,400 m2 of offices and laboratories
  with a 250 m2 clean room; 24 months from planning to completion (WSI and Wikipedia pages). Architect not found.
  NavigaTUM floors U1, EG, 01, 02, DG.
- ZNN: opened 20 July 2010 as an extension of the WSI, on a newly formed square beside the WSI and the Physics
  Department; about EUR 14 M, half federal, half Bavarian. Laboratory modules on three levels; the entrance is cut into a
  recess; a glazed corridor runs along the upper floors (TUM press release, July 2010). Architect: HENN, Munich
  (NavigaTUM credits the renderings to "HennArchitekten, München"; the TUM news links HENN's project page). NavigaTUM floors
  U1, EG, 01, 02, DG.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022, tile 698_5348 (Bayerische Vermessungsverwaltung) | outlines, heights, sloped glazing, lantern | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | roofs, boxes, tanks, paths | CC BY 4.0 |
| LoD2 2026 (same) | roof heights per part | CC BY 4.0 |
| NavigaTUM renderings of 5115 (`nav.tum.de/cdn/lg/5115_0.webp`, `5115_1.webp`), HENN | ZNN facade | free for reporting about TUM; reference only |
| Commons aerial "110403019-TUM.JPG" (April 2011) | WSI north side, ZNN bands and top storey | CC BY-SA 3.0 (check the file page) |
| Commons aerial "110403028-TUM.JPG" (April 2011) | probably WSI with its lantern in the middle distance; check | CC BY-SA 3.0 (check) |
| Commons: "Znn-garching.jpg" (2012-09-21; the photo of the WSI article on Wikipedia) | ZNN from the north-east: bands, dark strips and blades, covered stretches, top storey colour; the WSI tank yard behind | CC BY-SA 3.0 |
| TUM press release on the ZNN opening (2010), WSI history page | facts | facts only |
| OpenStreetMap | entrances, benches, the container stack | ODbL |
| "20 Jahre Walter Schottky Institut" (WSI brochure, 2008, mediaTUM 1621925), page 2: dusk photo of the south front from the south-east | WSI south front: posts, panels, windows, ledges, entrance, canopy, spiral stair, container block | reference only |

Photos are reference only; none is in the repository. **Panoramax has no coverage here.** There is no ground-level
photo of the WSI yet: this is the biggest gap.

## Measurements: WSI

World metres: x east, z south, y above 470 m. Ground 4.2-4.3. LoD2 (15 points) matches the laser.

- **Main block**, roof 16.7, parapet 16.9-17.0: (530.8, -639.2) (585.9, -631.4) (583.2, -612.6) (528.1, -620.5).
- **North lower band**, roof 13.6, parapet 13.85: from the north facade (about z -648 to -647.5) to the foot of the sloped
  glazing at about z -637.5, x 529.4-590. The **sloped glazing** rises from 13.6 to 16.8 at z -634 (3.2 m over 3.5 m).
- **South**: sloped glazing falls from 16.2 to 13.7 over z -617.5 to -614.5. Two lower parts at 13.6:
  (525.6, -621.6) (548.0, -618.4) (547.1, -612.1) (524.7, -615.3) and (562.8, -616.3) (585.7, -613.0)
  (584.8, -606.8) (561.9, -610.1). The lower bands stand out about 2.5 m beyond the main block at the east and west ends.
- **Middle of the south side** (x 548-562): a plateau at 16.2 with three white boxes; a glass canopy at about x 551-562,
  z -614 to -610 over the main entrance (OSM (554.9, -611.7)).
- Facade lines at x 555: south about z -611.3, north about -644.5. North entrance (OSM) at (559.5, -643.4).
- **Lantern**: a glazed pitched roof light on the main roof, ridge 19.1 along x at z -626, about x 553-560,
  z -629 to -623.
- **East side**: a basement stair or ramp along x 583-595 from 4.3 at z -624.5 down to 1.7 at z -630.5, with a grating strip;
  a white box at the south-east corner (586-590, -611 to -606).
- LoD2 roofs: north band 13.61, south band 13.64, slopes 13.69 to 16.75 (north) and 13.81 to 17.12 (south), main 16.75.

**WSI facade** (2011 aerial, north side; reading): light concrete piers or fins rising to the fascia at 13.6, about 12
bays; dark glazing with grey spandrels between them; a central double door; the sloped glazing above is blue, with white
fan hoods on its west part; a white fascia.

**Annexes.**

- `108698314`: two-storey container stack south-west of the WSI, OSM `building=container`: (525.8, -602) (526.5, -606.9)
  (550.4, -603.4) (549.4, -596.2) (531.4, -598.8) (531.8, -601.2); roof 10.21 over x 531.4-550.4, 7.21 over
  x 525.8-532.5.
- `5323143`: transformer or service building, (599.8, -609.7) (601.9, -624.2) (606.8, -623.5) (604.8, -609.0),
  roof 7.46.
- **Tank yard north of it**, not in LoD2: two tall white tanks (probably liquid nitrogen) at about x 600-607, z -642 to
  -626 on the 2025 aerial photo. The 2022 laser shows only small objects there (up to about 11): the tanks are probably newer;
  take their height from their shadows on the aerial photo.
- Benches north of the WSI at (556, -649.3) and (564, -647.9).

## Measurements: ZNN

Ground 4.1-4.2; storeys about 4.2 m (ground floor and two upper floors to 16.9, a set-back top storey).

- **Main block**, roof 16.9, parapet 17.2: (607.4, -580.8) (633.7, -577.1) (640.3, -623.2) (614.0, -626.9),
  26.6 x 46.6 m (clockwise from NW). LoD2: (607.8, -581.0) (633.4, -577.3) (639.9, -622.8) (614.3, -626.5) at 17.06, plus a
  sloped surface 16.9-17.3 along the east side (x 632-640).
- **Top storey**, roof 21.1-21.2, parapet 21.4-21.5: (611.1, -588.1) (632.2, -585.1) (636.7, -616.2) (615.6, -619.3),
  21.3 x 31.5 m: set back about 7.6 m at the north and south ends and 2-3.4 m at the sides (LoD2 21.21).
- A footway leads to the west entrance at (609.5, -594.2).

**ZNN facade** (HENN renderings and the 2011 aerial; reading): horizontal white or silver louvre bands with window
ribbons between them, three ribbon rows; a diagonally cut-in glazed entrance zone at ground level; the top storey in
horizontally ribbed darker grey sheet behind a terrace at the north end.

## Photos for the same-angle check

ZNN: Commons "Znn-garching.jpg" (2012, from the north-east, a wide lens with strong distortion). WSI: the brochure's dusk
photo of the south front. Nothing from the ground shows the WSI's north and west sides or the ZNN's west and south sides
(the entrance corner); a reference photo of either would help most.

## Modelling plan

**WSI** (`wsi`, replacing `5323120`, `108698314`, `5323143`):

- Main block and lower bands as `block`s; piers as `box`es in `concrete` in front of `ribbon` glazing with grey spandrels.
- Sloped glazing north and south: `slab` faces between 13.6 and 16.8 in `glassBlue`; the lantern as a pitched glass roof
  (`roof` with `glassBlue`); white fan hoods as small `box`es.
- South entrance plateau with three white boxes and a glass canopy (`railGlass` on thin beams, in `m.thin`).
- East basement stair as a pit in `m.holes` (it goes 2.6 m down) with walls and steps; a railing.
- Container stack: two `block`s in `whitePanel` with a ribbed look; transformer box; tanks as `column`s (radius about 1.2 m,
  height from the shadows) in `white`.
- Triangles: about 3,000-4,000.
- Hard: no facade photo of the south and east; the piers' rhythm on the north is only from the 2011 aerial.

**ZNN** (`znn`, replacing `8486665`):

- Two boxes; the facade as bands: `louvre` (white or silver: a new `znnLouvre`, light `color`, `rib` pattern turned
  horizontal is not available, so build the blades as thin `box`es or use stacked strips) alternating with `ribbon`.
- The cut-in entrance: a diagonal recess in the ground floor with `glassTall`; the top storey in `ribDark`.
- Triangles: about 1,500-2,500 (more if each louvre blade is geometry).
- Hard: horizontal louvres (the kit's `rib` pattern runs along v only; a horizontal variant would need shader work or
  geometry).

## WSI as modelled

`tools/models/wsi.mjs`, id `wsi`, replacing `DEBY_LOD2_5323120`, `DEBY_LOD2_108698314` and `DEBY_LOD2_5323143`; about 6,050
triangles. A local frame: origin (528.1, -620.5) on the central block's west wall, u along the long fronts (east, turned
8.06 degrees south), v across them (south). Heights from the 2022 laser unless noted.

- **Plan** (H-shaped): two three-storey bands, north v -27.75 to -20.0 and south v 1.75 to 5.25, both u -2.625 to 58.125;
  between them the four-storey central block u 0 to 55.875, so the bands reach 2.6 m (west) and 2.25 m (east) past its
  end walls. Bands: roof 13.6, coping 13.85. Ground 4.2-4.4 (4.0-4.2 in the east recess).
- **Roof**: blue glass slope on the north from 13.85 at v -20 to 16.85 at v -17.25, paler glass on the south from 16.85 at
  v -1.5 to 13.85 at v 1.75; flat roof 16.7 between, its upstand and the end walls' tops 16.95. The south slope stops at
  three white boxes with flat tops at 16.2 (u 21.5-24.5, 25.5-30.5, 31.5-34). Four pairs of white fan hoods on the north
  slope's west half (u 3-19, tops about 16.5). Lantern u 25-30.6, v -12.5 to -6.5, ridge 19.15 along u at v -9.5, eaves
  17.45 (north) and 17.9 (south). Plant on the flat roof: a deck west of the lantern (17.3), four white hatches, stacks to
  21.3, boxes to 18.0-18.6; plant on the south band's roof behind the three boxes (14.6-15.5). The 5b reading of a glass
  canopy over the main entrance (x 551-562) is this plant: the dusk photo shows no canopy there.
- **Fronts** (dusk photo, scaled to the laser): light aluminium posts every 5.0795 m (u = 0 + 5.0795 k, eleven bays) and
  at the bands' ends, two narrow end bays; dark blue-black panels, two to a bay; window bands 5.15-6.85, 8.1-9.85,
  11.1-12.95, each a row of white-framed windows of 1.19 m units in three rows; a broad light ledge over each band, a thin
  light rail in the middle of each panel; the plinth panel 4.3-5.15; the parapet panel to 13.6, coping to 13.85. About one
  window in eight has its blind down. The end walls of the central block carry the same grid with posts every 5.44 m and
  a fourth window band 14.15-15.95 under the roof line (aerial photo 2011: dark glass between white posts).
- **Entrances**: north, a 1.2 m deep recess with glass doors filling the middle bay (u 25.4-30.5; aerial photo 2011, OSM);
  south main entrance in the same bay, a white panel and a glass door (dusk photo, OSM); a glazed side entrance with a
  door in the bay u 5.1-10.2 under a glass canopy 1.3 m deep, u -2.25 to 12.9 at 7.35 (dusk photo; laser 7.3-7.45), and a
  low white box at the south-east corner (laser 5.15).
- **Spiral stair** at the east end: pole at u 58.75, v -1.8, radius 1.4 (laser), two turns of 16 steps with landings at
  7.4 and 10.45 (dusk photo) reaching to doors in the central block's east wall.
- **Container block** (`108698314`): white modules 2.43 m wide; the high part u 6.3-24.5, v 13.7-21.05, roof 10.21; the
  low part u 0.3-6.3, v 13.7-18.6, roof 7.21; windows in every other module; a steel stair up the east side rising south to
  a landing at 7.2 and a door (dusk photo, aerial photo).
- **Transformer house** (`5323143`): u 72.5-77.5, v -14.0 to 0.6, roof 7.5; light walls, two steel doors and a louvre
  band on the west. **Tank yard** north of it (not in LoD2): u 72.4-77.5, v -27.6 to -14, a steel fence to 7.4 on a low
  wall; two white tanks with domed tops, centres (74.8, -16.0) radius 1.4, top 12.8 and (74.7, -21.0) radius 1.1, top 11.55
  (laser; both on the 2011 aerial and the 2012 photo); two vaporisers.
- **Ground**: paving in the east recess round the spiral stair. The rest of the ground was already right.

**Same-angle checks** (photo and render side by side; poses solved with `tools/survey/pose.mjs` from corners measured in
the laser):

- Dusk photo, south front from the south-east (brochure page 2): camera (584.70, 5.91, -587.46), yaw 330.5, a shifted
  lens (horizon 123 px below the image centre at f 1188 px, 1819 x 1040), rendered as a level view with fov 56.9 cropped to
  the top 1040 rows; rms 23 px. Posts, panels, window bands, ledges, the entrance bay and the spiral stair line up; the
  photo shows a little more of the glass slope over the parapet than the render.
- Aerial photo 2011 "110403019-TUM.JPG", north front and roof: camera (601.65, 203.59, -1034.96), yaw 191.3, pitch -15.0,
  f 4865 px (3840 x 2884); rms 7 px. Slopes, fan hoods, lantern, hatches and the band roofs line up; the photo's roof is
  darker, its slope glass paler.
- Photo 2012 "Znn-garching.jpg" from the east: the tank yard behind the ZNN (fence, the two white tanks); the photo is too
  distorted for a good pose (rms 56 px), so only the forms are compared.
- DOP 2025 against a render from straight above at 160 m: outlines, slopes, boxes, container block, transformer, tanks.

## ZNN as modelled

`tools/models/znn.mjs`, id `znn`, replacing `DEBY_LOD2_8486665`; about 1,350 triangles. A local frame: origin (614.184,
-626.773) at the screen's north-west corner, u along the north side (east, turned 8.15 degrees south), v along the long
sides (south). Heights from the 2022 laser unless noted.

- **Screen and glass box**: the screen of white metal bands is 26.1 x 46.1 m (laser edges at u 0.25 and 26.25, v 0.0 and
  46.25 with points about 0.3 m apart); the glass walls stand 0.8 m behind it. Flat roof 16.9, the screen's top 17.2,
  1.3 m wide on the east side (the "slope" of LoD2 along that side), 0.6-0.8 m on the others.
- **Bands per storey** (2012 photo at the north-east corner, scaled to the laser): white bands 4.15-5.1, 6.7-7.1,
  7.8-9.05, 10.6-11.05, 11.8-13.15, 14.75-15.05, 16.2-17.2; dark strips 7.1-7.8 and 11.05-11.8 with two thin white blades,
  15.05-16.2 with three; window ribbons 5.1-6.7, 9.05-10.6, 13.15-14.75 (narrow mullions on the north side, 1.27 m panes on
  the others). The strips have a dark backing 0.35 m behind the screen's face: the photo shows them black. On the east
  side the ribbons' north end (v 0.3-8.5, all three storeys) and the ground floor's south end (v 40-45.8) have four blades
  in front of dark glass.
- **Glazed corner** (NavigaTUM renderings 5115, HENN): in the south-west corner the ground floor is glass to the band at
  6.7, cut in under the screen with a slanting white edge at each end: on the west side from the corner to 18.6 m at the
  ground and 15.6 m at the band, on the south side to 19 and 16 m. The entrance doors are on the west side at v 32-34.2
  (OSM entrance at v 32.9).
- **Top storey**: u 2.8-23.45, v 7.4-38.6 (laser), wall to the parapet at 21.45, roof 21.1-21.2, in dark bronze sheet with
  fine horizontal joints (2012 photo; the renderings show it white, the 2011 aerial dark grey in the shade). Two dark
  round vents on its roof (aerial photo 2011 and DOP).
- **Ground**: asphalt yard north of the building (to the WSI tank yard), paving and red pavers on the square west of the
  entrance (DOP).

**Same-angle checks** (photo and render side by side):

- Photo 2012 "Znn-garching.jpg" from the north-east: camera (678.67, 5.16, -625.93), yaw 249.7, pitch 8.8, fov 38.4 at
  1920 x 1155; the lens is strongly distorted, so forms only. Bands, black strips with blades, the covered stretch at the
  north end of the east side and the top storey match; the photo's ribbons look darker and a little taller (lit rooms,
  reflections) and its top storey is a deeper brown.
- Aerial photo 2011 "110403019-TUM.JPG", north and west sides and roofs: the WSI's camera (601.65, 203.59, -1034.96), yaw
  191.3, pitch -15.0, f 4865 px. The ZNN sits far off the image centre (crop x 560-1000, y 2080-2480), so the render was
  made with the camera turned onto the crop (yaw 177.0, pitch -24.1) and warped back into the photo's frame (a rotation
  homography); rendering the whole 3840 x 2884 frame timed out. Outline, top storey and bands line up within about 15 px
  of the 2x crop (0.7 m); the photo's top storey walls are grey in the shade, and from that height its strips read lighter
  than the render's (the blades may be deeper).
- NavigaTUM rendering 5115_1 from the south-west (glazed corner, entrance): pose solved from seven corners (rms 7 px) at
  (549.32, 3.67, -561.76), yaw 62.3; that point is inside a Physics building, so the render is from 22 m further along the
  same line (568.79, 5.5, -572.0), level, fov 60.1. Glazed corner, slanting edges and doors match; the rendering is a design
  image (white top storey, louvres over the west side's ribbons) and differs from what was built.
- DOP 2025 against a render from straight above at 160 m: outline, top storey, the yard and the square.
- Player views at the west entrance: `play([600.17, -592.41], { yaw: 79.7 })` and `play([600.87, -576.15], { yaw: 53.1 })`,
  pitch -5.

## Left out or unsure

- WSI architect. The end walls' windows and the north front's ground floor are read from the 2011 aerial only; the side
  entrance's doors under the canopy are guessed from the dusk photo. The basement stair along the east
  wall (u 56-57, v -17.5 to -12.5, down to 1.6) is left out: the ground there is closed. The doors of the transformer house
  and the container windows are guessed.
- ZNN: the glazed corner's extent and the slanting edges come from the renderings only (no photo of the west and south
  sides); the blades' depth and number per strip are read from one photo; the covered stretches on the north, south and
  west sides are unknown (none modelled). A dark rectangle on the main roof north of the top storey (u 11-14, v 1-5) on the
  2011 aerial is not on the DOP and is left out.
