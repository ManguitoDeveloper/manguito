"""Draws what the cards and the postcards need, with the manguitos and the eyes of ../brand/patterns/draw.py: his eyes in small dots (src/eyes.json) and the picture of the concert (assets/print/concert.svg).
Run: python scenes.py (it needs Pillow and numpy)"""
import json, math, os, random, re
from types import SimpleNamespace
HOME = os.path.dirname(os.path.abspath(__file__)); DRAW = f"{HOME}/../brand/patterns/draw.py"; source = open(DRAW).read(); kit = {"__file__": DRAW}
for start, end in (('"""', "os.makedirs("), ("EGG = ", 'save("crowd"')): exec(compile(source[source.index(start):source.index(end)], DRAW, "exec"), kit)
P = SimpleNamespace(**{k: v for k, v in kit.items() if not k.startswith("__")})

path = lambda spots: re.search(r' d="([^"]+)"', P.ink(spots, ""))[1]
EYES = {"open": (0, 0), "happy": (0, 0), "wink": (0, 0), "love": (0, 0), "wide": (.6, .5), "shut": (0, 0), "star": (0, 0)}
with open(f"{HOME}/src/eyes.json", "w") as f: json.dump({mood: path(P.dots(mood, 0, 0, 100, look, 20)) for mood, look in EYES.items()}, f, indent=0)

# ---------- the concert: he speaks, everyone answers, and one of them looks at you ----------
W, H = 1560, 1060; random.seed(11); body = f'<rect width="{W}" height="{H}" fill="{P.PALM}"/>'; cx, cy, big = 760, 482, 2.7
for i in range(24):
    a, b = (math.radians(15 * i + d) for d in (3.75, 11.25)); body += f'<path fill="{P.LIME}" opacity=".2" d="M{cx} {cy}L{cx + 1500 * math.cos(a):.0f} {cy + 1500 * math.sin(a):.0f}L{cx + 1500 * math.cos(b):.0f} {cy + 1500 * math.sin(b):.0f}Z"/>'
fade = lambda name, top, low, *stops: f'<linearGradient id="{name}" gradientUnits="userSpaceOnUse" x1="0" y1="{top}" x2="0" y2="{low}">' + "".join(f'<stop offset="{at}" stop-color="{ink}"/>' for at, ink in stops) + "</linearGradient>"
SKIN = "url(#skin)"; P.SKINS[SKIN] = ("#d65502", "url(#shade)", "#fff2a8")
body += '<defs><pattern id="off" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".75" fill="#31354c"/></pattern>' + fade("lit", -46, 8, (0, "#ffffff"), (1, P.MOON)) + fade("skin", -102, 115, (0, P.SUN), (.4, P.AMBER), (.85, P.MANGO)) + fade("shade", -102, 115, (0, P.AMBER), (.5, P.MANGO), (1, "#d65502")) + "</defs>"
fist = lambda x, y: P.limb(SKIN, (f"M{x - 7} {y}H{x + 9}", 36), (f"M{x - 14} {y - 6}L{x - 17} {y - 25}", 15))
horn = P.line("M2 14L10 56", P.BARK, 14) + P.line("M15 17L17 25", P.RED, 7) + P.fill("M-36 -11L22 -20C34 -23 44 -32 52 -44V44C44 32 34 23 22 20L-36 11Z", P.CREAM) + P.fill("M-36 11L22 20C34 23 44 32 52 44V26C40 14 20 8 -36 4Z", "#ebdcb4") + P.fill("M-10 -15L4 -17.2V17.2L-10 15Z", P.RED) + P.line("M-38 -9V9", P.RED, 12) + '<g transform="translate(54 0) scale(.42 1)">' + P.disc(0, 0, 48, P.RED) + P.disc(3, 0, 37, "#8f1410") + P.disc(-14, 0, 13, "#5e0a07") + "</g>"
sound = "".join(P.line(f"M{88 + i * 17} {-20 - i * 9}C{97 + i * 19} {-9 - i * 3} {97 + i * 19} {9 + i * 3} {88 + i * 17} {20 + i * 9}", P.CREAM, 6) for i in range(3))
glass = P.fill(P.VISOR, "#3a1400", 'opacity=".22" transform="translate(0 3)"') + P.fill(P.VISOR, P.SCREEN) + P.fill(P.VISOR, "url(#off)") + P.ink(P.dots("happy", 0, -20, 62, (0, 0), 20), "url(#lit)") + P.fill(P.SHINE, "#fff", 'opacity=".18"') + P.line("M55 4C54 14 52 20 49 25", "#2c2e40", 7)
body += f'<g transform="translate({cx} {cy}) rotate(-3) scale({big})">' + P.flip(P.put(-12, 0, 0, P.raised(SKIN, P.HIGH.replace("M99.6 41C114 36", "M76 50C108 46") + "C98 18 90 22 76 24", 20, 1))) + P.limb(SKIN, ("M80 34C104 62 136 70 131 44", 24)) + P.line(P.WHOLE, "#d65502", 7) + P.fill(P.WHOLE, SKIN) + P.fill(P.SHADE[P.WHOLE], P.SKINS[SKIN][1]) + P.line("M-73 -47C-63 -70 -46 -87 -25 -92", "#fff2a8", 6) + glass + P.put(0, -99, 0, P.line("M0 2C2 -14 8 -27 19 -37", "#6fc43c", 11) + P.fill("M-1 -3C-30 -2 -49 -18 -51 -49C-24 -50 -2 -34 -1 -3Z", P.LIME) + P.line("M-10 -14L-29 -31", "#5fb52d", 3)) + P.put(121, -12, -12, sound + horn) + fist(131, 35) + "</g>"
ROWS = ((726, .8), (820, .95), (918, 1.1)); YOU = 1078
CAST = (((142, P.LIME, "wave", -1), (388, P.AMBER, "wave", 1), (688, P.PALM, "calm", 1), (956, P.SUN, "give", 1), (1184, P.AMBER, "wave", -1), (1442, P.AMBER, "photo", -1)),
        ((290, P.SUN, "calm", 1), (556, P.SUN, "sign", 1), (850, P.LIME, "wave", 1), (1240, P.SUN, "calm", 1)),
        ((152, P.AMBER, "photo", 1), (456, P.LIME, "music", 1), (766, P.AMBER, "toast", 1), (YOU, P.MANGO, "wave", 1), (1366, P.LIME, "thumb", 1)))
def sprout(x, y, k, skin, r):
    """The greens of his leaf and his stem: never the colour of who stands behind it."""
    back = {c for row in CAST[:r] for at, c, *_ in row if abs(at - x - 25 * k) < 125 * k} | {P.PALM}; leaf = next((c for c in (P.LIME, P.PALM, P.FOREST) if c not in back | {skin}), P.FOREST); return leaf, P.LIME if skin == P.PALM and leaf == P.LIME else P.FOREST
for r, ((y, k), row) in enumerate(zip(ROWS, CAST)):
    drawn = [P.manguito(x, y + random.uniform(-6, 6), k, skin, do, s, turn=random.uniform(-3, 3), egg=P.WHOLE, vine=sprout(x, y, k, skin, r), mood="wink", sway=random.uniform(-4, 8), leaf=1 if x == YOU else -1, extra=P.MANGO, back=x != YOU) for x, skin, do, s in row]
    body += "".join(a for a, _ in drawn) + "".join(b for _, b in drawn)
open(f"{HOME}/assets/print/concert.svg", "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">{body}</svg>\n')
