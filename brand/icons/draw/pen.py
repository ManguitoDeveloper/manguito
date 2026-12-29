import math
import pathops
from fontTools.svgLib.path import parse_path
from fontTools.pens.transformPen import TransformPen

K = 100
GAP = 1.6


def shape(d, matrix=(1, 0, 0, 1, 0, 0)):
    out = pathops.Path()
    parse_path(d, TransformPen(out.getPen(glyphSet=None), tuple(v * K for v in matrix)))
    return out


def join(*parts):
    out = pathops.Path()
    for p in parts:
        out = pathops.op(out, p, pathops.PathOp.UNION)
    return out


def cut(a, *parts):
    for p in parts:
        a = pathops.op(a, p, pathops.PathOp.DIFFERENCE)
    return a


def both(a, b):
    return pathops.op(a, b, pathops.PathOp.INTERSECTION)


def line(d, w):
    out = shape(d)
    out.stroke(w * K, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4)
    out.convertConicsToQuads(0.1)
    out.simplify(fix_winding=True)
    return out


def edge(p, w):
    out = pathops.Path(p)
    out.stroke(w * K, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4)
    out.convertConicsToQuads(0.1)
    out.simplify(fix_winding=True)
    return out


def grow(p, by=GAP):
    return join(p, edge(p, 2 * by))


def shrink(p, by):
    return cut(p, edge(p, 2 * by))


def soft(p, r):
    return grow(shrink(p, r), r)


def smooth(p, r):
    return shrink(grow(p, r), r)


def over(top, *under, gap=GAP):
    return join(cut(join(*under), grow(top, gap)), top)


def dot(x, y, r, ry=None):
    ry = ry or r
    c = 0.5523
    return shape(
        f"M{x - r} {y}C{x - r} {y - c * ry} {x - c * r} {y - ry} {x} {y - ry}C{x + c * r} {y - ry} {x + r} {y - c * ry} {x + r} {y}"
        f"C{x + r} {y + c * ry} {x + c * r} {y + ry} {x} {y + ry}C{x - c * r} {y + ry} {x - r} {y + c * ry} {x - r} {y}Z"
    )


def box(x, y, w, h, r):
    a, b, c, d = r if isinstance(r, tuple) else (r,) * 4
    k = 0.4477
    X, Y = x + w, y + h
    return shape(
        f"M{x + a} {y}L{X - b} {y}C{X - k * b} {y} {X} {y + k * b} {X} {y + b}L{X} {Y - c}C{X} {Y - k * c} {X - k * c} {Y} {X - c} {Y}"
        f"L{x + d} {Y}C{x + k * d} {Y} {x} {Y - k * d} {x} {Y - d}L{x} {y + a}C{x} {y + k * a} {x + k * a} {y} {x + a} {y}Z"
    )


def arc(x, y, half, deep):
    """A piece of a true circle, lowest at (x, y): the one smile of the pack. A negative depth bends it the other way."""
    way = math.copysign(1, deep)
    deep = abs(deep)
    r = (half * half + deep * deep) / (2 * deep)
    a = math.acos((r - deep) / r)
    k = 4 / 3 * math.tan(a / 4) * r
    side, down = half - k * math.cos(a), way * (k * math.sin(a) - deep)
    return f"M{x - half} {y - way * deep}C{x - side} {y + down} {x - k} {y} {x} {y}C{x + k} {y} {x + side} {y + down} {x + half} {y - way * deep}"


def turn(p, deg, x=12, y=12):
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    X, Y = x * K, y * K
    return p.transform(c, s, -s, c, X - c * X + s * Y, Y - s * X - c * Y)


def drop(x, y, r, *bumps, tall=1):
    """An uneven circle: each bump is how far its side reaches, going round from the right."""
    n = len(bumps)
    p = [(x + r * b * math.cos(2 * math.pi * i / n), y + tall * r * b * math.sin(2 * math.pi * i / n)) for i, b in enumerate(bumps)]
    d = f"M{p[0][0]} {p[0][1]}"
    for i in range(n):
        a, b, c, e = p[i - 1], p[i], p[(i + 1) % n], p[(i + 2) % n]
        t = 0.2
        d += f"C{b[0] + (c[0] - a[0]) * t} {b[1] + (c[1] - a[1]) * t} {c[0] - (e[0] - b[0]) * t} {c[1] - (e[1] - b[1]) * t} {c[0]} {c[1]}"
    return shape(d + "Z")
