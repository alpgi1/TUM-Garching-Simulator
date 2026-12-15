# Realism: open points and the buildings still to do

## Open points of batch 5a

Done in the second session (2026-12-14), checked with `node tools/check/walk.mjs` and screenshots:

- Player against the models: stairs and escalators of A, B and C and the stair pit east of A, down to the landing and up again;
  every model approached from 48 directions; 400 random runs per seed near the models and across the campus. No problems.
- U6 roofs: the dark wedge at the foot of A was ground cover (an ALKIS railway parcel), now lawn. The pit of C is on its west side,
  B has glass walls around its stairs, the piers follow the photos, no bicycle stand or bin stands in a pit.
- Concrete lighter and cooler, less warm light from below. Lawn sliver in front of B closed.
- East of exit A: one paved area, a stair pit with a lift (what looked like a small roof), the path north at x 270.
- Steps on the forecourt turn north at their west ends. The east end of the third flight lies in shade on the aerial photo and stays straight.
- Buren stripes: 8.7 cm, counted. Lettering on the drum: letter span matches the photo; the strokes are now bolder.

Still open:

1. **Frame time** against batch 4a (commit `e4956e1`), alternating, on a real GPU. Batch 4a, 1920x1200, mean ms: a 18.43, b 17.27,
   c 20.25, d 16.81; 60 fps at the spawn. The scene now draws 7-9 M triangles at the spawn, mostly trees.
2. **A final look in WebGPU.** The screenshots `b5-05` to `b5-09` were taken with the WebGL 2 fallback in a headless browser.
3. **The back of MW**: no usable photo, so its window layout there is a guess.

Moved to 5b: the **Exzellenzzentrum** (`DEBY_LOD2_8486675`), next to the forecourt: corners (206, -378) (220, -376) (218, -351.5)
(202, -353.5), roof 20.0, four storeys in yellow, orange-red, white and dark grey bands, black top, red uprights.

## Batch 5b

Modelled by hand, each with its own notes in `docs/buildings/`: the Mensa (with its courtyard furniture), Galileo, MI, the
Exzellenzzentrum, StudiTUM, Physics I-III and Chemistry, in place of 27 LoD2 buildings (41 with those of 5a; 93,000 triangles
for all models).
Every one was compared with photos from their own positions and passes the walk check.

Needs that came up in more than one building, not done yet:

- **Glass from outside.** Glass now mirrors the sky (`mirror`, `docs/VISUALS.md` section 12), but not clouds or the
  buildings opposite; ground-floor glass walls (Galileo, the Exzellenzzentrum) still read darker than the lit lobbies in photos.
