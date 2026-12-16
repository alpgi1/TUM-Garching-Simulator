# Public streets and regional bus 230

## Sources and scope

The centre lines in `src/autumn/trafficFlow.js` are local metre coordinates
transformed with `tools/config.mjs` from the [campus map extract](https://api.openstreetmap.org/api/0.6/map.json?bbox=11.663,48.260,11.675,48.270).
© OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright).
The [inbound route](https://www.openstreetmap.org/relation/9832010) follows
Anna-Boyksen-Straße and Boltzmannstraße. The [outbound route](https://www.openstreetmap.org/relation/9832009)
continues north and turns west onto Lichtenbergstraße.

| Segment | Source way IDs |
| --- | --- |
| Anna-Boyksen-Straße | 30615927, 1108129216, 4046046 |
| Boltzmannstraße | 14391389, 1223290039, 46195417, 330587895 |
| Lichtenbergstraße | 46717843, 46717844, 30571475, 1203803777, 47852795, 1211997773 |
| Northern feeder | 14854197, 1108128948, 1108128947, 1108128613, 1108128612, 30610971 |

The seven zebra centres come from OSM nodes 148950363, 213363544, 252445845,
140473306, 277698519, 1836775658 and 6815406513. The simulation also yields
to walkers, riders and the player elsewhere. Traffic uses an Intelligent
Driver Model with 1.35 s desired headway. Its right-hand lane offset, priority
at the northern merge, bend speeds, population and stream endpoints are
simulation choices. Both directions shift slightly to clear an object at
Lichtenbergstraße and a lamp beside the northern feeder. Vehicles brake for
people and queues. There is no physical vehicle impact or player driving mode.

## Service pattern

Times and stop locations are adapted from [Münchner Verkehrs- und Tarifverbund GmbH (MVV)](https://www.mvv-muenchen.de/fahrplanauskunft/fuer-entwickler/opendata/index.html),
[CC BY](https://opendefinition.org/licenses/cc-by/), feed version 20261210,
retrieved 2026-12-16. The [GTFS zip](https://www.mvv-muenchen.de/fileadmin/mediapool/developer/opendata/mvv_gtfs.zip)
covers 2026-12-01 to 2027-03-31. The app maps the selected weekday to a sample
winter week, 14–20 December. Treat all trips as a reconstruction, including
when viewing autumn dates. The simulator makes no live transit requests.

The reference route is `de:mvv-muenchen:19-230_230_RegionalBus:1179_3`.
Filter trips by active service ID with calendar exceptions applied, then
read stop_times for the following stops. A weekday sample has 51 arrivals
at Forschungszentrum and 50 departures to Haar. The route runs every
20 minutes during the day and hourly late in the evening.

| Service point | MVV stop ID | Placement |
| --- | --- | --- |
| Boltzmannstraße | de:09184:2073:0:1 | OSM platform 392233400 |
| Forschungszentrum arrival | de:09184:460:31:4 | projected to the eastern lay-by near z = −33 |
| Forschungszentrum departure to Haar | de:09184:460:30:3 | OSM platform polygon 1223208351, front door near z = −149 |

The winter GTFS assigns separate arrival and departure bays. The March 2026
OSM route relations refer to a shared stop farther north. Use the more recent
GTFS bay IDs for the bus, retaining street geometry from OSM. Passenger
exchange, the assignment of trips to the same vehicle, and 20, 27 and 30 s
minimum dwells are illustrative. The bus waits off the traffic lane between
arrival and departure. Traffic delays can shift the simulated departure.

## Vehicle reference

[MVV's operator directory](https://www.mvv-muenchen.de/mvv-im-ueberblick/der-verkehrsverbund/verkehrsunternehmen-im-mvv/)
lists Busbetrieb Josef Ettenhuber GmbH for line 230. The operator assigns
[230 to its Feldkirchen contact](https://www.linienbus-ettenhuber.de/#verlust)
and describes a [mixed fleet](https://www.linienbus-ettenhuber.de/#busflotte).
The [depot photograph](https://www.linienbus-ettenhuber.de/bilder/busflotte/2.jpg)
and [front view](https://www.linienbus-ettenhuber.de/bilder/busflotte/5.jpg)
show an older blue, white and green scheme. Neither identifies a 230 trip.

The model depicts the **2026 MVV regional bus design study**. See
[MVV procurement documents](https://www.mvv-muenchen.de/mvv-im-ueberblick/die-gesellschaft/ausschreibungen/)
and the [public document folder](https://cloud.mvv-muenchen.de/index.php/s/6KAwZNqYB2MnBD3),
“Muster LB 2026 Anlage A (04 - 17)” → “Muster 2026 LB Anl A 05
Fahrzeugdesign+Ausstattung.pdf”, pp. 1–2. The 12 m elevation shows a
cobalt skirt and rear panel (`#003057`), a lime belt and roof edge
(`#C4D600`), black window surrounds and two double doors on the kerb side.
The simulation approximates those proportions within the project’s
12.19 × 2.55 × 3.06 m envelope. Badges and logos are omitted. The tender
calls this an example. The exact vehicle and paint on a given 230 trip
remain unconfirmed. No source artwork or photos ship with the model.

## Destination and access details

The front and kerb-side signs share a 192 × 32 LED matrix. The A 06
vehicle requirements table in the same folder (header dated 2025)
specifies at least 24 rows for a matrix sign.
A 05 p. 17 illustrates one- and two-line destinations and specifies
“MVV-Betriebsfahrt” for empty moves. The two-line layout here is a
reconstruction using the MVV feed's `stop_headsign` at each origin.
The operator’s actual display export was unavailable.

| Phase | Display |
| --- | --- |
| Arrival via Boltzmannstraße, through unloading at stand 4 | 230 Garching, Forschungszentrum (U) |
| Layover after the doors close, empty transfer or final empty run | MVV-Betriebsfahrt |
| Boarding at stand 3, then departure via Lichtenbergstraße | 230 Haar (S) über Ismaning |

All 57 line 230 trip records departing stand 3 in the feed call at
Ismaning (`de:09184:2040:1:3`). These are schedule variants across
service days. The added via line and the moment the signs change are
simulation choices.

A 05 pp. 13–15 inform the full green front entrance floor, the 60 mm
green strip at the second door, contrasting grab rails, hairpin handle
and warm pools of light on the pavement when the doors open. The
vestibules are shallow models for observing the passenger exchange.

## Check

View `?at=233,-143,-90,0&t=11:16` and wait 35 seconds for boarding at stand 3, or
`?at=213,-33,-90,0&t=11:03` for the arrival. Use `&traffic=0` to
remove moving vehicles independently. Run `node tools/check/traffic.mjs`
for lane support, crossing decisions, timetable, passenger animation,
paint placement, display changes, entrance floors, kerb lighting, culling
and rectangle separation over a 21-minute drive.
