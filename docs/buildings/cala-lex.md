Status: modelled by hand in batch 5d (`tools/models/cala-lex.mjs`, ids `lex` and `cala`, 1,236 and 1,669 triangles,
section "CALA and LEX as modelled"); researched in batch 5b.

# CALA and LEX: the laser buildings under the mound

LoD2: `DEBY_LOD2_108180801` (Centre for Advanced Laser Applications, CALA, LMU; NavigaTUM 5126) and `DEBY_LOD2_26857204`
(Laboratory for Extreme Photonics, LEX, LMU; NavigaTUM 5125). They form one continuous building under a green mound
with one shared south facade along Am Coulombwall; one file builds them as two models, one for each LoD2 building.

## Facts

- CALA project sheet (Bavarian State Building Ministry): handed over in autumn 2016, built 2014-2016, EUR 77.2 M including
  large equipment, project management Staatliches Bauamt München 2.
- Architects of the new building: Brechensbauer Weinhart & Partner (work stages 2-4), then Kessler & Rupp (from stage 5).
- Over 80 m long and up to 34 m wide, more than 26,500 m3. Intensively green roofs merge into the landscape on three sides;
  only the south facade shows as a building. The facade carries a large graphic by Büro Andreas Uebele (Stuttgart).
- Parts are built of prefabricated concrete elements with mineral fill and an in-situ concrete core (shielding).
- It stands at the northern edge of the campus next to the Wiesäckerbach and a landscape protection area.
- LEX existed by 2011 (under construction or just finished in the April 2011 aerial); architect not found.
- Addresses: the CALA sheet gives Am Coulombwall 1a for CALA; NavigaTUM gives 1b for CALA (5126) and 1a for LEX (5125,
  floors U1 and EG). One of the two sources is wrong.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022, tile 698_5348 (Bayerische Vermessungsverwaltung) | facade line, roof, slope, cylinders, canopies, pit | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | skylights, paths, bicycle stands | CC BY 4.0 |
| DGM1 terrain (same) | the mound north of the building is in the terrain | CC BY 4.0 |
| CALA project sheet (`bauministerium.bayern.de`, project database, "stbam2_lmu_cala.pdf"), photos Sebastian Arlt | facts; south facade and concrete wedge, north mound and cylinders | facts only; photos are reference only, all rights reserved |
| NavigaTUM photo of 5125 (`https://nav.tum.de/cdn/lg/5125_0.webp`), Alexander Pach | LEX entrance, canopy, sign stele, render | CC BY 4.0 |
| Commons: "Garching Am Coulombwall 1b CALA.jpg" (2022-06-23) | south facade from the south-west: the graphic, windows, canopies | CC BY-SA 4.0 |
| Commons: "Fire-fighting-facility node-4417640410.jpg" (2016) | to fetch later: probably a hydrant near LEX | CC BY 2.0 |
| OpenStreetMap | entrances, bicycle stands | ODbL |

Photos are reference only; none is in the repository. **Panoramax has no coverage here.**

## Measurements

World metres: x east, z south, y above 470 m. Ground in front (south) 4.0, east of the facade end 4.7-4.8.

**South facade.** One straight line from (387.9, -686.1) to (492.8, -671.1), about 106 m (LoD2 matches). Facade from the
ground (4.0) to the parapet 9.5, about 5.5 m. LEX is the west part (x 388 to about 415), CALA the rest; the joint shows
on the roof as a paved strip at x 413-416, z -705 to -684.

**Roof and mound.** Plateau 9.1-9.5, rising slightly to the south; green. The north slope falls from the plateau edge to
the gravel path by the brook at 3.3-3.5:

| x | plateau | slope reaches |
|---|---|---|
| 395 (LEX) | to z -708 | 5.3 at z -722 |
| 460 | z -700 to -676 | 3.4 at z -716 |
| 490 | z -696 to -672 | |

DGM1 already holds the slope (460, -705: 6.5; 460, -716: 3.3), so the terrain can carry it; the model only needs the
plateau and its edge. Check that the bake does not flatten the terrain under the LoD2 footprints here.

- LEX west wall at x 389, top 9.5.
- Square skylights of about 1.6 m on CALA at about (418, -697), (424, -700), (433, -700), (444, -700), (452, -697),
  (466, -689), (470, -698), (487, -684), (494, -691). LEX has small vents.
- Three dark grey cylinders about 1.9 m across at x 411-416.8, z -709.5 on the north slope: top 12.5, standing on a gravel
  bed at about 8.5 (exhaust stacks; the CALA photos show them).
- Lightning masts and a light fence along the ridge (CALA photos).

**Canopies** (thin, flat, dark grey, at 7.5-7.6):

