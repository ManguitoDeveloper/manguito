"""Redraws an outline with as few points as it needs: corners stay, curves get their points at the top, bottom and sides."""
import math

import numpy as np
import pathops


def _runs(contour):
    """The contour as straight lines and sampled curves, cut at corners."""
    pts, last, start = [], None, None
    for verb, args in contour:
        if verb == pathops.PathVerb.MOVE:
            last = start = args[0]
        elif verb == pathops.PathVerb.CLOSE:
            break
        else:
            pts.append(("line", last, args[-1]) if verb == pathops.PathVerb.LINE else ("curve", [last, *args]))
            last = args[-1]
    if last != start:
        pts.append(("line", last, start))
    return pts


def _at(p, t):
    p = [np.array(q, float) for q in p]
    while len(p) > 1:
        p = [a + (b - a) * t for a, b in zip(p, p[1:])]
    return p[0]


def _unit(v):
    n = np.hypot(*v)
    return v / n if n > 1e-9 else np.zeros(2)


def _bez(c, t):
    u = 1 - t
    return (u**3)[:, None] * c[0] + (3 * u * u * t)[:, None] * c[1] + (3 * u * t * t)[:, None] * c[2] + (t**3)[:, None] * c[3]


def _fit(p, ta, tb, tol, out, depth=0):
    keep = np.r_[True, np.hypot(*np.diff(p, axis=0).T) > 1e-6]
    p = p[keep]
    if len(p) < 2:
        return
    chord = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))])
    if chord[-1] < 1e-6:
        return
    t = chord / chord[-1]
    for _ in range(14):
        b1, b2 = 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t
        base = _bez(np.array([p[0], p[0], p[-1], p[-1]]), t)
        a1, a2, d = b1[:, None] * ta, b2[:, None] * tb, p - base
        m = np.array([[np.sum(a1 * a1), np.sum(a1 * a2)], [np.sum(a1 * a2), np.sum(a2 * a2)]])
        r = np.array([np.sum(a1 * d), np.sum(a2 * d)])
        k = np.linalg.solve(m, r) if abs(np.linalg.det(m)) > 1e-9 else np.array([chord[-1] / 3] * 2)
        if not np.isfinite(k).all() or min(k) < chord[-1] * 0.02 or max(k) > chord[-1] * 3:
            k = np.array([chord[-1] / 3] * 2)
        c = np.array([p[0], p[0] + ta * k[0], p[-1] + tb * k[1], p[-1]])
        q = _bez(c, t)
        d1 = 3 * ((1 - t) ** 2)[:, None] * (c[1] - c[0]) + 6 * ((1 - t) * t)[:, None] * (c[2] - c[1]) + 3 * (t * t)[:, None] * (c[3] - c[2])
        step = np.sum((q - p) * d1, axis=1) / np.maximum(np.sum(d1 * d1, axis=1), 1e-9)
        t = np.clip(t - step, 0, 1)
        t[0], t[-1] = 0, 1
        t = np.maximum.accumulate(t)
    miss = np.hypot(*(_bez(c, t) - p).T)
    if miss.max() <= tol or depth > 5 or len(p) < 9:
        out.append(c)
        return
    i = len(p) // 2
    mid = _unit(p[i + 1] - p[i - 1])
    _fit(p[: i + 1], ta, -mid, tol, out, depth + 1)
    _fit(p[i:], mid, tb, tol, out, depth + 1)


