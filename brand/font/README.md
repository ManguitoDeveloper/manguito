# Manguito

The ManguitoDev typeface: eight weights (ExtraLight 200 to Black 900), 240 characters, full Spanish and western European. Open `index.html` to see the weights, the glyph map and the OpenType features.

Its rules come from the D, e and v of the logo: small lowercase next to the capitals, strokes that end in true circles, and letters made of circles with stems growing out of them (o a b c d e g p q share one circle; n m h r u w y one arch). Corners are soft, like the D. a, l and t end in a small curl. In Black, D, e and v are the logo's own drawings. The Q is Manguibot seen from the side: an O that swells into the tip of the mango. Every outline is drawn by `src/letters.py`.

| Feature | Tag | Default |
| --- | --- | --- |
| The D of "Dev" gets its leaf (also in ManguitoDev; no other word) | `calt` | on |
| ¿ ¡ rise before a capital | `calt` | on |
| 43 code ligatures, with the four words below: `->` `=>` `!==` `>=` `</>` `//` `www`… and 1920x1080 with a real × | `calt` | on |
| Logic operators as small words: `&&` AND, `\|\|` OR, `^^` XOR, `!` before a word NOT | `calt` | on |
| Dashes, guillemets and ¿ ¡ for all-capitals text | `case` | off |
| Equal-width figures, fractions, ordinals, superscript, subscript | `tnum` `frac` `ordn` `sups` `subs` | off |

The D with its leaf is U+E000 and the whole logo is U+E001.

## Build

```sh
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt   # in brand/font
.venv/bin/python src/build.py   # otf/*.otf and woff2/*.woff2, about 25 seconds
.venv/bin/python check.py       # types real Spanish through every weight
.venv/bin/python src/page.py    # index.html and Manguito.zip
```

## Python

`requirements.txt` installs on Python 3.9 to 3.14. The scripts are tested on 3.9 and 3.14, on macOS.

The files in the repo were made with Python 3.9, skia-pathops 0.8.0.post2 and numpy 2.0.2, so build with 3.9 to get them exactly. The eight weights of Manguito come out the same on 3.14. Python 3.14 needs skia-pathops 0.9.2, which writes the curves of Manguito Hand and of the icons with other points: the widths and features stay, and the shapes differ by less than a pixel. From 3.13, which needs numpy 2.3, `brand/patterns/svg/icons.svg` can place its stickers differently.

## Licence

Manguito is shared under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): use it, share it and change it, and credit it once. The D with its leaf, the logo, the D, e and v of Black and the Q are the ManguitoDev brand: write with them, but don't use them as your mark. [`LICENSE.txt`](LICENSE.txt) has the whole note, with the credit line to copy. Every file says it inside too (name fields 13 and 14, from `LICENCE` in `src/build.py`), and it can be embedded without limits.

## Manguito Hand

`woff2/ManguitoHand.woff2` and `hand/ManguitoHand.ttf`: one word written by hand inside a big title ("So, what's the *idea*?"). Type any word in English or Spanish; the letters join by themselves. Set it at 90% of the size of the Manguito around it (`font-size: .9em`): its small letters are drawn taller, so at the same size it looks bigger than the rest of the title.

One word for each title, or a short greeting on a card. Only in big titles and stickers, never in small text, the logo or the papers. Leave more room between lines (1.16): its loops and tails are long.

"Hello" and "Hola", with the capital, are drawn in one stroke: the H turns into the next letter, and in "Hello there" the o runs on into the t. Type them as always; it happens by itself (`calt`), and every other word stays as it was.

It is [Borel](https://github.com/RosaWagner/Borel) by Rosalie Wagner, made thicker. So this file, unlike Manguito, is free for anyone to use and change under the SIL Open Font License (`hand/OFL.txt`, which has to travel with it). For that reason it has none of Manguito's own letters inside. `.venv/bin/python hand/build.py` makes it again (needs `skia-pathops`).

## Edit by hand in Affinity

1. With Affinity open and its MCP server on: `.venv/bin/python src/page.py && .venv/bin/python affinity/board.py && node affinity/push.mjs`. It opens a new document with two workbenches: **Presentación**, the specimen, and **Letras**, a layer per weight with one named curve per letter.
2. Move points in **Letras** and keep the names. Presentación is redrawn from the font each time, so changes made there stay only in that document. `node affinity/push.mjs show` repaints only Presentación in the open `../../affinity/manguito-font.af` and leaves your letters alone.
3. `node affinity/pull.mjs` writes only the letters you changed to `edits/`, then build again. Accents follow the letter they are made of.
