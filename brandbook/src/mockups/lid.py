"""The skin of the laptop's lid, from src/spots.json and stickers/png/: its colours, how high each point is (every sticker climbs over the ones under it) and what is vinyl or metal.
Run: python src/mockups/lid.py [px per mm] -> work/lid.png, work/lid-vinyl.png, work/lid-high.npy (in mm)"""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter
BOOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."); W, H = 304, 212; P = int(sys.argv[1]) if len(sys.argv) > 1 else 20; Q = 5; THICK = .32
CUTS = json.load(open(f"{BOOK}/work/cuts.json")); skin = Image.new("RGB", (W * P, H * P), "#a3a6ad"); vinyl = Image.new("L", skin.size, 0); high = np.zeros((H * Q, W * Q), "float32"); LIFTED = {"chevere": (-1, 1), "ticket": (1, 1), "hola": (-1, 1), "home-localhost": (1, 1)}
def soft(a, r):
    k = np.exp(-(np.arange(-3 * r, 3 * r + 1) ** 2) / (2 * r * r)).astype("float32"); k /= k.sum()
    for axis in (0, 1): a = sum(w * np.roll(a, i - 3 * r, axis) for i, w in enumerate(k))
    return a
for name, x, y, turn, k in json.load(open(f"{BOOK}/src/spots.json"))["lid"]:
    c = CUTS[name]; art = Image.open(f"{BOOK}/stickers/png/{name}.png").convert("RGBA"); size = lambda s: (round(c["w"] * k * s), round(c["h"] * k * s)); at = lambda im, s: (round(x * s - im.width / 2), round(y * s - im.height / 2))
    big = art.resize(size(P), Image.LANCZOS).rotate(-turn, Image.BICUBIC, expand=True); skin.paste(big, at(big, P), big); vinyl.paste(255, at(big, P), big.getchannel("A"))
    small = art.getchannel("A").resize(size(Q), Image.LANCZOS).rotate(-turn, Image.BICUBIC, expand=True); m = Image.new("L", (W * Q, H * Q)); m.paste(small, at(small, Q)); m = np.asarray(m, "float32") / 255
    top = np.maximum(high, soft(np.asarray(Image.fromarray(high).filter(ImageFilter.MaxFilter(7))), 5)) + THICK
    if name in LIFTED:
        u, v = LIFTED[name]; ys, xs = np.nonzero(m > .5); far = (xs * u) / Q + (ys * v) / Q; reach = far.max(); gy, gx = np.mgrid[:H * Q, :W * Q]; top = top + np.clip((gx * u + gy * v) / Q - reach + 15, 0, None) ** 2 * .02
    high = high * (1 - m) + top * m
skin.save(f"{BOOK}/work/lid.png"); vinyl.resize((W * 8, H * 8)).save(f"{BOOK}/work/lid-vinyl.png"); np.save(f"{BOOK}/work/lid-high.npy", high); print("highest", round(float(high.max()), 2), "mm")
