"""Turns finished pages into curves and pictures for Affinity. Text is already outlined, so no font has to be installed.
shapes.py: the slides (work/flat.html) into work/slides.jsonl, one per line. shapes.py pieces: the cards, papers and posts into work/cards.json, paperwork.json, and social.json, after `node pieces.mjs affinity`."""
import base64
import html
import io
import json
import math
import re
import shutil
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
from functools import lru_cache
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.svgLib.path import parse_path
from fontTools.ttLib import TTFont
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageChops, ImageDraw
from fontTools.pens.basePen import decomposeQuadraticSegment
from pathops import LineCap, LineJoin, Path as Path_

HOME = Path(__file__).resolve().parent.parent
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
NAMES = {200: "ExtraLight", 300: "Light", 400: "Regular", 500: "Medium", 600: "SemiBold", 700: "Bold", 800: "ExtraBold", 900: "Black"}
K = 0.5522847
PLACES = {"logo/": "../brand/logo/svg/", "patterns/png/": "../brand/patterns/png/", "patterns/": "../brand/patterns/svg/", "assets/mockups/": "mockups/"}
OTHERS = {"Manguito Hand": HOME.parent / "brand/font/hand/ManguitoHand.ttf", "Nunito Sans": HOME / "assets/fonts/NunitoSans.woff2", "Maple Mono": HOME / "assets/fonts/MapleMono-Medium.woff2", "Georgia": Path("/System/Library/Fonts/Supplemental/Georgia Bold.ttf")}


def place(file):
    return re.sub(r"^(logo|patterns/png|patterns|assets/mockups)/", lambda m: PLACES[m[0]], file)


@lru_cache(None)
def font_of(family, weight):
    path = HOME.parent / f"brand/font/otf/Manguito-{NAMES[weight]}.otf" if family == "Manguito" else OTHERS[family]
    font, plain = TTFont(path), io.BytesIO()
    font.flavor = None
    font.save(plain)
    made = hb.Font(hb.Face(plain.getvalue()))
    if family == "Nunito Sans":
        made.set_variations({"wght": weight})
    return made, font["head"].unitsPerEm


def letters(t):
    font, em = font_of(t["family"], t["weight"])
    buf, k, out, pen = hb.Buffer(), t["size"] / em, [], 0
    buf.add_str(t["string"])
    buf.guess_segment_properties()
    hb.shape(font, buf)
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        at = lambda a, b: f"{t['x'] + (pen + pos.x_offset + a) * k:.2f} {t['y'] - (pos.y_offset + b) * k:.2f}"
        last, funcs = [(0, 0)], hb.DrawFuncs()

        def go(op, *xy):
            points = list(zip(xy[::2], xy[1::2]))
            last[0] = points[-1]
            out.append(op + " ".join(at(*p) for p in points))

        def bend(a, b, c, d, *_):
            (x, y) = last[0]
            go("C", x + (a - x) * 2 / 3, y + (b - y) * 2 / 3, c + (a - c) * 2 / 3, d + (b - d) * 2 / 3, c, d)

        funcs.set_move_to_func(lambda a, b, *_: go("M", a, b))
        funcs.set_line_to_func(lambda a, b, *_: go("L", a, b))
        funcs.set_quadratic_to_func(bend)
        funcs.set_cubic_to_func(lambda a, b, c, d, e, f, *_: go("C", a, b, c, d, e, f))
        funcs.set_close_path_func(lambda *_: out.append("Z"))
        font.draw_glyph(info.codepoint, funcs, None)
        pen += pos.x_advance + t.get("space", 0) / k
    if t["family"] == "Manguito Hand" and out:  # its letters run over each other, and Affinity would leave a hole at every join
        whole = pen_of("".join(out), (1, 0, 0, 1, 0, 0))
        whole.simplify(fix_winding=True)
        return written(whole)
    return "".join(out)


