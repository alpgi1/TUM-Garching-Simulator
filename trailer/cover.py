"""Optional 16:9 video poster from a lateral MW tracking shot."""

import sys

import cv2 as cv
import numpy as np
from art import CREDIT, H, W, air, flat, metal
from picture import print_path


# Use the same printer light and title casting as the release reveal.
def poster(dest):
    negative = cv.imread(str(print_path("wing", 9)))
    if negative is None:
        raise FileNotFoundError("Print the wing take first")
    frame = cv.resize(negative[85:940, :1520], (W, H), interpolation=cv.INTER_LANCZOS4)
    y, x = np.mgrid[0:1:1080j, 0:1:1920j].astype(np.float32)
    field = 0.94 * np.exp(-(((x - 0.12) / 0.508) ** 6)) + 0.91 * y**8
    alpha = np.clip(1.15 - field, 0.06, 1)[..., None]
    bg = air(18, 0.34, 1.25)
    image = np.uint8(np.clip((frame * alpha + bg * (1 - alpha)), 0, 255))
    plate = image.copy()
    dx = 356
    plate[:, dx:] = image[:, : W - dx]
    metal(plate, "GARCHING", 952, 462, 14, 0.49, hero=True)
    flat(plate, "CAMPUS SIMULATOR", 53, 625, 15, rgb=(245, 214, 166))
    image[270:753, : W - dx] = plate[270:753, dx:]
    flat(image, CREDIT, 20, 1031, face="Semibold", rgb=(179, 183, 184))
    if not cv.imwrite(dest, image, [cv.IMWRITE_JPEG_QUALITY, 96]):
        raise OSError(dest)


if __name__ == "__main__":
    poster(sys.argv[1])
