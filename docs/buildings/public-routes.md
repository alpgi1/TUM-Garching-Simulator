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

### Teaching days, meals and passenger flow

The timetable uses the civil date in Munich. The [TUM dates page](https://www.tum.de/studium/bewerbung/infoportal-bewerbung/termine-und-fristen),
[calendar file](https://www.tum.de/fileadmin/w00bfo/www/Studium/Im_Studium/Termine_Fristen/TUM_Dates_and_Deadlines.ics)
and official circulars for [2026/27](https://www.tum.de/fileadmin/w00bfo/www/Studium/Im_Studium/Termine_Fristen/251118__Rundschreiben__Termine_und_Feiertage_2026-2027_final.pdf)
and [2027/28](https://www.tum.de/fileadmin/w00bfo/www/Studium/Im_Studium/Termine_Fristen/Rundschreiben_Termine_und_Feiertage_2027-2028.pdf)
supply the teaching periods, [Bavarian public holidays](https://www.gesetze-bayern.de/Content/Document/BayFTG-1),
Christmas and Pentecost breaks and special events from January 2026 through September 2028.
A date outside this range or an undated test clock uses an ordinary teaching week.
The holiday list follows the dates published by TUM for its Bavarian campuses.

- Changes of class are modelled on a half-hour rhythm. This is a demand estimate. Individual class
  timetables are unavailable. Garching student assemblies interrupt this pattern from 10:00 to 11:30,
  Dies Academicus from 10:00 to 13:00 and Sustainability Day from noon. Welcome@TUM affects
  first-year students, so the model only reduces the afternoon peak. Staff and exam visitors
  still use the paths between terms.
- The [operator's timetable](https://www.studierendenwerk-muenchen-oberbayern.de/gastronomie/standorte-und-oeffnungszeiten/garching/)
  lists food service at the Mensa from 10:45 to 14:00 on weekdays and the StuBistro counter until
  15:00 Monday to Thursday during term, 14:00 Friday. Between terms the combined lunch flow ends
  at 14:00 every weekday. Both counters close from 24 December 2026 through 6 January 2027 and
  from 24 December 2027 through 7 January 2028. The last closure extends one day beyond TUM's break.
- Walking speeds use three overlapping synthetic adult age bands. The target means of 1.36, 1.39
  and 1.29 m/s for 20–39, 40–59 and 60–79 fall inside the range of comfortable group means in
  [Bohannon, 1997](https://doi.org/10.1093/ageing/26.1.15). These speeds and the age mix are
  illustrative. They do not describe the TUM population.

The [MVG schedule feed](https://www.mvg.de/verbindungen/Fahrplandaten.html), archive dated
14 December 2026, was checked for U6 arrivals on 16–20 and 25 December. The check applied
`calendar_dates.txt` exceptions to `calendar.txt`, selected route `de:mvg:6|U6|U:` and counted
inbound trips at `de:09184:460:11:51` and `de:09184:460:11:52`, excluding trips starting there.
Wednesday daytime service ran every ten minutes with alternating four- and six-minute gaps
around 07:00–09:20 and 16:50–19:10. The Saturday and Sunday daytime samples ran every
twenty minutes.

The game keeps the same train clock for the sound, the platform and the pedestrians. The sampled
service frequency influences estimated crowd size only. A regular teaching-day pulse sends 16 people
to the exits after a 16-second ascent, rising to 22 in peak windows and falling to five on weekend
daytimes. This does not reproduce exact departure minutes, disruption notices or overnight service.
Walking demand updates during play, with departures away from the camera. Fixed groups, including the
lunch scene, are selected at load time and remain stable during that visit.

`node tools/check/calendarFlow.mjs` checks the schedule and counts actual actor placements for
Thursday 15 October 2026 at 11:00. It counts 467 slots across the campus. Distance culling and
the separate underground scene determine which are visible. The count excludes the player,
drivers and cyclists.

| Group | Slots |
| --- | ---: |
| Footway network | 167 |
| MW court and Faculty Street | 12 + 36 |
| MI interior and square | 51 + 15 |
| Galileo | 37 |
| Mensa | 107 |
| Station approaches | 17 |
| Underground platform and train | 25 |

Run `node tools/check/footways.mjs` to verify connectivity, sampled route clearance, time changes,
crossing priority and the three pedestrian detail levels. `node tools/check/vehicles.mjs` checks separation
from parked cars. Rebuild with `node tools/bake/footways.mjs <overpass-highways.json> assets/autumn/paths.json`.
This bake used the 2026-12-15 23:52 UTC OSM snapshot. The additional entrance and passage checks use
the 2026-12-16 OSM API data. All map-derived coordinates are © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
