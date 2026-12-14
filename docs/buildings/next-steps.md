# Realism: open points and the buildings still to do

## Open points of batch 5a

In this order:

1. **Player against the models.** Walk into every part of MW, the frames, seats, piers, railings; down the stairs of A, B and C and up
   again; over the roofs' grass from the foot. 400 random runs as in batch 4a: never indoors, in water, below ground or stuck.
   `terrain.surfaceAt` answers with the landing's height everywhere inside a stair pit, so `CollisionWorld.support` depends on
   the steps being solid: check that one does not drop through them.
2. **U6 roofs** (`tools/models/u6.mjs`): a dark gap is visible from above at the foot of A; the rim should meet the ground. Move
   the pit of C to its west side. Glass walls around the stairs of B. Bicycle stands and benches must not stand in a pit.
3. **Concrete** (`concrete` in `src/look/kitmaterials.js`) looks brown and stained, above all under the roofs; the real one is light grey
   and smooth. Less texture, a cooler colour, less warm light from below (`skyMaterial` in `src/look/sky.js`).
4. **Slivers of lawn** between hand-drawn areas, e.g. near (233, -206) in front of exit B. Overlap the polygons.
5. **East of exit A** the app shows three rounded strips of paving (bicycle stands from OpenStreetMap) around x 272-282, z -269 to
   -262; the aerial photo shows one paved area with a small roof and a straight path 2.5 m wide going north at x 270.
6. **Steps on the forecourt** end in a thin wedge at both ends; the real ones turn into a short flight towards the footway.
7. **Buren stripes:** 8.7 cm or wider? Count them in the Commons photo.
8. **Lettering** on the drum: compare letter widths with the photo.
9. **Exzellenzzentrum** (`DEBY_LOD2_8486675`), next to the forecourt, optional: corners (206, -378) (220, -376) (218, -351.5) (202, -353.5), roof
   20.0, four storeys in yellow, orange-red, white and dark grey bands, black top, red uprights.
10. **Frame time** against batch 4a (commit `e4956e1`), alternating, on a real GPU. Batch 4a, 1920x1200, mean ms: a 18.43, b 17.27,
    c 20.25, d 16.81; 60 fps at the spawn. The scene now draws 7-9 M triangles at the spawn, mostly trees.
11. Screenshots `docs/shots/b5-*.jpg` from the player's camera, `docs/LOG.md`, `docs/VISUALS.md`, `README.md`.

## How a building is made

1. Find its LoD2 ids in `data/pack/buildings.json.gz` (`gml`) and its photos in `photos.md`.
2. Measure: `node tools/survey.mjs crop x0 z0 x1 z1 out 10` (photo and height map with a grid), `section`, `at`;
   `tools/survey/points.mjs` for thin parts; `tools/survey/pose.mjs` to read heights from a photo.
3. Write `docs/buildings/<id>.md`: sources with licences, measurements, what is unsure.
4. Model it in `tools/models/<id>.mjs` with the kit (`kit.mjs`): outlines run clockwise on the map, walls face outwards. List it in
   `index.mjs`, its LoD2 ids in `replaces`, its outlines in `m.foot`. New surfaces go into `src/look/kitmaterials.js`.
5. `npm run bake:models` while working on the shape, `npm run bake` when footprints or ground change.
6. Compare from the photo's own position, correct, then check by walking around it.

## The next waves

Ask the owner before each.

| Wave | Buildings |
|---|---|
| 5b | MI with its slides, Mensa, Galileo, Chemistry, Physics, StudiTUM, Exzellenzzentrum |
| 5c | Atom-Ei, FRM II, ESO and Supernova, LRZ, IAS, the Max Planck institutes, the other named buildings |
| 5d | the rest, with better general facades |
| 4b | bike, sounds, map |

Galileo, the eight-storey block opposite MW, is the most visible generic building from the starting point, so it should come first in 5b.
