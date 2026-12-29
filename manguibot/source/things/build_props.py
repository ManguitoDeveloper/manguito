"""The things Manguibot takes in his hands. Every one has its origin where he holds it, stands upright and faces the visitor.
Run: Blender --factory-startup -b -P manguibot/source/things/build_props.py"""
import bpy, math, os
from mathutils import Matrix, Vector
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); bpy.ops.wm.read_factory_settings(use_empty=True)
def paint(name, c, rough=.35, metal=0, coat=.5):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*c, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal; b.inputs["Coat Weight"].default_value = coat; m.diffuse_color = (*c, 1); return m
M = {n: paint(n, *a) for n, a in dict(red=((.62, .012, .006),), cream=((.90, .80, .62),), dark=((.012, .012, .016), .45), steel=((.62, .63, .66), .25, 1, 0), wood=((.36, .15, .045), .5), mango=((.93, .19, .005),), cover=((.006, .125, .055), .5),  tip=((.86, .60, .34), .6, 0, 0), paper=((.93, .92, .88), .75, 0, 0), page=((1, 1, 1), .75, 0, 0), screen=((1, 1, 1), .2), inside=((.25, .008, .004), .6)).items()}
def mesh(name, verts, faces, mats, which=None, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); [me.materials.append(M[m]) for m in mats]; o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for i, p in enumerate(me.polygons): p.use_smooth = smooth; p.material_index = which[i] if which else 0
    me.update(); return o
def lathe(name, rows, mats, axis="Y", n=40, at=(0, 0, 0)):
    """rows: (along, radius, material). Turned around Y (to the visitor is -Y) or Z."""
    v = []; f = []; w = []
    for a, r, _ in rows: v += [((r * math.cos(t), a, r * math.sin(t)) if axis == "Y" else (r * math.cos(t), r * math.sin(t), a)) for t in (2 * math.pi * k / n for k in range(n))]
    for j in range(len(rows) - 1):
        for k in range(n): q = (j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k); f.append(q); w.append(rows[j + 1][2])
    o = mesh(name, [tuple(Vector(p) + Vector(at)) for p in v], f, mats, w); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT"); o.select_set(False); return o
def slab(name, w, h, d, r, mat, at=(0, 0, 0), bevel=.004, face=None):
    """A flat plate with round corners, w wide, h high, d deep, its middle at `at`. face: another material on its front, with a picture laid over all of it."""
    ring = [(sx * (w / 2 - r) + r * math.cos(a), sz * (h / 2 - r) + r * math.sin(a)) for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in (math.radians(a0 + 15 * k) for k in range(7))]; n = len(ring)
    v = [(x + at[0], y + at[1], z + at[2]) for y in (-d / 2, d / 2) for x, z in ring]; f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(k, n + k, n + (k + 1) % n, (k + 1) % n) for k in range(n)]
    o = mesh(name, v, f, [mat] + ([face] if face else []), [1 if face else 0] + [0] * (n + 1), False)
    if face:
        uv = o.data.uv_layers.new(name="UVMap").data
        for p in o.data.polygons:
            for i in p.loop_indices: c = o.data.vertices[o.data.loops[i].vertex_index].co; uv[i].uv = ((c.x - at[0]) / w + .5, (c.z - at[2]) / h + .5)
    if bevel:
        b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = 2; b.limit_method = "ANGLE"; b.harden_normals = True
    return o
def join(name, parts, origin=(0, 0, 0)):
    for o in parts:
        bpy.context.view_layer.objects.active = o
        for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    if len(parts) > 1: bpy.ops.object.join()
    o = parts[0]; o.name = o.data.name = name; o.data.transform(Matrix.Translation(-Vector(origin))); o.location = (0, 0, 0); bpy.ops.object.select_all(action="DESELECT"); return o
