# MyRadl rental bike: research dossier (batch 4b.2)

Status: research finished 2026-12-14, nothing modelled. Proportions are measured from two side-on press photos
(perspective-corrected, scaled by the chain pitch); widths are estimated. Colours are sampled from photos. The station
list comes from the live GBFS feed (CC0). The brand question is open for the owner. Unsure points are listed at the end.

MyRadl is the regional bike-sharing scheme of Munich and the MVV area. nextbike GmbH (Leipzig) runs it and MVV
coordinates it. It started on 7 May 2026 and replaced MVG Rad in the Landkreis, where MVG Rad had stopped on
30 September 2025. There are two bikes, both from nextbike's 2025 generation: the **Classic** (GBFS type 346, "p-nextbike frame")
and the **E-Bike** (type 348, "s-nextbike frame", mid motor, battery in the down tube). There are no cargo bikes. Both have
the same wheels, basket, cockpit and rear-wheel panels. **Recommendation: model the Classic first.** It is the more common
bike in Garching (71 of 122 bikes in town, and 12 of 20 at the campus stations, on 2026-12-14). The E-Bike is a variant
that changes the down tube, the bottom bracket and the stickers.

## Sources

| Source | Used for | Licence |
|---|---|---|
| nextbike GBFS v2.3, system `nextbike_ml` "MyRadl": `https://gbfs.nextbike.net/maps/gbfs/v2/nextbike_ml/gbfs.json` (vehicle_types, station_information, station_status, system_information), fetched 2026-12-14 22:04 UTC | Vehicle types and part lists, station names, points and areas, bikes per station | CC0-1.0 (stated in system_information) |
| nextbike live map API `https://maps2.nextbike.net/maps/nextbike-live.json?city=1278` (Garching b. München) | Station type (`terminal_type: traffic_sign`, `bike_racks: 0`), bike numbers and counts per type | public feed, no licence stated: facts only |
| OpenStreetMap through the repo's Overpass cache `data/cache/osm.json` (2026-12-14) | 4 `amenity=bicycle_rental` features, `bicycle_rental=dropoff_point`, note "MVV Mobilitätspunkt", check_date 2026-06-05 | ODbL (already credited) |
| MVV press photos `https://www.mvv-muenchen.de/fileadmin/mediapool/downloads/presse/260429_MyRadl_Klassisch_MOR08766.jpg` and `..._Pedelec_MOR08754.jpg` (4568×3045, Sony A7 III, 49 mm, 2026-02-26) | **Main measurement photos**: Classic no. 99411 and E-Bike no. 99909, left side, square to the camera, in front of a weathering-steel wall; colours | © LHM/MOR, Dobner/Angermann. Reference only, never redistributed |
| MVV press `260309_My_Radl_final-MOR00184.jpg` (6000×4000, two e-bikes ridden in the Olympiapark), `260507-Presse_My_Radl-MOR04124.jpg` (launch), `261105_My-RadlNews_Oly_web.jpg` | Wheelbase check, rider on bike, saddle height in use | © LHM/MOR. Reference only |
| myradl.de photos (burned-in credit "Foto: LHM/MOR, DobnerAngermann"): MOR01523 (E-Bike rear-right 3/4: rear light, mudguard, chain guard, sunlit colours), MOR01582 (bikes at a U-Bahn exit, right side, funding sticker), MOR02120 (Classic ridden, left), MOR02680 (four riders on a bridge), MOR09743 (Classic 99411 right side with chain guard, front end, basket), MOR01101 (two bikes, front 3/4) | Right side, front end, basket, rear | © LHM/MOR. Reference only |
| myradl.de `Logo.svg`, `Framelock.svg`; muenchen.de `logo-claim-myradl.jpg.webp` | Logo colour `#1E0A8C`, illustration blue `#002AC0` | © MVV / nextbike. Reference only |
| Wikimedia Commons, Category:MyRadl (München): "File:MyRadl Fahrräder vor der Auslieferung (München) 01.jpg" and "... 02.jpg", User:Wikitarisch, 2026-04-16, depot in Munich before delivery | Front 3/4 rows: baskets, QR plates, solar floor, cockpit covers, panel tops. The only openly licensed photos of the bike | CC BY-SA 4.0 (credit needed if ever shown; reference only for modelling) |
| Panoramax | Searched the campus: 79 photos, all from 2021, so none show MyRadl | CC BY-SA 4.0 |
| Press releases: landkreis-muenchen.de (start 7 May 2026, award), mvv-muenchen.de (award 5 Feb 2026, ~6,800 bikes; 116,000 trips after six weeks; after six months >900,000 trips and >129,000 customers), muenchen.de (prices, frame lock), myradl.de FAQ (station types, rules; imprint nextbike GmbH, Karl-Heine-Straße 46, 04229 Leipzig) | The scheme today | facts only |
| MVV "Mobilitätspunkte" guide `.../downloads/mobilitaet/2026_MP_Leitfaden_A4_jm09.pdf` (sections 5.1-5.4) | Stele dimensions, ground markings, area per bike | © MVV. Facts only |
| MVV page "MyRadl PR-Materialien / Druckvorlagen" | The brand question | facts only |
| zagdaily.com, micromobilitybiz.com (2025) | nextbike's 2025 bike generation, SMARTbike 2 UE and e-SMARTbike 2 UE SWAP | facts only |

