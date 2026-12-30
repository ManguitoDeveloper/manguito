"""Turns finished pages into curves and pictures for Affinity. Text is already outlined, so no font has to be installed.
shapes.py: the slides (work/flat.html) into work/slides.jsonl, one per line. shapes.py pieces: the cards, papers and posts into work/cards.json, paperwork.json, and social.json, after `node pieces.mjs affinity`."""
import base64
import html
import io
import json
import math
import os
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
from pathops import LineCap, LineJoin, Path as Path_, PathOp, op as path_op

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "tools/affinity"))
from svg_curves import path_from_d, path_to_d, svg_to_curves

def _chrome():
    if env := os.environ.get("CHROME"):
        return env
    if sys.platform == "win32":
        for key in ("PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA"):
            root = os.environ.get(key)
            if root and (path := Path(root) / "Google/Chrome/Application/chrome.exe").exists():
                return str(path)
        return r"C:\Program Files\Google\Chrome\Application\chrome.exe"
    if sys.platform == "darwin":
        return "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
    return "google-chrome"


def _georgia():
    if sys.platform == "win32":
        return Path(os.environ.get("WINDIR", r"C:\Windows")) / "Fonts/georgiab.ttf"
    return Path("/System/Library/Fonts/Supplemental/Georgia Bold.ttf")


HOME = Path(__file__).resolve().parent.parent
MM = 96.0 / 25.4
AIR_MM = 7.0
BOT_STICKERS = {
    "wave": ("assets/mascot/big-wave.webp", 45.5),
    "phone": ("assets/mascot/holds-phone.webp", 36.0),
    "thumbs-up": ("assets/mascot/thumbsup.webp", 43.5),
    "salute": ("assets/mascot/salute.webp", 41.5),
}
CHROME = _chrome()
NAMES = {200: "ExtraLight", 300: "Light", 400: "Regular", 500: "Medium", 600: "SemiBold", 700: "Bold", 800: "ExtraBold", 900: "Black"}
K = 0.5522847
PLACES = {"logo/": "../brand/logo/svg/", "patterns/png/": "../brand/patterns/png/", "patterns/": "../brand/patterns/svg/", "assets/mockups/": "mockups/"}
OTHERS = {"Manguito Hand": HOME.parent / "brand/font/hand/ManguitoHand.ttf", "Nunito Sans": HOME / "assets/fonts/NunitoSans.woff2", "Maple Mono": HOME / "assets/fonts/MapleMono-Medium.woff2", "Georgia": _georgia()}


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


@lru_cache(None)
def _pattern_tile(stem):
    root = ET.parse(HOME / place(f"patterns/{stem}.svg")).getroot()
    vb = [float(v) for v in root.get("viewBox").split()]
    shapes = svg_to_curves(root, matrix=(1.0, 0.0, 0.0, 1.0, -vb[0], -vb[1]), simplify=(stem in ("icons", "words"))) or []
    indexed = []
    for s in shapes:
        subpaths = []
        for part in re.findall(r"M[^M]+", s["d"]):
            nums = [float(n) for n in re.findall(r"-?[\d.]+(?:e-?\d+)?", part)]
            if len(nums) < 4:
                continue
            xs, ys = nums[0::2], nums[1::2]
            subpaths.append((min(xs), min(ys), max(xs), max(ys), part))
        if not subpaths:
            continue
        bx0 = min(sp[0] for sp in subpaths)
        by0 = min(sp[1] for sp in subpaths)
        bx1 = max(sp[2] for sp in subpaths)
        by1 = max(sp[3] for sp in subpaths)
        indexed.append((bx0, by0, bx1, by1, subpaths, {k: v for k, v in s.items() if k != "d"}))
    return vb[2], vb[3], indexed


