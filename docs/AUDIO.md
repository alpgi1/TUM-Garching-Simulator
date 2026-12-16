# Outdoor sound

Open **M** and adjust **Wind** at the bottom of the map. This controls the field and the air in
the trees. Leave it at 60% for the default mix or turn it down to zero. The ambience slider, map
ducking and mute still affect the whole environment. Moving air around the bike and in the tube
belongs to the ride effects. The wind setting persists in the local settings record. Earlier
settings files inherit the default without resetting the existing sliders.

## Source and signal path

Thimras recorded [Park ambiences](https://opengameart.org/content/park-ambiences) in Adelaide,
Australia. The wind is an illustrative CC0 field recording. The locations and times below refer to
the source file `park_ambience_wind.wav`, not a microphone on the TUM campus.

| Bed | Source interval | Crossfade | Loop | Band before mixing |
| --- | --- | --- | --- | --- |
| Open field | 55–95 s | 3 s | 37 s | 165–3200 Hz |
| Canopy texture | 146–165 s | 2 s | 17 s | 630–4800 Hz |

The two excerpts are stereo. The bake matches gain on the mono fold-down to keep the existing
mix reference. It checks true peaks per channel, adds periodic guards around the loop and
measures the decoder offset. Audio is fetched after the first gesture. The additional MP3s total
about 655 kB. A single source feeds each layer, with independent playback offsets.

The director reads the grass field in world coordinates. Attack and release time constants of
0.65 s and 1.65 s keep small ripples from making the level flutter. Open ground carries farther.
Canopy sound rises in gusts near trees. A separate 45 m overhead check catches the high roofs of
MI and MW without changing the existing reverb and Mensa checks. Crossing a threshold fades the
outdoor layers. The underground platform uses its own soundscape.

## Reproduction and listening

- Rebuild only these beds with `node tools/sounds.mjs amb.breeze amb.canopy`.
- Check assets, routing, gust response, shelter and the scripted walk with `npm run check:sounds`.
- Run `node tools/serve.mjs 5391` and visit `http://localhost:5391/?sounds`. Try the calm, gust,
  leaves, Mensa courtyard and train previews. Raw recording rows use a different gain from the scenes.
- With that server running, render the 30 s walk using
  `CHROMIUM_PATH=/usr/bin/chromium node tools/check/listen.mjs --port 5391 --scene walk`.
  Allow for random starts within the beds.

### Matched listening fixture

Batch 36 and 37 used the same seeded walk and a fixed 32% loop start in Chromium at 48 kHz.
The director emitted identical commands for every other sound on all 900 frames. Both mixes
contained 51 one-shots. No clipped samples or click candidates were detected. With the wind
fader at zero, the largest difference from a render omitting both beds was one 16-bit PCM step.

| Interval | Wind layers alone, previous | Wind layers alone, new |
| --- | ---: | ---: |
| 0–9 s, paving to lawn | −31.3 LUFS | −48.8 LUFS |
| 9–17 s, Mensa courtyard | −34.2 LUFS | −49.8 LUFS |
| 17–23 s, U6 stairs | −35.7 LUFS | −56.7 LUFS |
| 23–30 s, covered landing | −33.3 LUFS | silent |

The 17.5 LU reduction is specific to the first section and the isolated outdoor layers.
The listening decision on speakers or headphones is still open.