def tidy(path, tol=0.55):
    out = pathops.Path()
    for contour in path.contours:
        runs = [r for r in _runs(contour) if r[0] == "curve" or math.dist(r[1], r[2]) > 0.05]
        if not runs or abs(contour.area) < 12:
            continue
        # everything as points with a direction, straight parts longer than 6 units stay straight
        pieces = []
        for r in runs:
            if r[0] == "line":
                a, b = np.array(r[1], float), np.array(r[2], float)
                pieces.append(["line" if math.dist(a, b) > 6 else "bit", np.array([a, (a + b) / 2, b]), _unit(b - a), _unit(b - a)])
            else:
                c = r[1]
                size = sum(math.dist(x, y) for x, y in zip(c, c[1:]))
                p = np.array([_at(c, u) for u in np.linspace(0, 1, max(4, min(40, int(size / 4) + 3)))])
                e = [q for q in c]
                ta = next((_unit(np.subtract(q, e[0])) for q in e[1:] if math.dist(q, e[0]) > 1e-3), _unit(p[1] - p[0]))
                tb = next((_unit(np.subtract(e[-1], q)) for q in reversed(e[:-1]) if math.dist(q, e[-1]) > 1e-3), _unit(p[-1] - p[-2]))
                pieces.append(["bit", p, ta, tb])
        sharp = lambda a, b: float(np.dot(a[3], b[2])) < math.cos(math.radians(13))
        first = next((i for i in range(len(pieces)) if pieces[i][0] == "line" or sharp(pieces[i - 1], pieces[i])), 0)
        pieces = pieces[first:] + pieces[:first]
        chains = []
        for i, pc in enumerate(pieces):
            if pc[0] == "bit" and chains and chains[-1][0] == "bit" and not sharp(pieces[i - 1], pc):
                chains[-1][1] = np.vstack([chains[-1][1], pc[1][1:]])
                chains[-1][3] = pc[3]
            else:
                chains.append([pc[0], pc[1], pc[2], pc[3]])
        curves = []
        for kind, p, ta, tb in chains:
            if kind == "line":
                curves.append(p[[0, -1]])
                continue
            cuts = [0]
            d = np.diff(p, axis=0)
            for i in range(1, len(d)):
                for axis in (0, 1):
                    if d[i - 1][axis] * d[i][axis] < 0 and i - cuts[-1] > 2 and len(p) - 1 - i > 2:
                        cuts.append(i)
                        break
            cuts.append(len(p) - 1)
            for a, b in zip(cuts, cuts[1:]):
                def way(i, end):
                    if i == 0:
                        return ta
                    if i == len(p) - 1:
                        return -tb if end else tb
                    v = p[i + 1] - p[i - 1]
                    v = np.array([np.sign(v[0]), 0.0]) if abs(v[0]) > abs(v[1]) else np.array([0.0, np.sign(v[1])])
                    return -v if end else v
                _fit(p[a:b + 1], way(a, False), way(b, True), tol, curves)
        if len(chains) == 1 and chains[0][0] == "bit" and first == 0:
            curves = _round(chains[0][1], tol) or curves
        o = lambda q: (round(float(q[0]), 1), round(float(q[1]), 1))
        out.moveTo(*o(curves[0][0]))
        for i, c in enumerate(curves):
            if len(c) == 2:
                if i < len(curves) - 1:
                    out.lineTo(*o(c[1]))
            else:
                out.cubicTo(*o(c[1]), *o(c[2]), *o(c[3]))
        out.close()
    return out


def _round(p, tol):
    """A closed smooth curve starts at its rightmost point, so it gets four clean points."""
    p = p[:-1]
    i = int(np.argmax(p[:, 0]))
    p = np.roll(p, -i, axis=0)
    p = np.vstack([p, p[0]])
    d = np.diff(p, axis=0)
    up = np.array([0.0, 1.0 if d[0][1] + d[-1][1] > 0 else -1.0])
    cuts = [0] + [j for j in range(2, len(d) - 2) if d[j - 1][0] * d[j][0] < 0 or d[j - 1][1] * d[j][1] < 0] + [len(p) - 1]
    out = []
    for a, b in zip(cuts, cuts[1:]):
        def way(j):
            if j in (0, len(p) - 1):
                return up
            v = p[j + 1] - p[j - 1]
            return np.array([np.sign(v[0]), 0.0]) if abs(v[0]) > abs(v[1]) else np.array([0.0, np.sign(v[1])])
        _fit(p[a:b + 1], way(a), -way(b), tol, out)
    return out
