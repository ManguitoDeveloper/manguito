"""Draws the four patterns as square tiles that repeat forever with no edge to see, from the font, our icons and Manguibot himself. Also his eyes on their own (eyes/), a strip of manguitos and a crowd with nothing behind it.
Run: python draw.py (it needs Pillow and what is in ../font/requirements.txt)"""
import math, os, random, re
import numpy as np
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFilter, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.join(HERE, ".."); OUT = f"{HERE}/svg"
MANGO, AMBER, SUN, LIME, FOREST, PALM, CREAM, SCREEN, MOON, BLUE, BARK, PINK = "#f56f0b #ffa216 #ffe22e #8edb5c #053a26 #0b6b45 #fffbe8 #1a1b26 #c0caf5 #7aa2f7 #1d0b00 #f7768e".split()
n = lambda v: f"{v:.1f}".rstrip("0").rstrip(".")
def save(name, size, body, back=None):
    paint = f'<rect width="{size}" height="{size}" fill="{back}"/>' if back else ""
    open(f"{OUT}/{name}.svg", "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" width="{size}" height="{size}">{paint}{body}</svg>\n')
# ---------- his eyes: a shape read by the dots of a screen. A dot on the edge of the shape is smaller ----------
Q = 24
def shape(kind, w, h, look):
    im = Image.new("L", (int(w * Q), int(h * Q))); d = ImageDraw.Draw(im); W, H = im.size; box = lambda a, b, c, e: [a * W, b * H, c * W, e * H]; r = W * .5; thick = int(W * .26)
    if kind in ("open", "half", "firm", "sad"):
        d.rounded_rectangle(box(.08, .03, .92, .97), W * .38, 255)
        if kind == "half": d.rectangle(box(0, 0, 1, .46), 0)
        if kind == "firm": d.polygon([(0, 0), (W, 0), (W, H * .56), (0, H * .14)], 0)
        if kind == "sad": d.polygon([(0, 0), (W, 0), (W, H * .14), (0, H * .5)], 0)
    if kind in ("wide", "tiny"):
        d.ellipse([0, H / 2 - r, W, H / 2 + r], 255); p = r * (.46 if kind == "wide" else .24); x, y = r + look[0] * (r - p) * .72, H / 2 + look[1] * (r - p) * .72; d.ellipse([x - p, y - p, x + p, y + p], 0)
        if kind == "wide": d.ellipse([x + p * .05, y - p * .75, x + p * .75, y - p * .05], 255)
    if kind in ("happy", "shut"): y = H * (.62 if kind == "happy" else .36); d.arc([0, y - r, W, y + r], *((180, 360) if kind == "happy" else (0, 180)), 255, thick)
    if kind == "love": d.polygon([(r + r * .98 * math.sin(a) ** 3, H / 2 - r * .98 * (13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a)) / 16) for a in [k * math.pi / 60 for k in range(120)]], 255)
    if kind == "star": d.polygon([(r + W * (.56 if k % 2 == 0 else .27) * math.sin(k * math.pi / 5), H * .52 - W * (.56 if k % 2 == 0 else .27) * math.cos(k * math.pi / 5)) for k in range(10)], 255)
    if kind == "shine": d.polygon([(r + r * .98 * (1 if k % 4 == 0 else .3) * math.sin(k * math.pi / 8 * 2), H / 2 - r * 1.25 * (1 if k % 4 == 0 else .3) * math.cos(k * math.pi / 8 * 2)) if k % 2 == 0 else (r + r * .3 * math.sin(k * math.pi / 4), H / 2 - r * .3 * math.cos(k * math.pi / 4)) for k in range(8)], 255)
    if kind == "cross": d.line(box(.14, .26, .86, .74), 255, thick); d.line([.86 * W, .26 * H, .14 * W, .74 * H], 255, thick)
    if kind == "squeeze": d.line([.12 * W, .22 * H, .86 * W, .5 * H, .12 * W, .78 * H], 255, thick, "curve")
    if kind == "ring": d.ellipse([0, H / 2 - r, W, H / 2 + r], 255); d.ellipse([W * .24, H / 2 - r * .52, W * .76, H / 2 + r * .52], 0)
    if kind == "dizzy":
        points = [(r + r * .86 * t / 40 * math.cos(t * .36), H / 2 + r * .86 * t / 40 * math.sin(t * .36)) for t in range(41)]; d.line(points, 255, int(W * .15), "curve")
    if len(kind) == 1: f = ImageFont.truetype(f"{REPO}/font/otf/Manguito-Black.otf", int(H * .98)); d.text((W / 2, H / 2), kind, 255, font=f, anchor="mm")
    return np.asarray(im, dtype=float) / 255
SOLO = {"wink": ("open", "happy"), "oops": ("wide", "tiny"), "code": ("{", "}"), "doubt": ("half", "wide")}
def dots(mood, x, y, tall, look=(0, 0), rows=12, turn=0):
    """The dots of a pair of eyes: [(x, y, r)]. look: where to, from -1 to 1. The eye on that side gets narrower, like on a round face. turn: degrees."""
    kinds = SOLO.get(mood, (mood, mood)); g = tall / rows; out = []; a = look[0]; w = rows * .7; ca, sa = math.cos(math.radians(turn)), math.sin(math.radians(turn))
    for side, kind in zip((-1, 1), kinds):
        ww = w * (1 - max(0, a * side) * .32); im = shape(kind, ww, rows, look); im = im[:, ::-1] if side > 0 and len(kind) > 1 and kind not in ("wide", "tiny") else im; mid = side * rows * .55 * g * (1 - abs(a) * .1); cols = math.ceil(ww)
        for j in range(rows):
            for i in range(cols):
                cx = ww / 2 + i - (cols - 1) / 2; part = im[j * Q:(j + 1) * Q, max(0, round((cx - .5) * Q)):round((cx + .5) * Q)]; full = part.sum() / (Q * Q)
                if full > .2: px, py = mid + (cx - ww / 2) * g, (j + .5 - rows / 2) * g; out.append((x + px * ca - py * sa, y + px * sa + py * ca, g * .47 * min(1, .45 + full * .58)))
    return out
