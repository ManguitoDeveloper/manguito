# Manguito icons

252 icons drawn for this brand. Each one is a single shape on 24 × 24 and takes the colour of the text around it.

| What | Where |
|---|---|
| Every icon as .svg and as .png (512 × 512, black on a clear background) | `svg/`, `png/` |
| All of them with their names, to look at or to open in any program | `manguito-icons.svg` |
| The Affinity file | `../../affinity/manguito-icons.af`, one named curve per icon |
| For code: every icon by group | `manguito-icons.js`, used by the design system |

The landing reads `svg/` and the design system reads `manguito-icons.js`, so an icon changed here changes in both the next time they are built.

## How they are drawn
Solid shapes with the fat corners of the D, round strokes like the letters of Manguito, and cuts about 1.5 wide. Every person shares one body (`trunk` in `draw/icons.py`). No leaves: only `robot`, who is Manguibot, wears his. Every smile is a piece of one true circle (`arc` in `draw/pen.py`). A screen has two versions: `laptop` is plain, and `laptop-code` has the code brackets, always the same ones (`brackets` in `draw/icons.py`).

## Change or add one
1. Each icon is a few lines in `draw/`: `icons.py` has the ones made for the landing, and the other files say at the top what is in them. A new one also needs its name in `draw/groups.py`.
2. With the packages in `../font/requirements.txt`: `cd draw && python export.py` writes every export again.
3. For Affinity, with `../../affinity/manguito-icons.af` open in it and its MCP server on: `node affinity.mjs manguito-icons`. It empties that file, draws every icon again and saves it.

`whatsapp`, `linkedin` and `github` are our drawing of those logos. The logos belong to those companies, so use them only to link to our profiles there.
