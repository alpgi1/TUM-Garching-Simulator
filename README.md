# TUM Garching Simulator

An unofficial, walkable 3D model of the TUM Garching research campus that runs in the browser. Buildings come from
the Bavarian open LoD2 city model, terrain from the 1 m DGM1, trees from the Bavarian single-tree data, and names,
paths and lawns from OpenStreetMap.

This is a fan project. It is not made or endorsed by the Technical University of Munich.

![U6 exit A, looking towards MW](docs/shots/b1-01-spawn-u6-exit-a.jpg)

## Run it

You need Node.js 22.5 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:5391. Click to look around, WASD to walk, Shift to run, F to fly (Space and C to go up
and down). Add `?debug` to the URL for a frame counter.

The baked data in `data/pack/` is committed, so you do not need to download anything to run the app.

## Rebuild the data

```bash
npm run fetch   # about 250 MB of open data into data/raw/ (not committed)
npm run bake    # data/raw/ -> data/pack/, about 7 seconds
```

`fetch` checks the LoD2 and terrain tiles against the SHA-256 values in the official Bavarian metalinks. `bake`
asks Overpass for OpenStreetMap data once and caches it in `data/cache/osm.json`; `npm run bake -- --refresh-osm`
asks again, and `node tools/bake.mjs --no-osm` makes a quick bake without it.

## How it is put together

| Path | What it does |
|---|---|
| `tools/fetch.mjs` | Downloads the raw data |
| `tools/bake.mjs`, `tools/bake/` | LoD2 parsing and triangulation, terrain grid, ground cover raster, trees, names, binary packs |
| `data/places.json` | Hand-curated places (faculties, research centres, landmarks) with sources |
| `src/main.js` | Loads the packs and builds the scene |
| `src/world/` | Terrain, building chunks, trees |
| `src/look/` | Palette, materials (procedural facades and ground), sky, sun position |
| `src/player/` | Controls (a placeholder for now) |
| `src/debug.js` | `window.sim`: `go`, `look`, `where`, `snap`, `step`, `bench`, `fps` |
| `docs/LOG.md` | Progress, screenshots and measured frame times |

World coordinates are metres around E 698000, N 5349000 (EPSG:25832) and 470 m height: +x is east, +z is south,
y is up.

## Contributing

Issues and pull requests are welcome. Please keep everything in English, keep the frame budget in mind (about 10 ms
per frame on a laptop), and list any third-party asset with its source and licence in `CREDITS.md`. Only CC0 or
CC BY assets that can be downloaded without an account.

## Licence

Code: MIT (see `LICENSE`). Data: see `CREDITS.md` (Bayerische Vermessungsverwaltung, CC BY 4.0; OpenStreetMap
contributors, ODbL).
