"""Makes the little green manguito out of the mascot: shorter, rounder, not ripe yet, with two leaves. The mascot's own file is only read.
He keeps the whole skeleton and every state (Pose_*, State_*), so he can do whatever the mascot does.
Run: Blender --factory-startup -b manguibot/3d/blender/manguibot.blend -P manguibot/source/crew/build_manguito.py"""
import bpy, math, os
from mathutils import Matrix, Vector
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHORT = Matrix.Diagonal((1.05, 1, .88, 1)); ARM = .88            # SHORT: how much wider, deeper and lower than the mascot. ARM: his arms are the mascot's own, only smaller, as he is lower
SKIN = ((0, (.012, .085, .008)), (.30, (.030, .190, .010)), (.62, (.090, .360, .014)), (1, (.240, .560, .030)))   # from his feet to his head
rig = bpy.data.objects["Mascot_Rig"]; rig.animation_data.action = None
for b in rig.pose.bones: b.matrix_basis.identity()
bpy.context.scene.frame_set(1); bpy.context.view_layer.update()
for c in list(bpy.data.collections):
    if c.name.startswith("References"): bpy.data.collections.remove(c)
# ---------- shape ----------
SHOULDER = {s: rig.data.bones[f"Arm_{s}"].head_local.copy() for s in "LR"}
def change(p, arm=None):
    return SHORT @ p if arm is None else SHORT @ SHOULDER[arm] + (p - SHOULDER[arm]) * ARM
meshes = [o for o in bpy.data.objects if o.type == "MESH" and o.name.startswith("Mascot_")]
for o in meshes:
    arm = o.name[-1] if "_Arm_" in o.name else None; W = o.matrix_world.copy(); I = W.inverted(); k = o.data.shape_keys
    for points in ([b.data for b in k.key_blocks] if k else [o.data.vertices]):
        new = [I @ change(W @ v.co, arm) for v in points]
        for v, c in zip(points, new): v.co = c
    if k:
        for v, c in zip(o.data.vertices, k.key_blocks[0].data): v.co = c.co
    o.data.update()
bpy.context.view_layer.objects.active = rig; rig.select_set(True); bpy.ops.object.mode_set(mode="EDIT")
was = {b.name: (b.head.copy(), b.tail.copy(), b.z_axis.copy()) for b in rig.data.edit_bones}
for b in rig.data.edit_bones:
    side = next((s for s in "LR" if b.name.endswith(f"_{s}") and b.name.startswith(("Arm", "Fingers", "Thumb")) or b.name.startswith(f"Arm_{s}")), None); h, t, z = was[b.name]
    b.use_connect = False; b.head = change(h, side); b.tail = change(t, side); b.align_roll(z)
bpy.ops.object.mode_set(mode="OBJECT")
# his eyes were squeezed along with him: they get their height back
uv = bpy.data.objects["Mascot_Screen_Core"].data.uv_layers.active.data
for l in uv: l.uv.y = .51 + (l.uv.y - .51) * .93
rig["expression_size"] = 1.42
# ---------- the second leaf ----------
leaf = bpy.data.objects["Mascot_Leaf"]; stem = bpy.data.objects["Mascot_Stem"]; two = leaf.copy(); two.data = leaf.data.copy(); two.name = two.data.name = "Mascot_Leaf_2"; leaf.users_collection[0].objects.link(two)
root = Vector((-.036, .024, .935)); W = two.matrix_world.copy(); I = W.inverted(); TURN = Matrix.Rotation(math.radians(-15), 3, "Z") @ Matrix.Rotation(math.radians(14), 3, "Y")
for v in two.data.vertices: p = W @ v.co - root; v.co = I @ (TURN @ Vector((-p.x, p.y, p.z)) * .72 + Vector((.075, -.03, .965)))
two.data.flip_normals(); two.vertex_groups.clear(); two.vertex_groups.new(name="Stem_Base").add(range(len(two.data.vertices)), 1, "REPLACE")
# ---------- colour ----------
skin = bpy.data.materials["Mat_Mascot_Orange"]; ramp = next(n for n in skin.node_tree.nodes if n.type == "VALTORGB").color_ramp
for e, (at, c) in zip(sorted(ramp.elements, key=lambda e: e.position), SKIN): e.color = (*c, 1); e.position = at
# ---------- names ----------
for kind in (bpy.data.objects, bpy.data.meshes, bpy.data.materials, bpy.data.collections, bpy.data.armatures):
    for x in list(kind):
        if "Mascot" in x.name: x.name = x.name.replace("Mascot", "Manguito").replace("Orange", "Green")
for a in list(bpy.data.actions):
    if a.name.startswith("Face_"): bpy.data.actions.remove(a)
    else: a.use_fake_user = True
rig.animation_data.action = bpy.data.actions["Pose_neutral"]; bpy.context.scene.frame_set(1)
bpy.data.orphans_purge(do_recursive=True); bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=f"{HERE}/../3d/blender/green-manguito.blend", compress=True)
print("SAVED", [(o.name, [round(x, 2) for x in o.dimensions]) for o in bpy.data.objects if o.type == "MESH"])
