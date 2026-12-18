# On Time

[Watch the 45-second proof](film/on-time/Garching-On-Time-Proof.mp4) · [English captions](film/on-time/On-Time.en.srt) · [Cover still](film/on-time/Platform.jpg) · [Earlier film](FILM.md)

[![Waiting on the U6 platform](film/on-time/Platform.jpg)](film/on-time/Garching-On-Time-Proof.mp4)

The premise is simple. A computer science student needs to make it to Garching on time.

**Release status**
This cut contains an explicit `[GAME URL]` placeholder. The last line is scripted dialogue. No public game deployment was verified during production. Confirm the game is live before using that line publicly. The video has embedded English dialogue captions. The SRT is an alternative accessibility track and includes the words on the full-screen cards.

## Edit

The master runs at 24 fps with 48 kHz stereo. The 1,080 frames are 1920 × 1080. The earlier edit and its soundtrack remain separate. [The edit list](../tools/ontime/edit.py) holds frame counts, impact and silence cues, narration durations, subtitle ranges and mix settings.

| Time in seconds | Picture | Sound |
| --- | --- | --- |
| 0–3 | Black, then IN 2026 | Underground rumble and a clock |
| 3–8 | Low dolly behind the student, U6 sign, profile, THE IMPOSSIBLE. | First brass hit and the train approaching |
| 8–13 | Headlamps, arrival, sliding doors, ON TIME. | Brake squeal, sudden hush, bass impact |
| 13–16 | This is a work of fiction. | 72 frames of digital silence |
| 16–23 | Campus, bike sprint, MI atrium, web swing and west slide | A 120 bpm string figure with horn calls |
| 23–28.17 | Rechnerhalle, laptop, FreeSeats.java and 10/10 | A heartbeat, bowed metal, recorded typing |
| 28.17–34.42 | MW 2001, −27 becomes 0, reverse angle to the nearly empty hall | Hard stop at frame 734. The narrator returns at frame 789. |
| 34.42–38.67 | Aerial sweep and title | Brass and strings resolve together |
| 38.67–45 | COMING SOON, 2027, graphite strike, present-day end card | The score stops at frame 994. The narrator drops the dramatic delivery. |

The student, U6 terminus, destination board, train, doors, trees, buildings and lecture hall come from the game. The simulator’s Garching-Forschungszentrum terminus doubles for the origin of the journey. For the close-up and the opening platform shot, the director temporarily sets the departure board to the northbound service via Fröttmaning. This change only appears in the film. The main character uses the original rig and 120 Hz movement simulation. The web launch and bicycle camera reuse the earlier director's performance logic with new timing. The two other cyclists are scripted guest avatars. The campus reveal and final aerial use the evening environment. Camera lighting and framing are specific to this shoot.

The editor insert uses the real practice panel and its ten checks, with typography enlarged for the close-up. The panel hides the line that gives away the seat count. A separate capture passes the same answer to the in-game booking system for 921 simulated bookings in a hall with 894 seats. Seats and bookings belong to the simulator.

## Replace the placeholder without a new shoot

Set `GAME_URL` to the verified public HTTPS address. From the repository root, use Python 3, OpenCV, NumPy, Pillow, the Open Sans fonts and FFmpeg with libx264 and ffprobe.

```sh
python3 tools/ontime/endcard.py docs/film/on-time/Garching-On-Time-Proof.mp4 On-Time-Release.mp4
```

The 74-frame end plate starts at 41.917 s. The command keeps all earlier video packets and the original audio, regenerates that plate, then checks the closed keyframe boundary and packet counts. The URL is displayed without its protocol. Check the actual domain and the final plate before publication. Keep the 44-v2 and On Time proofs intact.

## Reproduce the shoot

Start the local game with `npm run dev` on port 5391. See the [README](../README.md) for the full campus pack. Use Python 3.12 with the [requirements](../tools/ontime/requirements.txt), Chromium with WebGL 2, FFmpeg with libx264 and the rubberband filter, ffprobe and Open Sans in `/usr/share/fonts/truetype/open-sans`. Set `CHROMIUM_PATH` or `ANGLE` for alternative browser and graphics backends. Commands below run from the repository root. Use a fresh working directory.

