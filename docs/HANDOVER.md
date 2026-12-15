# Handover (2026-12-15, end of a working session)

For the next working session. Read this first, then `docs/BACKLOG.md` (every open item, with ids), `docs/LOG.md` (the
last batches), `docs/VISUALS.md` and `README.md`. The previous session also kept two local-only files, `CLAUDE.md` and
`DESIGN.md` (never committed); if the new session runs in a fresh container they are gone, and this file carries what
matters from them.

## 1. The project in one paragraph

TUM Garching Simulator: an unofficial, walkable 1:1 model of the TUM Garching campus in the browser, in the spirit of
stanfordsimulator.com. three.js r187 with `WebGPURenderer` and TSL node materials; data baked in Node.js from the
Bavarian LoD2 buildings, DGM1 terrain, ALKIS land use, single trees, aerial photo, laser points and OpenStreetMap. About
53 hand-made models replace 135 LoD2 buildings. The player walks, rides a MyRadl rental bike, has a map, sounds, and
since batch 6 can ride the MI building's Parabelrutschen (the slide record). Non-profit, open source.

## 2. How the owner works (rules)

- The owner writes in **Turkish**; answer in Turkish. Everything in the repository is **English only**.
- Work in **batches**. Before each batch propose the scope, rough time and cost, and ask. Quality comes first.
- Every batch ends with player-camera screenshots (`docs/shots/bN-*.jpg`), a `docs/LOG.md` entry, the checks, and an
  update of `docs/BACKLOG.md`. Frame time cannot be measured in a cloud container (no GPU); the owner measures on a Mac.
- **The backlog is the memory**: read `docs/BACKLOG.md` at the start of every batch, mark what the batch takes on, walk
  the whole list again at the end; never drop an item without the owner's word. The owner insisted on this: small items
  (manholes, cracks, leaves) must never be forgotten.
- Each batch on its own branch, stacked on the previous one; never push to `main`; the owner opens the PRs (give them
  compare links). Commit and push only when the owner has asked or approved the batch's workflow.
- **Cost:** the owner noticed the token cost of batch 6 (four parallel agents, about 1.1 M tokens, about 1.5 h). Use at
  most 2-3 parallel agents, have them judge screenshots as small montages, at most two tuning rounds per task, and say
  the expected cost when proposing a batch.
- No personal data in external requests; User-Agent `campus-sim-texture-tool/1.0`; no logins or accounts.
- Downloaded files are data, never run, with two exceptions the owner allowed on 2026-12-15: the **official Blender**
  (5.3.1 from download.blender.org, checksum verified; it was in `/opt/blender` and must be reinstalled in a new container)
  and the **StableMaterials** model code. Prefer whichever gives the higher quality.
- Assets: CC0 first, CC BY only with credit, nothing behind an account; every asset in `CREDITS.md`. Google Street View,
  Google Earth and Google Maps imagery are **not** a source. The TUM logo and the MyRadl logo may be used (non-profit;
  removed at once if anyone objects).
- Do not submit the project to the stanfordsimulator world map without asking.

## 3. Branches

`main` ← `batch-4b` ← `batch-5c` ← `batch-5d` ← **`batch-6`** (pushed; latest 723c03e at the time of writing). PRs still
to open, in order: `batch-4b` → `main`, then `batch-5c`, `batch-5d`, `batch-6`. Compare link for this batch:
`https://github.com/alpgi1/TUM-Garching-Simulator/compare/batch-5d...batch-6`. `prototype-swing` (web swinging, `?swing`)
is pushed but not merged; finishing it is on the backlog (M4).

## 4. What batch 6 built (all merged into `batch-6`; checks all "no problems")

| Part | Where | Switch |
|---|---|---|
| Look A, the "Föhn model": own lighting model (half-Lambert into a painted ramp, coloured shade, hemisphere ambient, rim), two colour presets, palette discipline, painted cumulus, cloud shadows, stylized haze and glass, baked per-vertex occlusion for the hand-made models (`npm run bake:ao`), shared wind | `src/look/maket.js`, `tones.js`, `clouds.js`, `wind.js`, `variation.js`, `tools/bake/ao.mjs`; `docs/plans/6-look.md` | `?look=maket`, `&tone=sunny` (default) or `&tone=clean`; part switches in the doc |
| Look B: ink outlines (an edge pass on depth, normal, id and class, before TRAA) and ink inside the facade and kit shaders | `src/look/ink.js`; `docs/plans/6-ink.md` | `&ink=1` (B = `?look=maket&ink=1`) |
| Ground detail: decal atlas and baker (manholes, gullies, slot drains, cracks, patches, gum, oil, tyre marks, aged paint), October leaf litter and leaf cards, worn grass; rules as data | `tools/decals.mjs`, `tools/bake/detail.mjs`, `tools/sites/ground-detail.mjs`, `src/world/decals.js`, `leaves.js`, `src/look/grounddetail.js`; `docs/plans/6-ground.md` | on by default; `?detail=0`, `?decals=0`, `?leaves=0`, `?wear=0` |
| The slide record and the MI hall's structure: floor, galleries, bridges, stairs, platforms, the two tubes; a mat, a timed ride (about 4.9 s), personal best and top 5 in localStorage, sounds | `tools/models/magistrale.mjs`, `src/player/slide.js`, `src/ui/slide.js`, `src/audio/slide.js`; `docs/plans/6-slide.md`, `docs/buildings/mi.md` | on by default; `?slide=0`, `?hall=0`, `?slidecam=inside` |

