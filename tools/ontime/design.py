"""Motion typography, subtitles and the graphite strike. All colours in OpenCV BGR."""

import shutil
import sys
from functools import lru_cache

import cv2 as cv
import numpy as np
from edit import (
    CAPTIONS,
    DISPLAY_URL,
    FRAMES,
    LENGTH,
    SOURCE,
    H,
    W,
)
from PIL import Image, ImageDraw, ImageFont

cv.setNumThreads(2)
FONT = "/usr/share/fonts/truetype/open-sans/OpenSans-"
DISPLAY = SOURCE / "Anton-Regular.ttf"
CARDS = ("year", "impossible", "time", "fiction", "title", "date", "now")
rng = np.random.default_rng(6006)
dust = rng.random((195, 6))
yy, xx = np.mgrid[-1:1:270j, -1:1:480j].astype(np.float32)
grain = rng.normal(size=(H, W)).astype(np.float32)
patina = cv.GaussianBlur(grain, (11, 11), 2) * 13 + grain * 3
iron = cv.resize(rng.standard_normal((62, 155)).astype(np.float32), (W, H), interpolation=cv.INTER_CUBIC)
patina += iron * 3.1
CREDIT = "Bayerische Vermessungsverwaltung – www.geodaten.bayern.de (CC BY 4.0, Daten verändert)     ·     © OpenStreetMap contributors (ODbL)"


def ease(q):
    u = np.clip(q, 0.0, 1.0)
    return u * u * (3 - 2 * u)


