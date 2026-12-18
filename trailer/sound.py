"""Seven-bus mix. No TTS fallback. The timecode manifest lists any empty tracks."""

import json
import re
import subprocess as sp
import sys

import numpy as np
import soundfile as sf
from scipy import ndimage
from timeline import (
    ASSETS,
    CLICK,
    COUGH,
    DURATION,
    FAIL,
    FPS,
    GAME_URL,
    HZ,
    LEVELS,
    OUT,
    PASS,
    TOTAL,
    TYPE,
    ZERO,
    F,
    asset,
    cues,
    mix_key,
)

# isort: split
import score as s
from orchestra import compose
from score import axis, db, filt, noise, place, room, sample, sine, tau, wav

s.N = TOTAL * HZ // FPS
tracks = {k: s.layer() for k in LEVELS}
s.score = music = tracks["music"]
s.fx = fx = tracks["cinema"]
atmo = tracks["ambience"]
steps = tracks["movement"]
mix = OUT / "mix"
mix.mkdir(exist_ok=True, parents=True)


def t(k, i=0):
    return (F[k] + i) / FPS


def pcm(path):
    data = sp.check_output(
        ["ffmpeg", "-loglevel", "error", "-i", str(path), "-ac", "1", "-ar", str(HZ), "-f", "f32le", "-"]
    )
    return np.frombuffer(data, dtype="<f4").copy()


def stop(track, start, end=DURATION):
    i = sample(start)
    n = sample(0.005)
    track[i - n : i] *= np.linspace(1, 0, n)[:, None]
    track[i : sample(end)] = 0


def inventory():
    durations = {
        str(p.relative_to(ASSETS)): len(pcm(p)) / HZ
        for p in ASSETS.rglob("*")
        if p.suffix.lower() in (".wav", ".mp3", ".flac", ".m4a", ".ogg")
    }
    missing = [
        str(asset(k).relative_to(ASSETS))
        for k in [*[x[0] for x in cues()], "cough", "marker"]
        if not asset(k).exists()
    ]
    slots = [
        {"key": k, "at": a / FPS, "end": b / FPS, "caption": text, "placeholder": not asset(k).exists()}
        for k, a, b, text in cues()
    ]
    data = {
        "seconds": DURATION,
        "url": GAME_URL or "[GAME URL]",
        "durations": durations,
        "missing": missing,
        "dialogue": slots,
    }
    (OUT / "cue-sheet.json").write_text(json.dumps(data, indent=2, ensure_ascii=False))
    print("Measured", durations, "\nOpen tracks", missing, flush=True)
    return data


def speech():
    duck = np.ones(s.N, np.float32)
    for k, a, b, line in cues():
        start, end = a / FPS, b / FPS
        station = k[0] == "a"
        path = asset(k)
        if path.exists():
            x = pcm(path)
            # Keep natural pacing and shorten only exterior recording silence.
            active = np.flatnonzero(abs(x) > max(abs(x)) * 0.006)
            if not len(active):
                raise ValueError("Empty take " + k)
            x = x[max(0, active[0] - 480) : active[-1] + 1440]
            if k == "n03":
                if len(x) < sample(end - start + 0.05):
                    raise ValueError('Set cancel frame within "time" before export')
                x = x[: sample(end - start)]
            elif len(x) > sample(end - start + 0.02):
                raise ValueError(
                    f"{k} needs {len(x) / HZ:.3f}s, reserved {end - start:.3f}s. Retime the EDL."
                )
            x = filt(x, 150 if station else 67, "highpass")
            if station:
                x = filt(x, 5830)
                x = x + 0.32 * filt(x, (980, 2660), "bandpass")
                x = np.tanh(0.38 * x / s.loud(x))
            else:
                x += 0.22 * filt(x, (1450, 4300), "bandpass")
                x = np.tanh(0.29 * x / s.loud(x))
            bus = "german" if station else "casual" if k == "end" else "english"
            place(
                tracks[bus],
                start,
                x,
                -14.6 if station else -14,
                attack=0.003,
                tail=0.005 if k == "n03" else 0.023,
            )
        # Rehearse the dynamics even for an unvoiced cut. Bridge adjacent lines.
        i, j = sample(start), sample(end)
        lo, hi = max(0, i - sample(0.34)), min(s.N, j + sample(0.68))
        dip = db(-8.4 if k == "a04" else -5.8 if k.startswith("n") else -4)
        duck[lo:hi] = np.minimum(
            duck[lo:hi], np.interp(np.arange(lo, hi), [lo, i, j, hi], [1, dip, dip, 1])
        )
    room(tracks["german"], 0.98, 0.24, 0.029)
    stop(tracks["german"], t("blast"), t("tube"))
    stop(tracks["german"], t("approachLab"))
    stop(tracks["english"], t("cancel"), t("blast"))
    return ndimage.uniform_filter1d(duck, sample(0.17))


