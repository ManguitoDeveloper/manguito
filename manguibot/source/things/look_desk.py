"""Photos of the desk with him at it. Run: Blender -b manguibot/3d/blender/manguibot.blend --python manguibot/source/things/look_desk.py -- <folder> <shot> [shot…]
Opens his file only to look: it is never saved."""
import bpy, math, sys, os
from mathutils import Matrix, Vector, Quaternion
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); out, *shots = sys.argv[sys.argv.index("--") + 1:]
s = bpy.context.scene; s.render.use_stamp_filename = False
with bpy.data.libraries.load(f"{HERE}/../3d/blender/desk.blend") as (a, b): b.objects = a.objects
parts = [o for o in b.objects if o]
for o in parts: s.collection.objects.link(o)
hs = next(o for o in parts if o.name == "Headset"); rest = next(o for o in parts if o.name == "Headset_Rest").matrix_basis.copy(); parts = [o for o in parts if o.type == "MESH"]
WORN = Matrix.Translation((-.007, -.005, .14)) @ Matrix.Rotation(-.018, 4, "Y")  # how he floats and leans in these pictures
def wear(on): hs.matrix_basis = WORN if on else rest; hs.data.shape_keys.key_blocks["Closed"].value = 0 if on else 1; bpy.context.view_layer.update()
wear(False)
rig = bpy.data.objects["Mascot_Rig"]; rig.animation_data.action = bpy.data.actions["Pose_neutral"]; s.frame_set(1); rig.animation_data.action = None
P = rig.pose.bones; up = lambda: bpy.context.view_layer.update()
def spin(b, axis, ang):
    m = rig.matrix_world.to_3x3() @ b.matrix.to_3x3(); local = m.inverted() @ axis; b.rotation_mode = "QUATERNION"; b.rotation_quaternion = b.rotation_quaternion @ Quaternion(local.normalized(), ang); up()
if "still" not in shots:
    for side, x in (("L", 1), ("R", -1)):
        goal = Vector((x * .45, -.41, .53)); chain = [P[f"Arm_{side}{k}"] for k in ("", "_Mid", "_Low", "_Fore", "_Wrist")]; tip = P[f"Fingers_{side}"]; at = lambda: rig.matrix_world @ tip.tail
        for _ in range(14):
            for b in chain:
                h = rig.matrix_world @ b.head; u, v = at() - h, goal - h; ax = u.cross(v); ang = u.angle(v)
                if ax.length > 1e-6: spin(b, ax, ang * .22)
        print("REACH", side, round((at() - goal).length, 3))
up(); dg = bpy.context.evaluated_depsgraph_get()
from mathutils.bvhtree import BVHTree
def tree(o):
    e = o.evaluated_get(dg); me = e.to_mesh(); t = BVHTree.FromPolygons([o.matrix_world @ v.co for v in me.vertices], [p.vertices[:] for p in me.polygons]); e.to_mesh_clear(); return t
him = {o.name: tree(o) for o in bpy.data.objects if o.name.startswith("Mascot_") and o.type == "MESH"}; desk = {o.name: tree(o) for o in parts}
for a, t in him.items():
    for b, u in desk.items():
        if t.overlap(u): print("TOUCHES", a, b)
names = list(desk)
for i, a in enumerate(names):
    for b in names[i + 1:]:
        if desk[a].overlap(desk[b]): print("PARTS TOUCH", a, b)
wear(True); dg = bpy.context.evaluated_depsgraph_get(); e = hs.evaluated_get(dg); me = e.to_mesh(); pts = [hs.matrix_world @ v.co for v in me.vertices]; e.to_mesh_clear(); worn = tree(hs)
print("WORN GAP", {a[7:]: (round(min(t.find_nearest(p)[3] for p in pts), 3), "overlaps" if t.overlap(worn) else "free") for a, t in him.items() if any(k in a for k in ("Arm", "Hoodie", "Leaf", "Stem", "Screen_Core"))})
band = rest @ next(o for o in bpy.data.objects if o.name == "Grip_Top").matrix_basis.translation; arm = [rig.matrix_world @ P[f"Arm_L{k}"].head for k in ("", "_Mid", "_Low", "_Fore", "_Wrist")] + [rig.matrix_world @ P["Fingers_L"].tail]
print("BAND TOP FROM LEFT SHOULDER", round((band - arm[0]).length, 3), "arm length", round(sum((q - p).length for p, q in zip(arm, arm[1:])), 3)); wear(False)
w = s.world or bpy.data.worlds.new("w"); cam = s.camera; cam.data.type = "PERSP"
s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = 1200, 860, 100; s.render.film_transparent = True; s.render.image_settings.file_format = "PNG"
VIEWS = {"mouse3": ((.35, -1.05, .95), (-.53, -.60, .455), 13), "mouse": ((-.25, -1.75, 1.0), (-.53, -.60, .45), 11), "mouse2": ((-.54, -.80, 1.5), (-.535, -.60, .45), 13), "hs2": ((1.9, .9, 1.0), (.76, .02, .6), 17), "hs": ((1.75, -1.2, 1.15), (.72, .02, .6), 19), "worn-34": ((-2.3, -2.4, 1.05), (0, 0, .76), 22), "keys": ((0, .35, 1.75), (0, -.66, .43), 22), "top": ((-.02, -2.3, 2.6), (0, -.45, .42), 30), "crest": ((-1.75, -2.2, 1.05), (-.86, -.76, .66), 22), "mango": ((1.7, -2.3, 1.0), (.82, -.68, .56), 18), "visitor": ((0, -5.04, 1.5), (0, 0, .476), 30), "visitor-worn": ((0, -5.04, 1.5), (0, 0, .476), 30), "stand": ((.25, -2.6, 1.25), (.72, 0, .62), 20), "worn-front": ((0, -3.2, .85), (0, 0, .78), 24), "worn-right": ((-2.6, -1.7, 1.0), (0, 0, .76), 24), "worn-side": ((-3.2, 0, .9), (0, 0, .76), 24), "worn-back": ((1.7, 2.6, 1.3), (0, 0, .76), 24), "front12": ((0, -4.7, 1.55), (0, -.1, .55), 27), "arrive": ((0, 3.6, 1.75), (0, -.3, .55), 29), "backs": ((-2.3, -3.0, 1.25), (-.45, -.4, .66), 24), "lid": ((2.3, -3.0, 1.25), (.45, -.4, .6), 24), "wide": ((-1.9, -4.6, 1.5), (0, 0, .58), 30), "front": ((0, -4.6, .95), (0, 0, .62), 27), "side": ((-2.7, -3.6, 1.7), (0, -.05, .55), 32), "right": ((2.9, -3.3, 1.5), (0, -.05, .55), 26), "above": ((0, -1.6, 4.4), (0, -.15, .4), 33), "monitor": ((-.1, -2.0, 1.15), (-.9, 0, .78), 27), "back": ((-3.0, 3.4, 1.7), (0, 0, .6), 27)}
for k in shots:
    if k not in VIEWS: continue
    p, t, f = VIEWS[k]; cam.location = p; cam.rotation_euler = (Vector(t) - Vector(p)).to_track_quat("-Z", "Y").to_euler(); cam.data.lens_unit = "FOV"; cam.data.sensor_fit = "VERTICAL"; cam.data.angle = math.radians(f); wear("worn" in k)
    s.render.filepath = f"{out}/{k}.png"; bpy.ops.render.render(write_still=True)
