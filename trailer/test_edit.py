"""Checks that run without Chrome, campus assets or real voice recordings."""

import unittest
from pathlib import Path
from unittest.mock import patch

import numpy as np
import sound
import timeline as tl
from art import caption_track
from export import export


class EditTests(unittest.TestCase):
    def test_one_speaker(self):
        previous = -1
        for key, a, b, _ in tl.cues():
            self.assertTrue(previous <= a < b <= tl.TOTAL, key)
            previous = b
        self.assertTrue(62 <= tl.DURATION <= 70)
        self.assertGreaterEqual(tl.L["live"], 2.5 * tl.FPS)
        self.assertEqual(len(tl.F), len(tl.EDL))
        self.assertEqual(len(list(tl.cues())), 20)

    def test_picture_and_caption_boundaries(self):
        captions = list(caption_track())
        self.assertEqual([b for a, b, line in captions if line.endswith("ti—")], [tl.F["cancel"]])
        for a, b, _ in captions:
            self.assertLess(a, b)
            self.assertTrue(b <= tl.F["counter"] + tl.ZERO or a >= tl.F["reveal"])
        self.assertLess(tl.FAIL, tl.TYPE[0])
        self.assertLess(tl.TYPE[1], tl.CLICK)
        self.assertLess(tl.CLICK, tl.PASS)
        self.assertLess(tl.PASS, tl.L["code"])
        self.assertLess(tl.LETTERS[-1], tl.L["letters"])

    def test_capture_coverage(self):
        root = Path(__file__).parent
        present = {"code": set(range(tl.L["code"]))}
        for name in ("takes.txt", "library.txt"):
            for row in (root / name).read_text().splitlines():
                shot, ranges = row.split()
                numbers = set()
                for segment in ranges.split(","):
                    a, _, b = segment.partition("-")
                    numbers.update(range(int(a), int(b or a) + 1))
                present[shot] = numbers
        from art import CARDS
        from picture import inserts

        for name, (shot, start) in tl.SRC.items():
            if name in CARDS or name in inserts:
                continue
            n = 1 if name == "empty" else tl.L[name]
            self.assertTrue(set(range(start, start + n)) <= present[shot], name)

    def test_placeholder_is_blocked_from_release(self):
        with patch("export.GAME_URL", ""), self.assertRaises(ValueError):
            export(Path("blocked.mp4"), False, True, None)

    def test_mixer_isolates_channels(self):
        # A short calibration tone tests routing. It is never written to disk.
        def tone(path):
            seconds = 2.72 if path.stem == "n03" else 0.18
            return np.sin(2 * np.pi * 320 * np.arange(round(seconds * tl.HZ)) / tl.HZ)

        with (
            patch("sound.asset", side_effect=lambda key: Path(key)),
            patch.object(Path, "exists", return_value=True),
            patch("sound.pcm", side_effect=tone),
        ):
            gain = sound.speech()
        self.assertTrue(np.isfinite(gain).all())
        self.assertLess(gain[tl.F["glide"] * tl.HZ // tl.FPS], 0.46)
        for channel in ("english", "german", "casual"):
            x = sound.tracks[channel]
            self.assertGreater(np.max(abs(x)), 0.01)
            self.assertFalse(x[tl.F["empty"] * tl.HZ // tl.FPS : tl.F["reveal"] * tl.HZ // tl.FPS].any())
        narrator = sound.tracks["english"]
        split = tl.F["cancel"] * tl.HZ // tl.FPS
        self.assertTrue(narrator[split - 2048 : split].any())
        self.assertFalse(narrator[split : split + tl.HZ].any())


if __name__ == "__main__":
    unittest.main()
