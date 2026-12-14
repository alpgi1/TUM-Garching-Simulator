Status: researched in batch 5b for a later wave; not modelled yet.

# Center for Organoid Systems (COS)

LoD2: `DEBY_LOD2_108698313` (NavigaTUM 5132, Boltzmannstraße 12; OSM way 1275027418, 5 levels, start date 2026) and possibly
the small box `DEBY_LOD2_108899870` south of it.

## Facts

- Opened by TUM on 5 October 2026: a timber-hybrid modular research building ("Modul-Forschungsbau"), more than EUR 40 M
  (HighTech Agenda Bavaria, Heinz Nixdorf Foundation, TUM), nine research groups (TUM press release "TUM eröffnet neues
  Zentrum für Mini-Organe").
- NavigaTUM floors U1, EG, 01-04. Architect: not found.

## Sources

| Source | Used for | Licence |
|---|---|---|
| LoD2 2026, roof heights from source 6000 (Bayerische Vermessungsverwaltung) | outline and heights | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | outline (under construction, white membrane roof), roof opening | CC BY 4.0 |
| Laser points 2022 (same) | only the excavation | CC BY 4.0 |
| NavigaTUM photo of 5132 (`https://nav.tum.de/cdn/lg/5132_0.webp`), Alexander Pach | facade: timber, bands, windows, top storey, annex, stele | CC BY 4.0 |
| TUM press release, 5 October 2026 | facts | facts only |
| Commons titles under "Center for Organoid Systems" in `photos.md` ("Garching campus sculptures 2.jpg" 2022, "Neue Mensa Garching.jpg" 2020, "...moderne Kunst.jpg" 2014) | all older than the building: the site before, not the building | see the file pages |
| OpenStreetMap | footway, lamps | ODbL |

Photos are reference only; none is in the repository. **Panoramax has no coverage here.**

## Measurements

World metres: x east, z south, y above 470 m. Ground 3.3 (LoD2; DGM1 3.4-3.8 around, no pit).

- Outline (LoD2, matching the 2025 aerial), clockwise from NW: (362.4, -532.3) (391.1, -528.1) (385.5, -489.4)
  (356.8, -493.5), about 29 x 39 m.
- Roof heights (LoD2):
  - 23.80 over x 356.8-382.3: the top storey (silver ribbed sheet in the photo).
  - 18.90 over the east strip x 376.7-388.3: four timber storeys (ground floor and 01-03) of about 3.9 m.
  - 15.10 over an inner recess x 370.5-380.6, z -518.3 to -502.9: a light well or court; the 2025 aerial shows an
    opening in the membrane roof at about x 371-379, z -517 to -503.
  - 15.10 and 11.10 over an annex on the east side, x 385-391, z -528.6 to -509.
- `108899870`: (366.2, -483.7) (366.9, -488.3) (374.9, -487.2) (374.2, -482.5), roof 6.83, 3 m high, roof source 6000,
  2-5 m south of the south face. Not visible in the NavigaTUM photo; possibly a site container that is gone. Check on a
  newer photo before replacing it.

**Facade** (photo 5132_0, taken from the south-east: the south face on the left, the east face on the right; reading):

- Vertical larch board-and-batten cladding, warm light brown, on all storeys including the ground floor; on the ground
  floor dark vertical joints divide it into panels about 2.5-3 m wide.
- Anthracite metal bands at every floor; the one over the ground floor is deeper.
- Windows with dark frames, three to four panes, in rows per floor; on the south face about 14 per row, staggered from floor
  to floor; on the east face narrow single windows. The ground floor has a row of lower windows and, on the east, glazed
  doors.
- Above the third row of windows a blank timber band, then the top storey of silver-grey vertically ribbed sheet with a
  louvre panel near the south-east corner and lightning rods on the roof edge. On the south face the top is flush with the
  timber; on the east it seems set back (LoD2: east strip lower).
- A low timber annex at the north end of the east face with a dark fascia and a white upright tank behind it.
- A blue TUM sign stele "5132 Boltzmannstraße 12, Center for Organoid Systems and Tissue Engineering" at the parking; an
  EV charger; concrete-block paving; young trees in a gravel strip.

## Photos for the same-angle check

| Photo | Position (estimate) | Shows |
|---|---|---|
| NavigaTUM 5132_0 | south-east of the building, about 25 m from the corner (388, -490), low camera | south and east faces, annex, stele |

More are needed for the north and west faces.

## Modelling plan

- One model `cos` replacing `108698313` (and `108899870` only if it is confirmed as part of the building).
- A new surface `cosLarch`: warm light brown (about `#c49a6c`), `rib` pattern with battens about 0.12 m apart and
  a little depth; **a timber texture would help** (there is none in the facade set; only plaster, concrete, pebbles, sedum,
  bitumen). A darker variant `cosLarchJoint` is not needed: put the ground-floor joints in as thin `darkSteel` strips.
- Walls with `openings` (depth 0.2 m, `glassDark` with dark frames) per window: about 60-70 windows.
- Floor bands as thin `box`es or `slab` edges in `darkSteel`; the top storey in `ribLight`; louvre panel `louvre`.
- Inner light well with plain walls; roof `gravel` with railings and rods in `m.thin`.
- East annex as a timber `block` with a dark fascia; the tank as a `column` in `white`.
- Stele: a `blue` box with a `white` TUM mark.
- Triangles: about 2,000-3,000.
- Hard: the set-back of the top storey on the east; the north and west faces have no photo; the light well.
- Leave out: the EV charger detail, interiors.

## Left out or unsure

- The north and west facades, the roof surface and plant (the 2025 aerial still shows construction).
- How deep the light well goes (LoD2 says 15.1, i.e. above the third floor).
- The architect.
