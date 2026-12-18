"""Graphics for the U6 inserts, release interruption and computer lab."""

import math
import os
from functools import lru_cache

import cv2 as cv
import numpy as np
from timeline import DATE, DELAY, DISPLAY_URL, LETTERS, SPLIT, TAKES, F, H, L, W, cues

# isort: split
from design import (
    CREDIT,
    DISPLAY,
    FONT,
    air,
    draw,
    ease,
    flat,
    glyphs,
    metal,
    strike,
    submask,
)

CARDS = {"black", "void", "year", "get", "time", "letters", "title", "date", "strike", "live"}


def black():
    return np.zeros((H, W, 3), np.uint8)


def card(name, n):
    q = n / max(1, L[name] - 1)
    if name in ("black", "void"):
        return black()
    if name == "live":
        im = black()
        flat(im, "Actually, it’s live right now.", 64, 373, face="Regular")
        flat(im, DISPLAY_URL, 126, 548, rgb=(251, 239, 211), maxwidth=1630)
        if os.getenv("LAUNCH_CONTROLS") == "1":
            flat(im, "Hold X to swing   ·   Press O to play together", 48, 715, face="Semibold", rgb=(199, 204, 209))
        else:
            flat(im, "Play it in your browser.", 47, 722, face="Semibold", rgb=(195, 201, 206))
        return im
    if name in ("date", "strike"):
        t = n if name == "date" else L["date"]
        q = min(t / L["date"], 1)
        im = air(t, q, 0.35)
        flat(im, "COMING SOON", 82, 312, 24, alpha=ease(t / 9))
        if t >= DATE:
            metal(im, "2027", 703 + 1.72 * (t - DATE), 623, 23, q, hero=True)
        if name == "strike":
            strike(im, n)
        return im
    im = air(n, q, 1.23 if name == "title" else 0.66)
    if name == "letters":
        # Accumulate real glyphs, including the lowercase d, without reflowing.
        im[:, :, 2] = cv.addWeighted(im[:, :, 2], 1.63, im[:, :, 0], 0.32, 0)
        glyph = [glyphs(ch, DISPLAY, 386, 0) for ch in "PGdP"]
        space = 44
        x = (W - sum(g.shape[1] for g in glyph) - 3 * space) / 2
        for g, i in zip(glyph, LETTERS):
            h, w = g.shape
            if n >= i:
                f = ease((n - i) / 6)
                m = cv.resize(g, (int(w * (1.064 - 0.064 * f)), int(h * (1.064 - 0.064 * f))))
                draw(
                    im,
                    m,
                    (x + w / 2, 598 - h / 2),
                    np.float32((170 + f * 48, 203 + f * 19, 254 - f * 21)),
                )
            x += w + space
        if n >= LETTERS[-1]:
            flat(
                im,
                "Grundlagenpraktikum Programmierung",
                57,
                734,
                4,
                alpha=0.58 + 0.42 * ease((n - LETTERS[-1]) / 3),
            )
    if name == "title":
        metal(im, "GARCHING", 1503 + 134 * q, 453, 14 + 10 * q, q, hero=True)
        flat(
            im,
            "CAMPUS SIMULATOR",
            81,
            725,
            round(24 + 2 * q),
            rgb=(235, 215, 182),
            alpha=ease((n + 1) / 9),
        )
        flat(im, CREDIT, 23, 1016, face="Semibold", rgb=(186, 189, 190))
        if n >= L[name] - 6:
            im = cv.convertScaleAbs(im, alpha=ease((L[name] - n - 1) / 6))
    if name == "year":
        metal(im, "IN 2026", 1140 + 169 * q, 521, 27 + 11 * q, q, hero=True)
        im = cv.convertScaleAbs(im, alpha=0.28 + 0.72 * ease(n / 6))
    if name == "get":
        metal(im, "GET TO GARCHING", 1490 + 153 * q, 516, 14 + 6 * q, q, hero=True)
    if name == "time":
        metal(im, "ON TIME.", 1480 + 172 * q, 505, 15 + 6 * q, q, hero=True)
    return im


