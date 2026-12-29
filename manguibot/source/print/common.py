import math
import zipfile
from pathlib import Path
from xml.sax.saxutils import escape

import bmesh
import bpy
from mathutils import Matrix, Vector

PRINT_SRC_DIR = Path(__file__).resolve().parent
MANGUIBOT_DIR = PRINT_SRC_DIR.parent.parent
REPO_ROOT = MANGUIBOT_DIR.parent
BLENDER_DIR = MANGUIBOT_DIR / "3d" / "blender"
PRINT_OUT_DIR = MANGUIBOT_DIR / "3d" / "print"

BRAND_COLORS = {
    "mango": "#F56F0B",
    "lime": "#8EDB5C",
    "screen": "#1A1B26",
    "sun": "#FFE22E",
    "stem": "#4F9A1B",
    "leaf": "#7CCB30",
    "paper": "#FBFBF9",
    "white": "#F4F4F0",
    "steel": "#8A919E",
    "cream": "#E8D5B0",
}


def ensure_dir(path):
    p = Path(path)
    p.mkdir(parents=True, exist_ok=True)
    return p


def reset_scene_mm():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.length_unit = "MILLIMETERS"
    scene.unit_settings.scale_length = 0.001
    return scene


def select_only(obj):
    for o in bpy.context.scene.objects:
        o.select_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def delete_object(obj):
    mesh = obj.data if obj.type == "MESH" else None
    bpy.data.objects.remove(obj, do_unlink=True)
    if mesh is not None and mesh.users == 0:
        bpy.data.meshes.remove(mesh)


def make_mesh_object(name, bm, location=(0.0, 0.0, 0.0), rotation=(0.0, 0.0, 0.0)):
    mesh = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = location
    obj.rotation_euler = rotation
    return obj


def apply_transforms(obj):
    bpy.context.view_layer.update()
    mat = obj.matrix_world.copy()
    if mat == Matrix.Identity(4):
        return obj
    obj.data.transform(mat)
    if mat.determinant() < 0.0:
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
        bm.to_mesh(obj.data)
        bm.free()
    obj.matrix_world = Matrix.Identity(4)
    obj.data.update()
    return obj


def clean_manifold(obj, merge_dist=0.0005):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=merge_dist)
    bmesh.ops.dissolve_degenerate(bm, dist=merge_dist, edges=bm.edges)
    loose_verts = [v for v in bm.verts if not v.link_edges]
    if loose_verts:
        bmesh.ops.delete(bm, geom=loose_verts, context="VERTS")
    loose_edges = [e for e in bm.edges if not e.link_faces]
    if loose_edges:
        bmesh.ops.delete(bm, geom=loose_edges, context="EDGES")
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bm.faces and bm.calc_volume(signed=True) < 0.0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.normal_update()
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()
    return obj


def check_manifold(obj):
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = obj.evaluated_get(depsgraph)
    eval_mesh = bpy.data.meshes.new_from_object(eval_obj)
    eval_mesh.transform(obj.matrix_world)
    bm = bmesh.new()
    bm.from_mesh(eval_mesh)
    open_edges = sum(1 for e in bm.edges if e.is_boundary)
    non_manifold_edges = sum(1 for e in bm.edges if not e.is_manifold)
    signed_volume = bm.calc_volume(signed=True)
    if bm.verts:
        xs = [v.co.x for v in bm.verts]
        ys = [v.co.y for v in bm.verts]
        zs = [v.co.z for v in bm.verts]
        bbox_min = (min(xs), min(ys), min(zs))
        bbox_max = (max(xs), max(ys), max(zs))
        dims = (
            bbox_max[0] - bbox_min[0],
            bbox_max[1] - bbox_min[1],
            bbox_max[2] - bbox_min[2],
        )
    else:
        bbox_min = (0.0, 0.0, 0.0)
        bbox_max = (0.0, 0.0, 0.0)
        dims = (0.0, 0.0, 0.0)
    vert_count = len(bm.verts)
    face_count = len(bm.faces)
    bm.free()
    bpy.data.meshes.remove(eval_mesh)
    inverted = signed_volume <= 0.0
    return {
        "name": obj.name,
        "open_edges": open_edges,
        "non_manifold_edges": non_manifold_edges,
        "inverted": inverted,
        "signed_volume": signed_volume,
        "volume": abs(signed_volume),
        "bbox_min": bbox_min,
        "bbox_max": bbox_max,
        "dimensions": dims,
        "vertices": vert_count,
        "faces": face_count,
        "is_valid": open_edges == 0 and non_manifold_edges == 0 and not inverted,
    }


