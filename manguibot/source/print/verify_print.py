import argparse
import math
import sys
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

import bpy
from mathutils import Euler, Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))

import common

EXPECTED_DIRS = (
    "tolerance-coupon",
    "manguibot",
    "green-common",
    "green-builder",
    "green-designer",
    "green-explorer",
)

Z_TOLERANCE = 0.01

STL_EXPORT_TRANSFORMS = {
    "manguibot-shell": ((0.0, 0.0, 0.0), (0.0, -4.97403, -0.4)),
    "manguibot-visor": ((-math.pi * 0.5, 0.0, 0.0), (0.0, -49.5, -10.2)),
    "manguibot-arm-l": ((0.0, math.pi * 0.5, 0.0), (-24.44117, 1.92905, 40.96058)),
    "manguibot-arm-r": ((0.0, -math.pi * 0.5, 0.0), (24.44117, 1.92905, 40.96058)),
    "manguibot-stem": ((math.pi * 0.5, 0.0, -math.pi * 0.25), (56.57932, 60.43049, 7.83681)),
    "manguibot-leaf": ((-1.373401, 0.193658, -0.158925), (-8.15111, -88.66599, -12.15081)),
    "green-shell": ((0.0, 0.0, 0.0), (-0.00112, -3.89532, -0.35)),
    "green-visor": ((-math.pi * 0.5, 0.0, 0.0), (0.0, -33.0, -9.2)),
    "green-arm-l": ((0.0, math.pi * 0.5, 0.0), (-16.84378, 1.40742, 32.22836)),
    "green-arm-r": ((0.0, -math.pi * 0.5, 0.0), (16.84379, 1.40742, 32.22836)),
    "green-stem": ((1.325818, -0.451633, -0.354969), (24.83902, 50.76441, -9.64239)),
    "green-leaf-1": ((-1.19029, 0.0, 0.0), (8.45766, -59.52066, -17.2614)),
    "green-leaf-2": ((-1.405648, 0.0, 0.0), (-10.06421, -60.60503, -9.09349)),
    "builder-hardhat": ((0.0, 0.0, 0.0), (0.0, 2.9, -46.2)),
    "builder-hammer": ((0.0, math.pi * 0.5, 0.0), (-14.0, -0.4, 3.6)),
    "designer-beret": ((0.0, 0.0, 0.0), (-1.4, -0.56666, -46.2)),
    "designer-roller": ((math.pi * 0.5, 0.0, 0.0), (-0.7, 15.6, 4.4)),
    "explorer-pith-hat": ((0.0, 0.0, 0.0), (0.0, 0.0, -45.8)),
    "explorer-torch": ((math.pi * 0.5, 0.0, 0.0), (0.0, 14.5, 5.8)),
}

PALETTE = {
    "mango": ("#F56F0B", 0.36, 0.0),
    "lime": ("#8EDB5C", 0.38, 0.0),
    "screen": ("#1A1B26", 0.22, 0.05),
    "sun": ("#FFE22E", 0.25, 0.0),
    "stem": ("#4F9A1B", 0.42, 0.0),
    "leaf": ("#7CCB30", 0.40, 0.0),
    "stand": ("#2C2E3B", 0.35, 0.05),
    "hardhat": ("#F56F0B", 0.28, 0.0),
    "beret": ("#DD5207", 0.55, 0.0),
    "pith": ("#FFA216", 0.46, 0.0),
    "tool_steel": ("#8A919E", 0.30, 0.35),
    "tool_wood": ("#E8D5B0", 0.48, 0.0),
    "paper": ("#FBFBF9", 0.90, 0.0),
}


def _srgb_to_linear(c):
    if c <= 0.04045:
        return c / 12.92
    return ((c + 0.055) / 1.055) ** 2.4


def _hex_to_rgba(hex_str):
    h = hex_str.strip().lstrip("#")
    r = _srgb_to_linear(int(h[0:2], 16) / 255.0)
    g = _srgb_to_linear(int(h[2:4], 16) / 255.0)
    b = _srgb_to_linear(int(h[4:6], 16) / 255.0)
    return (r, g, b, 1.0)


def _import_stl(path, name=None):
    bpy.ops.wm.stl_import(filepath=str(path))
    obj = bpy.context.active_object
    if name:
        obj.name = name
    return obj


def _parse_3mf_transform(raw):
    if not raw:
        return Matrix.Identity(4)
    vals = [float(x) for x in raw.split()]
    if len(vals) != 12:
        return Matrix.Identity(4)
    return Matrix(
        (
            (vals[0], vals[3], vals[6], vals[9]),
            (vals[1], vals[4], vals[7], vals[10]),
            (vals[2], vals[5], vals[8], vals[11]),
            (0.0, 0.0, 0.0, 1.0),
        )
    )