# ---------- the megaphone: held by its handle, it points at the visitor ----------
U = .115                                                                   # how high the horn is over his hand
horn = lathe("horn", [(.135, 0, 0), (.135, .030, 0), (.128, .036, 0), (.112, .036, 0), (.106, .027, 0), (.10, .031, 1), (.03, .040, 1), (-.05, .056, 1), (-.12, .082, 1), (-.172, .118, 1), (-.186, .131, 1), (-.187, .137, 0), (-.196, .142, 0), (-.206, .139, 0), (-.206, .131, 0), (-.17, .106, 2), (-.12, .072, 2), (-.05, .046, 2), (0, .034, 2), (0, 0, 2)], ["red", "cream", "inside"], at=(0, 0, U))
band = lathe("band", [(.004, .0432, 0), (.004, .0475, 0), (-.022, .0525, 0), (-.022, .0478, 0)], ["red"], at=(0, 0, U))
grip = slab("grip", .036, .125, .044, .016, "dark", (0, .012, .004), .007); guard = slab("guard", .03, .032, .06, .012, "red", (0, .008, .07), .006); trigger = slab("trigger", .014, .03, .012, .005, "red", (0, -.018, .034), .003)
megaphone = join("Megaphone", [horn, band, grip, guard, trigger])
# ---------- the clipboard: held by the middle of its left edge, as the visitor sees it ----------
W, H = .31, .41
board = slab("board", W, H, .014, .026, "wood", bevel=.004); sheet = slab("sheet", W - .036, H - .062, .003, .008, "paper", (0, -.0092, -.012), 0, "page")
clip = [slab("clip", .13, .034, .016, .010, "steel", (0, -.013, H / 2 - .018), .004), slab("clip2", .062, .034, .010, .014, "steel", (0, -.009, H / 2 + .008), .003)]
clipboard = join("Clipboard", [board, *clip]); page = join("Clipboard_Page", [sheet]); page.parent = clipboard
# ---------- the pencil: held near its tip, which points down ----------
pencil = join("Pencil", [lathe("p", [(-.085, 0, 0), (-.085, .0012, 0), (-.070, .0062, 0), (-.070, .0062, 1), (-.036, .0170, 1), (-.034, .0175, 2), (.150, .0175, 2), (.150, .0185, 3), (.178, .0185, 3), (.178, .0170, 4), (.204, .0170, 4), (.212, .012, 4), (.213, 0, 4)], ["dark", "tip", "mango", "steel", "red"], "Z", 18)])
# ---------- the phone ----------
phone = join("Phone", [slab("body", .172, .335, .022, .03, "dark", bevel=.006), slab("eye", .058, .058, .010, .018, "steel", (.042, .012, .118), .003), slab("lens", .026, .026, .008, .012, "dark", (.042, .018, .118), .002)]); glass = join("Phone_Screen", [slab("glass", .154, .317, .002, .022, "dark", (0, -.0112, 0), 0, "screen")]); glass.parent = phone
# ---------- the CV ----------
cv = join("Paper", [slab("paper", .33, .43, .004, .010, "paper", face="page", bevel=0)])
# ---------- the agenda: open, with a page on each side; its cover is what others see while he writes ----------
A, AH = .215, .29; halves = []; leafs = []
for side in (-1, 1):
    turn = Matrix.Rotation(math.radians(-13 * side), 4, "Z"); at = (side * A / 2, 0, 0)
    cover = slab("cover", A, AH, .014, .022, "cover", (at[0], .008, 0), .004); block = slab("block", A - .012, AH - .022, .014, .012, "paper", (at[0] - side * .003, -.006, 0), .003)
    leaf = slab("leaf", A - .012, AH - .022, .002, .012, "paper", (at[0] - side * .003, -.0142, 0), 0, "page")
    for d in leaf.data.uv_layers[0].data: d.uv.x = d.uv.x / 2 + (.5 if side > 0 else 0)
    for o in (cover, block, leaf): o.data.transform(turn)
    halves += [cover, block]; leafs.append(leaf)
label = slab("label", .105, .062, .006, .014, "mango", (-A / 2, .017, .02), .003); label.data.transform(Matrix.Rotation(math.radians(13), 4, "Z"))
band = slab("strap", .016, AH + .006, .020, .003, "mango", (A - .034, .006, 0), .002); band.data.transform(Matrix.Rotation(math.radians(-13), 4, "Z")); ribbon = slab("ribbon", .014, .06, .002, .002, "red", (.012, -.004, -AH / 2 - .02), 0)
agenda = join("Agenda", [*halves, label, band, ribbon]); days = join("Agenda_Page", leafs); days.parent = agenda
bpy.ops.export_scene.gltf(filepath=f"{HERE}/../3d/glb/his-things.glb", export_format="GLB", export_yup=True, export_apply=True, export_animations=False)
print("TRIS", {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects})
# ---------- laid out side by side, with lights, for whoever opens the file ----------
for o, x in ((megaphone, -.95), (clipboard, -.5), (pencil, -.22), (phone, .02), (cv, .36), (agenda, .82)): o.location = (x, 0, .3)
s = bpy.context.scene; s.render.use_stamp_filename = False; w = s.world = bpy.data.worlds.new("w"); w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.85, .9, 1, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .7
for p, e, z in (((-1.4, -1.8, 2.2), 70, 1.2), ((1.8, -1.2, 1.4), 26, 1.4), ((0, 1.6, 1.6), 26, 1)):
    l = bpy.data.lights.new("l", "AREA"); l.energy = e; l.size = z; o = bpy.data.objects.new("l", l); s.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector((0, 0, .3)) - Vector(p)).to_track_quat("-Z", "Y").to_euler()
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); s.collection.objects.link(cam); s.camera = cam; cam.data.angle = math.radians(30); s.render.resolution_x, s.render.resolution_y = 1500, 560; s.view_settings.view_transform = "Standard"; s.render.engine = "CYCLES"; s.cycles.samples = 24; s.cycles.use_denoising = True
def shot(name, p): cam.location = p; cam.rotation_euler = (Vector((0, 0, .32)) - Vector(p)).to_track_quat("-Z", "Y").to_euler(); s.render.filepath = f"{HERE}/work/{name}.png"; bpy.ops.render.render(write_still=True)
shot("props-back", (1.6, 3.7, 1.1)); shot("props", (-1.2, -3.8, .9)); s.render.filepath = "//"; [setattr(sp.params, "directory", b"//") for sc in bpy.data.screens for a in sc.areas for sp in a.spaces if sp.type == "FILE_BROWSER" and sp.params]; bpy.ops.wm.save_as_mainfile(filepath=f"{HERE}/../3d/blender/his-things.blend", compress=True)