| | x | z | entrance (OSM) |
|---|---|---|---|
| LEX | 392.2-396.8 | -685 to -681.3 | (398.5, -685.4) |
| CALA 1 | 438-444.2 | -678.8 to -675.1 | (441.1, -679.3) |
| CALA 2 | 476.7-482.9 | -673.4 to -669.7 | (479.8, -673.6) |

A fourth entrance (495.0, -676.1) lies in a dark recess at the east end.

**East end.** A concrete retaining wall (wedge) at z about -675.5, 3.5 m behind the facade line from the facade's end
corner (about 493, -671.5): its top falls from 9.3 at x 494 to about 4.5 at x 510, with a steel railing. Steps at its foot.

**West of LEX.** A plant pit at x 379-384, z -700 to -691, floor 3.2, holding a chiller unit (top 6.2); the yard around
it at 5.2-5.4 (x 377-389, z -703 to -686). Not in LoD2.

**Facade** (photos 5125_0 and the CALA sheet; reading):

- Light grey smooth render (or fair-faced concrete painted light grey) with very large white letter fragments in a
  stencil-like face, cut by the facade's edges; probably "CENTRE FOR ADVANCED LASER APPLICATIONS" running west to east
  ("FOR ADVANCED" in the middle, "...ONS" at the east end). Fetch the Commons photo to read the exact layout.
- Dark window boxes, dark glazed entrances under the thin canopies, a light metal coping, a white LEX sign stele.
- A concrete ramp or stair with a railing up the mound near the west end (CALA photos).
- In front: paving and the footway of Am Coulombwall; bicycle stands at (374.8, -694.4), (400.8, -681.6),
  (449.4, -675.2), (487.5, -669.4).

## Photos for the same-angle check

| Photo | Position (estimate) | Shows |
|---|---|---|
| NavigaTUM 5125_0 | south-west of the LEX entrance, eye height | LEX entrance, canopy, stele |
| Commons "Garching Am Coulombwall 1b CALA.jpg" (2022) | south-west of LEX on the footway | south facade and graphic |
| CALA sheet, "Südfassade des Neubaus" | from the south-east | facade graphic, wedge wall |

## Modelling plan

- One model `cala-lex` replacing `DEBY_LOD2_108180801` and `DEBY_LOD2_26857204`; footprints as in LoD2.
- South facade: one `wall` along the facade line from below ground to 9.5 with `openings` for windows and doors (depth
  0.3-0.5 m), a new `calaRender` (light grey, the plaster texture) and a light metal coping.
- The graphic: letter fragments as flat quads 1 cm in front of the wall in `white`, built from strokes like `lettering()`
  in `mw.mjs` but at 3-5 m letter height and clipped at the facade's ends. About 400-800 triangles.
- Roof: `sedum` (intensive: darker green with lawn patches) slab at 9.1-9.5 meeting the terrain at the north edge;
  skylights as small `block`s with `glassDark` tops; the paved joint strip.
- Cylinders: `tube` or `column` with 12-16 sides in `darkSteel`, on a `gravel` pad. Masts and fence in `m.thin`.
- Canopies: thin `box`es in `darkSteel`.
- East wedge wall: `concrete` wall with a sloping top, `whiteSteel` railing in `m.thin`, a few steps.
- Plant pit west of LEX: a `holes` stair pit is not needed (no stairs); low walls and the chiller as a `greySteel` box.
- Triangles: about 2,500-3,500.
- Hard: the graphic (needs the 2022 photo); fitting the plateau edge to the terrain slope.
- Leave out: interiors, the ventilation detail on the roof.

## Left out or unsure

- The exact letter layout and window positions of the facade: from photos still to fetch.
- Whether the roof is a lawn or a meadow (aerial: green with paths).
- LEX's architect and year; the house numbers 1a/1b.

## CALA and LEX as modelled (batch 5d)

Two models in `tools/models/cala-lex.mjs`: `lex` (1,236 triangles) in place of `DEBY_LOD2_26857204` and `cala` (1,669
triangles) in place of `DEBY_LOD2_108180801`; the footprints are the LoD2 rectangles split at the joint. The plan has
its own frame from the laser points: s east along the facade line (turned 8.1 degrees to the south) from the west corner
(387.85, -685.75), d out of the facade (south). LEX is s 0 to 26.4, CALA 26.4 to 106.1; both reach back to d -23. New
surfaces: `calaRender`, `calaLetter`, `calaEntrance`, `calaWindow`, `calaDoor`, `calaCanopy`, `calaGrille`,
`calaConcrete`, `calaMeadow`, `calaStack`.