def ink(spots, fill): return f'<path fill="{fill}" d="' + "".join(f"M{n(x - r)} {n(y)}a{r:.2f} {r:.2f} 0 1 1 {2 * r:.2f} 0a{r:.2f} {r:.2f} 0 1 1 {-2 * r:.2f} 0" for x, y, r in spots) + '"/>'
os.makedirs(f"{OUT}/eyes", exist_ok=True)
for name, (mood, look) in {"open": ("open", (0, 0)), "right": ("open", (.9, 0)), "left": ("open", (-.9, 0)), "happy": ("happy", (0, 0)), "wink": ("wink", (0, 0)), "wide": ("wide", (0, 0)), "love": ("love", (0, 0)), "star": ("star", (0, 0)), "shut": ("shut", (0, 0)), "half": ("half", (0, 0)), "firm": ("firm", (0, 0)), "cross": ("cross", (0, 0))}.items():
    open(f"{OUT}/eyes/{name}.svg", "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 120">{ink(dots(mood, 110, 60, 120, look), "currentColor")}</svg>\n')
# ---------- eyes: one screen with no end. Pairs kept close, light that runs down through the dots, and small signs in the gaps. The packing goes around the edges ----------
random.seed(5); G = 128; T = 1600; P = T / G; lit = {}
MOODS = ["open", "wide", "happy", "love", "wink", "star", "firm", "wide", "shut", "half", "squeeze", "open", "oops", "ring", "happy", "sad", "wide", "code", "doubt", "cross", "dizzy"]
LIGHT = {"moon": ("#ffffff", "#dde4ff", MOON, "#97a8f0"), "mango": (SUN, AMBER, MANGO, "#e04808"), "sun": ("#fff7b8", SUN, "#ffc81f", AMBER), "lime": ("#dcffa6", "#b2ee78", LIME, "#5cbf38"), "pink": ("#ffc9d4", "#ff9cb0", PINK, "#df4a72"), "blue": ("#cfdfff", "#9fbdff", BLUE, "#4c79e6")}
TINT = {"love": "pink", "star": "sun", "firm": "mango", "code": "lime", "cross": "mango", "squeeze": "mango", "sad": "blue", "z": "blue", "drop": "blue", "note": "lime", "!": "mango", "?": "sun", "shine": "sun", "+": "lime"}; REST = ["moon", "lime", "moon", "mango", "moon", "sun", "moon", "blue"]
def glow(tint, t):
    """The colour of a dot t of the way down, in twelve steps."""
    t = min(11, int(t * 12)) / 11 * 3; i = min(2, int(t)); a, b = ([int(c[p:p + 2], 16) for p in (1, 3, 5)] for c in LIGHT[tint][i:i + 2]); return "#" + "".join(f"{round(u + (v - u) * (t - i)):02x}" for u, v in zip(a, b))
def sign(kind, R):
    if kind in ("love", "star", "shine"): return shape(kind, R, R, (0, 0))
    im = Image.new("L", (R * Q, R * Q)); d = ImageDraw.Draw(im); W = R * Q
    if kind == "drop": d.ellipse([W * .2, W * .38, W * .8, W * .98], 255); d.polygon([(W * .5, 0), (W * .77, W * .56), (W * .23, W * .56)], 255)
    elif kind == "note": d.ellipse([W * .05, W * .62, W * .5, W * .98], 255); d.rectangle([W * .36, W * .05, W * .5, W * .8], 255); d.polygon([(W * .36, W * .02), (W * .95, W * .2), (W * .95, W * .46), (W * .36, W * .28)], 255)
    else: d.text((W / 2, W / 2), kind, 255, font=ImageFont.truetype(f"{REPO}/font/otf/Manguito-Black.otf", int(W * 1.12)), anchor="mm")
    return np.asarray(im, dtype=float) / 255
def read(im, W, R, at=0): return {(i + at, j): full for j in range(R) for i in range(W) if (full := im[j * Q:(j + 1) * Q, i * Q:(i + 1) * Q].mean()) > .3}
def pair(mood, R, look):
    """The dots of a pair of eyes R dots tall: {(column, row): how full}. Happy ones blush."""
    kinds = SOLO.get(mood, (mood, mood)); W = max(4, round(R * .72)); mid = max(2, round(R * .24)); out = {}
    for side, kind in enumerate(kinds): im = shape(kind, W, R, look); out |= read(im[:, ::-1] if side and len(kind) > 1 and kind not in ("wide", "tiny") else im, W, R, side * (W + mid))
    top = min(j for _, j in out); return {(i, j - top): v for (i, j), v in out.items()}
class Board:
    """A square of cells with no edges: what goes out on one side comes in on the other."""
    def __init__(self, side): self.side = side; self.busy = np.zeros((side, side)); self.sky = None
    def free(self, mask):
        m = np.zeros((self.side, self.side)); h, w = mask.shape; m[:h, :w] = mask
        return np.fft.ifft2(np.fft.fft2(self.busy) * np.conj(np.fft.fft2(m))).real
    def put(self, mask, r, c): rows, cols = np.nonzero(mask); self.busy[(rows + r) % self.side, (cols + c) % self.side] = 1
    def snug(self, mask, near, tries=250):
        """The free place where a thing touches the most of what is already there. None when there isn't one."""
        spots = np.argwhere(self.free(mask) < .5)
        if not len(spots): return None
        touch = self.free(near); return max((tuple(spots[random.randrange(len(spots))]) for _ in range(tries)), key=lambda q: touch[q])
def whole(cells, air):
    """The box a thing takes, with air around it."""
    w, h = max(i for i, _ in cells) + 1, max(j for _, j in cells) + 1; return np.ones((h + 2 * air, w + 2 * air))
board = Board(G); k = 0; SIGNS = ["love", "?", "note", "star", "z", "drop", "shine"]
for R, most, air in ((36, 1, 2), (28, 3, 2), (22, 6, 2), (17, 12, 1), (13, 26, 1), (-12, 8, 1), (10, 60, 1), (-10, 24, 1), (8, 40, 1), (-8, 60, 1), (-6, 60, 1)):
    miss = 0
    for _ in range(most):
        if R > 0: mood = MOODS[k % len(MOODS)] if R > 8 else ["open", "happy", "open"][k % 3]; a = random.uniform(0, 2 * math.pi); art = pair(mood, R, (math.cos(a) * .85, math.sin(a) * .85)); tint = TINT.get(mood) or REST[k % len(REST)]
        else: mood = SIGNS[k % len(SIGNS)] if R < -6 else ["love", "shine"][k % 2]; art = read(sign(mood, -R), -R, -R); tint = TINT[mood]
        k += 1; left, top = min(i for i, _ in art), min(j for _, j in art); art = {(i - left, j - top): v for (i, j), v in art.items()}; box = whole(art, air); at = board.snug(box, np.pad(box, 3, constant_values=1), 30 if R > 20 else 400)
        if at is None:
            miss += 1
            if miss > 12: break
            continue
        board.put(box[air:-air, air:-air], at[0] + air, at[1] + air); tall = max(j for _, j in art) + 1; broad = max(i for i, _ in art) + 1
        for (i, j), share in art.items(): lit[(at[1] + air + i) % G, (at[0] + air + j) % G] = (glow(tint, .8 * (j + .5) / tall + .2 * (i + .5) / broad), share)
body = f'<defs><pattern id="off" width="{n(P)}" height="{n(P)}" patternUnits="userSpaceOnUse"><circle cx="{n(P / 2)}" cy="{n(P / 2)}" r="1.9" fill="#31354c"/></pattern></defs><rect width="{T}" height="{T}" fill="url(#off)"/>'
for tint in dict.fromkeys(t for t, _ in lit.values()): body += ink([((c + .5) * P, (r + .5) * P, P * .47 * min(1, .5 + full * .52)) for (c, r), (t, full) in lit.items() if t == tint], tint)
save("eyes", T, body, SCREEN)
# ---------- crowd: shoulder to shoulder, and everyone is up to something. His outline and his glass are measured on the front view of the mascot ----------
EGG = "M0 -102C38.9 -102 63.7 -78.5 76.3 -55.9C88 -35 94 9.5 94 43V420H-94V43C-94 9.5 -88 -35 -76.3 -55.9C-63.7 -78.5 -38.9 -102 0 -102Z"; WHOLE = "M0 -102C38.9 -102 63.7 -78.5 76.3 -55.9C88 -35 94 9.5 94 43C94 82.1 55 115 0 115C-55 115 -94 82.1 -94 43C-94 9.5 -88 -35 -76.3 -55.9C-63.7 -78.5 -38.9 -102 0 -102Z"
VISOR = "M0 -84C33.3 -84 52.7 -67.4 61.8 -51C70.6 -35.2 73 -27.7 73 -4.2C73 31.8 41 41 0 41C-41 41 -73 31.8 -73 -4.2C-73 -27.7 -70.6 -35.2 -61.8 -51C-52.7 -67.4 -33.3 -84 0 -84Z"; SHINE = "M-50 -37C-47 -52 -40 -63 -31 -70L-7 -61C-13 -55 -17 -46 -18 -36C-28 -31 -40 -32 -50 -37Z"
FACE = "M-62 0C-62 -42 -35 -55 0 -55C35 -55 62 -42 62 0C62 35 37 45 0 45C-37 45 -62 35 -62 0Z"; SHEEN = "M-44 -8C-44 -30 -30 -41 -12 -44C-20 -30 -26 -16 -27 0C-34 0 -40 -3 -44 -8Z" # the screen on its own, for the stickers
SHADE = {EGG: "M76.3 -55.9C88 -35 94 9.5 94 43V420H76V60C82 20 84 -22 76.3 -55.9Z", WHOLE: "M76.3 -55.9C88 -35 94 9.5 94 43C94 82.1 55 115 0 115C-24 115 -45 109 -61 98C-22 106 36 102 62 72C82 48 84 -20 76.3 -55.9Z"}
SKINS = {MANGO: ("#d65502", "#e5610a", "#ff9a4d"), AMBER: ("#e07f00", "#f79400", "#ffcb70"), SUN: ("#e2aa00", "#f8cd12", "#fff6a6"), LIME: ("#5fb52d", "#7ed04b", "#c2f490"), PALM: ("#05472d", "#085c3a", "#239266")}; RED, CLAY = "#d42a1c", "#6b3a1c"; SOLO["hmm"] = ("half", "open")
line = lambda d, ink_, w: f'<path d="{d}" fill="none" stroke="{ink_}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
fill = lambda d, ink_, more="": f'<path d="{d}" fill="{ink_}" {more}/>'
disc = lambda x, y, r, ink_: f'<circle cx="{x}" cy="{y}" r="{r}" fill="{ink_}"/>'
slab = lambda x, y, w, h, r, ink_: f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{ink_}"/>'
put = lambda x, y, turn, art, k=1: f'<g transform="translate({n(x)} {n(y)}) rotate({n(turn)}) scale({k})">{art}</g>'
flip = lambda art: f'<g transform="scale(-1 1)">{art}</g>'
def limb(c, *marks, edge=7):
    """An arm, a hand or a thumb: thick lines that melt into one shape, with one edge around all of them."""
    return "".join(line(d, SKINS[c][0], w + edge) for d, w in marks if edge) + "".join(line(d, c, w) for d, w in marks)
def mitt(x, y, turn=0, thumb=-1, long=17, wide=29):
    """His hand from the wrist at x, y: fingers together and a thumb on one side. turn 0 points up."""
    a = math.radians(turn); at = lambda u, v: f"{n(x + u * math.cos(a) - v * math.sin(a))} {n(y + u * math.sin(a) + v * math.cos(a))}"
    return (f"M{at(0, 0)}L{at(0, -long)}", wide), (f"M{at(thumb * 6, 3)}L{at(thumb * (wide / 2 + 7), -long * .72)}", 13)
HIGH = "M99.6 41C114 36 125.6 22 127 4C128.6 -12 137 -28 135 -58C133 -77 107 -78 104 -61C103 -52 102 -44 99 -36C95 -46 80 -44 81 -31C82 -18 98 -13 101 0C102.4 6 101.6 10 100 14"
LIFT = "M97.5 41.5C114 34 124 8 124 -26C123 -42 128 -58 122 -84C117 -101 92 -96 93 -79C94 -68 95 -60 94 -52C88 -60 75 -55 78 -43C81 -32 98 -32 100 -20C101 -8 100 2 97.5 9.5"
DOWN = "M80 6C104 14 114 44 113 63C112 80 105 89 97 88C92 87 91 84 91 79C90 87 81 87 79 79C78 68 88 60 86 40Z"
def side(c, top, low, over=False):
    """The edge of his body from one height to the other, where an arm goes behind it."""
    return line("M" + "L".join(f"{n(94 + over * 2.25 - .00153 * max(0, 43 - y) ** 2)} {n(y)}" for y in (top + (low - top) * i / 6 for i in range(7))), SKINS[c][0], 4.5 if over else 7)
def raised(c, path=HIGH, turn=-1, k=.87, top=17, low=43):
    """An arm in the air, in one line from the edge of his body to the hand. It goes over whoever stands beside him, so nobody cuts it."""
    return put(84, 50, turn, put(-84 * k, -50 * k, 0, line(path, SKINS[c][0], n(7 / k)) + fill(path, c), k)) + side(c, top, low, True)
heart = lambda k=1: fill("M0 34C-46 6 -40 -26 -19 -26C-8 -26 -2 -19 0 -13C2 -19 8 -26 19 -26C40 -26 46 6 0 34Z", PINK) + line("M-27 -8C-27 -14 -23 -17 -18 -17", "#ffc2cf", 5)
def mug(c, ear=True): return (line("M22 -10C44 -14 44 20 20 14", CREAM, 9) if ear else "") + fill("M-26 -22H26V10C26 22 18 28 8 28H-8C-18 28 -26 22 -26 10Z", CREAM) + slab(-21, -20, 42, 8, 4, CLAY) + put(0, 9, 0, heart(), .32)
def glass(): return line("M-19 -28H19L14 26C14 30 11 32 8 32H-8C-11 32 -14 30 -14 26Z", "#d8c79a", 5) + fill("M-19 -28H19L14 26C14 30 11 32 8 32H-8C-11 32 -14 30 -14 26Z", CREAM) + fill("M-14.5 -15C-8 -19 6 -11 14.5 -15L11 24C11 27 9 28 7 28H-7C-9 28 -11 27 -11 24Z", AMBER) + line("M-4 -20L-10 -42L-20 -44", RED, 5)
def slice_(c): return fill("M-2 -42L-32 30H32Z", "#ffd23f" if c != SUN else "#ffb829") + line("M-27 33C-11 38 11 38 27 33", "#b8621b", 14) + disc(-4, -10, 6.5, RED) + disc(10, 13, 7, RED) + disc(-14, 15, 6, RED)
def handset(shown): return slab(-25, -44, 50, 88, 11, BARK) + slab(-20, -38, 40, 76, 7, BLUE) + shown
def self_(c): return put(0, -10, 0, fill(WHOLE, c) + fill(VISOR, SCREEN) + slab(-38, -34, 24, 36, 11, MOON) + slab(14, -34, 24, 36, 11, MOON) + line("M0 -100C2 -116 8 -130 18 -140", FOREST, 13) + fill("M-2 -106C-28 -104 -48 -120 -50 -150C-24 -152 -2 -136 -2 -106Z", FOREST), .17)
def board(): return slab(-43, -29, 86, 58, 12, CREAM) + line("M-10 -14C-18 -14 -15 -5 -16 -3C-17 0 -20 0 -22 0C-20 0 -17 0 -16 3C-15 5 -18 14 -10 14M10 -14C18 -14 15 -5 16 -3C17 0 20 0 22 0C20 0 17 0 16 3C15 5 18 14 10 14", MANGO, 6)
def horn(): return line("M2 6L6 34", BARK, 13) + fill("M-26 -9L40 -36V36L-26 9Z", CREAM) + fill("M-6 -17.5L8 -23V23L-6 17.5Z", RED) + line("M-28 -8V8", RED, 11) + '<g transform="translate(42 0) scale(.42 1)">' + disc(0, 0, 40, RED) + disc(3, 0, 28, "#8f1410") + "</g>"
def pose(kind, c, extra=None, tall=False):
    """What he does with the hand on the viewer's right: (arms behind his body, what goes over it, his eyes, how much he leans). A thing he holds goes between his palm and his thumb, and the thumb is on the side of his face."""
    dark = CREAM if c == PALM else SCREEN; deep = SKINS[c][0]; two = lambda art: art + flip(art); arm = lambda d, top=23, low=47: limb(c, (d, 23)) + side(c, top, low)
    rest = line(DOWN, deep, 7) + fill(DOWN, c) + (side(c, 14, 83) if tall else line("M92.7 14C93.6 24 94 34 94 43C94 57 89 71 81 82", deep, 7)); other = flip(rest)
    grab = lambda x, y, half, art: art + limb(c, (f"M{x - half + 1} {y + 21}H{x + half - 1}", 29), (f"M{x + half} {y + 17}L{x + half - 5} {y + 5}", 25), (f"M{x - half - 2} {y + 14}L{x - half + 10} {y - 8}", 14))
    hold = lambda x, y, half, art: (other + arm(f"M80 30C102 46 {x + 4} {y + 54} {x} {y + 28}", 23.5, 48.5), grab(x, y, half, art))
    grip = lambda x, y, art: art + limb(c, (f"M{x - 6} {y}H{x + 7}", 29), (f"M{x - 11} {y - 3}L{x - 13} {y - 20}", 13))
    carry = lambda half, y, art: art + two(limb(c, (f"M88 26C108 54 {half + 32} {y + 18} {half + 6} {y + 8}", 23), (f"M{half + 5} {y + 7}L{half - 9} {y + 5}", 27), (f"M{half + 5} {y + 2}L{half - 7} {y - 12}", 14)))
    chest = limb(c, ("M88 26C104 70 62 92 30 78", 23), *mitt(32, 78, -76, 1, 16))
    if kind == "cheer": return "", two(raised(c)), "happy", 0
    if kind == "wave": return other, raised(c), "open", -5
    if kind == "five": return other + arm("M80 30C98 28 100 0 88 -22", -20, 37.5), limb(c, *mitt(88, -30, 0, -1, 20)) + line("M94 -84L89 -95M84 -78L74 -86", CREAM, 5), "happy", 0
    if kind == "love": return "", put(0, 72, 0, heart(), 1.15) + two(limb(c, ("M88 26C106 58 76 98 48 92", 23), *mitt(46, 91, -72, 1, 14))), "love", 0
    if kind == "thumb": return other + arm("M80 30C104 36 114 14 109 -6", 21.5, 43.5), limb(c, ("M104 -20H115", 35), ("M97 -26C97 -36 96 -44 93 -52", 17)), "wink", -4
    if kind == "think": return other, limb(c, ("M88 26C104 76 72 94 46 72", 23), ("M46 68L20 56", 27), ("M50 62L44 44", 16)), "hmm", 5
    if kind == "shy": return "", two(limb(c, ("M88 26C108 62 72 94 34 86", 23), *mitt(32, 86, -66, 1, 13))), "ring", 0
    if kind == "crossed": return "", flip(limb(c, ("M88 26C98 74 40 98 -30 84", 23))) + limb(c, ("M88 26C98 78 34 100 -20 72", 23), *mitt(-22, 72, -68, 1, 16)) + flip(limb(c, *mitt(-50, 76, -50, 1, 14, 26))), "cool", 0
    if kind in ("phone", "photo"): return *hold(105, -28, 25, put(105, -61, 5, handset(self_(extra or MANGO) if kind == "photo" else slab(-15, -28, 21, 12, 5, CREAM) + slab(-6, -12, 21, 12, 5, LIME) + slab(-15, 4, 24, 12, 5, CREAM)))), "wink" if kind == "photo" else "half", -4
    if kind == "cup": return "", line("M-9 42C-14 35 -3 30 -8 22M9 42C4 35 15 30 10 22", CREAM, 4.5) + carry(38, 80, put(0, 78, 0, mug(c, False))), "shut", 0
    if kind == "toast": return other + arm("M80 30C98 28 102 4 88 -20", -18, 37.5), grip(84, -24, put(86, -56, 6, glass())), "happy", 0
    if kind == "drink": return other + arm("M80 30C112 40 142 28 138 2", 21.5, 44.5), put(106, -10, 0, mug(c)) + limb(c, ("M136 -5V6", 28), ("M133 -9L121 -19", 13)), "shut", 0
    if kind == "shout": return other + arm("M80 30C98 36 110 26 104 8", 24.5, 49), put(86, -26, -50, horn()) + limb(c, ("M95 3H108", 28), ("M92 -1L88 -15", 13)), "open", -5
    if kind == "music": return other + arm("M80 32C112 42 120 30 112 14"), limb(c, *mitt(112, 8, -20, -1, 13, 28)), "shut", 7
    if kind == "sign": return other + arm("M80 30C102 38 114 30 107 10"), grip(106, 2, line("M106 22V-60", "#d8c79a" if c != PALM else CREAM, 9) + put(106, -92, 4, board())), "open", 0
    if kind == "idea": return other + arm("M80 30C102 34 112 14 107 -8", 21.5, 43.5), grip(106, -14, put(106, -68, 4, disc(0, 0, 29, CREAM) + slab(-13, 18, 26, 32, 6, CREAM) + line("M-10 31H10", CLAY, 5) + fill("M5 -20L-13 4H-2L-6 20L13 -5H2Z", MANGO))), "star", -4
    if kind == "game": return "", carry(57, 80, fill("M-34 54H34C54 54 60 74 62 94C63 110 46 112 38 100L32 92H-32L-38 100C-46 112 -63 110 -62 94C-60 74 -54 54 -34 54Z", dark) + line("M-10 64V76M-16 70H-4", CREAM if dark == SCREEN else SCREEN, 5) + disc(10, 74, 4.5, LIME) + disc(19, 66, 4.5, PINK)), "squeeze", 0
    if kind == "laptop": return "", carry(50, 86, slab(-54, 48, 108, 62, 9, CREAM) + slab(-60, 103, 120, 10, 5, "#d8c79a") + put(0, 76, 0, disc(0, 0, 13, MANGO) + slab(-8, -5, 6, 9, 3, CREAM) + slab(2, -5, 6, 9, 3, CREAM))), "half", 0
    if kind == "pizza": return *hold(104, -28, 26, put(104, -58, 0, slice_(c))), "love", -4
    if kind == "give": return other + arm("M80 30C104 34 110 16 104 0", 21.5, 43.5), limb(c, ("M96 -7H113", 27), ("M91 -13L85 -30", 14)) + put(106, -50, 0, heart(), .84), "happy", 3
    if kind == "chest": return other, chest, "happy", 3
    if kind == "lift": return "", raised(c, LIFT, 0, 1, 11, 41) + flip(chest), "open", 0
    if kind == "hoist": return "", two(raised(c, LIFT, 0, 1, 11, 41)), "squeeze", 0
    if kind == "doze": return two(rest), "".join(put(x, y, -10, line("M-6 -7H6L-6 7H6", BLUE, w), k) for x, y, k, w in ((-60, -82, .9, 5), (-78, -100, 1.3, 4))), "shut", 13
    return two(rest), "", "open", 0
def from_back(kind, c, extra=None):
    """What he does when we see his back. What he holds up is in front of him, farther from us than his body, so all of it goes behind him: (arms and things behind his body, nothing over it, his eyes, how much he leans)."""
    other = flip(limb(c, ("M80 20C102 38 108 60 98 76", 25))); thumb = lambda x, y, u, v: limb(c, (f"M{x} {y}L{u} {v}", 15)) + line(f"M{x} {y - 2}V{y}", c, 23)
    up = lambda x, y: (f"M66 34C104 34 {x + 2} {y + 62} {x + 2} {y + 26}", 23); grasp = lambda x, y, half, art: limb(c, up(x, y), (f"M{x - half + 3} {y + 7}H{x + half + 4}", 33)) + art + thumb(x + half + 9, y + 8, x + half - 15, y + 2)
    if kind == "wave": return other + put(-6, 0, 0, raised(c, HIGH.replace("M99.6 41C114 36", "M76 50C108 46") + "C98 18 90 22 76 24", 14, .95)), "", "open", 0
    if kind == "photo": return other + grasp(118, -62, 25, put(118, -90, 5, handset(self_(extra or MANGO)))), "", "wink", 0
    if kind == "toast": return other + grasp(116, -66, 18, put(116, -82, 5, glass())), "", "happy", 0
    if kind == "give": return other + limb(c, up(112, -58), ("M103 -46H121", 30), ("M126 -50L133 -66", 15)) + put(112, -84, 4, heart(), .95), "", "happy", 0
    if kind == "sign": return other + line("M112 -16V-104", "#d8c79a", 9) + put(112, -132, 4, board()) + limb(c, up(110, -46), ("M105 -38H117", 34), ("M103 -42L97 -58", 16)), "", "open", 0
    if kind == "thumb": return other + limb(c, ("M66 34C104 34 118 14 117 -12", 23), ("M110 -34H122", 38), ("M103 -40C101 -48 99 -53 96 -59", 21)), "", "wink", 0
    if kind == "music": return other + limb(c, ("M66 42C122 58 144 28 128 0", 23), ("M122 2L118 -20", 31)), thumb(124, -4, 101, 0), "shut", 0
    return flip(other) + other, "", "open", 0
def eyes_(mood, a, b): return (slab(-60, -42, 120, 12, 5, SUN) + slab(-54, -40, 48, 38, 14, SUN) + slab(6, -40, 48, 38, 14, SUN) + line("M-44 -24L-34 -33M16 -24L26 -33", CREAM, 5)) if mood == "cool" else ink(dots(mood, a * 8, -20 + b * 5, 50, (a, b), 12), {"love": PINK, "star": SUN, "shine": SUN}.get(mood, MOON))
def manguito(x, y, k, c, kind="calm", s=1, look=(0, 0), turn=0, egg=EGG, vine=(LIME, FOREST), mood=None, sway=0, leaf=1, extra=None, back=False, pressed=0):
    """One of them: his body and, apart, what goes over it, so that in a row nobody covers a hand. s: the side of the hand he uses. egg: in a crowd his body goes on under the next row; WHOLE is all of him."""
    behind, over, eyes, lean = from_back(kind, c, extra) if back else pose(kind, c, extra, egg == EGG); a, b = look; tone = SKINS[c]; dark = CREAM if c == PALM else SCREEN
    band = line("M-97 -14C-100 -78 -56 -109 0 -109C56 -109 100 -78 97 -14", dark, 12) if kind == "music" else ""; pads = "".join(slab(q * 98 - 14, -30, 28, 50, 13, dark) + slab(q * 110 - 4, -20, 9, 30, 4.5, LIME if c != LIME else MANGO) for q in (-1, 1)) if kind == "music" else ""
    top = put(0, -99, sway, f'<g transform="scale({leaf} 1)">' + line("M0 2C2 -14 8 -27 19 -37", vine[1], 12) + fill("M-1 -3C-30 -2 -49 -18 -51 -49C-24 -50 -2 -34 -1 -3Z", vine[0]) + line("M-10 -14L-29 -31", vine[1] if vine[1] != vine[0] else SKINS.get(vine[0], (PALM,))[0], 3) + "</g>")
    gloss = fill(SHINE, "#fff", 'opacity=".18"'); shine = line("M-73 -47C-63 -70 -46 -87 -25 -92", tone[2], 6)
    face = line("M-62 -40C-52 -66 -30 -80 -8 -82", tone[2], 9) + line("M-68 -18L-69 -12", tone[2], 9) if back else shine + f'<g transform="translate({n(a * 9)} {n(b * 4)}) scale({n(100 - abs(a) * 5)}e-2 1)">{fill(VISOR, SCREEN)}{eyes_(mood or eyes, a, b)}{gloss}</g>'
    if pressed: top = put(0, -99, 0, f'<g transform="scale({pressed} 1)">' + line("M0 2C30 0 56 0 74 -12", vine[1], 11) + fill("M44 8C58 -6 84 -4 104 14C84 30 56 28 44 8Z", vine[0]) + line("M58 9L84 12", vine[1] if vine[1] != vine[0] else SKINS.get(vine[0], (PALM,))[0], 3) + "</g>")
    place = f'<g transform="translate({n(x)} {n(y + 60 * k)}) rotate({n(lean * s + turn)}) scale({k:.3f}) translate(0 -60)">'
    return f"{place}{behind if s > 0 else flip(behind)}{line(egg, tone[0], 7)}{fill(egg, c)}{fill(SHADE[egg], tone[1])}{band}{face}{top}{pads}</g>", f"{place}{over if s > 0 else flip(over)}</g>"
CAST = """
think> five> +five< phone> +nod calm/wide game calm/half doze>
thumb> calm laptop give>/open +chest>/love calm</shut wave> chest>/open calm/ring
crossed sign> calm/half pizza> +want> crossed shout> +wow< calm/shut
wave>/wink game photo> +near love idea> think< calm/open love
toast>/wink +toast</star calm/wide sign< calm/doubt cup wave< shy calm/love
doze< five>/open +five</squeeze laptop calm/wink shout> +wow< calm/wide laptop
cup calm/doubt music< calm think> doze< idea< love calm/shut
crossed cheer shy thumb< cup toast> +toast< calm/star calm/wink
"""
SHIFT = (36, 113, 38, 102, 17, 130, 28, 105) # where each row starts, so that heads show between the heads in front
MANNERS = {"near": ("calm", "happy"), "want": ("calm", "star"), "wow": ("shy", "ring"), "hey": ("wave", "star"), "nod": ("calm", "wink")}
ROOM = {"phone": 46, "photo": 50, "pizza": 46, "give": 44, "idea": 44, "sign": 50, "shout": 50, "thumb": 42, "wave": 32, "five": 23, "toast": 23}; BOTH = {"cheer": 40, "music": 40, "laptop": 14, "game": 14, "doze": 8}; CHEST = ("cup", "laptop", "game", "love", "shy", "crossed", "think", "chest"); LOOSE = (*ROOM, "cheer", "music", "laptop", "game") # drawn after their neighbours, so nobody cuts an arm
def crowd(down, big, seed, wrap=True):
    """CAST in rows, half a step aside every other one, so close that each one covers the feet of the two behind. A hand in the air gets room next to it. > or <: the side of his busy hand. +: he belongs with the one before, so both stand level and look at each other. No neighbours share a colour, also around the edges."""
    random.seed(seed); who = []; gap = lambda a, b, size: (b - a + size / 2) % size - size / 2
    for r, row in enumerate(CAST.strip().split("\n")):
        words = row.split(); cols = len(words); busy = []
        for word in words: kind, _, mood = re.sub("[+<>]", "", word).partition("/"); kind, own = MANNERS.get(kind, (kind, None)); busy.append((kind, mood or own, -1 if "<" in word else 1 if ">" in word else random.choice((-1, 1))))
        need = [ROOM.get(k, 0) * (s > 0) + BOTH.get(k, 0) + ROOM.get(k2, 0) * (s2 < 0) + BOTH.get(k2, 0) for (k, _, s), (k2, _, s2) in zip(busy, busy[1:] + busy[:1])]; step = (1600 - sum(need)) / cols; x = SHIFT[r]
        for c, (kind, mood, s) in enumerate(busy):
            tied = words[c][0] == "+"; paired = words[(c + 1) % cols][0] == "+"; dy = who[-1]["y"] - r * down if tied else random.uniform(-13, -4) if kind in ("laptop", "game", "cup", "love") else random.uniform(-10, 13)
            who.append(dict(r=r, x=x, y=r * down + dy, k=1 if tied or paired else random.uniform(.97, 1.01), kind=kind, mood=mood, s=s, look=((-.75 if tied else .75), .1) if tied or paired else random.choice([(0, 0), (.7, 0), (-.7, .1), (.5, -.6), (-.5, -.6), (0, .5), (-.6, .4)]), turn=0 if tied or paired else random.uniform(-4, 4))); x += step + need[c]
    rows = r + 1; tall = rows * down; near = lambda a, wide, *back: [b for b in who if b is not a and (a["r"] - b["r"]) % rows in back and abs(gap(a["x"], b["x"], 1600)) < wide]
    beside = [[*near(one, 240, 0), *near(one, 155, 1, rows - 1)] for one in who]; free = lambda i: [k for k in SKINS if k not in [b.get("c") for b in beside[i]]]
    while not all("c" in one for one in who):
        i = min((i for i, one in enumerate(who) if "c" not in one), key=lambda i: len(free(i)) + random.random()); many = [b.get("c") for b in who]
        if free(i): who[i]["c"] = min(free(i), key=lambda k: many.count(k) + random.uniform(0, 3))
        else: [b.pop("c", None) for b in beside[i] if random.random() < .5]
    for one in who:
        held = [gap(one["x"], b["x"], 1600) for b in near(one, 135, 1) if b["kind"] in CHEST]; left, right = any(d < 0 for d in held), any(d > 0 for d in held); one["leaf"] = -1 if left and not right else 1; one["sway"] = one["leaf"] * (20 if left and right else random.uniform(-20, -11))
    for one in who:
        backs = {b["c"] for b in near(one, 130, 1, 2)} | {one["c"], PALM}; leaf = next(k for k in (LIME, FOREST) if k not in backs); one["vine"] = (leaf, LIME if one["c"] == PALM and leaf == LIME else FOREST); one["extra"] = min(near(one, 300, 0), key=lambda b: gap(one["x"], b["x"], 1600) * one["s"] % 1600)["c"] if one["kind"] == "photo" else None
        if one["kind"] == "doze" and any(b["leaf"] == -one["leaf"] and gap(one["x"], b["x"], 1600) * one["leaf"] < 0 for b in near(one, 200, 0)): one["sway"] = one["leaf"] * 20
    out = []
    for r in range(-1 if wrap else 0, rows + 1):
        row = []
        for one, side in ((one, side) for one in who if one["r"] == r % rows for side in (-1600, 0, 1600)):
            x, y = one["x"] + side, one["y"] + (r - one["r"]) * down + (0 if wrap else 200)
            if -150 * big < x < 1600 + 150 * big and y < (1600 if wrap else 1100) + 160 * big: row.append((y + 30 * (one["kind"] in LOOSE) + 30 * (one["kind"] in ("laptop", "game")), one["kind"] in CHEST, manguito(x, y, big * one["k"], egg=WHOLE, **{k: v for k, v in one.items() if k not in ("r", "x", "y", "k")})))
        row.sort(key=lambda one: one[0]); out += [a + b * chest for _, chest, (a, b) in row] + [b for _, chest, (_, b) in row if not chest]
    return "".join(out)
PILE = [(MANGO, "love", 1, None), (LIME, "lift", -1, "wink"), (SUN, "cup", 1, None), (PALM, "crossed", -1, None), (AMBER, "hoist", 1, None), (LIME, "laptop", 1, None), (MANGO, "lift", 1, "happy"), (SUN, "think", 1, None), (PALM, "game", -1, "star"), (AMBER, "shy", 1, "ring")]
def pile(tall=1500, k=.74):
    """One on top of the other. The one above sits on his sprout, so it comes out on the side with no hand in the way."""
    step = tall / len(PILE); bodies = hands = ""
    for r in range(len(PILE), -2, -1):
        c, kind, s, mood = PILE[r % len(PILE)]; lean = 1 if r % 2 else -1; a, b = manguito(100 + (kind != "hoist") * lean * 5, (r + .5) * step, k, c, kind, s, (lean * .5, -.35 if kind in ("lift", "hoist", "shy") else .1), (kind != "hoist") * lean * 3, WHOLE, (SKINS[PALM][2],) * 2 if c == LIME else (LIME, LIME), mood, pressed=-s if kind == "lift" else lean); bodies += a; hands += b
    return bodies + hands
save("crowd", 1600, crowd(200, 1.03, 19), PALM)
open(f"{OUT}/crowd-front.svg", "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1100" width="1600" height="1100">{crowd(200, 1.03, 44, False)}</svg>\n')
open(f"{OUT}/strip.svg", "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 1500" width="200" height="1500"><rect width="200" height="1500" fill="{FOREST}"/>{pile()}</svg>\n')
# ---------- words: what he says, in rows of every size that ride one slow wave. The signs of code are the font's own, one word now and then is by hand, and some of the O are him ----------
import pathops, uharfbuzz as hb
from fontTools.pens.basePen import BasePen
T = 1600; mix = lambda p, q, t=.5: (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)
class Curves(BasePen):
    """Any drawing as closed rings of cubic curves: the first point, and then three for each curve. put: where each point goes."""
    def __init__(self, glyphs=None, put=lambda p: p): super().__init__(glyphs); self.rings = []; self.put = put
    def _moveTo(self, p): self.rings.append([self.put(p)])
    def _curveToOne(self, *p): self.rings[-1] += map(self.put, p)
    def _lineTo(self, p): a, b = self.rings[-1][-1], self.put(p); self.rings[-1] += [mix(a, b, 1 / 3), mix(a, b, 2 / 3), b]
class Face:
    """A font that sets a line with its own features, so the signs and the handwriting join by themselves."""
    def __init__(self, name): file = f"{REPO}/font/{name}"; font = TTFont(file); self.glyphs = font.getGlyphSet(); self.names = font.getGlyphOrder(); self.hb = hb.Font(hb.Face(hb.Blob.from_file_path(file)))
    def line(self, text, k=1, air=0):
        """[(name of the glyph, its rings)] in ems with y down, and how long the line is."""
        run = hb.Buffer(); run.add_str(text); run.guess_segment_properties(); hb.shape(self.hb, run, {"case": text != text.lower() and text == text.upper()}); x = 0; out = []
        for info, at in zip(run.glyph_infos, run.glyph_positions):
            name = self.names[info.codepoint]; pen = Curves(self.glyphs, lambda p, dx=x + at.x_offset, dy=at.y_offset: ((p[0] + dx) * k / 1000, -(p[1] + dy) * k / 1000)); self.glyphs[name].draw(pen); out.append((name, pen.rings)); x += at.x_advance + air
        return out, (x - air) * k / 1000
BLACK, EXTRA, SCRIPT = Face("otf/Manguito-Black.otf"), Face("otf/Manguito-ExtraBold.otf"), Face("hand/ManguitoHand.ttf"); SIGNS = {"=>", "->", "</>", "!==", "&&", "//"}
HAND = .9 # an o by hand is 505 tall in its font and Manguito's is 454, so at this size they look the same
def said(text, face):
    """One piece of a row: word, sign, or hand when it comes between asterisks. And its glyphs and its length, in ems."""
    if text[0] == "*": return "hand", *SCRIPT.line(text.strip("*"), HAND)
    return "sign" if text in SIGNS else "word", *face.line(text, air=40)
ROWS = [(BLACK, "¡HOLA!|=>", MANGO, CREAM, SUN, CREAM), (EXTRA, "Sirve media|*idea*|//|Half an idea is fine|//", FOREST, LIME, MANGO, SUN), (BLACK, "MANGUITO|</>", CREAM, MANGO, PALM, PALM), (EXTRA, "almost|!==|done|//|casi|!==|*listo*|//", SCREEN, MOON, MANGO, LIME),
    (EXTRA, "*Épale*|&&|Hello|&&", LIME, FOREST, PALM, FOREST), (BLACK, "¿Qué vamos a hacer?|=>|What are we building?|=>", SUN, BARK, MANGO, BARK), (BLACK, "DALE|&&|LISTO|&&", PALM, SUN, LIME, SUN), (EXTRA, "Échale un ojo|//|*Go on,*|I'm listening|//", MANGO, CREAM, SUN, SUN),
    (BLACK, "IDEA|=>|APP|=>", FOREST, LIME, MANGO, LIME), (EXTRA, "Pasa y|*mira*|//|Come and have a look|//", SUN, PALM, MANGO, PALM)]
ROWS = [([said(p, face) for p in text.split("|")], *tints) for face, text, *tints in ROWS]
space = lambda parts, i: .34 if "sign" in (parts[i][0], parts[(i + 1) % len(parts)][0]) else .25
HIGH = [[pick(p[1] for part in parts for _, rings in part[1] for ring in rings for p in ring) for pick in (min, max)] for parts, *_ in ROWS]; LONG = [sum(part[2] + space(parts, i) for i, part in enumerate(parts)) for parts, *_ in ROWS]; SIZE = [T / long for long in LONG]
# Each row is as tall as its words need to go around once. The wave makes a row longer, so its size is found in a few steps
w1 = 2 * math.pi / T; wave = lambda y, x: y + 42 * np.sin(w1 * (x + y)) + 10 * np.sin(2 * w1 * (x - y) + 1); XS = np.arange(-T, 2 * T + 1, 4.); mids = XS[:-1] + 2
for _ in range(6):
    need = [size * (b - a) for size, (a, b) in zip(SIZE, HIGH)]; air = (T - sum(need)) / sum(size ** .5 for size in SIZE); TALL = [tall + air * size ** .5 for tall, size in zip(need, SIZE)]; TOP = [sum(TALL[:i]) for i in range(len(ROWS))]
    WAY = [np.concatenate([[0], np.cumsum(4 * tall / (wave(top + tall, mids) - wave(top, mids)))]) for top, tall in zip(TOP, TALL)]; WAY = [way - way[T // 4] for way in WAY]; LOOP = [way[T // 2] for way in WAY]; SIZE = [loop / long for loop, long in zip(LOOP, LONG)]
def place(r, u, v):
    """From a flat row to the wave: u along it, v down from its middle. Letters turn and grow with it and are never stretched. Gives x, y, how much bigger and the turn."""
    x = float(np.interp(u, WAY[r], XS)); a, b, l, m = (float(wave(TOP[r] + TALL[r] * k, x + d)) for k, d in ((0, 0), (1, 0), (.5, -1), (.5, 1))); s = (b - a) / TALL[r]; tilt = math.atan((m - l) / 2); return x - math.sin(tilt) * v * s, (a + b) / 2 + math.cos(tilt) * v * s, s, tilt
def halves(ring):
    """The same ring with every curve cut in two, so it can bend."""
    out = ring[:1]
    for i in range(0, len(ring) - 1, 3): a, b, c, d = ring[i:i + 4]; ab, bc, cd = mix(a, b), mix(b, c), mix(c, d); one, two = mix(ab, bc), mix(bc, cd); out += [ab, one, mix(one, two), two, cd, d]
    return out
trace = lambda rings, put=lambda p: p: "".join("M" + " ".join(map(n, put(ring[0]))) + "".join("C" + " ".join(n(c) for p in ring[i:i + 3] for c in put(p)) for i in range(1, len(ring), 3)) + "Z" for ring in rings)
span = lambda ring: [(min(p[k] for p in ring), max(p[k] for p in ring)) for k in (0, 1)]
def him(hole, mood, put, tilt):
    """His round screen inside an O, a bit wider than the hole: that leaves a ring as thick as the other letters."""
    (x0, x1), (y0, y1) = span(hole); mid = ((x0 + x1) / 2, (y0 + y1) / 2); x, y = put(mid); k = math.dist(put((x0, 0)), put((x1, 0))) * OPEN / 100
    return fill(trace([[mix(mid, p, OPEN) for p in hole]], put), SCREEN) + f'<g transform="translate({n(x)} {n(y)}) rotate({n(math.degrees(tilt))}) scale({k:.3f})">{ink(dots(mood, 0, 1, 49, (0, 0), 10), MOON)}{fill("M-41 -4C-41 -26 -26 -40 -6 -42C-16 -30 -23 -16 -25 2C-32 4 -40 2 -41 -4Z", "#fff", GLOSS)}</g>'
GLOSS = 'opacity=".16"'; OPEN = 1.16; MOOD = iter(["open", "wink", "happy"]); xs = np.arange(-40., T + 41, 20); body = letters = ""
for r, (parts, back, *tints) in enumerate(ROWS):
    sides = [list(zip(xs, wave(TOP[r] + more, xs))) for more in (0, TALL[r] + 1)]; size = SIZE[r]; base = -size * sum(HIGH[r]) / 2; u = size * .17 + r * 397 % T; near = [down for down in (-T, 0, T) if TOP[r] + down < T + 90 and TOP[r] + TALL[r] + down > -90]
    for down in near: body += fill("M" + "L".join(f"{n(x)} {n(y + down)}" for x, y in sides[0] + sides[1][::-1]) + "Z", back)
    for i, (kind, glyphs, long) in enumerate(parts):
        moods = [next(MOOD) if name == "O" else None for name, _ in glyphs]
        for at in (u - LOOP[r], u, u + LOOP[r]):
            if place(r, at + long * size, 0)[0] < -60 or place(r, at, 0)[0] > T + 60: continue
            screens = curves = ""
            for (name, rings), mood in zip(glyphs, moods):
                if kind == "hand": curves += trace([halves(ring) for ring in rings], lambda p: place(r, at + p[0] * size, base + p[1] * size)[:2]); continue
                (a, b), _ = span(sum(rings, [])) if rings else ((0, 0), 0); x, y, s, tilt = place(r, at + (a + b) / 2 * size, base); c, d = s * size * math.cos(tilt), s * size * math.sin(tilt)
                turned = lambda p: (x + (p[0] - (a + b) / 2) * c - p[1] * d, y + (p[0] - (a + b) / 2) * d + p[1] * c)
                curves += trace(rings, turned)
                if mood: screens += him(min(rings, key=lambda ring: span(ring)[0][1] - span(ring)[0][0]), mood, turned, tilt)
            one = fill(curves, tints[("word", "sign", "hand").index(kind)]) + screens; letters += "".join(f'<g transform="translate(0 {down})">{one}</g>' if down else one for down in near)
        u += (long + space(parts, i)) * size
save("words", T, body + letters, MANGO)
# ---------- icons: a pile of stickers of his things, his signs and his words, each one cut around its shape, with no place left for another ----------
T = 1200; CELL = 4; STICKERS = "bot say:*épale* rocket coffee|face:love:MANGO say:</> pizza headphones say:=> idea bot game|chat say:*listo* mobile-code say:&& vinyl bot2 mic like face:wink:LIME keyboard cool braces repairs laptop-code face:happy:SUN music|star care terminal cursor branch say:!== plug ask by-hand sleepless bolt watch sparkles gift send trophy".split("|")
PAPER = [(CREAM, MANGO), (SCREEN, MOON), (SUN, MANGO), (MANGO, CREAM), (CREAM, PALM), (PALM, LIME), (LIME, SCREEN), (SCREEN, SUN), (MANGO, SUN), (BLUE, SCREEN), (SCREEN, AMBER), (SUN, BARK)]; LOUD = [(CREAM, MANGO), (SUN, BARK), (MANGO, CREAM), (LIME, SCREEN)]; OWN = {"care": (CREAM, "#c2264b"), "star": (MANGO, SUN), "pizza": (BARK, SUN), "coffee": (CREAM, PALM), "bolt": (SUN, MANGO), "say:*épale*": (SUN, BARK)}; ROUND = {"headphones", "music", "braces", "branch", "cursor", "bolt", "sparkles", "by-hand", "mic", "watch"}
def rings_of(d):
    """The rings of a drawing written with M L H V C Z."""
    pen = Curves(); x = y = 0
    for op, rest in re.findall(r"([MLHVCZ])([^MLHVCZ]*)", d):
        v = [float(c) for c in re.findall(r"-?[\d.]+", rest)]
        if op == "C": pen.rings[-1] += zip(v[::2], v[1::2]); x, y = v[-2:]
        for p in [] if op in "CZ" else [(v[0], y)] if op == "H" else [(x, v[0])] if op == "V" else zip(v[::2], v[1::2]): (pen._moveTo if op == "M" else pen._lineTo)(p); x, y = p
    return pen.rings
def solid(rings):
    """One shape with no holes."""
    whole = pathops.Path()
    for ring in rings:
        one = pathops.Path(); pen = one.getPen(); pen.moveTo(ring[0]); [pen.curveTo(*ring[i:i + 3]) for i in range(1, len(ring), 3)]; pen.closePath(); whole = pathops.op(whole, one, pathops.PathOp.UNION)
    return whole
def rings_in(path): path.convertConicsToQuads(.05); pen = Curves(); path.draw(pen); return pen.rings
def grown(path, by):
    """by under zero: smaller."""
    rim = pathops.Path(path); rim.stroke(abs(by) * 2, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4); rim.convertConicsToQuads(.02); return pathops.op(path, rim, pathops.PathOp.UNION if by > 0 else pathops.PathOp.DIFFERENCE)
def paper(rings, edge, join):
    """The line of the cut: the same paper all around, with no holes and no pinched corners."""
    out = rings_in(grown(solid(rings_in(grown(solid(rings), edge + join))), -join)); return [max(out, key=lambda ring: np.prod([b - a for a, b in span(ring)]))]
shape_of = lambda name: rings_of(re.search(r' d="([^"]+)"', open(f"{REPO}/icons/svg/{name}.svg").read())[1])
ARM = [(2.95, 14.7), (3.25, 14.7), (3.45, 14.9), (3.43, 15.25), (3.38, 16.1), (3.4, 16.7), (3.52, 17.25), (4.1, 17.5), (4.75, 17.95), (5.1, 18.45), (5.6, 19.2), (4.75, 20.05), (4, 19.55), (4.1, 20.3), (3.95, 21.7), (2.6, 21.7), (1.6, 21.7), (1.12, 20.9), (1.1, 19.7), (1.08, 18), (1.7, 16.2), (2.62, 14.95), (2.7, 14.8), (2.8, 14.7), (2.95, 14.7)]
flip = lambda ring: [(-x, y) for x, y in ring]
def small(leaf, k, turn=9, by=.63):
    """One of the two leaves of the green manguito: smaller and closer to the middle than the big one's, so the pair fits on the same paper."""
    ca, sa = by * math.cos(math.radians(turn)), by * math.sin(math.radians(turn)); return [((x + 1.05 * k) * ca - (y + 6.8 * k) * sa - .55 * k, (x + 1.05 * k) * sa + (y + 6.8 * k) * ca - 6.8 * k) for x, y in leaf]
def bot(rings, k, skin, deep):
    """Manguibot from his icon, with a thumb on each hand; the green manguito has a second leaf where the big one has the vine."""
    body, visor, leaf, _, _, *eyes, top = rings; arm = [((x - 12) * k, (y - 11.95) * k) for x, y in ARM]; arms = [trace([one]) for one in (arm, flip(arm))]
    return "".join(fill(trace([ring]), c) for ring, c in ((body, skin), (visor, SCREEN), (leaf, PALM), (top, PALM), *((eye, MOON) for eye in eyes))) + "".join(line(d, CREAM, 1.5 * k) + fill(d, deep) for d in arms)
def make(name, size, edge, cut=False):
    """A sticker around 0 0: its paper, and what goes on it for each pair of colours."""
    kind, _, rest = name.partition(":"); fit = lambda rings, k: [[((x - (a + b) / 2) * k, (y - (c + d) / 2) * k) for x, y in ring] for (a, b), (c, d) in [span(sum(rings, []))] for ring in rings]; wide = lambda rings: np.subtract(*span(sum(rings, []))[0][::-1])
    if kind == "face": mood, skin = rest.split(":"); rings = fit(rings_of(FACE), size / 124); k = size / 124; return paper(rings, edge * 1.5, 1), (globals()[skin], ""), lambda _: fill(trace(rings), SCREEN) + f'<g transform="translate(0 {n(5 * k)}) scale({k:.3f})">{ink(dots(mood, 0, -4, 52, (0, 0), 12), PINK if mood == "love" else MOON)}{fill(SHEEN, "#fff", GLOSS)}</g>'
    if kind[:3] == "bot": rings = fit(shape_of("robot"), size / 24); leaf = small(rings[2], size / 24); two = [*rings[:2], leaf, *rings[3:-1], flip(leaf)] if kind == "bot2" else rings; return paper(two if cut else rings, edge, edge * 1.4), (CREAM, ""), lambda _: bot(two, size / 24, *(MANGO, "#d85a04") if kind == "bot" else (LIME, "#6fc43c"))
    if kind == "say": rings = [ring for _, one in said(rest, BLACK)[1] for ring in one]; rings = fit(rings, size * (1.3 if rest[0] == "*" else .95) / wide(rings)); return paper(rings, edge * 1.25, edge * 2), None, lambda ink_: fill(trace(rings), ink_)
    if kind in ROUND: rings = fit(shape_of(kind), size / 24 * .62); r = size / 2; c = r * .5523; return [[(r, 0), (r, c), (c, r), (0, r), (-c, r), (-r, c), (-r, 0), (-r, -c), (-c, -r), (0, -r), (c, -r), (r, -c), (r, 0)]], None, lambda ink_: fill(trace(rings), ink_, EVEN)
    rings = fit(shape_of(kind), size / 24); return paper(rings, edge, edge), None, lambda ink_: fill(trace(rings), ink_, EVEN)
EVEN = 'fill-rule="evenodd"'
def cells(rings, turn):
    """The cells a sticker takes, its middle in the middle."""
    ca, sa = math.cos(math.radians(turn)), math.sin(math.radians(turn)); dots_ = [((1 - t) ** 3 * a[k] + 3 * t * (1 - t) ** 2 * b[k] + 3 * t * t * (1 - t) * c[k] + t ** 3 * d[k]) for ring in rings for i in range(0, len(ring) - 1, 3) for a, b, c, d in [ring[i:i + 4]] for t in (0, .25, .5, .75) for k in (0, 1)]; spots = [(x * ca - y * sa, x * sa + y * ca) for x, y in zip(dots_[::2], dots_[1::2])]
    half = int(max(max(abs(x), abs(y)) for x, y in spots) / CELL) + 2; im = Image.new("L", (2 * half + 1, 2 * half + 1)); ImageDraw.Draw(im).polygon([(x / CELL + half, y / CELL + half) for x, y in spots], 1, 1); return np.asarray(im) > 0
def grow(mask, by): return np.asarray(Image.fromarray((np.pad(mask, by) * 255).astype("uint8")).filter(ImageFilter.MaxFilter(by * 2 + 1))) > 0
kind_of = lambda name: name[:3]; away = lambda a, b: math.hypot(*((abs(p - q) + T / 2) % T - T / 2 for p, q in zip(a, b)))
random.seed(8); board = Board(T // CELL); out = []; every = " ".join(STICKERS[1:]).split(); tiny = [name for name in every if kind_of(name) not in ("say", "bot", "fac")]
for size, edge, names in ((270, 14, STICKERS[0].split()), (196, 12, STICKERS[1].split()), (146, 10, STICKERS[2].split()), (112, 9, STICKERS[3].split()), (84, 7, every + tiny), (60, 5, tiny * 4), (44, 4, tiny * 6)):
    for name in names:
        lean = 7 if kind_of(name) in ("bot", "fac") else 12 if kind_of(name) == "say" else 18; turn = random.uniform(-lean, lean); line_, own, art = make(name, size, edge); mask = cells(line_, turn); box = grow(mask, 1); touch = board.free(grow(mask, 5)); spots = np.argwhere(board.free(box) < .5); half = box.shape[0] / 2
        if not len(spots): continue
        there = lambda q: ((q[1] + half) * CELL % T, (q[0] + half) * CELL % T); same = [o[1] for o in out if o[0].split(":")[-1] == name.split(":")[-1] or kind_of(o[0]) == kind_of(name) in ("bot", "fac")]; good = [q for q in (spots[random.randrange(len(spots))] for _ in range(900)) if all(away(there(q), o) > 150 + size for o in same)]
        if not good: continue
        q = max(good, key=lambda q: touch[(q[0] - 4) % board.side, (q[1] - 4) % board.side]); board.put(mask, q[0] + 1, q[1] + 1); at = there(q); tint = own or OWN.get(name) or max(random.sample(LOUD if kind_of(name) == "say" else PAPER, 4), key=lambda p: min([(away(at, o[1]) - o[2] / 2) * (1 if o[3][0] == p[0] else 1.4) for o in out if o[3][0] == p[0] or o[3][1] == p[1]] + [500])); out.append((name, at, size, tint, turn, make(name, size, edge, True)[0], art))
def sticker(at, size, tint, turn, line_, art): a = math.radians(turn); d = size * .016 + 2; cut = trace(line_); return f'<g transform="translate({n(at[0])} {n(at[1])}) rotate({n(turn)})">{fill(cut, "#03251a", f"""transform="translate({n(d * math.sin(a))} {n(d * math.cos(a))})" """.strip())}{fill(cut, tint[0])}{art(tint[1])}</g>'
save("icons", T, "".join(sticker((x + ox, y + oy), size, *more) for _, (x, y), size, *more in out for ox in (-T, 0, T) for oy in (-T, 0, T) if all(-size * .85 < c < T + size * .85 for c in (x + ox, y + oy))), FOREST); print("eyes crowd words icons")
