import io
import math
import os
import re
import sys
import xml.etree.ElementTree as ET
from functools import lru_cache
from pathlib import Path

import pathops
import uharfbuzz as hb
from fontTools.pens.basePen import decomposeQuadraticSegment
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.svgLib.path import parse_path
from fontTools.ttLib import TTFont

REPO = Path(__file__).resolve().parents[2]
IDENTITY = (1.0, 0.0, 0.0, 1.0, 0.0, 0.0)
KAPPA = 0.5522847498
XLINK_HREF = "{http://www.w3.org/1999/xlink}href"
SVG_NS = "http://www.w3.org/2000/svg"
ET.register_namespace("", SVG_NS)

MANGUITO_WEIGHTS = {
    200: "ExtraLight",
    300: "Light",
    400: "Regular",
    500: "Medium",
    600: "SemiBold",
    700: "Bold",
    800: "ExtraBold",
    900: "Black",
}

CSS_COLORS = {
    "transparent": (0, 0, 0, 0),
    "black": (0, 0, 0, 255),
    "white": (255, 255, 255, 255),
    "red": (255, 0, 0, 255),
    "green": (0, 128, 0, 255),
    "blue": (0, 0, 255, 255),
    "yellow": (255, 255, 0, 255),
    "cyan": (0, 255, 255, 255),
    "aqua": (0, 255, 255, 255),
    "magenta": (255, 0, 255, 255),
    "fuchsia": (255, 0, 255, 255),
    "gray": (128, 128, 128, 255),
    "grey": (128, 128, 128, 255),
    "silver": (192, 192, 192, 255),
    "maroon": (128, 0, 0, 255),
    "olive": (128, 128, 0, 255),
    "lime": (0, 255, 0, 255),
    "teal": (0, 128, 128, 255),
    "navy": (0, 0, 128, 255),
    "purple": (128, 0, 128, 255),
    "orange": (255, 165, 0, 255),
    "pink": (255, 192, 203, 255),
    "brown": (165, 42, 42, 255),
}

LINE_CAPS = {
    "butt": pathops.LineCap.BUTT_CAP,
    "round": pathops.LineCap.ROUND_CAP,
    "square": pathops.LineCap.SQUARE_CAP,
}

LINE_JOINS = {
    "miter": pathops.LineJoin.MITER_JOIN,
    "round": pathops.LineJoin.ROUND_JOIN,
    "bevel": pathops.LineJoin.BEVEL_JOIN,
}

NUM_RE = re.compile(r"-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?")
URL_RE = re.compile(r"url\(\s*['\"]?#([^)'\"\s]+)['\"]?\s*\)")


def _georgia():
    if sys.platform == "win32":
        return Path(os.environ.get("WINDIR", r"C:\Windows")) / "Fonts/georgiab.ttf"
    if sys.platform == "darwin":
        return Path("/System/Library/Fonts/Supplemental/Georgia Bold.ttf")
    for candidate in (
        Path("/usr/share/fonts/truetype/msttcorefonts/Georgia_Bold.ttf"),
        Path("/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf"),
    ):
        if candidate.exists():
            return candidate
    return Path("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf")


OTHER_FONTS = {
    "manguito hand": REPO / "brand/font/hand/ManguitoHand.ttf",
    "nunito sans": REPO / "brandbook/assets/fonts/NunitoSans.woff2",
    "maple mono": REPO / "brandbook/assets/fonts/MapleMono-Medium.woff2",
    "georgia": _georgia(),
}


def tag_of(elem):
    return elem.tag.split("}")[-1] if isinstance(elem.tag, str) else ""


def href_of(elem):
    return elem.get("href") or elem.get(XLINK_HREF) or ""


def mul(m, n):
    return (
        m[0] * n[0] + m[2] * n[1],
        m[1] * n[0] + m[3] * n[1],
        m[0] * n[2] + m[2] * n[3],
        m[1] * n[2] + m[3] * n[3],
        m[0] * n[4] + m[2] * n[5] + m[4],
        m[1] * n[4] + m[3] * n[5] + m[5],
    )


def put(m, x, y):
    return (m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5])


def matrix_scale(m):
    det = abs(m[0] * m[3] - m[1] * m[2])
    return math.sqrt(det) if det > 0 else math.hypot(m[0], m[1])


def parse_transform(text):
    m = IDENTITY
    if not text:
        return m
    for op, args in re.findall(r"(\w+)\s*\(([^)]*)\)", text):
        n = [float(v) for v in NUM_RE.findall(args)]
        if not n:
            continue
        if op == "translate":
            tx, ty = n[0], n[1] if len(n) > 1 else 0.0
            m = mul(m, (1.0, 0.0, 0.0, 1.0, tx, ty))
        elif op == "scale":
            sx, sy = n[0], n[1] if len(n) > 1 else n[0]
            m = mul(m, (sx, 0.0, 0.0, sy, 0.0, 0.0))
        elif op == "rotate":
            rad = math.radians(n[0])
            c, s = math.cos(rad), math.sin(rad)
            rot = (c, s, -s, c, 0.0, 0.0)
            if len(n) >= 3:
                cx, cy = n[1], n[2]
                rot = mul(mul((1.0, 0.0, 0.0, 1.0, cx, cy), rot), (1.0, 0.0, 0.0, 1.0, -cx, -cy))
            m = mul(m, rot)
        elif op == "skewX":
            m = mul(m, (1.0, 0.0, math.tan(math.radians(n[0])), 1.0, 0.0, 0.0))
        elif op == "skewY":
            m = mul(m, (1.0, math.tan(math.radians(n[0])), 0.0, 1.0, 0.0, 0.0))
        elif op == "matrix" and len(n) >= 6:
            m = mul(m, tuple(n[:6]))
    return m


def parse_style(style_text):
    out = {}
    if not style_text:
        return out
    for part in style_text.split(";"):
        if ":" not in part:
            continue
        key, val = part.split(":", 1)
        key, val = key.strip().lower(), val.strip()
        if key:
            out[key] = val
    return out


def parse_float(val, default=0.0):
    if val is None:
        return default
    m = NUM_RE.search(str(val))
    return float(m.group(0)) if m else default


def parse_fraction(val, default=0.0):
    if val is None:
        return default
    s = str(val).strip()
    if s.endswith("%"):
        return parse_float(s[:-1], default * 100.0) / 100.0
    return parse_float(s, default)


