Status: researched in batch 5b for a later wave; not modelled yet.

# Atom-Ei: the old research reactor FRM (1957)

Model: none yet. Belongs with `frm2.md` (the new reactor next to it), `reactor-fence.md` (the fence around both) and the
gate building in `frm2-gate.md`.

The first research reactor of Germany, Forschungsreaktor München (FRM), FRM II code UYK, TUM building 5215, listed monument
(BLfD D-1-84-119-13). An egg-shaped dome clad in aluminium standing seam, about 30 m high and 30 m wide, inside a ring of
low flat-roofed buildings with a glazed lean-to canopy all round. It is the landmark of the campus.

Facts (from the FRM brochure "40 Jahre Atom-Ei" and frm2.tum.de news):

- Design, working drawings and artistic direction: Prof. Dr. Gerhard Weber (TH München). Builder Wayss & Freytag; MAN the
  mechanical part, Siemens-Schuckert the electrical plant.
- Building began on 6 November 1956, topping-out 12 January 1957, first criticality 31 October 1957, shut down 28 July
  2000. The fuel left in 2002; since 2014 the inside is being stripped, the listed shell stays unchanged.
- The shape follows the Zeiss planetarium domes: a half rotational ellipsoid, 30 m high, 30 m across.
- The skin: sheet-metal panels made in 1957 by the roofing firm Täumer, never replaced. A repair in 2009 put about 150 small
  aluminium patches over hairline cracks, keeping the look. The top cover, about 8 m across, was resealed in 2015.

## Which part is the egg

The name "Atom-Ei (FRM)" sits on seven LoD2 buildings. Only **5284450** contains the egg, and it is wrong in shape:

| LoD2 | LoD2 says | what it really is | top (y) |
|---|---|---|---|
| 5284450 | building 31001_3020, roof type 3700 (dome), circle r 24.5 about (455.6, -309.3), h 30.6 | the egg **and** the ring building. LoD2 puts a 30.6 m dome on the whole r 24.5 disc; the real egg is r 15.5, the ring between r 16.4 and 24.5 is flat at 8.7-9.2 | 34.8 |
| 108698323 | canopy 51009_1610, x 455-464, z -336 to -333 | the flat canopy over the north entrance | 10.2 |
| 108698332 | canopy, x 448-457, z -286 to -283 | the front of the south wedge | 8.4 |
| 108698333 | canopy, x 429-432, z -318 to -309 | the front of the west wedge | 8.4 |
| 108698338 | canopy, x 428-448, z -309 to -283 | the glazed canopy ring, south-west quarter | 7.3 |
| 108698339 | canopy, x 456-483, z -336 to -282 | the canopy ring, east half, together with the east link to the guide hall | 8.8 |
| 108698340 | canopy, x 430-455, z -337 to -317 | the canopy ring, north-west quarter | 7.1 |

The model should replace all seven. The place card (4b map) should name only the egg. OpenStreetMap is closer: way
23316556 (ref 5215), with parts 503735150 (the dome, r about 16.5, height 30, min_height 3) and 579516367 (the flat ring,
height 3).

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022 (Bayerische Vermessungsverwaltung) | dome profile and centre, ring, wedges, canopy heights, rooftop plant | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | radial joints of the ring roof, canopy ribs, ground around | CC BY 4.0 |
| LoD2 buildings (same) | the seven parts above | CC BY 4.0 |
| OpenStreetMap | ref, monument number, dates, the ring road, the fence | ODbL |
| frm2.tum.de: brochure "40 Jahre Atom-Ei" (PDF); news "Dachsanierung am Atom-Ei" (2009), "Wer ist dem Atom-Ei aufs Dach gestiegen" (8 June 2015), "Atom-Ei wird entkernt" (11 June 2014) | facts above | short facts only |
| Commons: "Forschungsreaktor Garching 20.jpeg" (2015-10-09, from the south) | skin up close, ring facade, south wedge, canopy | CC0 |
| Commons: "Atomei.JPG" (2010-09, from outside the fence, most likely from the north) | whole egg, panel rhythm, ladder, fence | CC BY 3.0 de |
| Commons: "Forschungsreaktor München 1.jpg", "... 2.jpg", "... 4.jpg" (2011-09-30) | north entrance from the road between the support buildings | CC BY-SA 3.0 |
| Commons: "FRM2 2012 02.jpg", "FRM2 2012 03.jpg", "FRM2 2012 04.jpg" (2012-12-12, snow, from the south-west and south) | egg and FRM II together | CC BY-SA 3.0 |

