"""Decode every picture and sound sample. Produce a contact roll and a machine report."""

import argparse
import json
import subprocess as sp
from pathlib import Path

import cv2 as cv
import numpy as np
import soundfile as sf
from art import caption_track
from sound import measure
from timeline import COUGH, DATE, FPS, HZ, LETTERS, OUT, PASS, TOTAL, ZERO, F, L


def stream(file):
    probe = json.loads(
        sp.check_output(["ffprobe", "-loglevel", "error", "-show_streams", "-of", "json", str(file)])
    )
    v, a = probe["streams"]
    assert v["codec_name"] == "h264" and a["codec_name"] == "aac" and a["channels"] == 2
    w, h = int(v["width"]), int(v["height"])
    assert w / h == 16 / 9 and h >= 720 and int(v["nb_frames"]) == TOTAL
    assert v["avg_frame_rate"] == str(FPS) + "/1"
    assert abs(float(a["duration"]) - TOTAL / FPS) < 0.025
    with open(file, "rb") as f:
        assert b"moov" in f.read(4096)
    return w, h


def soundtrack(file):
    audio = sp.check_output(
        [
            "ffmpeg",
            "-v",
            "error",
            "-xerror",
            "-i",
            str(file),
            "-vn",
            "-ac",
            "2",
            "-ar",
            str(HZ),
            "-f",
            "f32le",
            "-",
        ]
    )
    audio = np.frombuffer(audio, "<f4").reshape(-1, 2)
    loud, peak = measure(audio)
    assert -15.0 <= loud <= -13 and peak < -1, (loud, peak)

    # A tiny guard band excludes codec overlap at the hard stops.
    def silence(a, b):
        x = audio[int((a + 1) * HZ / FPS) : int((b - 1) * HZ / FPS)]
        assert np.max(abs(x)) < 0.00012, (a, b, np.max(abs(x)))

    silence(F["counter"] + ZERO, F["empty"] + COUGH)
    silence(F["reveal"] - 7, F["reveal"])
    silence(F["void"], F["letters"])
    for stem in ["music", "cinema", "movement", "english", "german", "casual"]:
        y, r = sf.read(OUT / "mix" / (stem + ".wav"))
        assert r == HZ and len(y) * FPS == HZ * TOTAL
        assert not y[(F["counter"] + ZERO) * HZ // FPS : F["reveal"] * HZ // FPS].any(), stem
    return loud, peak


def contact(frames, directory, label, cols=4, rows=6):
    for i in range(0, len(frames), cols * rows):
        section = frames[i : i + cols * rows]
        sheet = np.zeros((rows * 161, cols * 272, 3), np.uint8)
        for j, (n, im) in enumerate(section):
            x = j % cols * 272
            y = j // cols * 161
            sheet[y : y + 152, x : x + 270] = im
            cv.putText(
                sheet,
                f"{n}   {n / FPS:.2f}",
                (x + 5, y + 14),
                cv.FONT_HERSHEY_PLAIN,
                0.86,
                (42, 206, 247),
            )
        cv.imwrite(
            str(directory / f"{label}-{i // (cols * rows):02}.jpg"), sheet, [cv.IMWRITE_JPEG_QUALITY, 92]
        )


def picture(file, directory):
    stamps = sp.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-select_streams",
            "v:0",
            "-show_packets",
            "-show_entries",
            "packet=pts_time",
            "-of",
            "csv=p=0",
            str(file),
        ]
    )
    pts = np.sort(np.fromstring(stamps.decode(), sep="\n"))
    assert len(pts) == TOTAL and np.max(abs(pts - np.arange(TOTAL) / FPS)) < 0.000003
    # Decoding the complete edit catches many more errors than checking file metadata.
    cap = cv.VideoCapture(str(file))
    prev = None
    diffs = {}
    still = []
    contact_frames = []
    cuts = {
        *F.values(),
        F["code"] + PASS,
        F["counter"] + ZERO,
        F["date"] + DATE,
        *[F["letters"] + n for n in LETTERS],
    }
    essential = {
        *range(0, TOTAL, 10),
        *[int((a + b) / 2) for a, b, _ in caption_track()],
        *[n + d for n in cuts for d in (-1, 0, 3)],
    }
    for n in range(TOTAL):
        ok, im = cap.read()
        assert ok, n
        small = cv.resize(im, (270, 152), interpolation=cv.INTER_AREA)
        mono = cv.cvtColor(small, cv.COLOR_BGR2GRAY)
        intentional = (
            n < F["clock"] or F["void"] <= n < F["letters"] or F["date"] - 2 <= n <= F["date"] + 1
        )
        if not intentional and mono.max() < 24:
            raise ValueError(f"Black frame {n}")
        if prev is not None:
            diffs[n] = float(np.mean(cv.absdiff(prev, mono)))
        prev = mono
        if F["empty"] <= n < F["reveal"]:
            still.append(mono)
        if n in essential:
            contact_frames.append((n, small))
    assert not cap.read()[0]
    cap.release()
    assert np.abs(np.float32(still[0]) - np.float32(still[-1])).mean() < 1.5
    assert L["live"] >= FPS * 2.5
    contact(contact_frames, directory, "roll")
    return sorted([(round(v, 2), n) for n, v in diffs.items() if n not in cuts], reverse=True)[:14]


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("file", type=Path)
    args = p.parse_args()
    cv.setNumThreads(1)
    folder = OUT / args.file.stem
    folder.mkdir(exist_ok=True, parents=True)
    dims = stream(args.file)
    lufs, tp = soundtrack(args.file)
    print("Loudness", lufs, tp, flush=True)
    jumps = picture(args.file, folder)
    report = {
        "size": dims,
        "frames": TOTAL,
        "duration": TOTAL / FPS,
        "LUFS": lufs,
        "true_peak": tp,
        "url_seconds": L["live"] / FPS,
        "largest_in_shot_changes": jumps,
    }
    print(report)
    (folder / "report.json").write_text(json.dumps(report, indent=2))
