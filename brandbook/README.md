# Manguito brandbook

One source, three outputs. Chapters: logo, uses, palette, voice, font (with text sizes), spacing, mascot, movement, patterns, print, online and things.

| Output | File |
|---|---|
| Slide show for the browser (one file, works offline) | `index.html` |
| Slides | `manguito-brandbook.pdf`, 79 pages of 1920 x 1080 |
| Affinity | `manguito-brandbook.af`, one artboard per slide, on the [Releases page](https://github.com/ManguitoDeveloper/manguito/releases) |
| Logo versions, ready to use | `../brand/logo/svg/` |
| Quote, scope, invoice, receipt, letter and proposal | `papers/`, one HTML each |
| Business cards (85 x 55 mm), postcards (150 x 100 mm) and thanks card (150 x 100 mm), all with 3 mm of bleed | `cards/`, ready for the print shop |
| Posts and profile banner | `posts/` |
| Email signature: Manguibot wakes up from the D, waves once and stays leaning, beside the name in Manguito Black | `signature/` |
| Stickers, each one alone | `stickers/png/`, and as shapes in `stickers/svg/` under the same name. Inside each svg, the hidden layer `cut-line` is the line for the blade. `phone`, `wave`, `thumbs-up` and `salute` are 3D pictures, so their svg is only that line |
| Sticker sheets to print: an A6 sheet and a round one of 60 mm | `stickers/print-pdf/`. Page one is the picture and page two the line for the blade. The sheet's line alone is `stickers/svg/sticker-sheet-cut.svg` |
| The 46 bold stickers, drawn in `src/bold.mjs` with the words in Spanish and English: an A4 sheet per language (`sticker-sheet-bold-es.pdf`, `sticker-sheet-bold-en.pdf`), and each one alone with the others | `stickers/print-pdf/`. `node pieces.mjs stickers` cuts them, `python src/mockups/pack.py` places them on the sheets and on the laptop |
| The laptop full of stickers | `mockups/laptop.webp`. `python src/mockups/lid.py`, then `blender -b --python src/mockups/laptop.py` |
| Four patterns that repeat without a seam: eyes, crowd, words and icons, a strip of manguitos, the crowd with nothing behind it, and his eyes on their own | `../brand/patterns/svg/*.svg`, `../brand/patterns/svg/eyes/` |
| Mockups | `mockups/`. The cards, the papers and the pens with patterns are made in `../manguibot/3d/blender/mockups.blend`; the desk, the wall, the box, the backpack, the bottle, the keychains and the pens are pictures made elsewhere, and `src/mockups/scenes.py` never writes over them |

Cards, papers, posts and patterns each have their Affinity file in [`affinity/`](../affinity/README.md), every figure its own group.

![Every sticker](stickers/all-stickers.png)

`assets/` holds what the slides need. The pictures of Manguibot to use are in [`manguibot/pictures/`](../manguibot/pictures/README.md).

## Fill in a paper
1. Open it in the browser, for example `papers/invoice.html`. The buttons on top change the language and the paper (A4 or US Letter, and it remembers which), add or remove rows, switch between USDT and USD, start over (press again to undo), save ink (all black), and print or save a PDF.
2. Click any text to change it. Move the mouse over the page and a thin line shows what can be changed. Hours, stages and totals add up on their own. When the rows get to the end of the page, everything moves a little closer so it still fits on one: about 11 rows on a quote, 13 on an invoice and 20 on a receipt in A4, two fewer in US Letter.
3. The blank lines (tax ID, bank and address) are filled in once. They stay in that browser only and never go in this repo.

The names, jobs and amounts on the papers are invented. The signature is `signature/signature-en.html` and `-es.html`: open it, select all, copy, and paste it in the settings of the mail app. `signature/signature-views-*.html` shows it on a computer and on a phone. His part is `signature-him.gif`, which plays once, and `signature-him.png` is the still one to use where a GIF won't do. `node pieces.mjs signature` keeps the GIF it finds, and needs the Python packages in `../brand/font/requirements.txt` even then. Add `--again` to film it again; that also needs the packages of `../manguibot/demo` and `../landing` installed.

## Print something
The four ink numbers of every colour are on the slide "Colours for print" and in `src/print.json`. They're for coated paper, with the profile Coated FOGRA39 that comes inside Affinity. `python print-colours.py` works them out again after a colour changes, or for the profile a printer sends: give it the file as the first argument. The PDFs made here are in screen colours, so send the numbers with them and ask for a test print. There are no Pantone numbers: the printer finds the closest ones with a swatch book.

## Change or add something
1. Add or edit a slide in `src/slides.mjs`. Colours live in `src/colors.mjs`, looks in `src/style.css`. A new chapter also goes in `CHAPTERS`. The chapter Movement is in `src/motion.mjs` and `src/motion.css`: it reads its times from the code of the design system, the mascot and the landing, and the build stops if one is gone. Its examples move in the slide show and stand still in the PDF. The colours for good, bad, careful and info come from `../design-system/src/tokens.css`, and the build stops if one is hard to read.
2. `pnpm install` once at the top of the repo, then `pnpm build` here writes the slide show and the PDF. The PDF needs Google Chrome and the Python packages in `../brand/font/requirements.txt` (set `PYTHON` to the Python that has them).
3. For Affinity, with `manguito-brandbook.af` (from the Releases page, saved in `../affinity/`) open in it and its MCP server on: `python affinity/shapes.py && node affinity/push.mjs`, with the same Python packages. It empties that file, draws every slide again and saves, so changes made in it by hand are lost.

### The pieces and their pictures
The papers are in `src/papers.mjs`, the cards, postcards, posts, banner and signature in `src/pieces.mjs`, his face for print in `src/face.mjs`, the stickers in `src/stickers.mjs`, and their slides in `src/applied.mjs`. After a change, in this order:
1. `python ../brand/patterns/draw.py`, only if a pattern changed, and then `python scenes.py`, which draws the eyes in small dots and the concert of the postcard with the same manguitos.
2. `node pieces.mjs` writes the papers, cards, posts and stickers, and their pictures for the slides. It takes a name to do only some: `papers`, `cards`, `social`, `signature` or `affinity`. It works out the cut line of each sticker, and it stops if one would be cut in two parts, if two are closer than 2 mm on the sheet, or if one is closer than 3 mm to its edge.
3. `/Applications/Blender.app/Contents/MacOS/Blender -b --python src/mockups/scenes.py` photographs the cards, the papers and the pens with patterns again, in about a minute (after `node pieces.mjs patterns`). It also saves the `.blend`, so changes made in it by hand are lost.
4. `pnpm build`.
5. For their Affinity files: `node pieces.mjs affinity && python affinity/shapes.py pieces && node affinity/pieces.mjs`. Add names to both to do only some: `cards`, `paperwork`, `social` or `patterns`. It never writes over a file that is already there: close it and move it away first.

The slide show runs on reveal.js (MIT). Arrow keys, Home and End move, F is full screen, a swipe works on phones. Its frame and buttons are in `src/player.css` and `src/page.js`. Slides use the class `sheet`, because reveal.js already uses `slide`.

In Affinity the text is already curves, so no font has to be installed.

The avatars come from `../brand/logo/avatars` (`node build.mjs` there also writes `assets/avatars/`).

Manguibot's pictures come from `../manguibot/demo/package/`, photographed on a clear background.

The twelve manguitos in `assets/crew/` come from the production line of the landing, each with their hat and tool: `node ../manguibot/source/crew/crew.mjs` takes the pictures again, and with a name after it only that one. Their names are the ones on the landing (`../landing/line/src/content.js`).

The words by hand are in Manguito Hand (`../brand/font/woff2/ManguitoHand.woff2`), which comes from Borel, by Rosalie Wagner; its licence is `../brand/font/hand/OFL.txt`. One word in each title, or a short greeting on a card, like "Greetings from" on the postcard. Only in big titles and on stickers, and never in the papers.

Nunito Sans and Maple Mono are open fonts; their licences are in `assets/fonts/`.

The words on the slides come from the landing (`../landing/src/content.js`), and the build stops if a quoted line is no longer there. How they should sound is in `../brand/voice/VOICE.md`, with a short version in the chapter Voice.
