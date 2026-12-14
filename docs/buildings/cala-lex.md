Status: researched in batch 5b for a later wave; not modelled yet.

# CALA and LEX: the laser buildings under the mound

LoD2: `DEBY_LOD2_108180801` (Centre for Advanced Laser Applications, CALA, LMU; NavigaTUM 5126) and `DEBY_LOD2_26857204`
(Laboratory for Extreme Photonics, LEX, LMU; NavigaTUM 5125). One model for both: they form one continuous building
under a green mound with one shared south facade along Am Coulombwall.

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
| Commons: "Garching Am Coulombwall 1b CALA.jpg" (2022-06-23) | to fetch later: south facade | CC BY-SA 4.0 |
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
| Commons "Garching Am Coulombwall 1b CALA.jpg" (2022) | unknown until fetched | south facade and graphic |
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
