import math
import os
import sys
import numpy as np
import bpy
from mathutils import Vector

OUT_DIR = os.path.dirname(os.path.abspath(__file__))
SCALE = 1.0 / 100.0


def sx(v: float) -> float:
    return (v - 256.0) * SCALE


def sz(v: float) -> float:
    return (256.0 - v) * SCALE


def hex_to_rgb_srgb(h: str):
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4))


def srgb_to_linear(arr: np.ndarray) -> np.ndarray:
    return np.where(arr <= 0.04045, arr / 12.92, ((arr + 0.055) / 1.055) ** 2.4)


def cubic_bezier_2d(p0, p1, p2, p3, steps=40):
    pts = []
    for i in range(steps):
        t = i / steps
        mt = 1.0 - t
        x = mt**3 * p0[0] + 3 * mt**2 * t * p1[0] + 3 * mt * t**2 * p2[0] + t**3 * p3[0]
        y = mt**3 * p0[1] + 3 * mt**2 * t * p1[1] + 3 * mt * t**2 * p2[1] + t**3 * p3[1]
        pts.append((x, y))
    return pts


def quad_to_cubic_2d(p0, q, p1):
    c1 = (p0[0] + (2.0 / 3.0) * (q[0] - p0[0]), p0[1] + (2.0 / 3.0) * (q[1] - p0[1]))
    c2 = (p1[0] + (2.0 / 3.0) * (q[0] - p1[0]), p1[1] + (2.0 / 3.0) * (q[1] - p1[1]))
    return p0, c1, c2, p1


def set_input(node, names, value):
    for name in names:
        if name in node.inputs:
            node.inputs[name].default_value = value
            return


def make_image_from_rgba(name: str, rgba_srgb: np.ndarray) -> bpy.types.Image:
    h, w, _ = rgba_srgb.shape
    flipped = np.flipud(np.clip(rgba_srgb, 0.0, 1.0)).astype(np.float32)
    png_path = os.path.join(OUT_DIR, f"{name.lower()}.png")
    img = bpy.data.images.new(name=name, width=w, height=h, alpha=True)
    img.colorspace_settings.name = "sRGB"
    img.pixels.foreach_set(flipped.ravel())
    img.filepath_raw = png_path
    img.file_format = "PNG"
    img.save()
    bpy.data.images.remove(img)
    loaded = bpy.data.images.load(png_path, check_existing=False)
    loaded.name = name
    loaded.colorspace_settings.name = "sRGB"
    loaded.pack()
    return loaded


def generate_d_texture(size: int = 1024) -> bpy.types.Image:
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    px = xx * (512.0 / size)
    py = yy * (512.0 / size)

    cx, cy, r_max = 132.0, 182.0, 295.0
    t_rad = np.clip(np.sqrt((px - cx) ** 2 + (py - cy) ** 2) / r_max, 0.0, 1.0)

    c0 = np.array(hex_to_rgb_srgb("#FFEF63"), dtype=np.float32)
    c1 = np.array(hex_to_rgb_srgb("#FBC234"), dtype=np.float32)
    c2 = np.array(hex_to_rgb_srgb("#F5A122"), dtype=np.float32)

    top = np.empty((size, size, 3), dtype=np.float32)
    m = t_rad <= 0.46
    a = np.clip(t_rad / 0.46, 0.0, 1.0)[..., None]
    b = np.clip((t_rad - 0.46) / 0.54, 0.0, 1.0)[..., None]
    top = np.where(m[..., None], c0 + (c1 - c0) * a, c1 + (c2 - c1) * b)

    x1, y1 = 125.0, 335.0
    x2, y2 = 405.0, 465.0
    vx, vy = x2 - x1, y2 - y1
    t_lin = np.clip(((px - x1) * vx + (py - y1) * vy) / (vx * vx + vy * vy), 0.0, 1.0)

    b0 = np.array(hex_to_rgb_srgb("#F3911E"), dtype=np.float32)
    b1 = np.array(hex_to_rgb_srgb("#EC791B"), dtype=np.float32)
    b2 = np.array(hex_to_rgb_srgb("#E56219"), dtype=np.float32)

    m2 = t_lin <= 0.52
    a2 = np.clip(t_lin / 0.52, 0.0, 1.0)[..., None]
    b2_t = np.clip((t_lin - 0.52) / 0.48, 0.0, 1.0)[..., None]
    bottom = np.where(m2[..., None], b0 + (b1 - b0) * a2, b1 + (b2 - b1) * b2_t)

    seg1 = cubic_bezier_2d((88, 398), (110, 330), (144, 312), (192, 312), steps=120)
    seg2 = cubic_bezier_2d((192, 312), (276, 312), (346, 276), (416, 190), steps=160)
    wave_pts = np.array(seg1 + seg2 + [(480.0, 170.0), (512.0, 160.0)], dtype=np.float32)
    wave_x = wave_pts[:, 0]
    wave_y = wave_pts[:, 1]
    order = np.argsort(wave_x)
    wave_y_at_px = np.interp(px, wave_x[order], wave_y[order], left=420.0, right=160.0)

    soft = 1.6
    mask = np.clip((py - wave_y_at_px + soft * 0.5) / soft, 0.0, 1.0)[..., None]
    rgb = top * (1.0 - mask) + bottom * mask
    rgba = np.concatenate([rgb, np.ones((size, size, 1), dtype=np.float32)], axis=-1)
    return make_image_from_rgba("D_Gradient_Tex", rgba)


