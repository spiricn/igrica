"""Turn MNIST, CoMNIST and font glyphs into one augmented training set.

Every source is reduced to its skeleton (a thin point cloud), so stroke thickness and
source-specific rendering disappear. Samples are then re-drawn the same way the app
draws her ink. Usage: python build_data.py
"""
import glob, gzip, os, sys, zlib
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
from skimage.morphology import skeletonize
from common import CLASSES, LETTERS, DIGITS, normalize, render

D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
PER_CLASS = int(os.environ.get("PER_CLASS", 5000))
MAXPTS = 220
# CoMNIST folder -> our class. Latin capitals that are the same shape add extra real samples.
CYR = {c: c for c in "АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШ"}
LAT = {"J": "Ј", "A": "А", "B": "В", "C": "С", "E": "Е", "H": "Н", "K": "К", "M": "М", "O": "О", "P": "Р", "T": "Т", "X": "Х"}


def skel_points(mask):
    if mask.sum() < 6: return None
    ys, xs = np.nonzero(skeletonize(mask))
    if len(xs) < 4: return None
    pts = np.stack([xs, ys], 1).astype(np.float32)
    if len(pts) > MAXPTS: pts = pts[np.random.default_rng(len(pts)).choice(len(pts), MAXPTS, replace=False)]
    return normalize(pts)


def load_mnist(kind):
    with gzip.open(f"{D}/mnist/{kind}-images-idx3-ubyte.gz") as f: x = np.frombuffer(f.read(), np.uint8, offset=16).reshape(-1, 28, 28)
    with gzip.open(f"{D}/mnist/{kind}-labels-idx1-ubyte.gz") as f: y = np.frombuffer(f.read(), np.uint8, offset=8)
    return x, y


def mnist_one(a):
    im = np.asarray(Image.fromarray(a).resize((84, 84), Image.BICUBIC))
    return skel_points(im > 110)


def comnist_one(path):
    a = np.asarray(Image.open(path).convert("RGBA").resize((96, 96), Image.LANCZOS))[..., 3]
    return skel_points(a > 90)


def font_jobs():
    files = sorted(glob.glob(f"{D}/fonts/*.ttf")) + sorted(
        p for p in glob.glob("/usr/share/fonts/truetype/**/*.ttf", recursive=True)
        if any(k in os.path.basename(p) for k in ("DejaVuSans.ttf", "DejaVuSans-ExtraLight", "LiberationSans-Regular", "Ubuntu-R", "Ubuntu-L", "Comic_Sans_MS.ttf", "Verdana.ttf", "Trebuchet_MS.ttf", "Arial.ttf")))
    jobs = []
    for p in files:
        try:
            tt = TTFont(p, lazy=True); cmap = tt.getBestCmap()
            if not all(ord(c) in cmap for c in CLASSES): continue
            axes = [a.axisTag for a in tt["fvar"].axes] if "fvar" in tt else []
            lo, hi = next(((a.minValue, a.maxValue) for a in tt["fvar"].axes if a.axisTag == "wght"), (0, 0)) if axes else (0, 0)
        except Exception:
            continue
        ws = [w for w in (300, 400, 500) if lo <= w <= hi] if "wght" in axes else [None]
        jobs += [(p, w) for w in ws or [None]]
    return jobs


def font_one(job):
    p, w = job
    out = []
    try:
        f = ImageFont.truetype(p, 72)
        if w is not None: f.set_variation_by_axes([w if a["name"] in (b"Weight", "Weight") or i == 0 else a["default"] for i, a in enumerate(f.get_variation_axes())])
    except Exception:
        return out
    for ci, ch in enumerate(CLASSES):
        im = Image.new("L", (160, 160), 0)
        ImageDraw.Draw(im).text((80, 80), ch, 255, font=f, anchor="mm")
        pts = skel_points(np.asarray(im) > 128)
        if pts is not None: out.append((ci, pts))
    return out


def augment(pts, rng, strength=1.0):
    a, sh = np.deg2rad(rng.uniform(-12, 12)) * strength, rng.uniform(-0.3, 0.3) * strength
    sx, sy = 1 + rng.uniform(-0.2, 0.2) * strength, 1 + rng.uniform(-0.2, 0.2) * strength
    m = np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]]) @ np.array([[sx, sh], [0, sy]])
    p = pts @ m.T.astype(np.float32)
    for ax in (0, 1):  # smooth wobble: a couple of low-frequency waves per axis
        for _ in range(2):
            amp, fr, ph = rng.uniform(0, 0.05) * strength, rng.uniform(0.4, 1.6), rng.uniform(0, 6.28)
            p[:, ax] += amp * np.sin(6.28 * fr * p[:, 1 - ax] + ph)
    p += rng.normal(0, 0.006 * strength, p.shape)
    return normalize(p.astype(np.float32))