Google Street View and Google Earth were not used. No accounts and no logins. Every request used the User-Agent
`campus-sim-texture-tool/1.0`. All downloads are in `research/myradl/dl/` and were treated as data only.

## The scheme today (December 2026)

- **Name:** "MyRadl" (wordmark written "myRadl"; claim "Für München und die Region"). The name has not changed since launch.
- **Who runs it:** Munich, the MVV area districts and their municipalities commissioned it, and MVV ran the tender. nextbike
  won the contract on 5 February 2026. Customer contact goes to nextbike (`myradl@nextbike.de`). In Landkreis München, 20
  municipalities take part, Garching among them.
- **Size:** about 6,800 bikes at about 1,000 stations, 185 of them in Landkreis München. On 2026-12-14 the feed listed
  3,738 bikes in Munich (1,926 Classic, 1,812 E-Bike) and 122 in Garching (71 Classic, 51 E-Bike) at 21 places.
- **Renting:** through the MVV app, MVGO or the nextbike app. You scan the QR code, the frame lock opens, and you push the
  lever down to lock the bike when you return it. Returns are only allowed at stations: €20 extra outside a station and
  €25 outside the area. Classic €1 per 30 min (€9 per day), E-Bike €3 per 30 min (€18 per day). Maximum load 100 kg.
  E-Bike range 70-100 km according to the FAQ, 50 km according to GBFS.
- **Bike generation:** both GBFS descriptions list "BL9 Framelock; fork with integrated steering stop; DLS ready; aluminium
  basket with ad panel; fully enclosed front light; fully enclosed cockpit with mobile phone holder; saddle with
  anti-theft protection; freewheel, roller brake rear and front; BSIOT". Only the Classic lists "and solar panel". Only
  the E-Bike lists "SCUD battery system". This matches nextbike's 2025 generation (SMARTbike 2 UE and e-SMARTbike 2 UE
  SWAP with a mid motor and a swappable battery), but no source names the model for MyRadl.

## Measurements

**Method.** The tyres have a reflective sidewall stripe. I fitted an ellipse to it, and the ellipse gives the bike's
plane and a weak-perspective correction. The chain pitch (12.7 mm, read by autocorrelation along the chain) gives the
absolute scale: 1.717 px/mm on the E-Bike photo and 1.531 px/mm on the Classic. Crank length (171 mm) and saddle length
(270 mm) come out right, which checks the method. The wheelbase-to-wheel ratio was checked on three more photos.
In-plane positions are good to about ±10 mm. The front end on MOR09743 is good to about ±20 mm.

**Wheels.** The tyre is a Schwalbe Delta Cruiser Plus (reflective stripe, E-25 mark) on a black rim. The size is
**26 × 1.75 (47-559)**. The stripe diameter is about 592 mm, which gives an outside diameter of **0.66 m**. 28-inch
wheels are ruled out: their stripe would measure about 642 mm. Loaded radius: **0.33 m**. The plan's WHEEL 0.35 should
be 0.33. Spokes: 36 per wheel (count not certain; 32 also looks right). Both hubs have a roller brake on the left side,
a finned silver disc about 0.10 m across. The rear hub is a hub gear: there is a twist shifter on the right grip,
probably 3-speed on the Classic.

