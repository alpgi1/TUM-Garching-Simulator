"""Finish HD camera negatives independently from the text and sound edits."""

import argparse
import time
from functools import lru_cache
from pathlib import Path

import art
import cv2 as cv
import numpy as np
from timeline import OUT, PASS, PLATES, SRC, TAKES, H, L, W

# isort: split
import finish

cv.setNumThreads(1)

PRINTS = OUT / "prints"
library = {row.split()[0] for row in (Path(__file__).parent / "library.txt").read_text().splitlines()}
inserts = ("clock", "tick", "delay", "cancel")
horror = ("approachLab", "abacus", "vigil", "terminal")
station = (
    "laces",
    "bag",
    "tile",
    "silhouette",
    "reverse",
    "low",
    "gaze",
    "face",
    "float",
    "tunnel",
    "lamps",
)


def raw(name, n):
    shot, first = SRC[name]
    if name == "empty":
        n = 0
    return (PLATES if shot in library else TAKES) / shot / f"{n + first:04}.jpg"


def print_path(name, n):
    return PRINTS / name / f"{(0 if name in ('black', 'void', 'live', 'empty') else n):04}.jpg"


@lru_cache(maxsize=8)
def glass(mood, x0=0.0, y0=0.0):
    y, x = np.mgrid[-1:1:270j, -1:1:480j].astype(np.float32)
    d = (x - x0) ** 2 + 0.73 * (y - y0) ** 2
    f = np.exp(-d * (0.67 if mood == "terror" else 0.35))
    return cv.resize(f, (W, H), interpolation=cv.INTER_LINEAR)


def exposure(im, mask):
    matte = np.uint8(np.clip(mask * 255, 0, 255))
    return cv.multiply(im, cv.merge([matte] * 3), scale=1 / 255)


def cold(im, name, n):
    # The visible pool of light follows the actual desk lamp, falling off faster
    # than the diffuse, unstable fluorescent light in the background.
    q = n / (L[name] - 1)
    if name in ("vigil", "terminal"):
        k = 1 if name == "terminal" else q
        y, x = np.mgrid[-1:1:135j, -1:1:240j].astype(np.float32)
        radius = 0.06 + 0.34 * k**3
        focus = np.exp(-(0.88 * x * x + (y - 0.145 * (1 - k)) ** 2) / radius)
        ambience = 0.455 - 0.197 * np.sin(k * np.pi)
        if name == "vigil":
            ambience += (
                0.006 * np.cos(n * 0.54)
                - 0.086 * np.exp(-(((n - 22) / 2) ** 2))
                - 0.065 * np.exp(-(((n - 57) / 1.93) ** 2))
            )
        else:
            ambience -= 0.11 * q
        lights = ambience + 0.69 * cv.resize(focus, (W, H))
    else:
        lights = 0.92 - 0.46 * (0.78 + 0.22 * q if name == "abacus" else 0.78 * q)
    b, g, r = cv.split(im)
    mono = cv.cvtColor(im, cv.COLOR_BGR2GRAY)
    scaled = cv.merge([cv.addWeighted(channel, 0.45, mono, 0.55, 0) for channel in (b, g, r)])
    scaled = cv.LUT(
        scaled,
        np.uint8(
            np.clip(
                np.arange(256)[:, None] * np.array([1.16, 1.027, 0.79])[None, :] + np.array([3, 2, 1]),
                0,
                255,
            )
        ).reshape(256, 1, 3),
    )
    return exposure(scaled, lights * glass("terror"))


