"""Types real text through the built fonts and checks what comes out."""
import sys
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.areaPen import AreaPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.ttLib import TTFont

bad = 0


def extents(font):
    for glyph in range(1, font.face.glyph_count):
        if font.glyph_to_string(glyph) == "space":
            continue
        box = font.get_glyph_extents(glyph)
        yield (0, min(box.width, -box.height)) if box else (0, 0)


SPANISH = "áéíóúüñÁÉÍÓÚÜÑ¿¡«»“”‘’ªº°–—…·€$₡%&@#0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.,:;!?()[]{}/\\|+-−=×÷<>*'\""
for file in sorted((Path(__file__).parent / "otf").glob("*.otf")):
    font = hb.Font(hb.Face(hb.Blob.from_file_path(str(file))))

    def typed(text, **on):
        buf = hb.Buffer()
        buf.add_str(text)
        buf.guess_segment_properties()
        hb.shape(font, buf, on)
        return [font.glyph_to_string(i.codepoint) for i in buf.glyph_infos], sum(p.x_advance for p in buf.glyph_positions)

    def expect(label, ok):
        global bad
        if not ok:
            bad += 1
            print(file.stem, "FAILS:", label)

    expect("every Spanish character exists", ".notdef" not in typed(SPANISH)[0])
    expect("Dev gets its leaf", typed("Dev")[0] == ["D.leaf", "e", "v"] and typed("ManguitoDev.")[0][8] == "D.leaf")
    expect("no other D does", "D.leaf" not in typed("Device Devolver Daniel DEV De")[0])
    expect("raised ¿ before a capital", typed("¿Qué ¿qué")[0][0] == "questiondown.case" and typed("¿qué")[0][0] == "questiondown")
    expect("fi, ff and tt stay separate letters", typed("fi ff tt")[0] == ["f", "i", "space", "f", "f", "space", "t", "t"])
    expect("fractions", typed("1/2", frac=True)[0] == ["one.sups", "fraction", "two.dnom"] and typed("15/16", frac=True)[0] == ["one.sups", "five.sups", "fraction", "one.dnom", "six.dnom"])
    expect("ordinals", typed("1a 2o", ordn=True)[0] == ["one", "ordfeminine", "space", "two", "ordmasculine"])
    expect("small numbers", typed("2", sups=True)[0] == ["two.sups"] and typed("2", subs=True)[0] == ["two.subs"])
    expect("raised dash for capitals", typed("-", case=True)[0] == ["hyphen.case"])
    expect("code arrows", typed("a -> b => c")[0][2] == "hyphen_greater.code" and typed("=>")[0] == ["equal_greater.code"])
    expect("comparisons", typed("a !== b === c")[0][2] == "exclam_equal_equal.code" and typed("!=")[0] == ["exclam_equal.code"])
    expect("long rows stay plain", not [g for g in typed("====== ----- ////// ****")[0] if g.endswith(".code")])
    expect("1920x1080", typed("1920x1080")[0][4] == "multiply" and typed("0x12")[0][1] == "x" and typed("3x4")[0][1] == "multiply")
    expect("logic words", typed("a && b || !c")[0][2] == "ampersand_ampersand.code" and "bar_bar.code" in typed("a || b")[0] and typed("!c")[0][0] == "exclam.code" and typed("!(")[0][0] == "exclam.code")
    expect("a normal ! stays", not [g for g in typed("¡Hola! Sí!Ya hola!) !! <!doctype")[0] if g == "exclam.code"])
    expect("www", typed("www.a")[0][0] == "w_w_w.code" and typed("wwww")[0] == ["w"] * 4)
    expect("no letter is empty or broken", all(b - a > 5 for a, b in extents(font)))
    expect("table figures share a width", len({typed(c, tnum=True)[1] for c in "0123456789"}) == 1)
    expect("Tó is kerned like To", typed("Tó")[1] == typed("To")[1] < typed("To", kern=False)[1])
    expect("decomposed ñ", typed("n\u0303")[0] == ["ntilde"])


def measured(glyphs, name):
    area, box = AreaPen(glyphs), BoundsPen(glyphs)
    glyphs[name].draw(area)
    glyphs[name].draw(box)
    return abs(area.value), *(box.bounds or (0, 0, 0, 0))


# a stroke lost in one weight: every glyph must sit between its lighter and bolder neighbours
WEIGHTS = ["ExtraLight", "Light", "Regular", "Medium", "SemiBold", "Bold", "ExtraBold", "Black"]
family = [TTFont(Path(__file__).parent / "otf" / f"Manguito-{w}.otf") for w in WEIGHTS]
drawn = [f.getGlyphSet() for f in family]
for name in family[0].getGlyphOrder():
    sizes = [measured(g, name) for g in drawn]
    for n in range(1, 7):
        around = [(a + b) / 2 for a, b in zip(sizes[n - 1], sizes[n + 1])]
        if any(abs(a - b) > 22 for a, b in zip(sizes[n][1:], around[1:])) or abs(sizes[n][0] - around[0]) > 0.12 * around[0]:
            bad += 1
            print(f"{WEIGHTS[n]}: {name} does not match its neighbours")
print("all good" if not bad else f"{bad} failed")
sys.exit(bool(bad))
