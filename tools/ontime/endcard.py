"""Replace only the final locked-off URL shot in an existing On Time export.

The first 1,006 frames and the entire stereo track are stream copies. This
works without the original game capture, orchestra, model or voice clips.
"""

import argparse
import json
import subprocess as sp
import tempfile
from pathlib import Path
from urllib.parse import urlsplit

from design import CREDIT, card
from edit import COUNT, FPS, GAME_URL, STRIKE

CUT = STRIKE + 12


def probe(path):
    data = json.loads(
        sp.check_output(
            [
                "ffprobe",
                "-v",
                "error",
                "-select_streams",
                "v",
                "-show_packets",
                "-show_entries",
                "packet=pts_time,flags",
                "-of",
                "json",
                str(path),
            ]
        )
    )["packets"]
    assert len(data) == COUNT
    for i, packet in enumerate(data):
        frame = round(float(packet["pts_time"]) * FPS)
        if i == CUT:
            assert frame == CUT and "K" in packet["flags"], (
                "Use a proof with the original closed GOP at the end card."
            )
        assert (i < CUT) == (frame < CUT)


def readdress(src, dest, proof=False):
    if not proof:
        url = urlsplit(GAME_URL)
        if not url.hostname or url.username or url.password or url.scheme != "https":
            raise ValueError("Set GAME_URL to the verified public HTTPS address of the deployed game.")
    if src.resolve() == dest.resolve():
        raise ValueError("Choose a different file to preserve your original.")
    probe(src)
    ff = ["ffmpeg", "-loglevel", "error", "-y", "-xerror"]
    with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
        tmp = Path(tmp)
        sp.run(
            ff
            + ["-i", str(src), "-map", "0:v", "-c:v", "copy", "-frames:v", str(CUT), str(tmp / "head.mp4")],
            check=True,
        )
        im = card("now", 12)
        sp.run(
            ff
            + [
                "-f",
                "rawvideo",
                "-s",
                "1920x1080",
                "-pix_fmt",
                "bgr24",
                "-framerate",
                str(FPS),
                "-i",
                "pipe:0",
                "-vf",
                "loop=loop=-1:size=1:start=0,setpts=N/(24*TB),scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
                "-c:v",
                "libx264",
                "-preset",
                "fast",
                "-threads",
                "3",
                "-crf",
                "15",
                "-frames:v",
                str(COUNT - CUT),
                "-color_primaries",
                "bt709",
                "-color_trc",
                "bt709",
                "-colorspace",
                "bt709",
                str(tmp / "tail.mp4"),
            ],
            input=im.tobytes(),
            check=True,
        )
        (tmp / "join.txt").write_text(f"file head.mp4\nduration {CUT / FPS:.8f}\nfile tail.mp4\n")
        info = "On Time | Garching Campus Simulator | Original score. Synthetic narration. " + CREDIT
        if proof:
            info += " | Pre-release proof."
        sp.run(
            ff
            + [
                "-f",
                "concat",
                "-i",
                str(tmp / "join.txt"),
                "-i",
                str(src),
                "-map",
                "0:v:0",
                "-map",
                "1:a:0",
                "-c",
                "copy",
                "-movflags",
                "+faststart",
                "-metadata",
                "title=ON TIME | Garching Campus Simulator",
                "-metadata",
                "comment=" + info,
                str(tmp / "delivery.mp4"),
            ],
            check=True,
        )
        probe(tmp / "delivery.mp4")
        (tmp / "delivery.mp4").replace(dest)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    parser.add_argument("--proof", action="store_true")
    arg = parser.parse_args()
    readdress(arg.source, arg.destination, arg.proof)