def box(x, y, w, h, r, open_foot=False, corners=None):
    a, b, c, d = corners or (r, r, 0 if open_foot else r, 0 if open_foot else r)

    def turn(cx, cy, r, before, after):
        if r < 0.1:
            return f"L{cx} {cy}"
        k = r * (1 - K)
        return "L{} {}C{} {} {} {} {} {}".format(*(cx + before[0] * r, cy + before[1] * r), *(cx + before[0] * k, cy + before[1] * k), *(cx + after[0] * k, cy + after[1] * k), *(cx + after[0] * r, cy + after[1] * r))

    return "M" + (turn(x, y, a, (0, 1), (1, 0)) + turn(x + w, y, b, (-1, 0), (0, 1)) + turn(x + w, y + h, c, (0, -1), (-1, 0)) + turn(x, y + h, d, (1, 0), (0, -1)))[1:] + "Z"


def dashes(x, y, w, h, on):
    out = []
    for x1, y1, x2, y2 in ((x, y, x + w, y), (x + w, y, x + w, y + h), (x + w, y + h, x, y + h), (x, y + h, x, y)):
        long = math.hypot(x2 - x1, y2 - y1)
        n = round((long / on + 1) / 2)
        step = long / (2 * n - 1)
        for i in range(n):
            a, b = 2 * i * step / long, (2 * i + 1) * step / long
            out.append(f"M{x1 + (x2 - x1) * a:.2f} {y1 + (y2 - y1) * a:.2f}L{x1 + (x2 - x1) * b:.2f} {y1 + (y2 - y1) * b:.2f}Z")
    return "".join(out)


def color(c):
    v = [float(n) for n in re.findall(r"[\d.]+", c)]
    return [*map(int, v[:3]), round(255 * (v[3] if len(v) > 3 else 1))]


mul = lambda m, n: (m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5])
put = lambda m, x, y: (m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5])
matrix = lambda s: tuple(float(n) for n in re.findall(r"-?[\d.]+(?:e-?\d+)?", s)) if s else (1, 0, 0, 1, 0, 0)


def logo(file, start):
    """The paths of a logo file, placed on the slide, with their real gradients."""
    root, out = ET.parse(HOME / place(file)).getroot(), []
    tag = lambda e: e.tag.split("}")[1]
    left, top, wide, _ = map(float, root.get("viewBox").split())
    fades = {e.get("id"): e for e in root.iter() if tag(e) == "linearGradient"}

    def walk(e, m, fill):
        for child in e:
            here, own = mul(m, matrix(child.get("transform"))), re.search(r"fill:([^;]+)", child.get("style") or "")
            paint = own[1] if own else child.get("fill") or fill
            if tag(child) == "g":
                walk(child, here, paint)
            if tag(child) != "path":
                continue
            d = "".join(op + " ".join("%.2f %.2f" % put(here, a, b) for a, b in zip(v[::2], v[1::2])) for op, v in ((op, [float(n) for n in re.findall(r"-?[\d.]+", rest)]) for op, rest in re.findall(r"([MLCZ])([^MLCZ]*)", child.get("d"))))
            shape = {"d": d, "name": e.get("id").rstrip("0123456789").strip("-") or "Part"}
            if paint.startswith("url"):
                fade = fades[paint[5:-1]]
                g = mul(here, matrix(fade.get("gradientTransform")))
                shape |= {"from": put(g, float(fade.get("x1")), float(fade.get("y1"))), "to": put(g, float(fade.get("x2")), float(fade.get("y2"))), "stops": [[float(s.get("offset")), color(re.search(r"stop-color:([^;]+)", s.get("style"))[1])] for s in fade]}
            else:
                shape["fill"] = color(paint) if paint.startswith("rgb") else [*bytes.fromhex(paint[1:]), 255] if paint.startswith("#") else [0, 0, 0, 255]
            out.append(shape)

    walk(root, mul(start(wide), (1, 0, 0, 1, -left, -top)), "black")
    return out


