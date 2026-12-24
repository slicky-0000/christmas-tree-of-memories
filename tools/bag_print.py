"""Bake the paper material from the supplied bag turntable. The movie stays local."""
from pathlib import Path
import argparse

import cv2
import numpy as np


def paper_uv():
    # Coordinates in the first 720 x 1280 frame. The paper bows near the
    # opening, so use a measured grid instead of a single flat homography.
    # Start just below the loose cords. Their 3D counterparts move separately.
    rows = np.array([
        [0.000, 168, 492, 615, 499],
        [0.070, 157, 521, 618, 543],
        [0.194, 143, 578, 614, 618],
        [0.390, 146, 675, 601, 744],
        [0.640, 149, 793, 588, 895],
        [1.000, 154, 961, 566, 1110],
    ])
    v, u = np.mgrid[0:1:768j, 0:1:640j].astype(np.float32)
    # Account for the film's closer right edge.
    u = u / (1.20 - 0.20 * u)
    left, top, right, bottom = (np.interp(v, rows[:, 0], col) for col in rows.T[1:])
    return [np.float32(a + (b - a) * u) for a, b in [(left, right), (top, bottom)]]


def bake(movie):
    capture = cv2.VideoCapture(str(movie))
    try:
        ok, frame = capture.read()
    finally:
        capture.release()
    if not ok or frame.shape[:2] != (1280, 720):
        raise ValueError('The 720 x 1280 reference movie is required.')
    material = cv2.remap(frame, *paper_uv(), interpolation=cv2.INTER_CUBIC)
    target = Path(__file__).resolve().parents[1] / 'docs/assets/bag-print.webp'
    if not cv2.imwrite(str(target), material, [cv2.IMWRITE_WEBP_QUALITY, 94]):
        raise OSError(target)
    print(f'Baked {target.name} ({target.stat().st_size:,} bytes)')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('movie', type=Path)
    bake(parser.parse_args().movie)
