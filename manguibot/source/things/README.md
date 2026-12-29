# What he holds and works at

The scripts that build his things in Blender. Each writes its .blend in `../../3d/blender/` and, when the pages need it, its .glb in `../../3d/glb/`.

| Script | What it does |
|---|---|
| `build_desk.py` | Builds his desk |
| `headset.py` | The headset on its stand, part of the desk |
| `look_desk.py` | Photographs him at the desk |
| `build_toolbox.py` | Builds his red toolbox, with a lid and a handle that move |
| `build_cord.py` | Builds the handle of the pull cord on the landing |
| `look_cord.py` | Photographs that handle on its cord |
| `build_props.py` | Builds what goes in his hands: megaphone, clipboard, agenda and pencil, phone and CV |
| `poses.mjs` | Writes `poses.json`, how he holds each thing, from the numbers of the landing |
| `poses.py` | Builds `manguibot-holding-things.blend` from those numbers |

The command for each Blender script is at the top of the file.

## Daniel's own desk

The desk on the page, made after photos of the real one.

- Varnished pine with knots, on a black steel frame
- A wide black mat with a sewn edge, a 75 % keyboard in greys with a knob, four coloured arrows and a game pad for a space bar
- A curved black monitor on one arm, with a grey mango on its back
- A thin black laptop with a mango in colour on the lid
- A headset with leather cushions, a pink line, steel sliders and the same grey mango, on an all black stand (`headset.py`)
- A graphite mouse with a high back, a wing for the thumb and two steel wheels, and a white mug with the D

Build, from the top of the repo: `Blender -b --factory-startup --python manguibot/source/things/build_desk.py`, then `node manguibot/source/shrink.mjs "$PWD/manguibot/3d/glb/desk.glb"`, then `pnpm build` in `landing/`. The wood is drawn by the script; no photo is used.
