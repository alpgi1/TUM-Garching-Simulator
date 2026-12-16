# Public passages and pedestrians

## Which doors open

The ground floor of [MW](mw.md#windfang-west) now connects its two public approaches. The player
walks 519.7 m out and back with at least 2.44 m simulated headroom. The real entrance location,
permissive foot route and doors are mapped. Their exact construction remains approximate.

`node tools/check/avenue.mjs` walks the player at 60 Hz with furniture, gravity and collision enabled.
Thirteen walks with waypoints chosen in building coordinates cover MW, StudiTUM, Mensa and Galileo.
Ten additional return walks follow mapped coordinates without correcting their alignment to the models.
The two sets partly overlap. They measure in-game clearance, not public rights of access.

- At Galileo these include the cross passages and approaches on OSM ways
  [983606064](https://www.openstreetmap.org/way/983606064), [988708246](https://www.openstreetmap.org/way/988708246),
  [988708248](https://www.openstreetmap.org/way/988708248), [988708249](https://www.openstreetmap.org/way/988708249),
  [988708250](https://www.openstreetmap.org/way/988708250), [995228386](https://www.openstreetmap.org/way/995228386),
  [1416810356](https://www.openstreetmap.org/way/1416810356), [1416810371](https://www.openstreetmap.org/way/1416810371)
  and [1416810377](https://www.openstreetmap.org/way/1416810377).
  The possible hotel shortcut [995313558](https://www.openstreetmap.org/way/995313558) conflicts with
  [the glazed front](galileo.md). Other short door spurs and parts of the long covered avenue such as
  [1416810367](https://www.openstreetmap.org/way/1416810367) do not clear every obstruction on the exact
  mapped line. These are excluded from the count. The local passage tests allow offsets from the map.
- At StudiTUM, [1290354326](https://www.openstreetmap.org/way/1290354326) is a short covered entrance
  recess. The TUM directory records [the entrance area](https://nav.tum.de/api/locations/5532.EG.072).
  [1290360323](https://www.openstreetmap.org/way/1290360323) and [1290122810](https://www.openstreetmap.org/way/1290122810)
  are tagged access=no. No through route across the interior is assumed.

## Walking network

The baked graph covers 39 stops and 50 reversible links totalling 6,025 m. The 35 central routes retain
their original coordinates. The additional 15 reach the western sports and enterprise approaches and the
northern research precinct. The stops are outdoor approaches. Individual laboratories are outside the graph.
The bake favours mapped paths on a 0.75 m grid and clears parked bicycles, vehicles, buildings, water,
tree trunks and selected square furniture. The 15 new links start with 24% of the central density per metre,
an artistic choice for the quieter periphery. At 11 a.m. on a teaching Thursday 167 ordinary pedestrians
share the network. Students already sitting or talking in the squares count separately.

The [operator's timetable](https://www.studierendenwerk-muenchen-oberbayern.de/gastronomie/standorte-und-oeffnungszeiten/garching/)
lists food service at the Mensa from 10:45 to 14:00 on weekdays and the StuBistro counter until 15:00
Monday to Thursday during term, 14:00 Friday. These bounds gate the combined lunch flow. The simulation
assumes a teaching week, with no exception calendar for holidays or semester breaks. Class turnover every
half hour, the U6 pulse of 16 people after a 16-second ascent and all headcounts are approximations.
The active population rebalances beyond the player's view as the clock advances.

Run `node tools/check/footways.mjs` to verify connectivity, sampled route clearance, time changes,
crossing priority and the three pedestrian detail levels. `node tools/check/vehicles.mjs` checks separation
from parked cars. Rebuild with `node tools/bake/footways.mjs <overpass-highways.json> assets/autumn/paths.json`.
This bake used the 2026-12-15 23:52 UTC OSM snapshot. The additional entrance and passage checks use
the 2026-12-16 OSM API data. All map-derived coordinates are © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
