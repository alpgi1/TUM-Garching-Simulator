"""An original D-minor cue for VSCO 2 CE, percussion and electronics.
No music stem from either of the older cuts enters this session.
"""

import subprocess as sp
from functools import lru_cache
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

import numpy as np
import soundfile as sf
from edit import (
    AT,
    CHANGE,
    COUNT,
    FPS,
    HZ,
    LEVELS,
    LINES,
    MIX,
    QUIET,
    SOURCE,
    STRIKE,
    SUBMIT,
    WORK,
)
from scipy import ndimage, signal

N = COUNT * HZ // FPS
rng = np.random.default_rng(6001)
tau = 2 * np.pi
sine = np.sin


def sample(t):
    return round(t * HZ)


def db(d):
    return 10 ** (d / 20)


def axis(d):
    return np.arange(sample(d)) / HZ


def filt(x, f, kind="lowpass", order=2):
    return signal.sosfilt(signal.butter(order, f, kind, fs=HZ, output="sos"), x, axis=0)


def ramp(t, a, r):
    return (
        np.sin(np.minimum(1, t / max(0.0001, a)) * np.pi / 2) ** 2
        * np.sin(np.minimum(1, (t[-1] - t) / max(0.0001, r)) * np.pi / 2) ** 2
    )


def noise(t, lo, hi):
    a = filt(rng.normal(size=len(t)), (lo, hi), "bandpass")
    return a / (np.std(a) + 1e-8)


def layer():
    return np.zeros((N, 2), dtype=np.float32)


score, fx, speech = layer(), layer(), layer()


def loud(x, window=0.145):
    n = min(len(x), sample(window))
    y = np.mean(x * x, axis=1) if x.ndim == 2 else x * x
    return np.sqrt(np.max(ndimage.uniform_filter1d(y, n, mode="constant")) + 1e-10)


def place(bus, at, x, level, pan=0, attack=0.002, tail=0.04):
    i = sample(at)
    x = x[: N - i]
    if not len(x):
        return
    env = ramp(np.arange(len(x)) / HZ, attack, tail) * db(level) / loud(x)
    gains = np.array([np.sqrt(1 - pan), np.sqrt(1 + pan)])
    if x.ndim == 1:
        x = x[:, None]
    bus[i : i + len(x)] += x * env[:, None] * gains


def repitch(x, ratio):
    return signal.resample_poly(x, 500, round(500 * ratio), axis=0)


@lru_cache(maxsize=64)
def source(name):
    if name in ["keyboard", "pencil"]:
        archive, item = (
            ("keys.zip", "Human Typing/human_vel-005.wav")
            if name == "keyboard"
            else ("pen.zip", "flac/pencil_write.flac")
        )
        with ZipFile(SOURCE / archive) as z:
            file = BytesIO(z.read(item))
    elif name.startswith("@"):
        file = Path("assets/sounds") / (name[1:] + ".mp3")
    else:
        file = SOURCE / (name + ".wav")
    x, r = sf.read(file, always_2d=True, dtype="float32")
    if r != HZ:
        x = signal.resample_poly(x, HZ, r, axis=0)
    if x.shape[1] == 1:
        x = np.tile(x, (1, 2))
    return x


def wav(bus, name, at, dur, gain, pan=0, rate=1, offset=0, fade=0.08, rise=0.003, reverse=False):
    x = source(name)[sample(offset) : sample(offset + dur * rate + 0.01)]
    if rate != 1:
        x = repitch(x, rate)
    x = x[: sample(dur)]
    if reverse:
        x = x[::-1]
    place(bus, at, x, gain, pan, rise, fade)


# MIDI pitches measured from the recordings, independent of octave naming conventions.
ROOT = {
    "tuba": 39,
    "bone": 50,
    "horn": 50,
    "high": 57,
    "cello": 50,
    "trumpet": 74,
    "violins": 62,
    "trem": 62,
    "chop1": 50,
    "chop2": 50,
    "viola": 62,
    "spic": 62,
}
PAN = {
    "tuba": 0.12,
    "horn": -0.28,
    "high": 0.27,
    "trumpet": 0.32,
    "bone": 0.19,
    "cello": 0.37,
    "violins": -0.46,
    "trem": 0.29,
    "chop1": 0.41,
    "chop2": 0.22,
    "viola": -0.22,
    "spic": -0.39,
}