| part | form | heights | surfaces |
|---|---|---|---|
| south facade | one wall s 0-106.1 (LEX to 26.4), from 3.6 m below the street; a light coping 0.35 m deep | street 4.0, wall top 9.35, coping 9.5 | `calaRender`, `mensaAlu` |
| graphic | "CENTRE FOR ADVANCED LASER APPLICATIONS" as white fragments 12 mm in front of the wall: half ellipses, circles, triangles and bars read from the photos, cut at the coping and the corners; some letters are left out as on the facade (the T of CENTRE, the F of FOR; the middle of APPLICATIONS sits behind the CALA 2 entrance) | 4.1 to the coping | `calaLetter` (thin) |
| entrances | glazing in dark frames up to the canopies: LEX s 4.75-9.35, CALA 1 51.05-54.3, CALA 2 a solid leaf 90.2-91.1 and glass 91.1-96.2 | 4.0-7.25 | `calaEntrance`, `calaDoor` |
| canopies | thin flat boxes 2.85 m deep (laser) at s 4.7-9.4, 51.0-57.4, 90.0-96.4; the LEX one dark on top, the CALA ones light on top (aerial photo) | 7.25-7.6 | `calaCanopy`, `mensaAlu`, `greySteel` soffits |
| windows and grilles | three dark windows in 0.3 m deep frames at s 41.0-46.9, 86.0-89.6, 101.3-104.2; two louvre grilles at s 14.45-15.8 and 24.7-26.1 | windows 4.9-6.65, grilles 6.7-7.55 | `calaWindow`, `calaGrille` |
| steles, street side | white sign steles 0.84 x 0.2 m at s 9.8 (LEX), 58.2, 99.6; the LEX bell box and a bollard; grey pavers in front of the three entrances | steles to 6.3 | `white`, `calaCanopy`, `greySteel` |
| meadow roof | a meadow at 9.3 over the baked terrain under it (up to 9.2 in the north-east and north-west corners); within 6 m of the facade's coping and of the LEX west coping it lies at 9.1, rising to 9.3 over 3 m, so that the copings stand 0.4 m over it (a bicycle cannot hop onto them); a gravel strip 0.5 m wide along the facade's coping (the wide light band on the DOP); past the north, east and west edges it falls under the terrain within half a metre | 9.1-9.3 | `calaMeadow` (the meadow ground texture), `gravel` |
| fence | round the roof: along the north edge (d -23.2) and down the east edge (s 107) to the railing on the wedge, as on the CALA sheet's photos from the north and the south-east; on the west from the north edge along the wall to the end of the west coping (assumed, so that it closes). Posts every 2.5 m and two rails, solid; the mesh is left out | posts to 1.3 m, rails 0.6 and 1.25 | `greySteel` |
| roof parts | eleven skylights 1.5 m square and one of 1 m (aerial photo) with light tops; the paved joint strip s 26.45-27.7; a vent on LEX; three lightning masts 6.5 m tall with three-leg feet (LEX s 24, d -21.5 from the laser; CALA s 61 and 97, d -20.5 from the CALA sheet); short rods every 10 m on the coping | skylights to 9.85 | `white`, `concrete`, `greySteel` (masts and rods thin) |
| stacks | LEX: three dark cylinders 1.9 m across at s 20.65, 22.6, 24.55, d -26.5 on a gravel bed in the north slope; CALA: three at s 116.65, d -16.6, -19.0, -21.4 on a bed in the east slope | LEX bed 6.8-8.55, tops 12.5; CALA bed 4.8-6.15, tops 9.7 | `calaStack`, `gravel` |
| east end | the facade returns 5.25 m north at s 106.1, then the board-marked concrete wall runs east to s 123.3, its top level to s 108.4 and then falling 0.36 m a metre with the mound; a door 2.25 m wide and 0.9 m deep in its west corner under a lintel at 7.6; a light top edge; a railing of posts and two rails along the wall's edge from the facade's coping on (solid); four steps and a platform before the door | wall top 9.35 to 4.05, platform 4.8 | `calaConcrete`, `glassDoor`, `mensaAlu`, `greySteel` |
| west end | the west wall with a steel door under a small canopy to the yard; its coping ends at d -16, where the mound has come up to the roof (DOP 2025: no coping further north), and the meadow runs on over the wall; six steps along the wall from the street up to the yard with a handrail; the yard paved; the cooling plant's pit (square to the map, x 378.4-384.75, z -702.25 to -692.5) with 0.25 m concrete walls, a railing of posts and two rails, the plant box and a tank 2 m across | yard 5.3, pit floor 3.2, walls to 5.45, plant to 6.2, tank 5.0-9.25 | `calaRender`, `calaDoor`, `concrete`, `whiteSteel`, `greySteel`, `paving`, `slab` |

