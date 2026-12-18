"""Fetch the original instrument sounds, typeface and optional local narrator."""

import argparse
import concurrent.futures
import hashlib
import subprocess as sp
import urllib.parse
from pathlib import Path

SAMPLES = {
    "tuba": "Brass/Tuba/sus/Tuba3_sus_D#1_v3_rr1_Mid.wav",
    "bone": "Brass/Tenor Trombone/sus/tenortbn_sus_D2_v3_1.wav",
    "horn": "Brass/F Horn/sus/MOHorn_sus_D2_v4_1.wav",
    "high": "Brass/F Horn/sus/MOHorn_sus_A2_v3_1.wav",
    "trumpet": "Brass/Trumpet/sus/Sum_SHTrumpet_sus_D4_v3_rr1.wav",
    "cello": "Strings/Cello Section/susvib/susvib_D2_v3_1.wav",
    "chop1": "Strings/Cello Section/spic/spic_D2_v2_RR1.wav",
    "chop2": "Strings/Cello Section/spic/spic_D2_v2_RR2.wav",
    "viola": "Strings/Viola Section/spic/Violas_spic_D3_v2_rr1.wav",
    "violins": "Strings/Violin Section/susVib/VlnEns_susVib_D3_v2.wav",
    "trem": "Strings/Violin Section/Trem/VlnEns_Trem_D3_v2.wav",
    "spic": "Strings/Violin Section/Spic/VlnEns_Spic_D3_v2_rr1.wav",
    "bass": "Percussion/BDrumNewhit_v7_rr1_Sum.wav",
    "snare": "Percussion/Snare2-HitSN_v9_rr1_Sum.wav",
    "timpani": "Percussion/Timpani/Timpani1_Hit_v3_rr1_Sum.wav",
    "roll": "Percussion/Timpani/Rolls/Timpani1_Roll_v5_rr1_Sum.wav",
    "crash": "Percussion/cymbal-crash1_ff_rr2.wav",
    "swish": "Percussion/susCymb1-hit_fff_rr1.wav",
    "scrape": "Percussion/gongscrape_mf.wav",
}
VSCO = "https://raw.githubusercontent.com/sgossner/VSCO-2-CE/440300901dfe9275fd84e0b7763af1f8443ae62e/"
MODELS = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
CHECKS = {
    "voices-v1.0.bin": "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d",
    "kokoro-v1.0.onnx": "7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5",
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("work", type=Path)
    parser.add_argument("--tts", action="store_true")
    args = parser.parse_args()
    folder = args.work / "source"
    folder.mkdir(exist_ok=True, parents=True)
    links = {i + ".wav": VSCO + urllib.parse.quote(p) for i, p in SAMPLES.items()}
    links["Anton-Regular.ttf"] = (
        "https://raw.githubusercontent.com/google/fonts/main/ofl/anton/Anton-Regular.ttf"
    )
    links["keys.zip"] = "https://opengameart.org/sites/default/files/unicae_games_keyboard_soundpack_1_0.zip"
    links["pen.zip"] = "https://opengameart.org/sites/default/files/pencil.zip"
    if args.tts:
        links.update({n: MODELS + n for n in CHECKS})

    def fetch(n):
        dst = folder / n
        if not dst.exists():
            temp = dst.with_suffix(dst.suffix + ".part")
            sp.run(["curl", "-fsSL", "--retry", "2", links[n], "-o", str(temp)], check=True)
            temp.replace(dst)
        if n in CHECKS and hashlib.sha256(dst.read_bytes()).hexdigest() != CHECKS[n]:
            raise ValueError(n + " checksum mismatch")
        print(n, dst.stat().st_size, flush=True)

    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        list(pool.map(fetch, links))


if __name__ == "__main__":
    main()
