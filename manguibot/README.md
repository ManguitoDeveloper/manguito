# Manguibot

The mascot: a mango robot with a screen for a face, who floats.

| Folder | What is in it |
|---|---|
| [`pictures/`](pictures/README.md) | Stills of him and of the green manguitos, ready to use: PNG and WebP<br><img src="pictures/webp/desk/at-desk-front.webp" width="320" alt="Manguibot at his desk, seen from the front"> |
| `videos/` | Every movement as a short loop: MP4 on white and transparent WebM. The [pictures page](pictures/README.md) lists them |
| `3d/` | `blender/` has every Blender file of the brand, listed in the [main README](../README.md#blender-and-affinity). `glb/` has the models the pages load |
| `3d/print/` | [Five figures to print, paint and put together](3d/print/README.md)<br><img src="3d/print/pictures/manguibot.png" width="160" alt="The printed Manguibot on his base"> <img src="3d/print/pictures/designer.png" width="160" alt="The Designer with a red beret and a paint roller"> |
| `demo/` | `index.html`: every movement he has, the green manguitos and the crowd |
| `demo/package/` | The folder you copy into your own app. [How to use it](demo/package/README.md) |
| `source/body/` | The Blender scripts that shape, rig and animate him |
| `source/crew/` | The little green manguitos, his helpers: two leaves, rounder and shorter<br><img src="pictures/webp/helpers/crowd.webp" width="320" alt="A crowd of little green manguitos with their hats and tools"> |
| `source/things/` | [What he holds and works at](source/things/README.md): his desk, his red toolbox, the handle of the pull cord and what goes in his hands<br><img src="pictures/webp/objects/toolbox-open.webp" width="160" alt="The red toolbox with its lid open"> <img src="pictures/webp/objects/pull-cord.webp" width="100" alt="The handle of the pull cord"> <img src="pictures/webp/holding/holds-cv.webp" width="160" alt="Manguibot holding up a CV"> |
| `source/morph/` | The D turning into Manguibot and back. [Watch it](videos/mp4/morph/d-to-manguibot-and-back.mp4) |
| `source/hero/` | The opening of the landing |
| `source/print/` | The scripts that build the printable figures and their two pages. [How to run them](3d/print/README.md#build-them-again) |

`source/` also has the scripts that take the pictures, film the videos and pack the .glb files.

## Build the demo and the package

Run `pnpm install` once at the top of the repo, then `pnpm build` in `manguibot/demo/`.

`node manguibot/source/crew/crew.mjs` photographs the twelve manguitos of the production line, each with their hat and tool, into `brandbook/assets/crew/`.

## The controls in manguibot.blend

- On `Mascot_Rig`, custom properties: `screen_size` (0 leaves the coat empty), `screen_module` (1 is the loose module with its grey shell), `screen_light` and `coat_hollow`. The defaults are his normal look. Made by `source/body/shell.py`. On the web the same controls are `mascot.shell`.
- He floats, and never stands or hops. `float_on` (0 puts him on the ground), `float_lift` (keyed in each action: 0 is his normal height, -1 the ground) and `float_still` (1 stops the drift). Made by `source/body/float.py`. On the web it is `demo/src/float.js`, with the same height and drift, plus the lean and the arms that trail.
- `hand_grip` closes his right hand around a bar that crosses his palm, with the thumb over it. Made by `source/body/grip_shape.py`. On the web `mascot.hands.grip` turns the wrist for it.
- `face_off` turns the screen off like an old TV (0 on, 1 off), and the actions `State_Off` and `State_On` use it. Made by `source/body/tv.py`. On the web: `mascot.play("off")`, `mascot.play("on")` or `mascot.shell.power`.

`green-manguito.blend` is made from his file by `source/crew/build_manguito.py`.

In `manguibot-holding-things.blend` the poses are one every 24 frames, with their names on the timeline. The numbers come from the landing: `node manguibot/source/things/poses.mjs` writes them down and `source/things/poses.py` builds the file. It is a copy, so his own file never changes.

## The D and the morph

The morph has no .blend of its own. `source/morph/bake_fields.py` measures the D and the mascot, and the page flows from one to the other. The D comes from the hero's page (`source/morph/logo-letter.mjs`), with its colours and lights.

The hero of the landing is built by `source/hero/build.mjs`, which takes `source/hero/original/portfolio-hero.html` and changes only the stem, the leaf, the colours of the D and the sound. Don't edit the built part by hand. `source/hero/original/` keeps the first hero. The opening sound is `source/hero/assets/splash-sound.m4a`, also packed inside the page.

Opened on their own, `source/hero/hero.part.html` and `source/hero/original/portfolio-hero.html` load GSAP and three.js from jsDelivr and the Inter font from Google Fonts. The finished landing loads none of them from there.

The Blender command for each step is at the top of `source/hero/swap_leaf.py`, `source/morph/bake_fields.py` and `source/things/build_cord.py`.