**Wheelbase.** E-Bike 1.084 m and Classic 1.099 m, both photographed with the front wheel slightly steered. Unsteered
that is about 1.10-1.12 m. The plan's WHEELBASE 1.10 is fine.

### Side-view coordinates (metres; origin on the ground under the rear hub, +x forward, +y up)

| Point | Classic (MOR08766, MOR09743) | E-Bike (MOR08754) |
|---|---|---|
| Rear hub | (0, 0.33) | (0, 0.33) |
| Front hub | (1.10, 0.33) | (1.08, 0.33) |
| Bottom bracket | (0.435, 0.264) | (0.465, 0.271) |
| Seat tube top (clamp) | (0.281, 0.696); tube 0.46 m, 70° | (0.332, 0.731); tube 0.48 m, 74° |
| Saddle top middle (as photographed; adjustable) | (0.202, 0.881) | (0.272, 0.948) |
| Saddle nose / tail | (0.338, 0.865) / (0.061, 0.844) | (0.404, 0.924) / (0.134, 0.954) |
| Bridge strut, down tube to seat tube (Classic only) | (0.535, 0.467) to (0.377, 0.456) | none |
| Head tube top / fork crown (MOR09743, rough) | (0.788, 0.957) / (0.928, 0.666) | not measured |
| Handlebar centre | (0.806, 0.973) | (0.848, 1.028) |
| Grip end (swept back) | about 0.18 m behind the bar centre, (0.629, 1.005) | similar |
| Basket, rear top / front top | (0.819, 0.941) / (1.158, 0.913) | same basket |
| Basket bottom | y 0.71-0.72 | same |
| Front lamp (under the basket front) | (1.113, 0.739) | same |
| Front mudguard, rear end | (0.809, 0.629) | similar |
| Lock box, top / bottom | (0.238, 0.673) / (0.099, 0.503) | (0.254, 0.697) / (0.158, 0.538) |
| Kickstand pivot / foot (left side) | similar | (0.416, 0.234) / (0.514, 0.0) |
| Rear light (centre) | (-0.30, 0.60) | (-0.282, 0.617) |
| Rear mudguard tail | (-0.331, 0.474) | (-0.326, 0.492) |

Notes:
- The head angle reads 64° on MOR09743, which is too slack: it would give 0.15 m of trail. Use **68-70°**, with the
  steering axis through the fork crown point, which gives about 0.08 m of trail.
- The bottom bracket is about 0.26-0.27 m up. The plan's crank centre at 0.28 is close enough.
- Saddle top 0.88-0.95 m as photographed, adjustable; the plan's 0.92 m fits.
- Saddle middle 0.19-0.23 m behind the bottom bracket; the plan has 0.17.
- Crank 0.17 m (measured 171 mm). Chainstay about 0.44 m (long, to clear the hub gear and panel).

### Parts, one by one

- **Frame (Classic, p-frame).** Silver aluminium step-through frame. The down tube is one large, flat oval hydroformed
  tube, about 80 mm deep in side view and 50-60 mm wide (width estimated). It runs straight at about 45° from the head
  tube into a bottom-bracket shell that is wider than the tube. The seat tube is about 40 mm and slightly flattened. A
  short bridge strut (about 35 mm) joins the middle of the down tube to the seat tube about 0.46 m up. The chainstays are
  about 25 mm. The seat stays are mostly hidden behind the rear-wheel panels. The head tube is tall, about 0.32 m. On
  the left side, the 5-digit frame number (for example "99411") is printed in black, about 25 mm high, along the seat tube.
- **Frame (E-Bike, s-frame).** The down tube is deeper, about 0.10 m. It has a dark navy-black battery cover set into it
  on the upper side and runs into a large black mid-motor housing around the bottom bracket. The motor housing is about
  0.22 m long and 0.25 m tall, with a round boss. There is no bridge strut. The seat tube is slightly taller.
