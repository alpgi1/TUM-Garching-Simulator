# Campus reference audit · batches 28–30

The [register](../../tools/sites/signs.json) records 31 sign designs and examples in metres.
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
