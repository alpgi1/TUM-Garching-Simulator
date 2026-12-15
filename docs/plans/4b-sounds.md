# Batch 4b.3: the sounds as built

How the sounds of batch 4b.3 were chosen, made and wired, where they differ from `docs/plans/4b.md` section 5, and what
is still unsure. **Nobody has listened to any of the sounds yet**: every judgment here comes from loudness measurements,
spectrograms and an automatic speech check, so the owner hears them on the `?sounds` page before they go to `main`
(section 8 lists what to hear first).

## 1. In short

- 68 recordings from 19 sources, 1.94 MB of MP3 (`assets/sounds/`, `assets/sounds.json`), all CC0, public domain or
  CC BY 3.0 with credit. Made by `npm run sounds` (`tools/sounds.mjs`) from downloads cached in `data/raw/sounds/`.
- Made in code (`src/audio/procedural.js`): the wind, rustling leaves, the bike's tyres, freewheel, chain, air in the
  ears, brake squeal, kerb thump, mudguard rattle, and the short reverb's impulse response.
- `src/audio/`: an engine (Web Audio), a pure director that turns the state of the world into sound commands, the bike's
  sound logic (driven by a state object; not wired to the bike yet), the settings, the debug handles and the audition page.
- Checks: `npm run check:sounds` (assets, the director on the real CollisionWorld with the browser's own Body and Avatar,
  the engine on a fake AudioContext) and `tools/check/listen.mjs` (a scripted 30 s walk rendered to a WAV).

## 2. Sources

Every source, with its licence as read on the file's own page (archive.org details and `licenseurl` metadata, the Commons
file page and its wikitext, the OpenGameArt node page, the licence file in a Kenney zip). Requests used the tool's generic
User-Agent, no account and no login. Nothing came from Freesound; the two CC BY footstep sets on OpenGameArt are derived
from Freesound recordings by their authors, which `CREDITS.md` links for the attribution only.

| Sounds | Recording or pack | Author | Licence | Page |
|---|---|---|---|---|
| `step.hard.*` (9) | Footsteps on different surfaces, `boots` | congusbongus, from swuing | CC BY 3.0 | https://opengameart.org/content/footsteps-on-different-surfaces |
| `step.grass.*` (9) | the same, `grass` | congusbongus, from swuing | CC BY 3.0 | same |
| `step.metal.*` (4) | the same, `metal` (files 1, 3, 5, 7) | congusbongus, from Eelke | CC BY 3.0 | same |
| `step.gravel.*` (10) | the same, `gravel` | congusbongus, from Ali_6868 | CC0 1.0 | same |
| `step.soft.*` (3), `thud.*` (3), `bike.clank` | Impact Sounds (`footstep_carpet_000/001/003`, `impactSoft_heavy_*`, `impactMetal_medium_000`) | Kenney | CC0 1.0 | https://kenney.nl/assets/impact-sounds |
| `bike.kickstand` | RPG Audio (`metalLatch`) | Kenney | CC0 1.0 | https://kenney.nl/assets/rpg-audio |
| `ui.*` (5) | Interface Sounds (`maximize_003`, `minimize_003`, `select_003`, `toggle_001`, `confirmation_001`) | Kenney | CC0 1.0 | https://kenney.nl/assets/interface-sounds |
| `bike.bell` | Bicycle-bell-1.wav (recorded by Marcus Speckin) | Soundscape Leuphana | CC0 1.0 | https://commons.wikimedia.org/wiki/File:Bicycle-bell-1.wav |
| `amb.birds` | AMB Outside 1 | Kresiek | CC0 1.0 | https://opengameart.org/content/amb-outside-1 |
| `bird.blackbird.*` (4), `bird.tit.0` | Turdus_merula_2.ogg, Parus_major.ogg | Oona Räisänen (Mysid) | public domain (PD-self) | https://commons.wikimedia.org/wiki/File:Turdus_merula_2.ogg |
| `amb.traffic` | High traffic road sounds, 10-42.5 s | IgnasD | CC0 1.0 | https://opengameart.org/content/high-traffic-road-sounds |
| `amb.water` | Park ambiences, `park_ambience_river.wav`, 120-152.5 s (fetched with a Range request) | Thimras | CC0 1.0 | https://opengameart.org/content/park-ambiences |
| `ubahn.arrive`, `ubahn.depart`, `ubahn.platform` | "u-bahn münchen", St.-Quirin-Platz to the Kolumbusplatz platform: arrival 659.5-689.6 s, departure with the door warning tone 689.4-740 s, platform 600-642 s | ulrich.lampen, radio aporee ::: maps | Public Domain Mark 1.0 | https://archive.org/details/aporee_60844_69935 |
| `ubahn.escalator` | "essen, rüttenscheider str, subway station" (escalators), 20-42.5 s | Frank Schulte, radio aporee ::: maps | Public Domain Mark 1.0 | https://archive.org/details/aporee_22761_26418 |
| `mensa.bed.0` | "Mensa HfG Schwäbisch Gmünd" (lunchtime), 3-60 s | claudia.gruber (HfG Schwäbisch Gmünd), radio aporee ::: maps | Public Domain Mark 1.0 | https://archive.org/details/aporee_22990_26703 |
| `mensa.bed.1` | "Dining hall at 7pm", Muhlenberg College, 2-38 s | Jared Loeb, radio aporee ::: maps | Public Domain Mark 1.0 | https://archive.org/details/aporee_26352_30441 |
| `mensa.cutlery.*` (4) | cutlery sounds (`cup_on_table_01`, `drop_cutlery_01`, `fork_on_dish_01`, `pick_cutlery_01`) | TinyWorlds | CC0 1.0 | https://opengameart.org/content/cutlery-sounds |
| `mensa.dish.*` (4) | 100 CC0 SFX (`dishes_01-04`) | rubberduck | CC0 1.0 | https://opengameart.org/content/100-cc0-sfx |

