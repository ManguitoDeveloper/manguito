import math

from mathutils import Vector

import common

HAT_COLORS = {
    "hardhat": "#F56F0B",
    "beret": "#DD5207",
    "pith": "#FFA216",
    "tool_steel": "#8A919E",
    "tool_wood": "#E8D5B0",
    "tool_accent": "#FFE22E",
}

HAT_MAGNET_POS = (0.0, -9.2, 53.4)
HAT_MAGNET_DIA = 6.0
HAT_MAGNET_H = 3.0

TOOL_HANDLE_DIA = 3.2
TOOL_HANDLE_LEN = 14.0
TOOL_FLAT_RATIO = 0.65


def _lip(angle):
    return max(0.0, math.cos(angle)) ** 1.2


def _create_lathe_solid(name, profile_rz, segments=72):
    rings = []
    for r, z in profile_rz:
        pts = common.circle_profile_points(max(0.1, r), segments=segments)
        rings.append([(x, y, z) for x, y in pts])
    bm = common.loft_closed_rings(rings)
    return common.make_mesh_object(name, bm)


def _create_lofted_hat_solid(name, ring_fn, num_rings, segments=72):
    rings = []
    for k in range(num_rings):
        ring = []
        for i in range(segments):
            a = 2.0 * math.pi * i / segments
            r, z, dy = ring_fn(k, a)
            ring.append((r * math.sin(a), -r * math.cos(a) + dy, z))
        rings.append(ring)
    bm = common.loft_closed_rings(rings)
    return common.make_mesh_object(name, bm)


def _create_crown_cavity(name, z_bottom=44.0):
    profile = [
        (23.2, z_bottom - 2.0),
        (22.4, 46.0),
        (20.6, 48.0),
        (18.0, 50.0),
        (14.5, 52.0),
        (10.8, 53.6),
        (6.4, 54.6),
        (0.5, 54.9),
    ]
    return _create_lathe_solid(name, profile, segments=72)


def _create_stem_slot_cutter(name, z_floor=52.2, width=10.4, y_front=-3.0, y_back=32.0, z_top=68.0):
    half_w = width * 0.5
    prof = common.rounded_rect_points(width, y_back - y_front, min(half_w - 0.1, 4.8), corner_segments=8)
    cy = 0.5 * (y_front + y_back)
    rings = [
        [(x + 0.4, y + cy, z_floor) for x, y in prof],
        [(x + 0.4, y + cy, z_top) for x, y in prof],
    ]
    bm = common.loft_closed_rings(rings)
    return common.make_mesh_object(name, bm)


def _create_magnet_boss_and_cut(hat_obj, name_prefix):
    mx, my, mz = HAT_MAGNET_POS
    boss = common.create_chamfered_cylinder(
        name=f"{name_prefix}_mag_boss",
        diameter=10.2,
        height=4.6,
        bottom_chamfer=0.4,
        top_chamfer=0.4,
        segments=40,
        location=(mx, my, mz - 0.2),
    )
    common.boolean_op(hat_obj, boss, operation="UNION")

    pocket = common.create_magnet_pocket_cutter(
        name=f"{name_prefix}_mag_pocket",
        magnet_diameter=HAT_MAGNET_DIA,
        magnet_height=HAT_MAGNET_H,
        diameter_clearance=0.20,
        depth_clearance=0.20,
        entry_chamfer=0.4,
        overcut=2.5,
        location=(mx, my, mz),
        rotation=(math.pi, 0.0, 0.0),
    )
    common.boolean_op(hat_obj, pocket, operation="DIFFERENCE")
    return hat_obj


def _trim_hat_flat_bottom(hat_obj, z_cut):
    trim = common.create_chamfered_box(
        name=f"{hat_obj.name}_trim",
        size_x=90.0,
        size_y=90.0,
        size_z=16.0,
        bottom_chamfer=0.0,
        top_chamfer=0.0,
        corner_radius=1.0,
        location=(0.0, 0.0, z_cut - 16.0),
    )
    common.boolean_op(hat_obj, trim, operation="DIFFERENCE")
    return hat_obj


