# Printable Manguibot & Green Manguito Figurines

Multi-part, no-AMS 3D-printable collectible set of **Manguibot** (~100 mm figure height) and three **Green Manguito** crew helpers (~70 mm figure height), exported as watertight `.stl` parts and color-grouped `.3mf` build plates alongside a 15-minute tolerance calibration coupon.

All parts follow the character rules in [`DESIGN.md`](../../../DESIGN.md): floating silhouette (no legs or thrusters), mitt hands with thumbs pointing toward the body (no fingers), physical 3D dot-matrix eyes (no mouth), and intact twin leaves on every Green Manguito.

## 1. Set overview

| Model | Height | Key features |
|---|---|---|
| **Hero Manguibot** (`manguibot/`) | ~100 mm | Mango shell, keyed mitt arms, magnetic visor bay, 3 swappable dot-matrix eye faceplates (`happy`, `giggle`, `wink`), pegged stem + leaf, and floating display stand |
| **Green Manguitos** (`green-common/` + role folders) | ~70 mm | Shared Lime shell, visor bay, 2 swappable eye faceplates (`happy`, `focused`), keyed right-hand tool grip, twin leaves, mini floating stand, plus standardized crown magnet + visor/shoulder sockets |
| **Crew roles** (`green-builder/`, `green-designer/`, `green-explorer/`) | — | **Builder** (hard hat + hammer), **Designer** (beret + paint roller), **Explorer** (pith hat + torch) — hats, faceplates, and tools swap freely across all Green Manguitos |
| **Tolerance Coupon** (`tolerance-coupon/`) | 10 mm block | Quick ~15 min calibration print with `0.15 / 0.20 / 0.25 mm` keyed peg sockets, a `6 × 3 mm` magnet well, and a `4 mm` rod socket |

## 2. Quick-start tolerance calibration (`tolerance-coupon/`)

Print the calibration coupon first before committing to full figure shells.

1. Open [`tolerance-coupon/tolerance-coupon.3mf`](tolerance-coupon/tolerance-coupon.3mf) (or slice `coupon-base.stl` and `coupon-peg.stl` together) at the same layer height and filament profile you plan to use for the figures (`0.16–0.20 mm`).
2. Test the `6.0 mm` keyed D-peg in the three `5.0 mm` deep sockets marked by recessed dots along the top edge:
   - **1 dot**: `0.15 mm` per-side clearance (tight fit)
   - **2 dots**: `0.20 mm` per-side clearance (**default** across all figure sockets)
   - **3 dots**: `0.25 mm` per-side clearance (loose / forgiving fit)
3. Press-fit one `6 × 3 mm` neodymium magnet into the circular well (`6.2 mm` dia × `3.2 mm` deep) and a `4 mm` rod (or stand peg) into the `4.2 mm` dia × `6.0 mm` deep rod socket.

### Adjusting clearance if needed

