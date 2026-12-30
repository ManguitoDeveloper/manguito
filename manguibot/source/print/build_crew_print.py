import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))

import common
import hats

COMMON_OUT_DIR = common.PRINT_OUT_DIR / "green-common"
BUILDER_OUT_DIR = common.PRINT_OUT_DIR / "green-builder"
DESIGNER_OUT_DIR = common.PRINT_OUT_DIR / "green-designer"
EXPLORER_OUT_DIR = common.PRINT_OUT_DIR / "green-explorer"
BLEND_PATH = common.BLENDER_DIR / "green-manguito.blend"

SCALE = 65.0
SHELL_BOTTOM_TRIM = 0.35
STEM_LEAF_DROP_Z = 3.2

VISOR_CENTER_Z = 33.0
VISOR_RX = 18.8
VISOR_RZ = 13.8
VISOR_TAPER = 0.10
VISOR_CLEARANCE = 0.25
VISOR_BACK_Y = -9.2
SHELL_BAY_BACK_Y = -9.0

FACEPLATE_W = 24.0
FACEPLATE_H = 11.4
FACEPLATE_R = 3.6
FACEPLATE_CLEARANCE = 0.20
FACEPLATE_THICKNESS = 4.4
FACEPLATE_SEAT_Y = -20.0
FACEPLATE_CENTER_Z = 33.0

PIXEL_DIA = 0.96
PIXEL_HEIGHT = 0.95
PIXEL_PITCH = 1.32
EYE_OFFSET_X = 5.6

SHOULDER_X = 25.8
SHOULDER_Y = -0.5
SHOULDER_Z = 23.0
ARM_PEG_SIZE = 4.8
ARM_PEG_LEN = 4.8
ARM_SOCKET_DEPTH = 5.2

TOOL_GRIP_POS = (-28.5, -1.2, 10.6)
TOOL_GRIP_TILT_X = -0.18

STEM_BASE_POS = (0.12, 0.29, 54.05)
STEM_PEG_SIZE = 3.0
STEM_PEG_LEN = 4.8
STEM_SOCKET_DEPTH = 5.2
STEM_INFLATE = 0.72

LEAF_SOLIDIFY_UNITS = 0.038
LEAF_SOLIDIFY_OFFSET = -1.0
LEAF1_STEM_ANCHOR = Vector((-0.46, 0.36, 60.09 - STEM_LEAF_DROP_Z))
LEAF1_BASE_ANCHOR = Vector((-2.30, 1.56, 60.96 - STEM_LEAF_DROP_Z))
LEAF2_STEM_ANCHOR = Vector((4.82, -2.76, 64.24 - STEM_LEAF_DROP_Z))
LEAF2_BASE_ANCHOR = Vector((4.98, -2.45, 64.18 - STEM_LEAF_DROP_Z))
LEAF_PEG_SIZE = 2.4
LEAF_SOCKET_DEPTH = 2.8

STAND_COM_Y = 4.5
STAND_ROD_DIA = 4.0
STAND_CLEARANCE = 0.20
SHELL_STAND_DEPTH = 10.0
BASE_DIA = 48.0
BASE_HEIGHT = 7.0
BASE_SOCKET_DEPTH = 5.5

EYE_FOCUSED = (
    (0, 3), (1, 3), (2, 3), (3, 3), (4, 3),
    (0, 2), (1, 2), (2, 2), (3, 2), (4, 2),
    (1, 1), (2, 1), (3, 1),
    (1, 0), (2, 0), (3, 0),
)

FACEPLATE_PATTERNS = (
    ("green-face-happy", common.EYE_ARC, common.EYE_ARC),
    ("green-face-focused", EYE_FOCUSED, EYE_FOCUSED),
)