def boolean_op(
    target,
    cutter,
    operation="DIFFERENCE",
    remove_cutter=True,
    merge_dist=0.0005,
    solver="MANIFOLD",
):
    apply_transforms(target)
    apply_transforms(cutter)
    mod = target.modifiers.new(name="PrintBool", type="BOOLEAN")
    mod.operation = operation
    mod.solver = solver
    mod.object = cutter
    if solver == "EXACT":
        mod.use_self = True
        mod.use_hole_tolerant = True
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = target.evaluated_get(depsgraph)
    new_mesh = bpy.data.meshes.new_from_object(eval_obj)
    old_mesh = target.data
    target.modifiers.remove(mod)
    target.data = new_mesh
    new_mesh.name = old_mesh.name
    if old_mesh.users == 0:
        bpy.data.meshes.remove(old_mesh)
    if remove_cutter:
        delete_object(cutter)
    clean_manifold(target, merge_dist=merge_dist)
    return target


def place_on_bed(obj, z=0.0):
    apply_transforms(obj)
    zs = [v.co.z for v in obj.data.vertices]
    if not zs:
        return obj
    dz = z - min(zs)
    if abs(dz) > 1e-9:
        obj.data.transform(Matrix.Translation((0.0, 0.0, dz)))
        obj.data.update()
    return obj


def center_on_bed(obj, z=0.0):
    apply_transforms(obj)
    verts = obj.data.vertices
    if not verts:
        return obj
    xs = [v.co.x for v in verts]
    ys = [v.co.y for v in verts]
    zs = [v.co.z for v in verts]
    dx = -0.5 * (min(xs) + max(xs))
    dy = -0.5 * (min(ys) + max(ys))
    dz = z - min(zs)
    obj.data.transform(Matrix.Translation((dx, dy, dz)))
    obj.data.update()
    return obj


def duplicate_object(obj, name=None):
    new_mesh = obj.data.copy()
    new_obj = bpy.data.objects.new(name or f"{obj.name}_copy", new_mesh)
    bpy.context.scene.collection.objects.link(new_obj)
    new_obj.matrix_world = obj.matrix_world.copy()
    return new_obj


def arrange_on_plate(objects, gap=10.0, z=0.0):
    widths = []
    for obj in objects:
        center_on_bed(obj, z=z)
        xs = [v.co.x for v in obj.data.vertices]
        widths.append((max(xs) - min(xs)) if xs else 0.0)
    total_w = sum(widths) + gap * max(0, len(objects) - 1)
    cursor = -0.5 * total_w
    for obj, w in zip(objects, widths):
        target_x = cursor + 0.5 * w
        obj.data.transform(Matrix.Translation((target_x, 0.0, 0.0)))
        obj.data.update()
        cursor += w + gap
    return objects


def load_evaluated_blend_meshes(
    blend_path,
    object_names,
    scale=1.0,
    armature_name=None,
    pose_position="REST",
    modifier_overrides=None,
):
    bpy.ops.wm.open_mainfile(filepath=str(blend_path))
    if armature_name and armature_name in bpy.data.objects:
        rig = bpy.data.objects[armature_name]
        if rig.type == "ARMATURE":
            rig.data.pose_position = pose_position
    if modifier_overrides:
        for obj_name, overrides in modifier_overrides.items():
            if obj_name not in bpy.data.objects:
                continue
            obj = bpy.data.objects[obj_name]
            for mod_type, attrs in overrides.items():
                for mod in obj.modifiers:
                    if mod.type == mod_type:
                        for attr, val in attrs.items():
                            setattr(mod, attr, val)
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    extracted = {}
    for name in object_names:
        obj = bpy.data.objects[name]
        eval_obj = obj.evaluated_get(depsgraph)
        eval_mesh = bpy.data.meshes.new_from_object(eval_obj)
        eval_mesh.transform(obj.matrix_world)
        verts = [
            (v.co.x * scale, v.co.y * scale, v.co.z * scale)
            for v in eval_mesh.vertices
        ]
        faces = [tuple(p.vertices) for p in eval_mesh.polygons]
        bpy.data.meshes.remove(eval_mesh)
        extracted[name] = (verts, faces)
    return extracted


