"""Every letter as a line for the pen. s is the stem, h the thickness of a flat stroke, t goes from 0 (Light) to 1 (Black)."""
import math

from pen import Ink, arc, dot, line, ring, soft

CAP, X, ASC, DESC, FIG, OVER = 700, 440, 736, -186, 688, 7
# css weight, small letter stem, capital stem; Black is the weight of the logo
WEIGHTS = {"ExtraLight": (200, 24, 27), "Light": (300, 35, 39), "Regular": (400, 49, 56), "Medium": (500, 65, 75), "SemiBold": (600, 82, 96), "Bold": (700, 102, 121), "ExtraBold": (800, 124, 151), "Black": (900, 146, 186)}


def mix(a, b, t):
    return a + (b - a) * t


class Face:
    def __init__(self, weight, plain=False):
        self.css, self.s, self.S = WEIGHTS[weight] if isinstance(weight, str) else weight
        self.t = (self.s - 24) / 122
        self.h, self.H = self.s * mix(1, 0.80, self.t), self.S * mix(1, 0.90, self.t)
        self.glyphs = {}
        self.plain = plain
        for part in (self.lower, self.upper, self.figures, self.marks, self.signs) + (() if plain else (self.more,)):
            part()

    def w(self, light, black):
        return mix(light, black, self.t)

    def put(self, name, ink, left="|", right="|"):
        """left and right say how the side looks: | straight, ( round, / open."""
        self.glyphs[name] = (ink.outline(), left, right)

    @staticmethod
    def peak(half_wide, tall, r):
        """How much further a corner must go so that, once rounded, its tip still touches the line."""
        half = math.atan2(half_wide, tall)
        return r / math.sin(half) - r

    # ---------------------------------------------------------------- small letters
    def lower(self):
        """Circles, and stems that grow out of them: no spurs, no corners where two strokes meet."""
        s, h, w, put = self.s, self.h, self.w, self.put
        l, lo, hi = s / 2, h / 2 - OVER, X + OVER - h / 2
        foot, top, high, mid = l - OVER, X + OVER - l, ASC - l, X / 2
        roof = X - h / 2
        stem = lambda x, a=foot, b=top: line((x, a), (x, b))
        turned = lambda ln, W: [(op, *[(W - x, X - y) for x, y in p]) for op, *p in ln]
        curl = mix(82, 84, self.t)
        gentle = max(0, 78 - l)

        def out(x, a, r=curl):
            """A stem that ends in a small curl to the right, like the stalk of a mango."""
            return [("M", (x, a)), ("L", (x, lo + r))] + arc(x + r, lo + r, r, r, 180, 270 + mix(12, 4, self.t), False)

        def arch(x0, x1):
            """n, m, h, r and, turned over, u, y and w: half a circle on two legs."""
            rx = (x1 - x0) / 2
            y = hi - rx * mix(1, 0.98, self.t)
            return [("M", (x0, foot)), ("L", (x0, y))] + arc(x0 + rx, y, rx, hi - y, 180, 0, False) + [("L", (x1, foot))]

        def hook(x, W, a):
            """The tail g and y share: half a circle hanging under the letter."""
            deep, rx = DESC + h / 2, (W - s) / 2
            ry = mix(168, 128, self.t)
            return [("M", (x, a)), ("L", (x, deep + ry))] + arc(x - rx, deep + ry, rx, ry, 0, -mix(152, 146, self.t), False)

        W = w(454, 474)
        bowl = ring(l, W - l, lo, hi)
        put("o", Ink().stroke(bowl, s, h), "(", "(")
        put("a", Ink().stroke(bowl, s, h).stroke(out(W - l, mid), s, h), "(", "/")
        put("b", Ink().stroke(bowl, s, h).stroke(stem(l, mid, high), s), "|", "(")
        put("d", Ink().stroke(bowl, s, h).stroke(stem(W - l, mid, high), s), "(", "|")
        put("p", Ink().stroke(bowl, s, h).stroke(stem(l, DESC + l, mid), s), "|", "(")
        put("q", Ink().stroke(bowl, s, h).stroke(stem(W - l, DESC + l, mid), s), "(", "|")
        put("g", Ink().stroke(ring(l, W - l, lo + mix(0, 40, self.t), hi), s, h * mix(1, 0.94, self.t)).stroke(hook(W - l, W, mid), s, h), "(", "|")

        cut = mix(46, 50, self.t)
        rx, ry = W / 2 - l, (hi - lo) / 2
        put("c", Ink().stroke(arc(W / 2, mid, rx, ry, cut, 360 - cut), s, h), "(", "/")
        # e, as in the logo: a thin bar whose right end melts into the bowl
        W = w(454, 451)
        rx = W / 2 - l
        bar, yb = h * mix(1, 0.70, self.t), X * 0.50
        rise = math.degrees(math.asin(min(1, max(-1, (yb - bar / 2 + l - mid) / ry))))
        put("e", Ink().stroke(arc(W / 2, mid, rx, ry, rise, 360 - mix(44, 47, self.t)), s, h).stroke(line((l, yb), (W - l - (s - bar) / 2, yb)), bar), "(", "(")

        W = w(398, 448)
        put("n", Ink().stroke(arch(l, W - l), s, h), "|", "|")
        put("h", Ink().stroke(stem(l, foot, high), s).stroke(arch(l, W - l), s, h), "|", "|")
        put("u", Ink().stroke(turned(arch(l, W - l), W), s, h), "|", "|")
        rx = (W - s) / 2
        cup = lo + rx * mix(1, 0.98, self.t)
        put("y", Ink().stroke([("M", (l, top)), ("L", (l, cup))] + arc(l + rx, cup, rx, cup - lo, 180, 360, False), s, h).stroke(hook(W - l, W, top), s, h), "|", "|")
        m, W = s * mix(1, 0.92, self.t), w(626, 706)
        k = m / 2
        em = Ink().stroke(arch(k, W / 2), m, h).stroke(arch(W / 2, W - k), m, h)
        put("m", em, "|", "|")
        put("w", Ink().add(em.outline(), W, X, -1, -1), "|", "|")
        W = w(248, 330)
        rx = (w(398, 448) - s) / 2
        y = hi - rx * mix(1, 0.98, self.t)
        put("r", Ink().stroke([("M", (l, foot)), ("L", (l, y))] + arc(l + rx, y, rx, hi - y, 180, mix(62, 60, self.t), False), s, h), "|", "/")

        put("i", Ink().stroke(stem(l), s).shape(dot(max(l, self.dot), self.high, self.dot)) if self.dot <= l else Ink().stroke(stem(self.dot), s).shape(dot(self.dot, self.high, self.dot)))
        put("dotlessi", Ink().stroke(stem(l), s))
        r = mix(118, 108, self.t)
        jx = r * 1.02 + l * 0.9
        j = [("M", (jx, top)), ("L", (jx, DESC + h / 2 + r))] + arc(jx - r, DESC + h / 2 + r, r, r, 0, -mix(104, 96, self.t), False)
        put("j", Ink().stroke(j, s, h).shape(dot(jx, self.high, self.dot)), "/", "|")
        put("dotlessj", Ink().stroke(j, s, h), "/", "|")
        put("l", Ink().stroke(out(l, high), s, h), "|", "/")
        c = w(70, 96) + l * mix(1, 0.55, self.t)
        r = mix(106, 98, self.t)
        put("t", Ink().stroke(out(c, 610 - l, r), s, h).stroke(line((h / 2, roof), (c + r * mix(0.94, 0.96, self.t), roof)), h), "/", "/")
        r = mix(124, 108, self.t)
        put("f", Ink().stroke([("M", (c, foot)), ("L", (c, ASC - h / 2 - r))] + arc(c + r, ASC - h / 2 - r, r, r, 180, mix(62, 74, self.t), False), s, h).stroke(line((h / 2, roof), (c + r * mix(0.84, 0.88, self.t), roof)), h), "/", "/")
        W, d = w(384, 432), s * mix(1, 0.94, self.t)
        r = d / 2
        put("k", Ink().stroke(stem(l, foot, high), s).stroke(soft((W - r - 6, X + OVER - r), (l + mix(0, 18, self.t), X * 0.46), (W - r, r - OVER), r=gentle * 0.7), d), "|", "/")
        W = w(376, 412)
        put("s", Ink().stroke(self.ess(l, W - l, lo, hi, mix(38, 34, self.t)), s * mix(1, 0.92, self.t), h * mix(1, 0.92, self.t)), "(", "(")
        W = w(420, 467)
        dip = self.peak(W / 2 - l, X - s, gentle)
        put("v", Ink().stroke(soft((l, top), (W / 2, foot - dip), (W - l, top), r=gentle), s), "/", "/")
        W, d = w(388, 446), s * mix(1, 0.96, self.t)
        put("x", Ink().stroke(line((d / 2, X + OVER - d / 2), (W - d / 2, d / 2 - OVER)), d).stroke(line((W - d / 2, X + OVER - d / 2), (d / 2, d / 2 - OVER)), d), "/", "/")
        put("z", self.zed(w(378, 416), X, s * mix(1, 0.92, self.t), h * mix(1, 0.94, self.t), gentle), "/", "/")

    @staticmethod
    def zed(W, tall, s, h, r):
        g, k = h / 2, s / 2
        if r < 12:
            return Ink().stroke(line((g + 3, tall - g), (W - k, tall - g)), h).stroke(line((W - k, tall - k), (k, k)), s).stroke(line((k, g), (W - g, g)), h)
        return Ink().stroke(soft((g + 3, tall - g), (W - k + r * 0.6, tall - g), (k - r * 0.6, g), (W - g, g), r=r * 0.62), s, h)

    @property
    def dot(self):
        return mix(24, 82, self.t)

    @property
    def high(self):
        return mix(578, 574, self.t)

    def ess(self, xl, xr, yb, yt, end):
        """Two circles and one spine, the lower one a touch larger."""
        ym = yb + (yt - yb) * 0.515
        cx, rx, rt, rb = (xl + xr) / 2, (xr - xl) / 2, (yt - ym) / 2, (ym - yb) / 2
        inset = rx * 0.05
        k = 0.5523
        up = arc(cx, yt - rt, rx - inset, rt, end, 180)
        return up + [("C", (xl + inset, yt - rt - rt * k * 1.12), (cx - rx * 0.62, ym + rt * 0.16), (cx, ym)), ("C", (cx + rx * 0.62, ym - rb * 0.16), (xr, yb + rb + rb * k * 1.12), (xr, yb + rb))] + arc(cx, yb + rb, rx, rb, 0, -(180 - end), False)

    # ---------------------------------------------------------------- capitals
    def upper(self):
        S, H, w, put = self.S, self.H, self.w, self.put
        l, lo, hi = S / 2, H / 2 - OVER - 3, CAP + OVER + 3 - H / 2
        foot, top = l - OVER, CAP + OVER - l
        stem = lambda x=l, a=foot, b=top: line((x, a), (x, b))
        B3 = H * mix(1, 0.86, self.t)
        # the corner of the logo's D keeps the same softness in every weight; E, F and L are rounder still
        corner, round_, gentle = (118 - l if l < 80 else 0), mix(168, 118, self.t), max(0, 100 - l)

        def bowl(W, a, b):
            """D, B, P, R: one closed line with a soft corner at the stem and half a circle on the right."""
            r = min((b - a) / 2, W - S - corner)
            side = [("C", *p) for op, *p in arc(W - l - r, (a + b) / 2, r, (b - a) / 2, 90, -90) if op == "C"]
            ring_ = [("M", (l, (a + b) / 2)), ("L", (l, b - corner))] + arc(l + corner, b - corner, corner, corner, 180, 90, False) if corner > 4 else [("M", (l, b))]
            ring_ += [("L", (W - l - r, b))] + side
            if corner > 4:
                return ring_ + [("L", (l + corner, a))] + arc(l + corner, a + corner, corner, corner, 270, 180, False) + [("Z",)]
            return ring_ + [("L", (l, a))]
        block = lambda x=l, a=l, b=CAP - l: line((x, a), (x, b))
        heavy = corner <= 4

        W, d = w(640, 734), S * mix(1, 0.95, self.t)
        r, bar, tip = d / 2, CAP * mix(0.27, 0.255, self.t), mix(96, 34, self.t)
        rise_ = self.peak(W / 2 - r, CAP - d, tip)
        inset = (W / 2 - r) * (bar - r) / (CAP - d + rise_)
        put("A", Ink().stroke(soft((r, r - OVER), (W / 2, CAP + OVER - r + rise_), (W - r, r - OVER), r=tip), d).stroke(line((r + inset, bar), (W - r - inset, bar)), B3 * mix(1, 0.9, self.t)), "/", "/")
        W, waist = w(556, 636), CAP * 0.525
        ink = Ink().stroke(bowl(W - mix(34, 24, self.t), waist, CAP - B3 / 2), S, B3).stroke(bowl(W, B3 / 2, waist), S, B3).stroke(stem(l, corner + l, CAP - corner - l), S)
        put("B", ink.stroke(block(), S) if heavy else ink, "|", "(")
        W = w(712, 736)
        cx, rx, ry = W / 2, W / 2 - l, (hi - lo) / 2
        cut = mix(44, 48, self.t)
        put("C", Ink().stroke(arc(cx, CAP / 2, rx, ry, cut, 360 - cut), S, H), "(", "/")
        W, D = w(640, 662), S * mix(1, 0.97, self.t)
        ink = Ink().stroke(bowl(W, D / 2, CAP - D / 2), S, D)
        put("D", ink.stroke(block(), S) if heavy else ink, "|", "(")
        W, mid = w(520, 590), CAP * 0.505
        side = lambda W, y0, y1: [("M", (W - B3 / 2, y1)), ("L", (l + round_, y1))] + arc(l + round_, y1 - round_, round_, round_, 90, 180, False) + ([("L", (l, y0 + round_))] + arc(l + round_, y0 + round_, round_, round_, 180, 270, False) + [("L", (W - B3 / 2, y0))] if y0 > 0 else [("L", (l, foot))])
        put("E", Ink().stroke(side(W, B3 / 2, CAP - B3 / 2), S, B3).stroke(line((l, mid), (W * mix(0.88, 0.92, self.t) - B3 / 2, mid)), B3), "(", "/")
        W = w(508, 580)
        put("F", Ink().stroke(side(W, 0, CAP - B3 / 2), S, B3).stroke(line((l, CAP * 0.455), (W * mix(0.88, 0.92, self.t) - B3 / 2, CAP * 0.455)), B3), "|", "/")
        W = w(716, 736)
        gy = CAP * mix(0.47, 0.455, self.t)
        put("G", Ink().stroke(arc(cx, CAP / 2, rx, ry, cut, 360 + math.degrees(math.asin((gy + B3 / 2 - l - CAP / 2) / ry))), S, H).stroke(line((W - l - (S - B3) / 2, gy), (W * mix(0.56, 0.60, self.t), gy)), B3), "(", "(")
        W = w(596, 668)
        put("H", Ink().stroke(stem(), S).stroke(stem(W - l), S).stroke(line((l, CAP * 0.50), (W - l, CAP * 0.50)), B3), "|", "|")
        put("I", Ink().stroke(stem(), S))
        W = w(484, 552)
        rx = (W - S) / 2
        put("J", Ink().stroke([("M", (W - l, top)), ("L", (W - l, lo + rx))] + arc(W / 2, lo + rx, rx, rx, 0, -mix(152, 146, self.t), False), S, H), "/", "|")
        W, d = w(556, 646), S * mix(1, 0.95, self.t)
        r = d / 2
        put("K", Ink().stroke(stem(), S).stroke(soft((W - r - 8, CAP + OVER - r), (l + mix(0, 24, self.t), CAP * 0.46), (W - r, r - OVER), r=gentle * 0.8), d), "|", "/")
        W = w(494, 566)
        put("L", Ink().stroke([("M", (l, top)), ("L", (l, B3 / 2 + round_))] + arc(l + round_, B3 / 2 + round_, round_, round_, 180, 270, False) + [("L", (W - B3 / 2, B3 / 2))], S, B3), "|", "/")
        W, d = w(740, 844), S * mix(1, 0.91, self.t)
        a, b, c, g = d / 2 - OVER, CAP + OVER - d / 2, d / 2, gentle * 0.42
        put("M", Ink().stroke(soft((c, a), (c, b + g * 0.8), (W / 2, CAP * mix(0.30, 0.335, self.t)), (W - c, b + g * 0.8), (W - c, a), r=[g, gentle, g]), d), "|", "|")
        W, d = w(592, 684), S * mix(1, 0.95, self.t)
        a, b, c = d / 2 - OVER, CAP + OVER - d / 2, d / 2
        put("N", Ink().stroke(soft((c, a), (c, b + g * 0.8), (W - c, a - g * 0.8), (W - c, b), r=g), d), "|", "|")
        W = w(716, 740)
        put("O", Ink().stroke(ring(l, W - l, lo, hi), S, H), "(", "(")
        put("Q", Ink().stroke(ring(l, W - l, lo, hi), S, H).add(self.tip(W, lo, hi)), "(", "|")
        W = w(560, 622)
        ink = Ink().stroke(bowl(W, CAP * mix(0.39, 0.39, self.t), CAP - H / 2), S, H).stroke(stem(l, foot, CAP - corner - l), S)
        put("P", ink.stroke(block(l, foot), S) if heavy else ink, "|", "(")
        W, waist = w(566, 648), CAP * mix(0.42, 0.41, self.t)
        ink = Ink().stroke(bowl(W - mix(16, 16, self.t), waist, CAP - H / 2), S, H).stroke(stem(l, foot, CAP - corner - l), S)
        ink.stroke([("M", (W * 0.44, waist)), ("C", (W * 0.66, waist), (W - l * 1.0 - 8, waist * 0.66), (W - l, foot))], S * 0.97, H)
        put("R", ink.stroke(block(l, foot), S) if heavy else ink, "|", "/")
        W = w(566, 630)
        put("S", Ink().stroke(self.ess(l, W - l, lo, hi, mix(36, 34, self.t)), S * mix(1, 0.93, self.t), H * mix(1, 0.93, self.t)), "(", "(")
        W = w(590, 672)
        put("T", Ink().stroke(line((B3 / 2, CAP - B3 / 2), (W - B3 / 2, CAP - B3 / 2)), B3).stroke(line((W / 2, foot), (W / 2, CAP - l)), S), "/", "/")
        W = w(596, 650)
        rx = W / 2 - l
        put("U", Ink().stroke([("M", (l, top)), ("L", (l, lo + rx))] + arc(W / 2, lo + rx, rx, rx, 180, 360, False) + [("L", (W - l, top))], S, H), "|", "|")
        W = w(630, 726)
        dip = self.peak(W / 2 - l, CAP - S, gentle)
        put("V", Ink().stroke(soft((l, top), (W / 2, foot - dip), (W - l, top), r=gentle), S), "/", "/")
        W, d = w(930, 1060), S * mix(1, 0.89, self.t)
        a, b, g = d / 2 - OVER, CAP + OVER - d / 2, gentle * 0.8
        q = (W - d) * 0.255
        dip = self.peak(q, CAP - d, g)
        put("W", Ink().stroke(soft((d / 2, b), (d / 2 + q, a - dip), (W / 2, CAP * mix(0.86, 0.80, self.t) - d * 0.12 + dip), (W - d / 2 - q, a - dip), (W - d / 2, b), r=g), d), "/", "/")
        W, d = w(580, 682), S * mix(1, 0.96, self.t)
        put("X", Ink().stroke(line((d / 2, CAP + OVER - d / 2), (W - d / 2, d / 2 - OVER)), d).stroke(line((W - d / 2, CAP + OVER - d / 2), (d / 2, d / 2 - OVER)), d), "/", "/")
        W = w(600, 700)
        # a cup on a stem
        cup, rx = CAP * mix(0.40, 0.42, self.t), W / 2 - l
        put("Y", Ink().stroke([("M", (l, top)), ("L", (l, cup + rx * 0.94))] + arc(W / 2, cup + rx * 0.94, rx, rx * 0.94, 180, 360, False) + [("L", (W - l, top))], S, H).stroke(line((W / 2, cup - (S - H) / 2 - 4), (W / 2, foot)), S), "|", "|")
        put("Z", self.zed(w(560, 626), CAP, S * mix(1, 0.93, self.t), B3, gentle), "/", "/")

    # ---------------------------------------------------------------- figures
    def figures(self):
        s = self.S * mix(1, 0.92, self.t)
        h, w, put = s * mix(1, 0.88, self.t), self.w, self.put
        l, F = s / 2, FIG
        lo, hi, foot = h / 2 - OVER - 2, F + OVER + 2 - h / 2, l - OVER
        gentle = max(0, 96 - l)
        put("zero", Ink().stroke(ring(l, w(566, 604) - l, lo, hi), s, h), "(", "(")
        W = w(214, 354)
        put("one", Ink().stroke(soft((W - l, foot), (W - l, F + OVER - l + gentle * 0.5), (h / 2, F * mix(0.765, 0.735, self.t)), r=gentle * 0.4), s * mix(1, 0.97, self.t)), "/", "|")
        W = w(496, 548)
        rx = W / 2 - l
        ry = min(rx, 206)
        low = [("C", (W - l, hi - ry * 1.56), (W * 0.76, F * 0.45), (W * 0.58, F * 0.345))]
        put("two", Ink().stroke(arc(W / 2, hi - ry, rx, ry, mix(162, 156, self.t), 0) + low + [("L", (l + 4, l * 1.04))], s, h).stroke(line((l + 2, h / 2), (W - h / 2, h / 2)), h), "/", "/")
        W = w(494, 552)
        ym = F * 0.53
        ra, rb = (hi - ym) / 2, (ym - lo) / 2
        h3 = h * mix(1, 0.92, self.t)
        c = W * 0.47
        put("three", Ink().stroke(arc(c, hi - ra, W - l - 16 - c, ra, mix(150, 146, self.t), -90) + [("L", (W * 0.40, ym))], s, h3).stroke([("M", (W * 0.40, ym)), ("L", (c, ym))] + arc(c, lo + rb, W - l - c, rb, 90, -mix(152, 148, self.t), False), s, h3), "/", "(")
        W, d = w(562, 638), s * 0.97
        x, y, g = W * 0.735, F * mix(0.24, 0.255, self.t), gentle * 0.5
        if g < 12:
            put("four", Ink().stroke(line((x, d / 2 - OVER), (x, F - d / 2)), d).stroke(line((x, F - d / 2), (d / 2, y)), d).stroke(line((d / 2, y - (d - h) / 2), (W - h / 2, y - (d - h) / 2)), h), "/", "/")
        else:
            put("four", Ink().stroke(line((x, d / 2 - OVER), (x, F * 0.62)), d).stroke(soft((x, F * 0.30), (x, F - d / 2 + g * 0.7), (d / 2 - g * 0.7, y - (d - h) / 2), (W - h / 2, y - (d - h) / 2), r=g), d, h), "/", "/")
        W = w(498, 552)
        r5 = (F * 0.635 - lo) / 2
        cx, a5 = W / 2, 140
        px, py = cx + (W / 2 - l) * math.cos(math.radians(a5)), lo + r5 + r5 * math.sin(math.radians(a5))
        put("five", Ink().stroke(soft((W - h / 2 - 22, F - h / 2), (l + 30, F - h / 2), (px, py), r=gentle), s * 0.97, h).stroke(arc(cx, lo + r5, W / 2 - l, r5, a5, -mix(152, 146, self.t)), s * 0.97, h * 0.97), "/", "(")
        # the round top of the 2 and the bowl of the 5, on one side
        W = w(504, 566)
        rx, r6 = W / 2 - l, (F * mix(0.635, 0.60, self.t) - lo) / 2
        top = mix(276, 236, self.t)
        six = [("M", (l, lo + r6)), ("L", (l, hi - top))] + arc(W / 2, hi - top, rx, top, 180, mix(46, 50, self.t), False)
        ring6 = ring(l, W - l, lo, lo + 2 * r6)
        turn = lambda ln: [(op, *[(W - x, F - y) for x, y in p]) for op, *p in ln]
        put("six", Ink().stroke(six, s, h).stroke(ring6, s, h), "(", "(")
        put("nine", Ink().stroke(turn(six), s, h).stroke(turn(ring6), s, h), "(", "(")
        W = w(500, 570)
        g = gentle * 0.6
        if g < 12:
            put("seven", Ink().stroke(line((h / 2, F - h / 2), (W - l, F - h / 2)), h).stroke([("M", (W - l, F - l)), ("C", (W * 0.70, F * 0.58), (W * 0.45, F * 0.36), (W * 0.37, foot))], s), "/", "/")
        else:
            put("seven", Ink().stroke(soft((h / 2, F - h / 2), (W - l + g * 0.6, F - h / 2), (W * 0.60, F * 0.44), r=g)[:-1] + [("C", (W * 0.60, F * 0.44), (W * mix(0.40, 0.42, self.t), F * 0.28), (W * mix(0.35, 0.37, self.t), foot))], s, h), "/", "/")
        W = w(532, 592)
        ym = F * 0.53
        h8 = h * mix(1, 0.88, self.t)
        a, b = h8 / 2 - OVER - 2, F + OVER + 2 - h8 / 2
        put("eight", Ink().stroke(ring(l + 26, W - l - 26, ym, b), s * 0.97, h8).stroke(ring(l, W - l, a, ym), s, h8), "(", "(")

    # how far out, how high, where it leaves and rejoins the O, the two slopes, how round: ExtraLight, Black
    TIP = ((0.05, 54, -86, 16, 20, 132, 32), (0.065, 46, -90, 24, 18, 130, 84))

    def tip(self, W, lo, hi):
        """The tail of the Q is the tip of the mango, as on Manguibot seen from the side: the O swells into it."""
        out, y, start, end, under, over, r = (mix(a, b, self.t) for a, b in zip(*self.TIP))
        cx, cy, rx, ry = W / 2, (lo + hi) / 2, W / 2 - 1, (hi - lo + self.H) / 2 - 1
        tx, ty = W * (1 + out) - r, y + r
        at = lambda a: (tx + r * math.cos(math.radians(a - 90)), ty + r * math.sin(math.radians(a - 90)))
        way = lambda a: (math.cos(math.radians(a)), math.sin(math.radians(a)))
        rim = arc(cx, cy, rx, ry, start, end)
        inner = arc(cx, cy, rx - self.S / 2, ry - self.H / 2, start, end)

        def heading(p, q):
            n = math.dist(p, q)
            return (q[0] - p[0]) / n, (q[1] - p[1]) / n

        s, e, a, b = rim[0][1], rim[-1][-1], at(under), at(over)
        vs, ve, va, vb = heading(s, rim[1][1]), heading(rim[-1][-2], e), way(under), way(over)
        g, k = math.dist(s, a) * 0.36, math.dist(b, e) * 0.42
        back = [("L", inner[-1][-1])] + arc(cx, cy, rx - self.S / 2, ry - self.H / 2, end, start)[1:]
        return Ink().shape([("M", s), ("C", (s[0] + vs[0] * g, s[1] + vs[1] * g), (a[0] - va[0] * g, a[1] - va[1] * g), a)] + arc(tx, ty, r, r, under - 90, over - 90, False)
            + [("C", (b[0] + vb[0] * k, b[1] + vb[1] * k), (e[0] - ve[0] * k, e[1] - ve[1] * k), e)] + back + [("Z",)]).outline()

    # ---------------------------------------------------------------- accents, drawn around x = 0
    def marks(self):
        s, put, t = self.s * mix(0.96, 0.84, self.t), self.put, self.t
        r, d = s / 2, self.dot * mix(1, 0.92, self.t)
        run, rise, wide = mix(108, 88, t), mix(110, 78, t), mix(124, 116, t)
        flip = lambda ln: [(op, *[(-x, y) for x, y in p]) for op, *p in ln]
        q = mix(128, 146, t)
        for tag, y in (("", X + mix(72, 40, t)), (".cap", CAP + mix(64, 40, t))):
            k = 1 if not tag else mix(1, 0.86, t)
            slant = line((-run * 0.36, y + r), (run * 0.64, y + r + rise * k))
            put("acute" + tag, Ink().stroke(slant, s))
            put("grave" + tag, Ink().stroke(flip(slant), s))
            put("dieresis" + tag, Ink().shape(dot(-88, y + d + mix(16, 2, t), d)).shape(dot(88, y + d + mix(16, 2, t), d)))
            w_, z, v = s * mix(0.98, 0.76, t), y + s * mix(0.45, 0.38, t), mix(38, 24, t)
            wave = [("M", (-q, z + 36 - v * 0.7)), ("C", (-q * 0.66, z + 36 + v), (-q * 0.36, z + 36 + v), (0, z + 36)), ("C", (q * 0.36, z + 36 - v), (q * 0.66, z + 36 - v), (q, z + 36 + v * 0.7))]
            put("tilde" + tag, Ink().stroke(wave, w_))
            put("circumflex" + tag, Ink().stroke(line((-wide * 0.82, y + r), (0, y + r + rise * 0.86 * k), (wide * 0.82, y + r)), s * 0.94))
            o = s * mix(1, 0.56, t)
            put("ring" + tag, Ink().stroke(ring(-62, 62, y + o / 2, y + o / 2 + 124), o))
        put("cedilla", Ink().stroke([("M", (2, 0)), ("L", (-6, -62))] + arc(-6, -122, 56, 56, 88, -128, False), s * mix(0.9, 0.52, t)))

    # ---------------------------------------------------------------- signs
    def signs(self):
        s, h, S, H, w, put = self.s, self.h, self.S, self.H, self.w, self.put
        r = mix(21, 84, self.t ** 0.88)
        point = lambda x=r, y=r: dot(x, y, r)
        put("period", Ink().shape(point()), "(", "(")
        comma = lambda x: line((x, r * 1.0), (x - r * 0.62, -r * 0.95))
        ct = r * 1.66
        put("comma", Ink().stroke(comma(r * 1.5), ct), "(", "(")
        up = X - r + 2
        put("colon", Ink().shape(point()).shape(point(r, up)), "(", "(")
        put("semicolon", Ink().shape(point(r * 1.5, up)).stroke(comma(r * 1.5), ct), "(", "(")
        gap = r * 2 + mix(110, 56, self.t)
        put("ellipsis", Ink().shape(point()).shape(point(r + gap)).shape(point(r + 2 * gap)), "(", "(")
        put("periodcentered", Ink().shape(point(r, X * 0.5)), "(", "(")
        put("bullet", Ink().shape(dot(w(105, 135), X * 0.55, w(105, 135))), "(", "(")
        clear = 2 * r + S * 0.48 + mix(56, 40, self.t)
        c = max(r, S * 0.48)
        bang = lambda: Ink().stroke(line((c, CAP + OVER - S * 0.48), (c, clear)), S * 0.96).shape(point(c))
        put("exclam", bang())
        W = w(452, 520)
        ask_r = mix(168, 142, self.t)
        qx, qy, qr = W * 0.48, CAP - H / 2 + OVER - ask_r, W * 0.48 - S * 0.48
        an = math.radians(-46)
        px, py, dx, dy = qx + qr * math.cos(an), qy + ask_r * math.sin(an), qr * math.sin(an), -ask_r * math.cos(an)
        size = mix(96, 52, self.t) / math.hypot(dx, dy)
        q = lambda: arc(qx, qy, qr, ask_r, 160, -46) + [("C", (px + dx * size, py + dy * size), (W * 0.47, clear + mix(90, 46, self.t)), (W * 0.47, clear))]
        ask = lambda: Ink().stroke(q(), S * 0.96, H).shape(point(W * 0.47))
        put("question", ask(), "/", "/")
        for name, ink, width in (("exclamdown", bang(), 2 * c), ("questiondown", ask(), W)):
            path = ink.outline()
            low = path.transform(-1, 0, 0, -1, width, X)
            put(name, Ink().add(low), "|" if name[0] == "e" else "/", "|" if name[0] == "e" else "/")
            put(name + ".case", Ink().add(path.transform(-1, 0, 0, -1, width, CAP)), "|" if name[0] == "e" else "/", "|" if name[0] == "e" else "/")
        y = X * 0.48
        for name, W in (("hyphen", w(250, 300)), ("endash", w(430, 500)), ("emdash", w(760, 860))):
            put(name, Ink().stroke(line((h / 2, y), (W - h / 2, y)), h), "/", "/")
            put(name + ".case", Ink().add(self.glyphs[name][0], 0, CAP / 2 - y), "/", "/")
        put("underscore", Ink().stroke(line((h / 2, -110), (500 - h / 2, -110)), h), "/", "/")
        qs = s * mix(0.98, 0.84, self.t)
        qr, qt, qb = qs / 2, CAP + OVER, CAP - mix(180, 226, self.t)
        g = qs + mix(66, 34, self.t)
        gl = qs * 1.1 + mix(66, 38, self.t)
        put("quotesingle", Ink().stroke(line((qr, qt - qr), (qr, qb + qr)), qs))
        put("quotedbl", Ink().stroke(line((qr, qt - qr), (qr, qb + qr)), qs).stroke(line((qr + g, qt - qr), (qr + g, qb + qr)), qs))
        lean = 44
        close = lambda x: line((x + lean + qr, qt - qr), (x + qr, qb + qr))
        open_ = lambda x: line((x + qr, qt - qr), (x + lean + qr, qb + qr))
        put("quoteright", Ink().stroke(close(0), qs), "/", "/")
        put("quoteleft", Ink().stroke(open_(0), qs), "/", "/")
        put("quotedblright", Ink().stroke(close(0), qs).stroke(close(gl), qs), "/", "/")
        put("quotedblleft", Ink().stroke(open_(0), qs).stroke(open_(gl), qs), "/", "/")
        a, ah, am = w(116, 128), w(116, 122), X * 0.5
        chev = lambda x, d: line((x + (a if d < 0 else 0), am + ah), (x + (0 if d < 0 else a), am), (x + (a if d < 0 else 0), am - ah))
        cs, cg = s * mix(0.96, 0.80, self.t), s * mix(0.96, 0.80, self.t) * 1.4 + mix(46, 58, self.t)
        put("guilsinglleft", Ink().stroke(chev(cs / 2, -1), cs), "/", "/")
        put("guilsinglright", Ink().stroke(chev(cs / 2, 1), cs), "/", "/")
        put("guillemotleft", Ink().stroke(chev(cs / 2, -1), cs).stroke(chev(cs / 2 + cg, -1), cs), "/", "/")
        put("guillemotright", Ink().stroke(chev(cs / 2, 1), cs).stroke(chev(cs / 2 + cg, 1), cs), "/", "/")
        for name in ("guilsinglleft", "guilsinglright", "guillemotleft", "guillemotright"):
            put(name + ".case", Ink().add(self.glyphs[name][0], 0, (CAP - X) / 2), "/", "/")
        bt, bb, b = CAP + 46, -132, s * mix(0.98, 0.88, self.t)
        W = w(210, 268)
        paren = [("M", (W - b / 2, bt - b / 2)), ("C", (b / 2 - 8, bt - 230), (b / 2 - 8, bb + 230), (W - b / 2, bb + b / 2))]
        flip = lambda ln, W: [(op, *[(W - x, y) for x, y in p]) for op, *p in ln]
        put("parenleft", Ink().stroke(paren, b), "(", "/")
        put("parenright", Ink().stroke(flip(paren, W), b), "/", "(")
        square = line((W - b / 2, bt - b / 2), (b / 2, bt - b / 2), (b / 2, bb + b / 2), (W - b / 2, bb + b / 2))
        put("bracketleft", Ink().stroke(square, b))
        put("bracketright", Ink().stroke(flip(square, W), b))
        W, my = w(250, 320), (bt + bb) / 2
        c = W * 0.52
        brace = [("M", (W - b / 2, bt - b / 2)), ("C", (c, bt - b / 2), (c, bt - 60), (c, bt - 160)), ("C", (c, my + 70), (c - 10, my + 10), (b / 2, my)), ("C", (c - 10, my - 10), (c, my - 70), (c, bb + 160)), ("C", (c, bb + 60), (c, bb + b / 2), (W - b / 2, bb + b / 2))]
        put("braceleft", Ink().stroke(brace, b), "/", "/")
        put("braceright", Ink().stroke(flip(brace, W), b), "/", "/")
        W = w(340, 430)
        put("slash", Ink().stroke(line((b / 2, -60 + b / 2), (W - b / 2, CAP + 30 - b / 2)), b), "/", "/")
        put("backslash", Ink().stroke(line((b / 2, CAP + 30 - b / 2), (W - b / 2, -60 + b / 2)), b), "/", "/")
        put("bar", Ink().stroke(line((b / 2, bb + b / 2), (b / 2, bt - b / 2)), b))
        # arithmetic
        W, m, o = w(440, 500), CAP * 0.40, h * mix(1, 0.94, self.t)
        e = o / 2
        a = W / 2 - e
        put("plus", Ink().stroke(line((e, m), (W - e, m)), o).stroke(line((W / 2, m - a), (W / 2, m + a)), o), "/", "/")
        put("minus", Ink().stroke(line((e, m), (W - e, m)), o), "/", "/")
        put("equal", Ink().stroke(line((e, m + 40 + e), (W - e, m + 40 + e)), o).stroke(line((e, m - 40 - e), (W - e, m - 40 - e)), o), "/", "/")
        k = a * 0.76
        put("multiply", Ink().stroke(line((W / 2 - k, m - k), (W / 2 + k, m + k)), o).stroke(line((W / 2 - k, m + k), (W / 2 + k, m - k)), o), "/", "/")
        put("divide", Ink().stroke(line((e, m), (W - e, m)), o).shape(dot(W / 2, m + e + r + 30, r * 0.94)).shape(dot(W / 2, m - e - r - 30, r * 0.94)), "/", "/")
        put("less", Ink().stroke(line((W - e, m + a * 0.86), (e, m), (W - e, m - a * 0.86)), o), "/", "/")
        put("greater", Ink().stroke(line((e, m + a * 0.86), (W - e, m), (e, m - a * 0.86)), o), "/", "/")
        put("asciitilde", Ink().stroke([("M", (e, m - 26)), ("C", (W * 0.2, m + 90), (W * 0.36, m + 50), (W / 2, m)), ("C", (W * 0.64, m - 50), (W * 0.8, m - 90), (W - e, m + 26))], o), "/", "/")
        put("asciicircum", Ink().stroke(line((e, CAP - 250), (W * 0.42, CAP - e), (W * 0.84 - e, CAP - 250)), o * 0.94), "/", "/")
        # star, degree, percent, hash
        n, R = o * 0.86, w(120, 142)
        star, cy = Ink(), CAP - R - 6
        for i in range(5):
            an = math.radians(90 + 72 * i)
            star.stroke(line((R + n / 2, cy), (R + n / 2 + R * math.cos(an), cy + R * math.sin(an))), n)
        put("asterisk", star, "/", "/")
        put("degree", Ink().stroke(ring(n * 0.4, n * 0.4 + w(170, 184), CAP - w(170, 184) - n * 0.2, CAP - n * 0.2), n * 0.8), "(", "(")
        p, pw, ph = s * mix(0.94, 0.72, self.t), w(276, 322), w(300, 330)
        W = pw * 2 + w(150, 120)
        put("percent", Ink().stroke(ring(p / 2, pw - p / 2, CAP - ph + p / 2, CAP - p / 2 + 6), p, p * 0.9).stroke(ring(W - pw + p / 2, W - p / 2, p / 2 - 6, ph - p / 2), p, p * 0.9).stroke(line((W * 0.27, p / 2), (W * 0.73, CAP - p / 2)), p), "(", "(")
        W, u = w(560, 660), s * mix(0.94, 0.76, self.t)
        put("numbersign", Ink().stroke(line((W * 0.26, u / 2), (W * 0.38, CAP - u / 2)), u).stroke(line((W * 0.62, u / 2), (W * 0.74, CAP - u / 2)), u).stroke(line((u / 2 + 14, CAP * 0.665), (W - u / 2, CAP * 0.665)), u * 0.94).stroke(line((u / 2, CAP * 0.335), (W - u / 2 - 14, CAP * 0.335)), u * 0.94), "/", "/")
        # money
        W = w(492, 588)
        put("dollar", Ink().stroke(self.ess(S / 2, W - S / 2, H / 2 - OVER, CAP - H / 2 + OVER, 30), S * mix(1, 0.93, self.t), H * mix(1, 0.92, self.t)).stroke(line((W / 2, CAP - 20), (W / 2, CAP + 74)), s * 0.8).stroke(line((W / 2, 20), (W / 2, -74)), s * 0.8), "(", "(")
        W = w(600, 680)
        ex = W * 0.59
        eb = H * mix(0.94, 0.50, self.t)
        put("Euro", Ink().stroke(arc(ex, CAP / 2, ex - S / 2 - 66, CAP / 2 - H / 2 + OVER, 50, 310), S, H).stroke(line((eb / 2, CAP * mix(0.585, 0.595, self.t)), (W * 0.62, CAP * mix(0.585, 0.595, self.t))), eb).stroke(line((eb / 2, CAP * mix(0.415, 0.405, self.t)), (W * 0.58, CAP * mix(0.415, 0.405, self.t))), eb), "/", "/")
        W = w(430, 480)
        cr = X * 0.5
        put("cent", Ink().stroke(arc(W * 0.55, cr, W * 0.55 - s / 2, cr - h / 2 + OVER, 50, 310), s, h).stroke(line((W * 0.55, X - 20), (W * 0.55, X + 84)), s * 0.8).stroke(line((W * 0.55, 20), (W * 0.55, -84)), s * 0.8), "(", "/")
        W = w(604, 668)
        cx, k = W * 0.53, S * mix(0.86, 0.40, self.t)
        put("colonmonetary", Ink().stroke(arc(cx, CAP / 2, cx - S / 2, CAP / 2 - H / 2 + OVER, 47, 313), S, H).stroke(line((cx - 74, -70), (cx + 26, CAP + 70)), k).stroke(line((cx + 74, -70), (cx + 174, CAP + 70)), k), "(", "/")
        W = w(500, 590)
        put("sterling", Ink().stroke(arc(W * 0.60, CAP - H / 2 + OVER - 150, W * 0.40 - S / 2, 150, 32, 180) + [("L", (W * 0.20 + S / 2, S / 2))], S * 0.96, H).stroke(line((H / 2, H / 2), (W - H / 2, H / 2)), H).stroke(line((H / 2, CAP * 0.45), (W * 0.72, CAP * 0.45)), H * 0.86), "/", "/")
        # ampersand and at
        W = w(640, 744)
        v, vh = S * 0.96, H * 0.96
        put("ampersand", Ink().stroke([("M", (W - v / 2, vh / 2)), ("L", (W * 0.285, CAP * 0.66)), ("C", (W * 0.10, CAP * 0.90), (W * 0.24, CAP - vh / 2 + OVER), (W * 0.41, CAP - vh / 2 + OVER)), ("C", (W * 0.62, CAP - vh / 2 + OVER), (W * 0.70, CAP * 0.70), (W * 0.46, CAP * 0.56)), ("C", (W * 0.24, CAP * 0.45), (v / 2, CAP * 0.40), (v / 2, CAP * 0.245)), ("C", (v / 2, -10), (W * 0.62, -60), (W * 0.86, CAP * 0.42))], v, vh), "(", "/")
        W, z = w(820, 900), s * mix(0.92, 0.66, self.t)
        cx, cy, R = W / 2, CAP * 0.40, W / 2 - z / 2
        ir = w(150, 158)
        put("at", Ink().stroke(ring(cx - ir - 8, cx + ir - 8, cy - ir, cy + ir), z).stroke([("M", (cx + ir - 8, cy + ir)), ("L", (cx + ir - 8, cy - ir * 0.35)), ("C", (cx + ir, cy - ir * 1.25), (cx + R, cy - ir * 1.2), (cx + R, cy + 10))] + arc(cx, cy + 10, R, R * 0.98, 0, 306, False), z), "(", "(")
        # arrows
        W, m = w(560, 640), CAP * 0.38
        e, a = h / 2, w(160, 180)
        arrow = Ink().stroke(line((e, m), (W - e, m)), h).stroke(line((W - e - a, m + a), (W - e, m), (W - e - a, m - a)), h).outline()
        put("arrowright", Ink().add(arrow), "/", "/")
        put("arrowleft", Ink().add(arrow, W, 0, -1, 1), "/", "/")
        import pathops
        turned = arrow.transform(0, 1, -1, 0, m + a + e, CAP * 0.40 - W / 2)
        put("arrowup", Ink().add(turned), "/", "/")
        put("arrowdown", Ink().add(turned, 0, CAP * 0.80, 1, -1), "/", "/")

    # ---------------------------------------------------------------- the rest of western Europe, and small print
    def small(self, scale, weight=0.80):
        """A face whose letters keep a good weight after being shrunk to this scale."""
        s, S = min(146, self.s * weight / scale), min(172, self.S * weight / scale)
        face = Face((self.css, s, S), plain=True)
        return lambda name, dx=0, dy=0: face.glyphs[name][0].transform(scale, 0, 0, scale, dx, dy)

    def more(self):
        s, h, S, H, w, put, t = self.s, self.h, self.S, self.H, self.w, self.put, self.t
        got = lambda name: self.glyphs[name][0]
        wide = lambda name: got(name).bounds[2]
        l, L, lo, hi = s / 2, S / 2, h / 2 - OVER, X + OVER - h / 2
        thin = lambda k: mix(1, k, t)

        x0, d = w(300, 316), S * thin(0.94)
        low, r = CAP * mix(0.245, 0.255, t), d / 2
        put("AE", Ink().stroke(line((r, r - OVER), (x0 + L, CAP - r)), d).stroke(line((r + (x0 + L - r) * (low - r) / (CAP - d), low), (x0 + L, low)), H * thin(0.77)).add(got("E"), x0), "/", "/")
        W = wide("o")
        put("ae", Ink().add(got("o")).stroke(line((W - l, l - OVER), (W - l, X + OVER - l)), s).add(got("e"), W - s), "(", "(")
        put("OE", Ink().add(got("O")).add(got("E"), wide("O") - S), "(", "/")
        put("oe", Ink().add(got("o")).add(got("e"), wide("o") - s), "(", "(")
        for name, base, tall in (("oslash", "o", X), ("Oslash", "O", CAP)):
            W, k = wide(base), s * mix(0.94, 0.42, t)
            put(name, Ink().add(got(base)).stroke(line((W * 0.10, -28), (W * 0.90, tall + 28)), k), "(", "(")
        W = w(430, 480)
        rx, ym = (W - s) / 2 - 12, X * 0.86
        top = ASC - h / 2
        rt, rb = (top - ym) / 2, (ym - lo) / 2
        z = h * thin(0.90)
        c = l + rx
        put("germandbls", Ink().stroke([("M", (l, l - OVER)), ("L", (l, top - rx * 0.9))] + arc(c, top - rx * 0.9, rx, rx * 0.9, 180, 90, False) + arc(c, top - rt, rx, rt, 90, -90, False) + [("L", (W * 0.56, ym))], s, z)
            .stroke([("M", (W * 0.56, ym)), ("L", (c, ym))] + arc(c, lo + rb, W - l - c, rb, 90, -90, False) + [("L", (W * mix(0.42, 0.56, t), lo))], s, z), "|", "(")
        bar = lambda y, a, b, k: line((a, y), (b, y))
        W = wide("D")
        e = self.H * thin(0.74)
        put("Eth", Ink().add(got("D"), 60).stroke(bar(CAP * 0.51, e / 2, W * 0.52 + 40, e), e), "/", "(")
        put("Thorn", Ink().stroke(line((L, L - OVER), (L, CAP + OVER - L)), S).stroke([("M", (L, CAP * 0.78)), ("L", (w(560, 622) - L - CAP * 0.29, CAP * 0.78))] + arc(w(560, 622) - L - CAP * 0.29, CAP * 0.49, CAP * 0.29, CAP * 0.29, 90, -90, False) + [("L", (L, CAP * 0.20))], S, H), "|", "(")
        put("thorn", Ink().add(got("p")).add(got("b")), "|", "(")
        W = w(450, 471)
        put("eth", Ink().stroke(ring(l, W - l, lo, hi - 14), s, h).stroke([("M", (W * 0.30, ASC - l)), ("C", (W * 0.66, ASC - 110), (W - l, X * 0.98), (W - l, X * 0.5))], s * thin(0.9), h).stroke(line((W * 0.24, X + 78), (W * 0.80, X + 178)), h * thin(0.6)), "(", "(")
        d = s * thin(0.95)
        put("mu", Ink().add(got("u")).stroke(line((l, DESC + l), (l, X / 2)), s))
        put("fraction", Ink().stroke(line((-70, d * 0.3), (150, CAP - d * 0.3)), s * mix(0.92, 0.55, t)), "/", "/")

        S1, H1 = s * thin(0.86), h * thin(0.72)
        W = w(420, 480)
        a, b = S1 / 2, W - S1 / 2
        rx, top, low = (b - a) / 2, CAP + OVER - H1 / 2, -120 + H1 / 2
        eye = (152 + H1 / 2, 430 - H1 / 2)
        half = lambda flip: [("C", (a, 430 + 40), (W * 0.30, eye[1] + 26), (W / 2, eye[1])), ("C", (W * 0.70, eye[1] - 24), (b, 330), (b, (eye[0] + eye[1]) / 2 - 8)), ("C", (b, 200), (W * 0.76, 180), (W * 0.60, eye[0] + 14))]
        upper_ = [("M", (W / 2 + (rx - 6) * 0.81, top - 40))] + arc(W / 2, top - 96, rx - 6, 96, 36, 180)[1:] + half(False)
        mid = (top + low) / 2
        lower_ = [(op, *[(W - x, 2 * mid - y) for x, y in p]) for op, *p in upper_]
        put("section", Ink().stroke(upper_, S1, H1).stroke(lower_, S1, H1), "(", "(")
        k = s * mix(0.94, 0.60, t)
        W = w(520, 600)
        put("paragraph", Ink().stroke(line((W - k / 2, -80), (W - k / 2, CAP - k / 2)), k).stroke(line((W - k * 1.5 - mix(90, 46, t), -80), (W - k * 1.5 - mix(90, 46, t), CAP - k / 2)), k).stroke(line((W * 0.42, CAP - k / 2), (W - k / 2, CAP - k / 2)), k)
            .shape([("M", (W - k - mix(90, 46, t), CAP)), ("L", (W * 0.40, CAP))] + arc(W * 0.40, CAP - 190, W * 0.40, 190, 90, 270, False) + [("L", (W - k - mix(90, 46, t), CAP - 380)), ("Z",)]), "(", "|")
        W = w(340, 400)
        put("dagger", Ink().stroke(line((W / 2, -60), (W / 2, CAP + OVER - k / 2)), k).stroke(bar(CAP * 0.68, k / 2, W - k / 2, k), k), "/", "/")
        put("daggerdbl", Ink().stroke(line((W / 2, -60), (W / 2, CAP + OVER - k / 2)), k).stroke(bar(CAP * 0.68, k / 2, W - k / 2, k), k).stroke(bar(CAP * 0.25, k / 2, W - k / 2, k), k), "/", "/")
        put("brokenbar", Ink().stroke(line((k / 2, -132 + k / 2), (k / 2, 250 - k / 2)), k).stroke(line((k / 2, 364 + k / 2), (k / 2, CAP + 46 - k / 2)), k))
        yw, yb = wide("Y"), H * mix(0.94, 0.46, t)
        put("yen", Ink().add(got("Y")).stroke(bar(CAP * mix(0.36, 0.365, t), yw * 0.18, yw * 0.82, yb), yb).stroke(bar(CAP * mix(0.20, 0.18, t), yw * 0.18, yw * 0.82, yb), yb), "/", "/")

        W, m, o = w(440, 500), CAP * 0.40, h * thin(0.94)
        e, a = o / 2, w(440, 500) / 2 - h * thin(0.94) / 2
        put("plusminus", Ink().stroke(bar(m + 60, e, W - e, o), o).stroke(line((W / 2, m + 60 - a * 0.86), (W / 2, m + 60 + a * 0.86)), o).stroke(bar(e, e, W - e, o), o), "/", "/")
        put("logicalnot", Ink().stroke(line((e, m + 40), (W - e, m + 40), (W - e, m - 110)), o), "/", "|")
        put("notequal", Ink().add(got("equal")).stroke(line((W * 0.32, m - 200), (W * 0.68, m + 200)), o * thin(0.7)), "/", "/")
        for name, base in (("lessequal", "less"), ("greaterequal", "greater")):
            put(name, Ink().add(got(base), 0, 70).stroke(bar(e, e, W - e, o), o), "/", "/")
        gap = e + mix(44, 26, t)
        put("approxequal", Ink().add(got("asciitilde"), 0, gap + 26).add(got("asciitilde"), 0, -gap - 26), "/", "/")
        W = w(640, 760)
        o2 = o * thin(0.92)
        f, c1, c2, rr = o2 / 2, W * 0.25, W * 0.75, w(126, 140)
        put("infinity", Ink().stroke([("M", (W / 2, m)), ("C", (W * 0.60, m + rr * 1.25), (W - f, m + rr * 1.35), (W - f, m)), ("C", (W - f, m - rr * 1.35), (W * 0.60, m - rr * 1.25), (W / 2, m)), ("C", (W * 0.40, m + rr * 1.25), (f, m + rr * 1.35), (f, m)), ("C", (f, m - rr * 1.35), (W * 0.40, m - rr * 1.25), (W / 2, m)), ("Z",)], o2), "(", "(")
        pct = got("percent")
        p, pw, ph = s * mix(0.94, 0.72, t), w(276, 322), w(300, 330)
        put("perthousand", Ink().add(pct).stroke(ring(pct.bounds[2] + mix(40, 20, t) + p / 2, pct.bounds[2] + mix(40, 20, t) + pw - p / 2, p / 2 - 6, ph - p / 2), p, p * 0.9), "(", "(")

        fig = self.small(0.58)
        for name in ("zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"):
            sides = self.glyphs[name][1:]
            put(name + ".sups", Ink().add(fig(name, 0, CAP - FIG * 0.58)), *sides)
            put(name + ".subs", Ink().add(fig(name, 0, -110)), *sides)
            put(name + ".dnom", Ink().add(fig(name)), *sides)
        for scale, ch, name in ((0.47, "C", "copyright"), (0.45, "R", "registered")):
            mini = self.small(scale, mix(0.72, 0.52, t))(ch)
            b, R, k = mini.bounds, w(352, 362), s * mix(0.80, 0.44, t)
            put(name, Ink().stroke(ring(k / 2, 2 * R - k / 2, CAP / 2 - R + k / 2, CAP / 2 + R - k / 2), k).add(mini, R - (b[0] + b[2]) / 2, CAP / 2 - (b[1] + b[3]) / 2), "(", "(")
        tm = self.small(0.46, mix(0.80, 0.62, t))
        put("trademark", Ink().add(tm("T", 0, CAP - CAP * 0.46)).add(tm("M", tm("T").bounds[2] + mix(34, 14, t), CAP - CAP * 0.46)), "/", "|")
        for name, base in (("ordfeminine", "a"), ("ordmasculine", "o")):
            mini = self.small(0.66)(base, 0, CAP - (X + OVER) * 0.66)
            b, u = mini.bounds, h * mix(0.72, 0.52, t)
            put(name, Ink().add(mini).stroke(bar(b[1] - mix(46, 26, t) - u / 2, b[0] + u / 2 + 12, b[2] - u / 2 - 12, u), u), "(", "(")
