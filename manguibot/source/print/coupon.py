import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import common

COUPON_DIR = common.PRINT_OUT_DIR / "tolerance-coupon"

BASE_SIZE_X = 48.0
BASE_SIZE_Y = 22.0
BASE_SIZE_Z = 10.0

NOMINAL_PEG_SIZE = 6.0
FLAT_RATIO = 0.65
SOCKET_DEPTH = 5.0
CLEARANCES = (0.15, 0.20, 0.25)

SOCKET_XS = (-17.0, -7.5, 2.0)
FEATURE_Y = -1.5
MAGNET_X = 11.5
ROD_X = 19.5
MARKER_Y = 6.2
MARKER_DIAMETER = 1.6
MARKER_DEPTH = 1.0


def build_coupon_base():
    base = common.create_chamfered_box(
        name="coupon-base",
        size_x=BASE_SIZE_X,
        size_y=BASE_SIZE_Y,
        size_z=BASE_SIZE_Z,
        bottom_chamfer=0.5,
        top_chamfer=0.4,
        corner_radius=2.0,
    )

    for idx, (x_pos, clearance) in enumerate(zip(SOCKET_XS, CLEARANCES), start=1):
        cutter = common.create_keyed_socket_cutter(
            name=f"socket_cutter_{idx}",
            nominal_size=NOMINAL_PEG_SIZE,
            depth=SOCKET_DEPTH,
            clearance=clearance,
            flat_ratio=FLAT_RATIO,
            entry_chamfer=0.5,
            location=(x_pos, FEATURE_Y, BASE_SIZE_Z),
        )
        common.boolean_op(base, cutter, operation="DIFFERENCE")

        spacing = 2.5
        start_x = x_pos - spacing * (idx - 1) * 0.5
        for dot in range(idx):
            dot_cutter = common.create_rod_socket_cutter(
                name=f"marker_{idx}_{dot}",
                rod_diameter=MARKER_DIAMETER,
                clearance=0.0,
                depth=MARKER_DEPTH,
                entry_chamfer=0.2,
                segments=24,
                location=(start_x + dot * spacing, MARKER_Y, BASE_SIZE_Z),
            )
            common.boolean_op(base, dot_cutter, operation="DIFFERENCE")

    magnet_cutter = common.create_magnet_pocket_cutter(
        name="magnet_cutter",
        magnet_diameter=6.0,
        magnet_height=3.0,
        diameter_clearance=0.20,
        depth_clearance=0.20,
        entry_chamfer=0.4,
        location=(MAGNET_X, FEATURE_Y, BASE_SIZE_Z),
    )
    common.boolean_op(base, magnet_cutter, operation="DIFFERENCE")

    rod_cutter = common.create_rod_socket_cutter(
        name="rod_cutter",
        rod_diameter=4.0,
        clearance=0.20,
        depth=6.0,
        entry_chamfer=0.5,
        location=(ROD_X, FEATURE_Y, BASE_SIZE_Z),
    )
    common.boolean_op(base, rod_cutter, operation="DIFFERENCE")

    return common.place_on_bed(base, z=0.0)


def build_coupon_peg():
    peg_height = NOMINAL_PEG_SIZE * 0.5 * (1.0 + FLAT_RATIO)
    flat_z = NOMINAL_PEG_SIZE * 0.5 * FLAT_RATIO

    peg = common.create_keyed_peg(
        name="coupon-peg",
        nominal_size=NOMINAL_PEG_SIZE,
        length=6.0,
        flat_ratio=FLAT_RATIO,
        tip_chamfer=0.5,
        base_extension=1.5,
        location=(0.0, 0.0, flat_z),
        rotation=(-math.pi * 0.5, 0.0, 0.0),
    )

    handle = common.create_chamfered_box(
        name="coupon-peg-handle",
        size_x=14.0,
        size_y=12.0,
        size_z=peg_height,
        bottom_chamfer=0.5,
        top_chamfer=0.4,
        corner_radius=2.5,
        location=(0.0, -6.0, 0.0),
    )

    common.boolean_op(peg, handle, operation="UNION")
    return common.place_on_bed(peg, z=0.0)


def main():
    common.reset_scene_mm()
    common.ensure_dir(COUPON_DIR)

    base = build_coupon_base()
    peg = build_coupon_peg()

    for obj in (base, peg):
        info = common.check_manifold(obj)
        dims = tuple(round(d, 3) for d in info["dimensions"])
        print(
            f"{info['name']}: valid={info['is_valid']} "
            f"open={info['open_edges']} non_manifold={info['non_manifold_edges']} "
            f"inverted={info['inverted']} vol={info['volume']:.2f}mm3 dims={dims}mm"
        )
        if not info["is_valid"]:
            raise RuntimeError(f"Non-manifold geometry in {info['name']}: {info}")

    base_stl = common.export_stl(base, COUPON_DIR / "coupon-base.stl")
    peg_stl = common.export_stl(peg, COUPON_DIR / "coupon-peg.stl")

    peg.location = (BASE_SIZE_X * 0.5 + 14.0, 3.0, 0.0)
    common.apply_transforms(peg)
    common.place_on_bed(peg, z=0.0)

    plate_3mf = common.export_3mf(
        [
            (base, common.BRAND_COLORS["mango"], "coupon-base"),
            (peg, common.BRAND_COLORS["lime"], "coupon-peg"),
        ],
        COUPON_DIR / "tolerance-coupon.3mf",
    )

    print(f"Exported: {base_stl.name}, {peg_stl.name}, {plate_3mf.name}")


if __name__ == "__main__":
    main()