def parse_color(value, current_color="#000000", alpha=1.0, invert=False):
    if value is None:
        return None
    s = value.strip()
    low = s.lower()
    if not low or low == "none":
        return None
    if low == "currentcolor":
        return parse_color(current_color or "#000000", "#000000", alpha, invert)
    if low in CSS_COLORS:
        r, g, b, a = CSS_COLORS[low]
    elif low.startswith("#"):
        hex_part = low[1:]
        if len(hex_part) == 3:
            r, g, b = (int(c * 2, 16) for c in hex_part)
            a = 255
        elif len(hex_part) == 4:
            r, g, b, a = (int(c * 2, 16) for c in hex_part)
        elif len(hex_part) == 6:
            r, g, b = bytes.fromhex(hex_part)
            a = 255
        elif len(hex_part) == 8:
            r, g, b, a = bytes.fromhex(hex_part)
        else:
            r, g, b, a = 0, 0, 0, 255
    elif low.startswith("rgb"):
        parts = re.findall(r"-?(?:\d+\.?\d*|\.\d+)%?", low)
        channels = []
        for idx, token in enumerate(parts[:3]):
            if token.endswith("%"):
                channels.append(round(float(token[:-1]) * 2.55))
            else:
                channels.append(round(float(token)))
        while len(channels) < 3:
            channels.append(0)
        r, g, b = (max(0, min(255, c)) for c in channels)
        if len(parts) > 3:
            a_tok = parts[3]
            a_val = float(a_tok[:-1]) / 100.0 if a_tok.endswith("%") else float(a_tok)
            a = round(255 * max(0.0, min(1.0, a_val)))
        else:
            a = 255
    else:
        return None
    if invert:
        r, g, b = 255 - r, 255 - g, 255 - b
    final_a = max(0, min(255, round(a * max(0.0, min(1.0, alpha)))))
    return [r, g, b, final_a]


def url_id(value):
    if not value:
        return None
    m = URL_RE.search(value)
    return m.group(1) if m else None


def normalize_family(family):
    if not family:
        return "Manguito"
    first = family.split(",")[0].strip().strip("\"'")
    low = first.lower()
    if low == "manguito hand":
        return "Manguito Hand"
    if low == "manguito":
        return "Manguito"
    if low == "nunito sans":
        return "Nunito Sans"
    if low == "maple mono":
        return "Maple Mono"
    if low == "georgia":
        return "Georgia"
    return "Manguito"


def normalize_weight(weight):
    if weight is None:
        return 400
    s = str(weight).strip().lower()
    if s == "bold":
        return 700
    if s == "normal":
        return 400
    val = int(round(parse_float(s, 400.0) / 100.0) * 100)
    return max(200, min(900, val))


@lru_cache(None)
def font_of(family, weight=400):
    fam = normalize_family(family)
    w = normalize_weight(weight)
    if fam == "Manguito":
        path = REPO / f"brand/font/otf/Manguito-{MANGUITO_WEIGHTS[w]}.otf"
    else:
        path = OTHER_FONTS[fam.lower()]
    font = TTFont(path)
    plain = io.BytesIO()
    font.flavor = None
    font.save(plain)
    made = hb.Font(hb.Face(plain.getvalue()))
    if fam == "Nunito Sans":
        made.set_variations({"wght": w})
    return made, font["head"].unitsPerEm


def path_from_d(d, m=IDENTITY):
    p = pathops.Path()
    if d and d.strip():
        parse_path(d, TransformPen(p.getPen(), m))
    return p


def path_to_d(path):
    if not path or not len(list(path.segments)):
        return ""
    copy = pathops.Path()
    copy.addPath(path)
    copy.convertConicsToQuads()
    pen = DecomposingRecordingPen({})
    copy.draw(pen)
    out = []
    last = (0.0, 0.0)
    for op, pts in pen.value:
        if op == "qCurveTo":
            if pts[-1] is None:
                last = ((pts[0][0] + pts[-2][0]) / 2.0, (pts[0][1] + pts[-2][1]) / 2.0)
                pts = (*pts[:-1], last)
                out.append(f"M{last[0]:.2f} {last[1]:.2f}")
            for a, b in decomposeQuadraticSegment(pts):
                c1 = (last[0] + (a[0] - last[0]) * 2.0 / 3.0, last[1] + (a[1] - last[1]) * 2.0 / 3.0)
                c2 = (b[0] + (a[0] - b[0]) * 2.0 / 3.0, b[1] + (a[1] - b[1]) * 2.0 / 3.0)
                out.append(f"C{c1[0]:.2f} {c1[1]:.2f} {c2[0]:.2f} {c2[1]:.2f} {b[0]:.2f} {b[1]:.2f}")
                last = b
        elif op in ("closePath", "endPath"):
            out.append("Z")
        else:
            cmd = {"moveTo": "M", "lineTo": "L", "curveTo": "C"}[op]
            out.append(cmd + " ".join(f"{q[0]:.2f} {q[1]:.2f}" for q in pts))
            last = pts[-1]
    return "".join(out)


def rect_d(x, y, w, h, rx=0.0, ry=0.0):
    if w <= 0 or h <= 0:
        return ""
    rx = min(max(rx, 0.0), w / 2.0)
    ry = min(max(ry, 0.0), h / 2.0)
    if rx < 1e-4 and ry < 1e-4:
        return f"M{x} {y}L{x + w} {y}L{x + w} {y + h}L{x} {y + h}Z"
    kx, ky = rx * (1.0 - KAPPA), ry * (1.0 - KAPPA)
    return (
        f"M{x + rx} {y}"
        f"L{x + w - rx} {y}"
        f"C{x + w - kx} {y} {x + w} {y + ky} {x + w} {y + ry}"
        f"L{x + w} {y + h - ry}"
        f"C{x + w} {y + h - ky} {x + w - kx} {y + h} {x + w - rx} {y + h}"
        f"L{x + rx} {y + h}"
        f"C{x + kx} {y + h} {x} {y + h - ky} {x} {y + h - ry}"
        f"L{x} {y + ry}"
        f"C{x} {y + ky} {x + kx} {y} {x + rx} {y}Z"
    )


def ellipse_d(cx, cy, rx, ry):
    if rx <= 0 or ry <= 0:
        return ""
    kx, ky = rx * KAPPA, ry * KAPPA
    return (
        f"M{cx} {cy - ry}"
        f"C{cx + kx} {cy - ry} {cx + rx} {cy - ky} {cx + rx} {cy}"
        f"C{cx + rx} {cy + ky} {cx + kx} {cy + ry} {cx} {cy + ry}"
        f"C{cx - kx} {cy + ry} {cx - rx} {cy + ky} {cx - rx} {cy}"
        f"C{cx - rx} {cy - ky} {cx - kx} {cy - ry} {cx} {cy - ry}Z"
    )


