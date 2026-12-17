# Between lectures

[Watch the extended cut](film/Garching-LinkedIn-44-v2.mp4) · [English sound captions](film/Garching.en.srt) · [Music credit](film/MUSIC.txt) · [Post draft](film/LinkedIn.txt)

[![The web swing by the MW building](film/Garching-Cover-44-v2.jpg)](film/Garching-LinkedIn-44-v2.mp4)

The U6 arrives at Garching-Forschungszentrum. One student has a programming exam to get to and takes a shortcut through the air. In the Rechnerhalle a line of Java fixes the impossible number of free seats in MW 2001. There is still time to race down the slide and across campus.

## The 47.5-second cut

| Start in seconds | Scene | Camera and action |
| --- | --- | --- |
| 0 | U6 | The train pulls in. The camera moves through the opening doors. |
| 4.75 | MW | A third-person tracking shot follows the run, web attachment, release and landing. The student steers along the building. Nearby pedestrians are held out of the run-up. The recorder checks the flight, camera sightline and touchdown. |
| 10.71 | MI | Descend through the atrium beside the two slides. |
| 13.08 | Café | Move in on the counter. |
| 15.46 | Rechnerhalle entrance | Pass the noticeboards and abacus. |
| 16.63 | Rechnerhalle | Follow the aisle to the laptop at station 1-6-1. |
| 18.63 | PGdP Connected | The practice panel grades the solution. The pointer, typography and camera zoom are staged for the film. |
| 22.63 | MW 2001 | Submit the same solution to the game in the lecture hall. The free-seat counter changes from −27 to 0 for 921 simulated bookings. Cut to the audience. |
| 26.79 | Parabelrutsche | Follow the rider down the west slide, switch to the inside of the tube, then track the landing. |
| 32.29 | Boltzmannstraße | Three cyclists sprint to a chequered flag. |
| 37.79 | Campus | Pull back over the station in the evening light. |
| 42.75 | Closing title | The line traces the curve of the ride. Music and map credits stay visible to the end. |

The film uses the campus engine, student rig and movement physics. The bike follows the multiplayer course. Two other riders are choreographed using the guest renderer. Traffic is hidden and the finish flag is moved aside for the camera. See [Online](ONLINE.md) for a live two-client run. The camera and editing tools are separate from the shipped game.

## Sound

[“Funkorama”](https://incompetech.com/music/royalty-free/mp3-royaltyfree/Funkorama.mp3) by Kevin MacLeod (incompetech.com), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The edit mixes the opening excerpt with game sounds, adjusts levels and fades out at the break. See the [artist’s licence page](https://incompetech.com/music/royalty-free/licenses/) and [credit for sharing](film/MUSIC.txt).

The mix combines recordings of the Munich U-Bahn, a cafeteria, cutlery, a bicycle bell and birds with timed effects for the web, footsteps, keyboard, slide and bikes. There is no dialogue. The [credits](../CREDITS.md) list the sound sources, maps and other assets.

## Render from source

Start with the full campus pack, assets and dependencies described in the [README](../README.md). Use Python 3 with Playwright, NumPy and SciPy, Chromium with WebGL 2, FFmpeg with libx264 and ffprobe. Set `CHROMIUM_PATH` if Chromium is outside `/usr/bin/chromium`. Start `npm run dev` on port 5391 in another terminal. Run these commands from the repository root.

```sh
output=$(mktemp -d)
curl -fL https://incompetech.com/music/royalty-free/mp3-royaltyfree/Funkorama.mp3 -o "$output/Funkorama.mp3"
python3 -B tools/film/record.py "$output/frames" <<'SHOTS'
metro 0-113
swing 0-142
hall 0-56
coffee 0-56
door 0-27
lab 0-47
slide 0-131
bike 0-131
SHOTS
python3 -B tools/film/record.py "$output/frames" --evening <<'SHOTS'
auditorium 0-99
sky 0-118
SHOTS
python3 -B tools/film/cards.py "$output/frames"
python3 -B tools/film/soundtrack.py "$output/Funkorama.mp3" "$output/sound.wav"
python3 -B tools/film/finish.py "$output/frames" "$output/sound.wav" "$output/Garching.mp4"
```

The [cover](film/Garching-Cover-44-v2.jpg) is the original frame `swing/0056.jpg` from the 3D capture.

The renderer defaults to ANGLE gl-egl. Set `ANGLE=swiftshader` on machines without EGL. The evening session starts with a fresh practice state so the counter can change on camera. To inspect a shot interactively, type `swing 0,28,58,98,142 samples` into record.py. Use increasing frame numbers. The game advances in fixed steps. Incidental scenery and extras can vary between takes.

[cut.py](../tools/film/cut.py) lists the exact frame counts. The mixer verifies the source recording by SHA-256. The encoder checks all frames, both stream durations, dimensions and decoding. Output is 1280 × 720, 24 fps, H.264 with 48 kHz stereo AAC and fast start. Append `--master` to the last command for the higher bitrate master.

This is an independent fan project.