def moves(text):
    """An svg transform, with its words in order."""
    m = (1, 0, 0, 1, 0, 0)
    for word, args in re.findall(r"(\w+)\(([^)]*)\)", text or ""):
        n = [float(v) for v in re.findall(r"-?[\d.]+(?:e-?\d+)?", args)]
        if word == "translate":
            m = mul(m, (1, 0, 0, 1, n[0], (n + [0])[1]))
        elif word == "scale":
            m = mul(m, (n[0], 0, 0, n[-1], 0, 0))
        elif word == "rotate":
            a = math.radians(n[0])
            m = mul(m, (math.cos(a), math.sin(a), -math.sin(a), math.cos(a), 0, 0))
        else:
            m = mul(m, n)
    return m


def outline(d, m):
    """Any svg path, as the M, L and C that draw.mjs reads."""
    pen, out, last = DecomposingRecordingPen({}), [], (0, 0)
    parse_path(d, TransformPen(pen, m))
    for op, points in pen.value:
        if op == "qCurveTo":
            a, b = points[0], points[-1]
            points = tuple((p[0] + (a[0] - p[0]) * 2 / 3, p[1] + (a[1] - p[1]) * 2 / 3) for p in (last, b)) + (b,)
        if op in ("closePath", "endPath"):
            out.append("Z")
            continue
        out.append({"moveTo": "M", "lineTo": "L", "curveTo": "C", "qCurveTo": "C"}[op] + " ".join("%.2f %.2f" % p for p in points))
        last = points[-1]
    return "".join(out)


def drawing(text, start, ink, part=None):
    """The shapes of a flat svg (icons and patterns): [(name, d, colour)]. Dots and paths of one group become one curve."""
    out = []

    def walk(e, m, fill, joined):
        kind = e.tag.split("}")[-1]
        if kind == "clipPath":
            return
        m, own = mul(m, moves(e.get("transform"))), e.get("fill")
        fill = fill if own in (None, "currentColor") else own
        n = lambda k: float(e.get(k, 0))
        d = ""
        if kind == "path":
            d = outline(e.get("d"), m)
        elif kind == "circle":
            (x, y), r = put(m, n("cx"), n("cy")), n("r") * math.hypot(m[0], m[1])
            d = box(x - r, y - r, 2 * r, 2 * r, r)
        elif kind == "rect":
            (x, y), k = put(m, n("x"), n("y")), m[0]
            d = box(x, y, n("width") * k, n("height") * k, n("rx") * k)
        if d:
            if joined and out and out[-1][0] == joined and out[-1][2] == fill:
                out[-1][1] += d
            else:
                out.append([joined or kind, d, fill])
        for child in e:
            walk(child, m, fill, joined or (f"group {id(e)}" if kind == "g" else None))

    walk(ET.fromstring(text), start, ink, None)
    return [(d, fill) for _, d, fill in out]


def pen_of(d, m):
    path = Path_()
    parse_path(d, TransformPen(path.getPen(), m))
    return path


def written(path):
    path.convertConicsToQuads()
    pen = DecomposingRecordingPen({})
    path.draw(pen)
    out, last = [], (0, 0)
    for op, p in pen.value:
        if op == "qCurveTo":
            if p[-1] is None:  # a closed curve with no point of its own on the line
                last = tuple((p[0][i] + p[-2][i]) / 2 for i in (0, 1))
                p = (*p[:-1], last)
                out.append("M%.2f %.2f" % last)
            for a, b in decomposeQuadraticSegment(p):
                out.append("C" + " ".join("%.2f %.2f" % q for q in (tuple(last[i] + (a[i] - last[i]) * 2 / 3 for i in (0, 1)), tuple(b[i] + (a[i] - b[i]) * 2 / 3 for i in (0, 1)), b)))
                last = b
        elif op in ("closePath", "endPath"):
            out.append("Z")
        else:
            out.append({"moveTo": "M", "lineTo": "L", "curveTo": "C"}[op] + " ".join("%.2f %.2f" % q for q in p))
            last = p[-1]
    return "".join(out)