@lru_cache(maxsize=240)
def glyphs(text, face, px, spacing):
    font = ImageFont.truetype(str(face), px)
    im = Image.new("L", (round(font.getlength(text) + len(text) * spacing + px * 2), px * 2))
    draw = ImageDraw.Draw(im)
    if not spacing:
        draw.text((px // 2, px // 4), text, fill=255, font=font)
    else:
        x = px * 0.5
        for char in text:
            draw.text((round(x), px // 4), char, font=font, fill=255)
            x += font.getlength(char) + spacing
    return np.array(im.crop(im.getbbox()))


def draw(im, alpha, centre, color):
    h, w = alpha.shape
    x, y = round(centre[0] - w / 2), round(centre[1] - h / 2)
    assert x >= 0 and y >= 0 and x + w <= W and y + h <= H, (x, y, w, h)
    region = im[y : y + h, x : x + w]
    fac = alpha[:, :, None].astype(np.float32) * (1 / 255)
    region[:] = np.clip(region * (1 - fac) + fac * color, 0, 255).astype(np.uint8)


def flat(im, text, px, y, tracking=0, rgb=(239, 240, 235), face="Bold", alpha=1, maxwidth=1770):
    mask = glyphs(text, FONT + face + ".ttf", px, tracking)
    if mask.shape[1] > maxwidth:
        mask = cv.resize(
            mask, (maxwidth, round(maxwidth * mask.shape[0] / mask.shape[1])), interpolation=cv.INTER_AREA
        )
    draw(im, mask * alpha, (960, y), np.array(rgb[::-1], np.float32))


def air(n, q, bright=1):
    # Grazing light through distant airborne particles. Most of the field stays black.
    xx0 = xx + 0.15 - 0.34 * q
    cone = np.exp(-3.2 * (xx0 + 0.33 * (yy + 0.45)) ** 2 - 2.7 * (yy + 0.99) ** 2)
    veil = np.exp(-0.9 * xx**2 - 7 * (yy + 0.02) ** 2)
    smoke = cone * 15 + veil * 7 + np.maximum(0, 0.18 - yy) * 0.4
    fog = cv.resize(smoke, (W, H), interpolation=cv.INTER_LINEAR)
    img = np.clip(fog[:, :, None] * np.array([1.37, 1.02, 0.65], np.float32) * bright, 0, 255).astype(
        np.uint8
    )
    for k, (u, v, size, theta, weight, phase) in enumerate(dust):
        x = round((u * W + np.cos(theta * 6.28) * q * 22 * size) % W)
        y = round((v * H - q * (8 + 35 * size)) % H)
        f = (0.18 + 0.82 * weight) * (0.71 + 0.25 * np.sin(phase * 6.28 + q * 3)) * bright
        color = (30 * f, 77 * f, 123 * f) if k % 4 == 0 else (73 * f, 59 * f, 46 * f)
        cv.circle(img, (x, y), int(size**4 * 2), color, -1, cv.LINE_AA)
    return img


def metal(im, text, width, y, track, q, hero=False, gold=False):
    # Subpixel tracking by blending neighbouring high-resolution letter spacings.
    t = int(track)
    a = glyphs(text, DISPLAY, 460, t)
    b = glyphs(text, DISPLAY, 460, t + 1)
    w = round(width)
    h = round(w * a.shape[0] / (a.shape[1] + (track - t) * (b.shape[1] - a.shape[1])))
    mask = cv.addWeighted(
        cv.resize(a, (w, h), interpolation=cv.INTER_AREA),
        1 - (track - t),
        cv.resize(b, (w, h), interpolation=cv.INTER_AREA),
        track - t,
        0,
    )
    x0 = (W - w) // 2
    y0 = round(y - h / 2)
    sy = np.linspace(0, 1, h, dtype=np.float32)[:, None]
    sx = np.linspace(-1, 1, w, dtype=np.float32)[None, :]
    # Dark recessed extrusion with separate rim and bevel facing the overhead key.
    bevel = cv.GaussianBlur(mask, (7, 7), 1.32).astype(np.float32)
    rim = (np.roll(bevel, 2, axis=0) - np.roll(bevel, -2, axis=0)) * (-0.51)
    rim += (np.roll(bevel, 1, axis=1) - np.roll(bevel, -1, axis=1)) * (-0.21)
    slab = patina[y0 : y0 + h, x0 : x0 + w]
    if hero or gold:
        hot = np.exp(-7 * (sx + 0.79 - 1.42 * q + 0.25 * sy) ** 2)
        light = 221 - 98 * sy + 18 * np.sin(sy * 7) + hot * 66 - 16 * sx * sx + slab * 1.35 + rim
        color = light[:, :, None] * np.array([0.88, 0.97, 1.02] if gold else [1, 0.99, 0.96], np.float32)
        color[:, :, 0] -= np.maximum(0, sy - 0.61) * 111
        color[:, :, 1] -= np.maximum(0, sy - 0.61) * 44
        draw(im, mask, (960, y + 5), np.array([25, 28, 30], np.float32))
        draw(im, mask, (960, y + 2), np.array([68, 73, 78], np.float32))
    else:
        light = 244 - 35 * sy - 13 * sx * sx + slab * 0.74 + rim * 0.45 + 9 * np.cos(sx * 3 + q * 2)
        color = light[:, :, None] * np.array([0.968, 0.992, 1], np.float32)
    draw(im, mask, (960, y), color)


def strike(im, n):
    if n < 0:
        return
    # Non-uniform hand speed, several fibres trailing the graphite core.
    fraction = np.interp(n, [0, 1, 4, 7, 9, 10], [0.015, 0.082, 0.475, 0.836, 0.98, 1])
    rng = np.random.default_rng(2017)
    a = np.linspace(0, 1, 171)
    x = 521 + 868 * a
    y = 644 - a * 49 + np.sin(8 * a + 0.7) * 6 + np.sin(18 * a) * 1.3 + rng.normal(0, 0.76, len(a))
    count = round(fraction * 170) + 1
    for i in range(34):
        dy = (i - 17) * 0.76
        p = np.stack(
            [
                x + rng.normal(0, 1.2, len(a)) + dy * 0.5,
                y + dy * np.sin(0.1 + a * 3) ** 0.33 + rng.normal(0, 1, len(a)),
            ],
            axis=1,
        )
        cv.polylines(
            im,
            [np.round(p[:count]).astype(np.int32)],
            False,
            (39, 55 + int(rng.random() * 33), 218 + int(35 * rng.random())),
            2 if abs(dy) < 8 else 1,
            cv.LINE_AA,
        )


def card(name, n):
    q = n / (LENGTH[name] - 1)
    im = np.zeros((H, W, 3), np.uint8)
    if name == "fiction":
        flat(im, "This is a work of fiction.", 47, 540, face="Regular")
        return im
    if name == "now" and n >= 12:
        flat(im, "Actually, it’s live right now.", 64, 386, face="Regular")
        flat(im, DISPLAY_URL, 119, 560, rgb=(254, 237, 204), maxwidth=1670)
        flat(im, "Play in your browser.", 42, 712, face="Regular", rgb=(189, 193, 194))
        return im
    if name == "now":
        return date_card(1, n)
    if name == "date":
        return date_card(q, -1)
    if name == "year" and n <= 7:
        return im
    im = air(n, q, 1.3 if name == "title" else 0.74)
    fade = 1.0
    if name == "year":
        metal(im, "IN 2026", 1100 + 164 * q, 524, 24 + 14 * q, q)
        fade = ease((n - 7) / 31)
    elif name in ["time", "impossible"]:
        text = "ON TIME." if name == "time" else "THE IMPOSSIBLE."
        width = 1420 if name == "time" else 1670
        metal(im, text, width * (1.042 - 0.071 * ease(n / 5) + 0.043 * q), 529, 9 + 8 * q, q)
        if n < 3:
            im = cv.GaussianBlur(im, (0, 0), [4, 1.8, 0.85][n])
    elif name == "title":
        flare = np.exp(-abs(yy - 0.144) * 100) * np.exp(-7 * (xx + 0.8 - 1.7 * q) ** 2)
        im = cv.add(im, cv.resize((flare[:, :, None] * np.array([34, 93, 158])).astype(np.uint8), (W, H)))
        metal(im, "GARCHING", 1510 + 112 * q + 57 * (1 - ease(n / 7)), 440, 15 + 17 * q, q, hero=True)
        flat(im, "CAMPUS SIMULATOR", 70, 725, 24 + round(4 * q), rgb=(232, 201, 156), alpha=ease(n / 9))
        flat(im, CREDIT, 21, 1011, face="Regular", rgb=(164, 170, 174))
        if n < 3:
            im = cv.GaussianBlur(im, (0, 0), [3, 1.6, 0.65][n])
        fade = ease((59 - n) / 9)
    im = cv.add(
        im,
        np.repeat(
            np.clip(1.38 + np.roll(grain, n * 38, axis=0) * 1.48, 0, 5).astype(np.uint8)[:, :, None],
            3,
            axis=2,
        ),
    )
    if fade < 1:
        im = cv.convertScaleAbs(im, alpha=float(fade))
    return im


def date_card(q, cross):
    n = round(q * (LENGTH["date"] - 1))
    im = air(n, q, 0.34) if cross < 0 else np.zeros((H, W, 3), np.uint8)
    flat(im, "COMING SOON", 81, 310, 25, rgb=(235, 233, 226), alpha=ease(n / 12))
    if n >= 25:
        metal(im, "2027", 682 + 1.86 * (n - 25), 619, 22, q, gold=True)
    strike(im, cross)
    return im


@lru_cache(maxsize=30)
def submask(text):
    mask = glyphs(text, FONT + "Bold.ttf", 57, 0)
    padded = cv.copyMakeBorder(mask, 24, 24, 24, 24, cv.BORDER_CONSTANT)
    shadow = cv.GaussianBlur(padded, (0, 0), 6)
    return padded, cv.addWeighted(shadow, 2.4, cv.dilate(padded, np.ones((6, 6), np.uint8)), 0.66, 0)


def subtitles(im, n):
    for a, b, words in CAPTIONS:
        if a <= n < b:
            mask, shadow = submask(words)
            draw(im, shadow, (960, 936), np.float32(0))
            draw(im, mask, (960, 934), np.float32(248))
            break
    return im


if __name__ == "__main__":
    for name in ["now"] if "--end" in sys.argv else CARDS:
        dst = FRAMES / name
        dst.mkdir(exist_ok=True, parents=True)
        for n in range(LENGTH[name]):
            if "--sample" in sys.argv and n not in (0, 10, 22, 44, LENGTH[name] - 1):
                continue
            if "--sample" not in sys.argv and ((name == "fiction" and n) or (name == "now" and n > 12)):
                ref = 0 if name == "fiction" else 12
                shutil.copyfile(dst / f"{ref:04}.jpg", dst / f"{n:04}.jpg")
                continue
            image = card(name, n)
            if not cv.imwrite(str(dst / f"{n:04}.jpg"), image, [cv.IMWRITE_JPEG_QUALITY, 99]):
                raise OSError(dst)
        print(name, flush=True)