def build_mesh_from_pydata(name, verts, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    clean_manifold(obj)
    return obj


EYE_ARC = (
    (2, 4),
    (1, 3), (2, 3), (3, 3),
    (0, 2), (1, 2), (3, 2), (4, 2),
    (0, 1), (4, 1),
)


def loft_closed_rings(rings):
    bm = bmesh.new()
    bm_rings = [[bm.verts.new(pt) for pt in ring] for ring in rings]
    n = len(bm_rings[0])
    for r_idx in range(len(bm_rings) - 1):
        r0 = bm_rings[r_idx]
        r1 = bm_rings[r_idx + 1]
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
    bm.faces.new(list(reversed(bm_rings[0])))
    bm.faces.new(bm_rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bm.calc_volume(signed=True) < 0.0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return bm


def _d_profile_points(radius, flat_offset, segments=48):
    clamped = max(-radius * 0.9, min(radius * 0.9, flat_offset))
    half_angle = math.acos(clamped / radius)
    start_angle = math.pi * 0.5 + half_angle
    arc_span = 2.0 * math.pi - 2.0 * half_angle
    pts = []
    for i in range(segments + 1):
        a = start_angle + arc_span * (i / segments)
        pts.append((radius * math.cos(a), radius * math.sin(a)))
    return pts


def circle_profile_points(radius, segments=48):
    return [
        (
            radius * math.cos(2.0 * math.pi * i / segments),
            radius * math.sin(2.0 * math.pi * i / segments),
        )
        for i in range(segments)
    ]


def rounded_rect_points(width, depth, corner_radius, corner_segments=8):
    hx = width * 0.5
    hy = depth * 0.5
    r = max(0.05, min(corner_radius, hx - 0.05, hy - 0.05))
    corners = [
        (hx - r, hy - r, 0.0),
        (-hx + r, hy - r, math.pi * 0.5),
        (-hx + r, -hy + r, math.pi),
        (hx - r, -hy + r, math.pi * 1.5),
    ]
    pts = []
    for cx, cy, a0 in corners:
        for i in range(corner_segments + 1):
            a = a0 + (math.pi * 0.5) * (i / corner_segments)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def egg_profile_xz(rx, rz, center_z, taper, segments=64):
    pts = []
    for i in range(segments):
        a = 2.0 * math.pi * i / segments
        s = math.sin(a)
        c = math.cos(a)
        x = rx * c * (1.0 - taper * s)
        z = center_z + rz * s
        pts.append((x, z))
    return pts


def create_visor_prism(name, rx, rz, y_front, y_back, center_z, taper=0.10):
    prof = egg_profile_xz(rx, rz, center_z, taper, segments=64)
    rings = [
        [(x, y_front, z) for x, z in prof],
        [(x, y_back, z) for x, z in prof],
    ]
    bm = loft_closed_rings(rings)
    return make_mesh_object(name, bm)


def create_rounded_y_prism(name, width, height, radius, y_front, y_back, center_z):
    prof = rounded_rect_points(width, height, radius, corner_segments=8)
    rings = [
        [(x, y_front, center_z + z) for x, z in prof],
        [(x, y_back, center_z + z) for x, z in prof],
    ]
    bm = loft_closed_rings(rings)
    return make_mesh_object(name, bm)


def create_icosphere(name, radius, subdivisions=3, location=(0.0, 0.0, 0.0)):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdivisions, radius=radius)
    return make_mesh_object(name, bm, location=location)


def create_ellipsoid(name, rx, ry, rz, location=(0.0, 0.0, 0.0), segments=48, rings=24):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segments, v_segments=rings, radius=1.0)
    for v in bm.verts:
        v.co.x *= rx
        v.co.y *= ry
        v.co.z *= rz
    return make_mesh_object(name, bm, location=location)


