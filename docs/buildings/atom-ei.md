Status: modelled by hand in batch 5c.

# Atom-Ei: the old research reactor FRM (1957)

Model: `tools/models/atomei.mjs` (id `atomei`, 17,704 triangles), exterior only. It replaces all seven LoD2 parts below.
Belongs with `frm2.md` (the new reactor next to it), `reactor-fence.md` (the fence around both) and the gate building in
`frm2-gate.md`.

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

The model replaces all seven. The place card (4b map) names only the egg. OpenStreetMap is closer: way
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
| Commons: "Forschungsreaktor Garching 20.jpeg" (2015-10-09, from the west, where Galileo stands now) | skin up close, ring facade, west wedge, canopy | CC0 |
| Commons: "Atomei.JPG" (2010-09, from just outside the north fence, north-north-east) | whole egg, panel rhythm, ladder, fence | CC BY 3.0 de |
| Commons: "Forschungsreaktor München 1.jpg", "... 2.jpg", "... 4.jpg" (2011-09-30) | north entrance from the road between the support buildings | CC BY-SA 3.0 |
| Commons: "FRM2 2012 02.jpg", "FRM2 2012 03.jpg", "FRM2 2012 04.jpg" (2012-12-12, snow, from the south-west and south) | egg and FRM II together | CC BY-SA 3.0 |
| Commons: "Forschungsreaktor München 3.jpg" (from inside the site, north-west; the series of München 1-4) | ring facade, coping, canopy, skin | reference only; licence page not checked |

Also looked at in batch 5c: "FRM2 2012 01.jpg", "FRM2 nacht.JPG", "FRM2.jpg", "Forschungsreaktor München I (FRM I).jpg",
"Forschungszentrum Garching - Blick zum Atom-Ei und FRM II (4040118329).jpg" (far views, nothing new for the egg).
"Forschungsreaktor München 3A.png" and "Tum frm2.jpg" did not come as thumbnails. Panoramax has **no** photos anywhere in the
reactor area (its only Garching sequence lies at x 100-200, z 0-100). Photos are reference only; none is in the repository.
Google imagery was not used.

**Same-angle checks** (batch 5c). Poses solved from the egg itself: its apex, the silhouette on both sides row by row
(through the laser profile), and where needed the ladder, the column bases of the porch or the coping under the apex. In
`tools/check/views.mjs` terms (`go` is `[x, y, z]`, fov vertical); `near` is the camera's near plane, set past buildings
that went up after the photo was taken:

| Photo | Pose | rms | Read |
|---|---|---|---|
| Garching 20 (west) | go [298.77, 8.25, -284.65], yaw 81.11, pitch 4.07, fov 12.34, near 127 | 23 px on 1920 | silhouette, skin, ring facade, west wedge, canopy |
| Atomei.JPG (north-north-east, outside the north fence) | go [518.22, 6.5, -409.38], yaw 213.06, pitch 2.92, fov 23.34, near 75 | 23 px on 1920 | silhouette, ladder; ring hidden by a building in front |
| München 1-4 (north, the road to the porch) | go [472.05, 5.76, -423.08], yaw 188.63, pitch 4.48, fov 37.2 | 4 px on 1920 | porch, entrance wall, door, canopy ends |
| München 3 (north-west, inside the site) | go [419.18, 5.9, -355.6], yaw 141.49, pitch 6.69, fov 47.22, near 15 | 15 px on 1920 | ring facade, coping, ribbon, canopy |
| DOP20 2025 (above) | go [460, 404, -299.1], yaw 0, pitch -88.8, fov 12.13 (the free camera stops at -88.8) | | ring, wedges, canopy, plant, cover |

Egg and ring are round, so the egg alone does not say from which side a photo was taken. Garching 20 was first solved from
the south; FRM II's west gable at its right edge (lunette, fascia and the middle navy band, fitted in batch 5c with `frm2`)
puts it in the west, 157 m from the egg, where Galileo was being built in 2015. What the first solve read as the south
wedge is the west one; the model was corrected.