@lru_cache(maxsize=5)
def board(delay):
    # Replace the raster on the actual recorded board. Rebuild the clock at insert
    # resolution so the second hand and minute marks survive the macro lens.
    im = cv.imread(str(TAKES / "board/0000.jpg"))
    cv.rectangle(im, (133, 305), (1854, 783), (32, 20, 8), -1)
    cv.rectangle(im, (556, 317), (1820, 768), (21, 13, 4), -1)
    cv.rectangle(im, (561, 322), (1815, 762), (99, 49, 15), -1)

    def line(txt, size, x, y, w, c=(245, 244, 227), face="Bold"):
        m = glyphs(txt, FONT + face + ".ttf", size, 0)
        if m.shape[1] > w:
            m = cv.resize(m, (w, round(m.shape[0] * w / m.shape[1])), interpolation=cv.INTER_AREA)
        draw(im, m, (x + m.shape[1] / 2, y), np.float32(c))

    if delay < 0:
        line("U6", 140, 613, 437, 213, (255, 206, 148))
        line("Garching-Forschungszentrum", 63, 862, 444, 903)
        line("FÄLLT AUS", 178, 620, 635, 1120, (91, 201, 255), "ExtraBold")
    else:
        line("U6", 140, 610, 430, 207, (255, 220, 150))
        line("Garching-", 109, 845, 432, 680)
        line("Forschungszentrum", 91, 606, 558, 1172)
        cv.line(im, (606, 621), (1769, 621), (172, 99, 53), 2)
        line("über Fröttmaning", 58, 612, 688, 654, (248, 225, 206), "Semibold")
        line(str(delay) + " min", 110, 1374, 689, 396, (117, 219, 255))
    im[324:763:4, 562:1816] = cv.convertScaleAbs(im[324:763:4, 562:1816], alpha=0.907)
    return im


@lru_cache(maxsize=12)
def clock(second):
    s = 1120
    c = s // 2
    img = np.empty((s, s, 3), np.uint8)
    img[:] = (32, 20, 8)
    for r, bgr in [(550, (17, 11, 7)), (526, (101, 86, 65)), (514, (220, 235, 241))]:
        cv.circle(img, (c, c), r, bgr, -1, cv.LINE_AA)

    def hand(t, r, r0, w, color=(36, 25, 13)):
        a = t * math.pi / 30

        def point(radius):
            return (round(c + radius * math.sin(a)), round(c - radius * math.cos(a)))

        cv.line(img, point(r0), point(r), color, w, cv.LINE_AA)

    for i in range(60):
        hand(i, 489, 410 if i % 5 == 0 else 452, 30 if i % 5 == 0 else 11)
    hand(44.73, 297, -54, 53)
    hand(57, 425, -66, 31)
    hand(second, 402, -110, 12, (30, 48, 191))
    cv.circle(img, (c, c), 30, (25, 36, 168), -1, cv.LINE_AA)
    return img


def transit(name, n):
    q = n / (L[name] - 1)
    delay = (
        (2, 8, 23)[sum(n >= i for i in DELAY) - 1]
        if name == "delay"
        else (-1 if name == "cancel" and n >= 12 else 23)
    )
    sec = 45 + (F[name] + n) // 24
    dial = clock(sec)
    if name in ("clock", "tick"):
        k = 0.95 + 0.08 * q if name == "clock" else 1.38 + 0.18 * q
        matrix = np.float32([[k, 0, 952 - 560 * k + 65 * q], [0, k, 541 - 560 * k + 33 * q]])
        return cv.warpAffine(dial, matrix, (W, H), borderMode=cv.BORDER_REPLICATE)
    im = board(delay).copy()
    im[340:746, 134:540] = cv.resize(dial, (406, 406), interpolation=cv.INTER_AREA)
    s = 0.918 + 0.075 * q if name == "delay" else 0.972 + 0.046 * q
    # Lens pull in front of the fixed overhead fitting. Keep both clamps inside the frame.
    s = max(1.012, s + 0.085)
    mat = cv.getRotationMatrix2D((969, 543), -0.65 + 0.71 * q, s)
    mat[0, 2] -= 28 * q
    return cv.warpAffine(im, mat, (W, H), borderMode=cv.BORDER_REFLECT_101)


def caption_track(burn=True):
    for key, a, b, text in cues():
        if burn and key in ("n01", "n12", "end"):
            continue
        if key == "n03" and burn:
            a = F["time"] - 4
        if "|" in text:
            x, y = text.split("|")
            yield a, SPLIT[key], x
            yield SPLIT[key], b, y
        else:
            yield a, b, text


def subtitle(im, n):
    for a, b, line in caption_track():
        if a <= n < b:
            mask, shade = submask(line)
            y = 939
            draw(im, shade, (960, y + 3), np.float32(0))
            draw(im, mask, (960, y), np.float32(252))
            break
    return im