def art(text, at, ink):
    """A coloured drawing as shapes: fades, lines with round ends, see-through parts and grounds of dots. None when it has a mask, a clip or text."""
    root = ET.fromstring(text)
    tag = lambda e: e.tag.split("}")[-1]
    if any(tag(e) in ("mask", "clipPath", "use", "text", "image", "filter") for e in root.iter()):
        return None
    left, top, wide, high = map(float, root.get("viewBox").split())
    k = max(at[2] / wide, at[3] / high)
    marks, out = {e.get("id"): e for e in root.iter() if e.get("id")}, []

    def part(value): return float(value[:-1]) / 100 if str(value).endswith("%") else float(value)

    def solid(c, see):
        if c == "currentColor" or c.startswith("rgb"):
            r, g, b, a = color(ink if c == "currentColor" else c)
            return [r, g, b, round(a * see)]
        c = c if c.startswith("#") else {"white": "#fff", "black": "#000"}[c]
        c = "".join(x * 2 for x in c[1:]) if len(c) == 4 else c[1:]
        return [*bytes.fromhex(c), round(255 * see)]

    def add(name, path, paint, see, m):
        if not len(list(path.segments)):
            return
        shape = {"name": name, "d": written(path)}
        if paint.startswith("url"):
            e = marks[paint[5:-1]]
            if tag(e) == "pattern":
                dot, step = next(c for c in e if tag(c) == "circle"), float(e.get("width"))
                x0, y0, x1, y1 = path.bounds
                back = (m[3] / (z := m[0] * m[3] - m[1] * m[2]), -m[1] / z, -m[2] / z, m[0] / z)
                spot = [(back[0] * (x - m[4]) + back[2] * (y - m[5]), back[1] * (x - m[4]) + back[3] * (y - m[5])) for x in (x0, x1) for y in (y0, y1)]
                dots, r_, ox, oy = Path_(), float(dot.get("r")), float(e.get("x", 0)) + float(dot.get("cx")), float(e.get("y", 0)) + float(dot.get("cy"))
                for i in range(math.floor((min(p[0] for p in spot) - ox) / step), math.ceil((max(p[0] for p in spot) - ox) / step) + 1):
                    for j in range(math.floor((min(p[1] for p in spot) - oy) / step), math.ceil((max(p[1] for p in spot) - oy) / step) + 1):
                        c = put(m, ox + i * step, oy + j * step)
                        if path.contains(c):
                            parse_path(outline(box(c[0] - r_ * m[0], c[1] - r_ * m[0], 2 * r_ * m[0], 2 * r_ * m[0], r_ * m[0]), (1, 0, 0, 1, 0, 0)), dots.getPen())
                return add(name + " dots", dots, dot.get("fill"), see, m)
            if e.get("gradientUnits") == "userSpaceOnUse":
                ends = [put(m, float(e.get(a, 0)), float(e.get(b, 0))) for a, b in (("x1", "y1"), ("x2", "y2"))]
            else:
                x0, y0, x1, y1 = path.bounds
                ends = [(x0 + (x1 - x0) * part(e.get(a, d_)), y0 + (y1 - y0) * part(e.get(b, 0))) for a, b, d_ in (("x1", "y1", 0), ("x2", "y2", 1))]
            shape |= {"from": ends[0], "to": ends[1], "stops": [[part(c.get("offset", 0)), solid(c.get("stop-color"), see)] for c in e]}
        else:
            shape["fill"] = solid(paint, see)
        out.append(shape)

    def walk(e, m, had):
        if tag(e) in ("defs", "pattern", "linearGradient"):
            return
        m, has = mul(m, moves(e.get("transform"))), had | {a: e.get(a) for a in ("fill", "stroke", "stroke-width") if e.get(a)}
        has["see"] = had["see"] * float(e.get("opacity", 1))
        n, d = lambda a: float(e.get(a, 0)), ""
        if tag(e) == "path":
            d = e.get("d")
        elif tag(e) == "rect":
            d = box(n("x"), n("y"), n("width"), n("height"), n("rx"))
        elif tag(e) == "circle":
            d = box(n("cx") - n("r"), n("cy") - n("r"), 2 * n("r"), 2 * n("r"), n("r"))
        if d:
            path = pen_of(d, m)
            if has["fill"] != "none":
                add(tag(e).title(), path, has["fill"], has["see"], m)
            if has["stroke"] != "none":
                line = pen_of(d, m)
                line.stroke(float(has["stroke-width"]) * math.hypot(m[0], m[1]), LineCap.ROUND_CAP, LineJoin.ROUND_JOIN, 4)
                line.convertConicsToQuads()
                add("Line", line, has["stroke"], has["see"], m)
        for child in e:
            walk(child, m, has)

    walk(root, (k, 0, 0, k, at[0] + at[2] / 2 - (left + wide / 2) * k, at[1] + at[3] / 2 - (top + high / 2) * k), {"fill": "#000", "stroke": "none", "stroke-width": "1", "see": 1})
    return out