- **Quickest method (no regeneration)**: If the `0.20 mm` (2-dot) socket is too tight or too loose, keep the exported files and apply `±0.05 mm` **X-Y hole compensation** (or X-Y contour compensation) in your slicer to match the 1-dot or 3-dot feel.
- **Script method (permanent regeneration)**: Update the clearance constants in [`manguibot/source/print/`](../../source/print/) (`clearance=0.20`, `FACEPLATE_CLEARANCE`, `STAND_CLEARANCE` in `build_manguibot_print.py` and `build_crew_print.py`, plus `diameter_clearance` in `hats.py`) and re-run the Blender export scripts (see [Section 8](#8-regenerating-and-verifying-with-blender)).

## 3. Recommended FDM print settings

Designed for a standard **0.4 mm nozzle** in **PLA** (recommended for crisp dot-matrix eye pixels and matte color accuracy) or **PETG**.

| Setting | Shells, arms, hats & leaves | Faceplates & visors | Stands & coupon |
|---|---|---|---|
| **Layer height** | `0.16 mm` (or `0.12 mm` for smoother curves) | `0.16 mm` | `0.20 mm` |
| **Wall loops / perimeters** | `3` walls (`>= 1.2 mm`) | `3` walls | `3–4` walls |
| **Top / bottom layers** | `5` top / `4` bottom | `5` top / `4` bottom | `5` top / `4` bottom |
| **Infill** | `15%` gyroid | `15%` gyroid | `25–30%` gyroid on `*-stand-arm` for stiffness; `15%` on bases/coupon |
| **Supports** | **Tree (auto), touching buildplate only**, `45°` overhang threshold | **None** | **None** |
| **Brim** | Outer brim (`4–5 mm`) on small stems/leaves if bed adhesion is light | None | None |

### Orientation & support notes

- Every `.stl` and `.3mf` plate is already oriented flat on `Z = 0` with `0.4–0.5 mm` bottom chamfers to limit elephant's foot.
- **Block supports inside sockets**: Do not let your slicer place support material inside horizontal `6.2 mm` magnet pockets or keyed D-sockets on `manguibot-shell`, `green-shell`, `manguibot-visor`, `green-visor`, or the hats. Add a support blocker cylinder/cube if your slicer generates unnecessary internal supports there.
- **No-AMS two-color dot-matrix faceplates**: Each faceplate prints face-up with physical raised pixels. Add a single **Pause at Height / Filament Change (`M600`)** right above the black baseplate height so the dots print in **Sun** (`#FFE22E`):
  - `manguibot-face-*`: swap from **Screen** to **Sun** at **`Z > 4.6 mm`** (pixels span `4.6–5.4 mm`).
  - `green-face-*`: swap from **Screen** to **Sun** at **`Z > 4.4 mm`** (pixels span `4.4–5.35 mm`).

## 4. Filament color mapping

Colors match the brand palette in [`DESIGN.md`](../../../DESIGN.md). The `.3mf` plates embed the hex display colors below so multi-part slicers pre-group plates cleanly.

| Plate / STL group | Brand color | Hex | Recommended filament / finish |
|---|---|---|---|
| `manguibot/manguibot-plate-mango.3mf` (`shell`, `arm-l`, `arm-r`) | **Mango** | `#F56F0B` | Matte or satin bright orange PLA |
| `green-common/green-plate-lime.3mf` (`shell`, `arm-l`, `arm-r`) | **Lime** | `#8EDB5C` | Matte or pastel lime-green PLA |
| `manguibot/manguibot-plate-screen.3mf` (`visor`, `face-*` base) | **Screen** | `#1A1B26` | Matte charcoal-black PLA (or deep navy-black) |
| `green-common/green-plate-screen.3mf` (`visor`, `face-*` base) | **Screen** | `#1A1B26` | Matte charcoal-black PLA |
| Faceplate raised eye pixels (color swap layer) | **Sun** | `#FFE22E` | Bright warm yellow PLA |
| `manguibot-stem.stl`, `green-stem.stl` | **Stem** | `#4F9A1B` | Medium leaf-green / olive-green PLA |
| `manguibot-leaf.stl`, `green-leaf-1.stl`, `green-leaf-2.stl` | **Leaf** | `#7CCB30` | Fresh grass-green PLA |
| `*-plate-stand.3mf` (`stand-base`, `stand-arm`) | **Screen** | `#1A1B26` | Matte charcoal-black PLA (or **Paper** `#FBFBF9` / **Ink** `#18181B`) |
| `green-builder/builder-hardhat.stl` | **Mango** | `#F56F0B` | Bright orange PLA |
| `green-builder/builder-hammer.stl` | **Steel / Grey** | `#8A919E` (`#555555` brand Grey) | Matte grey or silver-grey PLA |
| `green-designer/designer-beret.stl` | **Ember** | `#DD5207` | Deep burnt-orange / terracotta PLA |
| `green-designer/designer-roller.stl` | **Cream / Wood** | `#E8D5B0` (`#FFFBE8` brand Cream) | Warm cream or light wood PLA |
| `green-explorer/explorer-pith-hat.stl` | **Amber** | `#FFA216` | Warm golden-amber PLA |
| `green-explorer/explorer-torch.stl` | **Steel / Grey** | `#8A919E` (`#555555` brand Grey) | Matte grey or dark metallic PLA |
| `tolerance-coupon/tolerance-coupon.3mf` | **Mango** / **Lime** | `#F56F0B` / `#8EDB5C` | Any calibrated PLA |

## 5. Hardware BOM

### 6 × 3 mm round neodymium magnets (N35 or N52)

| Scope | Magnet pockets | Notes |
|---|---|---|
| **Hero Manguibot** (1 faceplate) | `4` | 1 in shell visor bay, 2 in visor (rear + front), 1 in faceplate |
| **Hero Manguibot** (all 3 faceplates) | `6` | Adds 1 magnet to each extra faceplate (`giggle`, `wink`) |
| **1 Green Manguito** (1 hat + 1 faceplate) | `6` | 2 in shell (visor bay + crown), 2 in visor (rear + front), 1 in faceplate, 1 in hat |
| **1 Green Manguito** (1 hat + both faceplates) | `7` | Adds 1 magnet for the second faceplate (`focused`) |
| **Complete 4-figure set** (Hero + 3 faceplates, 3 Crew + 2 faceplates each + 3 hats) | `27` | **Order a pack of 30** so you have spares for the tolerance coupon and polarity checks |

*Optional reduction*: If you prefer to glue each figure's visor permanently into its shell, omit the shell-to-visor magnet pair (`2` fewer magnets per figure).

### Floating display rod (or printable fallback)

- **4 mm clear acrylic (PMMA) rod** (1 rod per displayed figure):
  - **Hero Manguibot**: cut to **`48–50 mm`** (`6.5 mm` base socket + `34 mm` hover gap + `12 mm` shell socket = `52.5 mm` full depth; cutting slightly short leaves a clean `30–34 mm` hover gap without bottoming out).
  - **Green Manguito**: cut to **`36–39 mm`** (`5.5 mm` base socket + `24 mm` hover gap + `10 mm` shell socket = `39.5 mm` full depth).
- **Printable fallback (no hardware required)**: Every `*-plate-stand.3mf` already includes a curved rear-arm stand (`manguibot-stand-arm.stl` / `green-stand-arm.stl`) printed flat on its `0.25 mm` bottom flat. It plugs directly into `*-stand-base.stl` and the underside socket of each shell.

### Adhesive

- **Medium or gel cyanoacrylate (CA / superglue)** for seating magnets, stem, leaves, and permanent joints.

## 6. Folder & file map

```text
manguibot/3d/print/
├── README.md
├── tolerance-coupon/
│   ├── coupon-base.stl
│   ├── coupon-peg.stl
│   └── tolerance-coupon.3mf
├── manguibot/
│   ├── manguibot-shell.stl
│   ├── manguibot-arm-l.stl
│   ├── manguibot-arm-r.stl
│   ├── manguibot-visor.stl
│   ├── manguibot-face-happy.stl
│   ├── manguibot-face-giggle.stl
│   ├── manguibot-face-wink.stl
│   ├── manguibot-stem.stl
│   ├── manguibot-leaf.stl
│   ├── manguibot-stand-base.stl
│   ├── manguibot-stand-arm.stl
│   ├── manguibot-plate-mango.3mf
│   ├── manguibot-plate-screen.3mf
│   ├── manguibot-plate-green.3mf
│   └── manguibot-plate-stand.3mf
├── green-common/
│   ├── green-shell.stl
│   ├── green-arm-l.stl
│   ├── green-arm-r.stl
│   ├── green-visor.stl
│   ├── green-face-happy.stl
│   ├── green-face-focused.stl
│   ├── green-stem.stl
│   ├── green-leaf-1.stl
│   ├── green-leaf-2.stl
│   ├── green-stand-base.stl
│   ├── green-stand-arm.stl
│   ├── green-plate-lime.3mf
│   ├── green-plate-screen.3mf
│   ├── green-plate-leaves.3mf
│   └── green-plate-stand.3mf
├── green-builder/
│   ├── builder-hardhat.stl
│   ├── builder-hammer.stl
│   └── green-builder-plate.3mf
├── green-designer/
│   ├── designer-beret.stl
│   ├── designer-roller.stl
│   └── green-designer-plate.3mf
└── green-explorer/
    ├── explorer-pith-hat.stl
    ├── explorer-torch.stl
    └── green-explorer-plate.3mf
```

## 7. Step-by-step assembly guide

### Before you glue anything: magnet polarity rule

Pick **one consistent polarity convention** across the entire set so every faceplate and every Green Manguito hat swaps cleanly across all figures:

1. Mark one face of a spare reference magnet with a permanent marker (call this the **OUT** side).
2. **Shell pockets** (visor bay on all figures, plus top crown on `green-shell`): glue magnets with the **OUT** side facing **outward** (toward the viewer / sky).
3. **Visor rear pocket**: test against the shell magnet first so it **attracts** the shell, then glue.
4. **Visor front pocket**: glue with the **OUT** side facing **forward** (toward the faceplate).
5. **Faceplate & hat pockets**: test each magnet against its mating visor/crown magnet so it **attracts**, mark its back, and glue into the pocket.

### Assembling Hero Manguibot

1. **Clean & dry-fit**: Clear any support wisps from the visor bay, shoulder sockets, crown socket, and bottom stand socket. Dry-fit every keyed D-peg first.
2. **Glue magnets**: Install the `6 × 3 mm` magnets into `manguibot-shell`, `manguibot-visor` (both sides), and `manguibot-face-happy` / `giggle` / `wink` following the polarity check above.
3. **Attach arms**: Slide the keyed pegs of `manguibot-arm-l` and `manguibot-arm-r` into the left and right shoulder sockets. Verify that both mitt thumbs point inward toward the body. Add a drop of CA glue inside the sockets if the press-fit is loose.
4. **Assemble stem & leaf**: Insert the keyed peg of `manguibot-leaf` into the side socket of `manguibot-stem` with a small drop of CA glue, then glue `manguibot-stem` into the crown socket of `manguibot-shell`.
5. **Seat visor & faceplate**: Snap `manguibot-visor` into the front bay and snap your chosen faceplate (`happy`, `giggle`, or `wink`) into the visor recess.
6. **Mount on stand**: Press the `4 mm` clear acrylic rod (or the printable `manguibot-stand-arm`) into `manguibot-stand-base`, then lower `manguibot-shell` onto the top end of the rod/arm.

### Assembling a Green Manguito (Builder, Designer, Explorer)

1. **Glue magnets**: Install `6 × 3 mm` magnets into `green-shell` (visor bay + top crown), `green-visor` (both sides), `green-face-happy` / `focused`, and the role hat (`builder-hardhat`, `designer-beret`, or `explorer-pith-hat`). Double-check polarity between shells so hats and faceplates stay interchangeable across all three crew members.
2. **Attach arms**: Insert `green-arm-l` and `green-arm-r` into the shoulder sockets (thumbs pointing toward the body; `green-arm-r` carries the through-mitt tool socket). Glue if desired.
3. **Assemble stem & twin leaves**: Glue `green-leaf-1` and `green-leaf-2` onto their matching keyed side pegs on `green-stem`, then glue `green-stem` into the crown socket of `green-shell`.
4. **Seat visor, faceplate & hat**: Snap `green-visor` and a faceplate into the front bay. Lower the role hat onto the crown so the rear stem-slot notch clears the stem and both leaves without touching or bending them.
5. **Slide in the held tool**: Insert the keyed D-handle of `builder-hammer`, `designer-roller`, or `explorer-torch` into the `green-arm-r` mitt grip socket. Leave unglued if you want to swap tools between crew members.
6. **Mount on stand**: Insert the `4 mm` clear acrylic rod (or `green-stand-arm`) into `green-stand-base` and seat `green-shell` on top.

> **Display ground tip**: Per [`DESIGN.md`](../../../DESIGN.md), display Hero Manguibot on a light (**Paper** `#FBFBF9`), **Lime** (`#8EDB5C`), or dark (**Screen** `#1A1B26`) surface—never on orange. Display Green Manguitos on **Paper** or **Screen** (never on Lime or orange).

## 8. Regenerating and verifying with Blender

All geometry is generated deterministically from [`manguibot/3d/blender/`](../blender/) (read-only) using headless **Blender 5.3** scripts under [`manguibot/source/print/`](../../source/print/). Run commands from the repository root:

```bash
blender --factory-startup -b -P manguibot/source/print/coupon.py
blender --factory-startup -b -P manguibot/source/print/build_manguibot_print.py
blender --factory-startup -b -P manguibot/source/print/build_crew_print.py
blender --factory-startup -b -P manguibot/source/print/verify_print.py
```

`verify_print.py` imports every exported `.stl` and `.3mf` mesh and fails if any part has open edges, non-manifold edges, inverted normals, or fails to sit on `Z = 0`. You can also pass optional arguments to render multi-angle inspection images or save an assembled inspection `.blend` file:

```bash
blender --factory-startup -b -P manguibot/source/print/verify_print.py -- --renders <output-dir> --demo-blend <inspection.blend>
```
