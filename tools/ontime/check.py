"""Decode the delivery, test timing and build a visual index of every frame for review."""

import json
import subprocess as sp
import sys
from pathlib import Path

import cv2 as cv
import numpy as np
from design import CARDS, submask
from edit import (
    CAPTIONS,
    CHANGE,
    COUNT,
    DURATION,
    FPS,
    HZ,
    LINES,
    MIX,
    QUIET,
    SHOTS,
    START,
    STRIKE,
    SUBMIT,
    WORK,
    H,
    W,
)


def metadata(path):
    info = json.loads(
        sp.check_output(["ffprobe", "-v", "error", "-show_format", "-show_streams", "-of", "json", str(path)])
    )
    v, a = info["streams"]
    assert [v["width"], v["height"]] == [W, H]
    assert v["codec_name"] == "h264" and v["pix_fmt"] == "yuv420p"
    assert v["avg_frame_rate"] == v["r_frame_rate"] == f"{FPS}/1"
    assert int(v["nb_frames"]) == COUNT and float(v["duration"]) == DURATION
    assert a["channels"] == 2 and a["codec_name"] == "aac" and int(a["sample_rate"]) == HZ
    assert abs(float(a["duration"]) - DURATION) < 0.002
    assert "OpenStreetMap" in info["format"]["tags"]["comment"]
    pts = np.fromstring(
        sp.check_output(
            [
                "ffprobe",
                "-v",
                "error",
                "-select_streams",
                "v",
                "-show_entries",
                "packet=pts_time",
                "-of",
                "csv=p=0",
                str(path),
            ]
        ).decode(),
        sep="\n",
    )
    assert np.max(abs(np.sort(pts) - np.arange(COUNT) / FPS)) < 1e-5
    with path.open("rb") as f:
        header = f.read(160000)
        assert 0 < header.find(b"moov") < header.find(b"mdat")
    for start, end, text in CAPTIONS:
        assert start < end <= COUNT and submask(text)[0].shape[1] < W * 0.91
    assert (COUNT - STRIKE - 12) / FPS >= 2.5
    print(COUNT, "consecutive frames,", DURATION, "seconds. End card held for", (COUNT - STRIKE - 12) / FPS)


def sound(path):
    def decode(file):
        buf = sp.check_output(
            ["ffmpeg", "-v", "error", "-xerror", "-i", str(file), "-vn", "-f", "f32le", "pipe:1"]
        )
        return np.frombuffer(buf, np.float32).reshape(-1, 2)

    # Check the whole cue, including competing sound effects and the music bus.
    # A missing take can otherwise pass a true-peak or silence test.
    voice = decode(MIX / "narration.wav")
    backing = decode(MIX / "score.wav") + decode(MIX / "effects.wav")
    margins = {}
    for key, (start, length, _) in LINES.items():
        window = slice(start * HZ // FPS, (start + length) * HZ // FPS)
        power = np.mean(voice[window] ** 2)
        assert power > 1e-6, "Missing or quiet dialogue in " + key
        ratio = power / max(1e-10, np.mean(backing[window] ** 2))
        margins[key] = round(float(10 * np.log10(ratio)), 1)
        assert margins[key] > 0, "Review competing sound in " + key
    print("Dialogue above backing in dB", margins)
    src = decode(MIX / "print.wav")
    out = decode(path)
    assert np.isfinite(out).all() and np.abs(out).max() < 0.99
    assert abs(len(out) - len(src)) < 1024
    for start, end in QUIET:
        # The 20 ms codec boundary allowance only applies to the compressed copy.
        a = start * HZ // FPS
        b = end * HZ // FPS
        assert np.max(np.abs(src[a:b])) == 0
        measured = np.max(np.abs(out[a + 960 : b - 960]))
        print("quiet", start, end, round(float(measured), 7))
        assert measured < 0.0005
    assert np.corrcoef(src[::9, 0], out[: len(src) : 9, 0])[0, 1] > 0.95
    print("sample peak", 20 * np.log10(abs(out).max()))
    return out


def video(path):
    directory = WORK / path.stem
    directory.mkdir(exist_ok=True, parents=True)
    stream = cv.VideoCapture(str(path))
    cv.setNumThreads(2)
    contact = np.zeros((9 * 72, 8 * 128, 3), np.uint8)
    chosen = sorted(
        {
            0,
            24,
            70,
            CHANGE - 1,
            CHANGE,
            SUBMIT + 8,
            STRIKE + 7,
            STRIKE + 13,
            COUNT - 1,
            *[t + 2 for t in START.values()],
            *[(i + j) // 2 for i, j, _ in CAPTIONS],
        }
    )
    before = None
    for name, length in SHOTS:
        deltas = []
        for i in range(length):
            n = START[name] + i
            ok, frame = stream.read()
            if not ok:
                raise ValueError(f"Failed to decode {n}")
            if n == 0:
                assert frame.max() < 5
            if n in chosen:
                cv.imwrite(
                    str(directory / f"check-{n:04}.jpg"),
                    cv.resize(frame, (640, 360), interpolation=cv.INTER_AREA),
                )
            small = cv.resize(frame, (128, 72), interpolation=cv.INTER_AREA)
            row, col = divmod(n % 72, 8)
            contact[row * 72 : row * 72 + 72, col * 128 : col * 128 + 128] = small
            if n % 72 == 71 or n == COUNT - 1:
                cv.imwrite(str(directory / f"strip-{n // 72:02}.jpg"), contact, [cv.IMWRITE_JPEG_QUALITY, 94])
                contact.fill(0)
            if i > 0:
                deltas.append(float(cv.absdiff(small, before).mean()))
            before = small
        if name not in CARDS and name != "exam":
            d = np.array(deltas)
            print(
                name,
                "motion p50",
                round(float(np.median(d)), 2),
                "largest change",
                np.argmax(d) + 1,
                round(float(d.max()), 2),
                "near still",
                int(np.sum(d < 0.06)),
            )
            assert np.max(d) > 0 and d.max() < 100
    assert not stream.read()[0]
    stream.release()
    print("Inspection frames in", directory)


if __name__ == "__main__":
    target = Path(sys.argv[1])
    metadata(target)
    sound(target)
    video(target)
