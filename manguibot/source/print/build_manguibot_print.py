import math
import sys
from pathlib import Path

import bmesh
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))

import common

OUT_DIR = common.PRINT_OUT_DIR / "manguibot"
BLEND_PATH = common.BLENDER_DIR / "manguibot.blend"

SCALE = 83.0
SHELL_BOTTOM_TRIM = 0.4
STEM_LEAF_DROP_Z = 4.8

VISOR_CENTER_Z = 49.5
VISOR_RX = 23.4
VISOR_RZ = 19.0
VISOR_TAPER = 0.10
VISOR_CLEARANCE = 0.25
VISOR_BACK_Y = -10.2
SHELL_BAY_BACK_Y = -10.0

FACEPLATE_W = 29.6
FACEPLATE_H = 13.6
FACEPLATE_R = 4.3
FACEPLATE_CLEARANCE = 0.20
FACEPLATE_THICKNESS = 4.6
FACEPLATE_SEAT_Y = -24.5
FACEPLATE_CENTER_Z = 49.0

PIXEL_DIA = 1.02
PIXEL_HEIGHT = 0.80
PIXEL_PITCH = 1.45
EYE_OFFSET_X = 6.8

SHOULDER_X = 33.2
SHOULDER_Y = -0.5
SHOULDER_Z = 33.0
ARM_PEG_SIZE = 6.0
ARM_PEG_LEN = 5.5
ARM_SOCKET_DEPTH = 6.0

STEM_BASE_POS = (0.3, 0.17, 78.5)
STEM_PEG_SIZE = 3.4
STEM_PEG_LEN = 5.5
STEM_SOCKET_DEPTH = 6.0
STEM_INFLATE = 0.70

LEAF_SOLIDIFY_UNITS = 0.032
LEAF_SOLIDIFY_OFFSET = -1.0
LEAF_STEM_ANCHOR = Vector((-0.56, 0.46, 87.19 - STEM_LEAF_DROP_Z))
LEAF_BASE_ANCHOR = Vector((-2.99, 1.83, 88.21 - STEM_LEAF_DROP_Z))
LEAF_PEG_SIZE = 3.0
LEAF_SOCKET_DEPTH = 3.2

STAND_COM_Y = 5.5
STAND_ROD_DIA = 4.0
STAND_CLEARANCE = 0.20
SHELL_STAND_DEPTH = 12.0
BASE_DIA = 64.0
BASE_HEIGHT = 8.0
BASE_SOCKET_DEPTH = 6.5

EYE_OVAL = (
    (1, 4), (2, 4), (3, 4),
    (0, 3), (1, 3), (2, 3), (3, 3), (4, 3),
    (0, 2), (1, 2), (2, 2), (3, 2), (4, 2),
    (0, 1), (1, 1), (2, 1), (3, 1), (4, 1),
    (1, 0), (2, 0), (3, 0),
)

FACEPLATE_PATTERNS = (
    ("manguibot-face-happy", EYE_OVAL, EYE_OVAL),
    ("manguibot-face-giggle", common.EYE_ARC, common.EYE_ARC),
    ("manguibot-face-wink", EYE_OVAL, common.EYE_ARC),
)


def _create_solid_inner_core():
    core = common.create_ellipsoid(
        "shell_inner_core",
        rx=31.0,
        ry=27.0,
        rz=33.5,
        location=(0.0, 6.5, 40.5),
    )
    bottom_boss = common.create_chamfered_cylinder(
        name="shell_bottom_boss",
        diameter=18.0,
        height=18.0,
        bottom_chamfer=0.5,
        top_chamfer=0.5,
        segments=36,
        location=(0.0, STAND_COM_Y, 0.5),
    )
    common.boolean_op(core, bottom_boss, operation="UNION")

    top_boss = common.create_chamfered_cylinder(
        name="shell_top_boss",
        diameter=14.0,
        height=14.0,
        bottom_chamfer=0.5,
        top_chamfer=0.5,
        segments=36,
        location=(STEM_BASE_POS[0], STEM_BASE_POS[1], 64.0),
    )
    common.boolean_op(core, top_boss, operation="UNION")

    for sign in (1.0, -1.0):
        sh_boss = common.create_chamfered_cylinder(
            name=f"shell_sh_boss_{'l' if sign > 0 else 'r'}",
            diameter=13.0,
            height=10.0,
            bottom_chamfer=0.5,
            top_chamfer=0.5,
            segments=36,
            location=(sign * 22.5, SHOULDER_Y, SHOULDER_Z),
        )
        sh_boss.rotation_euler = (0.0, sign * math.pi * 0.5, 0.0)
        common.boolean_op(core, sh_boss, operation="UNION")

    return core