def note(name, n, at, dur, level, swell=0.013, rel=0.18, detune=0):
    rate = 2 ** ((n + detune - ROOT[name]) / 12)
    wav(score, name, at, dur, level, PAN[name], rate, fade=min(rel, dur * 0.45), rise=swell)


def drone(at, dur, midi, gain, rise=0.31, tail=0.32):
    t = axis(dur)
    p = tau * t * 440 * 2 ** ((midi - 69) / 12)
    y = 0.71 * sine(p) + 0.37 * sine(2 * p + 0.45 * sine(1.7 * t)) + 0.17 * sine(3 * p - 0.5 * t)
    place(score, at, y, gain, 0, rise, tail)


def boom(at, vol=0, brass=False):
    t = axis(1.85)
    p = tau * (38 * t + 5.1 * (1 - np.exp(-t * 16)) + 0.47 * (1 - np.exp(-t * 173)))
    sub = (sine(p) + 0.24 * sine(2 * p) + 0.14 * sine(3 * p)) * np.exp(-3.7 * t)
    sub += 0.19 * noise(t, 120, 2100) * np.exp(-32 * t)
    place(score, at, sub, -13 + vol, 0, 0.001, 0.34)
    wav(score, "bass", at, 2.1, -13 + vol, rate=0.8, fade=0.75)
    wav(score, "timpani", at + 0.029, 1.26, -18 + vol, 0.21, 0.94, fade=0.64)
    if brass:
        note("tuba", 38, at, 1.68, -17 + vol, 0.017, 0.61)
        note("bone", 45, at + 0.013, 1.32, -22 + vol, 0.034, 0.36)
        note("horn", 50, at + 0.02, 1.12, -26 + vol, 0.01, 0.46)
        # Warped low horn tail falling back to D.
        u = axis(1.43)
        unit = source("bone")[:, 0]
        growl = np.interp(np.cumsum(0.468 + 0.115 * np.exp(-4 * u)), np.arange(len(unit)), unit)
        place(score, at, np.tanh(14 * growl), -24 + vol, -0.15, 0.019, 0.55)


def rise(start, end, gain, high=780):
    t = axis(end - start)
    u = t / (end - start)
    sweep = sine(tau * (high * 0.12 * t + high * 0.46 * t * u * u)) + 0.3 * sine(
        tau * high * (0.21 + u * u) * t
    )
    hiss = noise(t, 250, 8900) * u**2.5 + 0.45 * noise(t, 65, 880) * u
    place(score, start, (hiss + sweep * u * 0.38) * u**1.3, gain, 0.12, 0.05, 0.024)
    wav(score, "swish", start, end - start, gain - 2, -0.25, 1, 0, 0.013, 0.26, True)


def tick(at, level, k):
    t = axis(0.16)
    z = noise(t, 1720, 9850) * np.exp(-t * 335) + 0.52 * sine(tau * (2120 + 320 * (k % 2)) * t) * np.exp(
        -t * 128
    )
    z += 0.58 * sine(tau * 805 * t) * np.exp(-t * 72)
    place(fx, at, z, level, 0.23 * (-1) ** k, 0.0003, 0.012)


def hit(at, vol, kind=0):
    wav(score, "bass", at, 0.82, -18 + vol, -0.12, [1.17, 0.95, 1.46][kind], fade=0.36)
    wav(score, "timpani", at + 0.018, 0.68, -20 + vol, 0.16, [0.82, 1.21, 0.95][kind], fade=0.28)
    if kind == 1:
        wav(score, "snare", at + 0.007, 0.72, -23 + vol, 0.3, 0.85, fade=0.29)


