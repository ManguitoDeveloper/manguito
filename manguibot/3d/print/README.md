# Printable figures

Five figures to print, paint and put together. Every part is a separate `.stl` file, in millimetres.

| Figure | Tall, without the leaf | Parts | What is special |
|---|---|---|---|
| **Manguibot** | about 105 mm | 18 | Star eyes, and three more faces |
| **Bookend** | about 140 mm | 13 | Leans on your books. Flat bottom, no base, and a room inside for weight |
| **Builder** | about 86 mm | 20 | Hard hat and hammer |
| **Designer** | about 86 mm | 20 | Beret and paint roller |
| **Explorer** | about 86 mm | 20 | Hat with a band, and a torch |

## Start here

1. Open [`assembly.html`](assembly.html) in your browser. It takes each figure apart and puts it together, step by step.
2. Open [`shopping-and-paint.html`](shopping-and-paint.html) for the shopping list, the light, the paint and the print settings.
3. Print the [test block](tolerance-coupon/) first. The socket with two dots is the same fit as the figures.

| Folder | What is in it |
|---|---|
| `parts/` | One folder per figure |
| `videos/` | One assembly video per figure |
| `pictures/` | One picture per figure |
| `print-check.md` | Every thin spot the mesh check found, part by part |
| `tolerance-coupon/` | A small block that shows how tight your printer makes the joints |

## What the parts are

| File | What it is |
|---|---|
| `body` | The body, with sockets for everything else |
| `arm-l`, `arm-r` | The arms, to paint apart and glue |
| `screen` | The black front of the face, with a hole for each dot of the eyes |
| `dots` | The clear eyes. They go in from behind and let the light through |
| `screen-back` | Closes the screen. The lights shine in through its two round windows |
| `screen-smile` and `dots-smile`, and the same with `heart` or `wink` | More faces. Magnets hold the screen, so they swap |
| `stem`, `leaf` | The stem and its leaf, or two leaves on the crew |
| `hat`, `belt`, `tool` | Only on the crew. The hat has a round seat inside, shaped to his head for the glue, and a hole for the stem |
| `neck` | Holds him up, and hides the cable from the base to the lights |
| `base`, `plate`, `lid` | The stand with room for the battery and the switch, its name plate, and the lid with two screws. The bookend has only a `lid`: his battery and switch go in his body |
| `key` | The hidden button. On the base it is a flat piece level with the back wall. On the bookend it is the tip of his tail |

## Before you print

Nobody has sliced or printed these yet. A mesh check read every part: all are closed, in one piece, and fit a 220 x 220 x 250 mm bed. It isn't a clean pass:

- **4 thin walls**, all where two parts meet: Bookend `body` (25 mm² of surface), Builder `tool` (17 mm² of surface), Designer `tool` (17 mm² of surface), Explorer `tool` (9 mm² of surface).
- **Supports**: 92 of the 96 parts are likely to need them.
- **No flat side** on the clear eyes, the Bookend's `stem` and Manguibot's `arm-r`: give them a brim.
- **Tight joints**: the parts are drawn with 0.06 to 0.4 mm of room. Whether they fit depends on your printer, so print the test block first.
- **The light and its button**: on the drawings every part slides into place, and the button can move 3.6 mm where the switch needs about 2.5 mm. That uses one maker's drawing of the switch. Measure yours, and try the light on the table before you print a base.

Every spot, with its size, is in [`print-check.md`](print-check.md).

Colours are in [`DESIGN.md`](../../../DESIGN.md).

## Build them again

The figures are cut from Manguibot's own model and from the manguitos of the landing's production line. You need Python 3.12, Node and Chrome, and `ffmpeg` for the videos. From the top of the repo, after `pnpm install`:

```bash
python3 -m venv manguibot/source/print/.venv
manguibot/source/print/.venv/bin/pip install -r manguibot/source/print/requirements.txt
node manguibot/source/print/make.mjs
node manguibot/source/print/page/film.mjs
```

`make.mjs` takes one or more names to build only those: `rock` (Manguibot), `bookend`, `builds`, `designs` and `explores`. It takes about 3 minutes per figure and up to 4 GB of memory.

| Script | What it does |
|---|---|
| `shapes.mjs` | Saves the shapes in their poses to `work/`, which Git ignores |
| `figure.py`, `hats.py`, `base.py` | Shape the figure, its screen, hat, leaves and base |
| `parts.py` | Cuts it into parts, with the room each joint needs |
| `export.py` | Lays each part for the printer and writes the `.stl` |
| `gaps.py` | Measures the room between the parts |
| `page.py`, `page/` | Make the two pages and the videos |
| `picture.py` | Takes a picture in Blender |
| `coupon.py` | Makes the test block in Blender |