Notes on the licences:

- radio aporee ::: maps asks each recordist to choose a licence or the public domain when they post; the Public Domain
  Mark on these items is the recordist's own declaration. It needs no credit; `CREDITS.md` credits them as a courtesy, as
  it does Mysid's public-domain birds.
- The archive.org creator field of the HfG Mensa item is an e-mail address; it is credited by its name part and the school.
- Excluded on licence: Diana Tudor's blackbird on Commons (CC BY 4.0, but taken from xeno-canto, whose licence could not be
  confirmed), the London Underground recordings of 4b.md 5.5 (CC BY 4.0; the public-domain Munich recording replaces them),
  every CC BY-SA, NC or GPL find (see 4b.md 5.5 and the excluded list there).

## 3. How the files are made (`tools/sounds.mjs`)

| Step | How |
|---|---|
| Fetch | cached in `data/raw/sounds/<source>/`; `SOUNDS_OFFLINE=1` makes a missing file an error. Kenney: the asset page with its cookies, then `https://kenney.nl/download-link/<id>` (JSON with the signed link) with `Referer` and `Cookie`, then the zip (checked for `PK`). Commons through `Special:FilePath`, at least 10 s apart, HTTP 429 retried after 30, 60 and 120 s. Long WAVs: the first 64 KB for the chunks, then one `Range` request for exactly the frames a recipe needs (206 required) |
| Decode | WAV in JS, Ogg Vorbis with `@wasm-audio-decoders/ogg-vorbis`, MP3 with `mpg123-decoder` (both MIT). Not `audio-decode` as planned: its current version pulls GPL-2.0 decoders |
| Edit | mono, crop, 4th-order Butterworth high- and low-pass, resample (Kaiser-windowed sinc), trim at 50 dB below the peak, fades (2 ms in, 15 ms out unless the recipe says) |
| Loops | equal-power crossfade of the last 2.5-3 s into the start; then written **periodic**: 0.12 s of the loop's own end before it and its own start after it, so any loop-length window of the decoded file is seamless whatever delay a decoder adds |
| Loudness | ITU-R BS.1770-4 in JS (K-weighting for any rate, 400 ms blocks, gating at -70 and -10): the momentary maximum for one-shots, integrated over the loop for beds; true peak by 4x oversampling. Checked against ffmpeg's `ebur128` on three files: same to 0.1 LU |
| Limit | a look-ahead limiter to -1.5 dBTP; the tool stops if a sound needs more than 2.5 dB of it |
| Encode | `wasm-media-encoders` (LAME, MIT), mono CBR. Then decoded again, aligned, measured again; up to six passes until within 0.25 LU of the target and below -1 dBTP. The loop points in `sounds.json` are where the loop lies in this decode |
| Credits | the table in `CREDITS.md` between the `sounds:start` and `sounds:end` markers is written from the sources |

Rates: steps, the bike's parts and the UI at 44.1 kHz and 64 kbps; birds, water, cutlery and dishes at 32 kHz and 48 kbps;
traffic, the U-Bahn and the Mensa beds at 22.05 kHz and 40-48 kbps. These beds hold little above 10 kHz, and the engine
low-passes most of them further by distance.

The MP3 encoder's delay: LAME adds 1105 samples of silence at the start, and with no LAME tag in the files no browser
removes it. Loops do not care (periodic padding); one-shots are started 1105 samples in, or at their onset if that comes
earlier (`MP3_DELAY` in `engine.js`), so a step sounds when the foot lands and a train's fade-in is not cut.

## 4. The engine and the director

