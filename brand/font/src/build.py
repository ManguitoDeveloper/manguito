"""Builds the Manguito family: letters.py draws, tidy.py cleans, this file spaces, joins, kerns and exports."""
import json
import math
import re
import sys
import unicodedata
from multiprocessing import Pool
from pathlib import Path

import numpy as np
import pathops
from fontTools import agl
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.svgLib.path import parse_path

from pen import Ink, line
from letters import ASC, CAP, DESC, WEIGHTS, X, Face, mix
from code_signs import NAMES, TIGHT, drawn
from tidy import _at, _runs, tidy

HOME = Path(__file__).resolve().parent.parent
LOGO = HOME.parent / "logo" / "svg" / "solid.svg"
EDITS = HOME / "edits"
FAMILY = "Manguito"
HOUSE = "https://github.com/ManguitoDeveloper"
LICENCE = "Creative Commons Attribution 4.0 (CC BY 4.0). Credit: Manguito by Daniel Hernández, github.com/ManguitoDeveloper. The D with its leaf, the logo, the D, e and v of Black and the Q are the ManguitoDev brand: write with them, but don't use them as your mark."
MARKS = {"\u0301": "acute", "\u0300": "grave", "\u0308": "dieresis", "\u0303": "tilde", "\u0302": "circumflex", "\u030a": "ring", "\u0327": "cedilla"}
ACCENTED = "áéíóúüñÁÉÍÓÚÜÑàèìòùÀÈÌÒÙâêîôûÂÊÎÔÛäëïöÄËÏÖãõÃÕåÅçÇýÿÝŸ"
CODES = {"dotlessi": 0x131, "dotlessj": 0x237, "colonmonetary": 0x20A1, "Euro": 0x20AC, "arrowleft": 0x2190, "arrowup": 0x2191, "arrowright": 0x2192, "arrowdown": 0x2193, "minus": 0x2212, "guilsinglleft": 0x2039, "guilsinglright": 0x203A, "periodcentered": 0xB7, "mu": 0xB5, "fraction": 0x2044, "D.leaf": 0xE000, "logo": 0xE001}
FIGURES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"]
CODES |= {f"{n}.sups": [0x2070, 0xB9, 0xB2, 0xB3, 0x2074, 0x2075, 0x2076, 0x2077, 0x2078, 0x2079][i] for i, n in enumerate(FIGURES)}
CODES |= {f"{n}.subs": 0x2080 + i for i, n in enumerate(FIGURES)}
FRACTIONS = {"onequarter": ("one", "four"), "onehalf": ("one", "two"), "threequarters": ("three", "four")}
def edges(path, low=-300, high=1000, step=10):
    """The leftmost and rightmost ink at every height."""
    rows = np.arange(low, high, step)
    left, right = np.full(len(rows), np.inf), np.full(len(rows), -np.inf)
    for contour in path.contours:
        pts = []
        for r in _runs(contour):
            pts += [np.array(r[1]), np.array(r[2])] if r[0] == "line" else [_at(r[1], u) for u in np.linspace(0, 1, 14)]
        for a, b in zip(pts, pts[1:] + pts[:1]):
            y0, y1 = sorted((a[1], b[1]))
            hit = (rows >= y0) & (rows <= y1)
            if not hit.any():
                continue
            x = np.interp(rows[hit], [y0, y1], [a[0], b[0]] if a[1] <= b[1] else [b[0], a[0]]) if y1 > y0 else np.full(hit.sum(), a[0])
            left[hit], right[hit] = np.minimum(left[hit], x), np.maximum(right[hit], x)
    return left, right


def melt(*parts):
    whole = pathops.Path()
    for p in parts:
        whole = pathops.op(whole, p, pathops.PathOp.UNION)
    return whole


