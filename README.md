# TUM Garching Simulator

An unofficial, walkable 3D model of the TUM Garching research campus that runs in the browser. Buildings come from
the Bavarian open LoD2 city model, terrain from the 1 m DGM1, trees from the Bavarian single-tree data, and names,
paths and lawns from OpenStreetMap. The buildings around the U-Bahn station (MW, the U6 exits, Galileo, MI, the Mensa,
the Exzellenzzentrum, StudiTUM, Physics and Chemistry) are modelled by hand from photos, the laser survey and the aerial
photo; the rest of the campus follows building by building.

This is a fan project. It is not made or endorsed by the Technical University of Munich.

[On Time · Cinematic trailer, 45 seconds](docs/film/on-time/Garching-On-Time-Proof.mp4) · [Production notes and release URL](docs/ON-TIME.md)

[Watch the 47.5-second campus film](docs/film/Garching-LinkedIn-44-v2.mp4) · [How the film was made](docs/FILM.md)

![Galileo across Boltzmannstraße, from the forecourt of the U6 station](docs/shots/b5b-01-galileo-across-boltzmannstrasse.jpg)

![The Mensa's courtyard with its tables and pines](docs/shots/b5b-06-mensa-courtyard.jpg)

![An entrance with a canopy, bicycle stands and grass](docs/shots/b3-07-entrance-with-canopy.jpg)

![MI and the campus from 230 m](docs/shots/b2-03-mi-aerial.jpg)

## Playing on a phone

Rotate the phone to landscape and tap **Play in landscape**. Drag the stick to move and push it to the edge to run. Drag the scene to look around. Aim at a nearby roof and hold **Swing**, then release it to glide. **Use** interacts with doors, bikes, slides and laptops. The map icon opens the campus guide.

Phones use a reduced graphics profile and WebGL 2. When an embedded browser blocks 3D, **Copy game link** lets you open the campus in Safari, Chrome or on a computer. Some activities still have keyboard shortcuts.

After `npm run build:release`, run `node tools/check/mobile.mjs --gate` for the landing screens and `node tools/check/mobile.mjs` for a touch playthrough with Playwright and Chromium. Set CHROMIUM_PATH to use a local browser.

## Play together

Press **O** to meet other players in public or private rooms, collect the team passport and race on foot or by bike. See [running the multiplayer edition](docs/ONLINE.md) and [Render deployment](docs/RENDER.md).

## Student life

Choose **Life** in the dock or press **U**. The first-day story, the Java challenge and the two passport collections work without an account.

- [Ersti Simulator](docs/ERSTI.md) follows the first lecture from the U6 to a choice of two meetups.
- [PGdP Connected](docs/PGDP-CONNECTED.md) links the Java exercise in MI to a working board inside MW 2001.
- [Campus Passport](docs/PASSPORT.md) has six classic stamps and six hidden places with an illustrated print.
- **Real or invented?** pairs five game views with campus facts. Share your score and a link without revealing the answers. Use `?quiz=en`, `?quiz=de` or `?quiz=tr`. The best score stays on this device.
- [Mensa Meetup](docs/MENSA-MEETUP.md) builds a lunch invitation from the published Garching menu, a meeting point and a time in Munich.

Use `?life` to open the collection directly. To check the five entries after building the web app, run `node tools/check/life.mjs` with Playwright available. You can point CHROMIUM_PATH at an installed browser.

## The 08:00 demo

Select **Story** or press **L** for [three chapters, a Java exercise, basketball and a campus calendar](docs/ACTIVITIES.md).
Run from U6, take the lift and sit in the front row of **MW 2001** before the bell. Align the projector mirrors and take three architecture photographs in MI.
Each chapter also works on its own. Personal bests stay in this browser.

![Inside the Rudolf-Diesel-Hörsaal](docs/shots/b40-01-mw2001.jpg)

For an untimed visit, choose **Explore MW 2001** or open `?visit=mw2001`. The [room notes](docs/buildings/mw2001.md) document the photographs, floor plan and approximate parts.
At the outdoor court, hold **Z** and release in the gold band to shoot five baskets.

![A shot on the outdoor court](docs/shots/b36-01-court.jpg)

Choose **PGdP · Java exam** or open `?visit=pgdp`. Walk through the doors under the abacus, turn right, then take the last aisle. Press **E** at laptop **1-6-1** to solve a short practice problem in a local Java subset. **Visit MI café** takes you to the coffee counter by wing 8 across from the computer room.

Enter [FMI Bistro](docs/buildings/mi.md) in the MI hall, or cross [Faculty Street](docs/buildings/mw.md) to the western footway. At the U6, use **E** on a lower landing. You can board and leave through an open train door. The train returns you to the platform before departure.

![MI and the FMI Bistro](docs/shots/b36-02-mi.jpg)

## Above the court

Aim towards a roof and hold **X** or **right click** to cast a web. Start at MW facing the entrance.
Steer with **WASD**, hold **Shift** to pull in and press **Space** to leap.
Release to coast, then grab the next edge. **B** toggles the anchor guide (or start with `?swing`).
The web needs a real surface within 46 m. Put down the slide mat or get off the bike first.

## Between lectures

![The illustrated campus cover](docs/shots/b23-01-cover.jpg)

Choose **Enter campus** or press **Enter** to walk. A movement key also works.
The poster is an original illustration of the courtyard. It takes liberties with the
view of the Alps. Shared links, guide jumps, diagnostic runs and `?skip` go straight
into the scene. The cover and the in-game camera respect reduced motion.

The bottom strip opens the guide, studio, passport, camera and menu. **H** shows the controls,
map, audio settings, guided walk, graphics diagnostics and credits. The original
keyboard shortcuts remain available throughout the walk.

## Autumn in Garching

The [campus](http://localhost:5391/) and the offline version both start under the maples at MW.
Press **G** for the campus guide. Use the arrow keys or select a location, then press **Enter** or
**Start here**. Esc returns to your previous position. Each image shows a view from the simulator.
Choose **Day**, **Dusk** or **Night** to see that stop at 11:00, 18:30 or 19:30 on 15 October.
Changing the time reloads the scene at the selected stop and resets the session.
Opening and closing the guide keeps your current time and position.
Selecting a stop puts you on foot. Call the bike again with **E** where there is space.

Press **J** for the [campus passport](docs/shots/b24-01-passport.jpg). Pick a stamp for its clue or
use **Start here** to travel to the start. Walk to MW, change levels at the U6, zoom in photo mode
on the Galileo terrace, climb the Mensa stairs, cycle 100 m and finish an MI slide. Completed stamps
are kept locally when storage is available. The cycling distance and the current climb last for the
session. Collect all six for the [Summit kit](docs/shots/b24-02-summit.jpg) in the studio.

Press **K** to open the [student studio](docs/shots/b22-01-studio.jpg). Drag the portrait or use the arrow
keys to turn. Pick an outfit, change individual fabrics or try a hat and glasses. **Wear outfit** keeps
the look on this device when browser storage is available. Esc discards the preview.

Choose **Art print** inside the studio to [see the outfit in the illustration](docs/shots/b26-01-print.jpg).
**Poster** saves a titled print. **Desktop** and **Phone** save the artwork without text.
Use **Save PNG**, then **Esc** to return to the fitting. Printing a draft leaves your
outfit untouched. The [opening poster](docs/shots/b26-02-summit-cover.jpg) wears your
saved colours and accessories next time you open the walk.

Direct links use `?visit=` followed by one of `mw`, `mi`, `square`, `u6`, `platform`, `terrace`, `stairs`, `mensa`.
For example [MI slides](http://localhost:5391/?visit=mi) and [Mensa upstairs](http://localhost:5391/?visit=mensa)
open on the correct floor. An explicit map location takes precedence. Use `?look=classic` to compare
the earlier appearance. The two style studies are available with `?look=maket` and `?look=maket&ink=1`.

![The MW entrance from the player camera](docs/shots/b7-04-courtyard.jpg)

The autumn walk also covers the **MI Magistrale**. Enter through the red north porch or the
east gable. The mat stack is next to the two slide mouths. Follow the three flights of stairs to
either platform. The [building notes](docs/buildings/mi.md) list the photo references and estimates.

![Inside the MI Magistrale](docs/shots/b8-01-magistrale.jpg)

At the U6, walk down to the landing at A, B or C and press **E**. At platform level
use **E** by either staircase or the central lift to return. The [waiting train](http://localhost:5391/?visit=platform&t=11:01)
opens its doors and departs on the station clock. You can explore the island on foot.
See the [station notes](docs/buildings/u6.md) for the reference dimensions and limits.

![The station under Boltzmannstraße](docs/shots/b18-01-platform.jpg)

Cyclists ride eight stretches of designated paths. Look along Galileo towards the north
or walk the east-west path between MI and MW. `?cycles=0` hides ambient riders.
`?walks=0` disables both moving groups. Riding your own bike still works.
[Photo mode](docs/shots/b20-01-photo.jpg) and the [campus guide](docs/shots/b23-03-guide.jpg)
also work in the standalone build.

Five open car parks fill according to the initial day and time. Use `?cars=0` to clear them.

Run `node tools/check/interior.mjs` to check the instanced poses and furniture layout.
`npm run check:slide -- routes ride bike edges --furnished` checks the furnished interior.

- Press **T** or choose **Guided walk** in the menu for a 30-second approach from the plaza. Press a movement key, click in
  the view or press **T** again to take over.
- Press **C** for photo mode. Drag or use the arrow keys to look around. Scroll or use + and − to zoom.
  **Student** hides the walker. **Grid** shows thirds. **Save PNG** downloads the canvas at its current
  resolution. The controls and grid stay out of the file. Press **Esc** or **C** to restore the original view.
  **Postcard** opens the [print shop](docs/shots/b25-01-postcard.jpg) with the same shot.
  Keep the place name or type a caption of up to 28 characters. Choose the Alpine stamp or
  one of your passport stamps. **Save postcard** downloads a PNG. **Esc** returns to the camera.
  The map, slide ride, guided walk and free camera have their own controls.
- Press **P** to see frame pacing, draws, triangles and tracked textures. **Test this device** runs a
  [1920 × 1200 comparison](docs/PERFORMANCE.md) with campus activity enabled and disabled.
  Choose **Save measurements** to keep the results as JSON. The four quality presets
  change resolution limits, shadow size, antialiasing, effects and foliage density. Changing a preset reloads
  the scene. The default is **high**. Use `&preset=low` or `&preset=medium` on slower hardware.
- Use `?walks=0` to keep the groups at the stops without foot traffic. Add `&sway=0` for a steady camera, `&crowd=0` to remove pedestrians or `&leaves=0` to hide leaf litter
  and falling leaves. Reduced motion also disables camera sway.
- The curved window reflection and the rear of the study space are illustrated. The flat doors add moving
  silhouettes on medium and above. The open bay leads to the [MW faculty street](docs/buildings/mw.md)
  and its study tables. The upper galleries and rear doors remain inaccessible. See the [photo audit](docs/buildings/photo-audit.md)
  for sources and locations still needing confirmation.
  The courtyard has a baked first diffuse bounce for the chosen sun angle. Use `&gi=0` for comparison.
  An explicit time or date such as `&t=11:00` or `&d=2026-10-15` restores the calculated sun angle and skips the bake.

Try [MW after sunset](http://localhost:5391/?t=19:30) and [MI square at dusk](http://localhost:5391/?visit=square&t=18:30).
The sky, office lights and outdoor lighting use Munich local time at load. Travel and station sounds continue
from that time. The lunch crowd appears on weekdays from 10 am to 3 pm. These hours are staging choices.

Run `npm run build:web` then `npm run serve:web` for the [progressive web edition](docs/WEB.md).
Open [port 5394](http://127.0.0.1:5394/) to start at MW. The first view already supports web swinging.
Distant buildings follow in order of distance. Use `?stream=0` for a fully preloaded view.

Run `node tools/standalone/autumn.mjs` to build `dist/Garching-Campus.html` with art, campus data, sound and licences
embedded. Run `node tools/check/season.mjs` for light, clothing, motion, leaf and frame statistics checks.
With Playwright and Chromium installed, run `node tools/check/autumn.mjs` against the dev server or add
`--standalone` to serve the single file in memory and reject other network requests. Use `--file` for a direct
local navigation check on browsers that permit it. Add `--swing` for keyboard and mouse controls,
`--low` for the low preset, `--passport` for all six stamps, `--cover` for the
illustrated entry, `--photo` for a PNG download check or `--postcard` for both exports.
Use `--print` to verify the three studio downloads and `node tools/check/poster.mjs` to
check the artwork independently. Set `CHROMIUM_PATH` to use a system Chromium.

The light volume is included. To rebuild after changing the MW structure, run
`blender -b --factory-startup --python-exit-code 1 -P tools/blender/court_light.py` from the repository root.
Tested with Blender 4.3.2. The script reads `data/pack/models.bin.gz` and writes `assets/autumn/court-light.bin.gz`.

## Run it

You need Node.js 22.5 or newer and a browser with WebGPU (recent Chrome, Edge or Safari).

```bash
npm install
npm run dev
```

Then open http://localhost:5391. The keys:

| Key | Does |
|---|---|
| WASD or the arrows | walk; Shift runs, Space jumps |
| mouse | a click holds the mouse to look around (Esc lets it go); the wheel moves the camera closer or further away |
| M | the full map: zoom with the wheel, drag to move, click a place or a spot and "Go here" (Enter) to teleport, search places by their English or German names, copy a link to where you stand |
| N | the minimap north up or the way you look |
| R (hold for a second) | unstuck: back to the last good spot you stood on (also a button on the map) |
| Esc | closes the map or the credits |
| E | the MyRadl bike: near it and facing it, get on; while riding, brake and get off; anywhere else, call it to your side |
| on the bike | W pedals (Shift harder, out of the saddle when slow), S brakes and then rolls back, A and D steer, Space hops |
| Q | the bike's bell (on the bike) |

Sound starts with the first click or key press. Open the full map with **M** for volume, effects, ambience, wind
and mute. **Wind** controls the outdoor breeze and tree rustle together. Set it to zero to keep the birds,
trains, dining hall and movement sounds. Settings persist on this device. `?sound=0` disables audio and
`?sounds` opens the [listening desk](docs/AUDIO.md) with previews, loudness, licences and artists.

Add `?debug` to the URL for a frame counter and a free camera: F lets go of the player and flies (Space and C go up and
down), F again puts the player down there. A shared link starts somewhere else: `?at=x,z,yaw,pitch` at a spot, `?p=mensa`
at a place's door (the place ids are in `data/places.json`).

The app lowers its resolution when frames take too long and raises it again when there is room (between 0.75 and
1.5 times the screen's pixel ratio). URL options: `?dpr=2` sets the upper limit, `?quality=fixed` turns the
automatic scaling off, `?grass=0` hides the grass blades. The small ground detail switches off with `?detail=0`, or in
parts: `?decals=0` (covers, drains, cracks, patches, gum, oil, tyre marks and the aged road paint), `?leaves=0` (the leaf
litter and the single leaves) and `?wear=0` (worn grass).

The baked data in `data/pack/` and the textures in `assets/` are committed, so you do not need to download anything
to run the app.

## Rebuild the data

```bash
npm run fetch      # about 1 GB of open data into data/raw/ (not committed)
npm run textures   # CC0 textures from Poly Haven and ambientCG -> assets/textures/
npm run character  # the student: a CC0 model, reduced and dressed -> assets/character/
npm run bake       # data/raw/ -> data/pack/, about a minute (the first run also fetches 35 elevation tiles for the Alps)
npm run sounds     # CC0, public-domain and CC BY recordings -> assets/sounds/ and the sounds table in CREDITS.md
```

`fetch` checks the LoD2 and terrain tiles against the SHA-256 values in the official Bavarian metalinks. `bake`
asks Overpass for OpenStreetMap data once and caches it in `data/cache/osm.json`; `npm run bake -- --refresh-osm`
asks again, and `node tools/bake.mjs --no-osm` makes a quick bake without it. `npm run bake:models` rebuilds only the hand-made
buildings and needs no raw data; `npm run bake:detail` rebuilds only the ground detail (decals, leaves, worn grass). `npm run check:walk` walks the player over the baked campus in Node, without a browser: down
every stair pit and back, at every hand-made model from 48 directions, and 400 random runs (`-- random --campus --runs 400
--seed 2` for the whole campus). It reports any place where the player ends up indoors, inside a solid, below ground or stuck.
`npm run check:sounds` checks every sound's file, licence, loudness and loops, and plays the sound logic over the real
campus in Node (steps per metre, cover borders, birds at night, the U-Bahn only near its exits, the Mensa's hours, the
bike); `node tools/check/listen.mjs` renders a scripted 30 s walk to `.snaps/b4b3-walk.wav` (needs `node tools/serve.mjs
5394` running).

## How it is put together

| Path | What it does |
|---|---|
| `tools/fetch.mjs` | Downloads the raw data |
| `tools/check/walk.mjs`, `tools/check/views.mjs` | Collision check of the baked campus without a GPU; screenshots from given cameras in a headless browser (WebGL 2 in software) |
| `tools/check/ride.mjs` | The bike without a browser: speeds and braking, riding up to every hand-made building, stairs, water, random rides, getting off and calling the bike from a thousand spots, determinism (`npm run check:ride`) |
| `tools/check/slide.mjs` | The slide record without a browser: ride times and speeds on both slides, routes from the hall's doors up to the platforms, runs and jumps at every railing, random runs on all four levels, the bike kept off the stairs, records and sound logic (`npm run check:slide`) |
| `tools/check/map.mjs` | The map without a browser: paints it to PNG, checks that labels never overlap, the place zones, teleport spots, unstuck from 500 bad spots and share links (`npm run check:map`) |
| `tools/survey.mjs`, `tools/survey/` | Measuring: crops, height maps and sections from the aerial photo and the laser points, camera poses of photos |
| `tools/models/`, `tools/sites/` | Buildings modelled by hand and places drawn by hand; what they are based on is in `docs/buildings/` |
| `tools/bake.mjs`, `tools/bake/` | LoD2 parsing and triangulation (with parapets and roof plant), terrain grid, ground cover raster, canopies on posts, bridges, trees and tree models, the Alps skyline, street furniture and entrances from OSM, names, the map's roads, symbols, place zones and door spots (`map.mjs`), binary packs |
| `tools/textures.mjs` | Downloads, resizes and packs the CC0 textures |
| `tools/decals.mjs`, `tools/bake/detail.mjs`, `tools/sites/ground-detail.mjs` | The small ground detail: the decal atlas and the leaf litter (`npm run decals`), their placement by rules kept as data (manhole covers, gully grates, cracks, patches, gum, oil, tyre marks) and the leaf and wear masks (`npm run bake:detail`, also at the end of `npm run bake`); `docs/plans/6-ground.md` |
| `tools/character.mjs`, `tools/character/` | Downloads the character model, keeps the needed clips, adds the hood and draws the hoodie's prints |
| `data/places.json` | Hand-curated places (faculties, research centres, landmarks) with sources |
| `src/main.js` | Loads the packs and builds the scene |
| `src/world/` | Terrain, building chunks, trees, street furniture, hedges and entrances, grass; the MyRadl bike's model (`bike.js`), the stations with their parked bikes (`stations.js`), tyre tracks (`tracks.js`) and what each ground cover means for the bike (`surface.js`); ground decals (`decals.js`) and fallen leaves near the player (`leaves.js`) |
| `src/look/` | Palette, facades and ground (node materials on texture arrays), sky and haze, the Alps, post-processing, sun position, tiling noise, automatic quality; leaf litter and worn grass in the ground (`grounddetail.js`) |
| `src/player/` | The player: input, body (walk, run, jump), collision with buildings, ground and street furniture, the animated student, follow and free cameras, the trail of good spots for unstuck; the bike's physics (`bike.js`), getting on, off and calling it (`riding.js`, `index.js`) |
| `src/player/slide.js`, `src/world/slides.js`, `src/world/magistrale.js`, `src/ui/slide.js`, `src/audio/slide.js` | The slide record (batch 6): the ride's physics and camera, the tubes and mats as drawn, the Magistrale's numbers (shared with `tools/models/magistrale.mjs`), the clock and record card, the slide's sounds; `docs/plans/6-slide.md` |
| `src/audio/` | Sound: the Web Audio engine (buses, limiter, 24 voices), the director that decides what sounds from the player, the ground cover, trees, roads, water, the U6 timetable and the Mensa's hours (pure, tested in Node), the bike's sound logic, sounds made in code, `sim.sound`, `sim.voices`, `sim.ride`, `sim.clock`, and the `?sounds` page |
| `tools/sounds.mjs`, `tools/sounds/` | Downloads the recordings (cached in `data/raw/sounds/`), cuts, loops, sets the loudness (BS.1770) and encodes them to MP3 with exact loop points (`npm run sounds`); `docs/plans/4b-sounds.md` says why each was chosen |
| `tools/check/sounds.mjs`, `tools/check/listen.mjs` | The sound checks in Node (`npm run check:sounds`); the scripted walk rendered to a WAV in a headless browser |
| `src/ui/` | The UI shell: panels and settings, the minimap with its compass, the full map, place cards, the credits, share links |
| `src/ui/map/` | The map painter, shared with Node: the base from the ground raster and the trees (`paint.js`), buildings, labels and symbols drawn per view (`vectors.js`), tiles (`tiles.js`) |
| `src/debug.js` | `window.sim`: `play`, `drive`, `go`, `look`, `where`, `snap`, `step`, `bench`, `fps`, for the UI `map`, `mapView`, `search`, `choose`, `teleport`, `unstuck`, `card`, `hold`, `credits`, `link`, `minimap`, and for the bike `bike`, `mount`, `ride`, `interact`, `bell`, `freeze`, `bikeView` |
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