- **Graph** (`engine.js`): sources → buses `steps`, `bike`, `ui` (effects volume) and `ambience` (ambience volume, ducked
  to 35 % while the full map is open) → master → a compressor as limiter (-6 dB, ratio 12, knee 6). A convolver with the
  generated 0.6 s impulse is fed from the steps and bike buses; its send is 20 % under a roof or in a stair pit.
- **Listener**: at the player's head (1.6 m above the feet), facing where the camera faces; at the camera in free flight.
- **Panners**: equal power, for the direction only (rolloff 0): the director works out every distance gain itself, so the
  checks hear what a player hears. Steps, the bike and the UI are not positional; steps take a ±0.1 stereo pan by foot.
- **Voices**: at most 24. Beds always get a place (taking the quietest one-shot's when full); a one-shot past the limit
  replaces the quietest one-shot, or is dropped if it is the quietest itself.
- **Loading**: steps, thuds, the bike's and the UI's sounds at start (about 0.1 MB); the beds and phrases after the first
  click or key, which also resumes the AudioContext. The gesture is listened for from the start, so a click on the
  loading screen counts even before `sounds.json` has arrived; the context is then resumed as soon as it exists, and the
  listeners stay until it runs. A bed starts when its file arrives. The noise loops made in code are
  rendered one per idle moment after loading (6-37 ms each in Node), the short clicks and the impulse at once.
- **Director** (`director.js`), every frame; the surroundings are asked of `probe.js` every 0.25 s or after 3 m:

| What | How |
|---|---|
| Steps | the avatar's step event with the foot's position → the ground class under it (`covers.js`; something built above the terrain counts as hard) → a sample of that set, never the last one again; rate 0.96-1.04; gain 0.55 walking to 1.0 running, ±3 % |
| Landings | over 1.5 m/s: both feet 25 ms apart; over 2.5 m/s also a thud, louder with the speed |
| Wind | the grass's own gust (`grass.js` samples a noise texture; the CPU reads the same texture at the ear): gain 0.2 + 0.8·gust, cutoff 400-1,200 Hz, -3 dB between buildings to +3 dB over open ground, less under a roof |
| Leaves | a rustle loop by the tree density within 40 m and the gust |
| Birds | a bed by the hour (nothing from 21:30 to 4:30, a dawn chorus at 5-8 h, quieter at midday) and the trees; every 2-8 s a phrase (blackbird 70 %, great tit 30 %) from a crown 15-60 m away |
| Traffic | the loudest road by size and distance (the two main roads and the campus streets of `map.json`); low-passed with distance, a third at night. The A9 is 3.7 km away: left out |
| Water | the nearest water within 25 m; a stream (narrow water) fully, a pond's edge at 30 % |
| U-Bahn | Garching-Forschungszentrum is the U6's terminus: a train every 10 minutes from 5 to 23 h (every 20 at the margins, none 0:50-4:30), arriving 30 s into each slot and leaving at 300 s; one timetable for the three exits, which lead to the same platform. Heard only within 40 m of a stair pit; at the top faint and low-passed (about 900 Hz at the edge, 300 Hz at 30 m), down the stairs louder and brighter (6 kHz on the landing). A train already running when the player comes near is joined at its current point. The escalators run in all three pits |
| Mensa | busiest 11:30-13:30 on weekdays, the café level (15 %) from 8 to 10:45 and 14:30 to 16, nothing at weekends and at night; full in its arcade and passage, 60 % and low-passed in its courtyard, muffled outside and gone at 45 m; cutlery and dishes every 0.7-3 s near it |

Measured in Node over the scripted walk at 60 frames per second: the director with its probe 4-13 µs per frame on
average (at most 0.2-2 ms on a frame that asks the probe, the first runs included), the engine on a fake AudioContext
about 12 µs. In the headless browser (`sim.voices().cost`, frames stepped by `sim.drive`): 0.022-0.040 ms per frame on
average, 0.4-1.6 ms at most, in four places (`docs/LOG.md`).

## 5. The bike (`bike.js`)

The interface for the bike (batch 4b.2) is in the header of `src/audio/bike.js`: once per frame
`app.audio.bike.update({ riding, speed, pedalling, crank, cover, braking, airborne })`, and `bump(v)`, `crash()`,
`bell()`, `kickstand()` when they happen. The logic makes: tyre noise by cover (band-passed pink noise; a tick per slab
joint on paving, a stone-rate tremolo on setts, gravel grains from the gravel steps, a swish on grass), freewheel clicks
while coasting at `v / (2π·0.35 m) × 18` per second scheduled 0.12 s ahead to the sample, a chain tick every half crank
turn, wind in the ears ∝ v², a squeal when braking hard from over 3 m/s on a hard surface, a thump and a mudguard
rattle on bumps, the bell at most every 0.4 s, the kickstand, and a clank with a thump for a crash. `fakeRide` scripts
a 30 s ride for the checks, `sim.fakeRide()` and the `?sounds` page.

## 6. Where this differs from 4b.md section 5

| Plan | Built | Why |
|---|---|---|
| `audio-decode` | the MIT Vorbis and MPEG decoders it wraps | its current version pulls GPL-2.0 decoders (AAC, AC-3, DTS) |
| 64 kbps one-shots, 96 kbps beds, 44.1 kHz | 40-64 kbps, 22.05-44.1 kHz (section 3) | 1.94 MB instead of about 3 MB; the beds hold little high content and are low-passed by distance anyway |
| targets steps -20, one-shots -18, UI -24, beds -23 LUFS | steps -24/-25 (soft -30), bell -18, thuds -22, clank -20, kickstand -24, UI -26/-28, beds -23 (escalator -26, second Mensa bed -27), phrases -20 | the short steps peak near 0 dBFS at about -24 LUFS; getting to -20 would need 4-13 dB of limiting. The engine's gains set the mix; the UI is meant to be quiet |
| a field recording as wind texture | wind made in code only | the CC0 park recordings are 40-50 dB down and mostly hiss at the gain they need |
| leaves for `wood` | `wood` plays the grass set | the CC0 leaf steps (kdd) are too quiet and noisy |
| `path` = fine gravel (4b.md 2.1) | `path` = hard steps, smooth tyres | the ground bake gives `path` to asphalt footways (`surfaceOf` in `tools/bake/ground.mjs`); gravel ways are `gravel` |
| London Underground arrival and departure (CC BY 4.0) | the Munich Kolumbusplatz platform (public domain) | the right city, rolling stock and door warning tone, and no credit needed |
| Mensa: none | two public-domain canteen beds and CC0 cutlery and dishes | found in the research (no intelligible speech by an automatic check) |
| the listener follows the camera | at the player's head, facing as the camera | sources near the player (a stair pit, the Mensa) should be heard from where the player stands, not 3.7 m behind |
| panners with distance models | panners for direction, gains from the director | testable in Node; one place for all distance laws |
| a dawn chorus "less in winter (later)" | no season yet | the app's date does not drive anything else yet either |
| sounds approved by ear before they are committed | committed, waiting for the owner's ear | the owner was away; the LOG entry says so prominently |

## 7. Unsure

- How anything sounds: nothing has been heard (section 8).
- `amb.water` needed +19.7 dB: hiss may show. `ubahn.platform` sits 22 dB under the arrival (as recorded) and is lifted up
  to 9 dB on the landing; it may be too faint or too hissy.
- `mensa.bed.0` has the highest speech-modulation index of the canteen beds (0.45, close to single talkers); no words were
  found by the speech check, but an ear should confirm. Whether a canteen in Schwäbisch Gmünd and a US dining hall pass for
  the Garching Mensa.
- The U-Bahn timetable (arrival at 30 s, departure at 300 s of each 10-minute slot) is a stand-in; the real turnaround at
  the terminus was not checked against MVG data. No recording of Garching-Forschungszentrum itself exists in the searched
  sources; Kolumbusplatz is on the U1/U2/U7, not the U6.
- The procedural wind and bike sounds are first drafts by numbers; they will need tuning by ear.
- Footsteps on built floors use the hard set everywhere (bridges, model floors, steps); a wood or metal set per model
  floor would need the models to say what they are made of.
- Loudness of the whole mix: the scripted walk renders at about -29 to -32 LUFS with the default volumes (master 80 %,
  ambience 70 %), which leaves room for the bike but may be quiet on laptop speakers.

## 8. What to hear first on `?sounds`

1. The U-Bahn scenes, then `ubahn.arrive`, `ubahn.depart`, `ubahn.platform` (hiss, the door tone, whether it sounds like
   a station heard up a stair pit).
2. The Mensa scenes, `mensa.bed.0` (speech?) and `mensa.bed.1`.
3. `amb.water` (hiss after +19.7 dB), `amb.birds` and the bird phrases.
4. The walk and run scenes: `step.hard` (the most common step on campus), `step.grass`, `step.gravel`.
5. `bike.bell`, and the bike ride scene, the wind and the tyres, which are made in code.

## 9. Not done, for later

- Wiring the bike (4b.2 calls the interface in section 5) and tyre tracks' sounds.
- Indoor halls (the MI Magistrale; the research found a public-domain "hall at noon"), the dish-return conveyor, doors.
- Seasons, rain, a night soundscape beyond the absent birds.
- The owner's own recordings on campus (the U6 at Garching-Forschungszentrum from the platform and from the top of exit A,
  the Mensa foyer, a bike over the real setts) would beat every stand-in here.
