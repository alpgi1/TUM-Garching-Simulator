Status: researched in batch 5b for a later wave; not modelled yet.

# Bavarian NMR Center (Bayerisches NMR-Zentrum)

LoD2 `DEBY_LOD2_108180798`, Ernst-Otto-Fischer-Straße 2, NavigaTUM 5413. Place `nmr`.

A long low research building in three strips: a windowless-looking spectrometer hall of about 8.7 m on the north, a
narrow three-storey spine in the middle (the highest part), and two storeys of laboratories and offices on the south with
a green roof, solar panels and two first-floor patios. Cornerstone November 2015, topping-out May 2016, opened 19 October
2018; about 1,800 m² for researchers, of which the NMR hall is 690 m² and 8 m high; about 34 million euros (TUM) or 37.5
million including equipment (Bavarian government). Architect: not found.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022 (Bayerische Vermessungsverwaltung) | outline, heights of the three strips, patios | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | roofs, solar panels, surroundings | CC BY 4.0 |
| LoD2 2023 (same) | footprint | CC BY 4.0 |
| NavigaTUM image `5413_0` (topping-out 2016, in scaffolding) | storeys, columns | TUM press photo, reference only |
| TUM press releases 32744 (2015), 33097 (2016), 35011/35014 (2018); Bavarian government release 2018 | dates, areas, cost | facts only |
| OpenStreetMap (way 369099966; parts 1414114998-1414115002 with levels; entrances) | storeys per part, entrances | ODbL |

No Panoramax coverage. Photos are reference only; none is in the repository.

**Photos to fetch later.** No finished-building photo is known. The Commons "Spiritus Agens (Werner Mally) Garching 1-3.jpg"
(CC BY 4.0, 2026) show the meadow and the sculpture next to it, the building barely; "Fire-fighting-facility
node-4417634760.jpg" and "…node-4417628106.jpg" (CC BY 2.0, 2016) predate completion. **This building needs a photo**
(the owner's, or a new Commons upload) before it can be modelled beyond the massing.

## Measurements

World metres: x east, z south, y above 470 m. Local frame: origin at the north-west corner (49.1, -764.7), u along bearing
98.1 degrees (east), v at right angles (south).

**Footprint** (LoD2; laser agrees): (49.1, -764.7), (110.1, -756.0), (108.2, -743.1), (104.1, -743.6), (103.5, -739.3),
(104.5, -739.1), (102.3, -723.7), (43.2, -732.2), (45.4, -747.5), (46.9, -747.3). Local: the hall u 0-61.6, v 0-13;
the south part u -1.25 to 58.45, v 17.5-33.1; a small notch at the east end between them (u 57.4-58.5, v 13-17.5).

**Strips** (OSM parts and laser):

| Strip | local v | levels (OSM) | roof y | roof surface |
|---|---|---|---|---|
| NMR hall (north) | 0-12 | 2 | 11.45-11.5 | grey membrane, no plant |
| spine | 12.25-18.5 | 3 | 15.75 (one object to 17.3) | white |
| laboratories and offices (south) | 18.5-33 | 2 | 11.55-11.6 | green roof with rows of solar panels |
| two patios in the south part | u 15.5-21 and 37-43.5, v 19-22.5 | 1 | 7.75 | planted |

Ground 2.2-3.2 (north about 3.0, south 2.2-2.7). The patios lie at first-floor level (world: (61.1, -744.1) to
(68.0, -738.8) and (82.5, -741.0) to (89.5, -736.0)). Storeys about 4.4 m on the south part (2.6 to 7.75 to 11.6).

**Facades.** Unknown apart from the topping-out photo: a concrete frame with a recessed ground floor on round columns at
the south-east end, band windows on the first floor, the spine rising behind.

**Entrances (OSM).** Main (58.2, -729.6) on the south face near the west end, from a forecourt with bicycle stands
(60.9, -716.2); service (103.8, -741.2) on the east, towards the delivery yard. Picnic tables on the west lawn
(41, -748 to -746).

**Neighbours, not in this dossier.** East of the building the waste and refilling yard of the campus ("Umfüllstation /
Wertstoffhof"): `DEBY_LOD2_108180795`, `108180796`, `108180800` (sheds, 3.7-6.8 m), `108180793` (OSM 953220088, a shed,
4.4 m) and `108180878` (a large canopy, OSM roof 953220089, 6.2 m). The sculpture "Spiritus Agens" (Werner Mally, 2018,
stainless steel, 4.6 x 5.2 x 3 m) stands on the meadow nearby.

## Modelling plan

`tools/models/nmr.mjs`, `new Model('nmr', { replaces: ['DEBY_LOD2_108180798'] })`.

- Massing from the table: three `block`s, the patios cut into the south part, parapets.
- Until a photo exists: hall in a closed light panel (`greyPanel`), spine and south part with window bands (`ribbon`)
  over light panels; ground floor glazed and recessed on columns at the east end of the south face as in the 2016 photo.
- Roofs: `bitumen` on the hall, `whitePanel`-like membrane on the spine, `sedum` and `solar` rows on the south part.
- Triangles: about 3,000-5,000.

**Hard parts.** No photo of the finished building.

**Leave out.** The recycling yard sheds (a separate small task), the sculpture (artworks wave).

## Left out or unsure

- All facades: materials, colours, window rhythm. Ask the owner for photos or wait for a Commons upload.
- The architect.
- How the hall is lit and whether it has doors for the magnets (probably on the east, towards the service yard).
