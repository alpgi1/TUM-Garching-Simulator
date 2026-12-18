"""Render a 720p review or 1080p proof/master from the same edit and mix."""

import argparse
import json
import subprocess as sp
from pathlib import Path

import cv2 as cv
from art import CREDIT, caption_track
from picture import print_path, process
from timeline import (
    DATE,
    DISPLAY_URL,
    FPS,
    GAME_URL,
    LETTERS,
    OUT,
    PASS,
    TOTAL,
    ZERO,
    F,
    L,
    asset,
    cues,
    mix_key,
)


def stamp(n, ass=False):
    # The ASS boundary is halfway between the two adjacent frame timestamps.
    v = round((n - (0.5 if ass else 0)) * 1000 / FPS)
    x, y = divmod(v, 60000)
    if ass:
        return f"0:{x:02}:{y // 1000:02}.{y % 1000 // 10:02}"
    return f"00:{x:02}:{y // 1000:02},{y % 1000:03}"


def captions(dst):
    full = list(caption_track(False))
    srt = "\n".join(f"{i}\n{stamp(a)} --> {stamp(b)}\n{line}\n" for i, (a, b, line) in enumerate(full, 1))
    dst.with_suffix(".en.srt").write_text(srt)
    lines = """[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Film,Open Sans,78,&H00F9F9F7,&H00FFFFFF,&H39000000,&H69000000,-1,0,0,0,100,100,0,0,1,3.3,3,2,88,88,108,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    for a, b, line in caption_track():
        # Avoid the laptop action strip and the lower legend on the MW sign.
        if F["vigil"] + 70 <= a < F["void"]:
            line = r"{\an2\pos(960,793)}" + line
        if F["counter"] - 2 <= a < F["empty"]:
            line = r"{\an2\pos(485,954)}" + line
        lines += f"Dialogue: 0,{stamp(a, True)},{stamp(b, True)},Film,,0,0,0,,{line}\n"
    (OUT / "type.ass").write_text(lines)


def export(dst, preview, release, end):
    duration = F[end] if end else TOTAL
    if not 62 * FPS <= TOTAL <= 70 * FPS or L["live"] < 2.5 * FPS:
        raise ValueError("Invalid duration")
    if release and (
        preview
        or end
        or not GAME_URL
        or not all(asset(k).exists() for k in [*[r[0] for r in cues()], "cough", "marker"])
    ):
        raise ValueError("A release needs a complete picture, recordings and confirmed HTTPS URL")
    manifest = json.loads((OUT / "cue-sheet.json").read_text())
    if release and (
        manifest["missing"]
        or manifest["url"] != GAME_URL
        or (OUT / "mix/ready.txt").read_text() != mix_key()
    ):
        raise ValueError("Rebuild the mix for release")
    aud = OUT / "mix/print.wav"
    dst = dst.absolute()
    dst.parent.mkdir(exist_ok=True, parents=True)
    captions(dst)
    if not end:
        # Always reprint mutable end copy, even on a cached conform.
        cv.imwrite(str(print_path("live", 0)), process("live", 0), [cv.IMWRITE_JPEG_QUALITY, 99])
    frames = [print_path(name, i) for name in F if F[name] < duration for i in range(L[name])]
    for f in frames:
        if not f.exists():
            raise FileNotFoundError(f)
    assert len(frames) == duration
    keys = {
        *F.values(),
        F["code"] + PASS,
        F["counter"] + ZERO,
        F["date"] + DATE,
        *[F["letters"] + n for n in LETTERS],
    }
    marks = ",".join(f"{k / FPS:.6f}" for k in sorted(keys) if k < duration)
    size = "1280:720" if preview else "1920:1080"
    filters = f"scale={size}:flags=lanczos:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,ass=type.ass,setsar=1"
    info = (
        ("Official release" if release else "Review cut • pending final voice recordings or public URL")
        + " | Alternative Transportation | "
        + CREDIT
    )
    cmd = [
        "ffmpeg",
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-xerror",
        "-threads",
        "2",
        "-f",
        "image2pipe",
        "-framerate",
        str(FPS),
        "-vcodec",
        "mjpeg",
        "-i",
        "pipe:0",
        "-i",
        str(aud),
        "-t",
        str(duration / FPS),
        "-filter_threads",
        "2",
        "-vf",
        filters,
        "-colorspace",
        "bt709",
        "-color_trc",
        "bt709",
        "-color_primaries",
        "bt709",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast" if preview else "fast",
        "-threads",
        "3",
        "-crf",
        "19" if preview else "15",
        "-g",
        "48",
        "-force_key_frames",
        marks,
        "-c:a",
        "aac",
        "-b:a",
        "256k",
        "-ar",
        "48000",
        "-movflags",
        "+faststart",
        "-metadata",
        "title=Garching Campus Simulator • Alternative Transportation",
        "-metadata",
        "comment=" + info,
        str(dst),
    ]
    with sp.Popen(cmd, cwd=OUT, stdin=sp.PIPE) as encoder:
        for i, path in enumerate(frames):
            if i in F.values():
                print(path.parent.name, flush=True)
            encoder.stdin.write(path.read_bytes())
        encoder.stdin.close()
        if encoder.wait():
            raise RuntimeError("Encoder failure")
    print(dst, DISPLAY_URL, flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path)
    parser.add_argument("--preview", action="store_true")
    parser.add_argument("--release", action="store_true")
    parser.add_argument("--end", choices=list(F))
    args = parser.parse_args()
    export(args.destination, args.preview, args.release, args.end)