def shot(page, i, more=24):
    """The part of a page that cannot be shapes, photographed alone at three times its size."""
    probe = Path(tempfile.mkdtemp(prefix="brandbook-"))
    hide = f"<style>html,body,body *{{visibility:hidden!important}}.only,.only *{{visibility:visible!important}}html,body{{background:none!important}}</style><script>{{const e=document.querySelectorAll({json.dumps(i['tag'])})[{i['nth']}];e.classList.add('only');document.fonts.ready.then(()=>{{const all=document.createRange();all.selectNodeContents(e);const r=(e.matches('.word')?all:e).getBoundingClientRect();document.body.style.transform=`translate(${{{more}-r.left}}px,${{{more}-r.top}}px)`}})}}</script></body>"
    (probe / "page.html").write_text(page.read_text().replace("</body>", hide))
    subprocess.run([CHROME, "--headless=new", "--no-first-run", "--hide-scrollbars", "--default-background-color=00000000", "--force-device-scale-factor=3", f"--user-data-dir={probe / 'chrome'}", f"--window-size={max(520, round(i['w'] + 2 * more))},{round(i['h'] + 2 * more)}", "--virtual-time-budget=4000", f"--screenshot={probe / 'shot.png'}", (probe / "page.html").as_uri()], capture_output=True)
    im = Image.open(probe / "shot.png").convert("RGBA")
    a, b, c, d = im.getchannel("A").point(lambda v: 255 if v > 2 else 0).getbbox()
    im = im.crop((a, b, c, d))
    shutil.rmtree(probe, ignore_errors=True)
    return {"at": [i["x"] - more + a / 3, i["y"] - more + b / 3, (c - a) / 3, (d - b) / 3], "size": im.size, "pixels": base64.b64encode(im.tobytes()).decode()}


def shade(hexed):
    return [*bytes.fromhex(hexed[1:]), 255] if isinstance(hexed, str) else hexed


def picture(file, x, y, w, h, round_=0, cover=False, start=False):
    """Cuts the empty border off and keeps at most twice the pixels the slide shows."""
    im = Image.open(HOME / place(f"patterns/png/{Path(file).stem}.png" if file.startswith("patterns/") else file)).convert("RGBA")
    if cover and abs(im.width / im.height - w / h) > .01:
        cw, ch = min(im.width, im.height * w / h), min(im.height, im.width * h / w)
        left, up = (0, 0) if start else ((im.width - cw) / 2, (im.height - ch) / 2)
        im = im.crop((round(left), round(up), round(left + cw), round(up + ch)))
    if "/landing" in file or round_:
        r, mask = im.width * (round_ or 24) / w, Image.new("L", im.size, 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0 if round_ else -im.height, im.width - 1, im.height - 1), r, fill=255)
        im.putalpha(ImageChops.multiply(im.getchannel("A"), mask))
    a, b, c, d = im.getchannel("A").point(lambda v: 255 if v > 2 else 0).getbbox()
    k = w / im.width
    im = im.crop((a, b, c, d))
    if im.width > 2 * (c - a) * k:
        im = im.resize((round(2 * (c - a) * k), round(2 * (d - b) * k)), Image.LANCZOS)
    return {"at": [x + a * k, y + b * k, (c - a) * k, (d - b) * k], "size": im.size, "pixels": base64.b64encode(im.tobytes()).decode()}