def _transform_d(d, k, tx, ty):
    def repl(m):
        op, rest = m.group(1), m.group(2)
        if op == "Z":
            return "Z"
        nums = [float(n) for n in re.findall(r"-?[\d.]+(?:e-?\d+)?", rest)]
        return op + " ".join(f"{nums[j] * k + tx:.2f} {nums[j + 1] * k + ty:.2f}" for j in range(0, len(nums) - 1, 2))

    return re.sub(r"([MLCZ])([^MLCZ]*)", repl, d)


def _place_tile(stem, k, tx, ty, clip_rect, clip_name):
    _, _, indexed = _pattern_tile(stem)
    cx0, cy0, cx1, cy1 = clip_rect
    lx0, ly0, lx1, ly1 = (cx0 - tx) / k, (cy0 - ty) / k, (cx1 - tx) / k, (cy1 - ty) / k
    out = []
    for bx0, by0, bx1, by1, subpaths, meta in indexed:
        if bx1 < lx0 or bx0 > lx1 or by1 < ly0 or by0 > ly1:
            continue
        kept = [part for x0, y0, x1, y1, part in subpaths if x1 >= lx0 and x0 <= lx1 and y1 >= ly0 and y0 <= ly1]
        if not kept:
            continue
        shape = {**meta, "d": _transform_d("".join(kept), k, tx, ty), "inside": clip_name}
        if "from" in shape:
            shape["from"] = [shape["from"][0] * k + tx, shape["from"][1] * k + ty]
            shape["to"] = [shape["to"][0] * k + tx, shape["to"][1] * k + ty]
        out.append(shape)
    return out


def _tile_pattern(stem, origin_x, origin_y, size, offset, clip_rect, clip_name):
    tw, th, _ = _pattern_tile(stem)
    k = size / tw
    tile_w, tile_h = tw * k, th * k
    ox, oy = offset
    cx0, cy0, cx1, cy1 = clip_rect
    first_col = math.floor((cx0 - origin_x - ox) / tile_w)
    last_col = math.floor((cx1 - origin_x - ox - 1e-6) / tile_w)
    first_row = math.floor((cy0 - origin_y - oy) / tile_h)
    last_row = math.floor((cy1 - origin_y - oy - 1e-6) / tile_h)
    out = []
    for col in range(first_col, last_col + 1):
        for row in range(first_row, last_row + 1):
            out.extend(_place_tile(stem, k, origin_x + ox + col * tile_w, origin_y + oy + row * tile_h, clip_rect, clip_name))
    return out


def shot(page, i, more=24):
    """The part of a page that cannot be shapes, photographed alone at three times its size."""
    probe = Path(tempfile.mkdtemp(prefix="brandbook-"))
    hide = f"<style>html,body,body *{{visibility:hidden!important}}.only,.only *{{visibility:visible!important}}html,body{{background:none!important}}</style><script>{{const e=document.querySelectorAll({json.dumps(i['tag'])})[{i['nth']}];e.classList.add('only');document.fonts.ready.then(()=>{{const all=document.createRange();all.selectNodeContents(e);const r=(e.matches('.word')?all:e).getBoundingClientRect();document.body.style.transform=`translate(${{{more}-r.left}}px,${{{more}-r.top}}px)`}})}}</script></body>"
    (probe / "page.html").write_text(page.read_text(encoding="utf-8").replace("</body>", hide), encoding="utf-8")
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
    (probe / "page.html").write_text(page.read_text(encoding="utf-8").replace("</body>", f"<style>html{{scrollbar-width:none}}</style><script>window.ROOT = {json.dumps(root) if root else 'undefined'};{(HOME / 'affinity/measure.js').read_text(encoding='utf-8')}</script></body>"), encoding="utf-8")
    dump = subprocess.run([CHROME, "--headless=new", "--no-first-run", "--hide-scrollbars", f"--user-data-dir={probe / 'chrome'}", "--window-size=1920,1080", "--virtual-time-budget=5000", "--dump-dom", (probe / "page.html").as_uri()], capture_output=True, text=True, encoding="utf-8", timeout=50).stdout
    found = re.search(r'<pre id="board">(.*?)</pre>', dump, re.S)
    if not found:
        sys.exit(f"{page.name} could not be measured: " + dump[-300:])
    shutil.rmtree(probe, ignore_errors=True)
    return json.loads(html.unescape(found[1]))