- **Fork.** Black, rigid, straight blades. The front roller brake is on the left side. The "integrated steering stop"
  limits how far the bars turn, because the basket turns with the fork. The limit is not measured; ±55° is a fair guess.
- **Cockpit.** A one-piece moulded black cover, shaped like a wing, wraps the stem and the middle of the bars. It holds
  a sprung phone clamp in the middle. The bars are swept back about 0.18 m. Black grips, about 0.13 m long. A twist
  shifter ring sits on the right grip. The brake levers are silver alloy. A small ring at the left grip is probably the
  bell. Bar width estimated at 0.58-0.62 m. The bar centre is 0.97-1.03 m above the ground.
- **Basket (on the fork, steers with it).** A black-coated aluminium tube frame, about 0.34 m long (front to back),
  0.20-0.23 m deep and an estimated 0.30-0.34 m wide. Thin black wires are tensioned across the sides in a V pattern,
  4-6 per side. Inside, at the back, stands a black plate about 0.10 × 0.14 m with the blue QR sticker. On the front
  sits a curved ad panel, about 0.115 m tall, in a black plastic frame with a blue insert. On the Classic the basket
  floor is a dark blue-black solar panel with a silver cell grid; the E-Bike has a plain dark floor.
- **Front light.** An enclosed round LED lamp with a chrome-like reflector, about 70 mm across. It sits under the front
  bottom edge of the basket, right above the front hub. On the Classic it runs from the solar panel, on the E-Bike from
  the battery. No dynamo is listed.
- **Mudguards.** Black plastic. The front one runs from behind the fork crown over the tyre to about hub height in front.
  The rear one comes out under the panels and ends in a tail at about 0.48 m. The tail carries a small round "my" logo
  sticker: white letters on blue, about 35 mm.
- **Rear-wheel panels (the big signature part).** A black plastic shroud covers the upper front quarter of the rear
  wheel on both sides. Its outline is the same on both sides:
  - Top edge: horizontal, from the lock box back to x ≈ -0.29 to -0.31. It is 0.68 m up on the Classic and 0.73 m up
    on the E-Bike.
  - Rear edge: drops to about 0.60 m and carries the red rear light.
  - Lower edge: a convex curve from that corner down and forward to the chainstay just ahead of the rear hub. Classic
    curve points, measured as x, y above the ground: (-0.295, 0.604), (-0.250, 0.503), (-0.161, 0.415), (-0.073, 0.349),
    (0.015, 0.300). E-Bike: (-0.260, 0.633), (-0.191, 0.512), (-0.104, 0.430), (-0.028, 0.368), (0.067, 0.327).
  - Bottom edge: runs forward along the chainstay to x ≈ 0.31-0.37.
  - Front edge: rises along the seat tube, with a notch around the lock box.

  A black rim about 20-25 mm wide frames a slightly inset blue panel on each side. A rounded black lid closes the top. A
  narrow blue and white sticker strip with QR codes and the bike ID runs along the top of the lid. Outer width estimated
  at 0.13-0.15 m; the sides bulge slightly.
- **Panel graphics.** Both sides carry "myRadl" in white rounded letters. They are about 0.27 m wide with capitals about
  50 mm tall, set 0.08-0.13 m below the top edge (baseline 0.55 m up on the Classic, 0.575 m on the E-Bike). The Classic
  panel is otherwise plain blue. The E-Bike panel adds a lilac band about 0.12 m tall across its lower part, from the
  curved edge forward. The band ends in front in a yellow disc 0.11 m across with a blue lightning bolt. Disc centre
  about (0.02, 0.45). Some right-side panels carry a white oval funding sticker (BMUKN/NKI).
- **Down-tube decal.** On the upper part of the down tube, on both sides: a blue rounded rectangle, about 0.20 × 0.06 m,
  with white "myRadl" reading down the tube. The E-Bike adds a small yellow bolt disc at the decal's top end. Below it is
  a white pill, about 0.22 × 0.03 m, with blue text "Dein Rad der Stadt München und der Region".
- **Lock (BL9 Framelock).** A black box, about 0.17 m long, 0.09 m wide and 0.07 m deep (width and depth estimated). It
  sits on the back of the seat tube with its top at 0.67-0.70 m, angled with the tube. Its bolt reaches into the rear
  wheel. On top is a small white label with pictograms, and there is a lever on the side, partly blue (not sure).