def orient_flat_by_min_extent(obj):
    apply_transforms(obj)
    verts = [v.co.copy() for v in obj.data.vertices]
    if not verts:
        return obj
    center = sum(verts, Vector((0.0, 0.0, 0.0))) / len(verts)
    pts = [v - center for v in verts]
    best_dir = Vector((0.0, 0.0, 1.0))
    best_span = 1e9
    for ix in range(-6, 7):
        for iy in range(-6, 7):
            for iz in range(0, 7):
                if ix == 0 and iy == 0 and iz == 0:
                    continue
                d = Vector((ix, iy, iz)).normalized()
                projs = [p.dot(d) for p in pts]
                span = max(projs) - min(projs)
                if span < best_span:
                    best_span = span
                    best_dir = d
    rot = best_dir.rotation_difference(Vector((0.0, 0.0, 1.0)))
    obj.rotation_euler = rot.to_euler()
    return center_on_bed(obj, z=0.0)


def inflate_along_normals(obj, amount):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.normal_update()
    for v in bm.verts:
        v.co += v.normal * amount
    bm.normal_update()
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()
    return clean_manifold(obj)


def basis_euler(z_dir, ref_up=Vector((0.0, 0.0, 1.0))):
    z_axis = z_dir.normalized()
    y_proj = ref_up - z_axis * ref_up.dot(z_axis)
    if y_proj.length < 1e-5:
        y_proj = Vector((0.0, 1.0, 0.0))
    y_axis = y_proj.normalized()
    x_axis = y_axis.cross(z_axis).normalized()
    mat = Matrix((x_axis, y_axis, z_axis)).transposed()
    return mat.to_euler()


def create_dot_pixel(name, x, y, z_base, diameter, height):
    r0 = diameter * 0.5
    r1 = r0 - 0.06
    c_bot = circle_profile_points(r0, segments=20)
    c_top = circle_profile_points(r1, segments=20)
    rings = [
        [(x + px, y + py, z_base - 0.25) for px, py in c_bot],
        [(x + px, y + py, z_base + height - 0.12) for px, py in c_bot],
        [(x + px, y + py, z_base + height) for px, py in c_top],
    ]
    bm = loft_closed_rings(rings)
    return make_mesh_object(name, bm)


def export_plate(entries, out_dir, filename, gap=10.0):
    copies = []
    color_pairs = []
    for obj, color in entries:
        dup = duplicate_object(obj, name=f"{obj.name}_plate")
        copies.append(dup)
        color_pairs.append((dup, color, obj.name))
    arrange_on_plate(copies, gap=gap, z=0.0)
    out_path = export_3mf(color_pairs, Path(out_dir) / filename)
    for dup in copies:
        delete_object(dup)
    return out_path


def create_chamfered_box(
    name,
    size_x,
    size_y,
    size_z,
    bottom_chamfer=0.5,
    top_chamfer=0.4,
    corner_radius=2.0,
    corner_segments=8,
    location=(0.0, 0.0, 0.0),
):
    levels = []
    if bottom_chamfer > 0.0:
        levels.append((0.0, bottom_chamfer))
        levels.append((bottom_chamfer, 0.0))
    else:
        levels.append((0.0, 0.0))
    if top_chamfer > 0.0:
        levels.append((size_z - top_chamfer, 0.0))
        levels.append((size_z, top_chamfer))
    else:
        levels.append((size_z, 0.0))
    rings = []
    for z, inset in levels:
        pts = rounded_rect_points(
            size_x - 2.0 * inset,
            size_y - 2.0 * inset,
            max(0.2, corner_radius - inset),
            corner_segments=corner_segments,
        )
        rings.append([(x, y, z) for x, y in pts])
    bm = loft_closed_rings(rings)
    return make_mesh_object(name, bm, location=location)


def create_chamfered_cylinder(
    name,
    diameter,
    height,
    bottom_chamfer=0.5,
    top_chamfer=0.5,
    segments=64,
    location=(0.0, 0.0, 0.0),
):
    r = diameter * 0.5
    levels = []
    if bottom_chamfer > 0.0:
        levels.append((0.0, r - bottom_chamfer))
        levels.append((bottom_chamfer, r))
    else:
        levels.append((0.0, r))
    if top_chamfer > 0.0:
        levels.append((height - top_chamfer, r))
        levels.append((height, r - top_chamfer))
    else:
        levels.append((height, r))
    rings = [
        [(x, y, z) for x, y in circle_profile_points(rad, segments=segments)]
        for z, rad in levels
    ]
    bm = loft_closed_rings(rings)
    return make_mesh_object(name, bm, location=location)