def element_d(elem):
    kind = tag_of(elem)
    if kind == "path":
        return elem.get("d") or ""
    if kind == "rect":
        w, h = parse_float(elem.get("width")), parse_float(elem.get("height"))
        rx_raw, ry_raw = elem.get("rx"), elem.get("ry")
        if rx_raw is None and ry_raw is None:
            rx = ry = 0.0
        elif rx_raw is None:
            rx = ry = parse_float(ry_raw)
        elif ry_raw is None:
            rx = ry = parse_float(rx_raw)
        else:
            rx, ry = parse_float(rx_raw), parse_float(ry_raw)
        return rect_d(parse_float(elem.get("x")), parse_float(elem.get("y")), w, h, rx, ry)
    if kind == "circle":
        r = parse_float(elem.get("r"))
        return ellipse_d(parse_float(elem.get("cx")), parse_float(elem.get("cy")), r, r)
    if kind == "ellipse":
        return ellipse_d(
            parse_float(elem.get("cx")),
            parse_float(elem.get("cy")),
            parse_float(elem.get("rx")),
            parse_float(elem.get("ry")),
        )
    if kind in ("polygon", "polyline"):
        nums = [float(v) for v in NUM_RE.findall(elem.get("points") or "")]
        if len(nums) < 4:
            return ""
        pts = list(zip(nums[::2], nums[1::2]))
        d = "M" + "L".join(f"{x} {y}" for x, y in pts)
        return d + "Z" if kind == "polygon" else d
    if kind == "line":
        x1, y1 = parse_float(elem.get("x1")), parse_float(elem.get("y1"))
        x2, y2 = parse_float(elem.get("x2")), parse_float(elem.get("y2"))
        return f"M{x1} {y1}L{x2} {y2}"
    return ""


def _flatten_contours(path, steps=24):
    copy = pathops.Path()
    copy.addPath(path)
    copy.convertConicsToQuads()
    pen = DecomposingRecordingPen({})
    copy.draw(pen)
    contours = []
    cur = []
    start = (0.0, 0.0)
    last = (0.0, 0.0)
    for op, pts in pen.value:
        if op == "moveTo":
            if len(cur) > 1:
                contours.append(cur)
            start = last = pts[0]
            cur = [start]
        elif op == "lineTo":
            cur.append(pts[0])
            last = pts[0]
        elif op == "curveTo":
            p0, (p1, p2, p3) = last, pts
            for i in range(1, steps + 1):
                t = i / steps
                u = 1.0 - t
                x = u**3 * p0[0] + 3 * u**2 * t * p1[0] + 3 * u * t**2 * p2[0] + t**3 * p3[0]
                y = u**3 * p0[1] + 3 * u**2 * t * p1[1] + 3 * u * t**2 * p2[1] + t**3 * p3[1]
                cur.append((x, y))
            last = p3
        elif op == "qCurveTo":
            if pts[-1] is None:
                last = ((pts[0][0] + pts[-2][0]) / 2.0, (pts[0][1] + pts[-2][1]) / 2.0)
                pts = (*pts[:-1], last)
                if not cur:
                    start = last
                    cur = [start]
            for a, b in decomposeQuadraticSegment(pts):
                p0 = last
                for i in range(1, steps + 1):
                    t = i / steps
                    u = 1.0 - t
                    x = u**2 * p0[0] + 2 * u * t * a[0] + t**2 * b[0]
                    y = u**2 * p0[1] + 2 * u * t * a[1] + t**2 * b[1]
                    cur.append((x, y))
                last = b
        elif op == "closePath":
            if cur and cur[-1] != start:
                cur.append(start)
            if len(cur) > 1:
                contours.append(cur)
            cur = []
        elif op == "endPath":
            if len(cur) > 1:
                contours.append(cur)
            cur = []
    if len(cur) > 1:
        contours.append(cur)
    return contours


def dash_path(path, dasharray, dashoffset=0.0):
    dashes = [float(v) for v in NUM_RE.findall(dasharray or "")]
    dashes = [d for d in dashes if d >= 0]
    if not dashes or sum(dashes) <= 0:
        return path
    if len(dashes) % 2 == 1:
        dashes = dashes * 2
    period = sum(dashes)
    offset = dashoffset % period
    out = pathops.Path()
    for pts in _flatten_contours(path):
        idx = 0
        rem = dashes[0]
        drawing = True
        skip = offset
        while skip > 1e-9:
            if skip >= rem:
                skip -= rem
                idx = (idx + 1) % len(dashes)
                drawing = not drawing
                rem = dashes[idx]
            else:
                rem -= skip
                skip = 0.0
        for a, b in zip(pts, pts[1:]):
            dx, dy = b[0] - a[0], b[1] - a[1]
            seg_len = math.hypot(dx, dy)
            if seg_len < 1e-9:
                continue
            pos = 0.0
            while pos < seg_len - 1e-9:
                step = min(rem, seg_len - pos)
                t0, t1 = pos / seg_len, (pos + step) / seg_len
                if drawing:
                    x0, y0 = a[0] + dx * t0, a[1] + dy * t0
                    x1, y1 = a[0] + dx * t1, a[1] + dy * t1
                    out.moveTo(x0, y0)
                    out.lineTo(x1, y1)
                pos += step
                rem -= step
                if rem <= 1e-9:
                    idx = (idx + 1) % len(dashes)
                    drawing = not drawing
                    rem = dashes[idx]
    return out


def _build_arc_table(path):
    contours = _flatten_contours(path, steps=40)
    if not contours:
        return [], 0.0
    pts = contours[0]
    table = [(0.0, pts[0][0], pts[0][1], 0.0)]
    total = 0.0
    for a, b in zip(pts, pts[1:]):
        dx, dy = b[0] - a[0], b[1] - a[1]
        seg = math.hypot(dx, dy)
        if seg < 1e-9:
            continue
        ang = math.atan2(dy, dx)
        if len(table) == 1:
            table[0] = (0.0, table[0][1], table[0][2], ang)
        total += seg
        table.append((total, b[0], b[1], ang))
    return table, total


def _sample_arc(table, total, s):
    if not table:
        return 0.0, 0.0, 0.0
    if s <= 0.0:
        _, x, y, ang = table[0]
        return x, y, ang
    if s >= total:
        _, x, y, ang = table[-1]
        return x, y, ang
    lo, hi = 0, len(table) - 1
    while lo + 1 < hi:
        mid = (lo + hi) // 2
        if table[mid][0] <= s:
            lo = mid
        else:
            hi = mid
    s0, x0, y0, _ = table[lo]
    s1, x1, y1, ang = table[hi]
    t = (s - s0) / (s1 - s0) if s1 > s0 else 0.0
    return x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, ang


def _draw_glyph_to_path(hb_font, codepoint, scale, tx, ty, angle=0.0, x_scale=1.0, target=None):
    p = target if target is not None else pathops.Path()
    cos_a, sin_a = math.cos(angle), math.sin(angle)
    last = [(0.0, 0.0)]

    def pt(gx, gy):
        lx, ly = gx * scale * x_scale, -gy * scale
        if angle:
            return tx + lx * cos_a - ly * sin_a, ty + lx * sin_a + ly * cos_a
        return tx + lx, ty + ly

    def move_to(a, b, *_):
        last[0] = (a, b)
        p.moveTo(*pt(a, b))

    def line_to(a, b, *_):
        last[0] = (a, b)
        p.lineTo(*pt(a, b))

    def quad_to(a, b, c, d, *_):
        x, y = last[0]
        c1 = (x + (a - x) * 2.0 / 3.0, y + (b - y) * 2.0 / 3.0)
        c2 = (c + (a - c) * 2.0 / 3.0, d + (b - d) * 2.0 / 3.0)
        last[0] = (c, d)
        p.cubicTo(*pt(*c1), *pt(*c2), *pt(c, d))

    def cubic_to(a, b, c, d, e, f, *_):
        last[0] = (e, f)
        p.cubicTo(*pt(a, b), *pt(c, d), *pt(e, f))

    def close_path(*_):
        p.close()

    funcs = hb.DrawFuncs()
    funcs.set_move_to_func(move_to)
    funcs.set_line_to_func(line_to)
    funcs.set_quadratic_to_func(quad_to)
    funcs.set_cubic_to_func(cubic_to)
    funcs.set_close_path_func(close_path)
    hb_font.draw_glyph(codepoint, funcs, None)
    return p