def placed(slide, page=HOME / "work/flat.html"):
    out, clip_seq = [], 0
    for i in slide["items"]:
        kind, at = i["kind"], [i[k] for k in "xywh" if k in i]
        inside = {"inside": i["inside"]} if i.get("inside") else {}
        if kind == "text":
            d = letters(i)
            if d:
                out.append({"name": i["string"][:60], "d": d, "fill": color(i["color"])})
        elif kind == "word-letter":
            d = letters(i)
            if not d:
                continue
            glyph = path_from_d(d)
            if i.get("pattern"):
                clip_seq += 1
                clip_name = f"Letter {i['string']} {clip_seq}"
                out.append({"name": clip_name, "d": d})
                gx0, gy0, gx1, gy1 = glyph.bounds
                b = i["box"]
                out.extend(_tile_pattern(i["pattern"], b["x"], b["y"], i["bgSize"], i["bgAt"], (gx0 - 1, gy0 - 1, gx1 + 1, gy1 + 1), clip_name))
            else:
                shape_path = glyph
                if i.get("strokeWidth", 0) > 0:
                    stroked = path_from_d(d)
                    stroked.stroke(i["strokeWidth"], LineCap.ROUND_CAP, LineJoin.ROUND_JOIN, 4)
                    stroked.convertConicsToQuads()
                    shape_path = path_op(shape_path, stroked, PathOp.UNION, fix_winding=True)
                if i.get("shadows"):
                    base_path = shape_path
                    acc = Path_()
                    acc.addPath(base_path)
                    for dx, dy in i["shadows"]:
                        if dx or dy:
                            acc = path_op(acc, base_path.transform(1, 0, 0, 1, dx, dy), PathOp.UNION, fix_winding=True)
                    shape_path = acc
                out.append({"name": f"Word {i['layer']} {i['string']}", "d": path_to_d(shape_path), "fill": color(i["color"])})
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
            fit = "contain" if i.get("tag") == "img" else "cover"
            shapes = svg_to_curves(i["svg"], at=at, ink=i["ink"], fit=fit) if i["svg"] else None
            out.append({"name": i["name"][:60]} | ({"group": shapes} if shapes else shot(page, i)))
        elif kind == "tiles":
            x, y, w, h = at
            clip_seq += 1
            clip_name = f"{i['name']} {clip_seq}"
            out.append({"name": clip_name, "d": box(x, y, w, h, 0)})
            out.extend(_tile_pattern(Path(i["file"]).stem, x, y, i["size"], i["at"], (x, y, x + w, y + h), clip_name))
        elif i["file"].startswith("patterns/") and i["file"].endswith(".svg"):
            x, y, w, h = at
            stem = Path(i["file"]).stem
            tw, th, _ = _pattern_tile(stem)
            k = max(w / tw, h / th) if i.get("cover", False) else min(w / tw, h / th)
            tx, ty = (x, y) if i.get("start", False) else (x + (w - tw * k) / 2, y + (h - th * k) / 2)
            clip_seq += 1
            clip_name = f"Pattern {stem} {clip_seq}"
            out.append({"name": clip_name, "d": box(x, y, w, h, i.get("round", 0))} | inside)
            out.extend(_place_tile(stem, k, tx, ty, (x, y, x + w, y + h), clip_name))
        elif i["file"].endswith(".svg") and not i["file"].startswith("patterns/"):
            turn = (1, 0, 0, 1, 0, 0)
            if "turn" in i:
                cx, cy = i["around"]
                turn = mul(mul((1, 0, 0, 1, cx, cy), (*i["turn"], 0, 0)), (1, 0, 0, 1, -cx, -cy))
            out.append({"name": f"Logo {Path(i['file']).stem}", "group": logo(i["file"], lambda wide: mul(turn, (at[2] / wide, 0, 0, at[2] / wide, at[0], at[1])))} | inside)
        else:
            out.append({"name": f"Picture {Path(i['file']).stem}", **picture(i["file"], *at, i.get("round", 0), i.get("cover", False), i.get("start", False))} | inside)
    return out