def _swept_flat_peg_profile(radius, flat_bottom=0.25, segments=24):
    clamped = max(-radius * 0.85, min(radius * 0.85, radius - flat_bottom))
    half_angle = math.acos(clamped / radius)
    start_angle = -math.pi * 0.5 + half_angle
    arc_span = 2.0 * math.pi - 2.0 * half_angle
    pts = []
    for i in range(segments + 1):
        a = start_angle + arc_span * (i / segments)
        pts.append((radius * math.cos(a), radius * math.sin(a) + clamped))
    return pts


def create_stand_arm(
    name,
    hover_height=34.0,
    reach_y=26.0,
    spine_width=6.0,
    peg_diameter=4.0,
    bottom_peg_len=6.0,
    top_peg_len=10.0,
    flat_bottom=0.25,
    curve_steps=28,
):
    peg_r = peg_diameter * 0.5
    chamfer = 0.45
    peg_profile = _swept_flat_peg_profile(peg_r, flat_bottom=flat_bottom, segments=24)
    tip_profile = _swept_flat_peg_profile(peg_r - chamfer, flat_bottom=max(0.05, flat_bottom - chamfer * 0.5), segments=24)
    spine_r = spine_width * 0.5
    spine_h = peg_diameter - flat_bottom

    def _spine_ring(cx, cy, tx, ty):
        nx, ny = -ty, tx
        c = 0.4
        local = [
            (-spine_r + c, 0.0),
            (spine_r - c, 0.0),
            (spine_r, c),
            (spine_r, spine_h - c),
            (spine_r - c, spine_h),
            (-spine_r + c, spine_h),
            (-spine_r, spine_h - c),
            (-spine_r, c),
        ]
        return [(cx + nx * u, cy + ny * u, v) for u, v in local]

    p0 = (0.0, spine_r)
    p1 = (reach_y, spine_r + 2.0)
    p2 = (reach_y, hover_height - spine_r - 2.0)
    p3 = (0.0, hover_height - spine_r)

    def _bezier(t):
        u = 1.0 - t
        x = u**3 * p0[0] + 3 * u**2 * t * p1[0] + 3 * u * t**2 * p2[0] + t**3 * p3[0]
        y = u**3 * p0[1] + 3 * u**2 * t * p1[1] + 3 * u * t**2 * p2[1] + t**3 * p3[1]
        dx = 3 * u**2 * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t**2 * (p3[0] - p2[0])
        dy = 3 * u**2 * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t**2 * (p3[1] - p2[1])
        length = math.hypot(dx, dy) or 1.0
        return x, y, dx / length, dy / length

    spine_rings = []
    for i in range(curve_steps + 1):
        cx, cy, tx, ty = _bezier(i / curve_steps)
        spine_rings.append(_spine_ring(cx, cy, tx, ty))
    arm = make_mesh_object(name, loft_closed_rings(spine_rings))

    bot_rings = [
        [(u, -bottom_peg_len, v) for u, v in tip_profile],
        [(u, -bottom_peg_len + chamfer, v) for u, v in peg_profile],
        [(u, spine_r + 2.0, v) for u, v in peg_profile],
    ]
    bot_peg = make_mesh_object(f"{name}_bot_peg", loft_closed_rings(bot_rings))
    boolean_op(arm, bot_peg, operation="UNION")

    top_rings = [
        [(u, hover_height - spine_r - 2.0, v) for u, v in peg_profile],
        [(u, hover_height + top_peg_len - chamfer, v) for u, v in peg_profile],
        [(u, hover_height + top_peg_len, v) for u, v in tip_profile],
    ]
    top_peg = make_mesh_object(f"{name}_top_peg", loft_closed_rings(top_rings))
    boolean_op(arm, top_peg, operation="UNION")

    return center_on_bed(arm, z=0.0)