def chord(at, dur, root, third, melody, vol=0):
    # Low octaves and two horn desks surround a sustained upper string line.
    for name, pitch, level, lag in [
        ("tuba", root, -21, 0.01),
        ("bone", root + 12, -23, 0.022),
        ("horn", root + 19, -22, 0.008),
        ("high", third, -23, 0.011),
        ("violins", melody, -23, 0.026),
        ("trem", melody - 12, -28, 0.036),
        ("cello", root + 12, -26, 0.004),
    ]:
        note(name, pitch, at + lag, dur + 0.12, level + vol, 0.044, 0.14, rng.uniform(-0.05, 0.05))
    drone(at, dur + 0.1, root - 12, -20 + vol, 0.07, 0.17)
    if vol >= 1:
        note("trumpet", melody, at + 0.034, dur + 0.05, -26 + vol, 0.059, 0.17)


def pulse(at, n, vol, i):
    note("chop" + str(i % 2 + 1), n, at, 0.30, -24 + vol, 0.002, 0.091)
    note("viola", n + 12, at + 0.011, 0.23, -27 + vol, 0.002, 0.067)
    if i % 2 == 0:
        note("spic", n + 19, at - 0.004, 0.22, -30 + vol, 0.002, 0.052)


def compose():
    # I. A clock, an open fifth and a semitone hanging above it.
    drone(0.015, 3.55, 26, -23, 0.74)
    note("cello", 38, 0.14, 3, -30, 0.8, 0.42)
    note("trem", 69, 0.6, 2.35, -39, 1.57, 0.14)
    for k in range(12):
        tick(0.24 + 0.75 * k, -31 + min(5, k) * 0.62, k)
    rise(2.15, 3, -26)
    boom(3, -3)
    drone(3, 3.84, 26, -22)
    note("cello", 45, 3.02, 3.82, -27, 0.22)
    note("trem", 65, 3.45, 3.46, -30, 2.06)
    note("violins", 64, 4.52, 2.29, -32, 1.41)
    hit(4.667, -6, 2)
    rise(5.36, 6.75, -22)
    boom(AT["impossible"], -1, True)
    wav(score, "crash", 6.756, 1.1, -31, rate=0.7, fade=0.5)
    for i in range(12):
        pulse(8 + i * 0.25, [50, 50, 45, 50, 53, 50, 45, 50, 51, 50, 57, 51][i], -5 + 0.63 * i, i)
        tick(8 + i * 0.25, -32 + i * 0.49, i)
    for i, at in enumerate([8, 8.75, 9.25, 9.75, 10.125, 10.5, 10.75]):
        hit(at, -2 + i * 0.33, i % 3)
    note("violins", 74, 8.03, 3, -25, 2.51, 0.05)
    note("trem", 73, 8.88, 2.19, -24, 1.35, 0.025)
    rise(9.42, 11, -21)
    boom(AT["time"], 0.8, True)
    wav(score, "crash", AT["time"], 1.32, -26, rate=0.76, fade=0.37)
    # II. A 120 bpm string ostinato, then three horn calls.
    for i, (at, dur, root, third, melody) in enumerate(
        [
            (16, 1.5, 38, 53, 69),
            (17.5, 1, 34, 53, 70),
            (18.5, 0.75, 36, 52, 72),
            (19.25, 1, 33, 52, 76),
            (20.25, 1.75, 38, 53, 77),
            (22, 1, 36, 52, 76),
        ]
    ):
        chord(at, dur, root, third, melody, 1 if i in (0, 4) else 0)
        hit(at, 1, i % 3)
    for k in range(28):
        n = [
            50,
            57,
            62,
            57,
            50,
            53,
            46,
            53,
            58,
            53,
            48,
            55,
            60,
            45,
            52,
            57,
            61,
            50,
            57,
            62,
            65,
            62,
            57,
            50,
            48,
            55,
            60,
            63,
        ][k]
        pulse(16 + k * 0.25, n, 2 if k % 4 == 0 else -0.8, k)
    boom(16, 0.7)
    boom(20.25, -0.6)
    for at in [16, 20.25, 22]:
        wav(score, "crash", at, 1.55, -25, rate=0.9, fade=0.75)
    for k, at in enumerate([16.75, 17, 18, 18.75, 19, 19.75, 20, 20.75, 21.5, 21.75, 22.5]):
        hit(at, -2 if k % 2 else -3, 1 if k % 2 else 2)
    rise(19.15, 20.25, -23)
    # The dissonance resolves exactly on the Java editor.
    note("trem", 65, 22.9, 2.35, -25, 0.38, 0.025)
    note("violins", 66, 23.2, 2.04, -26, 1.5, 0.02)
    drone(23, 2.25, 26, -23, 0.025, 0.02)
    wav(score, "scrape", 23.24, 2.04, -24, 0, 0.77, 0.1, 0.036, 1.53)
    rise(24, 25.25, -22)
    boom(25.25, -2)
    for n in [74, 75, 81]:
        note("violins", n, 25.25, 0.78, -21, 0.009, 0.38)
    wav(score, "scrape", 25.25, 1.33, -18, rate=1.36, fade=0.73)
    note("cello", 38, 25.31, 2.12, -26, 0.03)
    # III. Build to a chord that stops the instant the counter changes.
    stop = CHANGE / FPS
    wav(score, "roll", 26.73, stop - 26.73, -17, 0, 0.98, 1, 0.04, 2.9)
    for k in range(13):
        pulse(27.25 + 0.25 * k, [50, 53, 57, 62, 60, 57, 55, 52, 45, 52, 57, 61, 64][k], -4 + k * 0.55, k)
    for k, at in enumerate([SUBMIT / FPS, 28.167, 28.667, 29.166, 29.667, 30, 30.25, 30.42]):
        hit(at, -3 + k * 0.68, k % 3)
    chord(27.18, 1, 34, 53, 70)
    chord(28.167, 1.5, 36, 52, 72)
    chord(29.667, 1, 33, 52, 76, 2)
    rise(28.92, stop, -19)
    end = AT["horizon"]
    boom(end, 0, True)
    chord(end, 1, 38, 53, 69, 2)
    chord(end + 1, 0.75, 34, 53, 70, 2)
    for k in range(7):
        pulse(end + k * 0.25, [50, 57, 62, 65, 58, 65, 70][k], 3, k)
    rise(end + 0.41, AT["title"], -18)
    boom(AT["title"], 2, True)
    chord(AT["title"], 2.42, 38, 53, 77, 2)
    wav(score, "crash", AT["title"], 2.6, -22, rate=0.82, fade=1.2)
    for f in [0, 0.75, 1, 1.5]:
        hit(AT["title"] + f, 0, 1)
    drone(AT["date"], 2.76, 26, -20)
    rise(AT["date"], STRIKE / FPS, -25, 470)
    note("trem", 69, AT["date"], 2.8, -25, 1.85, 0.02)
    boom(AT["date"] + 1.04, -1, True)


