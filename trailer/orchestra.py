"""'Last connection'. Original music using the sample instruments from On Time.
Beats are measured between picture markers, not from a fixed tempo recording.
"""

from itertools import pairwise

import numpy as np
from timeline import (
    CLICK,
    DATE,
    DURATION,
    FAIL,
    FPS,
    LETTERS,
    MUSIC_OFFSET,
    PASS,
    ZERO,
    F,
    L,
)

# isort: split
import score as s


def at(k, n=0):
    return (F[k] + n) / FPS + MUSIC_OFFSET


def compose():
    s.drone(0.05, at("year") + 0.1, 26, -30, 0.92)
    s.note("trem", 62, at("silhouette"), 3.2, -37, 0.9)
    for k in range(3):
        s.note("chop1", 38, at("delay", k * 19), 0.54, -28 + k)
    s.rise(at("delay", 26), at("year"), -25, 420)
    s.boom(at("year"), -2, True)
    # An unresolved second over the pedal, then a tightening ostinato.
    s.drone(at("year"), at("cancel") - at("year"), 26, -25)
    for a, b, pitch in [
        ("year", "face", 57),
        ("face", "tick", 58),
        ("tick", "get", 61),
        ("get", "cancel", 62),
    ]:
        start, stop = at(a), at(b)
        s.note("cello", pitch - 12, start, stop - start + 0.2, -24, 0.13)
        s.note("trem", pitch, start, stop - start + 0.13, -27, 0.48)
        s.hit(start, -3)
    for k, t in enumerate(np.linspace(at("year"), at("get"), 14, endpoint=False)):
        s.pulse(t, [38, 45, 50, 45][k % 4], -5 + k * 0.26, k)
    s.rise(at("lamps"), at("get"), -23)
    s.boom(at("get"), -1, True)
    s.rise(at("get", 10), at("time"), -20, 510)
    s.boom(at("time"), 1, True)
    s.wav(s.score, "roll", at("time"), 0.8, -23)
    s.rise(at("float", -6), at("blast"), -18, 380)
    # The launch and the final verdict share the same rising minor sixth.
    motif = [
        (38, 53, 69),
        (34, 53, 70),
        (29, 57, 72),
        (36, 52, 67),
        (38, 53, 69),
        (34, 53, 74),
        (31, 55, 70),
        (36, 52, 72),
        (38, 53, 74),
    ]
    world = [
        "blast",
        "stationExit",
        "race",
        "facade",
        "tube",
        "mat",
        "launch",
        "wing",
        "glide",
        "approachLab",
    ]
    s.boom(at("blast"), 2, True)
    s.wav(s.score, "crash", at("blast"), 3.3, -20, rate=0.88, fade=1.6)
    for j, (a, b) in enumerate(pairwise(world)):
        root, third, top = motif[j]
        start = at(a)
        dur = at(b) - start
        high = 1 if j in [0, 4, 6] else -2
        s.chord(start, dur, root, third, top, high)
        s.hit(start, 0.4, 0 if j % 3 == 0 else 1)
        beats = max(4, round(dur * 2) * 2)
        for i in range(beats):
            t = start + dur * i / beats
            s.pulse(t, root + [0, 7, 12, 7, 0, 7, 12, 19][i % 8], -1.4 + 0.28 * (i % 4), i)
            if i % 4 == 2:
                s.hit(t, -4, 2)
            if i % 4 == 3:
                s.wav(s.score, "snare", t, 0.28, -26, rate=0.96)
        if dur > 2.8:
            s.note("violins", 69, start + dur / 2, dur / 2, -24, 0.28, 0.35)
            s.note("horn", 57, start + dur / 2, dur / 2, -21, 0.12, 0.3)
            s.wav(s.score, "roll", start + dur * 0.6, dur * 0.4, -24, rise=0.36)
    s.rise(at("inside", 5), at("mat"), -24, 290)
    s.boom(at("launch"), -2, True)
    s.wav(s.score, "crash", at("launch"), 1.8, -22, fade=1.2)
    # Reverse the bright D pedal into a cold, almost stationary interval.
    s.drone(at("approachLab"), at("terminal") - at("approachLab"), 27, -29, 0.24, 0.6)
    s.note("trem", 63, at("approachLab"), 3.9, -33, 1.1)
    s.note("trem", 62, at("approachLab", 5), 3.88, -32, 1.8, detune=-0.12)
    s.wav(s.score, "scrape", at("abacus"), 3.45, -30, rate=0.75, rise=0.87)
    s.note("violins", 62, at("vigil"), 3.18, -32, 1.9, 0.31)
    s.note("trem", 61, at("vigil", 18), 2.61, -30, 1.6, 0.41)
    s.wav(s.score, "swish", at("vigil", 32), 1.78, -26, reverse=True, rise=1.45)
    for i, n in enumerate(LETTERS):
        t = at("letters", n)
        s.hit(t, -1 if i < 3 else 1, i % 2)
        s.note("bone", [38, 37, 36, 38][i], t, 0.69, -20, 0.013, 0.43)
        if i == 3:
            s.boom(t, 0, True)
    s.wav(s.score, "scrape", at("code"), 1.6, -23, rate=1.37)
    for i in range(13):
        t = at("code", i * 4.85)
        s.pulse(t, [38, 45, 50, 51][i % 4], 2 + i * 0.15, i)
    s.hit(at("code", FAIL), -2, 1)
    s.rise(at("code", 20), at("code", CLICK), -23, 910)
    win = at("code", PASS)
    s.boom(win, 1, True)
    s.wav(s.score, "crash", win, 2.8, -22, fade=1.08)
    s.chord(win, at("entry") - win, 38, 53, 69, 1)
    s.chord(at("entry"), L["entry"] / FPS, 34, 53, 74)
    s.chord(at("counter"), ZERO / FPS + 0.2, 36, 52, 76, 2)
    s.rise(at("entry", 13), at("counter", ZERO), -19, 440)
    for i in range(7):
        t = win + (at("counter", ZERO) - win) * i / 7
        s.hit(t, -2, i % 2)
        s.pulse(t, 38, 0, i)
    # A full rest, including the orchestra's room microphones. Reprise on the aerial.
    for cue, vol in [("reveal", 3), ("title", 2)]:
        t = at(cue)
        s.boom(t, vol, True)
        s.wav(s.score, "crash", t, 2.48, -21 + vol, rate=0.83, fade=0.86)
    s.chord(at("reveal"), 1.5, 38, 53, 69, 2)
    s.chord(at("title"), 1.37, 34, 53, 70, 2)
    s.chord(at("title", 30), 1.42, 38, 54, 74, 2)
    s.note("trumpet", 81, at("title", 32), 1.18, -28, 0.16, 0.62)
    for i in range(8):
        s.hit(at("reveal", 12 * i), -1 if i % 3 == 0 else -4, i % 2)
        s.pulse(at("reveal", 12 * i), 38 + i % 2 * 7, 0, i)
    s.drone(at("date"), DURATION - at("date"), 26, -24)
    s.rise(at("date"), at("strike"), -21, 510)
    s.boom(at("date", DATE), -2, True)
