"""Grade the camera negatives, add editorial subtitles, and stream full HD to x264."""

import argparse
import subprocess as sp
import time
from functools import lru_cache
from pathlib import Path

import cv2 as cv
import numpy as np
from design import CARDS, CREDIT, card, subtitles
from edit import (
    CHANGE,
    FPS,
    FRAMES,
    GAME_URL,
    LENGTH,
    MIX,
    SHOTS,
    START,
    H,
    W,
    keyframes,
)

cv.setNumThreads(2)
CAPTURED = tuple(n for n, _ in SHOTS if n not in CARDS)
STATION = ("wait", "display", "portrait", "beam", "approach", "opening")
DUSK = ("reveal", "horizon")
quiet = ("exam", "counter")


def source(name, n):
    return FRAMES / name / f"{n:04}.jpg"


# Shape shoulder, toe and split tone before introducing light scatter.
@lru_cache(maxsize=32)
def film(name):
    u = np.array([0, 24, 52, 87, 130, 177, 214, 244, 255])
    curve = [3, 14, 39, 73, 125, 181, 222, 247, 251]
    if name in STATION:
        curve = [2, 10, 30, 55, 99, 162, 210, 239, 250]
    if name in ["desks", "abacus"]:
        curve = [2, 12, 30, 57, 90, 145, 194, 228, 246]
    if name == "exam":
        curve = [3, 18, 53, 87, 131, 175, 220, 246, 251]
    if name in DUSK:
        curve = [2, 17, 50, 91, 143, 190, 224, 246, 252]
    if name in ["sprint", "race", "tube", "atrium"]:
        curve = [2, 11, 34, 72, 112, 163, 213, 244, 251]
    if name == "silence":
        curve = [2, 16, 42, 81, 132, 180, 219, 243, 250]
    if name == "entry":
        curve = [2, 11, 33, 66, 106, 161, 205, 235, 247]
    if name in ["counter", "exam"]:
        tone = np.zeros_like(u)
    else:
        tone = np.array([2, 4, 8, 7, 2, -3, -5, -3, -2])
    if name in ["desks", "abacus", "opening"]:
        tone = np.abs(tone) * 1.8
    if name in DUSK:
        tone = np.array([2, 5, 8, 5, -3, -12, -14, -9, -3])
    table = np.array([np.interp(np.arange(256), u, curve + tone * k) for k in (1, 0.61, -0.94)]).T
    return np.ascontiguousarray(table.clip(0, 255).astype("uint8").reshape((256, 1, 3)))


@lru_cache(maxsize=24)
def optics(name):
    yy, xx = np.mgrid[-1:1:270j, -1:1:480j].astype(np.float32)
    y0, x0 = {
        "portrait": (-0.11, -0.19),
        "display": (-0.11, -0.05),
        "counter": (0.0, 0.0),
        "exam": (0, -0.08),
    }.get(name, (0, 0))
    dist = (xx - x0) ** 2 + 0.81 * (yy - y0) ** 2
    strength = 0.32 if name in STATION else 0.22
    if name in quiet:
        strength = 0.078
    if name == "silence":
        strength = 0.15
    if name in ("desks", "abacus"):
        strength = 0.36
    mask = 1.0 - np.minimum(0.58, strength * dist**1.3)
    if name in DUSK:
        mask *= 1 - 0.15 * np.clip((-yy - 0.27) * 2, 0, 1)
    if name in ("abacus", "desks"):
        mask *= 1 - 0.24 * np.clip((yy - 0.32) * 2, 0, 1)
    return cv.resize(np.clip(mask * 255, 0, 255).astype(np.uint8), (W, H), interpolation=cv.INTER_LINEAR)


