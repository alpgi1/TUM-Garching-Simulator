# Public passages and pedestrians

## Which doors open

The ground floor of [MW](mw.md#windfang-west) now connects its two public approaches. The player
walks 519.7 m out and back with at least 2.44 m simulated headroom. The real entrance location,
permissive foot route and doors are mapped. Their exact construction remains approximate.

`node tools/check/avenue.mjs` walks the player at 60 Hz with furniture, gravity and collision enabled.
The 63 return walks include 17 unmodified map segments, 13 exterior Galileo door approaches
and 33 local, connected or longer walks. The routes overlap. A passing test demonstrates
in-game clearance only. It cannot certify public access, current opening hours or accessibility.

### Galileo

The [survey and ground-floor table](galileo.md#measurements) combine the architects' plans,
laser dimensions and facade photographs. Eleven OSM centrelines pass unchanged, including
the Stellaris approaches at the south end. See the way IDs in the test.

- From the west hotel frontage the player follows
  [1416810367](https://www.openstreetmap.org/way/1416810367) north. The first 5 m of this
  mapped arcade lie behind the [photographed lobby glazing](https://commons.wikimedia.org/wiki/File:Garching_Walther-von-Dyck-Strasse_Galileo.jpg).
  The walk stays on the pavement until local u 74.6, enters the open arcade, crosses the
  congress forecourt and continues via [988708247](https://www.openstreetmap.org/way/988708247),
  [988708246](https://www.openstreetmap.org/way/988708246) and
  [995228384](https://www.openstreetmap.org/way/995228384) to the northern colonnade.
  The return walk covers 312.7 m with 4.25 m minimum headroom.
- The [east hotel court](https://www.openstreetmap.org/way/995313559) is reachable from the
  east arcade up to the glazing. The hotel shortcut [995313558](https://www.openstreetmap.org/way/995313558)
  stays closed. An earlier isolated test started **inside** this lobby on
  [1416810356](https://www.openstreetmap.org/way/1416810356). It has been removed. Neither
  the lobby nor this spur is counted as a public route.
- Thirteen door approaches now start on the arcade or street. The walk turns 0.67 m short
  of each mapped door to leave room for the player's body. At the north colonnade
  [1416810385](https://www.openstreetmap.org/way/1416810385) ends 1.26 m beyond the measured
  opening, so the turn is 1.84 m back. [1530926058](https://www.openstreetmap.org/way/1530926058)
  and [1530926059](https://www.openstreetmap.org/way/1530926059) serve exits only.
  No test enters a tenant space or opens an exit from outside.

### StudiTUM

The [north recess and west screen](studitum.md#measurements) are visible in the bbi and
Studierendenwerk photos. [1290354326](https://www.openstreetmap.org/way/1290354326) reaches
the [main entrance](https://www.openstreetmap.org/node/11961694969). NavigaTUM identifies
[the vestibule](https://nav.tum.de/api/locations/5532.EG.072). Both the
[eastern walkway](https://www.openstreetmap.org/way/1290354327) and the
[short steps](https://www.openstreetmap.org/way/1290354328) connect to it in the model.
The two east-yard approaches stop outside the exit doors.

On the west side [1290120400](https://www.openstreetmap.org/way/1290120400) and
[1290360324](https://www.openstreetmap.org/way/1290360324) lead past the screen to the open
terrace. The short line through the screen at [1291941907](https://www.openstreetmap.org/way/1291941907)
conflicts with the model's fixed mesh, so the test uses the exterior path to the landing.
[1290360323](https://www.openstreetmap.org/way/1290360323), [1358722284](https://www.openstreetmap.org/way/1358722284)
and [1290122810](https://www.openstreetmap.org/way/1290122810) are tagged access=no and excluded.
The interior and escape stair remain closed.

### Other connections

- At [IAS](ias.md#measurements), [1209056335](https://www.openstreetmap.org/way/1209056335)
  and [1208779374](https://www.openstreetmap.org/way/1208779374) are mapped at level 1.
  The tests climb the 16 street steps or 28 east steps to the 7.50 m plinth. The route
  follows local v 19.65 between the white columns and recessed glazing, about half a metre
  south of the map line. The [door spur](https://www.openstreetmap.org/way/206171684) ends
  at the glazed face. The east stair to west plaza return walk covers 166.2 m, clearing 3.40 m.
- The [Mensa plan](mensa.md#north-passage-batch-29) places the north passage between bays
  5 and 7. [805139529](https://www.openstreetmap.org/way/805139529) grazes the kitchen.
  The player follows local u 16, turns into the hall and passes east of the picnic benches
  at u 19.1, then rejoins [805139527](https://www.openstreetmap.org/way/805139527).
  The return walk covers 177.9 m with at least 2.67 m headroom.
- The [eastern bridge](https://www.openstreetmap.org/way/42703308) is clear between the
  adjoining paths. At Metallinnung, [1366331128](https://www.openstreetmap.org/way/1366331128)
  connects to the southern approach. [191730550](https://www.openstreetmap.org/way/191730550)
  and [1366331130](https://www.openstreetmap.org/way/1366331130) are tested only up to the
  exterior walls. The canopy and entrance alignment need a closer elevation survey.

### Unresolved connections

The two western links [1281283978](https://www.openstreetmap.org/way/1281283978) and
[1281283979](https://www.openstreetmap.org/way/1281283979) meet solid geometry in the model.
Lateral offsets up to 3.2 m did not yield a continuous public path. The short wooden MI approach
[106374222](https://www.openstreetmap.org/way/106374222) reaches a closed facade above
a terrain dip. These need evidence for the openings and floor heights. They are excluded.
The locked private basement gate [252255662](https://www.openstreetmap.org/node/252255662)
and routes marked private are also outside the walk set.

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