The Atomei.JPG pose is not unique: the silhouette alone fits a camera anywhere from 120 to 230 m out with a matching lens;
the ladder and the fence in the foreground (about 15 m away) put it at about 118 m, just outside the north fence.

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
- The skin (Garching 20, Atomei.JPG, München 3; reading of photos): matte silver-grey aluminium in meridional strips with
  standing seams, about 0.6 m wide at the bottom (160 round), panels about 2.2-2.6 m long with the horizontal joints staggered
  from strip to strip. Towards the top the strips narrow and the seams crowd into a dense fan round the cover (Garching 20
  shows no ring where strips stop). Colour varies from strip to strip (light silver to darker grey streaks); the 2009 patches
  are small bright pieces (about 0.1-0.5 m), most on the joints and seams, often several up the same seam.
- The ladder: a steel ladder with a cage runs up the east side, at compass **79 degrees**, from the ring roof (8.9) to about
  y 28.6, 0.2 m off the skin. Found in the laser residuals (points 0.2-0.3 m outside the profile along one meridian) and seen
  in Atomei.JPG near the left edge; the egg-only pose of that photo puts it within 2 degrees of 79.

### The ring building

- Inner wall at r 16.3-16.5, outer wall at **r 24.45**.
- Flat roof rising outwards: 8.7 at r 16.5 to 9.05-9.15 at r 24.4, light grey (gravel or membrane) in the aerial photo, with
  radial joints at the wedges. A dark grey coping at the outer edge, 8.65-9.07 (Garching 20 and München 3 at their poses).
- Between the dome and the inner wall a gap of about 1 m, open to the ground (the laser reaches 4.0 in it), with a ledge at
  8.2-8.4 in the south-west and 7.0 in the north-east. The wedges close the gap.
- Facade (Garching 20 west, München 3 north-west): ochre brick at the ground floor under the canopy (sunlit about
  rgb 150, 115, 80 in both photos); above the canopy a continuous window ribbon from 7.42 to 8.65 with white frames, panes
  about 0.85 m wide, straight under the dark coping. East side: no photo; it is mostly the link to FRM II.
- Rooftop plant: a box at (476.9, -313.25) 2.8 × 2.1 m, top 10.7, a smaller one at (466.15, -323.5) 1.3 × 1.6 m, top 9.55,
  both turned 8 degrees; seven small round vents (laser and aerial photo).

### The four wedges

Lower blocks that cross the ring radially and reach the dome:

| wedge | sector (model) | roof (model, y by r) | reaches | notes |
|---|---|---|---|---|
| north (entrance) | 358.3-18.0 | 9.35 + 0.083 (r - 16.5) to r 24, then 9.97 + 0.05 (r - 24): 10.12 at the front | r 26.9 | entrance wall at r 24.45, porch roof on to r 26.9 (LoD2 108698323) |
| east (link) | 88.3-107.8; the link 86.5-109.5 | 8.35 + 0.045 (r - 16.5) to r 24, then 8.69 + 0.04 (r - 24) | the guide hall's concave west wall at r 27.9 | a closed link into FRM II's guide hall |
| south | 178.3-198.0 | 7.97 + 0.052 (r - 16.5) | r 27.0 | not photographed; same edge as the west one, a door in the middle (a guess) |
| west | 268.3-288.1 | 8.17 + 0.024 (r - 16.5) | r 27.2 | Garching 20: a dark recess about 1 m deep, from 0.25 m off the south end to 1.05 m off the north end, top 7.8, under a white lintel (7.8-8.08), a dark fascia (to 8.4) and a light coping 0.23 m above the roof |

North entrance (München 1/2/4, 2011, measured at their pose): the porch is 8.3 m wide between two white columns 0.4 m square
at its front corners; a white soffit at 7.92 and a thin blue-grey fascia from 7.92 to 8.5. Under it the entrance wall at
r 24.45: dark glass in teal-blue frames about 1.25 m apart, a white lintel 7.55-7.92, and the door with a light-blue frame,
1.5 m wide and 2.45 m high, its right edge (seen from the road) 3.8 m from the west end. The canopy ring runs on about 1 m in
front of each porch corner. The 2022 laser, though, finds a light roof over the wedge rising from 9.3 at the dome to 10.1 at
the front, with points of an older roof at 8.7 under its inner part: the porch was raised or roofed over after 2011.

### The canopy ring

- A glazed or translucent lean-to from the outer wall (r 24.45, top 7.38) to r 27.5 (top 7.18), on thin steel posts with
  braces; the laser reaches the ground through it. In the aerial photo it is ribbed with a period of about 0.6-0.7 m.
