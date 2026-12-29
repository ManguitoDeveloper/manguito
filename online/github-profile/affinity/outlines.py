"""Reads boards from stdin with text and boxes, and writes them back as curves, the way ../../../tools/affinity/draw.mjs takes them. Needs the packages of ../../../brand/font/requirements.txt."""
import io
import json
import re
import sys
from functools import lru_cache
from pathlib import Path

import uharfbuzz as hb
from fontTools.ttLib import TTFont

BRAND = Path(__file__).resolve().parents[3]
NAMES = {700: "Bold", 800: "ExtraBold", 900: "Black"}
K = 0.5522847


@lru_cache(None)
def font_of(family, weight):
    font, plain = TTFont(BRAND / (f"brand/font/otf/Manguito-{NAMES[weight]}.otf" if family == "Manguito" else "brandbook/assets/fonts/NunitoSans.woff2")), io.BytesIO()
    font.flavor = None
    font.save(plain)
    made = hb.Font(hb.Face(plain.getvalue()))
    if family != "Manguito":
        made.set_variations({"wght": weight})
    return made, font["head"].unitsPerEm


def letters(t):
    font, em = font_of(t["family"], t["weight"])
    buf, k, out, pen, last = hb.Buffer(), t["size"] / em, [], 0, [(0, 0)]
    buf.add_str(t["string"])
    buf.guess_segment_properties()
    hb.shape(font, buf)
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        def go(op, *xy):
            points = list(zip(xy[::2], xy[1::2]))
            last[0] = points[-1]
            out.append(op + " ".join(f"{t['x'] + (pen + pos.x_offset + a) * k:.2f} {t['y'] - (pos.y_offset + b) * k:.2f}" for a, b in points))

        def bend(a, b, c, d, *_):
            x, y = last[0]
            go("C", x + (a - x) * 2 / 3, y + (b - y) * 2 / 3, c + (a - c) * 2 / 3, d + (b - d) * 2 / 3, c, d)

        funcs = hb.DrawFuncs()
        funcs.set_move_to_func(lambda a, b, *_: go("M", a, b))
        funcs.set_line_to_func(lambda a, b, *_: go("L", a, b))
        funcs.set_quadratic_to_func(bend)
        funcs.set_cubic_to_func(lambda a, b, c, d, e, f, *_: go("C", a, b, c, d, e, f))
        funcs.set_close_path_func(lambda *_: out.append("Z"))
        font.draw_glyph(info.codepoint, funcs, None)
        pen += pos.x_advance
    return "".join(out)


def box(x, y, w, h, r):
    if r < 0.1:
        return f"M{x} {y}L{x + w} {y}L{x + w} {y + h}L{x} {y + h}Z"
    c = r * (1 - K)
    return f"M{x + r} {y}L{x + w - r} {y}C{x + w - c} {y} {x + w} {y + c} {x + w} {y + r}L{x + w} {y + h - r}C{x + w} {y + h - c} {x + w - c} {y + h} {x + w - r} {y + h}L{x + r} {y + h}C{x + c} {y + h} {x} {y + h - c} {x} {y + h - r}L{x} {y + r}C{x} {y + c} {x + c} {y} {x + r} {y}Z"


def color(c, alpha=1):
    v = [*bytes.fromhex(c.strip()[1:])] if c.strip().startswith("#") else [float(n) for n in re.findall(r"[\d.]+", c)]
    return [*map(int, v[:3]), round(255 * alpha * (v[3] if len(v) > 3 else 1))]


def curves(i):
    if "pixels" in i:
        return [i]
    if i["kind"] == "box":
        return [{"name": i["name"], "d": box(i["x"], i["y"], i["w"], i["h"], i["round"]), "fill": color(i["fill"])}]
    made = [{"name": i["name"][:60], "d": letters(i), "fill": color(i["color"], 1 if i["dots"] else i["alpha"])}]
    if i["dots"]:
        cell, (x, y), (w, h) = i["dots"]["cell"], i["dots"]["from"], i["dots"]["over"]
        r = cell / 2 * 0.58
        dots = "".join(box(round(x + (a + 0.5) * cell - r, 2), round(y + (b + 0.5) * cell - r, 2), round(2 * r, 2), round(2 * r, 2), round(r, 2)) for b in range(int(h / cell) + 1) for a in range(int(w / cell) + 1))
        made.append({"name": "Dots", "d": re.sub(r"(\d+\.\d{2})\d+", r"\1", dots), "fill": color(i["dots"]["fill"], i["dots"]["alpha"]), "inside": i["name"]})
    return made


print(json.dumps([{**b, "items": [c for i in b["items"] for c in curves(i)]} for b in json.load(sys.stdin)]))
