"""Reads boards from stdin with text and boxes, and writes them back as text and curves, the way ../../../tools/affinity/draw.mjs takes them. Needs the packages of ../../../brand/font/requirements.txt."""
import json
import re
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit

BRAND = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(BRAND / "tools/affinity"))
from svg_curves import ellipse_d, svg_to_curves, live_line
K = 0.5522847


def box(x, y, w, h, r):
    if r < 0.1:
        return f"M{x} {y}L{x + w} {y}L{x + w} {y + h}L{x} {y + h}Z"
    c = r * (1 - K)
    return f"M{x + r} {y}L{x + w - r} {y}C{x + w - c} {y} {x + w} {y + c} {x + w} {y + r}L{x + w} {y + h - r}C{x + w} {y + h - c} {x + w - c} {y + h} {x + w - r} {y + h}L{x + r} {y + h}C{x + c} {y + h} {x} {y + h - c} {x} {y + h - r}L{x} {y + r}C{x} {y + c} {x + c} {y} {x + r} {y}Z"


def color(c, alpha=1):
    v = [*bytes.fromhex(c.strip()[1:])] if c.strip().startswith("#") else [float(n) for n in re.findall(r"[\d.]+", c)]
    return [*map(int, v[:3]), round(255 * alpha * (v[3] if len(v) > 3 else 1))]


def shade_curves(i):
    cx, cy = i["x"] + i["w"] / 2, i["y"] + i["h"] / 2
    pad = i.get("blur", 0) * 1.5
    rx, ry = i["w"] / 2 + pad, i["h"] / 2 + pad
    d = ellipse_d(cx, cy, rx, ry)
    if not d:
        return []
    r, g, b, a = color(i["color"])
    return [{
        "name": i["name"],
        "d": d,
        "radial": True,
        "from": [cx, cy],
        "to": [cx + rx, cy],
        "toY": [cx, cy + ry],
        "stops": [
            [0, [r, g, b, a]],
            [0.45, [r, g, b, round(a * 0.65)]],
            [0.75, [r, g, b, round(a * 0.2)]],
            [1, [r, g, b, 0]],
        ],
    }]


def svg_item_curves(i, clip_counter):
    parsed = urlsplit(i["src"])
    pathname = unquote(parsed.path)
    ink = "#000000"
    if pathname.startswith("/brand/icons/tinted/"):
        svg_path = BRAND / pathname.replace("/brand/icons/tinted/", "brand/icons/svg/", 1)
        if parsed.query:
            ink = unquote(parsed.query)
    else:
        svg_path = BRAND / pathname.lstrip("/")
    shapes = svg_to_curves(
        svg_path.read_text("utf8"),
        (i["x"], i["y"], i["w"], i["h"]),
        ink=ink,
        fit=i.get("fit", "contain"),
        invert=i.get("invert", False),
    )
    if shapes is None:
        return [i["fallback"]] if i.get("fallback") else []
    if not shapes:
        return []
    item = {**shapes[0], "name": i["name"]} if len(shapes) == 1 else {"name": i["name"], "group": shapes}
    clip = i.get("clip")
    if clip:
        clip_counter[0] += 1
        clip_name = f"{i['name']} clip {clip_counter[0]}"
        item["inside"] = clip_name
        return [{"name": clip_name, "d": box(clip["x"], clip["y"], clip["w"], clip["h"], clip["round"])}, item]
    return [item]


def curves(i, clip_counter):
    if "pixels" in i:
        return [i]
    if i["kind"] == "shade":
        return shade_curves(i)
    if i["kind"] == "svg":
        return svg_item_curves(i, clip_counter)
    if i["kind"] == "box":
        return [{"name": i["name"], "d": box(i["x"], i["y"], i["w"], i["h"], i["round"]), "fill": color(i["fill"])}]
    said = live_line(i, color(i["color"], 1 if i["dots"] else i["alpha"]))
    if not said:
        return []
    made = [{"name": i["name"][:60], "text": said}]
    if i["dots"]:
        cell, (x, y), (w, h) = i["dots"]["cell"], i["dots"]["from"], i["dots"]["over"]
        r = cell / 2 * 0.58
        dots = "".join(box(round(x + (a + 0.5) * cell - r, 2), round(y + (b + 0.5) * cell - r, 2), round(2 * r, 2), round(2 * r, 2), round(r, 2)) for b in range(int(h / cell) + 1) for a in range(int(w / cell) + 1))
        made.append({"name": "Dots", "d": re.sub(r"(\d+\.\d{2})\d+", r"\1", dots), "fill": color(i["dots"]["fill"], i["dots"]["alpha"]), "inside": i["name"]})
    return made


def convert_board(b):
    clip_counter = [0]
    return {**b, "items": [c for i in b["items"] for c in curves(i, clip_counter)]}


if __name__ == "__main__":
    print(json.dumps([convert_board(b) for b in json.load(sys.stdin)]))