def process(name, n):
    q = n / max(1, L[name] - 1)
    if name in art.CARDS:
        return art.card(name, n)
    if name in inserts:
        im = art.transit(name, n)
    else:
        path = raw(name, n)
        im = cv.imread(str(path))
        if im is None or im.shape != (H, W, 3):
            raise ValueError(path)
    if name == "inside":
        # The chase camera sees outside the tube in the upper corners. Choose a tighter lens.
        im = cv.resize(im[166:1012, 206:1710], (W, H), interpolation=cv.INTER_CUBIC)
    if name == "abacus":
        # Rack up from the sign to the wooden beads rather than repeating the walk-in.
        x = int(W * (0.593 + 0.114 * q) - 440)
        y = max(0, round(H * (0.466 - 0.13 * q - 0.139 * q * q) - 248))
        im = cv.resize(im[y : y + 495, x : x + 880], (W, H), interpolation=cv.INTER_CUBIC)
    if name in horror:
        return cold(im, name, n)
    if name in station or name in inserts:
        if name == "tile":
            # Soft, grazing reflection in the rough platform surface, beneath the soles.
            y = 806 + round(8 * q)
            e = cv.resize(cv.flip(im[y - 480 : y], 0), (W, H - y))
            e = cv.GaussianBlur(e, (0, 0), 5, sigmaY=16)
            im[y:] = cv.addWeighted(im[y:], 0.84, e, 0.13 + q * 0.042, 0)
        mode = {
            "face": "portrait",
            "gaze": "portrait",
            "tunnel": "beam",
            "lamps": "beam",
            "delay": "display",
            "cancel": "display",
        }.get(name, "wait")
        im = finish.grade(im, mode, n)
        if name in ("delay", "cancel", "clock", "tick"):
            return im
        ratio = {"silhouette": 0.54, "lamps": 0.93, "tile": 0.73, "tunnel": 0.8, "low": 0.77}.get(
            name, 0.9
        )
        if name == "float":
            ratio += 0.1 * q
        return cv.convertScaleAbs(im, alpha=ratio)
    mode = {
        "run": "sprint",
        "empty": "silence",
        "code": "exam",
        "mat": "tube",
        "inside": "tube",
        "glide": "sprint",
        "launch": "sprint",
        "wing": "sprint",
        "blast": "sprint",
        "facade": "reveal",
        "stationExit": "reveal",
        "plaza": "race",
    }.get(name, name)
    pos = (24 + round(38 * q)) if name in ("glide", "launch", "wing", "blast") else n
    if name == "horizon":
        pos = min(n, 37)
    im = finish.grade(im, mode, pos)
    if name == "code" and n >= PASS:
        # Exposure change on the live stamp, not on the click.
        k = art.ease((n - PASS) / 9)
        im = cv.convertScaleAbs(im, alpha=1 + 0.1 * k)
    if name in ("inside", "glide", "wing", "blast", "mat", "launch", "run"):
        # A short exposure along the axis of travel. No blended frames across cuts.
        dy, dx = {"inside": (2, 0), "wing": (0, 4), "blast": (3, 0), "glide": (1, 1), "mat": (0, 3)}.get(
            name, (1, 1)
        )
        shifted = cv.warpAffine(
            im, np.float32([[1, 0, dx], [0, 1, dy]]), (W, H), borderMode=cv.BORDER_REFLECT
        )
        im = cv.addWeighted(im, 0.83, shifted, 0.17, 0)
    return im


def bake(shots, replace, wait):
    pending = list(shots)
    while pending:
        previous = len(pending)
        for name in pending.copy():
            if (
                name not in art.CARDS
                and name not in inserts
                and not all(raw(name, n).exists() for n in range(L[name]))
            ):
                continue
            print("Printing", name, flush=True)
            folder = PRINTS / name
            folder.mkdir(parents=True, exist_ok=True)
            frames = 1 if name in ("empty", "black", "void", "live") else L[name]
            for n in range(frames):
                dest = print_path(name, n)
                if dest.is_file() and not replace and name != "live":
                    continue
                im = process(name, n)
                tmp = dest.with_suffix(".tmp.jpg")
                if not cv.imwrite(str(tmp), im, [cv.IMWRITE_JPEG_QUALITY, 99]):
                    raise OSError(dest)
                tmp.replace(dest)
            pending.remove(name)
        if previous == len(pending):
            if not wait:
                raise ValueError(f"Missing camera frames for {pending}")
            time.sleep(4)
    print("Ready", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("shots", nargs="*")
    parser.add_argument("--replace", action="store_true")
    parser.add_argument("--wait", action="store_true")
    args = parser.parse_args()
    bake(args.shots or L.keys(), args.replace, args.wait)
