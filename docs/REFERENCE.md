# Campus field guide

[Play](https://tum-simulator.onrender.com/) · [Quick controls](../README.md#controls) · [Local setup](../README.md#run-locally) · [Deploy](RENDER.md)

## Finding your way

Press **G** and pick a stop. **Start here** puts you there on foot. **Esc** closes the guide without moving you. The guide's **Day**, **Dusk** and **Night** settings reload the scene at the selected stop at 11:00, 18:30 or 19:30 on 15 October. Finish any timed activity first.

- **M** opens the map. Search by English or German name, click a spot and choose **Go here**. Drag to pan and scroll to zoom. **N** switches the minimap between north up and heading up.
- **T** starts a 30-second guided walk from the plaza. Click, move or press **T** again to take over.
- Hold **R** for a second to return to safe ground. The map has the same command.
- At [U6](buildings/u6.md), use **E** on the lower landing at A, B or C. On the platform, use a staircase or the central lift to return. Train doors open on the station clock. You return to the platform before departure.

See the [first-day route](ERSTI.md), [solo challenges](ACTIVITIES.md), [Java exercise](PGDP-CONNECTED.md) and [shared campus](ONLINE.md) for step-by-step directions.

## Taking the scenic route

**Web swing.** Outside MW, look up at a roof edge within 46 metres. **B** shows possible anchors. Hold **X** or the right mouse button to cast. Steer with **WASD**, hold **Shift** to pull in and press **Space** to leap. Release to coast. Get off the bike or put down your slide mat first.

**Bike.** In open space press **E** to call the bike. Face it and press **E** again to mount. **W** pedals, **Shift** sprints, **A/D** steer and **S** brakes before reversing. **Space** hops, **Q** rings the bell and **E** dismounts.

**MI slides.** Press **E** by the mat table in the [Magistrale](buildings/mi.md). Climb to either slide platform and press **E** again. Push off with **W** or **Space**. Hold **W** to lie back, **S** to brake and **A/D** to lean. **V** switches between the chase camera and the view inside the tube.

**Basketball.** Start a round at the outdoor court. Hold **Z** and release in the gold band to take each of five shots.

## Photos and postcards

Press **C** to open the camera. Drag or use the arrow keys to frame the shot. Scroll or use **+** and **−** to zoom. **Student** hides the walker and **Grid** shows thirds. **Save PNG** exports the view without controls or grid lines.

Choose **Postcard** to open the [print shop](shots/b25-01-postcard.jpg). Keep the place name or write a caption of up to 28 characters. Add the Alpine stamp or a [passport stamp](PASSPORT.md), then select **Save postcard**. **Esc** returns to the camera.

Press **K** for the [studio](shots/b22-01-studio.jpg). Drag to turn the student. **Wear outfit** saves the colours and accessories on this device when browser storage is available. **Art print** previews the outfit in the [opening illustration](shots/b26-01-print.jpg). Export a titled poster or a desktop or phone background. Printing a draft leaves your saved outfit unchanged.

## Share a view

The map can copy a link to your position. For multiplayer, use the invitation from **Online** instead. A map link omits the room code. Use one `?` before the first URL option and `&` between options, as in [MI square at dusk](https://tum-simulator.onrender.com/?visit=square&t=18:30).

| Option | Effect |
| --- | --- |
| `?visit=mi` | Start at a guide stop. Other stops include `mw`, `square`, `u6`, `platform`, `terrace`, `stairs` and `mensa`. |
| `?visit=pgdp` | Follow the laptop route. Try `coffee`, `rechnerhalle` or `mw2001` for nearby interiors. |
| `?p=mensa` or `?at=x,z,yaw,pitch` | Start at a [named place](../data/places.json) or a precise position. These take priority over guide stops. |
| `?life`, `?quiz`, `?swing`, `?skip` | Open student life, start the quiz, enable the web guide or skip the illustrated cover. |
| `?t=19:30` or `?d=2026-10-15` | Set Munich local time or date. Explicit values recalculate the sun angle and skip the courtyard's baked lighting. |
| `?stats=off` | Opt out of [optional usage statistics](../CREDITS.md#optional-usage-statistics) for this visit. |

## Sound and rendering

Sound starts on the first click or key press. Press **M** for volume, mute, effects, ambience and wind. Turning down **Wind** leaves birds, trains, the Mensa and movement audible. Use `?sound=0` to disable audio or `?sounds` to open the [listening desk](AUDIO.md).

Press **P** for frame pacing, draw calls, triangles and tracked textures. **Test this device** runs the [performance comparison](PERFORMANCE.md). Changing a preset reloads the scene. Desktop defaults to high, except that Chrome reporting 4 GB of memory or less defaults to medium and 2 GB or less to low. Touch devices use low with WebGL 2. `?preset=` always decides. Memory and draw numbers for each preset are in [PERFORMANCE.md](PERFORMANCE.md), and `npm run check:footprint` measures them on your machine.

| Options | Use |
| --- | --- |
| `?preset=low`, `medium`, `high`, `ultra` | Change resolution limits, shadow maps, antialiasing, effects and foliage. |
| `?webgl`, `?dpr=1`, `?quality=fixed` | Force WebGL, cap the pixel ratio or disable adaptive resolution. |
| `?walks=0`, `?cycles=0`, `?crowd=0`, `?cars=0` | Compare the scene without walking groups and riders, without riders, without pedestrians or with empty car parks. |
| `?detail=0`, `?grass=0`, `?decals=0`, `?leaves=0`, `?wear=0` | Isolate ground detail and vegetation costs. |
| `?sway=0`, `?gi=0`, `?stream=0` | Disable camera sway, compare the courtyard without the baked bounce or preload the full scene. |
| `?look=classic`, `?look=maket`, `?look=maket&ink=1` | Compare the [earlier visual studies](VISUALS.md) with autumn. |
| `?debug` | Show the frame counter. **F** toggles free flight. **Space** and **C** move up and down. |

## Build and verify

Run `npm ci` once from the project root. [Local multiplayer](../README.md#run-locally) uses port 5395. The development server on 5391 serves the source tree for local work. Use the release server for deployment.

| Task | Commands |
| --- | --- |
| [Static web build](WEB.md) | `npm run build:web` then `npm run serve:web` on port 5394 |
| Standalone HTML | `node tools/standalone/autumn.mjs` writes `dist/Garching-Campus.html` with embedded art, campus data, sounds and licences |
| [Web and multiplayer release](RENDER.md) | `npm run build:release` then `npm run check:delivery`, `npm run check:live`, `npm run check:host -- --public` and `npm run check:analytics` |
| Movement and routes | `npm run check:walk`, `npm run check:ride`, `npm run check:swing`, `npm run check:slide`, `npm run check:map` |
| Interiors and sound | `node tools/check/interior.mjs`, `npm run check:slide -- routes ride bike edges --furnished`, `npm run check:sounds` |
| Activities | `node tools/check/ersti.mjs`, `node tools/check/connected.mjs`, `node tools/check/javaExercise.mjs`, `node tools/check/passport.mjs` |

For browser checks, make Playwright and Chromium available. Set `CHROMIUM_PATH` to a system Chromium executable if needed.

- After a release build, run `node tools/check/mobile.mjs --gate` for the phone entry and fallback or omit `--gate` for a touch playthrough. Run `node tools/check/life.mjs` for student life.
- With the dev server running, use `node tools/check/autumn.mjs` for a walk. Options include `--swing`, `--passport`, `--low`, `--cover`, `--photo`, `--postcard` and `--print`. For a standalone build, use `--standalone` or `--file`.
- `node tools/check/season.mjs` checks lighting, clothing, motion and leaves. `node tools/check/poster.mjs` checks the illustration.

## Rebuilding campus data

Skip this step for ordinary play and client work. The repository includes the baked packs and assets. These commands download or regenerate project files. Run only the relevant steps.

```sh
npm run fetch      # about 1 GB of raw data
npm run textures   # CC0 materials
npm run character  # animated student and clothing
npm run bake       # geometry, terrain, map and packed scene
npm run sounds     # recordings and the sound attribution table
```

The fetcher checks the LoD2 and terrain tiles against Bavarian SHA-256 metalinks. The first bake also fetches elevation tiles for the Alps and caches OpenStreetMap data in `data/cache/osm.json`. Use `npm run bake -- --refresh-osm` to refresh that cache. For an offline geometry experiment use `node tools/bake.mjs --no-osm` with the other inputs already present.

For hand-built structures, `npm run bake:models` works without the raw survey. Use `npm run decals` and `npm run bake:detail` for ground detail. After changing the MW structure, rebuild the included courtyard light volume with `blender -b --factory-startup --python-exit-code 1 -P tools/blender/court_light.py`. See the [Blender notes](BLENDER.md).

## Where to change things

| Area | Files |
| --- | --- |
| Terrain, buildings and streets | [Survey tools](../tools/survey/), [building models](../tools/models/), [site layouts](../tools/sites/), [baking](../tools/bake/) and [source notes](buildings/) |
| Scene and materials | [Scene entry](../src/main.js), [world](../src/world/), [lighting and materials](../src/look/), [streaming](../src/data/) |
| Movement, interaction and sound | [Player](../src/player/), [audio](../src/audio/), [map and controls](../src/ui/) and [debug tools](../src/debug.js) |
| Student activities | [Autumn experience](../src/autumn/), [passport](PASSPORT.md) and [lunch invitations](MENSA-MEETUP.md) |
| Multiplayer and hosting | [Client](../src/online/), [room server](../tools/live/), [web packaging](../tools/web/) and [checks](../tools/check/) |

Coordinates are metres relative to E 698000, N 5349000 (EPSG:25832) at 470 m elevation. Positive X points east, positive Z south and positive Y up.
