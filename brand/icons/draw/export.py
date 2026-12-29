"""Draws every icon again and writes all the exports: python export.py"""
import json
from importlib import import_module
from pathlib import Path

from fontTools.pens.qu2cuPen import Qu2CuPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from groups import GROUPS
from icons import ICONS
from pen import K
from PIL import Image, ImageChops, ImageDraw

for file in ("everyday", "working", "interface", "making", "living"):
    import_module(file)

HERE = Path(__file__).resolve().parent.parent
INK, SOFT = "#18181b", "#6b6b72"
SIZE, FINE = 512, 4


def number(v):
    return f"{v:.2f}".rstrip("0").rstrip(".").replace("-0.", "-.") or "0"


def curves(p, k=1, x=0, y=0):
    p.convertConicsToQuads(0.1)
    pen = SVGPathPen(None, ntos=number)
    p.draw(Qu2CuPen(TransformPen(pen, (k / K, 0, 0, k / K, x, y)), 1.2, all_cubic=True))
    return pen.getCommands()


def picture(p):
    """A black .png with a clear background, drawn four times bigger and made smaller."""
    side, k = SIZE * FINE, SIZE * FINE / 24 / K
    mask = Image.new("1", (side, side))
    for contour in p.contours:
        points = []
        for verb, pts in contour.segments:
            if verb in ("moveTo", "lineTo"):
                points.append(pts[0])
            elif verb == "qCurveTo":
                offs, end = list(pts[:-1]), pts[-1]
                for i, c in enumerate(offs):
                    to = end if i == len(offs) - 1 else ((c[0] + offs[i + 1][0]) / 2, (c[1] + offs[i + 1][1]) / 2)
                    a = points[-1]
                    points += [((1 - t) ** 2 * a[0] + 2 * t * (1 - t) * c[0] + t * t * to[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * c[1] + t * t * to[1]) for t in (j / 12 for j in range(1, 13))]
            elif verb == "curveTo":
                a, (b, c, d) = points[-1], pts
                points += [tuple((1 - t) ** 3 * a[i] + 3 * t * (1 - t) ** 2 * b[i] + 3 * t * t * (1 - t) * c[i] + t ** 3 * d[i] for i in (0, 1)) for t in (j / 24 for j in range(1, 25))]
            elif verb not in ("closePath", "endPath"):
                raise ValueError(verb)
        one = Image.new("1", (side, side))
        ImageDraw.Draw(one).polygon([(x * k, y * k) for x, y in points], fill=1)
        mask = ImageChops.logical_xor(mask, one)
    out = Image.new("RGBA", (SIZE, SIZE), INK)
    out.putalpha(mask.convert("L").resize((SIZE, SIZE), Image.LANCZOS))
    return out


FONTS = {w: TTFont(HERE.parent / f"font/otf/Manguito-{w}.otf") for w in ("Bold", "Medium")}


def write(words, x, y, size, weight="Bold", middle=False):
    font = FONTS[weight]
    glyphs, names, k = font.getGlyphSet(), font.getBestCmap(), size / font["head"].unitsPerEm
    if middle:
        x -= sum(glyphs[names[ord(c)]].width for c in words) * k / 2
    pen = SVGPathPen(glyphs, ntos=number)
    for c in words:
        glyph = glyphs[names[ord(c)]]
        glyph.draw(TransformPen(pen, (k, 0, 0, -k, x, y)))
        x += glyph.width * k
    return pen.getCommands()


def sheet(drawn):
    """Every icon with its name, group by group: (name, curves, colour)."""
    left, cell, tall, icon, row = 120, 164, 168, 80, 16
    items = [("Title", write("Manguito icons", left, 170, 96), INK), ("How many", write(f"{len(drawn)} icons, 24 x 24, one shape each", left, 226, 30, "Medium"), SOFT)]
    y = 330
    for title, names in GROUPS.items():
        items.append((f"Title: {title}", write(title, left, y, 40), INK))
        for i, name in enumerate(names):
            cx, top = left + icon / 2 + (i % row) * cell, y + 44 + (i // row) * tall
            items.append((name, curves(drawn[name], icon / 24, cx - icon / 2, top), INK))
            items.append((f"Name: {name}", write(name, cx, top + icon + 36, 22, "Medium", True), SOFT))
        y += 44 + ((len(names) - 1) // row + 1) * tall + 52
    return left * 2 + cell * (row - 1) + icon, y + 20, items


def main():
    drawn = {name: draw() for name, draw in ICONS.items()}
    listed = [n for names in GROUPS.values() for n in names]
    assert sorted(listed) == sorted(drawn), set(listed) ^ set(drawn)
    paths = {}
    for kind in ("svg", "png"):
        (HERE / kind).mkdir(exist_ok=True)
        for old in (HERE / kind).glob(f"*.{kind}"):
            if old.stem not in drawn:
                old.unlink()
    for name in listed:
        body = drawn[name]
        x, y, X, Y = [v / K for v in body.bounds]
        assert min(x, y) >= 0.3 and max(X, Y) <= 23.7, f"{name} is too big: {x, y, X, Y}"
        paths[name] = curves(body)
        (HERE / f"svg/{name}.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="{paths[name]}"/></svg>\n')
        picture(body).save(HERE / f"png/{name}.png", optimize=True)
    groups = {title: {n: paths[n] for n in names} for title, names in GROUPS.items()}
    (HERE / "manguito-icons.js").write_text(f"// Written by draw/export.py: every icon as one path on 24 x 24, by group.\nexport const GROUPS = {json.dumps(groups, indent=2)};\nexport const ICONS = Object.assign({{}}, ...Object.values(GROUPS));\n")
    w, h, items = sheet(drawn)
    shapes = "".join(f'<path id="{n.replace(": ", "-").replace(" ", "-")}" fill="{c}" fill-rule="evenodd" d="{d}"/>\n' for n, d, c in items)
    (HERE / "manguito-icons.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><path id="Paper" fill="#fcfcfa" d="M0 0H{w}V{h}H0Z"/>\n{shapes}</svg>\n')
    print(len(paths), "icons")


main()