def passby(at, dur, level, direction=1):
    t = axis(dur)
    pan = np.cos(np.pi * t / dur) * direction
    air = filt(noise(t, 80, 5400), 1250)
    body = sine(tau * (146 * t - 46 * t * t / dur))
    x = (0.8 * air + 0.23 * body) * np.sin(t * np.pi / dur) ** 2
    place(fx, at, np.stack([x * (1 + 0.87 * pan), x * (1 - 0.87 * pan)], axis=1), level)


def sounds():
    # Public-domain Munich platform recordings. Let the brake squeal stop at the doors.
    motor = source("@ubahn-arrive")
    place(fx, 0, filt(motor[: sample(7.84)], 400), -24, 0, 0.18, 1.3)
    wav(fx, "@ubahn-platform", 0.04, 10.94, -35, offset=1, fade=0.1, rise=0.65)
    wav(fx, "@ubahn-arrive", 6.73, 3.8, -23, -0.13, 1.08, 14.95, 0.36, 0.25)
    wav(fx, "@ubahn-arrive", 10.06, 0.96, -25, 0.14, 1.1, 20.55, 0.09, 0.04)
    passby(7.74, 0.81, -21)
    # Coupler clack and pneumatic piston, separate leaves panned to either side.
    for sign in (-1, 1):
        t = axis(0.76)
        rasp = (
            0.54 * noise(t, 800, 5400) + 0.72 * noise(t, 130, 650) + 0.45 * sine(tau * (237 * t - 90 * t * t))
        )
        place(fx, 10.304 + sign * 0.012, rasp, -23, sign * 0.59, 0.1, 0.195)
        wav(fx, "@bike-clank", 10.27, 0.53, -25, sign * 0.5, 0.71)
    wav(fx, "@amb-birds", 16, 3.21, -39, offset=0.9, fade=0.53)
    passby(17.23, 0.7, -24, -1)
    wav(fx, "@bike-clank", 17.5, 0.57, -31, rate=1.6)
    for i in range(4):
        wav(fx, "@step-gravel-" + str(i), 19.33 + 0.239 * i, 0.25, -27, 0.13 * (-1) ** i)
    passby(20.05, 0.82, -23)
    t = axis(0.57)
    snap = 0.75 * noise(t, 700, 6300) * np.exp(-68 * t) + sine(
        tau * (144 * t + 23 * (1 - np.exp(-21 * t)))
    ) * np.exp(-11 * t)
    place(fx, 20.259, snap, -19, 0.23)
    passby(21.86, 1.05, -22, -1)
    for i in range(5):
        wav(fx, "@thud-" + str(i % 3), 22.035 + 0.227 * i - 0.013 * i * i, 0.31, -26, rate=1.4 - i * 0.08)
    for i, at in enumerate([23.09, 23.82, 24.49]):
        for d, f in [(0, 67), (0.156, 94)]:
            t = axis(0.32)
            x = (np.sin(tau * (f * t + 1.25 * (1 - np.exp(-t * 29)))) + 0.29 * noise(t, 70, 260)) * np.exp(
                -19 * t
            )
            place(fx, at + d, x, -19 - i * 0.48 + (-3 if d else 0), attack=0.009)
    wav(fx, "keyboard", 25.48, 1.42, -20, 0.04, 0.98, 0, 0.11)
    wav(fx, "keyboard", SUBMIT / FPS - 0.045, 0.116, -21, 0.23, 1, 0.26, 0.04)
    wav(fx, "@ui-go", SUBMIT / FPS, 0.47, -27, 0.12, 0.87)
    passby(28.02, 0.58, -26)
    # One physical graphite stroke, with a second layer of paper friction.
    at = STRIKE / FPS
    wav(fx, "pencil", at, 0.49, -18, 0, 0.94, 0.06, 0.044, 0.004)
    wav(fx, "pencil", at + 0.016, 0.38, -26, 0.09, 1.27, 0.57, 0.052)
    wav(fx, "@ubahn-platform", at + 0.49, 2.95, -51, offset=0.45, rise=0.12, fade=0.4)