def generate_leaf_texture(size: int = 512) -> bpy.types.Image:
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    px = xx * (512.0 / size)
    py = yy * (512.0 / size)
    x1, y1, x2, y2 = 116.0, 40.0, 216.0, 126.0
    vx, vy = x2 - x1, y2 - y1
    t = np.clip(((px - x1) * vx + (py - y1) * vy) / (vx * vx + vy * vy), 0.0, 1.0)

    c0 = np.array(hex_to_rgb_srgb("#8BCE53"), dtype=np.float32)
    c1 = np.array(hex_to_rgb_srgb("#70BA40"), dtype=np.float32)
    c2 = np.array(hex_to_rgb_srgb("#58A833"), dtype=np.float32)
    m = t <= 0.52
    a = np.clip(t / 0.52, 0.0, 1.0)[..., None]
    b = np.clip((t - 0.52) / 0.48, 0.0, 1.0)[..., None]
    rgb = np.where(m[..., None], c0 + (c1 - c0) * a, c1 + (c2 - c1) * b)
    rgba = np.concatenate([rgb, np.ones((size, size, 1), dtype=np.float32)], axis=-1)
    return make_image_from_rgba("Leaf_Gradient_Tex", rgba)


def generate_stem_texture(w: int = 128, h: int = 256) -> bpy.types.Image:
    yy, _ = np.mgrid[0:h, 0:w].astype(np.float32)
    t = np.clip(yy / (h - 1.0), 0.0, 1.0)[..., None]
    c0 = np.array(hex_to_rgb_srgb("#6EB83D"), dtype=np.float32)
    c1 = np.array(hex_to_rgb_srgb("#54A231"), dtype=np.float32)
    rgb = c0 + (c1 - c0) * t
    rgba = np.concatenate([rgb, np.ones((h, w, 1), dtype=np.float32)], axis=-1)
    return make_image_from_rgba("Stem_Gradient_Tex", rgba)


def build_glossy_material(name: str, image: bpy.types.Image, roughness=0.28, coat=0.65, coat_rough=0.14, sheen_tint=None, sheen_w=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (500, 0)

    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (180, 0)
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = image
    tex.extension = "EXTEND"
    tex.location = (-220, 120)
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])

    set_input(bsdf, ["Roughness"], roughness)
    set_input(bsdf, ["Metallic"], 0.0)
    set_input(bsdf, ["IOR"], 1.5)
    set_input(bsdf, ["Coat Weight", "Clearcoat"], coat)
    set_input(bsdf, ["Coat Roughness", "Clearcoat Roughness"], coat_rough)
    if sheen_w > 0.0:
        set_input(bsdf, ["Sheen Weight", "Sheen"], sheen_w)
        set_input(bsdf, ["Sheen Roughness"], 0.45)
        if sheen_tint is not None:
            set_input(bsdf, ["Sheen Tint"], (*srgb_to_linear(np.array(sheen_tint)), 1.0))

    return mat


