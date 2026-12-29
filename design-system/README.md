# Manguito design system

The parts every Manguito page is built from, in plain HTML and CSS. Colours, text sizes, spacing and [how the words sound](../brand/voice/VOICE.md) come from the [brandbook](../brandbook/README.md). The words in the parts are the ones on the landing: `src/page.js` reads them from `../landing/src/content.js`, so after a change there, run `pnpm build` here.

| What | Where |
|---|---|
| Two files a page needs | `dist/fonts.css` and `dist/manguito.css`. Keep [`THIRD-PARTY.txt`](THIRD-PARTY.txt) with them: it has the licences of the fonts inside |
| Workbench: try every part and its states | `pnpm storybook`, then http://localhost:6016 |
| Slide show for the browser (one file, works offline) | `index.html` |
| Slides | `manguito-design-system.pdf` |

## Use a part
```html
<link rel="stylesheet" href="fonts.css">
<link rel="stylesheet" href="manguito.css">
<body data-ground="paper">
  <a class="mg-button" data-kind="main" href="#contact">Send it to Daniel</a>
</body>
```
One word of a big title, or a short greeting on a card, can be written by hand: `<h2 class="mg-title">So, what's the <i class="mg-hand">idea</i>?</h2>`. Never in small text.

A short answer (`mg-note`) is `good`, `bad`, `careful` or `info`, always with its icon, and its colour is `--mg-good`, `--mg-bad`, `--mg-careful` or `--mg-info` on every ground.

`data-ground` is `paper`, `lime`, `mango` or `screen`. It works on any element and sets every colour inside it. The HTML of each part is in its Storybook page, under "Show code".

## Icons
The 252 [Manguito icons](../brand/icons/README.md) are on the "Icons" page of Storybook, by group. In code: `icon("send")` from `src/parts/icon.js`. In plain HTML, paste the inside of a file from `../brand/icons/svg/` in `<svg class="mg-icon" viewBox="0 0 24 24" aria-hidden="true">`: it takes the size and the colour of the text next to it.

## Manguitos
Manguibot's crew, one picture for each job: twelve clear squares of 900 px in `../brandbook/assets/crew/`, on the "Manguitos" page of Storybook. They go beside a step or a row that names the same job, at 320, 200 or 120 px, on Paper or Screen, because Mango hides their orange tools. Under 120 px, use an icon. They never take Manguibot's place, and nobody changes their colour. In Spanish and English their names are the ones in `../landing/line/src/content.js`.
```html
<img src="crew/builds.webp" alt="" width="200" height="200">
```
`node ../manguibot/source/crew/crew.mjs` takes the pictures again.

## The credit on other sites
The credit at the foot of the sites Daniel makes, on the "Credit on other sites" page of Storybook: the D, which turns into Manguibot when someone points at it, and beside it "Hecho por", his name and three links. Its code is in [`../online/site-credit/`](../online/site-credit/README.md), because it goes on pages that don't use this system. Never on Mango.

## Change or add a part
1. HTML in `src/parts/`, looks in `src/parts.css`, shared values in `src/tokens.css`. Its page goes in a `src/*.stories.js`, its slide in `src/slides.mjs`.
2. `pnpm install` once at the top of the repo, then `pnpm build` here writes `dist/`, the slide show and the PDF. The PDF needs Google Chrome and the Python packages in `../brand/font/requirements.txt` (set `PYTHON` to the Python that has them).
3. `pnpm check` opens every part on a computer, on a phone and on the four grounds. It fails on accessibility problems, text that doesn't fit, buttons under 44 px and anything that looks different from `pictures/`. `pnpm check card` looks at the parts with "card" in their name only. It also checks the brand rules in `rules.mjs`: no letter spacing on Manguito text, one word by hand per title and never under 24 px, spacing in `parts.css` from the `--mg-*` steps, lines of 75 characters at most, and 1.5 times more space above a title than below it. Spacing breaks that exist today are listed there one by one, so only new ones fail. A few parts have their own limit for line length or title space, also listed in `rules.mjs`.
4. If the new look is the one you want, `pnpm check --accept` keeps it.

Everything runs on this computer. Storybook is open source (MIT), with its usage reports turned off.
