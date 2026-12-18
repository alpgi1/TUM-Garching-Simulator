# Alternative Transportation

An independent reveal cut of Garching Campus Simulator. This is an offline camera unit. The application, its other films and its public web build have no runtime dependency on this folder.

The current editorial grid runs for 1,622 frames (67.58 seconds). It uses native 24 fps footage throughout, including the real-time 120 Hz game controller sampled at shutter time. The camera negatives and the master are 1920 × 1080. The review is 1280 × 720. Both have English open captions, a separate English SRT, stereo 48 kHz AAC, H.264, BT.709 and MP4 fast start.

## First shoot

Start in the repository root with the simulator assets installed. Use Python 3.12, system Chromium with WebGL 2, Open Sans in `/usr/share/fonts/truetype/open-sans`, curl, FFprobe and FFmpeg with libass and libx264. The game boots on port 5391. The render browser pauses the real-time loop, waits for the simulator and advances the clock explicitly. The camera does not depend on the deployed multiplayer service.

```sh
npm ci
npm run dev
```

In a second terminal, from the repository root, select two separate working directories outside the public game build. Use an existing On Time frame library for WORK if available. Skip fetch and the library capture when its fonts, instruments, foley and listed camera takes are already present.

```sh
export WORK="$HOME/garching/ontime"
export CUT="$HOME/garching/transport"
python -m venv "$HOME/garching/env"
. "$HOME/garching/env/bin/activate"
python -m pip install -r trailer/requirements.txt
python tools/ontime/fetch.py "$WORK"
python tools/ontime/record.py "$WORK/frames" < trailer/library.txt
python trailer/record.py "$CUT/frames" < trailer/takes.txt
python trailer/exam.py
```

The station tiles are temporarily redressed as Studentenstadt, on the northbound route through Fröttmaning. The departure board is an animated insert over the platform negative. The upward glance and floating shoes are poses just for this film. Exterior flight uses the web and release controllers. MI photography hides the room's seated extras, turns off the other displays and lights one test computer. The original PGdP panel runs both submissions. The hall uses the game's connected counter. The empty wide shot is locked to a single camera frame for the entire cough.

## Render again

When the negatives are already in place, run the following commands. The first builds the sound mix, prints the picture, encodes a complete review and checks the decoded output. Watch the review and inspect the roll in the matching subdirectory of CUT before making the HD proof.

```sh
bash trailer/render.sh review
bash trailer/render.sh proof
```

MP4 and SRT outputs are named `Garching-Alternative-Transport-Preview` and `Garching-Alternative-Transport-Proof` in CUT. The working copy in this cloud uses `WORK=/workspace/ontime` and `CUT=/workspace/trailer4`. With the existing Python libraries on this machine the exact commands are

```sh
export PYTHONPATH=/workspace/ontime/lib
bash trailer/render.sh review
bash trailer/render.sh proof
```

For a sound-only revision with unchanged shot and type timing, run `python trailer/sound.py`, then `python trailer/export.py --preview "$CUT/review.mp4"` and `python trailer/qc.py "$CUT/review.mp4"`. Reprint any altered artwork with `python trailer/picture.py --replace letters date strike`, for example. The URL is redrawn on every full export.

## Dialogue and release

Use the dry recordings in [recordings.txt](recordings.txt). Keep third-party audio out of Git. The default sound root is `trailer/assets`, which is ignored. For private sessions set `AUDIO_DIR` to a local folder outside the development server root. The subtitle track translates the platform announcements. The preview leaves a silent space for each missing voice and identifies it by filename and time in `$CUT/cue-sheet.json`. There is no synthetic speech fallback.

| Location under the sound root | Content |
| --- | --- |
| `voiceover/narrator_01.mp3` through `narrator_14.mp3` | English narrator |
| `announcements/announcement_01.mp3` through `announcement_05.mp3` | German PA |
| `final_line.wav` | Casual ending |
| `sfx/cough.wav`, `sfx/marker.wav` | Single dry effects supplied by the editor or prepared from the CC0 recordings below |