def _create_curved_rib(name, x_offset, is_back=False):
    sign = 1.0 if is_back else -1.0
    radii_z = [
        (24.0, 49.0),
        (22.4, 52.0),
        (19.2, 55.4),
        (14.4, 58.2),
        (9.2, 59.8),
    ]
    pts = []
    for r, z in radii_z:
        sq = max(0.0, r * r - x_offset * x_offset)
        y = sign * math.sqrt(sq)
        pts.append(Vector((x_offset, y, z)))
    rings = []
    rib_r = 1.25
    circle = common.circle_profile_points(rib_r, segments=16)
    for idx, p in enumerate(pts):
        if idx == 0:
            t = (pts[1] - pts[0]).normalized()
        elif idx == len(pts) - 1:
            t = (pts[-1] - pts[-2]).normalized()
        else:
            t = (pts[idx + 1] - pts[idx - 1]).normalized()
        ref = Vector((1.0, 0.0, 0.0))
        n = t.cross(ref).normalized()
        b = n.cross(t).normalized()
        scale = 0.65 if idx in (0, len(pts) - 1) else 1.0
        rings.append([
            (
                p.x + (b.x * u + n.x * v) * scale,
                p.y + (b.y * u + n.y * v) * scale,
                p.z + (b.z * u + n.z * v) * scale,
            )
            for u, v in circle
        ])
    bm = common.loft_closed_rings(rings)
    return common.make_mesh_object(name, bm)


def build_builder_hardhat():
    z_base = 46.2
    rows = [
        (22.8, z_base, 0.0, 0.0),
        (26.2, z_base, 5.8, 0.0),
        (26.6, z_base + 1.4, 5.8, 0.0),
        (25.6, z_base + 2.4, 4.4, 0.0),
        (24.0, z_base + 3.0, 0.4, 0.0),
        (23.6, 51.0, 0.0, 0.0),
        (21.8, 54.0, 0.0, 0.0),
        (18.5, 56.8, 0.0, 0.0),
        (13.4, 59.0, 0.0, 0.0),
        (7.4, 60.2, 0.0, 0.0),
        (1.0, 60.5, 0.0, 0.0),
    ]

    def _ring_fn(k, a):
        r, z, peak_out, dy = rows[k]
        return r + peak_out * _lip(a), z, dy

    hat = _create_lofted_hat_solid("builder-hardhat", _ring_fn, len(rows), segments=72)

    for is_back in (False, True):
        for x_off in (-7.0, 0.0, 7.0):
            if is_back and x_off == 0.0:
                continue
            rib = _create_curved_rib(f"hh_rib_{is_back}_{x_off}", x_off, is_back=is_back)
            common.boolean_op(hat, rib, operation="UNION")

    badge = common.create_chamfered_box(
        name="hh_front_badge",
        size_x=7.0,
        size_y=2.2,
        size_z=3.6,
        bottom_chamfer=0.3,
        top_chamfer=0.3,
        corner_radius=0.8,
        location=(0.0, -23.6, 50.2),
    )
    badge.rotation_euler = (-0.22, 0.0, 0.0)
    common.boolean_op(hat, badge, operation="UNION")

    cavity = _create_crown_cavity("hh_cavity", z_bottom=z_base)
    common.boolean_op(hat, cavity, operation="DIFFERENCE")

    _create_magnet_boss_and_cut(hat, "hh")

    slot = _create_stem_slot_cutter("hh_stem_slot", z_floor=52.0, width=10.4, y_front=-3.0, y_back=32.0)
    common.boolean_op(hat, slot, operation="DIFFERENCE")

    _trim_hat_flat_bottom(hat, z_base)
    return common.center_on_bed(hat, z=0.0)


def build_designer_beret():
    z_base = 46.2
    rows = [
        (23.4, z_base, 0.0, 0.0),
        (24.4, z_base + 1.4, 0.0, 0.0),
        (24.4, z_base + 2.8, 0.0, 0.0),
        (28.4, 51.4, 1.4, 0.8),
        (29.8, 54.4, 2.0, 1.4),
        (27.4, 57.2, 1.6, 1.2),
        (21.0, 59.4, 1.0, 0.8),
        (12.2, 60.6, 0.4, 0.3),
        (1.2, 61.0, 0.0, 0.0),
    ]

    def _ring_fn(k, a):
        r, z, tilt_x, puff_side = rows[k]
        r_mod = r + puff_side * math.sin(a)
        z_mod = z - 0.9 * math.sin(a) * (k / (len(rows) - 1))
        return r_mod, max(z_base, z_mod), 0.35 * tilt_x

    hat = _create_lofted_hat_solid("designer-beret", _ring_fn, len(rows), segments=72)

    nub = common.create_chamfered_cylinder(
        name="beret_top_nub",
        diameter=3.4,
        height=4.2,
        bottom_chamfer=0.3,
        top_chamfer=0.8,
        segments=24,
        location=(7.8, 1.8, 59.2),
    )
    nub.rotation_euler = (0.08, 0.24, 0.0)
    common.boolean_op(hat, nub, operation="UNION")

    cavity = _create_crown_cavity("beret_cavity", z_bottom=z_base)
    common.boolean_op(hat, cavity, operation="DIFFERENCE")

    _create_magnet_boss_and_cut(hat, "beret")

    slot = _create_stem_slot_cutter("beret_stem_slot", z_floor=52.0, width=10.4, y_front=-3.0, y_back=34.0)
    common.boolean_op(hat, slot, operation="DIFFERENCE")

    _trim_hat_flat_bottom(hat, z_base)
    return common.center_on_bed(hat, z=0.0)


