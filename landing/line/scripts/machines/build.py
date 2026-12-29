"""All the machines of the line in one file. Run: /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python scripts/machines/build.py -- <folder>
Writes machines.glb in that folder and manguibot/3d/blender/production-line.blend; then node ../../manguibot/source/shrink.mjs "<folder>/machines.glb" makes the small one that goes into assets."""
import importlib, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.dont_write_bytecode = True
sys.path.insert(0, HERE)
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
import shapes

out = sys.argv[sys.argv.index("--") + 1]
shapes.made["pine"], = [shapes.borrowed("pine")[0]()]
shapes.made["pine"].scale(960, 576)
shapes.made["pine"].pack()
shapes.repeats()
for batch in ("belts", "cabinets", "gates", "stage", "small"):
    if os.path.exists(f"{HERE}/{batch}.py"):
        importlib.import_module(batch).build()
total = {}
for name, key, n in shapes.made["count"]:
    total.setdefault(name, []).append((key, n))
for name, parts in total.items():
    print("TRIS", name, sum(n for _, n in parts), " ".join(f"{k}:{n}" for k, n in parts))
print("ALL", sum(n for _, _, n in shapes.made["count"]))
bpy.context.view_layer.update()
undo = shapes.pack()
bpy.ops.export_scene.gltf(filepath=f"{out}/machines.glb", export_format="GLB", export_yup=True, use_selection=True, export_apply=False, export_animations=False, export_extras=True, export_image_format="WEBP", export_image_quality=80)
print("GLB", os.path.getsize(f"{out}/machines.glb"))
undo()
shapes.unfold()
shapes.painted(open(f"{HERE}/../../src/machines.js").read())
shapes.lined_up()
[setattr(sp.params, "directory", b"//") for sc in bpy.data.screens for a in sc.areas for sp in a.spaces if sp.type == "FILE_BROWSER" and sp.params]
bpy.ops.wm.save_as_mainfile(filepath=f"{HERE}/../../../../manguibot/3d/blender/production-line.blend", compress=True)
