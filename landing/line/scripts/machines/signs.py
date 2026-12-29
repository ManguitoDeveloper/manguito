"""The signs that are cut into fronts and boards: the same outlines as src/carve.js, 1 high around their middle."""
import math
from shapes import TAU, Vector, arc

P = math.pi


def stroke(points, r):
    """The outline of a round brush of half width r that follows these points."""
    p, n = [Vector(q) for q in points], len(points)
    way = lambda i: (p[i + 1] - p[i]).normalized()

    def side(k):
        out = []
        for i in range(1, n - 1):
            a, b = way(i - 1), way(i)
            m = Vector((-a.y - b.y, a.x + b.x)).normalized()
            q = p[i] + m * (k * r / max(.45, m.dot(Vector((-a.y, a.x)))))
            out.append(tuple(q))
        return out

    def cap(q, w, start):
        a = math.atan2(w.y, w.x) + start
        return arc(q.x, q.y, r, a, a - P, 6)
    return side(1) + cap(p[-1], way(n - 2), P / 2) + side(-1)[::-1] + cap(p[0], -way(0), P / 2)


def brace(k):
    return arc(k * .1, .34, .16, P / 2, P if k > 0 else 0, 6) + [(k * -.06, .16), (k * -.16, 0), (k * -.06, -.16)] + arc(k * .1, -.34, .16, P if k > 0 else 0, P * 1.5 if k > 0 else -P / 2, 6)


def moved(points, x, y=0):
    return [(a + x, b + y) for a, b in points]


LESS = [(.13, .27), (-.17, 0), (.13, -.27)]
MORE = [(-x, y) for x, y in LESS]
W = .068


def hash_():
    a, w, L = .15, .066, .42
    q = a - w
    x = [(-L, a + w), (-a - w, a + w), (-a - w, L), (-a + w, L), (-a + w, a + w), (a - w, a + w), (a - w, L), (a + w, L), (a + w, a + w), (L, a + w), (L, a - w), (a + w, a - w), (a + w, -a + w), (L, -a + w), (L, -a - w), (a + w, -a - w), (a + w, -L), (a - w, -L), (a - w, -a - w), (-a + w, -a - w), (-a + w, -L), (-a - w, -L), (-a - w, -a - w), (-L, -a - w), (-L, -a + w), (-a - w, -a + w), (-a - w, a - w), (-L, a - w)]
    return dict(cuts=[x], isles=[[(-q, -q), (q, -q), (q, q), (-q, q)]])


# cuts: what is cut out. isles: what stays standing inside a cut. over: what is cut into the first of those.
SIGNS = {
    "braces": dict(cuts=[stroke(moved(brace(1), -.27), W), stroke(moved(brace(-1), .27), W)]),
    "tag": dict(cuts=[stroke(moved(LESS, -.42), W), stroke([(-.09, -.36), (.09, .36)], W), stroke(moved(MORE, .42), W)]),
    "round": dict(cuts=[stroke(arc(.2, 0, .55, P * .72, P * 1.28, 14), W), stroke(arc(-.2, 0, .55, P * .28, -P * .28, 14), W)]),
    "hash": hash_(),
    "square": dict(cuts=[stroke([(k * .17, .42), (k * .33, .42), (k * .33, -.42), (k * .17, -.42)], W) for k in (-1, 1)]),
    "arrow": dict(cuts=[stroke([(-.5, .12), (-.02, .12)], W), stroke([(-.5, -.12), (-.02, -.12)], W), stroke(moved(MORE, .3), W)]),
    "search": dict(cuts=[arc(-.09, .09, .33, 0, TAU, 34)[:-1], stroke([(.24, -.24), (.43, -.43)], .075)], isles=[arc(-.09, .09, .21, 0, TAU, 28)[:-1]]),
    "lock": dict(cuts=[arc(-.26, -.36, .08, -P / 2, -P, 5) + arc(-.26, .02, .08, P, P / 2, 5) + [(-.24, .1)] + arc(0, .2, .24, P, 0, 18) + [(.24, .1)] + arc(.26, .02, .08, P / 2, 0, 5) + arc(.26, -.36, .08, 0, -P / 2, 5)],
                 isles=[[(-.13, .1), (.13, .1)] + arc(0, .2, .13, 0, P, 12), arc(0, -.12, .06, -.6, P + .6, 12) + [(-.04, -.27), (.04, -.27)]]),
    "tap": dict(cuts=[[(-.26, .44), (.34, -.08), (.09, -.1), (.22, -.38), (.06, -.45), (-.07, -.17), (-.25, -.33)]]),
    "tick": dict(cuts=[stroke([(-.36, .02), (-.1, -.27), (.38, .28)], .075)]),
    "clock": dict(cuts=[arc(0, 0, .43, 0, TAU, 36)[:-1]], isles=[arc(0, 0, .32, 0, TAU, 32)[:-1]], over=[stroke([(0, .2), (0, 0), (.14, -.08)], .045)]),
    "idea": dict(cuts=[arc(0, .12, .3, -P * .28, P * 1.28, 26) + [(-.13, -.18), (.13, -.18)], stroke([(-.1, -.29), (.1, -.29)], .04), stroke([(-.05, -.41), (.05, -.41)], .035)]),
    "back": dict(cuts=[[(.5, .09), (-.04, .09), (-.04, .3), (-.5, 0), (-.04, -.3), (-.04, -.09), (.5, -.09)]]),
}


def carved(s, line, z0, z1, signs, mat, paint, deep=.008, r=.003, at=(0, 0, 0), grain="x", seg=1):
    """A front with signs cut into it and paint at the bottom of the cut. signs: (name, x, y, how high)."""
    holes, isles = [], []
    for name, x, y, high in signs:
        one = SIGNS[name]
        put = lambda l: [(a * high + x, b * high + y) for a, b in l]
        holes += [put(l) for l in one["cuts"]]
        isles += [(put(l), [put(o) for o in one.get("over", [])] if i == 0 else []) for i, l in enumerate(one.get("isles", []))]
    s.sheet(line, z0, z1, mat, r, holes, at=at, deep=deep, floor=paint, grain=grain, seg=seg)
    for l, over in isles:
        s.sheet(l, z1 - deep, z1, mat, min(r, .0022), over, at=at, back=False, grain=grain)