def build_explorer_pith_hat():
    z_base = 45.8
    profile = [
        (23.0, z_base),
        (31.6, z_base),
        (32.0, z_base + 1.4),
        (31.2, z_base + 2.4),
        (25.4, z_base + 3.4),
        (24.6, 50.6),
        (22.6, 53.6),
        (19.0, 56.6),
        (13.8, 59.0),
        (7.4, 60.4),
        (1.0, 60.8),
    ]
    hat = _create_lathe_solid("explorer-pith-hat", profile, segments=72)

    hatband = common.create_chamfered_cylinder(
        name="pith_hatband",
        diameter=50.6,
        height=3.6,
        bottom_chamfer=0.35,
        top_chamfer=0.35,
        segments=72,
        location=(0.0, 0.0, z_base + 2.8),
    )
    common.boolean_op(hat, hatband, operation="UNION")

    buckle = common.create_chamfered_box(
        name="pith_buckle",
        size_x=5.4,
        size_y=2.4,
        size_z=3.8,
        bottom_chamfer=0.3,
        top_chamfer=0.3,
        corner_radius=0.6,
        location=(0.0, -25.2, z_base + 2.7),
    )
    common.boolean_op(hat, buckle, operation="UNION")

    cavity = _create_crown_cavity("pith_cavity", z_bottom=z_base)
    common.boolean_op(hat, cavity, operation="DIFFERENCE")

    _create_magnet_boss_and_cut(hat, "pith")

    slot = _create_stem_slot_cutter("pith_stem_slot", z_floor=52.0, width=10.4, y_front=-3.0, y_back=34.0)
    common.boolean_op(hat, slot, operation="DIFFERENCE")

    _trim_hat_flat_bottom(hat, z_base)
    return common.center_on_bed(hat, z=0.0)


def _create_tool_grip_handle(name, grip_len=TOOL_HANDLE_LEN):
    grip = common.create_keyed_peg(
        name=name,
        nominal_size=TOOL_HANDLE_DIA,
        length=grip_len,
        flat_ratio=TOOL_FLAT_RATIO,
        tip_chamfer=0.0,
        bottom_chamfer=0.5,
        base_extension=0.0,
        segments=36,
    )

    collar = common.create_chamfered_cylinder(
        name=f"{name}_collar",
        diameter=4.8,
        height=2.2,
        bottom_chamfer=0.4,
        top_chamfer=0.4,
        segments=32,
        location=(0.0, 0.0, grip_len - 0.8),
    )
    common.boolean_op(grip, collar, operation="UNION")
    return grip


def build_builder_hammer():
    hammer = _create_tool_grip_handle("builder-hammer", grip_len=TOOL_HANDLE_LEN)

    neck = common.create_chamfered_cylinder(
        name="hammer_neck",
        diameter=4.0,
        height=10.5,
        bottom_chamfer=0.3,
        top_chamfer=0.3,
        segments=32,
        location=(0.0, 0.0, TOOL_HANDLE_LEN + 0.6),
    )
    common.boolean_op(hammer, neck, operation="UNION")

    head_z = TOOL_HANDLE_LEN + 10.6
    head_core = common.create_chamfered_box(
        name="hammer_head_core",
        size_x=7.2,
        size_y=9.6,
        size_z=6.6,
        bottom_chamfer=0.6,
        top_chamfer=0.6,
        corner_radius=1.4,
        location=(0.0, 0.0, head_z - 3.3),
    )
    common.boolean_op(hammer, head_core, operation="UNION")

    poll = common.create_chamfered_cylinder(
        name="hammer_poll",
        diameter=6.8,
        height=5.2,
        bottom_chamfer=0.4,
        top_chamfer=0.6,
        segments=36,
        location=(0.0, -4.4, head_z),
    )
    poll.rotation_euler = (math.pi * 0.5, 0.0, 0.0)
    common.boolean_op(hammer, poll, operation="UNION")

    claw_rings = [
        [(-3.2, 4.2, head_z - 2.6), (3.2, 4.2, head_z - 2.6), (3.2, 4.2, head_z + 2.6), (-3.2, 4.2, head_z + 2.6)],
        [(-2.8, 7.6, head_z - 2.2), (2.8, 7.6, head_z - 2.2), (2.8, 7.6, head_z + 1.8), (-2.8, 7.6, head_z + 1.8)],
        [(-2.2, 10.4, head_z - 3.6), (2.2, 10.4, head_z - 3.6), (2.2, 10.4, head_z - 1.2), (-2.2, 10.4, head_z - 1.2)],
    ]
    claw = common.make_mesh_object("hammer_claw", common.loft_closed_rings(claw_rings))
    common.boolean_op(hammer, claw, operation="UNION")

    hammer.rotation_euler = (0.0, math.pi * 0.5, 0.0)
    return common.center_on_bed(hammer, z=0.0)


