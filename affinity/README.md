# Affinity files

Everything to edit by hand in [Affinity](https://www.affinity.studio). The scripts that draw them talk to the app through its MCP server: see [`tools/`](../tools/README.md#affinity).

| File | What it holds | Script that draws it |
|---|---|---|
| `manguito-logo.af` | The logo, drawn by hand, and the avatars | `brand/logo/avatars/affinity.mjs` adds the avatars |
| `manguito-font.af` | The specimen and every letter of Manguito | `brand/font/affinity/push.mjs`. The specimen is drawn again each time, so changes made to it by hand are lost |
| `manguito-icons.af` | Every icon, one named curve each | `brand/icons/affinity.mjs`. It empties the file first, so changes made by hand are lost |
| `manguito-patterns.af` | The patterns, every figure its own group | `brandbook/affinity/pieces.mjs`. It never writes over a file that is there |
| `manguito-cards.af` | Business cards, postcards and thanks card | `brandbook/affinity/pieces.mjs`, the same way |
| `manguito-paperwork.af` | Quote, scope, invoice, receipt, letter and proposal | `brandbook/affinity/pieces.mjs`, the same way |
| `manguito-social.af` | Posts, profile banner and stickers | `brandbook/affinity/pieces.mjs`, the same way |
| `manguito-banners.af` | The banners of the public repos | `online/github-profile/affinity/push.mjs`. Changes made by hand are lost |
| `manguito-profile.af` | The pictures of the GitHub profile | `online/github-profile/affinity/push.mjs`. Changes made by hand are lost |
| `manguito-brandbook.af` | The brandbook, one artboard per slide | `brandbook/affinity/push.mjs`. It empties the file first, so changes made by hand are lost |
| `manguito-design-system.af` | The parts and screens of the design system | No script here draws it |

The last two are big, so they come from the [Releases page](https://github.com/ManguitoDeveloper/manguito/releases). Save them in this folder.

## Fonts

The text in cards, paperwork, social, banners and profile is real text, so install these fonts before you open them: Manguito (`brand/font/otf/`), Manguito Hand (`brand/font/hand/ManguitoHand.ttf`), [Nunito Sans](https://fonts.google.com/specimen/Nunito+Sans) and [Maple Mono](https://github.com/subframe7536/maple-font) SemiBold. If one is missing, Affinity shows another font in its place.