- **Saddle and seat post.** A black comfort saddle with an anti-theft clamp, about 0.27 m long and an estimated 0.20 m
  wide. Silver seat post, about 30 mm, with a quick-release clamp. The saddle height is set by the rider.
- **Drive.** On the right side, a black chain guard covers the chainring and the upper run of the chain. The lower run is
  open. On the left you see a black guard ring on the chainring. Crank arms are silver alloy on the Classic and black on
  the E-Bike. Pedals: black platform with a silver cage, about 0.10 × 0.07 m.
- **Kickstand.** A single black leg on the left side. It pivots just behind the bottom bracket and its foot reaches the
  ground slightly ahead of it, so the bike leans left; the plan's 8° is fine.
- **Rear light.** A red oval reflector light, about 60 × 85 mm, with a bright rim, on the rear edge of the panels at about
  0.60 m. It faces backwards.

### Colours (sampled sRGB; the photo named)

Both main press photos have the sun behind the bike, so their left-side values are in shade. MOR01523 is in sun.

| Surface | Sampled | Photo | Suggested finish (sRGB, roughness, metalness) |
|---|---|---|---|
| Panel blue | `#0138BE` sunlit; `#1D33AD` / `#1D32B0` shade; `#2B4BB5` shade | MOR01523; MOR08766; MOR08754 | `#0A34BC`, 0.35, 0 (foil on plastic). Official illustration blue is `#002AC0` (Framelock.svg) |
| White lettering | `#E4E8F1` | MOR08754 | `#F2F4F8`, 0.35, 0 |
| Lilac band (E-Bike) | `#99A2E8` sun; `#98A2DD` shade | MOR01523; MOR08754 | `#98A2E2`, 0.35, 0 |
| Yellow disc (E-Bike) | `#F9F221` sun; `#DFE054` shade | MOR01523; MOR08754 | `#F0EA2E`, 0.35, 0 |
| Frame silver | `#888A96`, `#8C8F9B` (down tube, shade); `#949494` (E-Bike down tube, shade); `#A8A8AA` (E-Bike seat tube) | MOR08766; MOR08754 | `#B8BABE`, 0.42, 0.6 (silver powder coat, shading 4) |
| Black plastics (shroud rim, cockpit, lock) | `#28282D`, `#2D3640`, `#232C37` (shade); `#363436`, `#3A3A3B`; `#3B3940` chain guard in sun | MOR08766; MOR08754; MOR01523 | `#26272A`, 0.6, 0 |
| E-Bike motor housing | `#3E3E41` | MOR08754 | as black plastic |
| E-Bike battery cover | `#465470` (navy-black, slightly glossy) | MOR08754 | `#1F2633`, 0.4, 0 |
| Saddle | `#42537A`, `#455582`: blue is sky reflected on a semi-gloss black | MOR08754; MOR08766 | `#1F2024`, 0.45, 0 |
| Grips, tyres | `#232731` | MOR08766 | `#1C1C1E`, 0.85, 0; tyre stripe `#BDBDBD`, 0.5 |
| Rear light | `#8C312E` (sun) | MOR01523 | `#B0302A`, 0.3, 0 |
| Roller brakes, brake levers, seat post, Classic cranks | bright alloy | all | `#C8CACC`, 0.3, 0.9 (bare metal, shading 3) |
| Solar floor (Classic) | dark blue-black with a silver grid | MOR08766 | `#1A2233`, 0.15, 0.2 |
| Logo violet (web and print, not the panels) | `#1E0A8C` | Logo.svg, logo-claim | only if the logo is used |

## The stations

**What they look like.** Every Garching station is **virtual**: GBFS `is_virtual_station`, `terminal_type:
traffic_sign`, `bike_racks: 0`; OSM `bicycle_rental=dropoff_point`. There are no docks. Bikes stand free on their
kickstands inside a small geofenced area of 12-27 m². The myradl.de FAQ names three kinds of station: marked places with
signs and racks, places with ground markings only, and virtual ones shown only in the app. Outside Munich there is
"mostly a stele or a sign for the mobility point, sometimes ground markings or bike racks". Bikes must not be locked to
public bike racks.

