"""Models the handle of the pull cord and exports it as a .glb. One unit is Manguibot's height, near enough.
Run: Blender --factory-startup -b -P manguibot/source/things/build_cord.py"""
import bpy, bmesh, math, os
import numpy as np

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def material(name, hexa, metal, rough):
    c = [int(hexa[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    c = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    m = bpy.data.materials.new(name)
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*c, 1)
    b.inputs["Metallic"].default_value, b.inputs["Roughness"].default_value = metal, rough
    return m


STEEL = material("Steel", "#a6aab0", 1, 0.25)


def make(name, bm, mat, parent=None, at=(0, 0, 0), bevel=0, segments=4, smooth=40):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    me.materials.append(mat)
    o.location, o.parent = at, parent
    if bevel:
        m = o.modifiers.new("bevel", "BEVEL")
        m.width, m.segments, m.limit_method, m.angle_limit = bevel, segments, "ANGLE", math.radians(35)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(smooth))
    o.select_set(False)
    return o


def empty(name, parent=None, at=(0, 0, 0)):
    o = bpy.data.objects.new(name, None)
    scene.collection.objects.link(o)
    o.location, o.parent = at, parent
    return o


def lathe(profile, sides=64):
    """Turns (radius, height) points around z."""
    bm = bmesh.new()
    rings = [[bm.verts.new((max(r, 1e-5) * math.cos(2 * math.pi * i / sides), max(r, 1e-5) * math.sin(2 * math.pi * i / sides), z)) for i in range(sides)] for r, z in profile]
    for low, high in zip(rings, rings[1:]):
        for i in range(sides):
            j = (i + 1) % sides
            bm.faces.new((low[i], low[j], high[j], high[i]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5)
    return bm


def arc(r, a, b, n, cx=0.0, cz=0.0):
    return [(cx + r * math.cos(t), cz + r * math.sin(t)) for t in np.linspace(math.radians(a), math.radians(b), n)]


# ---------- the handle. Origin: where the cord goes into the handle ----------
cord = empty("Cord")
# a turned handle in one piece: neck, cone, one fine groove, and a grip that widens to a round end
FAT, LOW = 0.037, -0.205
make("Grip", lathe(arc(FAT, -90, 0, 20, 0, LOW + FAT) + [(0.0285, -0.088), (0.0268, -0.0845), (0.0235, -0.0835), (0.0235, -0.0795), (0.0268, -0.0785), (0.0275, -0.075), (0.0105, -0.024)] + arc(0.0145, -45, 90, 14, 0, -0.0125)), STEEL, cord, smooth=35)

for root in (cord,):
    bpy.ops.object.select_all(action="DESELECT")
    for o in [root, *root.children_recursive]:
        o.select_set(True)
    file = f"{HERE}/../3d/glb/pull-cord.glb"
    bpy.ops.export_scene.gltf(filepath=file, use_selection=True, export_apply=True, export_yup=True, export_texcoords=False, export_animations=False)
    print("MODEL", root.name, os.path.getsize(file) // 1024, "KB")
[setattr(sp.params, "directory", b"//") for sc in bpy.data.screens for a in sc.areas for sp in a.spaces if sp.type == "FILE_BROWSER" and sp.params]
bpy.ops.wm.save_as_mainfile(filepath=f"{HERE}/../3d/blender/pull-cord.blend", compress=True)
