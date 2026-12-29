"""The signs programmers type in pairs: arrows, comparisons, marks and the logic operators as small words, with the same pen as the rest of the signs."""
from pen import Ink, dot, line
from letters import CAP, mix

NAMES = {"-": "hyphen", ">": "greater", "<": "less", "=": "equal", "!": "exclam", "|": "bar", "&": "ampersand", "/": "slash", "*": "asterisk", "+": "plus", ":": "colon", ".": "period", "?": "question", "~": "asciitilde", "^": "asciicircum"}
WORDS = {"&&": "AND", "||": "OR", "^^": "XOR", "!": "NOT"}
TIGHT = ["//", "///", "??", "?.", "**", "***", "</", "/>", "</>", "<>", "www"]


def drawn(face):
    t, w = face.t, face.w
    m, o = CAP * 0.40, face.h * mix(1, 0.94, t)
    e, apart = o / 2, mix(48, 54, t)
    rise = w(166, 196)
    run = rise * 0.94
    one, two, three = [0], [apart / 2 + e, -apart / 2 - e], [apart + o, 0, -apart - o]
    out = {}

    def bars(ink, x0, x1, rows, left=False, right=False):
        """Level strokes that stop on the slope of an arrow head."""
        for y in rows:
            back = abs(y) * run / rise
            ink.stroke(line((x0 + (back if left else 0), m + y), (x1 - (back if right else 0), m + y)), o)
        return ink

    head = lambda ink, x, way, high=rise: ink.stroke(line((x - way * run * high / rise, m + high), (x, m), (x - way * run * high / rise, m - high)), o)

    def arrow(W, rows, left=False, right=False):
        high = max(rise, abs(rows[0]) + e + mix(58, 34, t))
        ink = bars(Ink(), e, W - e, rows, left, right)
        if right:
            head(ink, W - e, 1, high)
        if left:
            head(ink, e, -1, high)
        return ink.outline()

    short, long = w(620, 720), w(940, 1060)
    for text, W, rows, left, right in (("->", short, one, 0, 1), ("-->", long, one, 0, 1), ("<-", short, one, 1, 0), ("<--", long, one, 1, 0), ("<->", w(820, 960), one, 1, 1),
                                       ("=>", short, two, 0, 1), ("==>", long, two, 0, 1), ("<==", long, two, 1, 0), ("<=>", w(860, 1040), two, 1, 1)):
        out[text] = arrow(W, rows, left, right)
    W = w(700, 780)
    out["--"], out["---"] = bars(Ink(), e, W - e, one).outline(), bars(Ink(), e, W * 1.45 - e, one).outline()
    out["=="], out["==="] = bars(Ink(), e, W - e, two).outline(), bars(Ink(), e, W - e, three).outline()
    for text, rows in (("!=", two), ("!==", three)):
        reach = rows[0] + e + mix(96, 78, t)
        out[text] = bars(Ink(), e, W - e, rows).stroke(line((W / 2 - reach * 0.42, m - reach), (W / 2 + reach * 0.42, m + reach)), o).outline()
    W, a = w(440, 500), w(440, 500) / 2 - e
    for text, way in (("<=", -1), (">=", 1)):
        far, tip = (e, W - e) if way > 0 else (W - e, e)
        lift = mix(48, 58, t)
        out[text] = Ink().stroke(line((far, m + lift + a * 0.80), (tip, m + lift), (far, m + lift - a * 0.80)), o).stroke(line((e, m + lift - a * 0.80 - o - mix(56, 34, t)), (W - e, m + lift - a * 0.80 - o - mix(56, 34, t))), o).outline()
    step = o * mix(1, 1.42, t) + mix(110, 62, t)
    for text, way in ((">>", 1), ("<<", -1)):
        ink = Ink()
        for x in (e, e + step):
            tip = x + (a * 1.1 if way > 0 else 0)
            ink.stroke(line((tip - way * a * 1.1, m + a * 0.86), (tip, m), (tip - way * a * 1.1, m - a * 0.86)), o)
        out[text] = ink.outline()
    W, tall = w(500, 600), w(210, 250)
    for text, way in (("|>", 1), ("<|", -1)):
        flat, tip = (e, W - e) if way > 0 else (W - e, e)
        out[text] = Ink().stroke(line((flat, m), (flat, m + tall), (tip, m), (flat, m - tall), (flat, m)), o).outline()
    W = w(440, 500)
    plus = Ink()
    for x in (0, W * 0.96):
        plus.stroke(line((x + e, m), (x + W - e, m)), o).stroke(line((x + W / 2, m - a), (x + W / 2, m + a)), o)
    out["++"] = plus.outline()
    r = mix(21, 84, t ** 0.88) * mix(1.1, 0.92, t)
    up, beside = max(w(110, 128), r + 22), 2 * r + mix(96, 40, t)
    pair = lambda ink, x: ink.shape(dot(x, m + up, r)).shape(dot(x, m - up, r))
    out["::"] = pair(pair(Ink(), r), r + beside).outline()
    out[":="] = bars(pair(Ink(), r), 2 * r + mix(90, 48, t) + e, 2 * r + mix(90, 48, t) + w(440, 500) - e, two).outline()
    gap = 2 * r + mix(120, 52, t)
    out["..."] = Ink().shape(dot(r, r, r)).shape(dot(r + gap, r, r)).shape(dot(r + 2 * gap, r, r)).outline()
    W = w(760, 880)
    wave = [("M", (e, m - 20)), ("C", (W * 0.14, m + 96), (W * 0.26, m + 62), (W * 0.40, m)), ("C", (W * 0.54, m - 62), (W * 0.62, m - 60), (W * 0.74, m))]
    out["~>"] = head(Ink().stroke(wave + [("L", (W - e, m))], o), W - e, 1).outline()
    slash, star = face.glyphs["slash"][0], face.glyphs["asterisk"][0]
    b, c = slash.bounds, star.bounds
    low = (b[1] + b[3]) / 2 - (c[1] + c[3]) / 2
    near = mix(10, -34, t)
    size = mix(0.50, 0.53, t)
    letter = face.small(size, 0.72)
    for text, word in WORDS.items():
        ink, x = Ink(), 0
        for char in word:
            path = letter(char)
            ink.add(path, x - path.bounds[0], m - CAP * size / 2)
            x += path.bounds[2] - path.bounds[0] + (mix(46, 26, t) if {"A", "T"}.isdisjoint(char) else mix(24, 8, t))
        out[text] = ink.outline()
    out["/*"] = Ink().add(slash, -b[0]).add(star, b[2] - b[0] + near - c[0], low).outline()
    out["*/"] = Ink().add(star, -c[0], low).add(slash, c[2] - c[0] + near - b[0]).outline()
    return out