def _create_solid_inner_core():
    core = common.create_ellipsoid(
        "green_inner_core",
        rx=23.5,
        ry=20.0,
        rz=23.0,
        location=(0.0, 5.5, 27.5),
    )
    bottom_boss = common.create_chamfered_cylinder(
        name="green_bottom_boss",
        diameter=15.0,
        height=15.5,
        bottom_chamfer=0.4,
        top_chamfer=0.4,
        segments=36,
        location=(0.0, STAND_COM_Y, 0.0),
    )
    common.boolean_op(core, bottom_boss, operation="UNION")

    top_boss = common.create_chamfered_cylinder(
        name="green_top_boss",
        diameter=12.0,
        height=12.0,
        bottom_chamfer=0.4,
        top_chamfer=0.4,
        segments=36,
        location=(STEM_BASE_POS[0], STEM_BASE_POS[1], 42.0),
    )
    common.boolean_op(core, top_boss, operation="UNION")

    mx, my, mz = hats.HAT_MAGNET_POS
    hat_mag_boss = common.create_chamfered_cylinder(
        name="green_hat_mag_boss",
        diameter=11.0,
        height=8.0,
        bottom_chamfer=0.4,
        top_chamfer=0.4,
        segments=36,
        location=(mx, my, mz - 7.8),
    )
    common.boolean_op(core, hat_mag_boss, operation="UNION")

    for sign in (1.0, -1.0):
        sh_boss = common.create_chamfered_cylinder(
            name=f"green_sh_boss_{'l' if sign > 0 else 'r'}",
            diameter=11.0,
            height=9.0,
            bottom_chamfer=0.4,
            top_chamfer=0.4,
            segments=36,
            location=(sign * 17.5, SHOULDER_Y, SHOULDER_Z),
        )
        sh_boss.rotation_euler = (0.0, sign * math.pi * 0.5, 0.0)
        common.boolean_op(core, sh_boss, operation="UNION")

    return core


def build_shell(shell_raw):
    core = _create_solid_inner_core()
    common.boolean_op(shell_raw, core, operation="UNION")

    visor_bay = common.create_visor_prism(
        "green_visor_bay_cutter",
        rx=VISOR_RX + VISOR_CLEARANCE,
        rz=VISOR_RZ + VISOR_CLEARANCE,
        y_front=-40.0,
        y_back=SHELL_BAY_BACK_Y,
        center_z=VISOR_CENTER_Z,
        taper=VISOR_TAPER,
    )
    common.boolean_op(shell_raw, visor_bay, operation="DIFFERENCE")

    visor_magnet = common.create_magnet_pocket_cutter(
        name="green_visor_magnet_cutter",
        magnet_diameter=6.0,
        magnet_height=3.0,
        diameter_clearance=0.20,
        depth_clearance=0.20,
        entry_chamfer=0.4,
        overcut=2.0,
        location=(0.0, SHELL_BAY_BACK_Y, VISOR_CENTER_Z),
        rotation=(math.pi * 0.5, 0.0, 0.0),
    )
    common.boolean_op(shell_raw, visor_magnet, operation="DIFFERENCE")

    arm_l_socket = common.create_keyed_socket_cutter(
        name="green_arm_l_socket",
        nominal_size=ARM_PEG_SIZE,
        depth=ARM_SOCKET_DEPTH,
        clearance=0.20,
        flat_ratio=0.65,
        entry_chamfer=0.45,
        overcut=3.5,
        location=(SHOULDER_X, SHOULDER_Y, SHOULDER_Z),
        rotation=(0.0, math.pi * 0.5, 0.0),
    )
    common.boolean_op(shell_raw, arm_l_socket, operation="DIFFERENCE")

    arm_r_socket = common.create_keyed_socket_cutter(
        name="green_arm_r_socket",
        nominal_size=ARM_PEG_SIZE,
        depth=ARM_SOCKET_DEPTH,
        clearance=0.20,
        flat_ratio=0.65,
        entry_chamfer=0.45,
        overcut=3.5,
        location=(-SHOULDER_X, SHOULDER_Y, SHOULDER_Z),
        rotation=(0.0, -math.pi * 0.5, 0.0),
    )
    common.boolean_op(shell_raw, arm_r_socket, operation="DIFFERENCE")

    stem_socket = common.create_keyed_socket_cutter(
        name="green_stem_socket",
        nominal_size=STEM_PEG_SIZE,
        depth=STEM_SOCKET_DEPTH,
        clearance=0.20,
        flat_ratio=0.65,
        entry_chamfer=0.4,
        overcut=2.5,
        location=(STEM_BASE_POS[0], STEM_BASE_POS[1], STEM_BASE_POS[2] + 0.1),
        rotation=(0.0, 0.0, 0.0),
    )
    common.boolean_op(shell_raw, stem_socket, operation="DIFFERENCE")

    mx, my, mz = hats.HAT_MAGNET_POS
    hat_magnet = common.create_magnet_pocket_cutter(
        name="green_hat_magnet_cutter",
        magnet_diameter=hats.HAT_MAGNET_DIA,
        magnet_height=hats.HAT_MAGNET_H,
        diameter_clearance=0.20,
        depth_clearance=0.20,
        entry_chamfer=0.4,
        overcut=2.5,
        location=(mx, my, mz),
        rotation=(0.0, 0.0, 0.0),
    )
    common.boolean_op(shell_raw, hat_magnet, operation="DIFFERENCE")

    trim_box = common.create_chamfered_box(
        name="green_bottom_trim",
        size_x=80.0,
        size_y=90.0,
        size_z=10.0,
        bottom_chamfer=0.0,
        top_chamfer=0.0,
        corner_radius=1.0,
        location=(0.0, 4.0, SHELL_BOTTOM_TRIM - 10.0),
    )
    common.boolean_op(shell_raw, trim_box, operation="DIFFERENCE")

    stand_socket = common.create_rod_socket_cutter(
        name="green_stand_socket",
        rod_diameter=STAND_ROD_DIA,
        clearance=STAND_CLEARANCE,
        depth=SHELL_STAND_DEPTH,
        entry_chamfer=0.45,
        overcut=2.0,
        location=(0.0, STAND_COM_Y, SHELL_BOTTOM_TRIM),
        rotation=(math.pi, 0.0, 0.0),
    )
    common.boolean_op(shell_raw, stand_socket, operation="DIFFERENCE")

    shell_raw.name = "green-shell"
    return common.center_on_bed(shell_raw, z=0.0)


