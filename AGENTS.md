# Notes for coding agents

Manguito is the brand of ManguitoDev: the logo, the Manguito typeface, the icons, the mascot Manguibot, the brandbook, the design system, the landing page and the credit line for other sites. The repo is public, so anyone reads what you write here.

Keep private names, client names, home-folder paths, emails, accounts and secrets out of every file, comment and commit message.

## Where things live

| Source | Builds | Command |
|---|---|---|
| `brandbook/src/` | `brandbook/index.html`, `brandbook/manguito-brandbook.pdf` | `pnpm -C brandbook build` |
| `design-system/src/` | `design-system/dist/`, `design-system/index.html`, `design-system/manguito-design-system.pdf` | `pnpm -C design-system build` |
| `landing/src/`, `landing/line/` | `landing/index.html`, `landing/assets/line.js` | `pnpm -C landing build` |
| `manguibot/source/hero/` | the hero that the landing uses | `pnpm -C manguibot/source/hero build` |
| `manguibot/demo/` | the demo and `manguibot/demo/package/` | `pnpm -C manguibot/demo build` |
| `brand/icons/draw/` | `brand/icons/svg/`, `brand/icons/png/`, `manguito-icons.svg`, `manguito-icons.js` | `cd brand/icons/draw && python export.py` |
| `brand/font/src/` | `brand/font/otf/`, `brand/font/woff2/` | `cd brand/font && .venv/bin/python src/build.py` |
| `online/site-credit/` | `manguito-credit.js`, the snippets, `files/` | `cd online/site-credit && node build.mjs` |

`pnpm install` runs once at the top. `pnpm build` at the top builds the hero, the demo, the landing, the design system and the brandbook, in that order. `pnpm check` runs the design system check.

`landing/server/` is source with no build: the small server that books calls. `pnpm -C landing serve` tries it on this computer without booking anything, and `pnpm -C landing test` runs its tests. It fills `landing/out/`, which git ignores.

## Rules

- Edit the sources. Never edit the built files in the table by hand, and rebuild after a change.
- `pnpm check --accept` only when the new look is the one you want. It keeps the current pictures as the ones to compare against.
- The landing's words live in `landing/src/content.js` as `t("English", "Español")`. The brandbook and the design system read the words they share with it from there. Their own text is in their `src/` folders.
- The Turnstile secret lives only in Cloudflare or in an ignored `.dev.vars`, never in the repo.
- A new part of the landing goes into the design system in the same change, and it is compared with the real part.
- `pnpm check` in the design system also enforces five rules:
  - no letter-spacing on Manguito text;
  - one handwritten word per title, and none under 24 px;
  - margins, padding and gaps in `design-system/src/parts.css` only from the ten steps in `design-system/src/tokens.css`;
  - 75 characters per line at most in reading text;
  - space above a title at least 1.5 times the space below it.

  Some parts that already existed have their own limits, listed in `design-system/rules.mjs`. Don't add one to make a new part pass.
- Two checks must not run at the same time, because both write the same folders.
- Affinity: the scripts empty the open file and redraw it. Before a run, check whether someone changed that file by hand, because those changes are lost. Run one Affinity script at a time.
- Check slides at 1280, 1440, 1724, 1920 and 2560 px wide, and the PDF.
- Check pages at 1440 and 1920 px wide, and on phones at 390x844 and 360x640.
- Any picture or model with Manguibot or a green manguito: look at each character alone. Use a big picture on plain ground, from several sides, with a close-up of each hand and what it holds. Check for missing parts, natural arms, each hand on the correct arm, each thumb on the correct side (toward his body, except with palms up) and the item really held. A sheet with several characters is not proof.
- How things look is in [`DESIGN.md`](DESIGN.md). How things sound is in [`brand/voice/VOICE.md`](brand/voice/VOICE.md).