def room(x, decay, blend, pre):
    t = axis(decay)
    for ch in range(2):
        reflections = noise(t, 175, 6850) * np.exp(-6.3 * t / decay) * ramp(t, pre * 2, 0.15) * (t > pre)
        reflections *= blend / np.linalg.norm(reflections)
        x[:, ch] += signal.oaconvolve(x[:, ch], reflections)[: len(x)]


def narration():
    duck = np.ones(N)
    for key, (n, frames, adjust) in LINES.items():
        path = WORK / "voice" / (key + ".wav")
        voice, sr = sf.read(path)
        # A small pitch and formant change keeps the same speaker for the dry punchline.
        rate = 1 if key == "live" else 0.887
        target = frames * HZ // FPS
        tempo = len(voice) * HZ / (sr * target * rate)
        filtgraph = (
            f"asetrate={round(sr * rate)},aresample={HZ},rubberband=tempo={tempo:.7f}:formant=preserved"
        )
        pcm = sp.check_output(
            ["ffmpeg", "-v", "error", "-i", str(path), "-af", filtgraph, "-ac", "1", "-f", "f32le", "pipe:1"]
        )
        x = np.frombuffer(pcm, "<f4").copy()[:target]
        x = filt(x, 58, "highpass")
        x += 0.19 * filt(x, (1800, 4100), "bandpass")
        x += 0.16 * filt(x, (83, 169), "bandpass")
        # Compress in the speech band before adding a very short room reflection.
        x /= loud(x)
        x = 2.8 * np.tanh(x / 2.8)
        place(speech, n / FPS, x, -12.1 + adjust, attack=0.004, tail=0.017)
        a, b = round(n * HZ / FPS), round((n + frames) * HZ / FPS)
        lo, hi = max(a - sample(0.14), 0), min(b + sample(0.23), N)
        dip = db(
            LEVELS["duck"]
            + {"world": -3, "defy": -2, "seat": -3, "finally": -1.6, "year": 2, "one": 1.5}.get(key, 0)
        )
        duck[lo:hi] = np.minimum(duck[lo:hi], np.interp(np.arange(lo, hi), [lo, a, b, hi], [1, dip, dip, 1]))
    room(speech[: sample(31)], 0.78, 0.114, 0.032)
    return duck