def build_visor(screen_raw):
    visor_prism = common.create_visor_prism(
        "green_visor_profile_prism",
        rx=VISOR_RX,
        rz=VISOR_RZ,
        y_front=-40.0,
        y_back=VISOR_BACK_Y,
        center_z=VISOR_CENTER_Z,
        taper=VISOR_TAPER,
    )
    common.boolean_op(screen_raw, visor_prism, operation="INTERSECT")

    rear_magnet = common.create_magnet_pocket_cutter(
        name="green_visor_rear_magnet",
        magnet_diameter=6.0,
        magnet_height=3.0,
        diameter_clearance=0.20,
        depth_clearance=0.20,
        entry_chamfer=0.4,
        overcut=2.0,
        location=(0.0, VISOR_BACK_Y, VISOR_CENTER_Z),
        rotation=(-math.pi * 0.5, 0.0, 0.0),
    )
    common.boolean_op(screen_raw, rear_magnet, operation="DIFFERENCE")

    seat_cutter = common.create_rounded_y_prism(
        "green_visor_faceplate_seat",
        width=FACEPLATE_W + 2.0 * FACEPLATE_CLEARANCE,
        height=FACEPLATE_H + 2.0 * FACEPLATE_CLEARANCE,
        radius=FACEPLATE_R + FACEPLATE_CLEARANCE,
        y_front=-40.0,
        y_back=FACEPLATE_SEAT_Y,
        center_z=FACEPLATE_CENTER_Z,
    )
    common.boolean_op(screen_raw, seat_cutter, operation="DIFFERENCE")

    front_magnet = common.create_magnet_pocket_cutter(
        name="green_visor_front_magnet",
        magnet_diameter=6.0,
        magnet_height=3.0,
        diameter_clearance=0.20,
        depth_clearance=0.20,
        entry_chamfer=0.4,
        overcut=2.0,
        location=(0.0, FACEPLATE_SEAT_Y, FACEPLATE_CENTER_Z),
        rotation=(math.pi * 0.5, 0.0, 0.0),
    )
    common.boolean_op(screen_raw, front_magnet, operation="DIFFERENCE")

    screen_raw.name = "green-visor"
    screen_raw.rotation_euler = (-math.pi * 0.5, 0.0, 0.0)
    return common.center_on_bed(screen_raw, z=0.0)


def build_faceplate(name, left_dots, right_dots):
    plate = common.create_chamfered_box(
        name=name,
        size_x=FACEPLATE_W,
        size_y=FACEPLATE_H,
        size_z=FACEPLATE_THICKNESS,
        bottom_chamfer=0.35,
        top_chamfer=0.25,
        corner_radius=FACEPLATE_R,
    )

    rear_magnet = common.create_magnet_pocket_cutter(
        name=f"{name}_magnet",
        magnet_diameter=6.0,
        magnet_height=3.0,
        diameter_clearance=0.20,
        depth_clearance=0.20,
        entry_chamfer=0.35,
        overcut=1.5,
        location=(0.0, 0.0, 0.0),
        rotation=(math.pi, 0.0, 0.0),
    )
    common.boolean_op(plate, rear_magnet, operation="DIFFERENCE")

    dot_bm = bmesh.new()
    for eye_cx, dots in ((-EYE_OFFSET_X, left_dots), (EYE_OFFSET_X, right_dots)):
        for col, row in dots:
            px = eye_cx + (col - 2.0) * PIXEL_PITCH
            py = (row - 2.0) * PIXEL_PITCH
            dot_obj = common.create_dot_pixel(
                f"{name}_dot_{col}_{row}",
                px,
                py,
                FACEPLATE_THICKNESS,
                diameter=PIXEL_DIA,
                height=PIXEL_HEIGHT,
            )
            dot_bm.from_mesh(dot_obj.data)
            common.delete_object(dot_obj)
    dots_mesh = common.make_mesh_object(f"{name}_dots_all", dot_bm)
    common.boolean_op(plate, dots_mesh, operation="UNION")

    return common.center_on_bed(plate, z=0.0)


