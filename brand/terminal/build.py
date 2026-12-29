"""Draws the logo, Manguibot and the banner as text for a terminal, from their real pictures.
Run: python3 brand/terminal/build.py (needs Pillow). Writes txt/<name>.txt (plain), ansi/<name>.ans (coloured, try `cat`), ascii/<name>.ascii.txt (old consoles), png/<name>.png (to look at) and art.json (all of them, with their colours)."""
import json, os
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
DOTS = [(0, 0, 1), (0, 1, 2), (0, 2, 4), (1, 0, 8), (1, 1, 16), (1, 2, 32), (0, 3, 64), (1, 3, 128)]
EYES = (190, 224, 255)

def sprite(path, wide, box=None, dark=95):
    """A picture, `wide` dots across: what is solid, its colour, and where the screen is (left empty, so it takes the terminal's own colour)."""
    i = Image.open(path).convert("RGBA")
    if box: i = i.crop(box)
    i = i.crop(i.getchannel("A").point(lambda a: 255 if a > 200 else 0).getbbox()); big = i.width / wide; tall = round(i.height / big); i = i.resize((wide * 4, tall * 4), Image.LANCZOS)
    cells = {}
    for y in range(tall):
        for x in range(wide):
            p = [i.getpixel((x * 4 + a, y * 4 + b)) for a in range(4) for b in range(4)]; solid = [q for q in p if q[3] > 128]; skin = [q for q in solid if (max(q[:3]) - min(q[:3]) > 60 or min(q[:2]) > 200) and max(q[:3]) > dark and q[2] < max(q[:2])]
            if len(solid) >= 8: cells[x, y] = tuple(sum(q[k] for q in skin) // len(skin) for k in range(3)) if len(skin) >= 8 else None
    return cells, wide, tall

def draw(size, layers):
    """Puts sprites one over another, each with an empty line of one dot around it, so he and the ones in front stay apart. A cell has one colour, so where two meet the one with more dots keeps it."""
    page = {}
    for n, ((cells, w, h), (px, py), eyes) in enumerate(layers):
        for x, y in cells:
            for a in (-1, 0, 1):
                for b in (-1, 0, 1): page.pop((px + x + a, py + y + b), None)
        for (x, y), c in cells.items():
            if c: page[px + x, py + y] = (c, "eye" if c == EYES else n)
        for ex, ey, ew, eh in eyes:
            for a in range(ew):
                for b in range(eh): page[px + ex + a, py + ey + b] = (EYES, "eye")
    rows, colours, plain = [], [], []
    for r in range(size[1]):
        row, cs, pl = "", [], ""
        for c in range(size[0]):
            on = [(page[q], bit) for x, y, bit in DOTS if (q := (c * 2 + x, r * 4 + y)) in page]
            if not on: row += " "; cs.append(""); pl += " "; continue
            kinds = [p[1] for p, _ in on]; top = max(set(kinds), key=lambda k: (kinds.count(k), str(k))); on = [(p[0], b) for p, b in on if p[1] == top]
            m = tuple(sum(p[k] for p, _ in on) // len(on) for k in range(3)); row += chr(0x2800 + sum(b for _, b in on)); cs.append("#%02x%02x%02x" % m)
            pl += "o" if top == "eye" else "*" if m[1] > m[0] else "#" if len(on) > 3 else "."
        rows.append(row); colours.append(cs); plain.append(pl)
    return {"unicode": rows, "ascii": plain, "colors": colours}

def ansi(art): return "\n".join("".join(ch if not c else "\033[38;2;%d;%d;%dm%s" % (*bytes.fromhex(c[1:]), ch) for ch, c in zip(row, cs)) + "\033[0m" for row, cs in zip(art["unicode"], art["colors"]))

def picture(art, path, bg="#1a1b26", k=7):
    w = len(art["unicode"][0]) * 2; h = len(art["unicode"]) * 4; i = Image.new("RGB", ((w + 4) * k, (h + 4) * k), bg); d = ImageDraw.Draw(i)
    for r, (row, cs) in enumerate(zip(art["unicode"], art["colors"])):
        for c, ch in enumerate(row):
            for x, y, bit in DOTS:
                if ch != " " and ord(ch) - 0x2800 & bit: X = (c * 2 + x + 2) * k; Y = (r * 4 + y + 2) * k; d.ellipse((X, Y, X + k - 1.6, Y + k - 1.6), fill=cs[c])
    i.save(path)

ROOT = os.path.dirname(os.path.dirname(HERE))
# A green manguito is too small to come from his picture, so he is drawn here by hand: L leaf, B body, E eye, . screen
GREEN = ["..LLL.....LLL....", "..LLLL...LLLL....", "...LLLL.LLLL.....", ".....LL.LL.......", "........L........", ".....BBBBBBB.....", "...BBBBBBBBBBB...", "..BBB.......BBB..", "..BB.........BB..", ".BBB.EE...EE.BBB.", ".BBB.EE...EE.BBB.", "BBBB.EE...EE.BBBB", "BBBBB.......BBBBB", "BBBBBBBBBBBBBBBBB", ".BBBBBBBBBBBBBBB.", "...BBBBBBBBBBB..."]

def green():
    cells = {}
    for y, row in enumerate(GREEN):
        for x, ch in enumerate(row):
            down = max(0, (y - 5) / 10)
            if ch != ".": cells[x, y] = {"L": (126, 206, 62), "E": EYES}.get(ch) or tuple(round(a + (b - a) * down) for a, b in zip((150, 226, 70), (40, 120, 34)))
            elif 7 <= y <= 12 and 3 < x < 13: cells[x, y] = None
    return cells, len(GREEN[0]), len(GREEN)

def bot(wide):
    """Manguibot, in one piece, and his eyes."""
    cells, w, h = sprite(f"{ROOT}/brandbook/assets/mascot/big-neutral.webp", wide); k = w / 48
    ew, eh, ex, ey = round(5 * k) + 1, round(9 * k), round(15.5 * k), round(26 * k)
    return (cells, w, h), [r for x in (ex, w - ex - ew) for r in ((x + 1, ey, ew - 2, eh), (x, ey + 1, ew, eh - 2))]

def alone():
    him, eyes = bot(42); return draw((21, -(-him[2] // 4)), [(him, (0, 0), eyes)])

def team():
    him, eyes = bot(42); one = green(); w, h = 56, 64; return draw((w // 2, h // 4), [(him, ((w - 42) // 2, 0), eyes)] + [(one, (n * 19 + 1, h - 16), []) for n in range(3)])

def logo(wide=34):
    d = sprite(f"{ROOT}/brand/logo/png/gradient-d.png", wide); return draw((-(-wide // 2), -(-d[2] // 4)), [(d, (0, 0), [])])

if __name__ == "__main__":
    for folder in ("txt", "ansi", "ascii", "png"): os.makedirs(f"{HERE}/{folder}", exist_ok=True)
    arts = {"logo": logo(), "manguibot": alone(), "team": team()}
    for name, art in arts.items():
        open(f"{HERE}/txt/{name}.txt", "w").write("\n".join(art["unicode"]) + "\n"); open(f"{HERE}/ascii/{name}.ascii.txt", "w").write("\n".join(art["ascii"]) + "\n"); open(f"{HERE}/ansi/{name}.ans", "w").write(ansi(art) + "\n"); picture(art, f"{HERE}/png/{name}.png")
        print(name, len(art["unicode"][0]), "x", len(art["unicode"]))
    json.dump(arts, open(f"{HERE}/art.json", "w"), ensure_ascii=False)