def draw(args):
    pts, seed, strength = args
    rng = np.random.default_rng(seed)
    p = augment(pts, rng, strength) if strength > 0 else pts
    img = render(p, radius=rng.uniform(0.55, 1.3), box=rng.uniform(17.5, 21), shift=rng.uniform(-1.3, 1.3, 2)) if strength > 0 else render(p)
    return (img * 255).astype(np.uint8)


def main():
    rng = np.random.default_rng(0)
    idx = {c: i for i, c in enumerate(CLASSES)}
    with Pool() as pool:
        # (class, source, points) pools, split before augmentation
        train, test = {s: [] for s in ("real", "font")}, {s: [] for s in ("real", "font")}
        for kind, dst in (("train", train), ("t10k", test)):
            x, y = load_mnist(kind)
            if kind == "train": keep = rng.permutation(len(x))[:20000]; x, y = x[keep], y[keep]
            for p, l in zip(pool.map(mnist_one, x, 500), y):
                if p is not None: dst["real"].append((30 + int(l), p))
        files = [(f, idx[c]) for folder, table in (("Cyrillic", CYR), ("Latin", LAT)) for k, c in table.items() for f in sorted(glob.glob(f"{D}/comnist/{folder}/{k}/*.png"))]
        for (f, ci), p in zip(files, pool.map(comnist_one, [f for f, _ in files], 200)):
            if p is None: continue
            (test if zlib.crc32(os.path.basename(f).encode()) % 8 == 0 else train)["real"].append((ci, p))
        jobs = font_jobs()
        fams = sorted({os.path.basename(p).split("__")[0].split("-")[0] for p, _ in jobs})
        held = set(fams[::6])
        print("fonts", len(fams), "variants", len(jobs), "held out", sorted(held))
        for (p, _), glyphs in zip(jobs, pool.map(font_one, jobs)):
            (test if os.path.basename(p).split("__")[0].split("-")[0] in held else train)["font"] += glyphs

        def build(pools, per_class, strength, tag):
            tasks, labels, srcs = [], [], []
            for ci in range(len(CLASSES)):
                real = [p for c, p in pools["real"] if c == ci]; font = [p for c, p in pools["font"] if c == ci]
                n_real = int(per_class * 0.7) if real else 0
                for src, pool_, n in (("real", real, n_real), ("font", font, per_class - n_real)):
                    for k in range(n if pool_ else 0):
                        tasks.append((pool_[rng.integers(len(pool_))] if strength > 0 or k >= len(pool_) else pool_[k], int(rng.integers(1 << 31)), strength))
                        labels.append(ci); srcs.append(src == "real")
            x = np.stack(pool.map(draw, tasks, 500))
            print(tag, x.shape, "real share", round(float(np.mean(srcs)), 2))
            return x, np.array(labels, np.uint8), np.array(srcs)

        print({k: len(v) for k, v in train.items()}, {k: len(v) for k, v in test.items()})
        xtr, ytr, _ = build(train, PER_CLASS, 1.0, "train")
        # test: real samples drawn as-is (no augmentation); held-out fonts with mild augmentation as pseudo-handwriting
        xr = np.stack(pool.map(draw, [(p, 0, 0.0) for _, p in test["real"]], 500)); yr = np.array([c for c, _ in test["real"]], np.uint8)
        ft = [(c, p) for c, p in test["font"] for _ in range(6)]
        xf = np.stack(pool.map(draw, [(p, i, 0.7) for i, (_, p) in enumerate(ft)], 500)); yf = np.array([c for c, _ in ft], np.uint8)
    np.savez_compressed(f"{D}/dataset.npz", xtr=xtr, ytr=ytr, xr=xr, yr=yr, xf=xf, yf=yf)
    S = os.environ.get("SHEET")
    if S:
        sheet = Image.new("L", (40 * 28, 16 * 28))
        for ci in range(40):
            ii = np.nonzero(ytr == ci)[0]
            for r, i in enumerate(ii[np.linspace(0, len(ii) - 1, 16).astype(int)]): sheet.paste(Image.fromarray(xtr[i]), (ci * 28, r * 28))
        sheet.resize((40 * 56, 16 * 56), Image.NEAREST).save(S)


if __name__ == "__main__":
    main()