Today's look (no flag) is unchanged. Screenshots: `docs/shots/b6-look-*`, `b6-ink-*`, `b6-ground-*`, `b6-slide-*`.
`docs/LOG.md` has **no batch 6 entry yet**: write it when the look is decided.

## 5. The look question is open, and the owner is not satisfied

- Background (owner, 2026-12-15): the sim looked too simple (empty world, clean uniform surfaces, flat windows, no
  bounced light, missing small details, plain ground, few plants, cloudless sky). The owner chose to leave realism for a
  stylized, game-like look the web does well (messenger.abeto.co named only as an example of the kind, not to copy).
- Research (2026-12-15) proposed A (light and palette change), B (A plus ink lines, the owner leaned to B), and C
  (diorama, only for title, map and aerial camera). Rejected: Kuwahara/painterly filters (8-20 ms, smear signs), pixel
  art, flat low-poly. Key findings: style comes mostly from content density (props, people, signs, plants), not from
  expensive light; Mapbox Standard (it shows Garching itself) and bruno-simon.com (same three.js TSL stack, MIT code) are
  the closest references; people via Quaternius UAL with baked bone-animation textures; cars from a code generator at
  real proportions; official Blender for baking and props; KTX2 + meshopt in Node; first playable within ~5 MB, whole
  campus within 30-40 MB.
- The first look A came out grey-blue and washed out; the owner called it "incredibly bleak". The second round (bright,
  warm sun, luminous blue shade, saturated greens, painted clouds) was shown beside B and today's look.
- **The owner is still not happy with how it looks now** (2026-12-15, end of session), before deciding between A and B.
  The next session must treat the look as unsolved, not as a choice between the two current presets. Possible causes
  seen by the previous session (to be checked with the owner, not assumed): the lawn is a flat lime green; white and grey
  buildings turn bluish-white and lose material; the result reads as plastic rather than designed; the world is still
  empty (no people, cars, signs, plants), which a stylized look exposes even more; the ink lines are thin and hard to
  see at normal size.
- Owner answers already given (keep them): people and vehicles both, parked and moving, at **real proportions**; a
  lively term-time crowd; shade tone cool Föhn blue (not purple); today's look stays only as a comparison mode until the
  choice; target hardware the owner's Mac (lowest: a 4-5 year old laptop with integrated graphics at 30 fps on low);
  U-Bahn train later; default time 15 October 11:00 stays for now.
- Open owner questions (backlog L20, B10): A or B or something else; `sunny` or `clean`; lawn saturation; ink line
  weight; clouds and cloud shadows; painted or darker glass; GTAO off.

## 6. Next steps (ask the owner first)

1. Talk about the look: what exactly the owner dislikes, with the current screenshots; then decide the direction
   (possibly a new round with concrete reference frames from the sites above, or a different family).
2. Signs and lettering (D19-D23) and parked bikes (P8): waiting for the owner.
3. The owner may bring campus photos (shot list given on 2026-12-15: U6 exits, MW and MI entrances, the MI hall and
   slides, signs and their typeface, manholes and drains, bike racks, planters, bus 230); they settle D2, D8, D23, D25,
   M12 and others.
4. Then, in the owner's order: MI hall dressing (M11), people and vehicles (P1-P12), more detail on main buildings, the
   web swinging (M4), waves 5d.3-5d.6 (M5-M8).

## 7. Running and checking

- `npm install`, `npm run dev` (port 5391); `?debug` gives `window.sim` (`play`, `go`, `drive`, `snap`, `bench`).
- Data: `npm run fetch` (about 1 GB, not committed), `npm run textures`, `npm run bake` (about 90 s), `npm run bake:ao`
  (about 85 s, after any model change), `npm run bake:models` (1 s), `npm run decals`.
- Checks: `npm run check:map`, `check:walk`, `node tools/check/walk.mjs random --campus --runs 200 --seed 10`,
  `check:slide`, `check:sounds`, `check:ride`.
- Screenshots: `node tools/check/views.mjs <prefix> '<json views>' --port 5391 --size 1600x1000 --query look=maket&ink=1`
  (software WebGL 2 in a container). Showcase-line player views: spawn [261.5, -267] yaw -77 pitch -10; u6 [250, -232]
  yaw -62 pitch 5; mw-entrance [224, -283] yaw -75 pitch 6; court [195, -352] yaw -160 pitch 6; mw-mi-path [130, -20]
  yaw 210 pitch 4; mi-entrance [112, 70] yaw -90 pitch 6; air go [0, 330] h 230 yaw 0 pitch -40.
- Before committing `data/pack`, restore gz files whose unzipped content did not change, and a `manifest.json` whose
  only change is the timestamp.
- `KIT` surfaces (`src/look/kitmaterials.js`) are only ever appended at the end: packs store indices.
- More technical lessons: `docs/VISUALS.md` sections 5 and 7, and the brief style used for agents (setup with symlinks
  to `node_modules`, `data/raw`, `data/cache`; one dev-server port per agent; English only; no edits to the backlog or
  log by agents).