def build_designer_roller():
    roller = _create_tool_grip_handle("designer-roller", grip_len=TOOL_HANDLE_LEN)

    stem_a = common.create_chamfered_cylinder(
        name="roller_stem_a",
        diameter=3.2,
        height=7.5,
        bottom_chamfer=0.3,
        top_chamfer=0.3,
        segments=28,
        location=(0.0, 0.0, TOOL_HANDLE_LEN + 0.6),
    )
    common.boolean_op(roller, stem_a, operation="UNION")

    elbow_z = TOOL_HANDLE_LEN + 7.6
    arm_h = common.create_chamfered_box(
        name="roller_arm_h",
        size_x=11.0,
        size_y=3.2,
        size_z=3.2,
        bottom_chamfer=0.4,
        top_chamfer=0.4,
        corner_radius=0.8,
        location=(4.0, 0.0, elbow_z - 1.6),
    )
    common.boolean_op(roller, arm_h, operation="UNION")

    arm_v = common.create_chamfered_box(
        name="roller_arm_v",
        size_x=3.2,
        size_y=3.2,
        size_z=7.4,
        bottom_chamfer=0.4,
        top_chamfer=0.4,
        corner_radius=0.8,
        location=(8.0, 0.0, elbow_z - 1.2),
    )
    common.boolean_op(roller, arm_v, operation="UNION")

    drum_z = elbow_z + 5.2
    axle = common.create_chamfered_cylinder(
        name="roller_axle",
        diameter=3.4,
        height=16.5,
        bottom_chamfer=0.3,
        top_chamfer=0.3,
        segments=28,
        location=(8.4, 0.0, drum_z),
    )
    axle.rotation_euler = (0.0, -math.pi * 0.5, 0.0)
    common.boolean_op(roller, axle, operation="UNION")

    drum = common.create_chamfered_cylinder(
        name="roller_drum",
        diameter=8.8,
        height=14.6,
        bottom_chamfer=0.7,
        top_chamfer=0.7,
        segments=40,
        location=(6.4, 0.0, drum_z),
    )
    drum.rotation_euler = (0.0, -math.pi * 0.5, 0.0)
    common.boolean_op(roller, drum, operation="UNION")

    roller.rotation_euler = (math.pi * 0.5, 0.0, 0.0)
    return common.center_on_bed(roller, z=0.0)


def build_explorer_torch():
    torch = _create_tool_grip_handle("explorer-torch", grip_len=TOOL_HANDLE_LEN)

    body_z = TOOL_HANDLE_LEN + 0.6
    barrel = common.create_chamfered_cylinder(
        name="torch_barrel",
        diameter=7.8,
        height=10.0,
        bottom_chamfer=0.6,
        top_chamfer=0.5,
        segments=40,
        location=(0.0, 0.0, body_z),
    )
    common.boolean_op(torch, barrel, operation="UNION")

    switch = common.create_chamfered_box(
        name="torch_switch",
        size_x=2.6,
        size_y=2.2,
        size_z=4.2,
        bottom_chamfer=0.3,
        top_chamfer=0.3,
        corner_radius=0.6,
        location=(0.0, -3.8, body_z + 2.8),
    )
    common.boolean_op(torch, switch, operation="UNION")

    bezel_z = body_z + 9.2
    flange = common.create_chamfered_cylinder(
        name="torch_bezel",
        diameter=11.6,
        height=5.2,
        bottom_chamfer=1.2,
        top_chamfer=0.6,
        segments=44,
        location=(0.0, 0.0, bezel_z),
    )
    common.boolean_op(torch, flange, operation="UNION")

    lens_recess = common.create_chamfered_cylinder(
        name="torch_lens_recess",
        diameter=8.2,
        height=2.2,
        bottom_chamfer=0.3,
        top_chamfer=0.0,
        segments=36,
        location=(0.0, 0.0, bezel_z + 3.6),
    )
    common.boolean_op(torch, lens_recess, operation="DIFFERENCE")

    torch.rotation_euler = (math.pi * 0.5, 0.0, 0.0)
    return common.center_on_bed(torch, z=0.0)
