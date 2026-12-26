"""Shared definitions. render() must stay in sync with src/recognizer/model.ts (rasterize)."""
import numpy as np

LETTERS = list("АБВГДЂЕЖЗИЈКЛЉМНЊОПРСТЋУФХЦЧЏШ")
DIGITS = list("0123456789")
CLASSES = LETTERS + DIGITS
SIZE, BOX = 28, 20


def normalize(pts):
    """Center on the bbox and scale so the longer side is 1. Returns coords in [-0.5, 0.5]."""
    lo, hi = pts.min(0), pts.max(0)
    return (pts - (lo + hi) / 2) / max((hi - lo).max(), 1e-6)


def render(pts, radius=1.0, box=BOX, shift=(0.0, 0.0)):
    """Normalized points -> SIZE x SIZE float image. Pixel = clamp(radius + 0.5 - dist to nearest point)."""
    p = pts * box + SIZE / 2 + np.asarray(shift, np.float32)
    g = np.arange(SIZE, dtype=np.float32) + 0.5
    dx = g[None, :, None] - p[None, None, :, 0]
    dy = g[:, None, None] - p[None, None, :, 1]
    d = np.sqrt((dx * dx + dy * dy).min(-1))
    return np.clip(radius + 0.5 - d, 0, 1)