def _shape_run(text, family, weight, size, letter_spacing=0.0):
    hb_font, em = font_of(family, weight)
    scale = size / em
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(hb_font, buf)
    glyphs = []
    pen = 0.0
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        adv = pos.x_advance * scale + letter_spacing
        glyphs.append((hb_font, info.codepoint, scale, pen, pos.x_offset * scale, pos.y_offset * scale, adv))
        pen += adv
    return glyphs, pen


def _merge_state(elem, inherited):
    style = parse_style(elem.get("style"))
    state = dict(inherited)
    props = (
        "fill",
        "fill-opacity",
        "fill-rule",
        "stroke",
        "stroke-opacity",
        "stroke-width",
        "stroke-linecap",
        "stroke-linejoin",
        "stroke-miterlimit",
        "stroke-dasharray",
        "stroke-dashoffset",
        "paint-order",
        "font-family",
        "font-weight",
        "font-size",
        "text-anchor",
        "letter-spacing",
        "color",
    )
    for prop in props:
        val = style.get(prop)
        if val is None:
            val = elem.get(prop)
        if val is not None and val != "inherit":
            state[prop] = val
    op_val = style.get("opacity")
    if op_val is None:
        op_val = elem.get("opacity")
    if op_val is not None:
        state["opacity"] = state["opacity"] * parse_float(op_val, 1.0)
    return state


def _collect_text_runs(text_elem, state):
    runs = []

    def add_chunk(s, chunk_state):
        if s:
            runs.append((s, chunk_state))

    add_chunk(text_elem.text, state)
    for child in text_elem:
        kind = tag_of(child)
        if kind == "tspan":
            child_state = _merge_state(child, state)
            add_chunk(child.text, child_state)
            for grand in child:
                if tag_of(grand) == "tspan":
                    add_chunk(grand.text, _merge_state(grand, child_state))
                    add_chunk(grand.tail, child_state)
            add_chunk(child.tail, state)
        else:
            add_chunk(child.tail, state)
    return runs


ANCHOR_FACTORS = {"middle": -0.5, "end": -1.0}


def _layout_text_runs(runs, state, tl_raw, adj):
    shaped_runs = []
    total_adv = 0.0
    for s, rstate in runs:
        fam = normalize_family(rstate.get("font-family"))
        w = normalize_weight(rstate.get("font-weight"))
        sz = parse_float(rstate.get("font-size"), 16.0)
        sp = parse_float(rstate.get("letter-spacing"), 0.0)
        glyphs, adv = _shape_run(s, fam, w, sz, sp)
        shaped_runs.append((glyphs, rstate, fam, total_adv))
        total_adv += adv
    x_scale = 1.0
    adv_scale = 1.0
    if tl_raw and total_adv > 0:
        target_len = parse_float(tl_raw)
        if target_len > 0:
            adv_scale = target_len / total_adv
            if (adj or "spacing") == "spacingAndGlyphs":
                x_scale = adv_scale
            total_adv = target_len
    anchor = (state.get("text-anchor") or "start").strip().lower()
    anchor_shift = ANCHOR_FACTORS.get(anchor, 0.0) * total_adv
    return shaped_runs, x_scale, adv_scale, anchor_shift


def _build_text_paths(text_elem, state, by_id):
    tp_elem = next((c for c in text_elem if tag_of(c) == "textPath"), None)
    if tp_elem is not None:
        tp_state = _merge_state(tp_elem, state)
        ref_id = href_of(tp_elem).lstrip("#")
        ref_elem = by_id.get(ref_id)
        if ref_elem is None:
            return []
        ref_path = path_from_d(element_d(ref_elem), parse_transform(ref_elem.get("transform")))
        table, total_len = _build_arc_table(ref_path)
        if not table or total_len <= 0:
            return []
        runs = _collect_text_runs(tp_elem, tp_state)
        shaped_runs, x_scale, adv_scale, anchor_shift = _layout_text_runs(
            runs,
            tp_state,
            tp_elem.get("textLength") or text_elem.get("textLength"),
            tp_elem.get("lengthAdjust") or text_elem.get("lengthAdjust"),
        )
        start_raw = tp_elem.get("startOffset") or "0"
        start_offset = parse_fraction(start_raw) * total_len if "%" in str(start_raw) else parse_float(start_raw)
        results = []
        for glyphs, rstate, fam, run_start in shaped_runs:
            p = pathops.Path()
            for hb_font, cp, sc, pen, ox, oy, adv in glyphs:
                mid = start_offset + anchor_shift + (run_start + pen + adv / 2.0) * adv_scale
                px, py, ang = _sample_arc(table, total_len, mid)
                half_w = (adv / 2.0) * x_scale
                cos_a, sin_a = math.cos(ang), math.sin(ang)
                gx = px - (half_w - ox * x_scale) * cos_a - (-oy) * sin_a
                gy = py - (half_w - ox * x_scale) * sin_a + (-oy) * cos_a
                _draw_glyph_to_path(hb_font, cp, sc, gx, gy, angle=ang, x_scale=x_scale, target=p)
                if fam == "Manguito Hand":
                    results.append((p, rstate, fam))
                    p = pathops.Path()
            if fam != "Manguito Hand":
                results.append((p, rstate, fam))
        return results

    runs = _collect_text_runs(text_elem, state)
    if not runs:
        return []
    base_x = parse_float(text_elem.get("x"), 0.0) + parse_float(text_elem.get("dx"), 0.0)
    base_y = parse_float(text_elem.get("y"), 0.0) + parse_float(text_elem.get("dy"), 0.0)
    shaped_runs, x_scale, adv_scale, anchor_shift = _layout_text_runs(
        runs,
        state,
        text_elem.get("textLength"),
        text_elem.get("lengthAdjust"),
    )
    results = []
    for glyphs, rstate, fam, run_start in shaped_runs:
        p = pathops.Path()
        for hb_font, cp, sc, pen, ox, oy, adv in glyphs:
            tx = base_x + anchor_shift + (run_start + pen) * adv_scale + ox * x_scale
            ty = base_y - oy
            _draw_glyph_to_path(hb_font, cp, sc, tx, ty, angle=0.0, x_scale=x_scale, target=p)
            if fam == "Manguito Hand":  # its letters run over each other: one shape each, because merging them loses some
                results.append((p, rstate, fam))
                p = pathops.Path()
        if fam != "Manguito Hand":
            results.append((p, rstate, fam))
    return results


