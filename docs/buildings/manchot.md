Status: researched in batch 5b for a later wave; not modelled yet.

# Jürgen Manchot Lecture Hall Building ("Interimshörsäle II")

LoD2 `DEBY_LOD2_108180813`, Lichtenbergstraße 2b, NavigaTUM 5416. Place `manchot`.

A square timber box of about 30.7 by 30.6 m and 10.3 m high, clad all round in horizontal larch boards whose upper part
swells in and out, so that the top edge looks wavy from the ground. Two lecture halls for 380 and 450 seats, about 750 m²;
opened in autumn 2018 and named after Jürgen Manchot (Manchot Foundation) (TUM press release 35064, 5 November 2018).
It follows the 2011 "Interims-Audimax" near MI (Deubzer König + Rimmel, black wavy spruce boards); whether the same
architects designed this one is not confirmed.

## Sources

| Source | Used for | Licence |
|---|---|---|
| Laser points 2022 (Bayerische Vermessungsverwaltung) | outline, parapet, the warp of the top edge, roof plant | CC BY 4.0 |
| DOP20 aerial photo 2025 (same) | roof, surroundings | CC BY 4.0 |
| LoD2 2023 (same) | footprint | CC BY 4.0 |
| NavigaTUM image `5416_0` (two faces from a corner, photo Andreas Heddergott, 2018) | boards, warp, doors, window, plinth | TUM press photo, reference only |
| TUM press release 35064 (2018) | name, halls, area, opening | facts only |
| OpenStreetMap (relation 18811016: height 10, `building:material=wood`, `roof:colour=#D8D8D8`; entrances, paths) | entrances | ODbL |

No Panoramax coverage. Photos are reference only; none is in the repository.

**Photos to fetch later** (Commons): "Garching Lichtenbergstrasse 2b a.jpg" and "Garching Lichtenbergstrasse 2b b.jpg"
(CC BY-SA 4.0, 2022): the faces four years on, when the larch will have weathered grey. Use them for the colour.

## Measurements

World metres: x east, z south, y above 470 m. Local frame: origin at the north-west corner (83.4, -476.3), u along
bearing 98.1 degrees (east), v at right angles (south).

**Footprint** (LoD2 and laser agree): (83.4, -476.3), (113.8, -471.9), (109.4, -441.6), (79.1, -446.0); local u 0-30.7,
v 0-30.6. OSM is the same.

**Heights.** Ground 4.1-4.5 all round (4.1 on the east, 4.4-4.6 on the north and west). Parapet level at 14.4 on all four
sides (laser, 1 m steps: 14.36-14.46); roof 12.6. So the top is level in elevation.

**The warp.** Laser points of the top edge (y 13.8-14.8) along the north face swing in and out in plan by about ±0.2 m
(0.45 m from crest to trough) with a period of about 5.1 m: outermost at u ≈ 0, 5, 10, 15.5, 20.3, 25.5, 30; innermost at
u ≈ 2.5, 7.5, 13, 17.5, 22, 27 (the other faces show the same rhythm in the 0.25 m height grid). In the photo the boards at
the foot are straight and the bending grows towards the top. The wave seen in the photo is this warp in perspective: the
facade is a ruled surface, straight at the plinth and waving at the parapet. The amplitude may be larger than measured,
because the wall points are sparse; check with a photo from the same angle once the model exists.

**Facade** (photo reading). Horizontal larch boards about 8-10 cm high with open joints, fresh orange-brown in 2018, light
grey concrete plinth strip about 0.4 m high on a gravel strip. On one face a pair of tall glazed double doors in dark
frames at the corner end, set in a timber reveal; on the other face a single tall window, flush. No lettering visible.

**Entrances (OSM).** Main entrance (98.4, -474.3) in the middle of the north face; exits (79.4, -449.1) on the west face
near its south end and (109.3, -444.7) on the east face, reached over a metal grating (OSM 1359645351).

**Roof.** Light grey membrane (`roof:colour` #D8D8D8), parapet cap. A plant zone of ducts and boxes u 4.5-22, v 3.5-28,
mostly 14-15 with stacks to 16.3; six small square roof lights near the corners and edges (white in the aerial photo).

**Surroundings.** Paved paths on the north (main entrance, path towards the ZEI) and the west; a lawn strip on the east
(OSM 1366380976); lawn and two disabled parking spaces on the south towards Lichtenbergstraße; the NDB building site to
the east.

## Modelling plan

`tools/models/manchot.mjs`, `new Model('manchot', { replaces: ['DEBY_LOD2_108180813'] })`.

- Walls: for each face a strip of quads from the plinth (straight) to the parapet (offset by a sine of ±0.2-0.3 m, period
  about 5.1 m, phase as measured), about 24 segments per face, so the silhouette waves in perspective. Corners need care:
  the offset should be zero at the corners or the faces will not meet (the measurement shows crests at u 0 and 30, so
  check the phase at each corner).
- A new surface **larch**: horizontal boards about 9 cm with dark joints and grain, orange-brown to silver grey (pick the
  weathered state of the 2022 photos). Also useful for the Kinderhaus and the CBM soffits.
- Openings: the corner doors (`glassDoor`, dark frames), the one window, the main entrance on the north.
- Plinth strip in `concrete`; roof membrane (`greyPanel`), plant boxes (`louvre`), roof lights.
- Triangles: about 1,500-2,500.

**Hard parts.** Getting the warp right so it reads like the photo; the board texture along a curved surface (texture
coordinates must follow the curve).

**Leave out.** Inside the halls.

## Left out or unsure

- The true amplitude of the warp at the parapet; whether all four faces have the same phase.
- The architect.
- Which face the photo shows (the door pair suggests the west or east face with the north face to its right).
