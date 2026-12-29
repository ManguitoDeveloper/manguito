"""Manguibot's toolbox. Run: Blender -b --factory-startup --python manguibot/source/things/build_toolbox.py
Writes ../3d/blender/toolbox.blend, ../3d/glb/toolbox.glb and the pictures in work/. It stands at the origin with its front at -y, as the desk does.
Lid turns around the back edge (x), Handle folds down around its feet and goes with the lid."""
import math, os, bpy, bmesh
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, D, H, LID, R, T = 0.29, 0.135, 0.19, 0.075, 0.034, 0.014   # half width, half depth, height of the box, height of the lid, how round its corners are, its wall
FEET = (0.0, 0.0, H + LID)                                   # where the handle turns
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.context.preferences.filepaths.save_version = 0
def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1]
def material(name, color, rough, coat, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"); b.inputs["Metallic"].default_value = metal
    b.inputs["Base Color"].default_value = lin(color); b.inputs["Roughness"].default_value = rough; b.inputs["Coat Weight"].default_value = coat; return m
M = dict(red=material("Box_Red", "#e8372b", .3, .5), inside=material("Box_Inside", "#a81f1a", .5, .1), steel=material("Box_Steel", "#dfe5ec", .24, .3, .75), dark=material("Box_Dark", "#222e42", .4, .3))
def add(name, bm, mats, bevel=0.0, seg=2, angle=50):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(M[m])
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if bevel: b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = seg; b.limit_method = "ANGLE"; b.angle_limit = math.radians(40)
    bake(o, angle); return o
def bake(o, angle=50):
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action="DESELECT"); o.select_set(True)
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    for p in o.data.polygons: p.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(angle))
def join(name, parts, origin):
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts: p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); o = parts[0]; o.name = o.data.name = name
    bpy.context.scene.cursor.location = origin; bpy.ops.object.origin_set(type="ORIGIN_CURSOR"); return o
def outline(ins, z, n=6):
    """The rounded rectangle of the box, ins further in."""
    w, d, r = W - ins, D - ins, max(R - ins, .004); return [Vector((sx * (w - r) + r * math.cos(a), sy * (d - r) + r * math.sin(a), z)) for sx, sy, q in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)) for a in (math.pi / 2 * (q + k / n) for k in range(n + 1))]
def loft(rows, closed=True):
    """rows: (how far in, height, material), from the outside bottom, over the edge, to the inside."""
    bm = bmesh.new(); rings = [[bm.verts.new(p) for p in outline(i, z)] for i, z, _ in rows]; n = len(rings[0])
    for (a, b), (_, _, m) in zip(zip(rings, rings[1:]), rows[1:]):
        for k in range(n): bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k])).material_index = m
    bm.faces.new(rings[0][::-1]).material_index = rows[0][2]; bm.faces.new(rings[-1]).material_index = rows[-1][2]; return bm
arc = lambda r, n=4: [(r * (1 - math.sin(a)), r * (1 - math.cos(a))) for a in (math.pi / 2 * k / n for k in range(n + 1))]
def block(x, y, z, sx, sy, sz, turn=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: p = Vector((v.co.x * sx, v.co.y * sy, v.co.z * sz)); v.co = (turn @ p if turn else p) + Vector((x, y, z))
    return bm
def pipe(path, r, seg=12, tip=False):
    bm = bmesh.new(); rings = []
    for i, p in enumerate(path):
        t = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized(); y = Vector((0, 1, 0)); x = t.cross(y).normalized()
        rings.append([bm.verts.new(p + x * r * math.cos(a) + y * r * math.sin(a)) for a in (2 * math.pi * k / seg for k in range(seg))])
    for a, b in zip(rings, rings[1:]):
        for k in range(seg): bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1]); return bm
def corners(rows, z, size):
    """Steel caps: the same solid a little bigger, kept only at its four corners."""
    big = add("caps", loft([(i - .0045, h + (.0045 if z > H else -.0045) * (abs(h - z) < .04), 0) for i, h, _ in rows]), ["steel"]); keep = bmesh.new()
    for sx in (-1, 1):
        for sy in (-1, 1): g = bmesh.ops.create_cube(keep, size=1)["verts"]; [setattr(v, "co", Vector((sx * W + v.co.x * size * 2, sy * D + v.co.y * size * 2, z + v.co.z * size * 2))) for v in g]
    k = add("keep", keep, ["steel"], size * .5, 4); b = big.modifiers.new("i", "BOOLEAN"); b.operation = "INTERSECT"; b.object = k; b.solver = "EXACT"; bake(big, 40); bpy.data.objects.remove(k)
    bm = bmesh.new(); bm.from_mesh(big.data); bm.normal_update(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.dot(f.calc_center_median() - Vector((0, 0, H * .6))) < 0], context="FACES"); bm.to_mesh(big.data); bm.free(); bake(big, 40); return big