def build_shell(shell_raw):
    core = _create_solid_inner_core()
    common.boolean_op(shell_raw, core, operation="UNION")

    visor_bay = common.create_visor_prism(
        "shell_visor_bay_cutter",
        rx=VISOR_RX + VISOR_CLEARANCE,
        rz=VISOR_RZ + VISOR_CLEARANCE,
        y_front=-48.0,
        y_back=SHELL_BAY_BACK_Y,
        center_z=VISOR_CENTER_Z,
        taper=VISOR_TAPER,
    )
    common.boolean_op(shell_raw, visor_bay, operation="DIFFERENCE")

    visor_magnet = common.create_magnet_pocket_cutter(
        name="shell_visor_magnet_cutter",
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
        name="shell_arm_l_socket",
        nominal_size=ARM_PEG_SIZE,
        depth=ARM_SOCKET_DEPTH,
        clearance=0.20,
        flat_ratio=0.65,
        entry_chamfer=0.5,
        overcut=4.0,
        location=(SHOULDER_X, SHOULDER_Y, SHOULDER_Z),
        rotation=(0.0, math.pi * 0.5, 0.0),
    )
    common.boolean_op(shell_raw, arm_l_socket, operation="DIFFERENCE")

    arm_r_socket = common.create_keyed_socket_cutter(
        name="shell_arm_r_socket",
        nominal_size=ARM_PEG_SIZE,
        depth=ARM_SOCKET_DEPTH,
        clearance=0.20,
        flat_ratio=0.65,
        entry_chamfer=0.5,
        overcut=4.0,
        location=(-SHOULDER_X, SHOULDER_Y, SHOULDER_Z),
        rotation=(0.0, -math.pi * 0.5, 0.0),
    )
    common.boolean_op(shell_raw, arm_r_socket, operation="DIFFERENCE")

    stem_socket = common.create_keyed_socket_cutter(
        name="shell_stem_socket",
        nominal_size=STEM_PEG_SIZE,
        depth=STEM_SOCKET_DEPTH,
        clearance=0.20,
        flat_ratio=0.65,
        entry_chamfer=0.45,
        overcut=3.0,
        location=(STEM_BASE_POS[0], STEM_BASE_POS[1], STEM_BASE_POS[2] + 0.1),
        rotation=(0.0, 0.0, 0.0),
    )
    common.boolean_op(shell_raw, stem_socket, operation="DIFFERENCE")

    stand_socket = common.create_rod_socket_cutter(
        name="shell_stand_socket",
        rod_diameter=STAND_ROD_DIA,
        clearance=STAND_CLEARANCE,
        depth=SHELL_STAND_DEPTH + SHELL_BOTTOM_TRIM,
        entry_chamfer=0.5,
        overcut=2.0,
        location=(0.0, STAND_COM_Y, SHELL_BOTTOM_TRIM),
        rotation=(math.pi, 0.0, 0.0),
    )
    common.boolean_op(shell_raw, stand_socket, operation="DIFFERENCE")

    trim_box = common.create_chamfered_box(
        name="shell_bottom_trim",
        size_x=100.0,
        size_y=120.0,
        size_z=10.0,
        bottom_chamfer=0.0,
        top_chamfer=0.0,
        corner_radius=1.0,
        location=(0.0, 5.0, SHELL_BOTTOM_TRIM - 10.0),
    )
    common.boolean_op(shell_raw, trim_box, operation="DIFFERENCE")

    shell_raw.name = "manguibot-shell"
    return common.center_on_bed(shell_raw, z=0.0)