def measured(page, root=None):
    """What Chrome says about every box, picture and line of text of a page."""
    probe = Path(tempfile.mkdtemp(prefix="brandbook-"))
    (probe / "page.html").write_text(page.read_text().replace("</body>", f"<style>html{{scrollbar-width:none}}</style><script>window.ROOT = {json.dumps(root) if root else 'undefined'};{(HOME / 'affinity/measure.js').read_text()}</script></body>"))
    dump = subprocess.run([CHROME, "--headless=new", "--no-first-run", "--hide-scrollbars", f"--user-data-dir={probe / 'chrome'}", "--window-size=1920,1080", "--virtual-time-budget=5000", "--dump-dom", (probe / "page.html").as_uri()], capture_output=True, text=True, timeout=50).stdout
    found = re.search(r'<pre id="board">(.*?)</pre>', dump, re.S)
    if not found:
        sys.exit(f"{page.name} could not be measured: " + dump[-300:])
    shutil.rmtree(probe, ignore_errors=True)
    return json.loads(html.unescape(found[1]))


def placed(slide, page=HOME / "work/flat.html"):
    out = []
    for i in slide["items"]:
        kind, at = i["kind"], [i[k] for k in "xywh" if k in i]
        inside = {"inside": i["inside"]} if i.get("inside") else {}
        if kind == "text":
            d = letters(i)
            if d:
                out.append({"name": i["string"][:60], "d": d, "fill": color(i["color"])})
        elif kind == "box":
            shape = {"name": i["name"][:60], "d": "M" + "L".join(f"{at[0] + x} {at[1] + y}" for x, y in i["edge"]) + "Z" if "edge" in i else box(*at, i["round"], i.get("open", False), i.get("corners"))}
            out.append(shape | ({"stops": [[s, color(c)] for s, c in i["stops"]], "from": [at[0], at[1]], "to": [at[0] + at[2], at[1]]} if "stops" in i else {"fill": color(i["fill"])}))
        elif kind == "frame":
            x, y, w, h, g = *at, i["grow"]
            edge = (x - g, y - g, w + 2 * g, h + 2 * g)
            out.append({"name": i["name"][:60], "stroke": color(i["stroke"]), "line": i["line"]} | ({"d": dashes(*edge, 9), "open": True} if i["dashed"] else {"d": box(*edge, i["round"] + g if i["round"] else 0)}))
        elif kind == "cross":
            x, y, w, _ = at
            p = lambda n: n * w / 24
            run = lambda *points: "L".join(f"{x + p(a)} {y + p(b)}" for a, b in points)
            d = f"M{run((4, 13), (10, 19), (20, 6))}Z" if i["name"] == "Tick" else f"M{run((5, 5), (19, 19))}ZM{run((19, 5), (5, 19))}Z"
            out.append({"name": i["name"], "open": True, "stroke": color(i["stroke"]), "line": p(4), "d": d})
        elif kind == "icon":
            k = at[2] / i.get("wide", 24)
            out.append({"name": i["name"], "group": [{"name": i["name"], "d": d, "fill": shade(f)} for d, f in drawing(i["svg"], (k, 0, 0, k, at[0], at[1]), color(i["fill"]))]})
        elif kind == "art":
            shapes = art(i["svg"], at, i["ink"]) if i["svg"] else None
            out.append({"name": i["name"][:60]} | ({"group": shapes} if shapes else shot(page, i)))
        elif kind == "tiles":  # a pattern goes in as a picture. Its shapes live in ../../affinity/manguito-patterns.af
            x, y, w, h = at
            tile_ = Image.open(HOME / place(f"patterns/png/{Path(i['file']).stem}.png")).convert("RGBA")
            k = tile_.width / i["size"]
            part, left, up = Image.new("RGBA", (round(w * k), round(h * k))), round(i["at"][0] * k) % tile_.width, round(i["at"][1] * k) % tile_.height
            for px in range(left - tile_.width, part.width, tile_.width):
                for py in range(up - tile_.height, part.height, tile_.height):
                    part.paste(tile_, (px, py))
            out.append({"name": i["name"], "at": at, "size": part.size, "pixels": base64.b64encode(part.tobytes()).decode()})
        elif i["file"].endswith(".svg") and not i["file"].startswith("patterns/"):
            turn = (1, 0, 0, 1, 0, 0)
            if "turn" in i:
                cx, cy = i["around"]
                turn = mul(mul((1, 0, 0, 1, cx, cy), (*i["turn"], 0, 0)), (1, 0, 0, 1, -cx, -cy))
            out.append({"name": f"Logo {Path(i['file']).stem}", "group": logo(i["file"], lambda wide: mul(turn, (at[2] / wide, 0, 0, at[2] / wide, at[0], at[1])))} | inside)
        else:
            out.append({"name": f"Picture {Path(i['file']).stem}", **picture(i["file"], *at, i.get("round", 0), i.get("cover", False), i.get("start", False))} | inside)
    return out


