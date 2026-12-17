# Between lectures

[Watch the 24-second film](film/Garching-LinkedIn-44.mp4) · [English sound captions](film/Garching.en.srt) · [Post draft](film/LinkedIn.txt)

A student takes the long way to a programming exam at the Garching campus. The camera travels alongside a web swing past the MW facade, then moves down the aisle of the Rechnerhalle. The student corrects the free-seat calculation and passes ten tests. After a ride down the MI slide, three cyclists sprint to a chequered flag.

## What was filmed

| Seconds | Scene | Production |
| --- | --- | --- |
| 0–5 | MW | The game controller runs, attaches a web to the building and lets go. A tracking camera circles the backpack in slow motion. |
| 5–7 | MI | A free camera moves from the aisle to the laptop at station 1-6-1. |
| 7–11 | PGdP Connected | The practice panel runs the actual Java checker and simulated bookings. Camera zoom, pointer and typography are staged for the film. |
| 11–16.5 | Parabelrutsche | The character rides the west slide. The camera switches from pursuit to the inside of the tube, then follows the landing. |
| 16.5–22 | Boltzmannstraße | The player's bike follows the multiplayer race course. Two other riders are choreographed through the game's guest renderer. The paths are cleared of traffic and the flag is moved aside for the camera. |
| 22–24 | Closing title | An animated line traces the curve of the ride. |

The trailer uses the simulator's 3D world, character rigs and physics. It contains scripted camera moves and a staged race. For a real two-client run, see [Online](ONLINE.md). The film tools run separately from the shipped game. The score, web snap, keyboard, slide, bike bells and finish chime are synthesized in [soundtrack.py](../tools/film/soundtrack.py). There is no dialogue.

## Render from source

Start with the full campus pack, its assets and dependencies as described in the [README](../README.md). Use Python 3 with Playwright, NumPy and SciPy, Chromium with WebGL 2, FFmpeg with libx264 and ffprobe. Set CHROMIUM_PATH if the executable is outside /usr/bin/chromium. Start `npm run dev` in another terminal. From the repository root run the following commands.

```sh
output=$(mktemp -d)
python3 tools/film/record.py "$output/frames" <<'SHOTS'
swing 0-119
lab 0-47
slide 0-131
bike 0-131
SHOTS
python3 tools/film/cards.py "$output/frames"
python3 tools/film/soundtrack.py "$output/sound.wav"
python3 tools/film/finish.py "$output/frames" "$output/sound.wav" "$output/Garching.mp4"
```

The renderer defaults to ANGLE gl-egl. Set `ANGLE=swiftshader` on machines without EGL. Inspect a shot interactively by typing `slide 0,29,68,98,130 samples` into record.py. Each command starts a fresh shot. Use increasing frame numbers. The simulation advances in fixed steps, and incidental scenery and extras can vary between takes. Use an empty output directory for a new cut. The encoder checks frame count, stream durations, dimensions and decoding. Output is 1280 × 720, 24 fps, H.264 with 48 kHz stereo AAC and fast start. Append `--master` to the last command for the higher bitrate master.

Map and asset acknowledgements are in [CREDITS](../CREDITS.md). The end card carries the map attribution. This is an independent fan project.