Not fetched yet but worth getting (titles from `photos.md` and searches): "Forschungsreaktor München 3.jpg", "Forschungsreaktor
München 3A.png", "FRM2 2012 01.jpg", "FRM2 nacht.JPG", "Tum frm2.jpg", "FRM2.jpg", "Forschungsreaktor München I (FRM I).jpg",
"Forschungszentrum Garching - Blick zum Atom-Ei und FRM II (4040118329).jpg". Panoramax has **no** photos anywhere in the reactor
area (its only Garching sequence lies at x 100-200, z 0-100). The site is fenced, so every ground photo is from outside the fence.

## Measurements

World metres, y above 470 m. Angles are compass degrees about the egg's centre (0 north, clockwise), as `polar()` in
`tools/models/kit.mjs` takes them. The ground around is 4.0-4.2.

### The egg

- Centre **(455.69, -309.31)**: the centre of a circle fitted to each 1 m slice of points stays within 2 cm from y 10 to 31.
  The egg is upright and rotationally symmetric: profiles in the north, east, south and west quarters agree within 3 cm.
- Apex **34.77** (30.6 m above the ground).
- The laser sees the dome from y 10 upwards; below that the ring hides it.
- Profile (median radius of each slice):

| y | 10.25 | 11.25 | 12.25 | 13.25 | 14.25 | 15.25 | 16.25 | 17.25 | 18.25 | 19.25 | 20.25 | 21.25 | 22.25 | 23.25 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| r | 15.15 | 15.06 | 14.96 | 14.82 | 14.67 | 14.51 | 14.29 | 14.08 | 13.85 | 13.59 | 13.32 | 12.99 | 12.66 | 12.26 |

| y | 24.25 | 25.25 | 26.25 | 27.25 | 28.25 | 29.25 | 30.25 | 31.25 | 32.25 | 33.25 | 33.75 | 34.25 | 34.75 | 34.77 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| r | 11.84 | 11.36 | 10.83 | 10.24 | 9.61 | 8.93 | 8.18 | 7.25 | 6.13 | 4.73 | 3.89 | 2.78 | 1.24 | 0 |

- Fits. An ellipse r²/A² + (y - y0)²/B² = 1 gives **y0 4.80, A 15.47, B 30.00**, rms 8 cm: the brochure's "half ellipsoid,
  30 m high, 30 m across" with its equator just above the ground. A superellipse fits better (rms 4 cm: y0 8.75, A 15.10,
  B 26.10, exponent 1.90) but needs a made-up base. Use the table for y 10-34.77 and the ellipse below y 10 (r 15.2 at y 10,
  15.47 at y 4.8); the two agree within 7 cm at the seam. The ellipse is 0.2 m too wide near the top (y 33-34.5), where the
  real dome flattens into the cover.
- The top cover: about 8 m across (2015 news), so its edge is at r 4 near y 33.7. In the aerial photo it is a smooth bright
  disc without strips.
- The skin (Garching 20, Atomei.JPG; reading of photos): matte silver-grey aluminium in meridional strips with standing seams,
  about 0.6 m wide at the bottom (about 150-160 round), panels about 2.5-3 m long with the horizontal joints staggered from
  strip to strip. Strips narrow towards the top and some stop, so the seams do not crowd. Colour varies from strip to strip
  (light silver to darker grey streaks); the 2009 patches are small bright squares (about 0.2-0.3 m) scattered on the seams.
  A steel ladder runs up the dome on the side seen in Atomei.JPG (most likely the north-west; unsure).

### The ring building

- Inner wall at r 16.3-16.5, outer wall at **r 24.45**.
- Flat roof rising outwards: 8.7 at r 16.5 to 9.05-9.15 at r 24.4, light grey (gravel or membrane) in the aerial photo, with
  radial joints at the wedges. A dark grey fascia about 0.6 m deep at the outer edge (8.5-9.15).
- Between the dome and the inner wall a gap of about 1 m, open to the ground (the laser reaches 4.0 in it), with a ledge at
  8.2-8.4 in the south-west and 7.0 in the north-east. The wedges close the gap.
- Facade (Garching 20, south side): red-brown brick at the ground floor under the canopy; above the canopy a continuous window
  ribbon from about 7.45 to 8.5 with white frames, panes about 0.85 m wide; the dark fascia above. Other sides: not seen in
  a photo yet.
- Rooftop plant: a box at (476.3, -313.3) top 10.65, a smaller one at (466.6, -323.7) top 9.4; small vents scattered.

### The four wedges

Lower blocks that cross the ring radially and reach the dome:

| wedge | sector | roof | reaches | notes |
|---|---|---|---|---|
| north (entrance) | about 358-18 | 9.2 at the dome foot (z -324.8) rising to 10.15 at the front | z -336.2 | west side nearly north-south at x 455.0-455.6, east side (460.3, -325) to (463.9, -335.1); entrance wall about z -334, flat canopy cantilevered to z -336.2 (LoD2 108698323) |
| east (link) | 88-108 | 8.42 at r 18 to 8.79 at r 26 | the west guide hall at x 482-483 | a closed link into FRM II's guide hall |
| south | 180-196 | 8.04 to 8.43 | r 26.5 | Garching 20: a dark recessed opening under a flat dark canopy, brick on both sides |
| west | 270-286 | 8.21 to 8.39 | r 27 | not photographed |

North entrance (München 1/2/4, reading of photos): yellow-ochre brick, a blue-grey glazed entrance with a light-blue framed
door, a small window band, a flat thin canopy over it.

### The canopy ring

- A glazed or translucent lean-to from the outer wall (r 24.45, top 7.35) to r 27.4 (top 7.15), on thin steel posts with
  braces; the laser reaches the ground through it. In the aerial photo it is ribbed with a period of about 0.6-0.7 m.
- Four sectors: 20-86, 110-178, 198-268 and 288-358 degrees, i.e. everywhere between the wedges.

### Ground around

- A private ring road (OSM 28037815) of asphalt round the egg, 5-7 m wide outside the canopy; parking north-west (x 425-440,
  z -345 to -335) and south-east; a lawn strip in the south-west.
- Neighbours, not part of this dossier: the support buildings north (UST 107614250, USB 5284455, light industrial halls about
  4.9 m high), the HENN buildings west (UYW workshop 108180785 h 20.6 and UYL laboratory 108180786/108180787 h 17-21, four
  storeys, built 2017-2019 to frame the egg), the lattice weather mast at (420.2, -294.5) top 36.4, and FRM II east.
- The fence runs about 4-6 m south of the canopy ring (z -278 to -272): see `reactor-fence.md`. From the public side the
  player sees the egg over the fence from the south and the north-west.

## Modelling plan

- **Egg**: a lathe through the profile, 128 segments round and 30 rings (denser near the top, where the curve turns), from
  y 7.0 (hidden under the ring roof) to the cover edge at r 4, then a shallow cap of 2-3 rings. About 8,000 triangles.
  Write the faces with `Model.face` and smooth normals (one normal per vertex from the profile's tangent), like `wall(round)`.
  u = angle × 15.2 (so the seams run along meridians and close up towards the top, as the real strips do), v = arc length up.
- **New surface `eggAlu`**: silver-grey aluminium (about #b9bdbf, rough 0.4, metal 0.6) with the rib pattern
  [0.6, 0.025]. Panel joints every 2.8 m staggered per strip and the patches need a new pattern (rib + staggered joints) or a
  small texture layer; the shader patterns only do one thing each. Worth doing: the skin is what everybody looks at. The cover:
  `greySteel`.
- **Ring**: `wall` on arcs (`arc(cx, cz, 24.45, a0, a1, n)`) with 4 segments per degree band, i.e. about 96 round, `round:
  true`; brick ground floor (needs a new `brick` surface, red-brown, also wanted for the brick support buildings north),
  ribbon `openings` 7.45-8.5 of `ribbon` with white frames (a `glassWhite` variant at 0.85 m), fascia `darkSteel`. The roof as
  a `slab` with a function for y (8.7 + 0.055 × (r - 16.5)) and a hole for the dome; the inner wall and the gap only as deep as
  the eye reaches (`darkConcrete`). About 3,000 triangles.
- **Wedges**: `block`s with sloping tops, the north one with its glazed front (`glassDoor`, `glassBlue`) and a thin canopy
  slab; about 600 triangles.
- **Canopy ring**: `thin()`; sloping slabs of a translucent-looking surface (a new `ribLight` variant, lighter, or `railGlass`
  rotated so the ribs run radially), posts as `column` every about 5 m (about 4 × 13 posts) with braces as `beam`.
  About 2,500 triangles.
- **Plant**: two boxes, a few vents; 200 triangles.
- Total about **14,000-15,000 triangles**. Collision: the ring and the canopy posts; the player cannot enter the site anyway.
- Hard: the skin pattern (seams converging, staggered joints, patches), and making the egg read right from far away: it shows
  over the fence and from the whole north of campus. Compare with Garching 20 (south) and Atomei.JPG (north).
- Leave out: the ladder (or one thin `beam` pair if a photo fixes its angle), the interior, the cranes and containers of
  the 2015 works in Garching 20.

## Left out or unsure

- The ring's facades west, north and east: no photo. The brick under the canopy and the window ribbon are only seen in the south.
- The dome below y 10 (hidden from above): the ellipse gives the base; it hardly shows.
- Which side the ladder is on.
- Whether the canopy roofing is glass, polycarbonate or corrugated translucent sheet: the aerial photo shows ribs.
- The north entrance colours are read from 2011 photos.
