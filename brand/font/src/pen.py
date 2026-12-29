"""The brush behind the logo. It is round, so every stroke ends in a true circle, and it gets a little thinner when it travels sideways."""
import math

import numpy as np
import pathops
from fontTools.pens.transformPen import TransformPen


def _cubic(p, u):
    p, v = np.array(p, float), 1 - u
    at = v**3 * p[0] + 3 * v * v * u * p[1] + 3 * v * u * u * p[2] + u**3 * p[3]
    way = 3 * v * v * (p[1] - p[0]) + 6 * v * u * (p[2] - p[1]) + 3 * u * u * (p[3] - p[2])
    size = np.hypot(*way)
    return at, way / size if size > 1e-6 else _cubic(p, 0.001 if u < 0.5 else 0.999)[1]


def _strands(line):
    """A line cut at its corners; every strand is a list of cubics or straight pieces."""
    out, here, start, closed = [], None, None, False
    for op, *pts in line:
        if op == "M":
            out.append([])
            here = start = pts[0]
            continue
        if op == "Z":
            closed = True
            if math.dist(here, start) > 0.01:
                pts = [start]
            else:
                continue
        piece = [here, *pts]
        if math.dist(here, pts[-1]) < 0.01:
            continue
        if len(piece) == 2:
            a, b = np.array(piece, float)
            piece = [a, a + (b - a) / 3, a + (b - a) * 2 / 3, b]
            piece.append("straight")
        if out[-1] and np.dot(_cubic(out[-1][-1][:4], 1)[1], _cubic(piece[:4], 0)[1]) < math.cos(math.radians(9)):
            out.append([])
        out[-1].append(piece)
        here = pts[-1]
    whole = closed and len(out) == 1 and np.dot(_cubic(out[0][-1][:4], 1)[1], _cubic(out[0][0][:4], 0)[1]) > math.cos(math.radians(9))
    return out, whole


def _side(piece, wide, flat, sign):
    """One edge of the stroke along a piece, as cubics."""
    def reach(way):
        return math.hypot(wide / 2 * way[1], flat / 2 * way[0])

    def edge(u):
        at, way = _cubic(piece[:4], u)
        a, b = max(0, u - 1e-3), min(1, u + 1e-3)
        (pa, wa), (pb, wb) = _cubic(piece[:4], a), _cubic(piece[:4], b)
        grow = max(-0.95, min(0.95, (reach(wb) - reach(wa)) / max(np.hypot(*(pb - pa)), 1e-9)))
        r = reach(way)
        normal = np.array([-way[1], way[0]]) * sign
        return at + r * (-grow * way + math.sqrt(1 - grow * grow) * normal)

    if len(piece) == 5:
        return [(edge(0), None, None, edge(1))]
    n = 14
    out = []
    for i in range(n):
        a, b = i / n, (i + 1) / n
        d = 1e-3
        ta = (edge(min(1, a + d)) - edge(max(0, a - d))) / (min(1, a + d) - max(0, a - d))
        tb = (edge(min(1, b + d)) - edge(max(0, b - d))) / (min(1, b + d) - max(0, b - d))
        pa, pb = edge(a), edge(b)
        out.append((pa, pa + ta / n / 3, pb - tb / n / 3, pb))
    return out


def brush(line, wide, flat=None):
    flat = flat or wide
    whole = pathops.Path()
    strands, ring = _strands(line)
    for strand in strands:
        if not strand:
            continue
        left = [c for piece in strand for c in _side(piece, wide, flat, 1)]
        right = [c for piece in strand for c in _side(piece, wide, flat, -1)]
        back = [(d, c, b, a) for a, b, c, d in reversed(right)]
        body = pathops.Path()
        if ring:
            for loop in (left, back):
                _walk(body, loop)
            part = pathops.simplify(body, clockwise=False)
        else:
            _walk(body, left, back)
            part = pathops.simplify(body, clockwise=False)
            for piece, u in ((strand[0], 0), (strand[-1], 1)):
                at, way = _cubic(piece[:4], u)
                cap = pathops.Path()
                _draw(cap, dot(*at, math.hypot(wide / 2 * way[1], flat / 2 * way[0])))
                part = pathops.op(part, cap, pathops.PathOp.UNION)
        whole = pathops.op(whole, part, pathops.PathOp.UNION)
    return whole


def _walk(path, *loops):
    path.moveTo(*map(float, loops[0][0][0]))
    for i, loop in enumerate(loops):
        if i:
            path.lineTo(*map(float, loop[0][0]))
        for _, b, c, d in loop:
            path.lineTo(*map(float, d)) if b is None else path.cubicTo(*map(float, (*b, *c, *d)))
    path.close()


def _draw(path, line):
    for op, *pts in line:
        {"M": path.moveTo, "L": path.lineTo, "C": path.cubicTo, "Z": path.close}[op](*[float(v) for p in pts for v in p])