def _paint_passes(runs):
    """All the strokes together and all the fills together, like a browser: letter by letter, the stroke of one covers the one before."""
    runs = [(p, rstate) for p, rstate, _ in runs if len(list(p.segments))]
    if len(runs) < 2 or all((rstate.get("stroke") or "none") == "none" for _, rstate in runs):
        return runs
    passes = [[(p, {**rstate, other: "none"}) for p, rstate in runs] for other in ("fill", "stroke")]
    if not (runs[0][1].get("paint-order") or "").strip().startswith("stroke"):
        passes.reverse()
    return passes[0] + passes[1]


def _resolve_gradient(grad_elem, by_id):
    attrs = {}
    stops = []
    chain = []
    seen = set()
    cur = grad_elem
    while cur is not None and id(cur) not in seen:
        seen.add(id(cur))
        chain.append(cur)
        ref = href_of(cur).lstrip("#")
        cur = by_id.get(ref) if ref else None
    for node in reversed(chain):
        for k, v in node.attrib.items():
            if k not in ("id", "href", XLINK_HREF):
                attrs[k] = v
        node_stops = [c for c in node if tag_of(c) == "stop"]
        if node_stops:
            stops = node_stops
    return attrs, stops


def _stop_color_and_offset(stop_elem, current_color, opacity, invert):
    style = parse_style(stop_elem.get("style"))
    raw_color = style.get("stop-color") or stop_elem.get("stop-color") or "#000000"
    stop_op = parse_float(style.get("stop-opacity") or stop_elem.get("stop-opacity"), 1.0)
    offset = parse_fraction(stop_elem.get("offset"), 0.0)
    rgba = parse_color(raw_color, current_color, opacity * stop_op, invert) or [0, 0, 0, 255]
    return [offset, rgba]


def _extract_viewbox(root):
    vb = root.get("viewBox")
    if vb:
        nums = [float(v) for v in NUM_RE.findall(vb)]
        if len(nums) >= 4 and nums[2] > 0 and nums[3] > 0:
            return nums[0], nums[1], nums[2], nums[3]
    w = parse_float(root.get("width"), 0.0)
    h = parse_float(root.get("height"), 0.0)
    if w > 0 and h > 0:
        return 0.0, 0.0, w, h
    return 0.0, 0.0, 100.0, 100.0


def _placement_matrix(root, at, fit):
    left, top, wide, high = _extract_viewbox(root)
    ax, ay, aw, ah = at
    if fit == "stretch":
        kx, ky = aw / wide, ah / high
        return (kx, 0.0, 0.0, ky, ax - left * kx, ay - top * ky)
    k = max(aw / wide, ah / high) if fit == "cover" else min(aw / wide, ah / high)
    tx = ax + aw / 2.0 - (left + wide / 2.0) * k
    ty = ay + ah / 2.0 - (top + high / 2.0) * k
    return (k, 0.0, 0.0, k, tx, ty)


def font_name(family, weight=400):
    """The name Affinity finds an installed font by."""
    fam, w = normalize_family(family), normalize_weight(weight)
    if fam in ("Manguito", "Nunito Sans"):
        return f"{fam.replace(' ', '')}-{MANGUITO_WEIGHTS[w]}"
    return {"Manguito Hand": "ManguitoHand-Regular", "Maple Mono": "MapleMono-SemiBold", "Georgia": "Georgia-Bold"}[fam]


def _run_path(text, family, weight, size, space=0.0):
    path = pathops.Path()
    glyphs, long = _shape_run(text, family, weight, size, space)
    for hb_font, cp, scale, pen, ox, oy, _ in glyphs:
        _draw_glyph_to_path(hb_font, cp, scale, pen + ox, -oy, target=path)
    return path, long


def live_line(t, fill):
    """One straight line of a page as text Affinity can edit, with the place its ink has to end up in."""
    string = re.sub(r"\s+", " ", t["string"])
    space = t.get("space", 0) or 0
    path, _ = _run_path(string, t["family"], t["weight"], t["size"], space)
    if not len(list(path.segments)):
        return None
    run = {"string": string, "font": font_name(t["family"], t["weight"]), "size": t["size"], "space": space / t["size"], "fill": fill}
    return {"runs": [run], "at": [t["x"], t["y"]], "turn": 0, "align": "start", "ink": list(path.bounds)}


def _longer(d, more):
    """The same open curve with a straight bit at both ends: Affinity folds a text that is longer than its curve onto the other side."""
    if more <= 0:
        return d
    n = [float(v) for v in NUM_RE.findall(d)]

    def beyond(x, y, from_x, from_y):
        k = more / 2 / math.hypot(x - from_x, y - from_y)
        return f"{x + (x - from_x) * k:.2f} {y + (y - from_y) * k:.2f}"

    return f"M{beyond(*n[:4])}L{d[1:].rstrip('Z')}L{beyond(*n[-2:], *n[-4:-2])}"


def _live_text(elem, state, by_id, m, ink):
    """An svg text as text Affinity can edit, or None when it is stretched in a way text cannot be."""
    a, b, c, d, _, _ = m
    k = math.sqrt(abs(a * d - b * c))
    if a * d - b * c <= 0 or abs(a - d) > 1e-3 * k or abs(b + c) > 1e-3 * k:
        return None
    way = next((e for e in elem if tag_of(e) == "textPath"), None)
    holder, held = (elem, state) if way is None else (way, _merge_state(way, state))
    if elem.get("textLength") or holder.get("textLength"):
        return None
    align = (held.get("text-anchor") or "start").strip().lower()
    runs, pen, box = [], 0.0, None
    for string, st in _collect_text_runs(holder, held):
        family, weight = normalize_family(st.get("font-family")), normalize_weight(st.get("font-weight"))
        size, space = parse_float(st.get("font-size"), 16.0), parse_float(st.get("letter-spacing"), 0.0)
        colour = lambda key, none: parse_color(st.get(key, none), st.get("color", ink), st["opacity"] * parse_float(st.get(f"{key}-opacity"), 1.0), False)
        run = {"string": string, "font": font_name(family, weight), "size": size * k, "space": space / size, "fill": colour("fill", "#000000")}
        line = parse_float(st.get("stroke-width"), 1.0) * k
        stroke = colour("stroke", "none") if line > 0 else None
        if stroke and stroke[3]:
            run |= {"stroke": stroke, "line": line, "behind": (st.get("paint-order") or "").strip().lower().startswith("stroke")}
        path, long = _run_path(string, family, weight, size * k, space * k)
        if len(list(path.segments)):
            x0, y0, x1, y1 = path.bounds
            box = [min(box[0], x0 + pen), min(box[1], y0), max(box[2], x1 + pen), max(box[3], y1)] if box else [x0 + pen, y0, x1 + pen, y1]
        pen += long
        runs.append(run)
    if not box or any(not r["fill"] for r in runs):
        return None
    shift = ANCHOR_FACTORS.get(align, 0.0) * pen
    text = {"runs": runs, "turn": math.atan2(b, a), "align": align, "ink": [box[0] + shift, box[1], box[2] + shift, box[3]]}
    if way is None:
        x = parse_float(elem.get("x"), 0.0) + parse_float(elem.get("dx"), 0.0)
        y = parse_float(elem.get("y"), 0.0) + parse_float(elem.get("dy"), 0.0)
        return text | {"at": list(put(m, x, y))}
    ref = by_id.get(href_of(way).lstrip("#"))
    if ref is None or align != "middle" or (way.get("startOffset") or "") != "50%":
        return None
    curve = path_from_d(element_d(ref), mul(m, parse_transform(ref.get("transform"))))
    whole = pathops.Path()
    for p, _, _ in _build_text_paths(elem, state, by_id):
        whole.addPath(p.transform(*m))
    return text | {"turn": 0, "on": _longer(path_to_d(curve), pen * 1.1 - _build_arc_table(curve)[1]), "ink": list(whole.bounds), "at": [0, 0]}