if sys.argv[1:2] == ["pieces"]:  # pieces [set ...]: only those sets
    wanted = sys.argv[2:]
    sets = {}

    def piece(p):
        page = HOME / "work/affinity" / p["file"]
        one = measured(page, p["root"])[0]
        return p["set"], {"id": p["id"], "w": one["w"], "h": one["h"], "items": placed(one, page)}

    with ThreadPoolExecutor(4) as crew:
        for name, board in crew.map(piece, [p for p in json.loads((HOME / "work/affinity/list.json").read_text()) if not wanted or p["set"] in wanted]):
            sets.setdefault(name, []).append(board)
    for f in sorted((HOME / "stickers/png").glob("*.png")) if "social" in sets else ():
        im = Image.open(f)
        w, h = im.width / 2, im.height / 2
        sets["social"].append({"id": f"sticker {f.stem}", "w": w, "h": h, "items": [{"name": f"Sticker {f.stem}", **picture(f"stickers/png/{f.name}", 0, 0, w, h)}]})
    for name in ("eyes", "crowd", "words", "icons", "crowd-front", "strip") if not wanted or "patterns" in wanted else ():
        root = ET.parse(HOME / place(f"patterns/{name}.svg")).getroot()
        w, h = map(float, root.get("viewBox").split()[2:])
        defs, figures, items = [e for e in root if e.tag.endswith("}defs")], [e for e in root if not e.tag.endswith("}defs")], []
        for i, one in enumerate(figures):
            alone = ET.Element(root.tag, root.attrib)
            alone.extend([*defs, one])
            parts = art(ET.tostring(alone, encoding="unicode"), (0, 0, w, h), "rgb(0, 0, 0)")
            items.append({"name": "Background" if i == 0 and one.tag.endswith("}rect") else f"Figure {i + 1}", "group": parts} if len(parts) > 1 else parts[0]) if parts else None
        sets.setdefault("patterns", []).append({"id": name, "w": w, "h": h, "items": items})
    for name, boards in sets.items():
        (HOME / f"work/{name}.json").write_text(json.dumps(boards))
        print(name, len(boards), "artboards,", sum(len(b["items"]) for b in boards), "pieces")
else:
    slides = [{"id": s["id"], "items": placed(s)} for s in measured(HOME / "work/flat.html")]
    (HOME / "work/slides.jsonl").write_text("\n".join(map(json.dumps, slides)))
    print(len(slides), "slides,", sum(len(s["items"]) for s in slides), "pieces")