def add_spline_from_beziers(curve_data, segments):
    sp = curve_data.splines.new("BEZIER")
    n = len(segments)
    sp.bezier_points.add(n - 1)
    sp.use_cyclic_u = True

    for i in range(n):
        p0, c1, c2, p3 = segments[i]
        bp = sp.bezier_points[i]
        bp.co = (sx(p0[0]), sz(p0[1]), 0.0)
        bp.handle_right_type = "FREE"
        bp.handle_left_type = "FREE"
        bp.handle_right = (sx(c1[0]), sz(c1[1]), 0.0)

        prev_p0, prev_c1, prev_c2, prev_p3 = segments[(i - 1) % n]
        bp.handle_left = (sx(prev_c2[0]), sz(prev_c2[1]), 0.0)


def create_d_object(mat):
    curve = bpy.data.curves.new("D_Body_Curve", type="CURVE")
    curve.dimensions = "2D"
    curve.fill_mode = "BOTH"
    curve.resolution_u = 32
    curve.extrude = 32.0 * SCALE
    curve.bevel_depth = 10.5 * SCALE
    curve.bevel_resolution = 10

    outer = [
        quad_to_cubic_2d((146, 153), (199, 153), (252, 153)),
        ((252, 153), (337, 153), (403, 221), (403, 308)),
        ((403, 308), (403, 395), (337, 463), (252, 463)),
        quad_to_cubic_2d((252, 463), (199, 463), (146, 463)),
        ((146, 463), (125.5, 463), (109, 446.5), (109, 426)),
        quad_to_cubic_2d((109, 426), (109, 308), (109, 190)),
        ((109, 190), (109, 169.5), (125.5, 153), (146, 153)),
    ]
    hole = [
        quad_to_cubic_2d((193, 220), (179, 220), (179, 234)),
        quad_to_cubic_2d((179, 234), (179, 308), (179, 382)),
        quad_to_cubic_2d((179, 382), (179, 396), (193, 396)),
        quad_to_cubic_2d((193, 396), (216.5, 396), (240, 396)),
        ((240, 396), (291, 396), (329, 358), (329, 308)),
        ((329, 308), (329, 258), (291, 220), (240, 220)),
        quad_to_cubic_2d((240, 220), (216.5, 220), (193, 220)),
    ]
    add_spline_from_beziers(curve, outer)
    add_spline_from_beziers(curve, hole)

    obj = bpy.data.objects.new("D_Body", curve)
    bpy.context.collection.objects.link(obj)
    obj.rotation_euler = (math.pi / 2.0, 0.0, 0.0)

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    mesh = obj.data
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    mesh.update()

    while len(mesh.uv_layers) > 0:
        mesh.uv_layers.remove(mesh.uv_layers[0])
    uv_layer = mesh.uv_layers.new(name="UVMap")
    mesh.uv_layers.active = uv_layer
    uv_layer.active_render = True
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            v = mesh.vertices[mesh.loops[li].vertex_index].co
            u = (v.x / SCALE + 256.0) / 512.0
            v_uv = (v.z / SCALE + 256.0) / 512.0
            uv_layer.data[li].uv = (u, v_uv)

    obj.data.materials.append(mat)
    return obj