- Four sectors (model): 15.6-86.5, 109.5-178.0, 198.0-268.3 and 288.2-360.7 degrees, i.e. everywhere between the wedges and
  on in front of the porch corners.

### Ground around

- A private ring road (OSM 28037815) of asphalt round the egg, 5-7 m wide outside the canopy; parking north-west (x 425-440,
  z -345 to -335) and south-east; a lawn strip in the south-west.
- Neighbours, not part of this dossier: the support buildings north (UST 107614250, USB 5284455, light industrial halls about
  4.9 m high), the HENN buildings west (UYW workshop 108180785 h 20.6 and UYL laboratory 108180786/108180787 h 17-21, four
  storeys, built 2017-2019 to frame the egg), the lattice weather mast at (420.2, -294.5) top 36.4, and FRM II east.
- The fence runs about 4-6 m south of the canopy ring (z -278 to -272): see `reactor-fence.md`. From the public side the
  player sees the egg over the fence from the south and the north-west.

## The model

- **Egg**: a lathe through the profile table (below y 10 the fitted ellipse scaled to meet it), smoothed, 160 strips round
  and 29 rings (closer where the curve turns). Every strip is its own column of faces with a uv that runs 0.6 m across it,
  so the shader's panel joints (`eggAlu`, panels 0.6 × 2.4 m) sit on the seams all the way up while the strips narrow to
  0.15 m at the cover; each strip has its own joint offset and one of three shades (`eggAlu`, `eggAluDark` for 16 %,
  `eggAluLight` for 11 %). 9,280 triangles.
- **Cover**: a shallow parabolic cap from r 3.89 (y 33.75) to the apex 34.77, `eggCover`, with a 6 cm lip at its edge.
- **Patches**: 300 small quads 2.5 cm off the skin on joints and seams (`eggPatch`, thin), in runs up a seam; the same
  metal as the skin and only a little lighter, so they show up close and fade with distance.
- **Ladder**: two rails and rungs every 0.3 m at compass 79, thin, `darkSteel`.
- **Ring**: per sector brick from 3.6 m below the ground to 7.42, the window ribbon (`atomeiRibbon`, white frames) to 8.65,
  the dark coping to the roof; inner wall `darkConcrete`; end walls and the roof slab rising outwards.
- **Wedges**: brick sides and fronts with the white lintel, dark fascia and light coping; the west recess and the south door
  as openings; the north one as the porch with its old fascia and the newer light edge above it (see above).
- **East link** from the ring to the guide hall's west wall at r 27.9 (modelled by hand in `frm2`).
- **Canopy ring**: ribbed light sheet top and bottom, gutter, wall flashing, rafters and braces (thin); posts every about
  5.5 m as solid boxes, so they stop the player.
- **Ground**: paving under the canopy ring (r 24.3-27.6). The footprint follows the ring, the porch and the wedge fronts.
- New surfaces (`src/look/kitmaterials.js`): `eggAlu`, `eggAluDark`, `eggAluLight`, `eggPatch`, `eggCover`, `atomeiBrick`,
  `atomeiRibbon`, `atomeiFascia`, `atomeiFasciaLight`, `atomeiPorch`, `atomeiCanopy`, `atomeiSteel`, `atomeiEntrance`,
  `atomeiDoor`, `atomeiRoof`.
- Walk checks: `check:walk --model atomei --runs 300` and `check:walk random --runs 200 --seed 2`, no problems;
  `check:map`: no problems, the place `atom-ei` still finds its one building.

## Left out or unsure

- The north porch roof: the 2011 photos show a thin fascia at 7.92-8.5, the 2022 laser a roof rising to 10.1 at the front.
  The model keeps the old fascia and closes the space above it with a light grey edge up to the laser's roof. What the newer
  roof looks like from the front is not known; a recent photo of the porch would settle it.
- The south and east wedge fronts and the ring's east side: no photo. The south door is a guess.
- The canopy roofing is translucent in reality (the laser reaches the ground through it, brick under it is sunlit in the
  morning photos); the model's canopy is opaque and casts a full shadow, so the brick under it reads darker than in the photos.
- The glass of the entrance wall lights up a little in the render (traced room and haze) where the photo is near black.
- The dome below y 10 (hidden from above): the ellipse gives the base; it hardly shows.
- The ladder's cage is left out; rails and rungs only.
- Rooftop plant reduced to two boxes and seven vents.
