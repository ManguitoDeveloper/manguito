"""Turns the specimen (src/sheet.html) into drawable shapes for Affinity's Presentación workbench: work/board.json, text already as curves."""
import html
import json
import re
import subprocess
import sys
from pathlib import Path

import uharfbuzz as hb

HOME = Path(__file__).resolve().parent.parent
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
NAMES = {200: "ExtraLight", 300: "Light", 400: "Regular", 500: "Medium", 600: "SemiBold", 700: "Bold", 800: "ExtraBold", 900: "Black"}
LOGO_LEFT, LOGO_TOP = 0.144245, 0.284307
fonts = {w: hb.Font(hb.Face(hb.Blob.from_file_path(str(HOME / "otf" / f"Manguito-{n}.otf")))) for w, n in NAMES.items()}
K = 0.5522847


def outline(string, weight, features):
    font, buf = fonts[weight], hb.Buffer()
    buf.add_str(string)
    buf.guess_segment_properties()
    hb.shape(font, buf, {tag: on != "0" for tag, on in re.findall(r'"(\w{4})"(?: (\d))?', features)})
    return font, [(i.codepoint, p.x_advance, p.x_offset, p.y_offset) for i, p in zip(buf.glyph_infos, buf.glyph_positions)]


def curves(string, weight, features, x, y, k):
    font, run = outline(string, weight, features)
    out, pen = [], 0
    at = lambda px, py: f"{x + (pen + dx + px) * k:.3f} {y - (dy + py) * k:.3f}"
    for glyph, advance, dx, dy in run:
        funcs = hb.DrawFuncs()
        funcs.set_move_to_func(lambda a, b, *_: out.append("M" + at(a, b)))
        funcs.set_line_to_func(lambda a, b, *_: out.append("L" + at(a, b)))
        funcs.set_cubic_to_func(lambda a, b, c, d, e, f, *_: out.append(f"C{at(a, b)} {at(c, d)} {at(e, f)}"))
        funcs.set_close_path_func(lambda *_: out.append("Z"))
        font.draw_glyph(glyph, funcs, None)
        pen += advance
    return "".join(out)


def box(x, y, w, h, r):
    if r < 0.1:
        return f"M{x} {y}L{x + w} {y}L{x + w} {y + h}L{x} {y + h}Z"
    c = r * (1 - K)
    return (f"M{x + r} {y}L{x + w - r} {y}C{x + w - c} {y} {x + w} {y + c} {x + w} {y + r}L{x + w} {y + h - r}C{x + w} {y + h - c} {x + w - c} {y + h} {x + w - r} {y + h}"
            f"L{x + r} {y + h}C{x + c} {y + h} {x} {y + h - c} {x} {y + h - r}L{x} {y + r}C{x} {y + c} {x + c} {y} {x + r} {y}Z")


rgb = lambda c: [int(float(v)) for v in re.findall(r"[\d.]+", c)[:3]]
page = (HOME / "work" / "sheet.html").read_text().replace("</body>", "")
probe = HOME / "work" / "probe.html"
probe.write_text(page.replace('<meta charset="utf-8">', '<meta charset="utf-8"><base href="../">') + f"<style>html{{scrollbar-width:none}}</style><script>{(HOME / 'affinity' / 'measure.js').read_text()}</script>")
dump = subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--no-first-run", "--allow-file-access-from-files", f"--user-data-dir={HOME / 'work' / 'chrome'}", "--window-size=1400,900", "--virtual-time-budget=6000", "--dump-dom", probe.as_uri()], capture_output=True, text=True, timeout=50).stdout
found = re.search(r'<pre id="board">(.*?)</pre>', dump, re.S)
if not found:
    sys.exit("the page could not be measured: " + dump[:300])
data = json.loads(html.unescape(found[1]))

shapes = []
for item in data["items"]:
    kind, base = item["kind"], {"layer": item["layer"], "name": item["name"][:60]}
    if kind == "box":
        inset = item.get("line", 0) / 2
        d = box(item["x"] + inset, item["y"] + inset, item["w"] - 2 * inset, item["h"] - 2 * inset, max(0, item["radius"] - inset))
        shapes.append({**base, "d": d, **({"stroke": rgb(item["stroke"]), "line": item["line"]} if "stroke" in item else {"fill": rgb(item["fill"])})})
    elif kind == "arrow":
        x, y = item["x"], item["y"]
        shapes.append({**base, "d": f"M{x - 4} {y - 2}L{x} {y + 2}L{x + 4} {y - 2}", "open": True, "stroke": rgb(item["color"]), "line": 1.8})
    elif kind == "logo":
        glyph = fonts[900].get_nominal_glyph(0xE001)
        e = fonts[900].get_glyph_extents(glyph)
        k = item["w"] / 1000 * 330.754 / 700
        shapes.append({**base, "fill": [29, 11, 0], "d": curves("\ue001", 900, "normal", item["x"] + item["w"] * LOGO_LEFT - e.x_bearing * k, item["y"] + item["w"] * LOGO_TOP + e.y_bearing * k, k)})
    else:
        d = curves(item["string"], item["weight"], item["features"], item["x"], item["y"], item["size"] / 1000)
        if d:
            shapes.append({**base, "fill": rgb(item["color"]), "d": d})
titles = {n: curves(f"Manguito {n}", w, "normal", 0, 0, 0.11) for w, n in NAMES.items()}
(HOME / "work" / "board.json").write_text(json.dumps({"titles": titles, "width": data["width"], "height": data["height"], "shapes": shapes}))
print(len(shapes), "shapes,", data["width"], "×", data["height"])