WAV, MP3, FLAC, M4A and Ogg are accepted per stem. Use one extension per take. `python trailer/sound.py --list` measures the decoded durations. The sound mixer trims exterior quiet and keeps the native speech rate. It rejects overfull slots. Edit the shot lengths and VO markers in [timeline.py](timeline.py) before a long read is mixed. A longer camera take requires the additional source frames. Keep the English third take complete in the file and manually place the cancellation chime inside the vowel of “time”. Align the four LETTERS offsets to the four German syllables in the twelfth take. Adjust SPLIT for the translations, especially the mat landing. The board, Submit, reverb returns, subtitle interruptions, insert titles and score cues share picture markers.

The score in [orchestra.py](orchestra.py) uses original note events and the existing instrument library. LEVELS sets gain for the seven floating point stems under `$CUT/mix`. MUSIC_OFFSET shifts the score in seconds. [sound.py](sound.py) places spot effects relative to the named shots, protects the deliberate silences, adds the PA and hall returns, applies a continuous dialogue envelope and measures the master. The television-style title renders and board animation are in [art.py](art.py). Camera curves and visual geometry overrides are in [director.js](director.js).

Leave `GAME_URL` unset for the literal [GAME URL] card. For release, set this one variable to the verified public HTTPS address, ensure access is open to the intended audience, and complete the speech review. Then run

```sh
bash trailer/render.sh review
bash trailer/render.sh release
```

For the public launch card, set `export LAUNCH_CONTROLS=1` before both commands. The closing shot then shows the X and O controls beneath the address. Omit the variable for the original card.

The release command rejects a missing URL, incomplete stems and a stale sound mix. The credentials for a closed beta do not belong in the address. Nothing publishes automatically. The launch line is scripted copy pending confirmation that the game is publicly playable.

## Verification and credits

[qc.py](qc.py) decodes the complete movie, tests frame timestamps, silent regions, the locked hall view, duration, MP4 layout and final AAC loudness. It also generates sequential contact sheets with edit boundaries and a report of large within-shot changes. Review the full edit with and without audio. Check the spoken German, the mid-word cut, the seat counter and the end link by ear and eye before release.

- Map data and modifications are credited on the title and in the file metadata. See [CREDITS](../CREDITS.md) and [On Time](../docs/ON-TIME.md) for the campus assets, fonts, public-domain Munich platform recordings by ulrich.lampen, and the CC0 Unicae keyboard recordings.
- Original orchestration with the [VS Chamber Orchestra Community Edition](https://github.com/sgossner/VSCO-2-CE) by Sam Gossner and Simon Dalzell, edited by Elan Hickler, CC0. Anton and Open Sans are distributed under the SIL Open Font License.
- [Distant cough](https://freesound.org/people/TheWah/sounds/98676/) by TheWah, [CC0](https://creativecommons.org/publicdomain/zero/1.0/). One isolated cough with hall reverb.
- [Underlining Stroke on Paper](https://freesound.org/people/zembacraftworks/sounds/428338/) by zembacraftworks, CC0. One stroke, slowed to match the crossing line. [foley.py](foley.py) pins the source hashes and trim boundaries.

## Review tools

Run `python trailer/test_edit.py` to check the schedule, cue coverage, channel isolation, interrupted speech window and release guard. The tests use in-memory calibration signals only.

After the review encode, these optional commands create a portable Turkish timecode player and a poster. The player embeds the local review MP4 in one HTML file. Its chapter and dialogue buttons seek to the relevant shot. It contains no remote player scripts or analytics.

```sh
python trailer/review.py "$CUT/Garching-Alternative-Transport-Preview.mp4" "$CUT/Garching-Review.html"
python trailer/cover.py "$CUT/Garching-Transport-Cover.jpg"
```