def create_leaf_object(mat, half_thick=14.0, rings=16, segs=48):
    c1 = cubic_bezier_2d((116, 40), (176, 34), (218, 74), (216, 126), steps=segs)
    c2 = cubic_bezier_2d((216, 126), (156, 130), (114, 92), (116, 40), steps=segs)
    perim = [(sx(x), sz(y)) for (x, y) in (c1 + c2)]
    m = len(perim)
    cx, cz = sx(166.0), sz(83.0)
    ht = half_thick * SCALE
    pivot_x, pivot_z = sx(216.0), sz(126.0)

    verts = []
    uvs = []
    faces = []

    def add_vert(x, y, z):
        verts.append((x - pivot_x, y, z - pivot_z))
        uvs.append(((x / SCALE + 256.0) / 512.0, (z / SCALE + 256.0) / 512.0))
        return len(verts) - 1

    def y_profile(u):
        return ht * (max(0.0, 1.0 - (u ** 3.2)) ** (1.0 / 2.2))

    cf = add_vert(cx, -ht, cz)
    cb = add_vert(cx, ht, cz)

    front = []
    back = []
    for k in range(1, rings):
        u = math.sin((k / rings) * math.pi * 0.5)
        y = y_profile(u)
        f_ring = []
        b_ring = []
        for px, pz in perim:
            x = cx + (px - cx) * u
            z = cz + (pz - cz) * u
            f_ring.append(add_vert(x, -y, z))
            b_ring.append(add_vert(x, y, z))
        front.append(f_ring)
        back.append(b_ring)

    eq = [add_vert(px, 0.0, pz) for px, pz in perim]
    front.append(eq)
    back.append(eq)

    for j in range(m):
        n = (j + 1) % m
        faces.append((cf, front[0][j], front[0][n]))
        faces.append((cb, back[0][n], back[0][j]))

    for k in range(len(front) - 1):
        for j in range(m):
            n = (j + 1) % m
            faces.append((front[k][j], front[k + 1][j], front[k][n]))
            faces.append((front[k][n], front[k + 1][j], front[k + 1][n]))
            faces.append((back[k][j], back[k][n], back[k + 1][j]))
            faces.append((back[k][n], back[k + 1][n], back[k + 1][j]))

    mesh = bpy.data.meshes.new("Leaf_Mesh")
    mesh.from_pydata(verts, [], faces)
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    uv_layer = mesh.uv_layers.new(name="UVMap")
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            vi = mesh.loops[li].vertex_index
            uv_layer.data[li].uv = uvs[vi]
    mesh.update()

    obj = bpy.data.objects.new("Leaf", mesh)
    obj.location = (pivot_x, 0.0, pivot_z)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def create_stem_object(mat, tubular=28, radial=24, cap_rings=8):
    p0 = Vector((sx(230), 0.0, sz(137)))
    p1 = Vector((sx(233), 0.0, sz(111)))
    p2 = Vector((sx(246), 0.0, sz(90)))
    pivot = Vector((sx(230), 0.0, sz(139.5)))

    def eval_curve(t):
        mt = 1.0 - t
        return (mt * mt) * p0 + 2.0 * mt * t * p1 + (t * t) * p2

    def eval_tan(t):
        return (2.0 * (1.0 - t) * (p1 - p0) + 2.0 * t * (p2 - p1)).normalized()

    def radius_fn(t):
        return (6.0 + t * 2.9) * SCALE

    rings = []
    def add_ring(center, right_vec, rad):
        ring_pts = []
        for j in range(radial + 1):
            th = (j / radial) * math.tau
            pt = center + right_vec * (math.cos(th) * rad) + Vector((0.0, -math.sin(th) * rad, 0.0))
            ring_pts.append(pt - pivot)
        rings.append(ring_pts)

    c0 = eval_curve(0.0)
    t0 = eval_tan(0.0)
    r0_vec = Vector((t0.z, 0.0, -t0.x)).normalized()
    r0 = radius_fn(0.0)
    for i in range(cap_rings):
        phi = -math.pi * 0.5 + (i / cap_rings) * (math.pi * 0.5)
        add_ring(c0 + t0 * (math.sin(phi) * r0 * 0.45), r0_vec, max(0.0005, math.cos(phi) * r0))

    for i in range(tubular + 1):
        u = i / tubular
        c = eval_curve(u)
        tan = eval_tan(u)
        rv = Vector((tan.z, 0.0, -tan.x)).normalized()
        add_ring(c, rv, radius_fn(u))

    c1 = eval_curve(1.0)
    t1 = eval_tan(1.0)
    r1_vec = Vector((t1.z, 0.0, -t1.x)).normalized()
    r1 = radius_fn(1.0)
    for i in range(1, cap_rings + 1):
        phi = (i / cap_rings) * (math.pi * 0.5)
        add_ring(c1 + t1 * (math.sin(phi) * r1), r1_vec, max(0.0005, math.cos(phi) * r1))

    verts = []
    uvs = []
    faces = []
    stride = radial + 1
    for i, rpts in enumerate(rings):
        v_coord = 1.0 - (i / (len(rings) - 1))
        for j, p in enumerate(rpts):
            verts.append((p.x, p.y, p.z))
            uvs.append((j / radial, v_coord))

    for i in range(len(rings) - 1):
        for j in range(radial):
            a = i * stride + j
            b = (i + 1) * stride + j
            c = a + 1
            d = b + 1
            faces.append((a, c, b))
            faces.append((b, c, d))

    mesh = bpy.data.meshes.new("Stem_Mesh")
    mesh.from_pydata(verts, [], faces)
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    uv_layer = mesh.uv_layers.new(name="UVMap")
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            vi = mesh.loops[li].vertex_index
            uv_layer.data[li].uv = uvs[vi]
    mesh.update()

    obj = bpy.data.objects.new("Stem", mesh)
    obj.location = (pivot.x, pivot.y, pivot.z)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def add_area_light(name, loc, target, energy, color, size_x, size_y):
    data = bpy.data.lights.new(name=name, type="AREA")
    data.energy = energy
    data.color = color
    data.shape = "RECTANGLE"
    data.size = size_x
    data.size_y = size_y
    obj = bpy.data.objects.new(name=name, object_data=data)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    direction = Vector(target) - Vector(loc)
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    return obj