def cubics(path):
    """The same outline with every curve written the way Affinity and OTF expect."""
    out = pathops.Path()
    for contour in path.contours:
        here = None
        for verb, pts in contour:
            if verb == pathops.PathVerb.MOVE:
                out.moveTo(*pts[0])
            elif verb == pathops.PathVerb.LINE:
                out.lineTo(*pts[0])
            elif verb == pathops.PathVerb.QUAD:
                (cx, cy), (x, y) = pts
                out.cubicTo(here[0] + (cx - here[0]) * 2 / 3, here[1] + (cy - here[1]) * 2 / 3, x + (cx - x) * 2 / 3, y + (cy - y) * 2 / 3, x, y)
            elif verb == pathops.PathVerb.CUBIC:
                out.cubicTo(*[v for p in pts for v in p])
            here = pts[-1] if pts else here
        out.close()
    return out


def moved(path, dx=0, dy=0, sx=1, sy=1):
    return path.transform(sx, 0, 0, sy, dx, dy)


def logo():
    """The wordmark exactly as it was drawn, scaled so the D is as tall as a capital."""
    text, out, k = LOGO.read_text(), {}, CAP / 330.754
    for name, matrix, d in [("leaf", "1,0,0,1,0,0", re.search(r'id="Leaves">\s*<path d="([^"]*)"', text)[1]), ("stalk", "1,0,0,1,0,0", re.search(r'id="Leaves">\s*<path d="[^"]*"/>\s*<path d="([^"]*)"', text)[1])] + re.findall(r'<g id="(D|e|v)" transform="matrix\(([^)]*)\)">\s*<path d="([^"]*)"', text):
        path = pathops.Path()
        parse_path(d, path.getPen())
        path = pathops.simplify(path.transform(*map(float, matrix.split(","))), fix_winding=True)
        out[name] = pathops.simplify(path.transform(k, 0, 0, -k, -128.99 * k, 720.787 * k), clockwise=False)
    return out


