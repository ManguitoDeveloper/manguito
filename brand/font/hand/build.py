"""Manguito Hand: Borel by Rosalie Wagner, made as thick and as tall as Manguito, for one word in a big title."""
import math
import os
import unicodedata
from fontTools import subset
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.misc.roundTools import otRound
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.scaleUpem import scale_upem
from pathops import LineCap, LineJoin, Path, PathVerb, op, PathOp

HERE = os.path.dirname(os.path.abspath(__file__))
SIZE, GROW = 0.92, 45  # its small letters and capitals end as high as those of Manguito ExtraBold
TIGHT = {"G": -60, "T": -50}  # the capitals stand far from the script without this
STEM, THIN = 131, 122
GAP = 370
FOOT = (532.5, 240)
THERE = 559 + GAP
JOINED = """
languagesystem DFLT dflt;
languagesystem latn dflt;
@letter = [{letters}];
@o = [o.fina o.fina.cv01 o.fina.cv02 o.fina.cv03];
@e = [e.fina e.fina.cv01 e.fina.cv02 e.fina.cv03];
@a = [a.fina a.fina.cv01 a.fina.cv02 a.fina.cv03];
lookup helloH {{ sub H by H.hello; }} helloH;
lookup helloE {{ sub e.init by e.hello; }} helloE;
lookup holaH {{ sub H by H.hola; }} holaH;
lookup thereO {{ sub @o by o.there; }} thereO;
lookup thereSpace {{ sub [space uni00A0] by space.there; }} thereSpace;
lookup thereT {{ sub t.init by t.there; }} thereT;
feature calt {{
    lookup words {{
        ignore sub @letter H' e.init l.medi.cv01 l.medi.cv01 @o;
        ignore sub @letter H' o.init l.medi.cv02 @a;
        sub H' lookup helloH e.init' lookup helloE l.medi.cv01 l.medi.cv01 @o;
        sub H' lookup holaH o.init l.medi.cv02 @a;
    }} words;
    lookup two {{
        sub H.hello e.hello l.medi.cv01 l.medi.cv01 @o' lookup thereO [space uni00A0]' lookup thereSpace t.init' lookup thereT h e r.medi.cv01 @e;
    }} two;
}} calt;
"""

shared = TTFont(os.path.join(HERE, "../otf/Manguito-ExtraBold.otf"))
font = TTFont(os.path.join(HERE, "Borel-Regular.ttf"))
options = subset.Options(layout_features=["*"], name_IDs=["*"], notdef_outline=True, hinting=False, glyph_names=True)
cut = subset.Subsetter(options)
cut.populate(unicodes=[c for c in shared.getBestCmap() if c < 0xE000])
cut.subset(font)
scale_upem(font, round(1000 * SIZE))
font["head"].unitsPerEm = 1000

glyphs, table = font.getGlyphSet(), font["glyf"]
drawn = {}
for name in font.getGlyphOrder():
    path = Path()
    glyphs[name].draw(path.getPen(glyphSet=glyphs))
    if not len(list(path.segments)):
        continue
    path.simplify(fix_winding=True)
    edge = Path(path)
    edge.stroke(GROW, LineCap.ROUND_CAP, LineJoin.ROUND_JOIN, 4)
    edge.convertConicsToQuads(0.2)
    whole = op(path, edge, PathOp.UNION, fix_winding=True)
    pen = TTGlyphPen(None)
    whole.draw(Cu2QuPen(pen, 0.6, reverse_direction=False))
    drawn[name] = pen.glyph()
for name, glyph in drawn.items():
    width, _ = font["hmtx"][name]
    table[name] = glyph
    glyph.recalcBounds(table)
    font["hmtx"][name] = (width + TIGHT.get(name, 0), glyph.xMin)



def stretch(curve, a, b):
    def split(points, u, keep):
        rows = [points]
        while len(rows[-1]) > 1:
            rows.append([tuple(p[k] + (q[k] - p[k]) * u for k in (0, 1)) for p, q in zip(rows[-1], rows[-1][1:])])
        return [row[0] for row in rows] if keep == "first" else [row[-1] for row in rows[::-1]]

    return split(split(curve, b, "first"), a / b, "last")