def build_arm(arm_raw, is_left):
    sign = 1.0 if is_left else -1.0
    peg = common.create_keyed_peg(
        name=f"green_arm_{'l' if is_left else 'r'}_peg",
        nominal_size=ARM_PEG_SIZE,
        length=ARM_PEG_LEN,
        flat_ratio=0.65,
        tip_chamfer=0.45,
        base_extension=1.4,
        location=(sign * SHOULDER_X, SHOULDER_Y, SHOULDER_Z),
        rotation=(0.0, -sign * math.pi * 0.5, 0.0),
    )
    common.boolean_op(arm_raw, peg, operation="UNION")

    if not is_left:
        gx, gy, gz = TOOL_GRIP_POS
        grip_cutter = common.create_keyed_socket_cutter(
            name="green_arm_r_tool_socket",
            nominal_size=hats.TOOL_HANDLE_DIA,
            depth=14.0,
            clearance=0.20,
            flat_ratio=hats.TOOL_FLAT_RATIO,
            entry_chamfer=0.0,
            overcut=3.0,
            location=(gx, gy - 4.0, gz),
            rotation=(math.pi * 0.5 + TOOL_GRIP_TILT_X, 0.0, 0.0),
        )
        common.boolean_op(arm_raw, grip_cutter, operation="DIFFERENCE")

    arm_raw.name = "green-arm-l" if is_left else "green-arm-r"
    arm_raw.rotation_euler = (0.0, sign * math.pi * 0.5, 0.0)
    return common.center_on_bed(arm_raw, z=0.0)


def _attach_leaf_joint(stem_obj, leaf_obj, stem_anchor, leaf_anchor, tag):
    node_boss = common.create_icosphere(
        f"stem_node_{tag}",
        radius=2.3,
        subdivisions=3,
        location=tuple(stem_anchor),
    )
    common.boolean_op(stem_obj, node_boss, operation="UNION")

    stem_to_leaf = leaf_anchor - stem_anchor
    gap_dist = max(0.4, stem_to_leaf.length)
    dir_sl = stem_to_leaf.normalized()
    peg_euler = common.basis_euler(dir_sl)
    socket_euler = common.basis_euler(-dir_sl)

    side_peg = common.create_keyed_peg(
        name=f"stem_side_peg_{tag}",
        nominal_size=LEAF_PEG_SIZE,
        length=gap_dist + LEAF_SOCKET_DEPTH - 0.3,
        flat_ratio=0.65,
        tip_chamfer=0.35,
        base_extension=2.0,
        location=tuple(stem_anchor),
        rotation=peg_euler,
    )
    common.boolean_op(stem_obj, side_peg, operation="UNION")

    petiole_boss = common.create_icosphere(
        f"leaf_petiole_boss_{tag}",
        radius=2.4,
        subdivisions=3,
        location=tuple(leaf_anchor + dir_sl * 1.1),
    )
    common.boolean_op(leaf_obj, petiole_boss, operation="UNION")

    petiole_socket = common.create_keyed_socket_cutter(
        name=f"leaf_petiole_socket_{tag}",
        nominal_size=LEAF_PEG_SIZE,
        depth=LEAF_SOCKET_DEPTH,
        clearance=0.20,
        flat_ratio=0.65,
        entry_chamfer=0.3,
        overcut=2.2,
        location=tuple(leaf_anchor),
        rotation=socket_euler,
    )
    common.boolean_op(leaf_obj, petiole_socket, operation="DIFFERENCE")