Four of the five campus stations are tagged "MVV Mobilitätspunkt" in OSM. The MVV design guide (2026) describes the
standard Mobilitätspunkt furniture:
- **Stele.** Basic version: a sign without electronics, **2.80 m high, 0.60 m wide, 70 mm deep**, grey film on a
  standard profile on two feet. Standard version: 3.30 m × 0.70 m × 117 mm, with a solar panel on top and a back-lit
  logo. From the top down: the "mp." logo (a blue letter in a green ring, 58 cm), the station name (15 cm), pictograms
  of the services (42 cm), a map with information (95 cm), partner logos (55 cm) and a base (10 cm).
- **Ground marking.** A white outline rectangle (white makes it a legal marking). Inside it there is a green line or a
  green triangle (RAL 6018, yellow-green) and white bike pictograms.
- **Signs.** A blue "P" sign with a white supplementary plate showing bike and scooter pictograms.
- **Space.** Plan about 1.8 m² per bike.

I found no photo of a Garching campus station after the launch (Panoramax only has 2021). So the stele is a reasonable
guess for the U-Bahn station, and a P sign with a white marked area is a reasonable guess for the others. All of this
is unverified on site.

**Stations on and next to the campus** (GBFS, CC0; live 2026-12-14 22:03 UTC). EPSG:25832 E/N; world x = E - 698000,
z = 5349000 - N. The area bearing is the long edge, measured clockwise from north.

| ID | Name | WGS84 | E / N | World x, z | Area (world) | Bikes at the time | Nearby |
|---|---|---|---|---|---|---|---|
| 95483 | U-Bahnhof (Garching Forschungszentrum) | 48.264969, 11.671454 | 698247.8 / 5349201.2 | 247.8, -201.2 | x 245.0..252.0, z -202.6..-198.8; 12.4 m², 7.2 m long at 105° | 3 E-Bike | Bus stop "Garching, Forschungszentrum (U)" and its canopy, 24 m from place `u6-b`. OSM node at (241.1, -200.4) |
| 95484 | Campus West (Garching Forschungszentrum) | 48.263358, 11.665104 | 697782.8 / 5349005.7 | -217.2, -5.7 | x -220.1..-214.3, z -9.7..-1.9; 27.1 m², 7.1 m at 19° | 4 Classic, 1 E-Bike | OSM way/998470850 is the same 3.7 × 7.2 m rectangle (corners (-218.0, -9.8), (-214.5, -8.7), (-216.7, -1.8), (-220.2, -3.0)). Wiesäckerbach 24 m, TUMorrow Factory 56 m |
| 95485 | Lichtenbergstraße (Garching Forschungszentrum) | 48.268109, 11.669114 | 698062.0 / 5349544.1 | 62.0, -544.1 | two bays of about 2.6 × 4.4 m at x 57.1..59.7 and 64.2..66.8, z -546.9..-541.1; 22.2 m² | 6 Classic, 2 E-Bike | Next to the covered TUM bike parking. Interim NAT/OCS 46 m, place `interims-nat` 61 m. OSM node at (65.3, -544.2) |
| 95489 | Campus Nord (Garching Forschungszentrum) | 48.266811, 11.674689 | 698480.7 / 5349414.2 | 480.7, -414.2 | x 478.2..483.0, z -415.9..-412.5; 13.8 m², 4.9 m at 98° | 2 Classic | 2.5 m from a covered bike shelter on James-Franck-Straße, about 100 m from Physics I. **Not in OSM** |
| 95482 | Siemens/SAP (Garching Forschungszentrum) | 48.264493, 11.661396 | 697503.3 / 5349122.3 | -496.7, -122.3 | x -500.9..-492.4, z -124.5..-120.2; 24.9 m², 8.2 m at 100° | 2 E-Bike | Office at Friedrich-Ludwig-Bauer-Straße 5, 39 m from place `sap`. OSM node at (-490.1, -122.6). Inside the baked extent |