def chime(at):
    x = axis(0.78)
    for pos, hz in [(0, 739.99), (0.215, 554.37)]:
        tone = sum(
            v * sine(tau * hz * ratio * x)
            for ratio, v in [(1, 1), (2.002, 0.12), (3.01, 0.055), (4.1, 0.014)]
        )
        place(fx, at + pos, tone * np.exp(-6.25 * x), -23.2, attack=0.009)


def effects():
    chime(0.048)
    chime(t("cancel"))
    wav(atmo, "@ubahn-platform", 0, 12.62, -34, offset=0.75, fade=0.48, rise=0.07)
    place(atmo, 0, filt(s.source("@ubahn-arrive")[: sample(6.5)], 355), -27, attack=0.19, tail=1.8)
    wav(atmo, "@ubahn-arrive", t("face"), 4.15, -27, -0.14, 1.01, 14.65, 0.24, 0.27)
    wav(atmo, "@ubahn-platform", t("cancel"), t("blast") - t("cancel"), -34, offset=4.5, fade=0.09)
    for j in range(15):
        s.tick(0.5 + j * 0.91, -34 + j * 0.39, j)
    for k in ["laces", "bag", "gaze"]:
        wav(steps, "@step-hard-1", t(k, 2), 0.28, -33, rate=0.91)
    s.passby(t("float", 2), 0.99, -22)
    wav(steps, "@amb-birds", t("horizon"), 4.8, -37, rise=0.2, fade=0.84)
    wav(steps, "@amb-traffic", t("stationExit"), 2.54, -35, rise=0.24, fade=0.21)
    wav(steps, "@bike-clank", t("race"), 0.65, -28, rate=1.4)
    s.passby(t("race"), 0.99, -27, -1)
    for i in range(4):
        wav(steps, "@step-gravel-" + str(i), t("run", 5 * i), 0.28, -30, 0.14 * (-1) ** i)
    for i in range(7):
        wav(steps, "@thud-" + str(i % 3), t("tube", 3) + 0.31 * i, 0.28, -27, rate=1.41 - 0.084 * i)
    x = axis(1.875)
    steel = filt(noise(x, 66, 3200), 1100) + 0.26 * sine(tau * (128 * x + 11 * x * x))
    place(steps, t("inside", -14), steel, -27, attack=0.45, tail=0.2)
    wav(steps, "@thud-1", t("mat"), 0.43, -21, rate=0.88)
    s.passby(t("blast"), 0.8, -21)
    s.passby(t("launch", 6), 0.82, -25, -1)
    x = axis(t("approachLab") - t("launch"))
    place(
        steps,
        t("launch"),
        noise(x, 98, 1250) * (0.85 + 0.26 * np.cos(3.8 * x)),
        -31,
        attack=0.36,
        tail=0.12,
    )
    for j in range(4):
        wav(steps, "@step-hard-" + str(j), t("approachLab", 4 + 13 * j), 0.38, -27, rate=0.94)
    x = axis(t("terminal") - t("approachLab"))
    hum = sine(tau * 100 * x) + 0.24 * sine(tau * 150 * x) + 0.18 * noise(x, 2100, 4600)
    place(atmo, t("approachLab"), hum, -37, attack=0.04, tail=0.53)
    wav(steps, "keyboard", t("abacus"), 0.68, -36, rate=0.88)
    for i, f in enumerate([9, 34, 58, 80, 100, 119, 136, 151]):
        for off, h in [(0, 66), (0.148, 89)]:
            x = axis(0.32)
            y = sine(tau * (h * x + 1.1 * (1 - np.exp(-25 * x)))) + 0.17 * noise(x, 66, 240)
            place(
                fx,
                t("approachLab", f) + off,
                y * np.exp(-16 * x),
                -22 + i * 0.43 - 3 * bool(off),
                attack=0.01,
            )
    wav(steps, "keyboard", t("code", FAIL - 1), 0.117, -20, offset=0.26)
    wav(steps, "keyboard", t("code", TYPE[0]), (TYPE[1] - TYPE[0] + 1) / FPS, -20.5, rate=1.11, fade=0.03)
    wav(steps, "keyboard", t("code", CLICK) - 0.016, 0.125, -16.5, offset=0.26, fade=0.016)
    room(fx, 0.8, 0.16, 0.024)
    # Hard silence under the wide shot. Its single cough has its own room tail.
    for track in [fx, atmo, steps, music]:
        stop(track, t("counter", ZERO), t("reveal"))
    if asset("cough").exists():
        clip = pcm(asset("cough"))
        if len(clip) > sample(1.17):
            raise ValueError("Cut a single cough")
        cough = np.pad(filt(clip, 4150), (0, sample(1.05)))
        stereo = np.repeat(cough[:, None], 2, axis=1)
        room(stereo, 1.25, 0.65, 0.035)
        place(atmo, t("empty", COUGH), stereo, -25.2, -0.27, tail=0.26)
    if asset("marker").exists():
        place(steps, t("strike"), pcm(asset("marker")), -17.5, tail=0.024)