if __name__ == "__main__":
    if sys.argv[1:2] == ["pieces"]:
        wanted = sys.argv[2:]
        sets = {}

        def piece(p):
            page = HOME / "work/affinity" / p["file"]
            one = measured(page, p["root"])[0]
            return p["set"], {"id": p["id"], "w": one["w"], "h": one["h"], "items": placed(one, page)}

        with ThreadPoolExecutor(4) as crew:
            for name, board in crew.map(piece, [p for p in json.loads((HOME / "work/affinity/list.json").read_text(encoding="utf-8")) if not wanted or p["set"] in wanted]):
                sets.setdefault(name, []).append(board)
        if "social" in sets:
            cuts = json.loads((HOME / "work/cuts.json").read_text(encoding="utf-8"))
            stk_scale = 3.0 * MM
            for stem in sorted(cuts):
                cut = cuts[stem]
                w, h = cut["w"] * stk_scale, cut["h"] * stk_scale
                if stem in BOT_STICKERS:
                    mascot_file, wide_mm = BOT_STICKERS[stem]
                    im = Image.open(HOME / mascot_file)
                    backing_d = path_to_d(path_from_d(cut["d"], (stk_scale, 0.0, 0.0, stk_scale, 0.0, 0.0)))
                    bot_w = wide_mm * stk_scale
                    bot_h = bot_w * im.height / im.width
                    items = [
                        {"name": "Backing", "d": backing_d, "fill": [255, 255, 255, 255]},
                        {"name": f"Manguibot {stem}", **picture(mascot_file, AIR_MM * stk_scale, AIR_MM * stk_scale, bot_w, bot_h)},
                    ]
                else:
                    svg_text = (HOME / f"stickers/svg/{stem}.svg").read_text(encoding="utf-8")
                    curves = svg_to_curves(svg_text, at=(0.0, 0.0, w, h)) or []
                    items = [{"name": f"Sticker {stem}", "group": curves}] if curves else []
                sets["social"].append({"id": f"sticker {stem}", "w": w, "h": h, "items": items})
        for name in ("eyes", "crowd", "words", "icons", "crowd-front", "strip") if not wanted or "patterns" in wanted else ():
            root = ET.parse(HOME / place(f"patterns/{name}.svg")).getroot()
            w, h = map(float, root.get("viewBox").split()[2:])
            defs, figures, items = [e for e in root if e.tag.endswith("}defs")], [e for e in root if not e.tag.endswith("}defs")], []
            for i, one in enumerate(figures):
                alone = ET.Element(root.tag, root.attrib)
                alone.extend([*defs, one])
                parts = svg_to_curves(alone, at=(0, 0, w, h), ink="rgb(0, 0, 0)", simplify=(name in ("icons", "words")))
                if parts:
                    items.append({"name": "Background" if i == 0 and one.tag.endswith("}rect") else f"Figure {i + 1}", "group": parts} if len(parts) > 1 else parts[0])
            sets.setdefault("patterns", []).append({"id": name, "w": w, "h": h, "items": items})
        for name, boards in sets.items():
            (HOME / f"work/{name}.json").write_text(json.dumps(boards), encoding="utf-8")
            print(name, len(boards), "artboards,", sum(len(b["items"]) for b in boards), "pieces")
    else:
        slides = [{"id": s["id"], "items": placed(s)} for s in measured(HOME / "work/flat.html")]
        (HOME / "work/slides.jsonl").write_text("\n".join(map(json.dumps, slides)), encoding="utf-8")
        print(len(slides), "slides,", sum(len(s["items"]) for s in slides), "pieces")