def bend(curve, end):
    sign = 1 if end == 0 else -1
    p, q, r = (curve[abs(end - i)] for i in range(3))
    hx, hy, bx, by = q[0] - p[0], q[1] - p[1], r[0] - q[0], r[1] - q[1]
    length = math.hypot(hx, hy)
    return (sign * hx / length, sign * hy / length), sign * 2 / 3 * (hx * by - hy * bx) / length**3


def stroke(start, *curves, last=STEM):
    pieces, here = [], start
    for first, second, end in curves:
        whole = [here, first, second, end]
        pieces += [stretch(whole, i / 4, (i + 1) / 4) for i in range(4)]
        here = end

    def half(i):
        u = i / len(pieces)
        return (STEM + (last - STEM) * u * u * (3 - 2 * u)) / 2

    def side(piece, i, way):
        ends = []
        for end, width in ((0, half(i)), (3, half(i + 1))):
            (x, y), curving = bend(piece, end)
            at = (piece[end][0] - way * y * width, piece[end][1] + way * x * width)
            handle = piece[1 if end == 0 else 2]
            ends.append((at, tuple(at[k] + (handle[k] - piece[end][k]) * (1 - way * curving * width) for k in (0, 1))))
        return [ends[0][0], ends[0][1], ends[1][1], ends[1][0]]

    left = [side(piece, i, 1) for i, piece in enumerate(pieces)]
    right = [side(piece, i, -1)[::-1] for i, piece in enumerate(pieces)][::-1]
    path = Path()
    path.moveTo(*left[0][0])

    def cap(centre, outward, width):
        (cx, cy), (x, y), k = centre, outward, 0.5523
        def at(along, across):
            return cx + (x * along - y * across) * width, cy + (y * along + x * across) * width
        path.cubicTo(*at(k, 1), *at(1, k), *at(1, 0))
        path.cubicTo(*at(1, -k), *at(k, -1), *at(0, -1))

    for curve in left:
        path.cubicTo(*curve[1], *curve[2], *curve[3])
    cap(pieces[-1][3], bend(pieces[-1], 3)[0], half(len(pieces)))
    for curve in right:
        path.cubicTo(*curve[1], *curve[2], *curve[3])
    cap(start, tuple(-v for v in bend(pieces[0], 0)[0]), half(0))
    path.close()
    return path


def box(left, bottom, right, top):
    path = Path()
    path.moveTo(left, bottom)
    for point in ((right, bottom), (right, top), (left, top)):
        path.lineTo(*point)
    path.close()
    return path


def letter(name):
    path = Path()
    glyphs[name].draw(path.getPen(glyphSet=glyphs))
    return path


def add(name, path, width):
    pen = TTGlyphPen(None)
    path.draw(Cu2QuPen(pen, 0.6, reverse_direction=False))
    glyph = pen.glyph()
    font.setGlyphOrder(font.getGlyphOrder() + [name])
    table.glyphOrder = font.getGlyphOrder()
    table.glyphs[name] = glyph
    glyph.recalcBounds(table)
    font["hmtx"][name] = (width, getattr(glyph, "xMin", 0))
    font["GDEF"].table.GlyphClassDef.classDefs[name] = 1


def joined(name, take, away, line, width):
    part = letter(take)
    if away:
        part = op(part, box(*away), PathOp.DIFFERENCE, fix_winding=True)
    if line:
        part = op(part, line, PathOp.UNION, fix_winding=True)
    add(name, part, width)


def calls(node):
    if isinstance(node, list):
        for item in node:
            yield from calls(item)
    elif hasattr(node, "__dict__"):
        if hasattr(node, "LookupListIndex") and hasattr(node, "SequenceIndex"):
            yield node
        for value in vars(node).values():
            yield from calls(value)