def create_keyed_peg(
    name,
    nominal_size=6.0,
    length=5.0,
    flat_ratio=0.65,
    tip_chamfer=0.5,
    bottom_chamfer=0.0,
    base_extension=0.0,
    segments=48,
    location=(0.0, 0.0, 0.0),
    rotation=(0.0, 0.0, 0.0),
):
    r = nominal_size * 0.5
    flat_y = r * flat_ratio
    c_top = min(tip_chamfer, r * 0.45, length * 0.45)
    c_bot = min(bottom_chamfer, r * 0.45, length * 0.45)
    z0 = -base_extension
    body_pts = _d_profile_points(r, flat_y, segments=segments)
    rings = []
    if c_bot > 0.0:
        bot_pts = _d_profile_points(r - c_bot, flat_y - c_bot, segments=segments)
        rings.append([(x, y, z0) for x, y in bot_pts])
        rings.append([(x, y, z0 + c_bot) for x, y in body_pts])
    else:
        rings.append([(x, y, z0) for x, y in body_pts])
    rings.append([(x, y, length - c_top) for x, y in body_pts])
    if c_top > 0.0:
        tip_pts = _d_profile_points(r - c_top, flat_y - c_top, segments=segments)
        rings.append([(x, y, length) for x, y in tip_pts])
    bm = loft_closed_rings(rings)
    return make_mesh_object(name, bm, location=location, rotation=rotation)


def create_keyed_socket_cutter(
    name,
    nominal_size=6.0,
    depth=5.0,
    clearance=0.20,
    flat_ratio=0.65,
    entry_chamfer=0.5,
    overcut=1.0,
    segments=48,
    location=(0.0, 0.0, 0.0),
    rotation=(0.0, 0.0, 0.0),
):
    r = nominal_size * 0.5 + clearance
    flat_y = nominal_size * 0.5 * flat_ratio + clearance
    c = min(entry_chamfer, depth * 0.45)
    bottom_pts = _d_profile_points(r, flat_y, segments=segments)
    rings = [
        [(x, y, -depth) for x, y in bottom_pts],
        [(x, y, -c) for x, y in bottom_pts],
    ]
    mouth_pts = _d_profile_points(r + c, flat_y + c, segments=segments) if c > 0.0 else bottom_pts
    if c > 0.0:
        rings.append([(x, y, 0.0) for x, y in mouth_pts])
    rings.append([(x, y, overcut) for x, y in mouth_pts])
    bm = loft_closed_rings(rings)
    return make_mesh_object(name, bm, location=location, rotation=rotation)


def _create_round_pocket_cutter(
    name,
    diameter,
    depth,
    entry_chamfer=0.4,
    overcut=1.0,
    segments=48,
    location=(0.0, 0.0, 0.0),
    rotation=(0.0, 0.0, 0.0),
):
    r = diameter * 0.5
    c = min(entry_chamfer, depth * 0.45)
    bottom_pts = circle_profile_points(r, segments=segments)
    rings = [
        [(x, y, -depth) for x, y in bottom_pts],
        [(x, y, -c) for x, y in bottom_pts],
    ]
    mouth_pts = circle_profile_points(r + c, segments=segments) if c > 0.0 else bottom_pts
    if c > 0.0:
        rings.append([(x, y, 0.0) for x, y in mouth_pts])
    rings.append([(x, y, overcut) for x, y in mouth_pts])
    bm = loft_closed_rings(rings)
    return make_mesh_object(name, bm, location=location, rotation=rotation)


def create_magnet_pocket_cutter(
    name,
    magnet_diameter=6.0,
    magnet_height=3.0,
    diameter_clearance=0.20,
    depth_clearance=0.20,
    entry_chamfer=0.4,
    overcut=1.0,
    segments=48,
    location=(0.0, 0.0, 0.0),
    rotation=(0.0, 0.0, 0.0),
):
    return _create_round_pocket_cutter(
        name=name,
        diameter=magnet_diameter + diameter_clearance,
        depth=magnet_height + depth_clearance,
        entry_chamfer=entry_chamfer,
        overcut=overcut,
        segments=segments,
        location=location,
        rotation=rotation,
    )


