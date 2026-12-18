"""Prepare the two licensed location effects if the editor didn't supply their own."""

import hashlib
import subprocess

import soundfile as sf
from scipy.signal import resample_poly
from timeline import HZ, OUT, asset

SOURCES = {
    # TheWah, https://freesound.org/s/98676/ (CC0), first cough only
    "cough": (
        "98/98676_1657980",
        "11fb906e4d1bd7d05e85d18de1cae183436a9ae26da13b727d2d99ab22632513",
        0.769,
        1.037,
        1.0,
    ),
    # zembacraftworks, https://freesound.org/s/428338/ (CC0), one pen stroke
    "marker": (
        "428/428338_8617763",
        "225199861fda3b6404fc7f5c943f48badb796e5834ff7a6492e1e2b641b27896",
        1.403,
        1.688,
        0.62,
    ),
}


def get():
    OUT.mkdir(exist_ok=True, parents=True)
    for key, (item, digest, lo, hi, rate) in SOURCES.items():
        dest = asset(key)
        if dest.is_file():
            continue
        src = OUT / (key + ".mp3")
        if not src.exists():
            subprocess.run(
                [
                    "curl",
                    "--fail",
                    "--location",
                    "--retry",
                    "2",
                    "-o",
                    str(src),
                    "https://cdn.freesound.org/previews/" + item + "-hq.mp3",
                ],
                check=True,
            )
        if hashlib.sha256(src.read_bytes()).hexdigest() != digest:
            raise ValueError("Source changed: " + key)
        x, r = sf.read(src, always_2d=True)
        cut = x[round(lo * r) : round(hi * r)].mean(axis=1)
        dest.parent.mkdir(exist_ok=True, parents=True)
        sf.write(dest, resample_poly(cut, HZ, round(r * rate)), HZ, subtype="PCM_24")
        print(dest, len(x) / r, "s before trim")


if __name__ == "__main__":
    get()