The other Garching stations are off campus: Heidenheimer Str., Carl-von-Linde-Str., Dieselstr., Garchinger See, Jahnstr.,
Lilienthalstr., Maibaumplatz, Maier-Leibnitz-Str., Parkring Ost and West, Prof.-Angermair-Ring, U-Bahnhof (P+R) Hochbrück
(the largest, 25 bikes), Untere Strassäcker, Voithstr., and Schleißheimer Str. – SAP/Swiss Life. The snapshot was taken
at night, and counts change hour by hour. For the game, 2-6 bikes per campus station at 0.6-0.7 m spacing, standing on
their kickstands, look right.

## The brand

- MVV's page for MyRadl PR materials says that all materials are under copyright and that **the logos are protected as
  word-and-figurative marks** ("Wort-Bild-Marke ... rechtlich geschützt"). Use and reproduction rights are only for
  promoting MyRadl by the parties that commissioned it, and the CD manual governs the logo. The photos are credited
  "LHM/MOR, DobnerAngermann". myradl.de is © 2026 nextbike GmbH.
- I could not find the register entry. A web search turned up no DPMA or EUIPO entry for "MyRadl", and an automated
  TMview query was rejected by its firewall. The owner of the mark (MVV, the City of Munich or nextbike) is therefore
  **unverified**. The panel and basket shapes are nextbike's standard design, used in many cities; any registered
  design for them was not checked.

**Advice (the owner decides):**
- **A. Recommended for a public release: the livery without the logo.** Keep the colours, the panel and basket shapes,
  the silver frame and the black plastics. Leave the panels plain blue, or put a neutral word on them that does not echo
  the mark (not "Radl" in the same lettering). Drop the "my" mudguard logo and the QR stickers, or show them as blank
  white rectangles. The bike still reads as "the blue rental bike" to anyone who knows campus. Text in place cards or
  credits may name the real service plainly ("MyRadl station Campus West") and say the project is not affiliated.
- **B. Full livery with the "myRadl" wordmark.** This is closest to the real thing, but the protected logo would be
  redistributed in a public web app. Do this only with written permission from MVV GmbH (their materials are not for
  third parties). This is the same open question as the TUM lettering on the hoodie.
- Either way, keep the lettering in a small decal texture or as separate decal quads, so that it can be swapped without
  remodelling.

## Parts list for the modeller

Build it in code like `src/world/props.js`: parts with finishes, `tube`, `bent`, `lathe`, `bevelBox`, merged into one
skinned mesh with one draw call, and two LODs. The 7 bones follow plan 4.4. Rest pose: bike upright, steering straight,
cranks horizontal. Axes: +x forward, +y up, +z to the rider's right.

| Bone | Parent | Pivot (x, y, z) | Moves |
|---|---|---|---|
| root | none | ground under the bottom bracket, (0.435, 0, 0) | the bike body: frame, panels, lock, saddle, rear mudguard, chain guard, kickstand, rear light |
| fork | root | on the steering axis at the fork crown, (0.93, 0.67, 0); axis tilted back 20-22° from vertical (head angle 68-70°) | fork, cockpit, bars, levers, basket with panel, QR plate, solar floor, lamp, front mudguard |
| front wheel | fork | front hub (1.10, 0.33, 0) | tyre, rim, spokes, hub, front roller brake disc (the brake disc may stay on the fork bone) |
| rear wheel | root | rear hub (0, 0.33, 0) | tyre, rim, spokes, hub shell (the roller brake and hub-gear arm stay on root) |
| crank | root | bottom bracket (0.435, 0.264, 0) | chainring, both crank arms, spindle |
| pedal L / pedal R | crank | crank ends at 0.17 m, z = ∓0.09 | pedal bodies; they counter-rotate to stay level |

**Near LOD, about 4,400 triangles (Classic):**