def build_stem_and_leaves(stem_raw, leaf1_raw, leaf2_raw):
    for obj in (stem_raw, leaf1_raw, leaf2_raw):
        obj.data.transform(Matrix.Translation((0.0, 0.0, -STEM_LEAF_DROP_Z)))
        obj.data.update()

    common.inflate_along_normals(stem_raw, STEM_INFLATE)

    bottom_peg = common.create_keyed_peg(
        name="green_stem_bottom_peg",
        nominal_size=STEM_PEG_SIZE,
        length=STEM_PEG_LEN,
        flat_ratio=0.65,
        tip_chamfer=0.45,
        base_extension=2.6,
        location=STEM_BASE_POS,
        rotation=(0.0, math.pi, 0.0),
    )
    common.boolean_op(stem_raw, bottom_peg, operation="UNION")

    _attach_leaf_joint(stem_raw, leaf1_raw, LEAF1_STEM_ANCHOR, LEAF1_BASE_ANCHOR, "l1")
    _attach_leaf_joint(stem_raw, leaf2_raw, LEAF2_STEM_ANCHOR, LEAF2_BASE_ANCHOR, "l2")

    stem_raw.name = "green-stem"
    common.orient_flat_by_min_extent(stem_raw)

    leaf1_raw.name = "green-leaf-1"
    common.orient_flat_by_min_extent(leaf1_raw)

    leaf2_raw.name = "green-leaf-2"
    common.orient_flat_by_min_extent(leaf2_raw)

    return stem_raw, leaf1_raw, leaf2_raw


def build_stand_base():
    base = common.create_chamfered_cylinder(
        name="green-stand-base",
        diameter=BASE_DIA,
        height=BASE_HEIGHT,
        bottom_chamfer=0.5,
        top_chamfer=0.7,
        segments=72,
    )
    socket = common.create_rod_socket_cutter(
        name="green_stand_base_socket",
        rod_diameter=STAND_ROD_DIA,
        clearance=STAND_CLEARANCE,
        depth=BASE_SOCKET_DEPTH,
        entry_chamfer=0.45,
        overcut=1.5,
        location=(0.0, 0.0, BASE_HEIGHT),
    )
    common.boolean_op(base, socket, operation="DIFFERENCE")
    return common.center_on_bed(base, z=0.0)


def build_stand_arm():
    return common.create_stand_arm(
        name="green-stand-arm",
        hover_height=24.0,
        reach_y=20.0,
        spine_width=5.6,
        peg_diameter=STAND_ROD_DIA,
        bottom_peg_len=5.0,
        top_peg_len=9.0,
        flat_bottom=0.25,
    )


def _finalize_for_export(obj):
    common.clean_manifold(obj, merge_dist=0.001)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.triangulate(bm, faces=bm.faces, quad_method="BEAUTY", ngon_method="BEAUTY")
    bmesh.ops.dissolve_degenerate(bm, dist=0.0005, edges=bm.edges)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()
    return common.place_on_bed(obj, z=0.0)


def _export_and_verify(obj, out_dir):
    _finalize_for_export(obj)
    info = common.check_manifold(obj)
    dims = tuple(round(d, 2) for d in info["dimensions"])
    z_min = round(info["bbox_min"][2], 4)
    print(
        f"{info['name']}: valid={info['is_valid']} open={info['open_edges']} "
        f"nm={info['non_manifold_edges']} vol={info['volume']:.1f}mm3 "
        f"z_min={z_min} dims={dims}mm"
    )
    if not info["is_valid"] or abs(z_min) > 1e-3:
        raise RuntimeError(f"Invalid print part {info['name']}: {info}")
    common.export_stl(obj, out_dir / f"{obj.name}.stl")
    return info


