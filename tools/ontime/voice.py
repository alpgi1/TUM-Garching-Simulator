"""Generate dry, separate takes. No web service or key required."""

import argparse
from pathlib import Path

import numpy as np
import onnxruntime as rt
import soundfile as sf
from kokoro_onnx import Kokoro

# (dialogue, pace, optional phoneme override)
TAKES = {
    "year": ("In twenty twenty-six.", 0.77, None),
    "one": ("One student...", 0.79, None),
    "dared": ("Dared to do the impossible.", 0.80, None),
    "get": ("Get to Garching.", 0.813, "ɡɛt tə ɡˈɑːɹçɪŋ."),
    "time": ("Get there, on time.", 0.8, None),
    "world": ("Explore a world you thought you knew.", 0.84, None),
    "defy": ("Defy the laws of physics.", 0.85, None),
    "face": ("And face your greatest fears.", 0.79, None),
    "finally": ("And finally...", 0.75, None),
    "seat": ("And finally... find a seat.", 0.835, None),
    "dont": ("Or don't.", 0.81, None),
    "live": ("Actually, it's live right now.", 1.03, "ˈæktʃuəli, ɪts lˈaɪv ɹˈaɪt nˈaʊ."),
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("work", type=Path)
    parser.add_argument("lines", nargs="*")
    args = parser.parse_args()
    src, dest = args.work / "source", args.work / "voice"
    dest.mkdir(exist_ok=True, parents=True)
    opt = rt.SessionOptions()
    opt.intra_op_num_threads = 2
    session = rt.InferenceSession(str(src / "kokoro-v1.0.onnx"), opt, providers=["CPUExecutionProvider"])
    speech = Kokoro.from_session(session, str(src / "voices-v1.0.bin"))
    for key in args.lines or TAKES.keys():
        words, speed, phonemes = TAKES[key]
        mix = {"live": 0.08, "get": 0.24}.get(key, 0.34)
        speaker = (1 - mix) * speech.get_voice_style("am_michael") + mix * speech.get_voice_style("am_onyx")
        pcm, rate = speech.create(phonemes or words, speaker, speed=speed, is_phonemes=bool(phonemes))
        # Trim the pickup words at a breath to preserve natural word onsets.
        pcm = pcm[round(rate * {"time": 0.785, "seat": 1.035}.get(key, 0)) :]
        i = np.where(np.abs(pcm) > 0.005)[0]
        pcm = pcm[max(0, i[0] - 480) : i[-1] + 1500]
        sf.write(dest / (key + ".wav"), pcm, rate, subtype="PCM_24")
        print(key, round(len(pcm) / rate, 3), flush=True)


if __name__ == "__main__":
    main()
