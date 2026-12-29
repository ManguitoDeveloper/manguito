"""Builds manguibot-holding-things.blend: Manguibot with each thing in his hands, one frame per pose, from the numbers of ../../../landing/src/things.js (node manguibot/source/things/poses.mjs writes them to poses.json).
Run: Blender -b manguibot/3d/blender/manguibot.blend -P manguibot/source/things/poses.py -- [folder for pictures]
He keeps his own arms: only his joints turn. The mascot's own file is never saved, only a copy."""
import bpy, json, math, os, sys
from mathutils import Matrix, Quaternion, Vector
HERE = os.path.dirname(os.path.abspath(__file__)); HOME = os.path.dirname(HERE); D = json.load(open(f"{HERE}/poses.json")); s = bpy.context.scene
rig = bpy.data.objects["Mascot_Rig"]; SEG = ["", "_Mid", "_Low", "_Fore", "_Wrist", "_Hand"]; MESH = Matrix.Rotation(math.radians(-90), 4, "X")
with bpy.data.libraries.load(f"{HOME}/../3d/blender/his-things.blend") as (src, dst): dst.objects = [n for n in src.objects if n not in ("cam",) and not n.startswith("l")]
box = bpy.data.collections.new("Things"); s.collection.children.link(box)
for o in dst.objects: box.objects.link(o)
things = {o.name: o for o in dst.objects if not o.parent}
for a in list(s.timeline_markers): s.timeline_markers.remove(a)
def both_hands():
    """The mascot's file only has the closing shapes on his right hand, moved by the rig. Here each hand gets its own, and the pose moves them."""
    r, l = (bpy.data.objects[f"Mascot_Arm_{x}"] for x in "RL"); keys = r.data.shape_keys; keys.animation_data_clear(); flip = l.matrix_world.inverted() @ Matrix.Diagonal((-1, 1, 1, 1)) @ r.matrix_world
    for k in keys.key_blocks:
        new = l.shape_key_add(name=k.name, from_mix=False)
        for a, b in zip(new.data, k.data): a.co = flip @ b.co
both_hands()
act = bpy.data.actions.new("Holding_things"); rig.animation_data.action = bpy.data.actions["Pose_neutral"]; s.frame_set(1)
rest = {b.name: b.matrix_basis.copy() for b in rig.pose.bones}; rig.animation_data.action = act
if act.slots: rig.animation_data.action_slot = act.slots[0]
def turn(x, y, z): return Matrix.Rotation(x, 4, "X") @ Matrix.Rotation(y, 4, "Y") @ Matrix.Rotation(z, 4, "Z")
def key(o, path, f, **k): o.keyframe_insert(path, frame=f, **k)
for n, p in enumerate(D):
    f = n * 24 + 1; s.timeline_markers.new(p["name"], frame=f)
    for b in rig.pose.bones: b.rotation_mode = "QUATERNION"; b.matrix_basis = rest[b.name]
    root = rig.pose.bones["Root"]; root.matrix_basis = root.matrix_basis @ (root.bone.matrix_local.inverted() @ Matrix.Rotation(p["turn"], 4, "Z") @ root.bone.matrix_local)
    for side, arm in p["arms"].items():
        for k, g in enumerate(SEG):
            b = rig.pose.bones[f"Arm_{side}{g}"]; local = b.parent.bone.matrix_local.inverted() @ b.bone.matrix_local; at = Vector(arm["at"]) if k == 0 else local.translation
            b.matrix_basis = local.inverted() @ Matrix.LocRotScale(at, Quaternion((arm["turns"][k][3], *arm["turns"][k][:3])), Vector((arm["big"],) * 3) if k == 0 else Vector((1, 1, 1)))
    for side in "LR":
        for name, amount in zip(("Curl", "Tuck", "Grip"), p["arms"].get(side, {}).get("fingers", (0, 0, 0))): k = bpy.data.objects[f"Mascot_Arm_{side}"].data.shape_keys.key_blocks[name]; k.value = amount; key(k, "value", f)
    for b in rig.pose.bones: key(b, "location", f); key(b, "rotation_quaternion", f); key(b, "scale", f)
    bpy.context.view_layer.update(); body = rig.matrix_world @ rig.pose.bones["Body"].matrix
    for name, o in things.items():
        t = p["things"].get(name); o.rotation_mode = "QUATERNION"
        if t: o.matrix_world = body @ Matrix.Translation(t["at"]) @ turn(*t["turn"]) @ Matrix.Scale(t["big"], 4) @ MESH
        for path in ("location", "rotation_quaternion", "scale"): key(o, path, f)
        for q in (o, *o.children): q.hide_render = q.hide_viewport = not t; key(q, "hide_render", f); key(q, "hide_viewport", f)
s.frame_start, s.frame_end = 1, (len(D) - 1) * 24 + 1; s.frame_set(1)
out = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
bpy.ops.wm.save_as_mainfile(filepath=f"{HOME}/../3d/blender/manguibot-holding-things.blend", copy=True, compress=True)
if out:
    r = s.render; r.use_stamp_filename = False; r.film_transparent = True; r.resolution_x = r.resolution_y = 700; r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"
    for n, p in enumerate(D): s.frame_set(n * 24 + 1); r.filepath = f"{out[0]}/{p['name']}.png"; bpy.ops.render.render(write_still=True)