def main():
    source_names = (
        "Manguito_Hoodie_Shell",
        "Manguito_Screen_Core",
        "Manguito_Arm_L",
        "Manguito_Arm_R",
        "Manguito_Stem",
        "Manguito_Leaf",
        "Manguito_Leaf_2",
    )
    extracted = common.load_evaluated_blend_meshes(
        blend_path=BLEND_PATH,
        object_names=source_names,
        scale=SCALE,
        armature_name="Manguito_Rig",
        pose_position="REST",
        modifier_overrides={
            "Manguito_Leaf": {
                "SOLIDIFY": {
                    "thickness": LEAF_SOLIDIFY_UNITS,
                    "offset": LEAF_SOLIDIFY_OFFSET,
                    "use_even_offset": True,
                }
            },
            "Manguito_Leaf_2": {
                "SOLIDIFY": {
                    "thickness": LEAF_SOLIDIFY_UNITS,
                    "offset": LEAF_SOLIDIFY_OFFSET,
                    "use_even_offset": True,
                }
            },
        },
    )

    common.reset_scene_mm()
    for out_dir in (COMMON_OUT_DIR, BUILDER_OUT_DIR, DESIGNER_OUT_DIR, EXPLORER_OUT_DIR):
        common.ensure_dir(out_dir)

    shell_verts = extracted["Manguito_Hoodie_Shell"][0]
    z0 = min(v[2] for v in shell_verts)

    raw_objs = {}
    for name in source_names:
        verts, faces = extracted[name]
        shifted = [(x, y, z - z0) for x, y, z in verts]
        raw_objs[name] = common.build_mesh_from_pydata(name, shifted, faces)

    shell = build_shell(raw_objs["Manguito_Hoodie_Shell"])
    visor = build_visor(raw_objs["Manguito_Screen_Core"])
    arm_l = build_arm(raw_objs["Manguito_Arm_L"], is_left=True)
    arm_r = build_arm(raw_objs["Manguito_Arm_R"], is_left=False)
    stem, leaf1, leaf2 = build_stem_and_leaves(
        raw_objs["Manguito_Stem"],
        raw_objs["Manguito_Leaf"],
        raw_objs["Manguito_Leaf_2"],
    )
    faceplates = [
        build_faceplate(fp_name, left_dots, right_dots)
        for fp_name, left_dots, right_dots in FACEPLATE_PATTERNS
    ]
    stand_base = build_stand_base()
    stand_arm = build_stand_arm()

    builder_hat = hats.build_builder_hardhat()
    builder_hammer = hats.build_builder_hammer()
    designer_hat = hats.build_designer_beret()
    designer_roller = hats.build_designer_roller()
    explorer_hat = hats.build_explorer_pith_hat()
    explorer_torch = hats.build_explorer_torch()

    exports = [
        (shell, COMMON_OUT_DIR),
        (visor, COMMON_OUT_DIR),
        *[(fp, COMMON_OUT_DIR) for fp in faceplates],
        (arm_l, COMMON_OUT_DIR),
        (arm_r, COMMON_OUT_DIR),
        (stem, COMMON_OUT_DIR),
        (leaf1, COMMON_OUT_DIR),
        (leaf2, COMMON_OUT_DIR),
        (stand_base, COMMON_OUT_DIR),
        (stand_arm, COMMON_OUT_DIR),
        (builder_hat, BUILDER_OUT_DIR),
        (builder_hammer, BUILDER_OUT_DIR),
        (designer_hat, DESIGNER_OUT_DIR),
        (designer_roller, DESIGNER_OUT_DIR),
        (explorer_hat, EXPLORER_OUT_DIR),
        (explorer_torch, EXPLORER_OUT_DIR),
    ]

    for obj, out_dir in exports:
        _export_and_verify(obj, out_dir)

    lime = common.BRAND_COLORS["lime"]
    screen = common.BRAND_COLORS["screen"]
    stem_col = common.BRAND_COLORS["stem"]
    leaf_col = common.BRAND_COLORS["leaf"]

    plates = [
        common.export_plate([(shell, lime), (arm_l, lime), (arm_r, lime)], COMMON_OUT_DIR, "green-plate-lime.3mf"),
        common.export_plate([(visor, screen), *[(fp, screen) for fp in faceplates]], COMMON_OUT_DIR, "green-plate-screen.3mf"),
        common.export_plate([(stem, stem_col), (leaf1, leaf_col), (leaf2, leaf_col)], COMMON_OUT_DIR, "green-plate-leaves.3mf"),
        common.export_plate([(stand_base, screen), (stand_arm, screen)], COMMON_OUT_DIR, "green-plate-stand.3mf"),
        common.export_plate(
            [(builder_hat, hats.HAT_COLORS["hardhat"]), (builder_hammer, hats.HAT_COLORS["tool_steel"])],
            BUILDER_OUT_DIR,
            "green-builder-plate.3mf",
        ),
        common.export_plate(
            [(designer_hat, hats.HAT_COLORS["beret"]), (designer_roller, hats.HAT_COLORS["tool_wood"])],
            DESIGNER_OUT_DIR,
            "green-designer-plate.3mf",
        ),
        common.export_plate(
            [(explorer_hat, hats.HAT_COLORS["pith"]), (explorer_torch, hats.HAT_COLORS["tool_steel"])],
            EXPLORER_OUT_DIR,
            "green-explorer-plate.3mf",
        ),
    ]
    print("Exported plates:", ", ".join(p.name for p in plates))


if __name__ == "__main__":
    main()