def grade(im, name, n):
    f = n / LENGTH[name]
    mono = cv.cvtColor(im, cv.COLOR_BGR2GRAY)
    sat = 0.76
    if name in DUSK:
        sat = 0.95
    if name in STATION:
        sat = 0.68
    if name in ("abacus", "desks"):
        sat = 0.41
    if name in quiet:
        sat = 0.94
    im = cv.addWeighted(im, sat, cv.cvtColor(mono, cv.COLOR_GRAY2BGR), 1 - sat, 0)
    im = cv.LUT(im, film(name))
    if name not in quiet:
        # Keep small light sources warm, with a wider horizontal flare in the tunnel.
        small = cv.resize(im, (W // 6, H // 6), interpolation=cv.INTER_AREA)
        bright = cv.subtract(small, (155, 165, 161, 0))
        glow = cv.GaussianBlur(bright, (0, 0), 3.7)
        if name in ("beam", "approach"):
            streak = cv.GaussianBlur(bright, (0, 0), 16, sigmaY=1.6)
            glow = cv.addWeighted(glow, 0.59, streak, 0.76, 0)
        im = cv.addWeighted(im, 1.0, cv.resize(glow, (W, H)), 0.42 if name in STATION else 0.21, 0)
    if name in ("wait", "display", "portrait", "beam", "desks", "abacus", "counter"):
        # Fall off outside the in-focus plane. The face, sign and exam stay sharp.
        matte = cv.subtract(np.full((H, W), 180, np.uint8), optics(name))
        matte = cv.convertScaleAbs(matte, alpha=1.95)
        blur = cv.GaussianBlur(im, (0, 0), 2.52)
        im = cv.add(im, cv.multiply(cv.subtract(blur, im), cv.merge([matte] * 3), scale=1 / 255))
        im = cv.subtract(im, cv.multiply(cv.subtract(im, blur), cv.merge([matte] * 3), scale=1 / 255))
    if name in ("sprint", "race", "tube", "horizon", "reveal", "desks", "entry", "atrium"):
        # Radial shutter, less than four pixels at the extreme edges.
        spread = {"tube": 7, "desks": 6, "sprint": round(2 + f * 3)}.get(name, 3)
        if spread:
            push = cv.resize(im[spread:-spread, spread:-spread], (W, H))
            im = cv.addWeighted(im, 0.83, push, 0.17, 0)
    mask = optics(name)
    if name in (
        "wait",
        "portrait",
        "race",
        "sprint",
        "entry",
        "beam",
        "abacus",
        "counter",
        "opening",
        "silence",
        "desks",
        "tube",
        "reveal",
    ):
        ramp = np.interp(np.arange(H), [0, 758, 950, H], [1, 1, 0.54, 0.52])
        mask = cv.multiply(mask, cv.repeat((ramp * 255).astype(np.uint8)[:, None], 1, W), scale=1 / 255)
    im = cv.multiply(im, cv.merge([mask] * 3), scale=1 / 255)
    if name == "opening" and n >= 28:
        im = cv.convertScaleAbs(im, alpha=(36 - n) / 9)
    if name == "horizon" and n >= 38:
        im = cv.convertScaleAbs(im, alpha=1 - 0.14 * (n - 37))
    if name == "desks" and n >= 28:
        im = cv.convertScaleAbs(im, alpha=1 - 0.18 * (n - 27))
    if name == "sprint" and n < 24:
        # The tilt after the launch motivates the wide view.
        crop = int(44 * (1 - n / 24) ** 2)
        if crop:
            im = cv.resize(im[crop:-crop, 2 * crop : -2 * crop], (W, H))
    if name == "counter" and n >= CHANGE - START[name]:
        # A restrained punch-in on the exact update. Let the zero hang there.
        crop = int(25 + 8 * (n - 22) / 29)
        im = cv.resize(im[crop:-crop, round(1.777 * crop) : -round(1.777 * crop)], (W, H))
    return im


def process(name, n):
    # Do not let a cached end card leak a stale address into another release.
    if name == "now" and n >= 12:
        return card("now", n)
    im = cv.imread(str(source(name, n)), cv.IMREAD_COLOR)
    if im is None or im.shape != (H, W, 3):
        raise ValueError((name, n, "not a 1080p source"))
    if name in CARDS:
        return im
    im = grade(im, name, n)
    return subtitles(im, START[name] + n)


def srt(output):
    from edit import ACCESS

    def ts(n):
        secs, ms = divmod(round(n * 1000 / FPS), 1000)
        return f"00:00:{secs:02},{ms:03}"

    output.write_text(
        "\n\n".join(f"{i}\n{ts(a)} --> {ts(b)}\n{text}" for i, (a, b, text) in enumerate(ACCESS, 1)) + "\n"
    )


def render(dest, proof=False, wait=False):
    if not GAME_URL and not proof:
        raise ValueError("Set GAME_URL to release. Use --proof to see the explicit placeholder.")
    destination = Path(dest)
    destination.parent.mkdir(exist_ok=True, parents=True)
    if not wait:
        for name, length in SHOTS:
            for i in range(length):
                if not source(name, i).is_file():
                    raise FileNotFoundError(source(name, i))
    info = (
        "On Time | Garching Campus Simulator | In-engine cinematic. Original score. Synthetic narration. "
        + CREDIT
    )
    if proof:
        info += " | Pre-release proof. The public URL has not been supplied."
    cmd = [
        "ffmpeg",
        "-y",
        "-loglevel",
        "error",
        "-xerror",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "bgr24",
        "-s",
        "1920x1080",
        "-r",
        str(FPS),
        "-i",
        "pipe:0",
        "-i",
        str(MIX / "print.wav"),
        "-vf",
        "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,noise=alls=1:allf=t+u:enable=between(n\\,72\\,279)+between(n\\,384\\,867)",
        "-color_primaries",
        "bt709",
        "-colorspace",
        "bt709",
        "-color_trc",
        "bt709",
        "-c:v",
        "libx264",
        "-preset",
        "fast",
        "-crf",
        "15",
        "-threads",
        "4",
        "-g",
        "48",
        "-force_key_frames",
        keyframes(),
        "-c:a",
        "aac",
        "-b:a",
        "256k",
        "-movflags",
        "+faststart",
        "-metadata",
        "title=ON TIME | Garching Campus Simulator",
        "-metadata",
        "comment=" + info,
        str(destination),
    ]
    with sp.Popen(cmd, stdin=sp.PIPE) as encoder:
        for name, length in SHOTS:
            print(name, length, flush=True)
            for i in range(length):
                if wait and i == 0:
                    last = source(name, length - 1)
                    if not last.exists():
                        begin = time.monotonic()
                        while not last.exists():
                            if time.monotonic() - begin > 1800:
                                raise FileNotFoundError(last)
                            time.sleep(2)
                        time.sleep(0.25)
                frame = process(name, i)
                encoder.stdin.write(memoryview(frame))
        encoder.stdin.close()
        if encoder.wait():
            raise sp.CalledProcessError(encoder.returncode, cmd)
    srt(destination.with_suffix(".en.srt"))


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("destination")
    p.add_argument("--proof", action="store_true")
    p.add_argument(
        "--wait-for-camera",
        action="store_true",
        help="Start the edit while the camera unit records later scenes.",
    )
    args = p.parse_args()
    render(args.destination, args.proof, args.wait_for_camera)
