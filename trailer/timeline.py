"""Editorial master. Time values in frames, spans are end-exclusive."""

import os
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO / "tools/ontime"))

# isort: split
import edit

FPS, WORK, W, H, HZ = edit.FPS, edit.WORK, edit.W, edit.H, edit.HZ
GAME_URL, DISPLAY_URL = edit.GAME_URL, edit.DISPLAY_URL

OUT = Path(os.environ.get("CUT", "/workspace/trailer4"))
TAKES = OUT / "frames"
PLATES = WORK / "frames"
ASSETS = Path(os.getenv("AUDIO_DIR", Path(__file__).parent / "assets"))
# name, length and (optional) camera negative and in point.
EDL = [
    ("black", 10),
    ("clock", 18),
    ("laces", 13),
    ("bag", 15),
    ("tile", 10),
    ("tunnel", 12),
    ("silhouette", 24, "hero", 0),
    ("delay", 60),
    ("year", 47),
    ("face", 24),
    ("reverse", 19),
    ("tick", 11),
    ("lamps", 17),
    ("low", 22, "hero", 9),
    ("get", 43),
    ("time", 16),
    ("cancel", 61),
    ("gaze", 38),
    ("float", 23),
    ("blast", 11),
    ("horizon", 42),
    ("stationExit", 16),
    ("plaza", 14),
    ("race", 24),
    ("run", 21, "sprint", 1),
    ("facade", 18),
    ("atrium", 18),
    ("tube", 23),
    ("inside", 27, "descent", 69),
    ("mat", 26, "descent", 100),
    ("launch", 26, "air", 26),
    ("wing", 35),
    ("glide", 83, "air", 87),
    ("approachLab", 52),
    ("abacus", 21),
    ("vigil", 81),
    ("terminal", 37, "vigil", 80),
    ("void", 10),
    ("letters", 60),
    ("code", 96),
    ("entry", 36),
    ("counter", 52),
    ("empty", 57),
    ("reveal", 36),
    ("title", 63),
    ("date", 61),
    ("strike", 12),
    ("live", 81),
]
L = {}
F = {}
SRC = {}
TOTAL = 0
for name, length, *source in EDL:
    F[name] = TOTAL
    L[name] = length
    SRC[name] = tuple(source) if source else (name, 0)
    TOTAL += length
DURATION = TOTAL / FPS
# The German PA interrupts halfway through "time". On-set cue sheet for sound and captions.
DELAY = (0, 19, 38)
LETTERS = (0, 12, 24, 36)
FAIL = 6
TYPE = (23, 51)
CLICK = 64
PASS = 71
ZERO = 22
DATE = 23
COUGH = 17
MUSIC_OFFSET = 0
LEVELS = {"english": 0, "german": 0, "music": -2, "cinema": -2, "ambience": 0, "movement": 0, "casual": 0}
# Filename stem -> shot, in frame, out shot, out frame, English subtitle.
# Pipes split successive caption cues. An empty burn-in is captioned by the artwork.
VO = {
    "a01": (
        "black",
        15,
        "year",
        -1,
        "Dear passengers, due to a technical fault,|there are major delays on the U6.",
    ),
    "n01": ("year", 3, "face", -1, "In twenty twenty-six…"),
    "n02": ("face", 0, "get", -2, "One student dared to do the impossible."),
    "n03": ("get", 1, "cancel", 0, "Get to Garching… on ti—"),
    "a02": ("cancel", 11, "gaze", 3, "The next U6 has been cancelled."),
    "a03": ("gaze", 4, "blast", 0, "Please use alternative means of transport."),
    "n04": ("blast", 6, "stationExit", -1, "Welcome… to Garching."),
    "n05": ("stationExit", 1, "run", 1, "Explore the campus."),
    "n06": ("run", 7, "tube", 0, "Discover new shortcuts."),
    "a05": ("tube", 5, "mat", 12, "Next stop…|Ground floor."),
    "n07": ("mat", 14, "wing", 7, "Break the laws of physics."),
    "a04": (
        "wing",
        8,
        "approachLab",
        -1,
        "Please note that the Deutschlandticket|is not valid for air travel.",
    ),
    "n08": ("approachLab", 1, "vigil", 14, "But there is one thing…|every first-semester student fears."),
    "n09": ("vigil", 16, "vigil", 70, "For some, it’s their first semester."),
    "n10": ("vigil", 73, "terminal", 15, "For others…"),
    "n11": ("terminal", 19, "void", 0, "Their last."),
    "n12": ("letters", 0, "code", -8, "PGdP"),
    "n13": ("entry", 1, "counter", -4, "And finally…"),
    "n14": ("counter", -2, "counter", ZERO, "Find a seat."),
    "end": ("live", 0, "live", 59, "Actually, it’s live right now."),
}
SPLIT = {
    "a01": F["delay"] - 10,
    "a05": F["mat"] - 5,
    "a04": F["glide"] + 30,
    "n08": F["approachLab"] + 41,
}


def cues():
    for key, (intro, i, out, j, line) in VO.items():
        yield key, F[intro] + i, F[out] + j, line


def expected(key):
    return (
        {"a": "announcements/announcement_", "n": "voiceover/narrator_"}.get(key[0], "")
        + key[1:]
        + ".mp3"
        if key != "end"
        else "final_line.wav"
    )


def asset(key):
    path = ASSETS / ("sfx/" + key + ".wav" if key in ("cough", "marker") else expected(key))
    return next(
        (
            p
            for p in (path.with_suffix(s) for s in (".wav", ".mp3", ".flac", ".m4a", ".ogg"))
            if p.exists()
        ),
        path,
    )


if __name__ == "__main__":
    print(DURATION, "seconds", TOTAL, "frames")
    for key, a, b, text in cues():
        print(key, round(a / FPS, 2), round((b - a) / FPS, 2), text)


def mix_key():
    """Invalidate the release mix after replacing a take or editing cue points."""
    import hashlib

    digest = hashlib.sha256()
    for filename in ("timeline.py", "orchestra.py", "sound.py"):
        digest.update(Path(__file__).with_name(filename).read_bytes())
    for key in [*[line[0] for line in cues()], "marker", "cough"]:
        path = asset(key)
        digest.update(key.encode())
        if path.exists():
            digest.update(path.read_bytes())
    return digest.hexdigest()