class Ink:
    """Collects strokes and shapes, then melts them into one outline."""

    def __init__(self):
        self.parts, self.cuts = [], []

    def stroke(self, line, wide, flat=None):
        self.parts.append(brush(line, wide, flat))
        return self

    def shape(self, line, cut=False):
        path = pathops.Path()
        _draw(path, line)
        (self.cuts if cut else self.parts).append(path)
        return self

    def add(self, path, dx=0, dy=0, sx=1, sy=1):
        self.parts.append(path.transform(sx, 0, 0, sy, dx, dy))
        return self

    def outline(self):
        whole = pathops.Path()
        for part in self.parts:
            whole = joined(whole, part)
        for cut in self.cuts:
            whole = pathops.op(whole, cut, pathops.PathOp.DIFFERENCE)
        return whole


def joined(whole, part):
    """Union that checks itself: pathops can silently lose a shape when two edges touch exactly, so nudge and retry."""
    for step in range(8):
        nudge = 0.07 * step
        moved = pathops.Path()
        part.draw(TransformPen(moved.getPen(), (1, 0, 0, 1, nudge, -nudge * 0.6)))
        clean = pathops.simplify(moved, clockwise=False)
        out = pathops.op(whole, clean, pathops.PathOp.UNION)
        a, b, c = abs(whole.area), abs(clean.area), abs(out.area)
        boxes = [q.bounds for q in (whole, moved) if len(list(q.segments))]
        kept = all(out.bounds[k] <= x[k] + 1 and out.bounds[k + 2] >= x[k + 2] - 1 for x in boxes for k in (0, 1))
        if kept and max(a, b) - 1 <= c <= a + b + 1:
            return out
    raise ValueError("two strokes could not be merged")


def line(*pts):
    return [("M", pts[0])] + [("L", p) for p in pts[1:]]


FULL = 0.5523


def soft(*pts, r):
    """Straight lines whose corners are rounded with radius r (one number, or one per corner)."""
    out = [("M", pts[0])]
    for n, (a, b, c) in enumerate(zip(pts, pts[1:], pts[2:])):
        turn = r[n] if isinstance(r, (list, tuple)) else r
        a, b, c = (np.array(q, float) for q in (a, b, c))
        u, v = (a - b) / np.hypot(*(a - b)), (c - b) / np.hypot(*(c - b))
        half = math.acos(max(-1, min(1, float(u @ v)))) / 2
        cut = min(turn / math.tan(half), 0.48 * np.hypot(*(a - b)), 0.48 * np.hypot(*(c - b)))
        if cut < 1:
            out.append(("L", tuple(b)))
            continue
        real = cut * math.tan(half)
        k = 4 / 3 * math.tan((math.pi / 2 - half) / 2) * real
        s, e = b + u * cut, b + v * cut
        out += [("L", tuple(s)), ("C", tuple(s - u * k), tuple(e - v * k), tuple(e))]
    return out + [("L", pts[-1])]


def _split(p, u):
    a, b, c, d = map(np.array, p)
    ab, bc, cd = a + (b - a) * u, b + (c - b) * u, c + (d - c) * u
    e, f = ab + (bc - ab) * u, bc + (cd - bc) * u
    g = e + (f - e) * u
    return (a, ab, e, g), (g, f, cd, d)


def arc(cx, cy, rx, ry, a0, a1, start=True, full=FULL):
    """Part of a circle or an oval; degrees, counter-clockwise when a1 is larger."""
    if a1 < a0:
        pts = arc(cx, cy, rx, ry, a1, a0, True, full)
        whole = [pts[0][1]] + [p for _, *ps in pts[1:] for p in ps]
        back = whole[::-1]
        out = [("M", back[0])] + [("C", *back[i:i + 3]) for i in range(1, len(back), 3)]
        return out if start else out[1:]
    out = []
    first = math.floor(a0 / 90 + 1e-9)
    for q in range(first, math.ceil(a1 / 90 - 1e-9)):
        c, s = round(math.cos(math.radians(q * 90))), round(math.sin(math.radians(q * 90)))
        piece = [(c * x - s * y, s * x + c * y) for x, y in ((1, 0), (1, full), (full, 1), (0, 1))]

        def at(angle, piece=piece, q=q):
            low, high = 0, 1
            for _ in range(40):
                u = (low + high) / 2
                x, y = _cubic(piece, u)[0]
                here = (math.degrees(math.atan2(y, x)) - q * 90 + 180) % 360 - 180
                low, high = (u, high) if here < angle - q * 90 else (low, u)
            return (low + high) / 2
        u0 = at(a0) if a0 > q * 90 + 1e-6 else 0
        u1 = at(a1) if a1 < q * 90 + 90 - 1e-6 else 1
        if u1 < 1:
            piece = _split(piece, u1)[0]
        if u0 > 0:
            piece = _split(piece, u0 / u1)[1]
        pts = [(float(cx + rx * x), float(cy + ry * y)) for x, y in piece]
        if not out:
            out.append(("M", pts[0]))
        out.append(("C", *pts[1:]))
    return out if start else out[1:]


def ring(xl, xr, yb, yt):
    return arc((xl + xr) / 2, (yb + yt) / 2, (xr - xl) / 2, (yt - yb) / 2, 0, 360) + [("Z",)]


def dot(x, y, r):
    return arc(x, y, r, r, 0, 360, True, 0.5523) + [("Z",)]