RIM = [math.pi * k / 8 for k in range(16)]


def svg_to_curves(svg_text, at=None, ink="#000000", invert=False, fit="contain", matrix=None, simplify=False, live=False):
    root = ET.fromstring(svg_text) if isinstance(svg_text, str) else svg_text
    if any(tag_of(e) in ("image", "filter") for e in root.iter()):
        return None
    by_id = {e.get("id"): e for e in root.iter() if e.get("id")}
    css_rules = {}
    for st_elem in root.iter():
        if tag_of(st_elem) == "style" and st_elem.text:
            for sel, body in re.findall(r"\.([A-Za-z0-9_-]+)\s*\{([^}]*)\}", st_elem.text):
                css_rules[sel] = parse_style(body)
    out = []

    def build_clip_region(clip_elem, m, depth=0):
        if depth > 8:
            return None
        cm = mul(m, parse_transform(clip_elem.get("transform")))
        acc = pathops.Path()

        def collect(node, nm, d):
            if d > 8:
                return
            kind = tag_of(node)
            lm = mul(nm, parse_transform(node.get("transform")))
            if kind == "use":
                ref = by_id.get(href_of(node).lstrip("#"))
                if ref is not None:
                    um = mul(lm, (1.0, 0.0, 0.0, 1.0, parse_float(node.get("x")), parse_float(node.get("y"))))
                    collect(ref, um, d + 1)
                return
            if kind == "g":
                for ch in node:
                    collect(ch, lm, d + 1)
                return
            raw_d = element_d(node)
            if raw_d:
                p = path_from_d(raw_d, lm)
                if len(list(p.segments)):
                    acc.addPath(p)

        for child in clip_elem:
            collect(child, cm, depth + 1)
        if not len(list(acc.segments)):
            return None
        acc.simplify(fix_winding=True)
        return acc

    def build_mask_region(mask_elem, m, parent_state, depth=0):
        if depth > 8:
            return None
        mm = mul(m, parse_transform(mask_elem.get("transform")))
        mask_state = _merge_state(mask_elem, {**parent_state, "fill": "#000000", "opacity": 1.0})
        region = pathops.Path()
        has_any = False

        def apply_node(node, nm, nstate, d):
            nonlocal region, has_any
            if d > 8:
                return
            kind = tag_of(node)
            lm = mul(nm, parse_transform(node.get("transform")))
            st = _merge_state(node, nstate)
            if kind == "use":
                ref = by_id.get(href_of(node).lstrip("#"))
                if ref is not None:
                    um = mul(lm, (1.0, 0.0, 0.0, 1.0, parse_float(node.get("x")), parse_float(node.get("y"))))
                    apply_node(ref, um, st, d + 1)
                return
            if kind == "g":
                for ch in node:
                    apply_node(ch, lm, st, d + 1)
                return
            raw_d = element_d(node)
            if not raw_d:
                return
            p = path_from_d(raw_d, lm)
            if not len(list(p.segments)):
                return
            if (st.get("fill-rule") or "nonzero").strip().lower() == "evenodd":
                p.fillType = pathops.FillType.EVEN_ODD
                p.simplify(fix_winding=True)
            fill_rgba = parse_color(st.get("fill", "#000000"), st.get("color", ink), st["opacity"], False)
            if not fill_rgba:
                return
            lum = (0.2126 * fill_rgba[0] + 0.7152 * fill_rgba[1] + 0.0722 * fill_rgba[2]) / 255.0 * (fill_rgba[3] / 255.0)
            if lum >= 0.5:
                region = pathops.op(region, p, pathops.PathOp.UNION, fix_winding=True) if has_any else p
                has_any = True
            elif has_any:
                region = pathops.op(region, p, pathops.PathOp.DIFFERENCE, fix_winding=True)

        for child in mask_elem:
            apply_node(child, mm, mask_state, depth + 1)
        if not has_any or not len(list(region.segments)):
            return None
        return region

    def emit_paint(name, path, paint, opacity, current_color, m, clip_region):
        if not paint or paint.strip().lower() == "none":
            return
        if not len(list(path.segments)):
            return
        if clip_region is not None:
            path = pathops.op(path, clip_region, pathops.PathOp.INTERSECTION, fix_winding=True)
            if not len(list(path.segments)):
                return
        ref = url_id(paint)
        if ref and ref in by_id:
            target = by_id[ref]
            t_kind = tag_of(target)
            if t_kind == "pattern":
                dot = next((c for c in target if tag_of(c) == "circle"), None)
                if dot is None:
                    print("left out, a pattern without a circle:", ref, file=sys.stderr)
                    return
                step_x = parse_float(target.get("width"), 0.0)
                step_y = parse_float(target.get("height"), step_x)
                if step_x <= 0 or step_y <= 0:
                    return
                x0, y0, x1, y1 = path.bounds
                det = m[0] * m[3] - m[1] * m[2]
                if abs(det) < 1e-12:
                    return
                inv = (m[3] / det, -m[1] / det, -m[2] / det, m[0] / det)
                corners = [
                    (inv[0] * (x - m[4]) + inv[2] * (y - m[5]), inv[1] * (x - m[4]) + inv[3] * (y - m[5]))
                    for x in (x0, x1)
                    for y in (y0, y1)
                ]
                r_dot = parse_float(dot.get("r"), 1.0) * matrix_scale(m)
                ox = parse_float(target.get("x"), 0.0) + parse_float(dot.get("cx"), 0.0)
                oy = parse_float(target.get("y"), 0.0) + parse_float(dot.get("cy"), 0.0)
                i_min = math.floor((min(p[0] for p in corners) - ox) / step_x)
                i_max = math.ceil((max(p[0] for p in corners) - ox) / step_x)
                j_min = math.floor((min(p[1] for p in corners) - oy) / step_y)
                j_max = math.ceil((max(p[1] for p in corners) - oy) / step_y)
                dots = pathops.Path()
                for i in range(i_min, i_max + 1):
                    for j in range(j_min, j_max + 1):
                        cx, cy = put(m, ox + i * step_x, oy + j * step_y)
                        rim = [path.contains((cx + r_dot * math.cos(a), cy + r_dot * math.sin(a))) for a in RIM]
                        if not any(rim) and not path.contains((cx, cy)):
                            continue
                        one = path_from_d(ellipse_d(cx, cy, r_dot, r_dot))
                        if not all(rim):
                            one = pathops.op(one, path, pathops.PathOp.INTERSECTION, fix_winding=True)
                        one.draw(dots.getPen())
                if len(list(dots.segments)):
                    dot_fill = parse_style(dot.get("style")).get("fill") or dot.get("fill") or "#000000"
                    emit_paint(f"{name} dots", dots, dot_fill, opacity, current_color, m, None)
                return
            if t_kind in ("linearGradient", "radialGradient"):
                attrs, stops = _resolve_gradient(target, by_id)
                g_units = attrs.get("gradientUnits", "objectBoundingBox")
                g_trans = parse_transform(attrs.get("gradientTransform"))
                stop_list = [_stop_color_and_offset(s, current_color, opacity, invert) for s in stops]
                d_str = path_to_d(path)
                if not d_str or not stop_list:
                    return
                if t_kind == "linearGradient":
                    if g_units == "userSpaceOnUse":
                        gm = mul(m, g_trans)
                        p1 = put(gm, parse_float(attrs.get("x1"), 0.0), parse_float(attrs.get("y1"), 0.0))
                        p2 = put(gm, parse_float(attrs.get("x2"), 1.0), parse_float(attrs.get("y2"), 0.0))
                    else:
                        x0, y0, x1, y1 = path.bounds
                        bw, bh = x1 - x0, y1 - y0
                        bm = mul((bw, 0.0, 0.0, bh, x0, y0), g_trans)
                        p1 = put(bm, parse_fraction(attrs.get("x1"), 0.0), parse_fraction(attrs.get("y1"), 0.0))
                        p2 = put(bm, parse_fraction(attrs.get("x2"), 1.0), parse_fraction(attrs.get("y2"), 0.0))
                    out.append({"name": name, "d": d_str, "from": list(p1), "to": list(p2), "stops": stop_list})
                else:
                    if g_units == "userSpaceOnUse":
                        gm = mul(m, g_trans)
                        cx = parse_float(attrs.get("cx"), 0.0)
                        cy = parse_float(attrs.get("cy"), 0.0)
                        r = parse_float(attrs.get("r"), 0.0)
                        p1 = put(gm, cx, cy)
                        p2 = put(gm, cx + r, cy)
                        p3 = put(gm, cx, cy + r)
                    else:
                        x0, y0, x1, y1 = path.bounds
                        bw, bh = x1 - x0, y1 - y0
                        bm = mul((bw, 0.0, 0.0, bh, x0, y0), g_trans)
                        cx = parse_fraction(attrs.get("cx"), 0.5)
                        cy = parse_fraction(attrs.get("cy"), 0.5)
                        r = parse_fraction(attrs.get("r"), 0.5)
                        p1 = put(bm, cx, cy)
                        p2 = put(bm, cx + r, cy)
                        p3 = put(bm, cx, cy + r)
                    out.append(
                        {
                            "name": name,
                            "d": d_str,
                            "radial": True,
                            "from": list(p1),
                            "to": list(p2),
                            "toY": list(p3),
                            "stops": stop_list,
                        }
                    )
                return
        rgba = parse_color(paint, current_color, opacity, invert)
        if not rgba or rgba[3] == 0:
            return
        d_str = path_to_d(path)
        if d_str:
            out.append({"name": name, "d": d_str, "fill": rgba})

    def emit_shape(name, local_path, m, state, clip_region, force_simplify=False, skip_fill=False):
        if not len(list(local_path.segments)):
            return
        fill_paint = state.get("fill", "#000000")
        stroke_paint = state.get("stroke", "none")
        stroke_w = parse_float(state.get("stroke-width"), 1.0)
        has_fill = not skip_fill and bool(fill_paint and fill_paint.strip().lower() != "none")
        has_stroke = bool(stroke_paint and stroke_paint.strip().lower() != "none" and stroke_w > 0)
        if not has_fill and not has_stroke:
            return
        fill_op = state["opacity"] * parse_float(state.get("fill-opacity"), 1.0)
        stroke_op = state["opacity"] * parse_float(state.get("stroke-opacity"), 1.0)
        cur_color = state.get("color", ink)
        paint_order = (state.get("paint-order") or "fill stroke").strip().lower()
        stroke_first = paint_order.startswith("stroke")

        def do_fill():
            if not has_fill:
                return
            fp = local_path.transform(*m)
            if (state.get("fill-rule") or "nonzero").strip().lower() == "evenodd":
                fp.fillType = pathops.FillType.EVEN_ODD
                fp.simplify(fix_winding=True)
            elif force_simplify:
                fp.simplify(fix_winding=True)
            emit_paint(name, fp, fill_paint, fill_op, cur_color, m, clip_region)

        def do_stroke():
            if not has_stroke:
                return
            sp = local_path
            da = (state.get("stroke-dasharray") or "").strip().lower()
            if da and da != "none":
                sp = dash_path(sp, da, parse_float(state.get("stroke-dashoffset"), 0.0))
            sp = sp.transform(*m)
            cap = LINE_CAPS.get((state.get("stroke-linecap") or "butt").strip().lower(), pathops.LineCap.BUTT_CAP)
            join = LINE_JOINS.get((state.get("stroke-linejoin") or "miter").strip().lower(), pathops.LineJoin.MITER_JOIN)
            miter = parse_float(state.get("stroke-miterlimit"), 4.0)
            scaled_w = stroke_w * matrix_scale(m)
            if scaled_w <= 0 or not len(list(sp.segments)):
                return
            sp.stroke(scaled_w, cap, join, miter)
            sp.convertConicsToQuads()
            sp.simplify(fix_winding=True)
            emit_paint(f"{name} stroke", sp, stroke_paint, stroke_op, cur_color, m, clip_region)

        if stroke_first:
            do_stroke()
            do_fill()
        else:
            do_fill()
            do_stroke()

    def walk(elem, m, state, clip_region, depth=0):
        if depth > 24:
            return
        kind = tag_of(elem)
        if kind in ("defs", "clipPath", "mask", "linearGradient", "radialGradient", "pattern", "style", "title", "desc", "metadata"):
            return
        style = parse_style(elem.get("style"))
        if style.get("display") == "none" or elem.get("display") == "none" or style.get("visibility") == "hidden":
            return
        lm = mul(m, parse_transform(elem.get("transform")))
        if kind == "svg" and depth > 0:
            nx = parse_float(elem.get("x"), 0.0)
            ny = parse_float(elem.get("y"), 0.0)
            nw = parse_float(elem.get("width"), 0.0)
            nh = parse_float(elem.get("height"), 0.0)
            if elem.get("viewBox") and nw > 0 and nh > 0:
                lm = mul(lm, _placement_matrix(elem, (nx, ny, nw, nh), "contain"))
            elif nx or ny:
                lm = mul(lm, (1.0, 0.0, 0.0, 1.0, nx, ny))
        base_st = state
        cls_attr = elem.get("class")
        if cls_attr and css_rules:
            merged_cls = dict(state)
            for cls_name in cls_attr.split():
                for k, v in css_rules.get(cls_name, {}).items():
                    if k == "opacity":
                        merged_cls["opacity"] = merged_cls["opacity"] * parse_float(v, 1.0)
                    else:
                        merged_cls[k] = v
            base_st = merged_cls
        st = _merge_state(elem, base_st)
        active_clip = clip_region
        clip_ref = url_id(style.get("clip-path") or elem.get("clip-path"))
        if clip_ref and clip_ref in by_id:
            local_clip = build_clip_region(by_id[clip_ref], lm)
            if local_clip is not None:
                active_clip = (
                    pathops.op(active_clip, local_clip, pathops.PathOp.INTERSECTION, fix_winding=True)
                    if active_clip is not None
                    else local_clip
                )
        mask_ref = url_id(style.get("mask") or elem.get("mask"))
        if mask_ref and mask_ref in by_id:
            local_mask = build_mask_region(by_id[mask_ref], lm, st)
            if local_mask is None:
                return
            active_clip = (
                pathops.op(active_clip, local_mask, pathops.PathOp.INTERSECTION, fix_winding=True)
                if active_clip is not None
                else local_mask
            )
        if kind == "use":
            ref = by_id.get(href_of(elem).lstrip("#"))
            if ref is not None:
                um = mul(lm, (1.0, 0.0, 0.0, 1.0, parse_float(elem.get("x")), parse_float(elem.get("y"))))
                walk(ref, um, st, active_clip, depth + 1)
            return
        if kind == "text":
            said = _live_text(elem, st, by_id, lm, ink) if live and active_clip is None and not invert else None
            if said:
                out.append({"name": "".join(r["string"] for r in said["runs"]).strip()[:60], "text": said})
                return
            if live:
                print("kept as curves:", "".join(elem.itertext()).strip(), file=sys.stderr)
            label = "".join(elem.itertext()).strip()[:40] or "Text"
            for p, rstate in _paint_passes(_build_text_paths(elem, st, by_id)):
                emit_shape(label, p, lm, rstate, active_clip)
            return
        raw_d = element_d(elem)
        if raw_d:
            local_p = path_from_d(raw_d, IDENTITY)
            name = elem.get("id") or kind.title()
            emit_shape(name, local_p, lm, st, active_clip, force_simplify=simplify, skip_fill=(kind == "line"))
        if kind in ("svg", "g", "a", "symbol"):
            for child in elem:
                walk(child, lm, st, active_clip, depth + 1)

    start_m = matrix if matrix is not None else (_placement_matrix(root, at, fit) if at is not None else IDENTITY)
    init_state = {
        "fill": "#000000",
        "fill-opacity": "1",
        "fill-rule": "nonzero",
        "stroke": "none",
        "stroke-opacity": "1",
        "stroke-width": "1",
        "stroke-linecap": "butt",
        "stroke-linejoin": "miter",
        "stroke-miterlimit": "4",
        "stroke-dasharray": "none",
        "stroke-dashoffset": "0",
        "paint-order": "fill stroke",
        "font-family": "Manguito",
        "font-weight": "400",
        "font-size": "16",
        "text-anchor": "start",
        "letter-spacing": "0",
        "color": ink,
        "opacity": 1.0,
    }
    walk(root, start_m, init_state, None)
    return out