rivet = lambda x, y, z, r=.0055: add("r", (lambda bm: (bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=5, radius=r), [setattr(v, "co", Vector((v.co.x + x, v.co.y * .6 + y, v.co.z + z))) for v in bm.verts], bm)[2])(bmesh.new()), ["steel"])
# ---------- the box ----------
low = [(i, h, 0) for i, h in arc(.022)]; body = low + [(0, H - .003, 0), (.003, H, 0), (T - .003, H, 0), (T, H - .003, 0), (T, .03, 1), (T + .012, .018, 1)]
front = -D - .001; parts = [add("body", loft(body), ["red", "inside"]), corners(low + [(0, H * .8, 0)], 0, .06)]
parts += [add("plate", block(0, front - .003, H - .064, .098, .01, .062), ["steel"], .004), add("panel", block(0, front, H - .062, .152, .006, .114), ["red"], .003)] + [rivet(sx * .04, front - .009, H - .064 + sz * .022) for sx in (-1, 1) for sz in (-1, 1)]
back = D + .001; parts += [add("strap", block(sx * .15, back + .002, H - .034, .05, .007, .06), ["steel"], .003) for sx in (-1, 1)] + [rivet(sx * .15 + dx, back + .007, H - .05) for sx in (-1, 1) for dx in (-.014, .014)] + [add("barrel", pipe([Vector((sx * .15 + dx, back + .007, H + .001)) for dx in (-.027, .027)], .008), ["steel"]) for sx in (-1, 1)]
box = join("Toolbox", parts, (0, 0, 0))
# ---------- the lid ----------
top = H + LID; e = .003
shell = [(i, top - h, 0) for i, h in arc(.03)] + [(0, H + e + .002, 0), (.002, H + e, 0), (T - .002, H + e, 0), (T, H + e + .002, 0), (T, top - .03, 1), (T + .014, top - .014, 1)]
parts = [add("lid", loft(shell), ["red", "inside"]), corners([(i, top - h, 0) for i, h in arc(.03)] + [(0, H + .012, 0)], top, .056), add("rim", loft([(-.0035, H + .004, 0), (-.0055, H + .008, 0), (-.0055, H + .016, 0), (-.0035, H + .02, 0)]), ["steel"])]
hole = add("hole", block(0, 0, H + .01, 2 * (W - T), 2 * (D - T), .06), ["steel"]); b = parts[2].modifiers.new("d", "BOOLEAN"); b.operation = "DIFFERENCE"; b.object = hole; bake(parts[2]); bpy.data.objects.remove(hole)
parts += [add("pad", block(0, y, top - .017, 2 * W - .12, .078, .012), ["red"], .006, 3) for y in (-.052, .052)]                                                # what you see inside the open lid
parts += [add("hasp", block(0, front - .013, H - .006, .062, .01, .112), ["steel"], .0045), add("hinge", block(0, front - .006, H + .04, .098, .008, .044), ["steel"], .003)] + [rivet(sx * .04, front - .011, H + .04 + sz * .013) for sx in (-1, 1) for sz in (-1, 1)]
parts += [add("bail", pipe([Vector((sx * .024, front - .02, H - .022 - z)) for z in (0, .02)] , .004), ["steel"]) for sx in (-1, 1)] + [add("bail2", block(0, front - .02, H - .043, .056, .008, .008), ["steel"], .003)]
parts += [add("foot", block(sx * .092, 0, top + .004, .03, .034, .016), ["steel"], .005) for sx in (-1, 1)]
parts += [add("strap", block(sx * .15, back + .003, H + .033, .05, .007, .05), ["steel"], .003) for sx in (-1, 1)] + [rivet(sx * .15 + dx, back + .008, H + .046) for sx in (-1, 1) for dx in (-.014, .014)]
lid = join("Lid", parts, (0, D, H + e / 2))
# ---------- the handle ----------
r, x, up = .03, .092, .062; path = [Vector((-x, 0, top))] + [Vector((-x + r - r * math.cos(a), 0, top + up - r + r * math.sin(a))) for a in (math.pi / 2 * k / 6 for k in range(7))]; path += [Vector((-p.x, 0, p.z)) for p in path[::-1]]
handle = join("Handle", [add("bow", pipe(path, .0085), ["steel"]), add("grip", pipe([Vector((s * .05, 0, top + up)) for s in (-1, 1)], .0145), ["dark"], .004)], FEET)
handle.parent = lid; handle.matrix_parent_inverse = lid.matrix_world.inverted(); bpy.context.view_layer.update()
[setattr(sp.params, "directory", b"//") for sc in bpy.data.screens for a in sc.areas for sp in a.spaces if sp.type == "FILE_BROWSER" and sp.params]
bpy.ops.wm.save_as_mainfile(filepath=f"{HERE}/../3d/blender/toolbox.blend")
bpy.ops.export_scene.gltf(filepath=f"{HERE}/../3d/glb/toolbox.glb", export_format="GLB", export_yup=True, export_apply=True, export_animations=False)
print("TRIS", sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == "MESH" for p in o.data.polygons), [(o.name, [round(v, 3) for v in o.matrix_world.translation]) for o in bpy.data.objects])
s = bpy.context.scene; s.render.use_stamp_filename = False; w = s.world = bpy.data.worlds.new("w"); w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.8, .86, 1, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .6
for p, e_, sz in (((-1.4, -1.6, 2.2), 60, 1.2), ((1.8, -.6, 1.4), 22, 1.4), ((0, 1.6, 1.6), 26, 1)):
    l = bpy.data.lights.new("l", "AREA"); l.energy = e_; l.size = sz; o = bpy.data.objects.new("l", l); s.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector((0, 0, .15)) - Vector(p)).to_track_quat("-Z", "Y").to_euler()
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); s.collection.objects.link(cam); s.camera = cam; cam.data.angle = math.radians(22)
s.render.engine = "CYCLES"; s.cycles.samples = 24; s.cycles.use_denoising = True; s.render.resolution_x, s.render.resolution_y = 760, 600; s.view_settings.view_transform = "Standard"
def shot(name, p, t=(0, 0, .16)): cam.location = p; cam.rotation_euler = (Vector(t) - Vector(p)).to_track_quat("-Z", "Y").to_euler(); s.render.filepath = f"{HERE}/work/{name}.png"; bpy.ops.render.render(write_still=True)
shot("toolbox-back", (-.9, 1.9, .9)); shot("toolbox-closed", (.9, -1.9, .9)); lid.rotation_euler.x = math.radians(-92); handle.rotation_euler.x = math.radians(84); shot("toolbox-open", (.4, -2.1, 1.0), (0, 0, .2))