- **See-through metal.** Expanded metal and mesh (StudiTUM's screen) need a cut-out material; they are opaque now.
- **Ground.** The dark grey granite sett is the ground class `darksett` (MI's square); Galileo's sunken court still uses a kit
  surface. Light chippings (the Mensa's courtyard, now `asphalt`) and a dark gravel for tree beds (now `rail`) are missing.
- **Trees.** Pines bare in their lower half (the Mensa's courtyard); a way to keep trees on a model's ground (MI's grove).
- **Props.** OSM benches and lamps are placed without knowing the models: one bench touches the Physics planter. Doors are
  handled: a hand-made model draws its own, so the bake puts no entrance prop on it.
- **Lettering and art** left out or simplified: Galileo's hotel and congress signs, the Kopffüßler sculpture at Chemistry.
- **Panels** can now differ in shade (`vary`) and textures can be turned (`tex[3]`); joints are still in level rows.

## Batch 5c (in progress)

Modelled by hand so far, each with its notes in `docs/buildings/`: the Atom-Ei (`atomei`), FRM II with the Heinz
Maier-Leibnitz Zentrum (`frm2`), the FRM II gate building (`frm2gate`) and the reactor site's fence (`reactorfence`); the
ESO Supernova (`esosupernova`) and the ESO headquarters (`esohq`, `esohq-2013`); the LRZ (`lrz`) and the IAS (`ias`); the
MPI for Physics (`mpp`), the MPA and MPE (`mpampe`) and the MPQ (`mpq`, without its west halls): in place of 45 more LoD2
buildings. The map's teleport spots for the Atom-Ei and FRM II are public spots outside the fence
(`door` in `data/places.json`); the site itself stays closed, as in reality.

Needs that came up, not done yet:

- **Cut-out and translucent surfaces.** The fence draws every bar (about 10,000 of its 20,000 triangles); an alpha-tested
  "bars" surface would replace them. The Atom-Ei's glazed canopy ring should be translucent. Same need as StudiTUM's
  expanded metal (5b).
- **Shaded glass reads light.** The rooms behind the glass make windows in shade light grey (under the gate's overhang, the
  Atom-Ei's entrance). A per-surface darkness for the room would fix it.
- **The surface list is growing** (183 entries after 5c). It is not a limit yet: each of the
  six `vec4` arrays in `src/look/kit.js` is its own uniform buffer (WebGL 2: one block per array, at least 16 kB, so about
  1,000 entries; WebGPU: 64 kB), and the bake stores the index as int16. Reuse surfaces across buildings where they match.
- **Fences not drawn yet**: the ESO grounds (the OSM cache lacks most of the fence's nodes). An OSM wall line 0.5-0.8 m off
  the ESO headquarters' south face trapped the player; the model bridges the gap with a grating. Better: drop OSM wall
  lines in the props bake where they hug a model.
- **Place zones**: fixed in 5d.1 (the nearest place wins, zones follow the models). The MPP and the NDB still have no place
  of their own, and the ESO headquarters' buildings belong to no place (only the ESO site).
- **Ground under former LoD2 footprints** is interpolated and rough in places (along the ESO headquarters' south side);
  the IAS's terrace and bastion are missing from the terrain (the model's plinth stands in), and the LRZ's light wells,
  turned 8 degrees, cannot be cut (terrain holes are axis-aligned). Dry swales by the LRZ cube are classed as water.
- **Courts**: the bake paints a footprint without its holes, so a court keeps its lawn and trees only if the model's
  footprint is split into pieces round it (done for the MPA's court). Better: footprints with holes.
- **Laser points on scaffolding** can fake building edges (seen at the MPP); check them against the aerial photo.
- **Left out at the MPQ:** the west halls, the store, the sheds and the glass structure east of the car park stay LoD2
  (wave 5d); a new white hall (2025, about x -142 to -100, z 437 to 455) is in neither LoD2 nor the laser survey.
- **Close-up textures**: an expanded-metal diamond mesh (IAS) and a fine stainless wire mesh (LRZ).
- **Fence heights** are sampled from the current terrain and written into `reactorfence.mjs`; resample them if the terrain
  is ever baked with other heights.
- **Left out:** the Atom-Ei's ladder cage, FRM II's inner double fence, the gates (drawn as fence). No photo exists of the
  gate building and of FRM II's east and south faces: plain and consistent, not invented.

## Batch 5d (in progress)

Wave 5d models every remaining campus building, in parts ordered by what the player sees from the U6 exits: 5d.1
Lichtenbergstraße and Ernst-Otto-Fischer-Straße (done: CBM, NDB, COS, ZEI, Manchot, CRC, CPA, NMR with its yard,
Entrepreneurship Center, Kinderhaus); 5d.2 the east research row (done: WSI, ZNN, LMU Physics, CALA and LEX, ZQE, MLL,
the Urban Water Systems building, the P1 car park and its neighbours); 5d.3 the reactor site's auxiliary buildings (UYA
and the others, the cyclotron, IAZ); 5d.4 the centre (MSB, Interim Audimax, test hall 17, Rechenzentrum); 5d.5 the IPP
site (about 60 buildings, to be researched first); 5d.6 the west (EI, Siemens, SAP, the Oskar-von-Miller tower, the
storage library, Newton and the unnamed). The houses of the town in the north-west (about 390, outside the campus) stay
LoD2. After 5d.2 the owner put the MI building's interior, the slide ride, more detail on the main buildings and the web
swinging first; 5d.3 to 5d.6 follow them.

Left as LoD2 in 5d.2: `DEBY_LOD2_5323146` (the separate building south-west of the MLL) and `108180748` (a shed south of
its south hall).

Needs that came up in 5d.1, not done yet:

- **Water on sloped ground**: the stream west of the ZEI is an OSM water polygon over the whole ditch, and its water
  follows the banks, reading as a white lumpy strip (also the LRZ's swales). Draw water flat at the channel's level, or
  narrow such polygons to the stream line.
- **Ground classes**: a grating and a yellow-and-black loading zone; the CBM's terrain under its western deck lies 4.8 m
  below it, so `play` and the free-spot search land beside the deck.
- **Patterns**: a turned rib pattern (level ribs; the Entrepreneurship Center swaps u and v), a per-cell colour mix for
  the panel pattern (the toy bricks, the CPA's panels), diagonal panel joints (NDB), level timber boards.
- **Gloss without glass**: `mirror` works on glass only; the ZEI's and the CPA's glossy cladding would read better with it.
- **Trees on model ground**: the bake drops every surveyed tree on a model's ground polygon, and `m.trees` only sets the
  kind of an existing tree; leave a pit in the polygon to keep one (as the Kinderhaus does).
- **Views tool**: a flag to hide the minimap, a shifted principal point for photos with corrected verticals, and a free
  camera that can look straight down (it stops at -88.8 degrees).
- **The CRC bridge** covers Chemistry's two upper window bands; its underside at 6.1 crosses the lowest band, which shows
  below it (`chemistry.mjs` unchanged).
- An OSM covered bike parking point lies inside the NMR hall.

Needs that came up in 5d.2, not done yet:

- **See-through surfaces**: railings, mesh fences, gratings and louvre blades are solid faces with stripe patterns (the P1
  car park's parapets and ground-storey mesh, the CALA roof fence, the ZQE gratings, the ZNN blades). A cut-out material
  would let them read as open.
- **A level rib pattern** for louvres (the WSI's and the supply station's read as flat grey panels).
- **Stair pits for basement stairs** that the models left closed (the WSI's east stair).
- **Lettering**: the kit has none; the MLL's "BESCHLEUNIGERLABORATORIUM" canopy and the BMZ sign are missing. (CALA's
  façade graphic is geometry.)
- **The ZQE construction pit**: DGM1 and the 2022 laser still hold it, so `zqepit` lays the finished ground over it (3,901
  triangles). `m.level` (added in 5d.2, used by CALA and LEX) could fill it in the terrain instead, with the spoil mound
  north of the building; then drop `zqepit`. Two OSM things stand under the patch (a bench at 692.9, -642.5, a lamp at
  711.8, -673.7), and no grass grows on it.
- **Props**: OSM `bicycle_parking` ways tagged `building=roof` get no stands (the Physics shelters model their own).
- **Textures**: a coarser exposed-aggregate concrete for the MLL's panels.
- **Views tool**: a trees on/off switch; it times out on full-frame 3840 x 2884 shots and has no camera roll. Deep
  horizontal slots show speckled ambient-occlusion noise in headless shots (gone with `?ao=0`).
- **Places**: the P1 car park has none, so the map names Physics III there.

## How a building is made

1. Find its LoD2 ids in `data/pack/buildings.json.gz` (`gml`) and its photos in `photos.md`.
2. Measure: `node tools/survey.mjs crop x0 z0 x1 z1 out 10` (photo and height map with a grid), `section`, `at`;
   `tools/survey/points.mjs` for thin parts; `tools/survey/pose.mjs` to read heights from a photo.
3. Write `docs/buildings/<id>.md`: sources with licences, measurements, what is unsure.
4. Model it in `tools/models/<id>.mjs` with the kit (`kit.mjs`): outlines run clockwise on the map, walls face outwards. List it in
   `index.mjs`, its LoD2 ids in `replaces`, its outlines in `m.foot`. New surfaces go into `src/look/kitmaterials.js`.
   Where the 2 m terrain grid smears a bank or an old mound into ground that is level in reality, `m.level.push({ poly,
   y, margin })` sets the terrain's height there (`cala-lex.mjs`); `m.noWalls` drops OSM walls the model draws itself.
5. `npm run bake:models` while working on the shape, `npm run bake` when footprints, ground or `replaces` change.
6. Compare from the photo's own position: `node tools/check/views.mjs out/prefix '[{"name":"a","go":[x, z],"h":1.6,"yaw":..,"pitch":..,"fov":..}]'`
   renders the same view in a headless browser (`fov` is vertical). Panoramax photos carry their position and heading;
   for others solve the pose with `pose.mjs`. Correct and render again until they match, from the ground and from the air.
7. `npm run check:walk -- --model <id>`: every stair pit, 48 approaches and random runs at the model. No gap narrower than
   about 0.7 m that the player (0.6 m wide) can walk into. A pit whose steps do not run along x gives its ways down with
   the hole: `routes: [{ name, path: [[x, z], ...] }]`, from a point outside on the ground to a point on the landing
   (`galileo.mjs` has three).

## The next waves

Every building on campus is researched and modelled by hand at the level of MW and the U6 exits, not only the landmarks: its own
`docs/buildings/<id>.md` and `tools/models/<id>.mjs`. Work may run in parallel when that keeps the quality. Ask the owner before
each wave.

| Wave | Buildings |
|---|---|
| 5b | MI with its slides, Mensa, Galileo, Chemistry, Physics, StudiTUM, Exzellenzzentrum |
| 5c | Atom-Ei, FRM II, ESO and Supernova, LRZ, IAS, the Max Planck institutes, the other named buildings |
| 5d | the rest, each building on its own as above; small sheds and plant rooms together per site |
| 4b | bike, sounds, map |

Galileo, the eight-storey block opposite MW, is the most visible generic building from the starting point, so it should come first in 5b.
