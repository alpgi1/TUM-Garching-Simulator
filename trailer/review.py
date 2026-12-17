"""Package a self-contained Turkish review player with selectable dialogue slots."""

import argparse
import base64
import html
import json
import re
from pathlib import Path

from timeline import FPS, OUT, F, asset

chapters = [
    ("black", "U6"),
    ("year", "İmkânsız görev"),
    ("cancel", "İptal"),
    ("blast", "Kampüs"),
    ("approachLab", "PGdP"),
    ("entry", "MW 2001"),
    ("reveal", "Garching"),
    ("date", "2027"),
]


def lines():
    sheet = Path(__file__).with_name("recordings.txt").read_text()
    texts = re.findall(r"^\d{2}   (.+)$", sheet, re.MULTILINE)
    return {
        **{f"n{n + 1:02}": s for n, s in enumerate(texts[:14])},
        **{f"a{n + 1:02}": s for n, s in enumerate(texts[14:])},
        "end": "Actually, it’s live right now.",
    }


def review(movie, target):
    table = json.loads((OUT / "cue-sheet.json").read_text())
    words = lines()
    cards = []
    labels = {"n": "Anlatıcı", "a": "Anons", "e": "Final"}
    for line in table["dialogue"]:
        k = line["key"]
        duration = line["end"] - line["at"]
        at = line["at"]
        state = "Bekleniyor" if line["placeholder"] else "Kayıt var"
        cards.append(f"""<button data-at="{at}" data-end="{line["end"]}">
        <span><b>{int(at // 60):02}:{at % 60:05.2f}</b>　{labels[k[0]]} {k[1:] if k != "end" else ""} <em>{duration:.2f} sn</em></span>
        <strong lang="{"de" if k.startswith("a") else "en"}">{html.escape(words[k])}</strong>
        <small>{html.escape(asset(k).name)} · {state}</small></button>""")
    nav = "".join(
        f'<button data-at="{F[k] / FPS}">{i:02}　{label}</button>'
        for i, (k, label) in enumerate(chapters, 1)
    )
    template = Path(__file__).with_name("review.html").read_text()
    page = template.replace("<!--lines-->", "".join(cards)).replace("<!--chapters-->", nav)
    page = page.replace("NUMBER_MISSING", str(len(table["missing"]))).replace(
        "TIME_TOTAL", f"{table['seconds']:.2f}"
    )
    page = page.replace("FILM_DATA", base64.b64encode(movie.read_bytes()).decode("ascii"))
    target.write_text(page)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("movie", type=Path)
    parser.add_argument("target", type=Path)
    args = parser.parse_args()
    review(args.movie, args.target)