def _load_3mf_objects(path):
    with zipfile.ZipFile(path, "r") as zf:
        xml_bytes = zf.read("3D/3dmodel.model")
    root = ET.fromstring(xml_bytes)
    ns = ""
    if root.tag.startswith("{"):
        ns = root.tag.split("}")[0] + "}"

    mesh_by_id = {}
    name_by_id = {}
    for obj_el in root.findall(f".//{ns}resources/{ns}object"):
        oid = obj_el.attrib.get("id", "")
        oname = obj_el.attrib.get("name", f"obj_{oid}")
        mesh_el = obj_el.find(f"{ns}mesh")
        if mesh_el is None:
            continue
        verts = [
            (
                float(v.attrib["x"]),
                float(v.attrib["y"]),
                float(v.attrib["z"]),
            )
            for v in mesh_el.findall(f"{ns}vertices/{ns}vertex")
        ]
        tris = [
            (
                int(t.attrib["v1"]),
                int(t.attrib["v2"]),
                int(t.attrib["v3"]),
            )
            for t in mesh_el.findall(f"{ns}triangles/{ns}triangle")
        ]
        mesh_by_id[oid] = (verts, tris)
        name_by_id[oid] = oname

    items = root.findall(f".//{ns}build/{ns}item")
    entries = []
    if items:
        for idx, item in enumerate(items):
            oid = item.attrib.get("objectid", "")
            if oid not in mesh_by_id:
                continue
            mat = _parse_3mf_transform(item.attrib.get("transform", ""))
            verts, tris = mesh_by_id[oid]
            t_verts = [tuple(mat @ Vector(v)) for v in verts]
            entries.append((name_by_id[oid] or f"item_{idx}", t_verts, tris))
    else:
        for oid, (verts, tris) in mesh_by_id.items():
            entries.append((name_by_id[oid], verts, tris))
    return entries


def _check_entry(label, obj):
    info = common.check_manifold(obj)
    z_min = info["bbox_min"][2]
    ok = (
        info["open_edges"] == 0
        and info["non_manifold_edges"] == 0
        and info["signed_volume"] > 0.0
        and abs(z_min) <= Z_TOLERANCE
    )
    return {
        "label": label,
        "ok": ok,
        "open_edges": info["open_edges"],
        "non_manifold_edges": info["non_manifold_edges"],
        "volume": info["signed_volume"],
        "z_min": z_min,
        "dimensions": info["dimensions"],
    }


def verify_all_exports(print_dir):
    results = []
    missing_dirs = []
    for sub in EXPECTED_DIRS:
        sub_path = print_dir / sub
        if not sub_path.is_dir():
            missing_dirs.append(sub)
            continue
        stl_files = sorted(sub_path.glob("*.stl"))
        mf_files = sorted(sub_path.glob("*.3mf"))
        if not stl_files and not mf_files:
            missing_dirs.append(sub)
            continue

        for stl in stl_files:
            common.reset_scene_mm()
            obj = _import_stl(stl, name=stl.stem)
            results.append(_check_entry(f"{sub}/{stl.name}", obj))

        for mf in mf_files:
            entries = _load_3mf_objects(mf)
            if not entries:
                results.append(
                    {
                        "label": f"{sub}/{mf.name} (empty)",
                        "ok": False,
                        "open_edges": -1,
                        "non_manifold_edges": -1,
                        "volume": 0.0,
                        "z_min": 0.0,
                        "dimensions": (0.0, 0.0, 0.0),
                    }
                )
                continue
            for obj_name, verts, tris in entries:
                common.reset_scene_mm()
                mesh = bpy.data.meshes.new(obj_name)
                mesh.from_pydata(verts, [], tris)
                mesh.update()
                obj = bpy.data.objects.new(obj_name, mesh)
                bpy.context.scene.collection.objects.link(obj)
                results.append(_check_entry(f"{sub}/{mf.name}::{obj_name}", obj))

    header = f"{'PART':<58} {'OPEN':>4} {'NM':>4} {'VOL(mm3)':>10} {'Z_MIN':>8} {'DIMS(mm)':>22} {'STATUS':>6}"
    print(header)
    print("-" * len(header))
    for r in results:
        dims = f"{r['dimensions'][0]:.1f}x{r['dimensions'][1]:.1f}x{r['dimensions'][2]:.1f}"
        status = "PASS" if r["ok"] else "FAIL"
        print(
            f"{r['label']:<58} {r['open_edges']:>4} {r['non_manifold_edges']:>4} "
            f"{r['volume']:>10.1f} {r['z_min']:>8.4f} {dims:>22} {status:>6}"
        )

    failed = [r for r in results if not r["ok"]]
    print("-" * len(header))
    print(f"Checked {len(results)} meshes across {len(EXPECTED_DIRS)} folders: {len(results) - len(failed)} PASS, {len(failed)} FAIL")
    if missing_dirs:
        print(f"Missing or empty folders: {', '.join(missing_dirs)}")
        return False
    return len(failed) == 0 and len(results) > 0


