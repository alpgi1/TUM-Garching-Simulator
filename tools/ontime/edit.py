"""On Time. All cues are 24 fps frame indices. Ranges exclude their out point."""

import os
from pathlib import Path

FPS, HZ, W, H = 24, 48000, 1920, 1080
WORK = Path(os.environ.get("WORK", "/workspace/ontime"))
SOURCE = WORK / "source"
FRAMES = WORK / "frames"
MIX = WORK / "mix"
GAME_URL = os.getenv("GAME_URL", "").strip()
DISPLAY_URL = GAME_URL.removeprefix("https://").rstrip("/") or "[GAME URL]"
if GAME_URL and (not GAME_URL.startswith("https://") or any(c.isspace() for c in GAME_URL)):
    raise ValueError("Provide a verified public HTTPS URL or leave GAME_URL unset for the proof.")
SHOTS = [
    ("year", 72),
    ("wait", 40),
    ("display", 20),
    ("portrait", 30),
    ("impossible", 30),
    ("beam", 18),
    ("approach", 33),
    ("opening", 37),
    ("time", 32),
    ("fiction", 72),
    ("reveal", 36),
    ("race", 24),
    ("atrium", 18),
    ("sprint", 66),
    ("tube", 24),
    ("abacus", 22),
    ("desks", 32),
    ("exam", 70),
    ("entry", 36),
    ("counter", 52),
    ("silence", 62),
    ("horizon", 42),
    ("title", 60),
    ("date", 66),
    ("now", 86),
]
START = {}
COUNT = 0
for name, length in SHOTS:
    START[name] = COUNT
    COUNT += length
DURATION = COUNT / FPS
LENGTH = dict(SHOTS)
AT = {k: n / FPS for k, n in START.items()}
CHANGE = START["counter"] + 22
SUBMIT = START["exam"] + 46
STRIKE = START["now"]
QUIET = [(265, 267), (START["fiction"], START["reveal"]), (CHANGE, 789), (818, START["horizon"])]
# Start, intended duration in frames and relative dB. The dry recordings can be replaced individually.
LINES = {
    "year": (17, 50, 0),
    "one": (77, 34, 0),
    "dared": (121, 66, 0),
    "get": (198, 39, 1),
    "time": (268, 30, -0.3),
    "world": (392, 63, 0),
    "defy": (486, 52, 0.3),
    "face": (553, 61, 0),
    "finally": (669, 30, 0),
    "seat": (705, 27, 0.4),
    "dont": (789, 27, -1),
    "live": (1006, 43, -1),
}
# Full-frame copy is already captioned. Keep these out of the burned-in track.
CAPTIONS = [
    (77, 119, "One student"),
    (119, 162, "dared to do…"),
    (200, 253, "Get to Garching…"),
    (392, 462, "Explore a world you thought you knew."),
    (486, 544, "Defy the laws of physics."),
    (553, 606, "And face your greatest fears."),
    (669, 705, "And finally…"),
    (705, CHANGE, "find a seat."),
    (789, 822, "Or don’t."),
]
ACCESS = [
    (17, 70, "In twenty twenty-six…"),
    (77, 119, "One student"),
    (119, 185, "dared to do the impossible."),
    (200, 253, "Get to Garching…"),
    (267, 307, "…on time."),
    (312, 384, "This is a work of fiction."),
    *CAPTIONS[3:],
    (1006, 1078, "Actually, it’s live right now."),
]
LEVELS = {"music": -1.0, "foley": -1.0, "voice": 0.0, "duck": -9.2}


def keyframes():
    cuts = sorted(set(START.values()) | {CHANGE, SUBMIT, START["date"] + 25, STRIKE + 12})
    return ",".join(str(round(i / FPS, 6)) for i in cuts)


if __name__ == "__main__":
    for name, n in SHOTS:
        print(f"{name:12} {START[name]:4}  {AT[name]:6.3f}  {n:3} f")
    print(COUNT, DURATION, CHANGE, STRIKE)