Ground painted by the models: the grey pavers before the three entrances, the yard (`paving`) and the pit (`slab`). The
roof's meadow lies on the model, not in the ground raster.

### Photo poses (scratch solver: position, yaw, pitch, focal length)

| photo | camera (x, y, z) | yaw | pitch | vertical fov | fit |
|---|---|---|---|---|---|
| Commons "Garching Am Coulombwall 1b CALA.jpg" | (387.9, 6.91, -670.1) | 42.1 | -4.0 | 75.9 (960 x 720) | by hand on the facade's west corner, the coping, the canopies and the windows |
| NavigaTUM 5125_0 | (384.42, 5.85, -676.90) | 57.7 | 0, shift lens | 58.36 on a 1280 x 956 render, top 735 rows cropped | canopy, glazing and letter corners, principal point on the horizon, rms 5.7 px |
| CALA sheet, the south facade from the south-east | (512.42, 5.29, -654.81) | 321.13 | 0, shift lens | 49.7 on a 1176 x 783 render, top 518 rows cropped | the east corner, the wedge, the canopy, rms 9.1 px |
| DOP20 2025 | `go` [445, -685] h 170 | 0 | -89.9 | 30 | against the crop x 385-505, z -715 to -655 at 8 px/m |

### Same-angle checks

- **South-west (Commons 2022):** the graphic's fragments, the LEX and CALA 1 entrances with their canopies, the windows
  and the grilles sit where the photo has them; the far letters past CALA 1 to about a metre (the pose is by hand and
  about 20 px off at the LEX canopy). Different: in the photo's low sun the plaster reads darker and bluer than the
  model's and the letters light grey; the street in front of LEX is flat in the photo (see below); the strip of tall grass along the facade
  belongs to the street ground, not the model.
- **LEX entrance (NavigaTUM 5125):** the letter fragments, the canopy, the glazing and the stele line up within a few
  pixels. Different: the terrain in front of LEX stands up to 1.5 m too high (see below), so the street climbs to the
  door and hides the foot of the glazing.
- **From the south-east (CALA sheet):** the east corner, the return wall, the wedge with its falling top and railing, the
  three east stacks, the fence on the roof's east edge, the last letters, the window and the CALA 2 canopy agree.
  Different: the terrain bank covers the foot of the wedge and the recess door; the real fence is a mesh.
- **From the air (DOP 2025):** outline, the skylights, the joint strip, the canopies, the pit, the tank and the stacks
  agree. Different: the real meadow is mottled brown and green, the model's an even olive.

Player views: `play` [438.74, -669.38] yaw 8 (CALA 1) and `play` [393.51, -675.85] yaw 8 (LEX), pitch -5; and
`play` [505.5, -668.5] yaw 300 along the east end.

### Checks

- `check:map`: no problems. `check:walk --model lex` and `--model cala` (300 runs each): no problems.
- `check:walk random --runs 200 --seed 2`: two runs end wedged under a low part of the ESO Supernova model at
  (175.9, 3.94, 437.2) and (175.9, 3.94, 435.6), 1.73 m under a solid face at 5.70. The same walk sticks there on the pack
  of the commit before this one; with two more models the seed's runs reach it. Seed 3: no problems.
- `check:ride`: the first run found the bike unable to ride away from the roof's north edge (a crease where a steeper
  edge met the terrain) and, landing a hop astride the LEX west coping, with its middle inside the building. Hence the
  lower meadow along the copings, the edge under the terrain, the fence and the solid railing.

### Needs outside the model

- **Terrain in front of the facade.** DGM1 on its 2 m grid ramps from the street into the mound: in front of LEX it is
  4.8-5.6 at s 4-10, d 0.5-1 (the street is 4.0), and at the east end 6-7 in front of the wedge (s 106-112, d -3 to
  -5.25). It buries the foot of the LEX glazing and of the wedge and its door. The model keeps the laser-true walls; the
  fix is a bake step that levels the terrain to the street in a strip in front of the facade (a model-supplied level
  area outside the footprint, which `holes` is not meant for).
- No new texture: the meadow uses the meadow ground texture; the board-marked concrete is the concrete texture with a
  panel grid.

### Unsure

- The letter places past CALA 1 (LASER APPLICATIONS): to about a metre.
- The lightning masts on CALA: the CALA sheet shows them, not where. The fence's line along the edges is read from
  the same photos; its west leg is assumed.
- The pit's walls follow the aerial photo (square to the map); the tank's height is from the laser (top 9.25).
- What lies under the CALA 1 canopy east of the glazing (a plain wall here).
- The railings are posts and rails only: their bars are left out (no see-through surfaces). The pit's railing is solid
  for the walk.
- The meadow's edge where it meets the terrain shades a little darker than the terrain's grass.