def _ensure_material(key):
    mat_name = f"Mat_{key}"
    if mat_name in bpy.data.materials:
        return bpy.data.materials[mat_name]
    hex_col, rough, metal = PALETTE[key]
    mat = bpy.data.materials.new(mat_name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = _hex_to_rgba(hex_col)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.45
    return mat


def _apply_material(obj, key, smooth=True):
    mat = _ensure_material(key)
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    if smooth:
        obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
        mod = obj.modifiers.new("EdgeSplit", "EDGE_SPLIT")
        mod.split_angle = math.radians(36.0)
        mod.use_edge_angle = True


def _apply_faceplate_materials(obj, z_threshold):
    screen_mat = _ensure_material("screen")
    sun_mat = _ensure_material("sun")
    obj.data.materials.clear()
    obj.data.materials.append(screen_mat)
    obj.data.materials.append(sun_mat)
    verts = obj.data.vertices
    for poly in obj.data.polygons:
        z_avg = sum(verts[vi].co.z for vi in poly.vertices) / len(poly.vertices)
        poly.material_index = 1 if z_avg > z_threshold else 0
        poly.use_smooth = True
    mod = obj.modifiers.new("EdgeSplit", "EDGE_SPLIT")
    mod.split_angle = math.radians(36.0)
    mod.use_edge_angle = True


def _stl_to_assembled_matrix(part_key):
    rot_euler, offset = STL_EXPORT_TRANSFORMS[part_key]
    r_mat = Euler(rot_euler, "XYZ").to_matrix().to_4x4()
    t_mat = Matrix.Translation(offset)
    return (t_mat @ r_mat).inverted()


def _faceplate_matrix(seat_y, center_z):
    return Matrix.Translation((0.0, seat_y, center_z)) @ Euler((math.pi * 0.5, 0.0, 0.0), "XYZ").to_matrix().to_4x4()


def _place_stand_arm(obj, stand_com_y, base_height, bottom_peg_len, spine_width, offset=(0.0, 0.0, 0.0)):
    verts = obj.data.vertices
    min_x = min(v.co.x for v in verts)
    min_y = min(v.co.y for v in verts)
    min_z = min(v.co.z for v in verts)
    max_z = max(v.co.z for v in verts)
    peg_local_x = min_x + spine_width * 0.5
    peg_local_y = min_y + bottom_peg_len
    peg_local_z = 0.5 * (min_z + max_z)

    rot = Euler((0.0, 0.0, math.pi * 0.5), "XYZ").to_matrix().to_4x4() @ Euler((math.pi * 0.5, 0.0, 0.0), "XYZ").to_matrix().to_4x4()
    shift_to_origin = Matrix.Translation((-peg_local_x, -peg_local_y, -peg_local_z))
    world_target = Matrix.Translation((offset[0], stand_com_y + offset[1], base_height + offset[2]))
    obj.matrix_world = world_target @ rot @ shift_to_origin


def _tool_assembled_matrix(part_key):
    base_inv = _stl_to_assembled_matrix(part_key)
    grip_pos = (-28.5, -1.2 - 4.0, 10.6)
    grip_rot = Euler((math.pi * 0.5 - 0.18, 0.0, 0.0), "XYZ").to_matrix().to_4x4()
    return Matrix.Translation(grip_pos) @ grip_rot @ Matrix.Translation((0.0, 0.0, -14.0)) @ base_inv


def _link_to_collection(obj, coll):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    coll.objects.link(obj)


def _new_collection(name):
    coll = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(coll)
    return coll


def _spawn_stl(print_dir, rel_path, name, coll, mat_key=None, faceplate_z=None):
    obj = _import_stl(print_dir / rel_path, name=name)
    _link_to_collection(obj, coll)
    if faceplate_z is not None:
        _apply_faceplate_materials(obj, faceplate_z)
    elif mat_key is not None:
        _apply_material(obj, mat_key, smooth=True)
    return obj


def _build_manguibot_assembly(print_dir, coll, origin=(0.0, 0.0, 0.0), exploded=False, prefix="MB"):
    ox, oy, oz = origin
    z_lift = 8.0 + 34.0 - 0.4
    base_t = Matrix.Translation((ox, oy, oz + z_lift))
    objs = {}

    def _add(part_key, rel_path, mat_key=None, fp_z=None, extra=(0.0, 0.0, 0.0), custom_mat=None):
        o = _spawn_stl(print_dir, rel_path, f"{prefix}_{part_key}", coll, mat_key=mat_key, faceplate_z=fp_z)
        m = custom_mat if custom_mat is not None else _stl_to_assembled_matrix(part_key)
        o.matrix_world = Matrix.Translation(extra) @ base_t @ m
        objs[part_key] = o
        return o

    _add("manguibot-shell", "manguibot/manguibot-shell.stl", mat_key="mango")
    _add(
        "manguibot-visor",
        "manguibot/manguibot-visor.stl",
        mat_key="screen",
        extra=(0.0, -34.0, 0.0) if exploded else (0.0, 0.0, 0.0),
    )

    fp_happy_mat = _faceplate_matrix(-24.5, 49.0)
    _add(
        "manguibot-face-happy",
        "manguibot/manguibot-face-happy.stl",
        fp_z=4.62,
        extra=(0.0, -64.0, 0.0) if exploded else (0.0, 0.0, 0.0),
        custom_mat=fp_happy_mat,
    )
    if exploded:
        _add(
            "manguibot-face-giggle",
            "manguibot/manguibot-face-giggle.stl",
            fp_z=4.62,
            extra=(-38.0, -64.0, 0.0),
            custom_mat=fp_happy_mat,
        )
        _add(
            "manguibot-face-wink",
            "manguibot/manguibot-face-wink.stl",
            fp_z=4.62,
            extra=(38.0, -64.0, 0.0),
            custom_mat=fp_happy_mat,
        )

    _add(
        "manguibot-arm-l",
        "manguibot/manguibot-arm-l.stl",
        mat_key="mango",
        extra=(26.0, 0.0, 0.0) if exploded else (0.0, 0.0, 0.0),
    )
    _add(
        "manguibot-arm-r",
        "manguibot/manguibot-arm-r.stl",
        mat_key="mango",
        extra=(-26.0, 0.0, 0.0) if exploded else (0.0, 0.0, 0.0),
    )
    _add(
        "manguibot-stem",
        "manguibot/manguibot-stem.stl",
        mat_key="stem",
        extra=(0.0, 0.0, 22.0) if exploded else (0.0, 0.0, 0.0),
    )
    _add(
        "manguibot-leaf",
        "manguibot/manguibot-leaf.stl",
        mat_key="leaf",
        extra=(-20.0, 6.0, 36.0) if exploded else (0.0, 0.0, 0.0),
    )

    stand_base = _spawn_stl(print_dir, "manguibot/manguibot-stand-base.stl", f"{prefix}_stand_base", coll, mat_key="stand")
    stand_base.matrix_world = Matrix.Translation((ox, oy + 5.5, oz + (-22.0 if exploded else 0.0)))
    objs["manguibot-stand-base"] = stand_base

    stand_arm = _spawn_stl(print_dir, "manguibot/manguibot-stand-arm.stl", f"{prefix}_stand_arm", coll, mat_key="stand")
    _place_stand_arm(
        stand_arm,
        stand_com_y=oy + 5.5,
        base_height=oz + 8.0,
        bottom_peg_len=6.0,
        spine_width=6.0,
        offset=(ox, 16.0 if exploded else 0.0, -10.0 if exploded else 0.0),
    )
    objs["manguibot-stand-arm"] = stand_arm
    return objs


CREW_SPECS = {
    "builder": {
        "hat": ("builder-hardhat", "green-builder/builder-hardhat.stl", "hardhat"),
        "tool": ("builder-hammer", "green-builder/builder-hammer.stl", "tool_steel"),
        "face": ("green-face-focused", "green-common/green-face-focused.stl"),
        "alt_face": ("green-face-happy", "green-common/green-face-happy.stl"),
    },
    "designer": {
        "hat": ("designer-beret", "green-designer/designer-beret.stl", "beret"),
        "tool": ("designer-roller", "green-designer/designer-roller.stl", "tool_wood"),
        "face": ("green-face-happy", "green-common/green-face-happy.stl"),
        "alt_face": ("green-face-focused", "green-common/green-face-focused.stl"),
    },
    "explorer": {
        "hat": ("explorer-pith-hat", "green-explorer/explorer-pith-hat.stl", "pith"),
        "tool": ("explorer-torch", "green-explorer/explorer-torch.stl", "tool_steel"),
        "face": ("green-face-happy", "green-common/green-face-happy.stl"),
        "alt_face": ("green-face-focused", "green-common/green-face-focused.stl"),
    },
}


def _build_crew_assembly(print_dir, coll, role, origin=(0.0, 0.0, 0.0), exploded=False, prefix=None):
    ox, oy, oz = origin
    spec = CREW_SPECS[role]
    tag = prefix or f"GR_{role}"
    z_lift = 7.0 + 24.0 - 0.35
    base_t = Matrix.Translation((ox, oy, oz + z_lift))
    objs = {}

    def _add(part_key, rel_path, mat_key=None, fp_z=None, extra=(0.0, 0.0, 0.0), custom_mat=None):
        o = _spawn_stl(print_dir, rel_path, f"{tag}_{part_key}", coll, mat_key=mat_key, faceplate_z=fp_z)
        m = custom_mat if custom_mat is not None else _stl_to_assembled_matrix(part_key)
        o.matrix_world = Matrix.Translation(extra) @ base_t @ m
        objs[part_key] = o
        return o

    _add("green-shell", "green-common/green-shell.stl", mat_key="lime")
    _add(
        "green-visor",
        "green-common/green-visor.stl",
        mat_key="screen",
        extra=(0.0, -26.0, 0.0) if exploded else (0.0, 0.0, 0.0),
    )

    fp_mat = _faceplate_matrix(-20.0, 33.0)
    fp_key, fp_rel = spec["face"]
    _add(
        fp_key,
        fp_rel,
        fp_z=4.42,
        extra=(-14.0 if exploded else 0.0, -50.0 if exploded else 0.0, 0.0),
        custom_mat=fp_mat,
    )
    if exploded:
        alt_key, alt_rel = spec["alt_face"]
        _add(
            alt_key,
            alt_rel,
            fp_z=4.42,
            extra=(16.0, -50.0, 0.0),
            custom_mat=fp_mat,
        )

    _add(
        "green-arm-l",
        "green-common/green-arm-l.stl",
        mat_key="lime",
        extra=(22.0, 0.0, 0.0) if exploded else (0.0, 0.0, 0.0),
    )
    _add(
        "green-arm-r",
        "green-common/green-arm-r.stl",
        mat_key="lime",
        extra=(-22.0, 0.0, 0.0) if exploded else (0.0, 0.0, 0.0),
    )

    tool_key, tool_rel, tool_mat = spec["tool"]
    _add(
        tool_key,
        tool_rel,
        mat_key=tool_mat,
        extra=(-38.0, -18.0, -2.0) if exploded else (0.0, 0.0, 0.0),
        custom_mat=_tool_assembled_matrix(tool_key),
    )

    hat_key, hat_rel, hat_mat = spec["hat"]
    _add(
        hat_key,
        hat_rel,
        mat_key=hat_mat,
        extra=(0.0, 0.0, 26.0) if exploded else (0.0, 0.0, 0.0),
    )

    _add(
        "green-stem",
        "green-common/green-stem.stl",
        mat_key="stem",
        extra=(0.0, 12.0, 46.0) if exploded else (0.0, 0.0, 0.0),
    )
    _add(
        "green-leaf-1",
        "green-common/green-leaf-1.stl",
        mat_key="leaf",
        extra=(-16.0, 16.0, 56.0) if exploded else (0.0, 0.0, 0.0),
    )
    _add(
        "green-leaf-2",
        "green-common/green-leaf-2.stl",
        mat_key="leaf",
        extra=(16.0, 6.0, 60.0) if exploded else (0.0, 0.0, 0.0),
    )

    stand_base = _spawn_stl(print_dir, "green-common/green-stand-base.stl", f"{tag}_stand_base", coll, mat_key="stand")
    stand_base.matrix_world = Matrix.Translation((ox, oy + 4.5, oz + (-18.0 if exploded else 0.0)))
    objs["green-stand-base"] = stand_base

    stand_arm = _spawn_stl(print_dir, "green-common/green-stand-arm.stl", f"{tag}_stand_arm", coll, mat_key="stand")
    _place_stand_arm(
        stand_arm,
        stand_com_y=oy + 4.5,
        base_height=oz + 7.0,
        bottom_peg_len=5.0,
        spine_width=5.6,
        offset=(ox, 14.0 if exploded else 0.0, -8.0 if exploded else 0.0),
    )
    objs["green-stand-arm"] = stand_arm
    return objs


def _build_coupon_and_plates(print_dir, coll, origin=(0.0, -200.0, 0.0)):
    ox, oy, oz = origin
    base = _spawn_stl(print_dir, "tolerance-coupon/coupon-base.stl", "Coupon_Base", coll, mat_key="mango")
    base.matrix_world = Matrix.Translation((ox, oy, oz))

    peg = _spawn_stl(print_dir, "tolerance-coupon/coupon-peg.stl", "Coupon_Peg", coll, mat_key="lime")
    peg.matrix_world = Matrix.Translation((ox + 38.0, oy + 2.0, oz))

    plate_files = (
        ("manguibot/manguibot-plate-mango.3mf", "mango"),
        ("manguibot/manguibot-plate-screen.3mf", "screen"),
        ("manguibot/manguibot-plate-green.3mf", "leaf"),
        ("manguibot/manguibot-plate-stand.3mf", "stand"),
        ("green-common/green-plate-lime.3mf", "lime"),
        ("green-common/green-plate-screen.3mf", "screen"),
        ("green-common/green-plate-leaves.3mf", "leaf"),
        ("green-common/green-plate-stand.3mf", "stand"),
        ("green-builder/green-builder-plate.3mf", "hardhat"),
        ("green-designer/green-designer-plate.3mf", "beret"),
        ("green-explorer/green-explorer-plate.3mf", "pith"),
    )
    cursor_x = ox + 130.0
    for rel, mat_key in plate_files:
        entries = _load_3mf_objects(print_dir / rel)
        plate_objs = []
        for idx, (oname, verts, tris) in enumerate(entries):
            mesh = bpy.data.meshes.new(f"Plate_{Path(rel).stem}_{idx}")
            mesh.from_pydata(verts, [], tris)
            mesh.update()
            o = bpy.data.objects.new(f"Plate_{oname}", mesh)
            coll.objects.link(o)
            _apply_material(o, mat_key, smooth=True)
            plate_objs.append(o)
        if not plate_objs:
            continue
        all_xs = [v.co.x for o in plate_objs for v in o.data.vertices]
        span_x = (max(all_xs) - min(all_xs)) if all_xs else 80.0
        shift_x = cursor_x - min(all_xs)
        for o in plate_objs:
            o.matrix_world = Matrix.Translation((shift_x, oy, oz))
        cursor_x += span_x + 30.0

    return [base, peg]


def _setup_studio(scene):
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 1200
    scene.render.resolution_y = 900
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"

    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0.0
    scene.view_settings.gamma = 1.0

    world = bpy.data.worlds.new("StudioWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = _hex_to_rgba("#FBFBF9")
    bg.inputs["Strength"].default_value = 0.92

    studio_coll = _new_collection("00_Studio")

    cam_data = bpy.data.cameras.new("StudioCamera")
    cam_data.lens = 65.0
    cam_data.clip_start = 1.0
    cam_data.clip_end = 10000.0
    cam_obj = bpy.data.objects.new("StudioCamera", cam_data)
    studio_coll.objects.link(cam_obj)
    scene.camera = cam_obj

    lights = [
        ("KeyLight", (2.4, -3.2, 2.8), 2.4, 18.0, (1.0, 0.98, 0.95)),
        ("FillLight", (-3.0, -2.2, 1.8), 1.1, 35.0, (0.94, 0.97, 1.0)),
        ("RimLight", (0.6, 3.2, 2.4), 1.3, 22.0, (1.0, 0.99, 0.96)),
    ]
    light_objs = []
    for lname, direction, energy, angle_deg, color in lights:
        ldata = bpy.data.lights.new(lname, type="SUN")
        ldata.energy = energy
        ldata.angle = math.radians(angle_deg)
        ldata.color = color
        lobj = bpy.data.objects.new(lname, ldata)
        studio_coll.objects.link(lobj)
        light_objs.append((lobj, Vector(direction).normalized()))

    return cam_obj, light_objs, studio_coll


def _world_bbox(objs):
    bpy.context.view_layer.update()
    pts = []
    for o in objs:
        m = o.matrix_world
        for corner in o.bound_box:
            pts.append(m @ Vector(corner))
    min_v = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    max_v = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return min_v, max_v


def _frame_and_render(scene, cam_obj, light_objs, target_objs, out_path, azim_deg, elev_deg, fill_ratio=0.78, center_override=None, radius_override=None):
    min_v, max_v = _world_bbox(target_objs)
    center = Vector(center_override) if center_override is not None else 0.5 * (min_v + max_v)
    ext = max_v - min_v
    radius = radius_override if radius_override is not None else max(ext.length * 0.5, 10.0)

    az = math.radians(azim_deg)
    el = math.radians(elev_deg)
    view_dir = Vector(
        (
            math.sin(az) * math.cos(el),
            -math.cos(az) * math.cos(el),
            math.sin(el),
        )
    ).normalized()

    fov_x = cam_obj.data.angle_x
    fov_y = cam_obj.data.angle_y
    fov_min = min(fov_x, fov_y)

    up = Vector((0.0, 0.0, 1.0))
    right = view_dir.cross(up)
    if right.length < 1e-4:
        right = Vector((1.0, 0.0, 0.0))
    right.normalize()
    cam_up = right.cross(view_dir).normalized()

    if radius_override is None:
        bpy.context.view_layer.update()
        max_u = 0.0
        max_v_proj = 0.0
        for o in target_objs:
            m = o.matrix_world
            for corner in o.bound_box:
                rel = (m @ Vector(corner)) - center
                max_u = max(max_u, abs(rel.dot(right)))
                max_v_proj = max(max_v_proj, abs(rel.dot(cam_up)))
        dist_x = (max_u / fill_ratio) / math.tan(fov_x * 0.5)
        dist_y = (max_v_proj / fill_ratio) / math.tan(fov_y * 0.5)
        dist = max(dist_x, dist_y, radius * 1.6) + radius * 0.35
    else:
        dist = (radius / fill_ratio) / math.tan(fov_min * 0.5)

    cam_pos = center + view_dir * dist
    cam_obj.location = cam_pos
    cam_obj.rotation_euler = (center - cam_pos).to_track_quat("-Z", "Y").to_euler()

    for lobj, ldir in light_objs:
        lpos = center + ldir * max(dist, 200.0)
        lobj.location = lpos
        lobj.rotation_euler = (center - lpos).to_track_quat("-Z", "Y").to_euler()

    scene.render.filepath = str(out_path)
    bpy.ops.render.render(write_still=True)


def _set_collection_visibility(all_colls, visible_colls):
    vis_set = set(visible_colls)
    for c in all_colls:
        hide = c not in vis_set
        c.hide_render = hide
        c.hide_viewport = hide


def build_demo_and_render(print_dir, renders_dir=None, demo_blend=None):
    scene = common.reset_scene_mm()
    cam_obj, light_objs, studio_coll = _setup_studio(scene)

    c_lineup = _new_collection("01_Assembled_Lineup")
    c_exp_hero = _new_collection("02_Exploded_Hero")
    c_exp_crew = _new_collection("03_Exploded_Crew")
    c_plates = _new_collection("04_Print_Plates_And_Coupon")

    hero_objs = _build_manguibot_assembly(print_dir, c_lineup, origin=(-140.0, 0.0, 0.0), exploded=False, prefix="Lineup_MB")
    builder_objs = _build_crew_assembly(print_dir, c_lineup, "builder", origin=(-25.0, 0.0, 0.0), exploded=False, prefix="Lineup_Builder")
    designer_objs = _build_crew_assembly(print_dir, c_lineup, "designer", origin=(75.0, 0.0, 0.0), exploded=False, prefix="Lineup_Designer")
    explorer_objs = _build_crew_assembly(print_dir, c_lineup, "explorer", origin=(175.0, 0.0, 0.0), exploded=False, prefix="Lineup_Explorer")

    exp_hero_objs = _build_manguibot_assembly(print_dir, c_exp_hero, origin=(0.0, 220.0, 0.0), exploded=True, prefix="Exp_MB")

    exp_builder_objs = _build_crew_assembly(print_dir, c_exp_crew, "builder", origin=(-200.0, 220.0, 0.0), exploded=True, prefix="Exp_Builder")
    exp_designer_objs = _build_crew_assembly(print_dir, c_exp_crew, "designer", origin=(0.0, 220.0, 0.0), exploded=True, prefix="Exp_Designer")
    exp_explorer_objs = _build_crew_assembly(print_dir, c_exp_crew, "explorer", origin=(200.0, 220.0, 0.0), exploded=True, prefix="Exp_Explorer")

    coupon_objs = _build_coupon_and_plates(print_dir, c_plates, origin=(-140.0, -220.0, 0.0))

    content_colls = [c_lineup, c_exp_hero, c_exp_crew, c_plates]

    if renders_dir is not None:
        out_dir = common.ensure_dir(renders_dir)
        all_scene_objs = [o for c in content_colls for o in c.objects]

        def _isolate(target_list):
            tset = set(target_list)
            for o in all_scene_objs:
                o.hide_render = o not in tset

        _set_collection_visibility(content_colls, content_colls)

        hero_list = list(hero_objs.values())
        builder_list = list(builder_objs.values())
        designer_list = list(designer_objs.values())
        explorer_list = list(explorer_objs.values())
        exp_hero_list = list(exp_hero_objs.values())
        exp_builder_list = list(exp_builder_objs.values())
        exp_designer_list = list(exp_designer_objs.values())
        exp_explorer_list = list(exp_explorer_objs.values())

        shots = [
            ("manguibot-assembled-front.png", hero_list, 0.0, 8.0, 0.80, None, None),
            ("manguibot-assembled-3q.png", hero_list, 30.0, 14.0, 0.80, None, None),
            ("manguibot-assembled-back.png", hero_list, 152.0, 16.0, 0.80, None, None),
            ("manguibot-exploded.png", exp_hero_list, 32.0, 20.0, 0.82, None, None),
            (
                "manguibot-closeup-face-hand.png",
                hero_list,
                26.0,
                10.0,
                0.86,
                (-140.0 + 10.0, -18.0, 41.6 + 44.0),
                29.0,
            ),
            ("green-builder-assembled-3q.png", builder_list, 28.0, 14.0, 0.80, None, None),
            ("green-builder-exploded.png", exp_builder_list, 32.0, 20.0, 0.82, None, None),
            (
                "green-builder-closeup-hand-hat.png",
                builder_list,
                -30.0,
                14.0,
                0.84,
                (-25.0 - 12.0, -10.0, 30.65 + 34.0),
                32.0,
            ),
            ("green-designer-assembled-3q.png", designer_list, 28.0, 14.0, 0.80, None, None),
            ("green-designer-exploded.png", exp_designer_list, 32.0, 20.0, 0.82, None, None),
            ("green-explorer-assembled-3q.png", explorer_list, 28.0, 14.0, 0.80, None, None),
            ("green-explorer-exploded.png", exp_explorer_list, 32.0, 20.0, 0.82, None, None),
            ("tolerance-coupon.png", coupon_objs, 22.0, 36.0, 0.80, None, None),
            (
                "lineup-all-4.png",
                hero_list + builder_list + designer_list + explorer_list,
                10.0,
                10.0,
                0.86,
                None,
                None,
            ),
        ]

        for filename, t_objs, az, el, ratio, c_ovr, r_ovr in shots:
            _isolate(t_objs)
            _frame_and_render(
                scene,
                cam_obj,
                light_objs,
                t_objs,
                out_dir / filename,
                azim_deg=az,
                elev_deg=el,
                fill_ratio=ratio,
                center_override=c_ovr,
                radius_override=r_ovr,
            )
            print(f"Rendered: {out_dir / filename}")

        for o in all_scene_objs:
            o.hide_render = False

    if demo_blend is not None:
        blend_path = Path(demo_blend)
        common.ensure_dir(blend_path.parent)
        _set_collection_visibility(content_colls, content_colls)
        for o in bpy.data.objects:
            o.hide_viewport = False
            o.hide_render = False
        _frame_and_render_camera_only(
            cam_obj,
            light_objs,
            list(hero_objs.values()) + list(builder_objs.values()) + list(designer_objs.values()) + list(explorer_objs.values()),
        )
        bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
        print(f"Saved demo blend: {blend_path}")


def _frame_and_render_camera_only(cam_obj, light_objs, target_objs):
    min_v, max_v = _world_bbox(target_objs)
    center = 0.5 * (min_v + max_v)
    ext = max_v - min_v
    dist = max(ext.length * 1.15, 320.0)
    view_dir = Vector((0.18, -0.96, 0.22)).normalized()
    cam_pos = center + view_dir * dist
    cam_obj.location = cam_pos
    cam_obj.rotation_euler = (center - cam_pos).to_track_quat("-Z", "Y").to_euler()
    for lobj, ldir in light_objs:
        lpos = center + ldir * dist * 1.2
        lobj.location = lpos
        lobj.rotation_euler = (center - lpos).to_track_quat("-Z", "Y").to_euler()


def _parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    parser = argparse.ArgumentParser()
    parser.add_argument("--print-dir", type=Path, default=common.PRINT_OUT_DIR)
    parser.add_argument("--renders", type=Path, default=None)
    parser.add_argument("--demo-blend", type=Path, default=None)
    return parser.parse_args(argv)


def main():
    args = _parse_args()
    ok = verify_all_exports(args.print_dir)
    if not ok:
        sys.exit(1)
    if args.renders is not None or args.demo_blend is not None:
        build_demo_and_render(
            args.print_dir,
            renders_dir=args.renders,
            demo_blend=args.demo_blend,
        )


if __name__ == "__main__":
    main()