def render():
    MIX.mkdir(exist_ok=True, parents=True)
    compose()
    sounds()
    print("Orchestra and effects ready", flush=True)
    room(score, 2.01, 0.36, 0.017)
    room(fx[: sample(31)], 0.89, 0.18, 0.019)
    duck = narration()
    # Hard mutes include FX sends and the reverb return.
    for a, b in [(11, 11.67), (13, 16), (CHANGE / FPS, AT["horizon"]), (STRIKE / FPS, COUNT / FPS)]:
        for track in [score, fx] if a != STRIKE / FPS else [score]:
            i = sample(a)
            length = sample(0.024 if a == 13 else 0.007)
            track[i - length : i] *= np.linspace(1, 0, length)[:, None]
            track[i : sample(b)] = 0
    score[:] = filt(score, 30, "highpass", 3)
    score[:] = score * duck[:, None] * db(LEVELS["music"])
    fx[:] *= np.sqrt(duck[:, None]) * db(LEVELS["foley"])
    speech[:] *= db(LEVELS["voice"])
    for a, b in QUIET:
        for x in (score, fx, speech):
            x[a * HZ // FPS : b * HZ // FPS] = 0
    for name, x in [("score", score), ("effects", fx), ("narration", speech)]:
        sf.write(MIX / (name + ".wav"), x * 0.45, HZ, subtype="FLOAT")
    premix = score + speech + fx
    # Look ahead 6 ms and smooth the limiter's gain, never clipping the music bus.
    x = premix * 0.94
    peak = ndimage.maximum_filter1d(np.max(abs(x), axis=1), sample(0.033))
    gain = np.minimum(1, 0.86 / np.maximum(peak, 0.01))
    gain = ndimage.uniform_filter1d(gain, sample(0.012))
    x *= gain[:, None]
    x = 0.98 * np.tanh(x / 0.98)
    x[: sample(0.01)] *= np.linspace(0, 1, sample(0.01))[:, None]
    assert np.isfinite(x).all()
    for a, b in QUIET:
        assert np.max(abs(x[a * HZ // FPS : b * HZ // FPS])) == 0
    sf.write(MIX / "print.wav", x, HZ, subtype="PCM_24")
    print("True peak", 20 * np.log10(abs(signal.resample_poly(x, 4, 1, axis=0)).max()))
    print("Dialogue levels relative to music (dB)")
    for name, (n, l, _) in LINES.items():
        sl = slice(n * HZ // FPS, (n + l) * HZ // FPS)
        print(
            name,
            round(
                float(10 * np.log10((np.mean(speech[sl] ** 2) + 1e-8) / (np.mean(score[sl] ** 2) + 1e-8))), 1
            ),
        )


if __name__ == "__main__":
    render()