def build_visor(screen_raw):
    visor_prism = common.create_visor_prism(
        "visor_profile_prism",
        rx=VISOR_RX,
        rz=VISOR_RZ,
        y_front=-48.0,
        y_back=VISOR_BACK_Y,
        center_z=VISOR_CENTER_Z,
        taper=VISOR_TAPER,
    )
    common.boolean_op(screen_raw, visor_prism, operation="INTERSECT")

    rear_magnet = common.create_magnet_pocket_cutter(
        name="visor_rear_magnet",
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
        "visor_faceplate_seat",
        width=FACEPLATE_W + 2.0 * FACEPLATE_CLEARANCE,
        height=FACEPLATE_H + 2.0 * FACEPLATE_CLEARANCE,
        radius=FACEPLATE_R + FACEPLATE_CLEARANCE,
        y_front=-48.0,
        y_back=FACEPLATE_SEAT_Y,
        center_z=FACEPLATE_CENTER_Z,
    )
    common.boolean_op(screen_raw, seat_cutter, operation="DIFFERENCE")

    front_magnet = common.create_magnet_pocket_cutter(
        name="visor_front_magnet",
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

    screen_raw.name = "manguibot-visor"
    screen_raw.rotation_euler = (-math.pi * 0.5, 0.0, 0.0)
    return common.center_on_bed(screen_raw, z=0.0)


def build_faceplate(name, left_dots, right_dots):
    plate = common.create_chamfered_box(
        name=name,
        size_x=FACEPLATE_W,
        size_y=FACEPLATE_H,
        size_z=FACEPLATE_THICKNESS,
        bottom_chamfer=0.4,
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
        name=f"arm_{'l' if is_left else 'r'}_peg",
        nominal_size=ARM_PEG_SIZE,
        length=ARM_PEG_LEN,
        flat_ratio=0.65,
        tip_chamfer=0.5,
        base_extension=1.5,
        location=(sign * SHOULDER_X, SHOULDER_Y, SHOULDER_Z),
        rotation=(0.0, -sign * math.pi * 0.5, 0.0),
    )
    common.boolean_op(arm_raw, peg, operation="UNION")
    arm_raw.name = "manguibot-arm-l" if is_left else "manguibot-arm-r"
    arm_raw.rotation_euler = (0.0, sign * math.pi * 0.5, 0.0)
    return common.center_on_bed(arm_raw, z=0.0)


def build_stem_and_leaf(stem_raw, leaf_raw):
    stem_raw.data.transform(Matrix.Translation((0.0, 0.0, -STEM_LEAF_DROP_Z)))
    stem_raw.data.update()
    leaf_raw.data.transform(Matrix.Translation((0.0, 0.0, -STEM_LEAF_DROP_Z)))
    leaf_raw.data.update()

    common.inflate_along_normals(stem_raw, STEM_INFLATE)

    node_boss = common.create_icosphere(
        "stem_leaf_node_boss",
        radius=2.8,
        subdivisions=3,
        location=tuple(LEAF_STEM_ANCHOR),
    )
    common.boolean_op(stem_raw, node_boss, operation="UNION")

    bottom_peg = common.create_keyed_peg(
        name="stem_bottom_peg",
        nominal_size=STEM_PEG_SIZE,
        length=STEM_PEG_LEN,
        flat_ratio=0.65,
        tip_chamfer=0.5,
        base_extension=3.0,
        location=STEM_BASE_POS,
        rotation=(0.0, math.pi, 0.0),
    )
    common.boolean_op(stem_raw, bottom_peg, operation="UNION")

    stem_to_leaf = LEAF_BASE_ANCHOR - LEAF_STEM_ANCHOR
    gap_dist = stem_to_leaf.length
    dir_sl = stem_to_leaf.normalized()
    socket_euler = common.basis_euler(dir_sl)
    peg_euler = common.basis_euler(-dir_sl)

    leaf_socket = common.create_keyed_socket_cutter(
        name="stem_leaf_socket",
        nominal_size=LEAF_PEG_SIZE,
        depth=LEAF_SOCKET_DEPTH,
        clearance=0.20,
        flat_ratio=0.65,
        entry_chamfer=0.35,
        overcut=2.5,
        location=tuple(LEAF_STEM_ANCHOR),
        rotation=socket_euler,
    )
    common.boolean_op(stem_raw, leaf_socket, operation="DIFFERENCE")

    leaf_peg = common.create_keyed_peg(
        name="leaf_stem_peg",
        nominal_size=LEAF_PEG_SIZE,
        length=gap_dist + LEAF_SOCKET_DEPTH - 0.35,
        flat_ratio=0.65,
        tip_chamfer=0.4,
        base_extension=3.0,
        location=tuple(LEAF_BASE_ANCHOR),
        rotation=peg_euler,
    )
    common.boolean_op(leaf_raw, leaf_peg, operation="UNION")

    stem_raw.name = "manguibot-stem"
    stem_raw.rotation_euler = (math.pi * 0.5, 0.0, -math.pi * 0.25)
    common.center_on_bed(stem_raw, z=0.0)

    leaf_raw.name = "manguibot-leaf"
    common.orient_flat_by_min_extent(leaf_raw)

    return stem_raw, leaf_raw


def build_stand_base():
    base = common.create_chamfered_cylinder(
        name="manguibot-stand-base",
        diameter=BASE_DIA,
        height=BASE_HEIGHT,
        bottom_chamfer=0.5,
        top_chamfer=0.8,
        segments=72,
    )
    socket = common.create_rod_socket_cutter(
        name="stand_base_socket",
        rod_diameter=STAND_ROD_DIA,
        clearance=STAND_CLEARANCE,
        depth=BASE_SOCKET_DEPTH,
        entry_chamfer=0.5,
        overcut=1.5,
        location=(0.0, 0.0, BASE_HEIGHT),
    )
    common.boolean_op(base, socket, operation="DIFFERENCE")
    return common.center_on_bed(base, z=0.0)


def build_stand_arm():
    return common.create_stand_arm(
        name="manguibot-stand-arm",
        hover_height=34.0,
        reach_y=26.0,
        spine_width=6.0,
        peg_diameter=STAND_ROD_DIA,
        bottom_peg_len=6.0,
        top_peg_len=10.5,
        flat_bottom=0.25,
    )


def main():
    source_names = (
        "Mascot_Hoodie_Shell",
        "Mascot_Screen_Core",
        "Mascot_Arm_L",
        "Mascot_Arm_R",
        "Mascot_Stem",
        "Mascot_Leaf",
    )
    extracted = common.load_evaluated_blend_meshes(
        blend_path=BLEND_PATH,
        object_names=source_names,
        scale=SCALE,
        armature_name="Mascot_Rig",
        pose_position="REST",
        modifier_overrides={
            "Mascot_Leaf": {
                "SOLIDIFY": {
                    "thickness": LEAF_SOLIDIFY_UNITS,
                    "offset": LEAF_SOLIDIFY_OFFSET,
                    "use_even_offset": True,
                }
            },
        },
    )

    common.reset_scene_mm()
    common.ensure_dir(OUT_DIR)

    shell_verts = extracted["Mascot_Hoodie_Shell"][0]
    z0 = min(v[2] for v in shell_verts)

    raw_objs = {}
    for name in source_names:
        verts, faces = extracted[name]
        shifted = [(x, y, z - z0) for x, y, z in verts]
        raw_objs[name] = common.build_mesh_from_pydata(name, shifted, faces)

    shell = build_shell(raw_objs["Mascot_Hoodie_Shell"])
    visor = build_visor(raw_objs["Mascot_Screen_Core"])
    arm_l = build_arm(raw_objs["Mascot_Arm_L"], is_left=True)
    arm_r = build_arm(raw_objs["Mascot_Arm_R"], is_left=False)
    stem, leaf = build_stem_and_leaf(raw_objs["Mascot_Stem"], raw_objs["Mascot_Leaf"])
    faceplates = [
        build_faceplate(fp_name, left_dots, right_dots)
        for fp_name, left_dots, right_dots in FACEPLATE_PATTERNS
    ]
    stand_base = build_stand_base()
    stand_arm = build_stand_arm()

    all_parts = [
        shell,
        visor,
        *faceplates,
        arm_l,
        arm_r,
        stem,
        leaf,
        stand_base,
        stand_arm,
    ]

    for obj in all_parts:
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
        common.export_stl(obj, OUT_DIR / f"{obj.name}.stl")

    mango = common.BRAND_COLORS["mango"]
    screen = common.BRAND_COLORS["screen"]
    stem_col = common.BRAND_COLORS["stem"]
    leaf_col = common.BRAND_COLORS["leaf"]

    plates = [
        common.export_plate([(shell, mango), (arm_l, mango), (arm_r, mango)], OUT_DIR, "manguibot-plate-mango.3mf"),
        common.export_plate([(visor, screen), *[(fp, screen) for fp in faceplates]], OUT_DIR, "manguibot-plate-screen.3mf"),
        common.export_plate([(stem, stem_col), (leaf, leaf_col)], OUT_DIR, "manguibot-plate-green.3mf"),
        common.export_plate([(stand_base, screen), (stand_arm, screen)], OUT_DIR, "manguibot-plate-stand.3mf"),
    ]
    print("Exported plates:", ", ".join(p.name for p in plates))


if __name__ == "__main__":
    main()
