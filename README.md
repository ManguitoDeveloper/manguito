# Manguito

The brand of ManguitoDev, which is Daniel Hernández: a logo, a typeface, an icon pack, a mascot called Manguibot, and the pages that use them. Everything is here with the scripts and source files that make it, so you can look around, take it apart and see how it was built.

<p align="center">
<picture>
  <source media="(prefers-reduced-motion: reduce) and (max-width: 767px) and (prefers-color-scheme: dark)" srcset="online/github-profile/assets/hello-still-phone-dark.en.webp">
  <source media="(prefers-reduced-motion: reduce) and (max-width: 767px)" srcset="online/github-profile/assets/hello-still-phone-light.en.webp">
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="online/github-profile/assets/hello-still-dark.en.webp">
  <source media="(prefers-reduced-motion: reduce)" srcset="online/github-profile/assets/hello-still-light.en.webp">
  <source media="(max-width: 767px) and (prefers-color-scheme: dark)" srcset="online/github-profile/assets/hello-phone-dark.en.webp">
  <source media="(max-width: 767px)" srcset="online/github-profile/assets/hello-phone-light.en.webp">
  <source media="(prefers-color-scheme: dark)" srcset="online/github-profile/assets/hello-dark.en.webp">
  <img src="online/github-profile/assets/hello-light.en.webp" width="792" alt="Manguibot, an orange mango robot, beside the words: Hello there! I'm Daniel. You know what you need, and I know how to make it: the app, the server and everything that keeps it running.">
</picture>
</p>

## Look without installing

The pictures and videos show right here on GitHub. The pages are .html files, which GitHub shows as code: download or clone the repo and open them with a double click.

| To see | Open |
|---|---|
| Manguibot in pictures and video | [`manguibot/pictures/README.md`](manguibot/pictures/README.md) |
| Manguibot moving, live | [`manguibot/demo/index.html`](manguibot/demo/index.html) |
| The landing page | [live](https://manguito-dev.com), or [`landing/index.html`](landing/index.html) |
| The brandbook | [`brandbook/index.html`](brandbook/index.html), or the [PDF](brandbook/manguito-brandbook.pdf) |
| The design system | [`design-system/index.html`](design-system/index.html), or the [PDF](design-system/manguito-design-system.pdf) |
| The icons | [`brand/icons/manguito-icons.svg`](brand/icons/manguito-icons.svg) |
| The typeface | [`brand/font/index.html`](brand/font/index.html) |
| The footer credit | [`online/site-credit/demo.html`](online/site-credit/demo.html) |

## The folders

| Folder | What is in it |
|---|---|
| [`brand/`](brand/README.md) | The logo and avatars, the Manguito typeface, the icons, the patterns, the drawings for a terminal and how the brand sounds |
| [`manguibot/`](manguibot/README.md) | The mascot: his pictures and videos, his 3D files, the web demo, the package for your app and the scripts that make them |
| [`brandbook/`](brandbook/README.md) | The rules of the brand as slides, and the pieces ready to use: cards, papers, posts, stickers and mockups |
| [`design-system/`](design-system/README.md) | The parts of every page in plain HTML and CSS, with a Storybook workbench |
| [`landing/`](landing/README.md) | The portfolio page |
| [`online/`](online/README.md) | The GitHub profile and banners, and the footer credit |
| [`resume/`](resume/README.md) | The CV in English and Spanish, built from Markdown |
| [`tools/`](tools/README.md) | Scripts that more than one folder uses |
| [`affinity/`](affinity/README.md) | The files to edit in Affinity |

## Install, build and check

You need Node 22.13 or newer, pnpm 11.9.0 (`package.json` pins it), Google Chrome, and Python 3.9 to 3.14 with the packages in `brand/font/requirements.txt`. [Which version gives which files](brand/font/README.md#python).

```sh
pnpm install
python3 -m venv brand/font/.venv && brand/font/.venv/bin/pip install -r brand/font/requirements.txt
pnpm build
pnpm check
```

On Windows, the line that makes the Python environment is `py -m venv brand\font\.venv` and then `brand\font\.venv\Scripts\pip install -r brand\font\requirements.txt`.

- `pnpm build` makes the hero of the landing, the Manguibot demo and package, the landing, the design system and the brandbook, in that order. It writes over the built files in the repo.
- `pnpm check` opens every part of the design system and fails if one looks different, has an accessibility problem or doesn't fit. It's for macOS: its pictures were made there, drawing with Metal, so on another system they can't be compared.
- The build and the check look for Chrome where macOS puts it. Anywhere else, set `CHROME` to yours. Everything here has only been run on macOS.

The font, the icons, the CV and the other pieces build on their own. Each folder's README says how.

## Blender and Affinity

The Blender files are in `manguibot/3d/blender/`, made with Blender 5.3.1. The models the pages load are in `manguibot/3d/glb/`, most under the same name. The scripts that make them are in `manguibot/source/`, `landing/line/scripts/` and `brandbook/src/mockups/`.

| File | What it holds |
|---|---|
| `manguibot.blend` | Manguibot, rigged and animated |
| `manguibot-holding-things.blend` | Him with each thing in his hands, nine poses |
| `green-manguito.blend` | A little green manguito, with the same rig |
| `logo-d.blend`, `logo-d-first.blend` | The D with its stem and leaf, and the first D |
| `his-things.blend`, `desk.blend`, `toolbox.blend`, `pull-cord.blend` | What he holds, his desk, his toolbox and the handle of the pull cord |
| `production-line.blend` | The machines of the production line on the landing |
| `mockups.blend` | The cards, papers and pens of the brandbook |

The Affinity files (.af) are in [`affinity/`](affinity/README.md). The two big ones, `manguito-brandbook.af` and `manguito-design-system.af`, are on the [Releases page](https://github.com/ManguitoDeveloper/manguito/releases).

## Licence

The code, the typeface, the icons and the brand don't share one licence, so read [`LICENSE.md`](LICENSE.md) before you use anything.