def reach(text):
    other = TTFont()
    other.setGlyphOrder(font.getGlyphOrder())
    other["name"] = newTable("name")
    addOpenTypeFeaturesFromString(other, text)
    mine, theirs = other["GSUB"].table, font["GSUB"].table
    first = len(theirs.LookupList.Lookup)
    for lookup in mine.LookupList.Lookup:
        for call in calls(lookup.SubTable):
            call.LookupListIndex += first
    theirs.LookupList.Lookup += mine.LookupList.Lookup
    theirs.LookupList.LookupCount = len(theirs.LookupList.Lookup)
    words = next(r.Feature for r in mine.FeatureList.FeatureRecord if r.FeatureTag == "calt")
    for record in theirs.FeatureList.FeatureRecord:
        if record.FeatureTag == "calt":
            record.Feature.LookupListIndex += [first + i for i in words.LookupListIndex]
            record.Feature.LookupCount = len(record.Feature.LookupListIndex)


glyphs = font.getGlyphSet()
for name, to, width, last in (
    ("H.hello", (((532.5, 75), (575, 30), (640, 30)), ((683, 30), (722, 46), (766, 65))), 667, THIN),
    ("H.hola", (((532.5, 72), (572, 29), (642, 29)), ((716, 29), (770, 86), (792, 158))), 717, STEM),
):
    turn = stroke(FOOT, ((532.5, 210), (532.5, 180), (532.5, 150)), *to, last=last)
    joined(name, "H", (440, -100, 640, FOOT[1]), turn, width)
joined("e.hello", "e.init", (-60, -60, 60, 140), None, 407)
bridge = stroke((430, 337), ((585, 316), (THERE + 132, 365), (THERE + 132, 590)), last=129)
joined("o.there", "o.medi.cv01", None, bridge, 559)
joined("t.there", "t.medi.cv02", (-300, -100, 67, 800), None, 259)
add("space.there", Path(), GAP)
typed = {name for code, name in font.getBestCmap().items() if unicodedata.category(chr(code)).startswith("L")}
reach(JOINED.format(letters=" ".join(n for n in font.getGlyphOrder() if n.split(".")[0] in typed)))


def drop(tag):
    table = font["GSUB"].table
    keep = [i for i, r in enumerate(table.FeatureList.FeatureRecord) if r.FeatureTag != tag]
    moved = {old: new for new, old in enumerate(keep)}
    table.FeatureList.FeatureRecord = [table.FeatureList.FeatureRecord[i] for i in keep]
    table.FeatureList.FeatureCount = len(keep)
    for script in table.ScriptList.ScriptRecord:
        for system in [script.Script.DefaultLangSys, *(r.LangSys for r in script.Script.LangSysRecord)]:
            if system:
                system.FeatureIndex = [moved[i] for i in system.FeatureIndex if i in moved]


for key in ("ascent", "descent", "lineGap"):
    setattr(font["hhea"], key, getattr(shared["hhea"], key))
for key in ("sTypoAscender", "sTypoDescender", "sTypoLineGap", "usWinAscent", "usWinDescent"):
    setattr(font["OS/2"], key, getattr(shared["OS/2"], key))
font["OS/2"].usWeightClass = 800
label = {0: "Copyright 2023 The Borel Project Authors (https://github.com/RosaWagner/Borel). Changes copyright 2026 Daniel Hernández.",
         1: "Manguito Hand", 2: "Regular", 3: "Manguito Hand 1.0", 4: "Manguito Hand", 5: "Version 1.000", 6: "ManguitoHand-Regular",
         9: "Rosalie Wagner; changed by Daniel Hernández", 10: "Borel, thicker, to stand next to Manguito."}
for record in list(font["name"].names):
    if record.nameID in label or record.nameID in (16, 17, 25):
        font["name"].removeNames(nameID=record.nameID)
for key, text in label.items():
    font["name"].setName(text, key, 3, 1, 0x409)
    font["name"].setName(text, key, 1, 0, 0) if text.isascii() else None
font.flavor = "woff2"
font.save(os.path.join(HERE, "../woff2/ManguitoHand.woff2"))
font.flavor = None
drop("isol")  # with it, Affinity stops joining the letters; browsers never use it for Latin
font.save(os.path.join(HERE, "ManguitoHand.ttf"))
print(len(drawn), "glyphs", os.path.getsize(os.path.join(HERE, "../woff2/ManguitoHand.woff2")) // 1024, "KB")