def measure(x):
    proc = sp.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-nostats",
            "-f",
            "f32le",
            "-ar",
            str(HZ),
            "-ac",
            "2",
            "-i",
            "pipe:0",
            "-filter:a",
            "ebur128=peak=true",
            "-f",
            "null",
            "-",
        ],
        input=np.float32(x).tobytes(),
        stderr=sp.PIPE,
        check=True,
    )
    stats = proc.stderr.decode().rsplit("Summary:", 1)[-1]
    return tuple(
        float(re.search(pattern, stats)[1]) for pattern in (r"I:\s+(-?[\d.]+)", r"Peak:\s+(-?[\d.]+)")
    )


def printmix():
    compose()
    print("Scored", flush=True)
    room(music, 1.8, 0.33, 0.022)
    # Filter before the cut so IIR decay cannot leak into the locked hall shot.
    music[:] = filt(music, 32, "highpass", 3)
    effects()
    stop(music, t("cancel"), t("float", -6))
    stop(music, t("terminal", 10), t("letters"))
    stop(music, t("code", CLICK), t("code", PASS))
    stop(music, t("strike"))
    duck = speech()
    music[:] *= duck[:, None]
    fx[:] *= np.sqrt(duck[:, None])
    stems = []
    for bus, x in tracks.items():
        x *= db(LEVELS[bus])
        sf.write(mix / (bus + ".wav"), x, HZ, subtype="FLOAT")
        stems.append(x)
    master = sum(stems)
    initial, _ = measure(master)
    print("Raw LUFS", initial, flush=True)
    # A second gentle drive compensates for the peaks in the brass reprise.
    master *= db(-12.15 - initial)
    peak = ndimage.maximum_filter1d(np.max(abs(master), axis=1), sample(0.023))
    gain = ndimage.uniform_filter1d(np.minimum(1, db(-2.2) / np.maximum(peak, 0.01)), sample(0.018))
    master *= gain[:, None]
    level, tp = measure(master)
    master *= db(min(-14 - level, -1.55 - tp))
    sf.write(mix / "print.wav", master, HZ, subtype="PCM_24")
    print("Master LUFS/dBTP", measure(master), flush=True)


if __name__ == "__main__":
    data = inventory()
    if "--list" not in sys.argv:
        printmix()
        (mix / "ready.txt").write_text(mix_key())