class Weight:
    def __init__(self, name):
        self.name, self.face = name, Face(name)
        t = self.t = self.face.t
        self.air = {"|": mix(66, 30, t), "(": mix(41, 13, t), "/": mix(16, -6, t), "_": mix(104, 92, t)}
        self.air_signs = {**self.air, "|": mix(68, 42, t), "(": mix(43, 25, t), "/": mix(18, 6, t)}
        self.glyphs, self.sides, self.bases = {}, {}, {}
        for glyph, (path, left, right) in self.face.glyphs.items():
            self.glyphs[glyph], self.sides[glyph] = tidy(path), (left, right)
        self.edits()
        self.leaves()
        self.code()
        self.accents()
        self.edits()
        self.space()
        self.tabular()
        self.edits()
        self.glyphs = {name: cubics(path) for name, path in self.glyphs.items()}

    def leaves(self):
        """The D of the logo keeps its leaf; in Black, D, e and v are the logo's own drawings."""
        art = logo()
        if self.name == "Black":
            for letter, foot in (("D", 0), ("e", -7), ("v", -7)):
                b = art[letter].bounds
                self.glyphs[letter] = moved(art[letter], -b[0], foot - b[1])
        self.glyphs["D.leaf"] = melt(self.glyphs["D"], art["leaf"], art["stalk"])
        self.sides["D.leaf"], self.bases["D.leaf"] = self.sides["D"], "D"
        self.glyphs["logo"] = melt(*art.values())
        self.sides["logo"] = ("|", "/")

    def code(self):
        """Signs that programmers type in pairs, drawn as one."""
        self.pairs = {}
        for text, path in [*drawn(self.face).items(), *((text, None) for text in TIGHT)]:
            names = [NAMES.get(c, c) for c in text]
            name = "_".join(names) + ".code"
            path = path or self.join(names, touch=text == "www")
            self.glyphs[name], self.sides[name], self.pairs[text] = tidy(path), ("/", "_" if text == "!" else "/"), (names, name)

    def accents(self):
        for char in ACCENTED:
            base, mark = unicodedata.normalize("NFD", char)
            name, upper = agl.UV2AGL[ord(char)], base.isupper()
            body = self.glyphs["dotlessi" if base == "i" else base]
            b, accent = body.bounds, self.glyphs[MARKS[mark] + (".cap" if upper and MARKS[mark] != "cedilla" else "")]
            self.glyphs[name] = melt(body, moved(accent, (b[0] + b[2]) / 2))
            self.sides[name], self.bases[name] = self.sides[base], base

    def edits(self):
        """Shapes corrected by hand in Affinity win over the drawn ones."""
        file = EDITS / f"{self.name}.json"
        if file.exists():
            for glyph, d in json.loads(file.read_text()).items():
                if glyph in self.glyphs:
                    self.glyphs[glyph] = pathops.Path()
                    parse_path(d, self.glyphs[glyph].getPen())

    def space(self):
        self.width = {"space": round(mix(262, 244, self.t))}
        boxes = {g: p.bounds for g, p in self.glyphs.items()}
        for glyph, path in self.glyphs.items():
            left, right = self.sides[glyph]
            b = boxes[glyph]
            base = self.bases.get(glyph)
            box = boxes[base] if base and base != "i" else boxes["dotlessi"] if base == "i" else b
            if glyph == "fraction":
                self.width[glyph] = 80
                continue
            small = 0.62 if glyph.endswith((".sups", ".subs", ".dnom")) else 1.12 if (glyph[0].isupper() and glyph != "Euro") or glyph in ("logo",) else 1
            air = self.air if len(glyph) == 1 or glyph in self.bases or glyph.split(".")[0] in FIGURES else self.air_signs
            dx = air[left] * small - box[0]
            self.glyphs[glyph] = moved(path, dx)
            self.width[glyph] = round(air[left] * small + box[2] - box[0] + air[right] * small)

        for name, (over, under) in FRACTIONS.items():
            a, b = f"{over}.sups", f"{under}.dnom"
            self.glyphs[name] = melt(self.glyphs[a], moved(self.glyphs["fraction"], self.width[a]), moved(self.glyphs[b], self.width[a] + 80))
            self.width[name] = self.width[a] + 80 + self.width[b]

    def tabular(self):
        names = FIGURES
        wide = max(self.width[n] for n in names)
        for n in names:
            self.glyphs[n + ".tnum"] = moved(self.glyphs[n], (wide - self.width[n]) / 2)
            self.width[n + ".tnum"] = wide

    # ------------------------------------------------------------ kerning by the white between two letters
    def join(self, names, touch=False):
        """Glyphs set in a row with one even gap, or touching."""
        whole, x = None, 0
        for name in names:
            path = moved(self.glyphs[name], -self.glyphs[name].bounds[0])
            if whole is None:
                whole = path
                continue
            gap = np.min(edges(path)[0] - edges(whole)[1])
            whole = melt(whole, moved(path, -gap + (-0.05 * self.face.s if touch else mix(64, 56, self.t))))
        return whole

    def kern(self):
        letters = "abcdefghijklmnopqrstuvwxyz"
        first = [*letters, *letters.upper(), "quoteright", "quotedblright", "period", "comma", "hyphen", "parenleft", "questiondown", "guillemotleft"]
        second = [*letters, *letters.upper(), "quoteright", "quotedblright", "quoteleft", "quotedblleft", "period", "comma", "hyphen", "parenright", "question", "exclam", "guillemotright"]
        rim = {g: edges(self.glyphs[g]) for g in {*first, *second, *self.bases}}
        most, near, room = mix(230, 200, self.t), mix(44, 20, self.t), mix(46, 54, self.t)
        rows = np.arange(-300, 1000, 10)

        def white(a, b):
            low = 0
            high = CAP if a.isupper() and b.isupper() and len(a) == len(b) == 1 else X
            if a[:5] == "quote" or b[:5] == "quote":
                low, high = X, CAP
            gap = np.clip(self.width[a] - rim[a][1] + rim[b][0], None, most)
            use = (rows >= low) & (rows <= high)
            return gap[use].mean(), (self.width[a] - rim[a][1] + rim[b][0]).min()
        goal = {False: (white("n", "n")[0] + white("o", "o")[0] + white("n", "o")[0]) / 3, True: (white("H", "H")[0] + white("O", "O")[0] + white("H", "O")[0]) / 3}
        out = []
        alike = {}
        for g, base in self.bases.items():
            alike.setdefault(base, []).append(g)
        def touching(a, b, k):
            """Accented letters whose accent needs more room than their plain letter."""
            for x in [a, *alike.get(a, [])]:
                for y in [b, *alike.get(b, [])]:
                    if (x, y) != (a, b):
                        free = (self.width[x] - rim[x][1] + rim[y][0]).min() + k
                        if free < room:
                            yield x, y, round(k + min(room - free, 160))
        for a in first:
            for b in second:
                if len(a) > 1 and len(b) > 1:
                    continue
                have, tight = white(a, b)
                k = (goal[a.isupper() and b.isupper()] - have) * (0.72 if a.isupper() == b.isupper() else 0.86)
                k = max(k, near - tight, -mix(120, 130, self.t))
                k = min(k, 24)
                k = k if abs(k) >= 9 else 0
                if a in "ft" and b in "ft":
                    # two crossbars side by side: a clear gap, never a near miss
                    k = mix(46, 34, self.t) - tight
                if "hyphen" in (a, b):
                    k = max(k, mix(104, 92, self.t) - tight)
                own = {(x, y): v for x, y, v in touching(a, b, k)}
                for (x, y), v in own.items():
                    out.append(f"  pos {x} {y} {v};")
                if k:
                    for x in [a, *alike.get(a, [])]:
                        rest = [y for y in [b, *alike.get(b, [])] if (x, y) not in own]
                        if rest:
                            out.append(f"  enum pos {x} [{' '.join(rest)}] {round(k)};")
        return out

    def features(self):
        letters = "@any = [" + " ".join(g for g in self.glyphs if len(g) == 1 or g in self.bases) + "];"
        caps = "@caps = [" + " ".join(g for g in self.glyphs if (len(g) == 1 and g.isupper()) or (g in self.bases and self.bases[g].isupper())) + "];"
        fea = ["languagesystem DFLT dflt; languagesystem latn dflt; languagesystem latn ESP;", letters, caps]
        fea.append("feature calt { sub questiondown' @caps by questiondown.case; sub exclamdown' @caps by exclamdown.case; ignore sub D' e v @any; sub D' e v by D.leaf; } calt;")
        rules = []
        for text, (names, name) in sorted(self.pairs.items(), key=lambda i: -len(i[0])):
            if text == "!":
                rules.append(f"lookup c_not {{ ignore sub [@any {' '.join(FIGURES)} exclam question less parenright bracketright quotedbl quotesingle quoteright quotedblright] exclam'; sub exclam' [@any parenleft underscore] by {name}; }} c_not;")
                continue
            run = " ".join(n + "'" for n in names)
            stop = f"ignore sub @any {run}; ignore sub {run} @any; " if text == "www" else ""
            rules.append(f"lookup c_{len(rules)} {{ {stop}ignore sub {names[0]} {run}; ignore sub {run} {names[-1]}; sub {run} by {name}; }} c_{len(rules)};")
        digits = " ".join(FIGURES)
        rules.append(f"lookup c_times {{ sub [{digits}] [{digits}] x' [{digits}] by multiply; ignore sub zero x' [{digits}]; sub [{digits}] x' [{digits}] by multiply; }} c_times;")
        fea.append("feature calt {\n" + "\n".join(rules) + "\n} calt;")
        fea.append("feature case { " + " ".join(f"sub {g[:-5]} by {g};" for g in self.glyphs if g.endswith(".case")) + " } case;")
        group = lambda tail: "[" + " ".join(n + tail for n in FIGURES) + "]"
        plain, up, low, down = group(""), group(".sups"), group(".subs"), group(".dnom")
        fea.append(f"feature tnum {{ sub {plain} by {group('.tnum')}; }} tnum;")
        fea.append(f"feature sups {{ sub {plain} by {up}; }} sups;")
        fea.append(f"feature subs {{ sub {plain} by {low}; }} subs;")
        fea.append(f"feature frac {{ lookup f1 {{ sub {plain} by {up}; sub slash by fraction; }} f1; lookup f2 {{ sub [fraction {down[1:-1]}] {up}' by {down}; }} f2; }} frac;")
        fea.append(f"feature ordn {{ sub [{plain[1:-1]} period] a' by ordfeminine; sub [{plain[1:-1]} period] o' by ordmasculine; }} ordn;")
        fea.append("feature kern {\n" + "\n".join(self.kern()) + "\n} kern;")
        return "\n".join(fea)

    def export(self):
        order = [".notdef", "space", *self.glyphs]
        cmap = {32: "space", 0xA0: "space", 0xE000: "D.leaf"}
        for g in self.glyphs:
            if len(g) == 1:
                cmap[ord(g)] = g
            elif g in CODES:
                cmap[CODES[g]] = g
            elif "." not in g and "_" not in g and g in agl.AGL2UV:
                cmap[agl.AGL2UV[g]] = g
        for spacing, name in ((0xB4, "acute"), (0xA8, "dieresis"), (0x60, "grave"), (0xB8, "cedilla")):
            cmap[spacing] = name
        self.width[".notdef"] = 500
        strings, metrics = {}, {}
        for g in order:
            pen = T2CharStringPen(self.width[g], None)
            if g in self.glyphs:
                self.glyphs[g].draw(pen)
            strings[g] = pen.getCharString()
            metrics[g] = (self.width[g], round(self.glyphs[g].bounds[0]) if g in self.glyphs else 0)
        full = f"{FAMILY}-{self.name}"
        fb = FontBuilder(1000, isTTF=False)
        fb.setupGlyphOrder(order)
        fb.setupCharacterMap(cmap)
        fb.setupCFF(full, {"FullName": f"{FAMILY} {self.name}", "FamilyName": FAMILY, "Weight": self.name, "Copyright": "Copyright 2026 Daniel Hernandez.", "Notice": LICENCE.replace("á", "a")}, strings, {})
        fb.setupHorizontalMetrics(metrics)
        up, down = 1010, -270
        fb.setupHorizontalHeader(ascent=up, descent=down)
        ribbi = self.name in ("Regular", "Bold")
        names = {"familyName": FAMILY if ribbi else f"{FAMILY} {self.name}", "styleName": self.name if ribbi else "Regular", "uniqueFontIdentifier": f"{full}-0.1", "fullName": f"{FAMILY} {self.name}", "psName": full, "version": "Version 0.100",
                 "designer": "Daniel Hernández, ManguitoDev", "copyright": "Copyright 2026 Daniel Hernández. Drawn from the ManguitoDev logo.",
                 "manufacturer": "ManguitoDev", "vendorURL": HOUSE, "designerURL": HOUSE, "licenseDescription": LICENCE, "licenseInfoURL": "https://creativecommons.org/licenses/by/4.0/"}
        if not ribbi:
            names |= {"typographicFamily": FAMILY, "typographicSubfamily": self.name}
        fb.setupNameTable(names)
        bold = self.name == "Bold"
        fb.setupOS2(version=4, usWeightClass=self.face.css, sTypoAscender=up, sTypoDescender=down, sTypoLineGap=0, usWinAscent=up, usWinDescent=-down, sxHeight=X, sCapHeight=CAP, achVendID="MNGO", fsType=0, fsSelection=0x80 | (0x20 if bold else 0x40))
        fb.font["head"].macStyle = 1 if bold else 0
        fb.setupPost(underlinePosition=-110, underlineThickness=round(self.face.h))
        addOpenTypeFeaturesFromString(fb.font, self.features())
        for kind in ("otf", "woff2"):
            (HOME / kind).mkdir(exist_ok=True)
        fb.save(HOME / "otf" / f"{full}.otf")
        fb.font.flavor = "woff2"
        fb.save(HOME / "woff2" / f"{full}.woff2")
        shapes = HOME / "work"
        shapes.mkdir(exist_ok=True)
        from fontTools.pens.svgPathPen import SVGPathPen
        dump = {}
        for g, p in self.glyphs.items():
            pen = SVGPathPen(None)
            p.draw(pen)
            dump[g] = {"d": pen.getCommands(), "width": self.width[g], "code": next((c for c, n in cmap.items() if n == g), None)}
        (shapes / f"{self.name}.json").write_text(json.dumps(dump))
        return f"{full}: {len(order)} glyphs, {len(cmap)} characters, {(HOME / 'woff2' / f'{full}.woff2').stat().st_size // 1024} KB"


def one(name):
    return Weight(name).export()


if __name__ == "__main__":
    with Pool(4) as pool:
        for text in pool.imap(one, sys.argv[1:] or list(WEIGHTS)):
            print(text)