```sh
export WORK="$(mktemp -d)"
python3 tools/ontime/fetch.py "$WORK" --tts
python3 tools/ontime/voice.py "$WORK"
python3 tools/ontime/score.py
python3 tools/ontime/design.py
python3 tools/ontime/exam.py
python3 tools/ontime/record.py "$WORK/frames" <<'SHOTS'
wait 0-39
display 0-19
portrait 0-29
beam 0-17
approach 0-32
opening 0-36
sprint 0-65
atrium 0-17
abacus 0-21
desks 0-31
tube 0-23
race 0-23
SHOTS
python3 tools/ontime/record.py "$WORK/frames" --evening <<'SHOTS'
entry 0-35
counter 0-51
silence 0-61
reveal 0-35
horizon 0-41
SHOTS
python3 tools/ontime/finish.py "$WORK/On-Time.mp4" --proof
python3 tools/ontime/check.py "$WORK/On-Time.mp4"

# LinkedIn copy with the same audio, colour, cut points and editable end plate
cuts=$(cd tools/ontime && python3 -c 'from edit import keyframes; print(keyframes())')
ffmpeg -v error -xerror -i "$WORK/On-Time.mp4" -map_metadata 0 -c:a copy -c:v libx264 \
  -preset fast -crf 17 -maxrate 11M -bufsize 11M -threads 4 -g 48 -force_key_frames "$cuts" \
  -movflags +faststart "$WORK/On-Time-Share.mp4"
python3 tools/ontime/check.py "$WORK/On-Time-Share.mp4"
```

The recording sessions are independent. The second starts with a clean PGdP save so the solve happens on the right frame. The camera script uses the simulator clock in fixed steps. Pass an increasing list such as `portrait 0,14,29 faces` to review the angle. Background extras can vary. The proof switch enables the placeholder when no address is set. Omit it for a public cut with `GAME_URL` set.

[check.py](../tools/ontime/check.py) reads every presentation timestamp, decodes all frames and audio, checks the level of each narration line against the music and effects, verifies the silent windows, and saves sequential contact sheets and individual inspection frames. Inspect the joins, editor, counter, subtitle contrast, date strike and end plate with sound on and off.

## Voice and audio

[voice.py](../tools/ontime/voice.py) renders each dry take locally with [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), Apache 2.0 weights, via [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx). The narrator is synthetic. No external API or voice cloning is used. The base blend uses 66% am_michael and 34% am_onyx with American English pacing near 0.8. The Garching cue has a manual phoneme override. For the last line the blend moves to 92% am_michael, full natural pitch and speed 1.03. Two takes use extra pickup words trimmed away before mixing. To use studio recordings, supply dry mono WAVs named for the keys of `LINES` in `$WORK/voice` and skip the model download and voice step. The mixer retimes the takes, applies a 0.887 rate shift for the dramatic lines, shapes room reflections and ducks the orchestra. A professionally recorded take can use a rate of 1 in [score.py](../tools/ontime/score.py).

The original score uses the [VS Chamber Orchestra Community Edition](https://github.com/sgossner/VSCO-2-CE) recorded by Sam Gossner and Simon Dalzell, edited by Elan Hickler, [CC0](https://github.com/sgossner/VSCO-2-CE/blob/master/LICENSE). The score, sound effects, narration and print mix are separate files under `$WORK/mix`. The float stems share the same gain before the final limiter. All keyboard and pencil sounds are recorded. The graphite stroke uses the writing recording from [Pencil Sounds](https://opengameart.org/content/pencil-sounds) by AntumDeluge, original by [NachtmahrTV](https://freesound.org/s/571800/), CC0. The keystrokes are the human recording from [Unicae Games Keyboard Soundpack 1](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes), CC0. Pneumatic doors layer train audio and original mechanical effects. Munich platform and arrival recordings are by ulrich.lampen via [radio aporee](https://archive.org/details/aporee_60844_69935), Public Domain Mark. The remaining in-game sounds, fonts, map licences and data modifications are listed in [CREDITS](../CREDITS.md). [Anton](https://github.com/google/fonts/tree/main/ofl/anton) and [Open Sans](https://github.com/google/fonts/tree/main/ofl/opensans) use the SIL Open Font License.

An independent fan project. The Technical University of Munich has not reviewed or endorsed the film.