def outline_svg_text(svg_text, default_family="Manguito", default_weight=900):
    root = ET.fromstring(svg_text) if isinstance(svg_text, str) else svg_text
    by_id = {e.get("id"): e for e in root.iter() if e.get("id")}
    ns_prefix = f"{{{SVG_NS}}}" if root.tag.startswith(f"{{{SVG_NS}}}") else ""
    base_state = {
        "fill": "#000000",
        "fill-opacity": "1",
        "stroke": "none",
        "stroke-opacity": "1",
        "stroke-width": "1",
        "stroke-linecap": "butt",
        "stroke-linejoin": "miter",
        "paint-order": "fill stroke",
        "font-family": default_family,
        "font-weight": str(default_weight),
        "font-size": "16",
        "text-anchor": "start",
        "letter-spacing": "0",
        "opacity": 1.0,
    }

    def copy_visual_attrs(src_elem, dst_elem, skip=()):
        for attr in (
            "fill",
            "fill-opacity",
            "stroke",
            "stroke-opacity",
            "stroke-width",
            "stroke-linecap",
            "stroke-linejoin",
            "paint-order",
            "opacity",
            "transform",
            "clip-path",
            "mask",
            "style",
        ):
            if attr in skip:
                continue
            val = src_elem.get(attr)
            if val is not None:
                dst_elem.set(attr, val)

    def replace_in(parent, state):
        for child in list(parent):
            kind = tag_of(child)
            st = _merge_state(child, state)
            if kind == "text":
                runs = _build_text_paths(child, st, by_id)
                non_empty = [(path_to_d(p), rstate) for p, rstate in _paint_passes(runs)]
                if not non_empty:
                    parent.remove(child)
                    continue
                pos = list(parent).index(child)
                if len(non_empty) == 1:
                    path_el = ET.Element(f"{ns_prefix}path")
                    path_el.set("d", non_empty[0][0])
                    copy_visual_attrs(child, path_el)
                    if child.get("fill") is None and non_empty[0][1].get("fill"):
                        path_el.set("fill", non_empty[0][1]["fill"])
                    parent[pos] = path_el
                else:
                    g_el = ET.Element(f"{ns_prefix}g")
                    copy_visual_attrs(child, g_el, skip=("fill",))
                    for d_str, rstate in non_empty:
                        p_el = ET.SubElement(g_el, f"{ns_prefix}path")
                        p_el.set("d", d_str)
                        if rstate.get("fill"):
                            p_el.set("fill", rstate["fill"])
                        if rstate.get("stroke") == "none" and (st.get("stroke") or "none") != "none":
                            p_el.set("stroke", "none")
                    parent[pos] = g_el
            elif kind not in ("defs", "clipPath", "mask"):
                replace_in(child, st)

    replace_in(root, _merge_state(root, base_state))
    return ET.tostring(root, encoding="unicode")
