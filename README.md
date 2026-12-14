# TUM Garching Simulator

An unofficial, walkable 3D model of the TUM Garching research campus that runs in the browser. Buildings come from
the Bavarian open LoD2 city model, terrain from the 1 m DGM1, trees from the Bavarian single-tree data, and names,
paths and lawns from OpenStreetMap. The buildings around the U-Bahn station (MW, the U6 exits, Galileo, MI, the Mensa,
the Exzellenzzentrum, StudiTUM, Physics and Chemistry) are modelled by hand from photos, the laser survey and the aerial
photo; the rest of the campus follows building by building.

This is a fan project. It is not made or endorsed by the Technical University of Munich.

![Galileo across Boltzmannstraße, from the forecourt of the U6 station](docs/shots/b5b-01-galileo-across-boltzmannstrasse.jpg)

![The Mensa's courtyard with its tables and pines](docs/shots/b5b-06-mensa-courtyard.jpg)

![An entrance with a canopy, bicycle stands and grass](docs/shots/b3-07-entrance-with-canopy.jpg)

![MI and the campus from 230 m](docs/shots/b2-03-mi-aerial.jpg)

## Run it

You need Node.js 22.5 or newer and a browser with WebGPU (recent Chrome, Edge or Safari).

```bash
npm install
npm run dev
```

Then open http://localhost:5391. WASD or the arrow keys walk, Shift runs, Space jumps, a click holds the mouse to look
around (Esc lets it go), and the wheel moves the camera closer or further away. Add `?debug` to the URL for a frame
counter and a free camera: F lets go of the player and flies (Space and C go up and down), F again puts the player
down there. `?at=x,z,yaw` starts somewhere else.

The app lowers its resolution when frames take too long and raises it again when there is room (between 0.75 and
1.5 times the screen's pixel ratio). URL options: `?dpr=2` sets the upper limit, `?quality=fixed` turns the
automatic scaling off, `?grass=0` hides the grass blades.

`?swing` turns on a prototype of web swinging: E or the right mouse button shoots a web where the camera looks and
holds it (a ring shows where it would stick), letting go flies on, Space jumps off the web, Shift reels in, and a web
reeled in under a roof edge climbs onto the roof. Without the flag the game is unchanged.

The baked data in `data/pack/` and the textures in `assets/` are committed, so you do not need to download anything
to run the app.

## Rebuild the data

```bash
npm run fetch      # about 1 GB of open data into data/raw/ (not committed)
npm run textures   # CC0 textures from Poly Haven and ambientCG -> assets/textures/
npm run character  # the student: a CC0 model, reduced and dressed -> assets/character/
npm run bake       # data/raw/ -> data/pack/, about a minute (the first run also fetches 35 elevation tiles for the Alps)
```

`fetch` checks the LoD2 and terrain tiles against the SHA-256 values in the official Bavarian metalinks. `bake`
asks Overpass for OpenStreetMap data once and caches it in `data/cache/osm.json`; `npm run bake -- --refresh-osm`
asks again, and `node tools/bake.mjs --no-osm` makes a quick bake without it. `npm run bake:models` rebuilds only the hand-made
buildings and needs no raw data. `npm run check:walk` walks the player over the baked campus in Node, without a browser: down
every stair pit and back, at every hand-made model from 48 directions, and 400 random runs (`-- random --campus --runs 400
--seed 2` for the whole campus). It reports any place where the player ends up indoors, inside a solid, below ground or stuck. `npm run check:swing`
does the same for the web: it swings from every place, in chains and at random, and checks that the player never ends up
inside a building, below the ground or stuck, and comes down where it can walk away.

## How it is put together

| Path | What it does |
|---|---|
| `tools/fetch.mjs` | Downloads the raw data |
| `tools/check/walk.mjs`, `swing.mjs`, `views.mjs` | Collision checks of the baked campus without a GPU, walking and swinging; screenshots from given cameras in a headless browser (WebGL 2 in software) |
| `tools/survey.mjs`, `tools/survey/` | Measuring: crops, height maps and sections from the aerial photo and the laser points, camera poses of photos |
| `tools/models/`, `tools/sites/` | Buildings modelled by hand and places drawn by hand; what they are based on is in `docs/buildings/` |
| `tools/bake.mjs`, `tools/bake/` | LoD2 parsing and triangulation (with parapets and roof plant), terrain grid, ground cover raster, canopies on posts, bridges, trees and tree models, the Alps skyline, street furniture and entrances from OSM, names, binary packs |
| `tools/textures.mjs` | Downloads, resizes and packs the CC0 textures |
| `tools/character.mjs`, `tools/character/` | Downloads the character model, keeps the needed clips, adds the hood and draws the hoodie's prints |
| `data/places.json` | Hand-curated places (faculties, research centres, landmarks) with sources |
| `src/main.js` | Loads the packs and builds the scene |
| `src/world/` | Terrain, building chunks, trees, street furniture, hedges and entrances, grass |
| `src/look/` | Palette, facades and ground (node materials on texture arrays), sky and haze, the Alps, post-processing, sun position, tiling noise, automatic quality |
| `src/player/` | The player: input, body (walk, run, jump), collision with buildings, ground and street furniture, the animated student, follow and free cameras; web swinging behind `?swing` (`swing.js`, `webline.js`) |
| `src/debug.js` | `window.sim`: `play`, `drive`, `go`, `look`, `where`, `snap`, `step`, `bench`, `fps` |
| `docs/LOG.md` | Progress, screenshots and measured frame times |
| `docs/VISUALS.md` | How the look is made, what it costs, and what is next |
| `docs/buildings/`, `docs/plans/` | Research per building (sources, measurements, what is unsure) and the next steps; designs of later batches |

World coordinates are metres around E 698000, N 5349000 (EPSG:25832) and 470 m height: +x is east, +z is south,
y is up.

## Contributing

Issues and pull requests are welcome. Please keep everything in English, keep the frame budget in mind (about 10 ms
per frame on a laptop), and list any third-party asset with its source and licence in `CREDITS.md`. Only CC0 or
CC BY assets that can be downloaded without an account.

## Licence

Code: MIT (see `LICENSE`). Data: see `CREDITS.md` (Bayerische Vermessungsverwaltung, CC BY 4.0; OpenStreetMap
contributors, ODbL).
