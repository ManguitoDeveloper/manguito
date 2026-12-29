# Banners for the public repos

One script draws three pictures for a repo, in the look of the landing: the big word, Manguibot and a card with the name, one line and the tools.

| File | Size | Where it goes |
|---|---|---|
| `<repo>/banner.webp` | 1280 × 480, drawn at 1.5 | top of the README |
| `<repo>/banner-phone.webp` | 800 × 780 (960 when he goes under the word or the logos), drawn at 1.5 | the same place, on a phone |
| `<repo>/social.png` | 1280 × 640, under 1 MB | the repo's Settings, Social preview |

## Draw them
From this folder. It needs Chrome, and Python with Pillow (`PYTHON=/path/to/python` if it isn't the usual one).

```sh
node make.mjs                 # all the ones in repos.mjs
node make.mjs pokecode-herdr  # only one
node make.mjs my-repo --word MAPS --name "My repo" --line "What it does, in one sentence." --tools react,node-js,map --world lime --him wave
```

- `--word`: the big letters. Up to 8 fit well. In `repos.mjs`, `"MCA-\nTRACKER"` sets them in two lines.
- In `repos.mjs` only: `clear: true` keeps him from covering the word, `logos: true` puts EcomExperts, Wyze and our logo in place of the word (`lockup.mjs`), `logos: "school"` does the same with UJAP and EAUJAP, and `art` puts a drawing of `logos/` before the tools.
- The logos in `logos/` (EcomExperts, Wyze, UJAP, EAUJAP and Mareep) belong to their owners and are there only to say who the project was for; Mareep, a Pokémon, is there to say what PokeCode is.
- `--tools`: a logo of `../../../landing/logos` or a drawing of `../../../brand/icons/svg`, by file name. Up to 7.
- `--world`: `lime`, `night` or `paper`, the three pages of the landing.
- `--him`: a file of `../bots`. `node ../src/bots.mjs giggle` photographs another state (add its second to `POSES` first).

To keep a banner, write it in `repos.mjs`. The line comes from the repo's own README or from the landing, never made up.

## Put one in a README
Copy the two `banner` files to `docs/` in the repo:

```html
<picture>
  <source media="(max-width: 767px)" srcset="docs/banner-phone.webp">
  <img src="docs/banner.webp" width="100%" alt="PokeCode. An extension for Herdr that turns your coding agents into characters walking on a map.">
</picture>
```

The corners are clear, so the same picture works on GitHub's light and dark pages.

## In Affinity
`node ../affinity/boards.mjs && node ../affinity/push.mjs banners`, with Affinity open and its MCP server on, writes `manguito-banners.af` in `../../../affinity/`: one artboard per picture, every piece named, text as curves.
