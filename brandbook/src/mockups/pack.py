"""Works out where each sticker goes: apart on the A4 sheets of the bold ones, one per language, and piled up on the lid of a laptop. Reads work/cuts.json, writes src/spots.json: {place: [[name, x, y, turn, scale]]}, in mm, the first one at the bottom.
Run: python src/mockups/pack.py [sheet-es] [sheet-en] [lid] (after `node pieces.mjs stickers`)"""
import json, math, os, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
BOOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."); CUTS = json.load(open(f"{BOOK}/work/cuts.json")); CUTS.pop("high-five", 0); OUT = f"{BOOK}/src/spots.json"
OLD = "wave phone thumbs-up salute d epale got-it and dale eyes-love eyes-open pizza rocket coffee then game code bolt heartbeat star".split(); NEW = [k for k in CUTS if k not in OLD]; SHEETS = {"es": [k for k in NEW if not k.endswith("-en")], "en": [k for k in NEW if f"{k}-en" not in CUTS]}
def mask(name, turn, k, air=0):
    c = CUTS[name]; a = math.radians(turn); R = math.ceil(k * math.hypot(c["w"], c["h"]) / 2) + 3; im = Image.new("L", (R * 8, R * 8)); u = [((x - c["w"] / 2) * k, (y - c["h"] / 2) * k) for x, y in c["points"]]
    ImageDraw.Draw(im).polygon([((x * math.cos(a) - y * math.sin(a) + R) * 4, (x * math.sin(a) + y * math.cos(a) + R) * 4) for x, y in u], 255); im = im.resize((R * 2, R * 2), Image.BOX)
    if air: im = im.point(lambda v: 255 * (v > 20)).filter(ImageFilter.MaxFilter(2 * air + 1))
    return np.asarray(im) > 127, R
def meet(board, m):
    """How much of the board lies under the mask, for every place of the mask."""
    pad = np.zeros_like(board); pad[:m.shape[0], :m.shape[1]] = m; return np.fft.irfft2(np.fft.rfft2(board) * np.conj(np.fft.rfft2(pad)), board.shape)
size = lambda n: CUTS[n]["w"] * CUTS[n]["h"]
def sheet(lang, W=210, H=297, k=1.0, P=45):
    while True:
        random.seed(3); busy = np.ones((H + 2 * P, W + 2 * P)); busy[P + 5:P + H - 5, P + 5:P + W - 5] = 0; out = []
        for name in sorted(SHEETS[lang], key=size, reverse=True):
            best = None
            for turn in [round(random.uniform(-14, 14), 1) for _ in range(9)]:
                m, R = mask(name, turn, k); wide, _ = mask(name, turn, k, 2); hit = meet(busy, wide.astype(float)); hit[busy.shape[0] - 2 * R:] = hit[:, busy.shape[1] - 2 * R:] = 9; spots = np.argwhere(hit < .5)
                if len(spots): snug = meet(busy, mask(name, turn, k, 5)[0].astype(float)); y, x = max(map(tuple, spots), key=lambda q: snug[q]); best = max(best or (-1,), (snug[y, x], x, y, round(turn, 1), R, m), key=lambda b: b[0])
            if not best: break
            _, x, y, turn, R, m = best; busy[y:y + 2 * R, x:x + 2 * R][m] += 1; out.append([name, int(x) + R, int(y) + R, round(turn, 1), k])
        else: return [[n, x - P, y - P, t, q] for n, x, y, t, q in spread(out, busy)]
        k = round(k - .04, 2)
def spread(out, busy):
    """Moves each one, a little at a time, to the emptiest place near it, so the sheet fills."""
    for _ in range(8):
        for one in out:
            name, x, y, turn, k = one; m, R = mask(name, turn, k); busy[y - R:y + R, x - R:x + R][m] -= 1; hit = meet(busy, mask(name, turn, k, 2)[0].astype(float)); air = sum(meet(busy, mask(name, turn, k, a)[0].astype(float)) for a in (4, 8, 13, 20)) + hit * 1e5 + 1e12; air[busy.shape[0] - 2 * R:] = air[:, busy.shape[1] - 2 * R:] = 9e12
            air[max(0, y - R - 9):y - R + 10, max(0, x - R - 9):x - R + 10] -= 1e12; v, u = np.unravel_index(air.argmin(), air.shape); one[1:3] = [int(u) + R, int(v) + R]; busy[v:v + 2 * R, u:u + 2 * R][m] += 1
    return out
BIG = {"d": 2.3, "ship-it": 1.35, "404": 1.35, "chevere": 1.35, "big-heart": 1.25, "rocket-ride": 1.3, "wave": 1.35, "phone": 1.3, "salute": 1.2, "epale-burst": 1.25, "hola": 1.25, "team": 1.25}
def lid(W=304, H=212):
    """The big ones first. Each new one goes where it covers the most metal and the least of the middle of the others."""
    best = None
    for seed in range(4):
        random.seed(seed); P = 40; bare = np.zeros((H + 2 * P, W + 2 * P)); bare[P + 2:P + H - 2, P + 2:P + W - 2] = 1; core = np.zeros_like(bare); off = 1 - bare; out = []
        order = sorted((k for k in CUTS if not k.endswith("-en")), key=lambda n: size(n) * BIG.get(n, 1.12) ** 2 * random.uniform(.75, 1.3), reverse=True)
        for name in order:
            k = BIG.get(name, 1.12); pick = None
            for turn in [random.uniform(-17, 17) for _ in range(3)]:
                m, R = mask(name, turn, k); f = m.astype(float); score = meet(bare, f) - 2.6 * meet(core, f) - 7 * meet(off, f) + np.random.default_rng(seed).uniform(0, 30, bare.shape); score[bare.shape[0] - 2 * R:] = score[:, bare.shape[1] - 2 * R:] = -1e9
                y, x = np.unravel_index(score.argmax(), score.shape); pick = max(pick or (-1e9,), (score[y, x], x, y, turn, R, m), key=lambda b: b[0])
            _, x, y, turn, R, m = pick; here = np.s_[y:y + 2 * R, x:x + 2 * R]; inner = np.asarray(Image.fromarray((m * 255).astype("uint8")).filter(ImageFilter.MinFilter(7))) > 0; bare[here][m] = 0; core[here][m] = 0; core[here][inner] = 1; out.append([name, int(x) + R - P, int(y) + R - P, round(turn, 1), k])
        if not best or bare.sum() < best[0]: best = (bare.sum(), out)
    print(f"lid: {best[0] / W / H:.0%} of the metal shows"); return best[1]
if __name__ == "__main__":
    want = sys.argv[1:] or ["sheet-es", "sheet-en", "lid"]; made = {n: lid() if n == "lid" else sheet(n[-2:]) for n in want}; spots = json.load(open(OUT)) if os.path.exists(OUT) else {}; spots |= made; spots.pop("sheet", 0); open(OUT, "w").write(json.dumps(spots).replace("]], ", "]],\n") + "\n"); print({n: (len(v), v[0][4]) for n, v in made.items()})
