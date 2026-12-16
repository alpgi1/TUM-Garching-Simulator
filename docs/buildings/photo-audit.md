# Campus reference audit · batches 28–30

The [register](../../tools/sites/signs.json) records sign designs and examples in metres.
The coordinates describe the **model**. Repeated signs use offsets or additional centres.
The frame key distinguishes world coordinates and the three local building grids.
On a field visit, take a straight view and an oblique one which includes a known bay or door.
Keep faces, number plates, student names and documents out of the frame.

| Priority | Checked evidence and visible features | Missing view or measurement |
|---|---|---|
| 1 · MW west | [HENN project](https://www.henn.com/en/project/tum-faculty-mechanical-engineering), plan and seven-institute axis. Aerial coverage and the 2022 point cloud fix the masses. | West end from the centre of the passage and directly opposite the building. Include doors, level changes and the transition to the workshops. |
| 1 · MW inside | HENN atrium, bridges, red and green striped frames, reading tables. The [apparatus photo](https://commons.wikimedia.org/wiki/File:Forschungs-Campus_Garching_-_der_Versuch_in_der_Fakult%C3%A4t_f%C3%BCr_Maschinenwesen.jpg) shows metal supports, glass and pipework. | One continuous view from the threshold to the first cross aisle, plus a side view at each bridge. Confirm today's furniture, desk positions, display location and the stairs. |
| 1 · MI slides | [Gallery](https://commons.wikimedia.org/wiki/File:MI-Geb%C3%A4ude_der_TU_M%C3%BCnchen_Magistrale2.JPG), [reverse](https://commons.wikimedia.org/wiki/File:MI-Geb%C3%A4ude_der_TU_M%C3%BCnchen_Magistrale1.JPG), [mouth](https://commons.wikimedia.org/wiki/File:TUM.-.Parabelrutsche2.jpg). See the [numeric comparison](mi.md). | Capture both entries looking down from the bridge and each lower end from the same wing. Include one column grid, the bar, a whole floor tile and visible rails. Resolve the lower west floor. |
| 1 · MI counters | [00.10.021](https://nav.tum.de/api/locations/5610.EG.021), [00.10.013](https://nav.tum.de/api/locations/5610.EG.013), [00.06.039](https://nav.tum.de/api/locations/5606.EG.039). The centre and customer side of a room can differ. | A continuous south elevation between wings 8 and 12. Confirm active tenants, apertures and glazed displays. Record the approach to 6 separately. |
| 2 · U6 | [Entrance C](https://commons.wikimedia.org/wiki/File:Garching_Forschungszentrum,_U-Bahnhof,_Zugang,_2.jpeg) shows blue U, green machine, red newspaper boxes and bikes. The [2024 underground series](u6.md) shows yellow and turquoise panels, red emergency panels and radiating lamps. | Current street views from both sides of each exit, showing machines, timetables, lamps, signs, cycle stands and tactile paving. |
| 2 · MI square | The [exterior](https://commons.wikimedia.org/wiki/File:TU_M%C3%BCnchen_-_Institut_f%C3%BCr_Informatik.jpg) shows pole rhythm, planters and sparse open paving. The aerial constrains paths. | Low-angle view of the north threshold, lamp bases, flags and seating. Count contemporary racks and record the east door. |
| 2 · MW court | [Front](https://commons.wikimedia.org/wiki/File:Garching,_Eberhard-von-Kuenheim-Bau,_2.jpeg), HENN entrance and owner views. The truss, column rhythm and frame are clear. A historical bare forecourt does not establish current planting. | Standing viewpoint beside the bicycle rack. Include the transom, vertical seams, planters, posters, drains, stand section, paving joint and a manhole. |
| 2 · Signs | Faculty letters, standard blue panels, wing numbers and platform displays use separate lighting and sizes. The TUM [web theme](https://www.tum.de/) uses Roboto and includes #3070b3. The physical signs have no verified common typeface. | Frontal close-ups with full margins, line breaks, bracket and a size reference, including numbers 1, 4 and 7. Check the mix of blue, yellow and white in neutral light. |
| 3 · Bus 230 | [Historical stop board](https://commons.wikimedia.org/wiki/File:Garching_b_M%C3%BCnchen,_Bushaltestelle_Boltzmannstra%C3%9Fe,_1.jpeg) shows 230, 292 and 690. [OSM stop area](https://www.openstreetmap.org/relation/4634174) associates the road position and [platform](https://www.openstreetmap.org/way/392233400). [Route towards the campus](https://www.openstreetmap.org/relation/9832010) lists Bayernbus GmbH. | Check the current operator and stop order against the timetable. Get both sides of the actual vehicle in service, the destination strip and livery. A generic regional bus photo cannot resolve the current fleet. |

## Drawing and reproduction

White lettering above dark panels uses TeX Gyre Heros and D-DIN Exp for numbers.
The large facade inscriptions use contours from the same Heros face, with 78 mm depth following
the curved MW wall and 105 mm on the MI parapet. The sign sizes and mounts are estimates.
The monochrome bus numbers reproduce a historical board, not a live schedule.

The dictionaries and PNG are committed. Regenerate with msdfgen 1.12.1, the regular OTF and the
regular D-DIN Exp file named d-din-400.ttf in typeface-d-din 0.0.67. See [credits](../../CREDITS.md).
Run from the root with the usual dependencies installed.

```sh
node tools/typography.mjs /path/to/msdfgen /path/to/texgyreheros-regular.otf /path/to/d-din-400.ttf
npm run bake:models
npm run bake:ao
node tools/check/signs.mjs
# With the dev server running, Playwright and a Vulkan-capable Chromium
CHROMIUM_PATH=/usr/bin/chromium node tools/check/signs.mjs --browser
```

## U6 field details, branding and coverage

* At the bus terminal the [MVV GTFS](https://www.mvv-muenchen.de/fileadmin/mediapool/developer/opendata/mvv_gtfs.zip)
  feed version 20261210, © Münchner Verkehrs- und Tarifverbund GmbH, gives the departures.
  For stop prefix `de:09184:460:30:`, join stop_times to trips and routes and check first stops.
  Bay 1 serves 690 and X660, bay 2 serves 292 and bay 3 serves 230, X201 and X205.
  The blue strips abbreviate destinations. Stop `31:4` handles arrivals in this sample.
  The H plates sit on the footway at [1](https://www.openstreetmap.org/way/370169707),
  [2](https://www.openstreetmap.org/way/370169710) and [3](https://www.openstreetmap.org/way/1223208351).
  Measurements of the posts are estimates. The second post reuses the forecourt model.
  The historical Boltzmannstraße plate above is a different stop.
* [Ticket machine 5732](https://www.openstreetmap.org/node/12633643480) at B and the
  [food machine](https://www.openstreetmap.org/node/14358210514) east of A use the mapped
  centres. Their screen graphics, stock and orientation are illustrative. The four information
  boards at [A](https://www.openstreetmap.org/node/12618606308),
  [B west](https://www.openstreetmap.org/node/12618589214),
  [B east](https://www.openstreetmap.org/node/12618589169) and
  [C](https://www.openstreetmap.org/node/12633655765) use a short U6 diagram for now.
  Field photos are still needed to replace their panels and frames.
* The [municipal archive PDF](https://stadtarchiv-garching.de/wp-content/uploads/2024/07/11_Infotafel-Forschungszentrum.pdf)
  for [board 11](https://www.openstreetmap.org/node/13158294661) specifies a 600 × 400 mm page.
  The red header, white title area and teal base inform the miniature timeline. It uses three
  dates instead of the original photographs and prose. The embedded Calibri and Sansumi fonts
  apply to this document only. The model uses system sans-serif and an estimated mounting height.
* The [March 2024 platform photographs](u6.md) show a pale directory above a dark station strip.
  The lettering and directory entries in the model remain approximate. The MI north pots follow
  the entrance photo above in character, with positions chosen to clear the portals. The U6
  reference set still does not establish a reliable planter count or placement.
* The MI portal and [rental fleet](../plans/4b-myradl.md) use locally drawn TUM initials and
  typeset myRadl lettering. The station stele at U6 repeats the rental label. Other virtual bays
  retain simple pavement markings. Use `?marks=0` for blank inserts. No official artwork is
  bundled. Confirm trademark permissions separately before distribution.

## Street details

The OSM map extracts for the main campus, MI and the northern and western
approaches were checked for small roadside features. [Street pieces](../../src/autumn/streetPieces.js)
retains the identifiers of 36 bollards, their recorded kinds and any recorded
colours. Retractable and folding posts are static in the upright position.
The roof spans for [Boltzmannstraße](https://www.openstreetmap.org/way/294716192)
and the [western site](https://www.openstreetmap.org/way/1359378161) follow
covered parking outlines with existing stands. At the [northern site](https://www.openstreetmap.org/way/1289405436)
the model covers only one row inside a larger mapped area. Heights, steel supports
and joints are estimated. Do not duplicate the roofs at stands already under
an entrance canopy.

The two mapped stone artworks use placeholder volumes. The three western
poles have bare halyards. The current appearance of artworks and flags,
locations of temporary cones and places with traffic mirrors all need photos.
For side-by-side inspection use `?warehouse`, or e.g. `?warehouse=benchBack&lod=far`
to compare a simplified mesh under the same game lighting.