| Part | Bone | Shape | Tris |
|---|---|---|---|
| Down tube (flat oval 80 × 55 mm, 12 sides, 6 rings with a slight bend), seat tube (8 sides), head tube (10 sides), bridge strut, BB shell | root | `tube` / `lathe` | 420 |
| Chainstays and seat stays (8 sides; seat stays can be partial behind the panels), dropouts | root | `tube` | 180 |
| Rear panels: 2 side panels (outline about 24 points; black rim as a bevelled frame, blue insert inset 3 mm), top lid with a rounded edge, rear edge strip | root | extruded outline + `bevelBox` | 500 |
| Lock box with notch and lever | root | `bevelBox` | 100 |
| Saddle (sculpted comfort saddle), seat post, clamp | root | `lathe` / custom | 220 |
| Rear mudguard (channel profile, 14 segments) and tail | root | swept profile | 120 |
| Rear light (oval, 12 segments) | root | `lathe` | 40 |
| Chain guard (right) and guard ring (left), chain as a thin strip on the lower run | root | flat profile | 160 |
| Kickstand (leg and foot) | root | `tube` | 50 |
| Rear roller brake disc with fins, hub-gear arm | root | `lathe` | 80 |
| Fork blades and crown | fork | `tube` | 120 |
| Cockpit cover (wing), bars with sweep, grips, shifter ring, two levers, bell, phone clamp | fork | custom, `bent`, `lathe` | 500 |
| Basket: tube frame (top rim, uprights, bottom frame), 8-12 wires as 4-sided tubes, front ad panel (curved, rimmed), QR plate, floor | fork | `bent`, `tube`, `bevelBox` | 450 |
| Front lamp | fork | `lathe` | 50 |
| Front mudguard | fork | swept profile | 100 |
| Tyre (20 × 6 torus), rim (20 × 4), 36 spokes as flat strips (2 tris each), hub (each wheel) | wheels | `lathe` | 2 × 520 |
| Chainring (24 segments; teeth in texture), crank arms, spindle | crank | `lathe`, `bevelBox` | 170 |
| Pedals (platform and cage) | pedal L/R | `bevelBox` | 2 × 60 |
| **Total** | | | **about 4,420** |

The E-Bike variant replaces the down tube and BB shell with a deeper tube, a battery cover and a motor housing
(about +250) and drops the bridge strut. Stickers (panel lettering or blank, down-tube decal, frame number, lid strip,
E-Bike band and disc) go in one small decal atlas, about 512 × 256, or become flat quads. Above about 3 m/s, swap the
spokes for the translucent spoke disc from plan 4.4.

**Far LOD (beyond 38 m), about 300 triangles:**
- Each wheel: a 12-sided flat tyre ring, front and back, plus a disc with a spoke texture. 60 each, 120 together.
- Frame: down tube, seat tube and chainstay as 4-sided boxes. 36.
- Rear panels: two flat 8-point outlines and a lid quad, in blue and black vertex colour. 20.
- Basket box and front panel. 12.
- Bars and cockpit. 24.
- Saddle and seat post. 24.
- Fork. 12.
- Mudguards. 16.
- Crank and pedals. 20.
- Kickstand. 4.

Total about 290. Keep the same 7 bones so that the parked and ridden poses carry over. Parked bikes at the stations can
use the far LOD with a static pose.

## Left out or unsure

- **Widths.** The handlebar (0.58-0.62 m), basket (0.30-0.34 m), panel shroud (0.13-0.15 m) and lock box are estimates.
  No square front or rear photo exists. The two Commons photos are oblique, and the full-resolution download of photo
  01 failed (HTTP 429). One front view at full resolution would settle the widths.
- **Head angle and trail.** Read as 64° from an oblique photo, which is implausible; 68-70° is recommended.
- **Wheel size.** 26 × 1.75 (559) is a measurement of moderate confidence. 27.5-inch (584) cannot be fully excluded,
  though the Delta Cruiser Plus does not seem to come in 584. The difference is 25 mm in radius.
- **Spoke count** (36 or 32), **gear count**, and the **bell** at the left grip are unconfirmed. The **lock lever** may
  be blue.
- **Model name.** "SMARTbike 2 UE / e-SMARTbike 2 UE SWAP" is inferred from the 2025 launches and the matching part
  lists. No MyRadl source names the model.
- **Station furniture on campus.** No post-launch photo. Stele, P sign and ground markings follow the MVV guide, not a
  site visit. Campus Nord is not in OSM.
- **Trademark register entry and owner.** Not verified. Design rights on nextbike's panels: not checked.
- **Frame number position on the right side,** and **which side the lock lever is on.** Seen only partly.