def create_rod_socket_cutter(
    name,
    rod_diameter=4.0,
    clearance=0.20,
    depth=6.0,
    entry_chamfer=0.5,
    overcut=1.0,
    segments=48,
    location=(0.0, 0.0, 0.0),
    rotation=(0.0, 0.0, 0.0),
):
    return _create_round_pocket_cutter(
        name=name,
        diameter=rod_diameter + clearance,
        depth=depth,
        entry_chamfer=entry_chamfer,
        overcut=overcut,
        segments=segments,
        location=location,
        rotation=rotation,
    )


def export_stl(obj, path):
    out_path = Path(path)
    ensure_dir(out_path.parent)
    select_only(obj)
    bpy.ops.wm.stl_export(
        filepath=str(out_path),
        export_selected_objects=True,
        global_scale=1.0,
        use_scene_unit=False,
        ascii_format=False,
        apply_modifiers=True,
        forward_axis="Y",
        up_axis="Z",
    )
    return out_path


def _normalize_hex_color(color):
    c = color.strip().lstrip("#").upper()
    if len(c) == 6:
        return f"#{c}FF"
    if len(c) == 8:
        return f"#{c}"
    raise ValueError(f"Invalid hex color: {color}")


def _extract_world_triangles(obj):
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = obj.evaluated_get(depsgraph)
    eval_mesh = bpy.data.meshes.new_from_object(eval_obj)
    eval_mesh.transform(obj.matrix_world)
    bm = bmesh.new()
    bm.from_mesh(eval_mesh)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.verts.ensure_lookup_table()
    verts = [(v.co.x, v.co.y, v.co.z) for v in bm.verts]
    tris = [(f.verts[0].index, f.verts[1].index, f.verts[2].index) for f in bm.faces]
    bm.free()
    bpy.data.meshes.remove(eval_mesh)
    return verts, tris


def export_3mf(objects_with_colors, path):
    out_path = Path(path)
    ensure_dir(out_path.parent)

    color_index = {}
    materials_xml = []
    objects_xml = []
    build_xml = []

    next_obj_id = 2
    for entry in objects_with_colors:
        if len(entry) == 2:
            obj, hex_color = entry
            display_name = obj.name
        else:
            obj, hex_color, display_name = entry
        norm_color = _normalize_hex_color(hex_color)
        if norm_color not in color_index:
            color_index[norm_color] = len(materials_xml)
            materials_xml.append(
                f'      <base name="Color_{len(materials_xml) + 1}" displaycolor="{norm_color}" />'
            )
        pindex = color_index[norm_color]
        verts, tris = _extract_world_triangles(obj)
        v_lines = [
            f'          <vertex x="{x:.5f}" y="{y:.5f}" z="{z:.5f}" />'
            for x, y, z in verts
        ]
        t_lines = [
            f'          <triangle v1="{a}" v2="{b}" v3="{c}" />'
            for a, b, c in tris
        ]
        safe_name = escape(display_name, {'"': "&quot;"})
        objects_xml.append(
            "\n".join(
                [
                    f'    <object id="{next_obj_id}" name="{safe_name}" type="model" pid="1" pindex="{pindex}">',
                    "      <mesh>",
                    "        <vertices>",
                    *v_lines,
                    "        </vertices>",
                    "        <triangles>",
                    *t_lines,
                    "        </triangles>",
                    "      </mesh>",
                    "    </object>",
                ]
            )
        )
        build_xml.append(f'    <item objectid="{next_obj_id}" />')
        next_obj_id += 1

    model_xml = "\n".join(
        [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">',
            "  <resources>",
            '    <basematerials id="1">',
            *materials_xml,
            "    </basematerials>",
            *objects_xml,
            "  </resources>",
            "  <build>",
            *build_xml,
            "  </build>",
            "</model>",
        ]
    )

    content_types_xml = "\n".join(
        [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
            '  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml" />',
            '  <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml" />',
            "</Types>",
        ]
    )

    rels_xml = "\n".join(
        [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
            '  <Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel" />',
            "</Relationships>",
        ]
    )

    with zipfile.ZipFile(out_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("[Content_Types].xml", content_types_xml.encode("utf-8"))
        zf.writestr("_rels/.rels", rels_xml.encode("utf-8"))
        zf.writestr("3D/3dmodel.model", model_xml.encode("utf-8"))

    return out_path
