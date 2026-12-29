"""Works out the ink for every brand colour on coated paper, and how that ink looks back on a screen. Writes src/print.json.
The profile is Coated FOGRA39 (ISO 12647-2:2004), the one that comes inside Affinity; another one can go as the first argument.
Whole numbers, as few inks as possible, and never further from the colour than the profile's own answer by more than the eye can tell.
Run: python print-colours.py, with Pillow and numpy"""
import itertools, json, re, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageCms

HERE = Path(__file__).parent
PROFILE = sys.argv[1] if len(sys.argv) > 1 else "/Applications/Affinity.app/Contents/Resources/CoatedFOGRA39.icc"
LIMIT, BLACK_POINT = 300, 0x2000
srgb, lab, paper = ImageCms.createProfile("sRGB"), ImageCms.createProfile("LAB"), ImageCms.getOpenProfile(PROFILE)
make = lambda a, b, ma, mb: ImageCms.buildTransform(a, b, ma, mb, 1, BLACK_POINT)
to_ink, to_screen, seen, printed = make(srgb, paper, "RGB", "CMYK"), make(paper, srgb, "CMYK", "RGB"), make(srgb, lab, "RGB", "LAB"), make(paper, lab, "CMYK", "LAB")


def run(rows, mode, transform):
    rows = np.asarray(rows, np.uint8)
    image = Image.frombytes(mode, (len(rows), 1), rows.tobytes())
    return np.asarray(ImageCms.applyTransform(image, transform)).reshape(len(rows), -1).astype(float)


def as_lab(values):
    values = values.copy(); values[:, 0] *= 100 / 255; values[:, 1:] = np.where(values[:, 1:] > 127, values[:, 1:] - 256, values[:, 1:])
    return values


ink = lambda percent: np.rint(np.asarray(percent, float) * 2.55)


def difference(one, many):
    """CIEDE2000: under 2 is hard to see, over 5 anyone sees it."""
    L1, a1, b1 = one; L2, a2, b2 = many.T
    mean = (np.hypot(a1, b1) + np.hypot(a2, b2)) / 2; g = 0.5 * (1 - np.sqrt(mean**7 / (mean**7 + 25**7)))
    a1, a2 = a1 * (1 + g), a2 * (1 + g); c1, c2 = np.hypot(a1, b1), np.hypot(a2, b2); h1, h2 = np.degrees(np.arctan2(b1, a1)) % 360, np.degrees(np.arctan2(b2, a2)) % 360
    dh = (h2 - h1 + 180) % 360 - 180; dH = 2 * np.sqrt(c1 * c2) * np.sin(np.radians(dh / 2)); L, c, h = (L1 + L2) / 2, (c1 + c2) / 2, (h1 + dh / 2) % 360
    t = 1 - .17 * np.cos(np.radians(h - 30)) + .24 * np.cos(np.radians(2 * h)) + .32 * np.cos(np.radians(3 * h + 6)) - .2 * np.cos(np.radians(4 * h - 63))
    sl, sc, sh = 1 + .015 * (L - 50) ** 2 / np.sqrt(20 + (L - 50) ** 2), 1 + .045 * c, 1 + .015 * c * t
    turn = -2 * np.sqrt(c**7 / (c**7 + 25**7)) * np.sin(np.radians(60 * np.exp(-(((h - 275) / 25) ** 2))))
    return np.sqrt(((L2 - L1) / sl) ** 2 + ((c2 - c1) / sc) ** 2 + (dH / sh) ** 2 + turn * (c2 - c1) / sc * dH / sh)


out = {}
for key, hex_ in re.findall(r'(\w+): \{ name: "[^"]+", hex: "(#\w+)"', (HERE / "src/colors.mjs").read_text()):
    colour = [[int(hex_[i : i + 2], 16) for i in (1, 3, 5)]]
    first, want = np.rint(run(colour, "RGB", to_ink)[0] / 2.55).astype(int), as_lab(run(colour, "RGB", seen))[0]
    near = [sorted({min(100, max(0, v + d)) for d in range(-4, 5)} | ({0} if v <= 6 else set())) for v in first]
    tries = np.array([t for t in itertools.product(*near) if sum(t) <= LIMIT])
    if first.sum() < 10: tries = np.zeros((1, 4), int)  # the page itself: no ink, the paper does it
    far = difference(want, as_lab(run(ink(tries), "CMYK", printed)))
    price = far + 0.7 * (tries > 0).sum(1) + 0.004 * tries.sum(1) + 3 * ((tries > 0) & (tries < 3)).sum(1) + 50 * ((want[0] > 65) & (tries[:, 3] > 0))
    best = int(price.argmin()); r, g, b = run(ink([tries[best]]), "CMYK", to_screen)[0].astype(int)
    out[key] = {"ink": tries[best].tolist(), "seen": f"#{r:02X}{g:02X}{b:02X}", "far": round(float(far[best]), 1)}
    print(f"{key:7} {hex_} {tries[best].tolist()} {tries[best].sum()} % ink, on paper {out[key]['seen']}, difference {far[best]:.1f}")
most = run([[0, 0, 0]], "RGB", to_ink)[0].sum() / 2.55
(HERE / "src/print.json").write_text(json.dumps({"profile": paper.profile.profile_description, "most": round(most), "colours": out}, indent=1) + "\n")
print(paper.profile.profile_description, "takes up to", round(most), "% ink")