def setup_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 48
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.max_bounces = 6
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 4
    scene.cycles.transmission_bounces = 2
    try:
        scene.cycles.use_denoising = True
    except Exception:
        pass
    scene.render.fps = 24
    scene.frame_start = 1
    scene.frame_end = 120
    scene.render.resolution_x = 768
    scene.render.resolution_y = 768
    scene.render.image_settings.file_format = "PNG"
    try:
        if hasattr(scene.render, "use_stamp_date"):
            pass
    except Exception:
        pass
    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Punchy"
    except Exception:
        pass
    scene.view_settings.exposure = -0.35

    world = bpy.data.worlds.new("Studio_World")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.28, 0.22, 0.17, 1.0)
        bg.inputs["Strength"].default_value = 0.28

    add_area_light("Overhead_Softbox", (-0.6, -1.6, 5.5), (0.0, 0.0, 0.0), 140.0, (1.0, 0.98, 0.94), 8.0, 3.6)
    add_area_light("Left_Strip", (-5.5, -1.4, 1.0), (0.0, 0.0, 0.0), 95.0, (1.0, 0.97, 0.93), 2.4, 6.4)
    add_area_light("Right_Warm_Strip", (5.5, -1.0, 0.3), (0.0, 0.0, 0.0), 115.0, (1.0, 0.72, 0.42), 2.8, 6.4)
    add_area_light("Front_Soft_Fill", (-1.5, -6.5, 2.2), (0.0, 0.0, 0.0), 75.0, (1.0, 0.99, 0.96), 5.0, 3.8)
    add_area_light("Warm_Floor_Bounce", (0.0, -1.8, -5.0), (0.0, 0.0, 0.0), 55.0, (1.0, 0.68, 0.38), 7.0, 5.0)
    add_area_light("Back_Rim", (3.2, 4.2, 2.8), (0.0, 0.0, 0.0), 95.0, (1.0, 0.94, 0.84), 4.2, 3.2)

    cam_data = bpy.data.cameras.new("Camera")
    cam_data.lens = 65.0
    cam_obj = bpy.data.objects.new("Camera", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    cam_obj.location = (0.0, -10.5, 0.05)
    direction = Vector((0.0, 0.0, 0.0)) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_obj

    return scene, cam_obj


def add_animation(pivot, leaf, stem):
    leaf_base_rot = leaf.rotation_euler.copy()
    stem_base_rot = stem.rotation_euler.copy()

    def kf(obj, prop, frame, value):
        setattr(obj, prop, value)
        obj.keyframe_insert(data_path=prop, frame=frame)

    kf(pivot, "scale", 1, (1.0, 0.02, 1.0))
    kf(pivot, "scale", 22, (1.0, 1.0, 1.0))
    kf(pivot, "scale", 120, (1.0, 1.0, 1.0))

    pivot_rots = [
        (1, (0.0, 0.0, 0.0)),
        (24, (0.035, 0.0, -0.14)),
        (52, (0.02, 0.0, 0.22)),
        (78, (0.03, 0.0, math.pi * 0.42)),
        (92, (0.03, 0.0, math.pi * 1.62)),
        (120, (0.035, 0.0, math.tau - 0.52)),
    ]
    for f, rot in pivot_rots:
        kf(pivot, "rotation_euler", f, rot)

    for f in range(1, 121, 10):
        t = (f - 1) / 24.0
        z_bob = math.sin(t * 2.1) * 0.08 * min(1.0, f / 24.0)
        kf(pivot, "location", f, (0.0, 0.0, z_bob))

    leaf_frames = [
        (1, (0.0, 0.0, 0.0)),
        (16, (-0.08, 0.14, 0.12)),
        (34, (0.02, -0.04, -0.03)),
        (60, (-0.03, 0.05, 0.04)),
        (88, (0.02, -0.03, -0.03)),
        (120, (0.0, 0.0, 0.0)),
    ]
    for f, off in leaf_frames:
        kf(leaf, "rotation_euler", f, (leaf_base_rot.x + off[0], leaf_base_rot.y + off[1], leaf_base_rot.z + off[2]))

    stem_frames = [
        (1, (0.0, 0.0, 0.0)),
        (14, (0.08, -0.09, 0.0)),
        (30, (-0.02, 0.03, 0.0)),
        (62, (0.03, -0.03, 0.0)),
        (90, (-0.02, 0.02, 0.0)),
        (120, (0.0, 0.0, 0.0)),
    ]
    for f, off in stem_frames:
        kf(stem, "rotation_euler", f, (stem_base_rot.x + off[0], stem_base_rot.y + off[1], stem_base_rot.z + off[2]))


def main():
    scene, _ = setup_scene()

    d_tex = generate_d_texture(1024)
    leaf_tex = generate_leaf_texture(512)
    stem_tex = generate_stem_texture(128, 256)

    d_mat = build_glossy_material(
        "D_Candy_Orange",
        d_tex,
        roughness=0.28,
        coat=0.72,
        coat_rough=0.12,
        sheen_tint=hex_to_rgb_srgb("#FFB84D"),
        sheen_w=0.14,
    )
    leaf_mat = build_glossy_material(
        "Leaf_Candy_Green",
        leaf_tex,
        roughness=0.26,
        coat=0.65,
        coat_rough=0.14,
        sheen_tint=hex_to_rgb_srgb("#8BCE53"),
        sheen_w=0.12,
    )
    stem_mat = build_glossy_material(
        "Stem_Candy_Green",
        stem_tex,
        roughness=0.28,
        coat=0.55,
        coat_rough=0.16,
    )

    pivot = bpy.data.objects.new("D_Logo_Pivot", None)
    bpy.context.collection.objects.link(pivot)

    d_obj = create_d_object(d_mat)
    leaf_obj = create_leaf_object(leaf_mat)
    stem_obj = create_stem_object(stem_mat)

    for child in (d_obj, leaf_obj, stem_obj):
        child.parent = pivot

    add_animation(pivot, leaf_obj, stem_obj)

    bpy.ops.object.select_all(action="DESELECT")
    for obj in (pivot, d_obj, leaf_obj, stem_obj):
        obj.select_set(True)
    glb_path = os.path.join(OUT_DIR, "portfolio_d.glb")
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        use_selection=True,
        export_format="GLB",
        export_yup=True,
        export_apply=False,
        export_animations=True,
    )

    blend_path = os.path.join(OUT_DIR, "../../../3d/blender/logo-d-first.blend")
    [setattr(sp.params, "directory", b"//") for sc in bpy.data.screens for a in sc.areas for sp in a.spaces if sp.type == "FILE_BROWSER" and sp.params]
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)

    views = [
        ("preview_front.png", 1, (0.0, 0.0, 0.0), (1.0, 1.0, 1.0)),
        ("preview_hero_3q.png", 120, (0.05, 0.0, -0.52), (1.0, 1.0, 1.0)),
        ("preview_left_3q.png", 52, (0.04, 0.0, 0.52), (1.0, 1.0, 1.0)),
    ]
    scene.render.film_transparent = False
    world_bg = scene.world.node_tree.nodes.get("Background")
    if world_bg:
        world_bg.inputs["Color"].default_value = (0.85, 0.83, 0.80, 1.0)
        world_bg.inputs["Strength"].default_value = 0.48

    for fname, frame, rot, sc in views:
        scene.frame_set(frame)
        pivot.animation_data_clear()
        pivot.rotation_euler = rot
        pivot.scale = sc
        pivot.location = (0.0, 0.0, 0.0)
        scene.render.filepath = os.path.join(OUT_DIR, fname)
        bpy.ops.render.render(write_still=True)

    print("DONE:", blend_path, glb_path)


if __name__ == "__main__":
    main()
