"""Writes index.html and the specimen for Affinity: the page that shows the family: weights, glyph map and OpenType features."""
import json
import unicodedata
import zipfile
from pathlib import Path

HOME = Path(__file__).resolve().parent.parent
WEIGHTS = {"ExtraLight": 200, "Light": 300, "Regular": 400, "Medium": 500, "SemiBold": 600, "Bold": 700, "ExtraBold": 800, "Black": 900}
ORDER = ["Mayúsculas", "Mayúsculas con acento", "Minúsculas", "Minúsculas con acento", "Números", "Puntuación", "Símbolos", "Monedas", "Matemáticas", "Fracciones", "Superíndices y subíndices", "Flechas", "Logo"]


def group(c):
    kind, code = unicodedata.category(c), ord(c)
    if code >= 0xE000:
        return "Logo"
    if c in "ªº©®™°¶§†‡¦@&%‰#^`´¨¸ˆ˚˜":
        return "Símbolos"
    if kind in ("Lu", "Ll") and c != "µ":
        return ("Mayúsculas" if kind == "Lu" else "Minúsculas") + ("" if c.isascii() else " con acento")
    if kind == "No":
        return "Fracciones" if c in "¼½¾" else "Superíndices y subíndices"
    if 0x2190 <= code <= 0x2193:
        return "Flechas"
    return {"Nd": "Números", "Sc": "Monedas", "Sm": "Matemáticas"}.get(kind, "Matemáticas" if c in "/µ-" and c != "-" else "Puntuación")


glyphs = json.loads((HOME / "work" / "Black.json").read_text())
found = {name: [] for name in ORDER}
key = lambda c: (unicodedata.numeric(c, 0) if c not in "¼½¾" and unicodedata.category(c) == "No" else 0, unicodedata.normalize("NFD", c), c)
raised = lambda c: ord(c) >= 0x2080 and unicodedata.category(c) == "No"
for c in sorted((chr(g["code"]) for g in glyphs.values() if g["code"]), key=lambda c: (raised(c), *key(c))):
    found[group(c)].append(c)
faces = "\n".join(f"@font-face{{font-family:Manguito;font-weight:{w};src:url(woff2/Manguito-{n}.woff2)}}" for n, w in WEIGHTS.items())
page = (HOME / "src" / "page.html").read_text()
(HOME / "work" / "sheet.html").write_text((HOME / "src" / "sheet.html").read_text().replace("/*FACES*/", faces).replace("/*GROUPS*/", json.dumps([[n, c] for n, c in found.items() if c], ensure_ascii=False)))
page = page.replace("/*FACES*/", faces).replace("/*GROUPS*/", json.dumps([[n, c] for n, c in found.items() if c], ensure_ascii=False))
(HOME / "index.html").write_text(page)
with zipfile.ZipFile(HOME / "Manguito.zip", "w", zipfile.ZIP_DEFLATED) as pack:
    for n in WEIGHTS:
        pack.write(HOME / "otf" / f"Manguito-{n}.otf", f"Manguito/Manguito-{n}.otf")
    pack.write(HOME / "LICENSE.txt", "Manguito/LICENSE.txt")
print({n: len(c) for n, c in found.items()})
